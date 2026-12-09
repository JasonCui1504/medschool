"use client";

import { createContext, useContext } from "react";
import type { Features } from "@/lib/features";
import type { Category } from "@/lib/lists";
import type { CaptureData } from "@/lib/types";

export type AppConfig = {
  features: Features;
  categories: Category[];
  competencies: string[];
  themes: string[];
  deadlineCategories: string[];
  capture: CaptureData;
};

const Ctx = createContext<AppConfig | null>(null);

export function AppConfigProvider({ value, children }: { value: AppConfig; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppConfig {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside AppConfigProvider");
  return v;
}

/** Opens Quick capture on a given tab. */
export function openCapture(mode: "hours" | "note" | "program" | "deadline" | "go" = "hours", preset?: Record<string, unknown>) {
  window.dispatchEvent(new CustomEvent("capture:open", { detail: { mode, preset } }));
}
