"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getBrandManifest, resolveBrandFromContext } from "@/lib/brand/registry";
import type { BrandId, BrandManifest } from "@/lib/brand/types";

interface BrandContextValue {
  activeBrand: BrandId;
  manifest: BrandManifest;
  replayCounter: number;
  setBrandFromRoute: (input: {
    tab?: string | null;
    tags?: string[] | null;
    explicitBrand?: BrandId | null;
  }) => void;
  triggerReplay: () => void;
}

const BrandContext = createContext<BrandContextValue | null>(null);

export function BrandContextProvider({
  initialBrand = "gvl",
  children,
}: {
  initialBrand?: BrandId;
  children: ReactNode;
}) {
  const [activeBrand, setActiveBrand] = useState<BrandId>(initialBrand);
  const [replayCounter, setReplayCounter] = useState(0);

  const setBrandFromRoute = useCallback(
    (input: {
      tab?: string | null;
      tags?: string[] | null;
      explicitBrand?: BrandId | null;
    }) => {
      const next = resolveBrandFromContext(input);
      setActiveBrand((prev) => {
        if (prev !== next && next === "bam") {
          setReplayCounter((c) => c + 1);
        }
        return next;
      });
    },
    []
  );

  const triggerReplay = useCallback(() => {
    setReplayCounter((c) => c + 1);
  }, []);

  const manifest = useMemo(() => getBrandManifest(activeBrand), [activeBrand]);

  const value = useMemo<BrandContextValue>(
    () => ({
      activeBrand,
      manifest,
      replayCounter,
      setBrandFromRoute,
      triggerReplay,
    }),
    [activeBrand, manifest, replayCounter, setBrandFromRoute, triggerReplay]
  );

  return (
    <BrandContext.Provider value={value}>{children}</BrandContext.Provider>
  );
}

export function useBrandContext(): BrandContextValue {
  const ctx = useContext(BrandContext);
  if (!ctx) {
    throw new Error("useBrandContext must be used inside <BrandContextProvider>");
  }
  return ctx;
}
