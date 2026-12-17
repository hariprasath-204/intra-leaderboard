import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import { normalizeRollNo } from "./participants-csv";
import type {
  CertificateFieldPlacement,
  CertificateTemplateConfig,
  FeedbackQuestion,
  FeedbackSubmission,
  IndividualCertificate,
  ParticipantRecord,
} from "./types";

const PARTICIPANTS_DOC = { col: "codathon", id: "participants" };
const TEMPLATE_DOC = { col: "codathon", id: "certificateTemplate" };
const QUESTIONS_DOC = { col: "codathon", id: "feedbackQuestions" };
const INDIVIDUAL_CERTS_COL = "codathon_certificates";
const FEEDBACKS_COL = "codathon_feedbacks";

const LS_PARTICIPANTS = "codathon2k26_participants_v1";
const LS_TEMPLATE = "codathon2k26_cert_template_v1";
const LS_QUESTIONS = "codathon2k26_feedback_questions_v1";
const LS_INDIVIDUAL_CERTS = "codathon2k26_individual_certs_v1";
const LS_FEEDBACKS = "codathon2k26_feedbacks_v1";

function sanitize<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createDefaultFieldPlacements(): CertificateFieldPlacement[] {
  return [
    {
      key: "name",
      label: "Participant Name",
      enabled: true,
      xPercent: 50,
      yPercent: 46,
      fontSize: 42,
      color: "#1e293b",
      fontFamily: "Cinzel",
      align: "center",
    },
    {
      key: "rollNo",
      label: "Roll No",
      enabled: true,
      xPercent: 50,
      yPercent: 53,
      fontSize: 22,
      color: "#475569",
      fontFamily: "Orbitron",
      align: "center",
    },
    {
      key: "department",
      label: "Department",
      enabled: true,
      xPercent: 50,
      yPercent: 59,
      fontSize: 20,
      color: "#334155",
      fontFamily: "Georgia",
      align: "center",
    },
    {
      key: "college",
      label: "College Name",
      enabled: false,
      xPercent: 50,
      yPercent: 65,
      fontSize: 18,
      color: "#334155",
      fontFamily: "Georgia",
      align: "center",
    },
    {
      key: "teamId",
      label: "Team ID",
      enabled: false,
      xPercent: 50,
      yPercent: 71,
      fontSize: 18,
      color: "#0f172a",
      fontFamily: "Orbitron",
      align: "center",
    },
    {
      key: "award",
      label: "Award / Rank",
      enabled: true,
      xPercent: 50,
      yPercent: 37,
      fontSize: 24,
      color: "#92400e",
      fontFamily: "Cinzel",
      align: "center",
    },
  ];
}

export async function saveParticipants(
  participants: ParticipantRecord[]
): Promise<void> {
  const payload = sanitize({
    participants,
    updatedAt: new Date().toISOString(),
  });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_PARTICIPANTS, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, PARTICIPANTS_DOC.col, PARTICIPANTS_DOC.id), payload);
  }
}

export async function loadParticipants(): Promise<ParticipantRecord[]> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDoc(
        doc(db, PARTICIPANTS_DOC.col, PARTICIPANTS_DOC.id)
      );
      if (snap.exists()) {
        const data = snap.data() as { participants?: ParticipantRecord[] };
        if (Array.isArray(data.participants)) {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(
              LS_PARTICIPANTS,
              JSON.stringify(data)
            );
          }
          return data.participants;
        }
      }
    } catch (err) {
      console.warn("Failed loading participants from Firestore:", err);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_PARTICIPANTS);
      if (raw) {
        const parsed = JSON.parse(raw) as { participants?: ParticipantRecord[] };
        return parsed.participants ?? [];
      }
    } catch {
      // ignore
    }
  }
  return [];
}

export async function saveCertificateTemplate(
  config: CertificateTemplateConfig
): Promise<void> {
  const payload = sanitize({
    ...config,
    updatedAt: new Date().toISOString(),
  });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_TEMPLATE, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, TEMPLATE_DOC.col, TEMPLATE_DOC.id), payload);
  }
}

export async function loadCertificateTemplate(): Promise<CertificateTemplateConfig | null> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDoc(doc(db, TEMPLATE_DOC.col, TEMPLATE_DOC.id));
      if (snap.exists()) {
        const data = snap.data() as CertificateTemplateConfig;
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(LS_TEMPLATE, JSON.stringify(data));
          } catch {
            // ignore
          }
        }
        return data;
      }
    } catch (err) {
      console.warn("Failed loading certificate template from Firestore:", err);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_TEMPLATE);
      if (raw) return JSON.parse(raw) as CertificateTemplateConfig;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function deleteCertificateTemplate(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LS_TEMPLATE);
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(db, TEMPLATE_DOC.col, TEMPLATE_DOC.id));
  }
}

export async function saveIndividualCertificate(
  cert: IndividualCertificate
): Promise<void> {
  const normalizedRoll = normalizeRollNo(cert.rollNo);
  const payload = sanitize({ ...cert, rollNo: normalizedRoll });

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_INDIVIDUAL_CERTS);
      const map = raw
        ? (JSON.parse(raw) as Record<string, IndividualCertificate>)
        : {};
      map[normalizedRoll] = payload;
      window.localStorage.setItem(LS_INDIVIDUAL_CERTS, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, INDIVIDUAL_CERTS_COL, normalizedRoll), payload);
  }
}

export async function loadIndividualCertificate(
  rollNo: string
): Promise<IndividualCertificate | null> {
  const normalizedRoll = normalizeRollNo(rollNo);
  if (!normalizedRoll) return null;

  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDoc(
        doc(db, INDIVIDUAL_CERTS_COL, normalizedRoll)
      );
      if (snap.exists()) {
        return snap.data() as IndividualCertificate;
      }
    } catch (err) {
      console.warn("Failed loading individual cert:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_INDIVIDUAL_CERTS);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, IndividualCertificate>;
        return map[normalizedRoll] ?? null;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export async function loadAllIndividualCertificates(): Promise<
  IndividualCertificate[]
> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDocs(collection(db, INDIVIDUAL_CERTS_COL));
      return snap.docs.map((d) => d.data() as IndividualCertificate);
    } catch (err) {
      console.warn("Failed listing individual certs:", err);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_INDIVIDUAL_CERTS);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, IndividualCertificate>;
        return Object.values(map);
      }
    } catch {
      // ignore
    }
  }
  return [];
}

export async function deleteIndividualCertificate(
  rollNo: string
): Promise<void> {
  const normalizedRoll = normalizeRollNo(rollNo);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_INDIVIDUAL_CERTS);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, IndividualCertificate>;
        delete map[normalizedRoll];
        window.localStorage.setItem(LS_INDIVIDUAL_CERTS, JSON.stringify(map));
      }
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(db, INDIVIDUAL_CERTS_COL, normalizedRoll));
  }
}

export async function deleteAllIndividualCertificates(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LS_INDIVIDUAL_CERTS);
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    const snap = await getDocs(collection(db, INDIVIDUAL_CERTS_COL));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
}

export async function saveFeedback(
  submission: FeedbackSubmission
): Promise<void> {
  const normalizedRoll = normalizeRollNo(submission.rollNo);
  const payload = sanitize({ ...submission, rollNo: normalizedRoll });

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_FEEDBACKS);
      const map = raw
        ? (JSON.parse(raw) as Record<string, FeedbackSubmission>)
        : {};
      map[normalizedRoll] = payload;
      window.localStorage.setItem(LS_FEEDBACKS, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, FEEDBACKS_COL, normalizedRoll), payload);
  }
}

export async function loadAllFeedbacks(): Promise<FeedbackSubmission[]> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDocs(collection(db, FEEDBACKS_COL));
      return snap.docs
        .map((d) => d.data() as FeedbackSubmission)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    } catch (err) {
      console.warn("Failed loading feedbacks:", err);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_FEEDBACKS);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, FeedbackSubmission>;
        return Object.values(map).sort((a, b) =>
          b.submittedAt.localeCompare(a.submittedAt)
        );
      }
    } catch {
      // ignore
    }
  }
  return [];
}

export async function deleteFeedback(rollNo: string): Promise<void> {
  const normalizedRoll = normalizeRollNo(rollNo);
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_FEEDBACKS);
      if (raw) {
        const map = JSON.parse(raw) as Record<string, FeedbackSubmission>;
        delete map[normalizedRoll];
        window.localStorage.setItem(LS_FEEDBACKS, JSON.stringify(map));
      }
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await deleteDoc(doc(db, FEEDBACKS_COL, normalizedRoll));
  }
}

export async function deleteAllFeedbacks(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LS_FEEDBACKS);
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    const snap = await getDocs(collection(db, FEEDBACKS_COL));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
}

export async function saveFeedbackQuestions(
  questions: FeedbackQuestion[]
): Promise<void> {
  const payload = sanitize({
    questions,
    updatedAt: new Date().toISOString(),
  });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_QUESTIONS, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }
  const db = getFirebaseDb();
  if (db) {
    await setDoc(doc(db, QUESTIONS_DOC.col, QUESTIONS_DOC.id), payload);
  }
}

export async function loadFeedbackQuestions(): Promise<FeedbackQuestion[]> {
  const db = getFirebaseDb();
  if (db) {
    try {
      const snap = await getDoc(doc(db, QUESTIONS_DOC.col, QUESTIONS_DOC.id));
      if (snap.exists()) {
        const data = snap.data() as { questions?: FeedbackQuestion[] };
        if (Array.isArray(data.questions)) {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(LS_QUESTIONS, JSON.stringify(data));
          }
          return data.questions;
        }
      }
    } catch (err) {
      console.warn("Failed loading feedback questions:", err);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LS_QUESTIONS);
      if (raw) {
        const parsed = JSON.parse(raw) as { questions?: FeedbackQuestion[] };
        return parsed.questions ?? [];
      }
    } catch {
      // ignore
    }
  }
  return [];
}
