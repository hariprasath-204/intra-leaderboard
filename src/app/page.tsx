"use client";

import React, { useEffect, useState } from "react";
import { WinnerRevealStage } from "@/components/WinnerRevealStage";
import {
  createEmptyState,
  loadCodathonState,
  subscribeCodathonState,
} from "@/lib/store";
import type { CodathonState } from "@/lib/types";

export default function HomePage() {
  const [state, setState] = useState<CodathonState>(createEmptyState);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void loadCodathonState().then((loaded) => {
      if (mounted) {
        setState(loaded);
        setIsLoading(false);
      }
    });
    const unsub = subscribeCodathonState((updated) => {
      if (mounted) {
        setState(updated);
        setIsLoading(false);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  return <WinnerRevealStage state={state} isLoading={isLoading} />;
}
