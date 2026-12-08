"use client";

import { useCallback, useEffect, useState } from "react";
import { BOX_VIEWS, boxLabel, type BoxView } from "@/lib/boxes";
import type { DashData } from "@/lib/dashboard";
import { niceDate } from "@/lib/time";
import { BoxContent, useBoxAllowed } from "./Boxes";
import Grid from "./Grid";

type Toast = { text: string; undo?: () => void } | null;

/** Desktop: the grid workspace. Phone: a vertical stack of the boxes chosen in Settings → Dashboard. */
export default function Dashboard({ data }: { data: DashData }) {
  const allowed = useBoxAllowed();
  const [toast, setToast] = useState<Toast>(null);
  const onToast = useCallback((text: string, undo?: () => void) => setToast({ text, undo }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const phone = data.phoneBoxes.filter((v): v is BoxView => BOX_VIEWS.some((b) => b.view === v && allowed(b.feature)));

  return (
    <>
      <div className="hidden md:block">
        <Grid data={data} onToast={onToast} />
      </div>
      <main className="space-y-4 px-4 pt-4 md:hidden">
        <p className="text-sm text-faint">{niceDate(data.today, { weekday: "long", month: "long", day: "numeric" })}</p>
        {phone.map((v) => (
          <section key={v} className="rounded-lg border border-line bg-surface">
            <h2 className="border-b border-line px-4 py-2 text-[11px] uppercase tracking-widest text-faint">{boxLabel(v)}</h2>
            <div className="px-4 py-3">
              <BoxContent view={v} opt={v === "coming" ? "30" : undefined} data={data} />
            </div>
          </section>
        ))}
        {!phone.length && <p className="text-sm text-faint">No boxes chosen. Pick them in Settings → Dashboard.</p>}
      </main>
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-4 rounded-lg border border-line bg-lift px-4 py-2.5 text-sm text-prose shadow-xl md:bottom-6">
          {toast.text}
          {toast.undo && (
            <button
              className="text-accent hover:underline"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </>
  );
}
