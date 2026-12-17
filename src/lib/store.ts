import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseDb, isFirebaseConfigured } from "./firebase";
import { buildLeaderboard } from "./pdf-parser";
import type {
  CategoryKey,
  CodathonState,
  EventKey,
  EventUploadData,
  LeaderboardEntry,
} from "./types";

const STORAGE_KEY = "codathon2k26_state_v1";
const CHANNEL_NAME = "codathon2k26_sync";
const FIRESTORE_COLLECTION = "codathon";
const FIRESTORE_DOC_ID = "codathon2k26";

export function createEmptyState(): CodathonState {
  return {
    events: {},
    leaderboard: [],
    isLaunched: false,
    revealedCount: 0,
    top3: [],
    updatedAt: "",
  };
}

function readLocalState(): CodathonState {
  if (typeof window === "undefined") return createEmptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    return JSON.parse(raw) as CodathonState;
  } catch {
    return createEmptyState();
  }
}

function writeLocalState(state: CodathonState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(state);
      channel.close();
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadCodathonState(): Promise<CodathonState> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const ref = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as CodathonState;
        writeLocalState(data);
        return data;
      }
    } catch (err) {
      console.warn("Firestore read failed, using local fallback:", err);
    }
  }
  return readLocalState();
}

export async function saveCodathonState(state: CodathonState): Promise<void> {
  const nextState: CodathonState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  writeLocalState(nextState);

  const db = getFirebaseDb();
  if (db) {
    try {
      const ref = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      const firestorePayload = JSON.parse(
        JSON.stringify(nextState)
      ) as CodathonState;
      await setDoc(ref, firestorePayload);
    } catch (err) {
      console.error("Firestore write failed:", err);
      throw err;
    }
  }
}

export function subscribeCodathonState(
  onUpdate: (state: CodathonState) => void
): () => void {
  const unsubscribers: Array<() => void> = [];

  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          onUpdate(JSON.parse(e.newValue) as CodathonState);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    unsubscribers.push(() => window.removeEventListener("storage", onStorage));

    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data) {
          onUpdate(event.data as CodathonState);
        }
      };
      unsubscribers.push(() => channel.close());
    }
  }

  const db = getFirebaseDb();
  if (db) {
    const ref = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
    const unsubFirestore = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as CodathonState;
          writeLocalState(data);
          onUpdate(data);
        }
      },
      (err) => {
        console.warn("Firestore listener error:", err);
      }
    );
    unsubscribers.push(unsubFirestore);
  }

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

export async function upsertEventUpload(
  current: CodathonState,
  eventKey: EventKey,
  upload: EventUploadData
): Promise<CodathonState> {
  const events: Partial<Record<EventKey, EventUploadData>> = {
    ...current.events,
    [eventKey]: upload,
  };
  const leaderboard = buildLeaderboard(events);
  const top3 = leaderboard.slice(0, 3);
  const nextState: CodathonState = {
    ...current,
    events,
    leaderboard,
    top3: current.isLaunched ? top3 : current.top3,
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function launchWinnersState(
  current: CodathonState
): Promise<CodathonState> {
  const leaderboard = buildLeaderboard(current.events);
  const top3 = leaderboard.slice(0, 3);
  const nextState: CodathonState = {
    ...current,
    leaderboard,
    top3,
    isLaunched: true,
    launchedAt: new Date().toISOString(),
    revealedCount: 0,
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function unlaunchWinnersState(
  current: CodathonState
): Promise<CodathonState> {
  const { launchedAt: _removed, ...rest } = current;
  void _removed;
  const nextState: CodathonState = {
    ...rest,
    isLaunched: false,
    revealedCount: 0,
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function revealNextWinnerState(
  current: CodathonState
): Promise<CodathonState> {
  const leaderboard =
    current.leaderboard.length > 0
      ? current.leaderboard
      : buildLeaderboard(current.events);
  const top3 =
    current.top3.length > 0 ? current.top3.slice(0, 3) : leaderboard.slice(0, 3);

  if (top3.length === 0) {
    return current;
  }

  const currentCount = current.revealedCount ?? 0;
  const nextCount = Math.min(top3.length, currentCount + 1);
  const nextState: CodathonState = {
    ...current,
    leaderboard,
    top3,
    isLaunched: true,
    launchedAt: current.launchedAt ?? new Date().toISOString(),
    revealedCount: nextCount,
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function resetRevealState(
  current: CodathonState
): Promise<CodathonState> {
  const nextState: CodathonState = {
    ...current,
    revealedCount: 0,
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function launchCategoryWinnersState(
  current: CodathonState,
  category: CategoryKey,
  categoryLeaderboard: LeaderboardEntry[]
): Promise<CodathonState> {
  const catTop3 = categoryLeaderboard.slice(0, 3);
  const nextState: CodathonState = {
    ...current,
    ...(category === "ug"
      ? { ugLaunched: true, ugRevealedCount: 0, ugTop3: catTop3 }
      : { pgLaunched: true, pgRevealedCount: 0, pgTop3: catTop3 }),
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function unlaunchCategoryWinnersState(
  current: CodathonState,
  category: CategoryKey
): Promise<CodathonState> {
  const nextState: CodathonState = {
    ...current,
    ...(category === "ug"
      ? { ugLaunched: false, ugRevealedCount: 0 }
      : { pgLaunched: false, pgRevealedCount: 0 }),
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function revealNextCategoryWinnerState(
  current: CodathonState,
  category: CategoryKey
): Promise<CodathonState> {
  const top3 =
    category === "ug"
      ? (current.ugTop3 ?? []).slice(0, 3)
      : (current.pgTop3 ?? []).slice(0, 3);
  if (top3.length === 0) return current;

  const currentCount =
    category === "ug"
      ? current.ugRevealedCount ?? 0
      : current.pgRevealedCount ?? 0;
  const nextCount = Math.min(top3.length, currentCount + 1);

  const nextState: CodathonState = {
    ...current,
    ...(category === "ug"
      ? { ugLaunched: true, ugRevealedCount: nextCount }
      : { pgLaunched: true, pgRevealedCount: nextCount }),
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export async function resetCategoryRevealState(
  current: CodathonState,
  category: CategoryKey
): Promise<CodathonState> {
  const nextState: CodathonState = {
    ...current,
    ...(category === "ug"
      ? { ugRevealedCount: 0 }
      : { pgRevealedCount: 0 }),
    updatedAt: new Date().toISOString(),
  };
  await saveCodathonState(nextState);
  return nextState;
}

export { isFirebaseConfigured };
