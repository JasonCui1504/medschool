"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BOX_VIEWS, boxLabel, COLS, DEFAULT_LAYOUT, ROWS, type Box, type BoxView } from "@/lib/boxes";
import type { DashData } from "@/lib/dashboard";
import { api, chipCls } from "../../ui";
import { BoxContent, useBoxAllowed } from "./Boxes";

// The desktop workspace (ported from tasks.jascui.com): a grid that always
// fills the window (COLS × ROWS cells). Boxes snap to cells; drag one by its
// title bar to move it, drag an edge or corner to resize it, pick what it
// shows from its title menu. Boxes never overlap: dropping onto one box that
// fits your old spot swaps them; otherwise boxes in the way shrink back, and
// any squeezed below the minimum size are removed (with Undo). "Lock layout"
// turns all of that off for daily use. Saved to the account and localStorage.

const MIN_W = 3;
const MIN_H = 2;
const STORE_KEY = "premed.grid.v1";

function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function fits(box: Box, others: Box[]) {
  return box.x >= 0 && box.y >= 0 && box.x + box.w <= COLS && box.y + box.h <= ROWS && !others.some((o) => o.id !== box.id && overlaps(box, o));
}

/** The first free spot for a new box, trying smaller sizes if the grid is crowded. */
function freeSpot(layout: Box[], view: BoxView): Box | null {
  const id = `b${Date.now().toString(36)}`;
  for (const [w, h] of [[7, 6], [6, 5], [5, 4], [4, 3], [3, 2]]) {
    for (let y = 0; y + h <= ROWS; y++)
      for (let x = 0; x + w <= COLS; x++) {
        const box = { id, view, x, y, w, h };
        if (fits(box, layout)) return box;
      }
  }
  return null;
}

function valid(saved: unknown): saved is Box[] {
  return (
    Array.isArray(saved) &&
    saved.every((b) => b && typeof b.id === "string" && BOX_VIEWS.some((v) => v.view === b.view) && [b.x, b.y, b.w, b.h].every((n) => Number.isInteger(n))) &&
    saved.every((b, i) => fits(b, saved.slice(0, i)))
  );
}

type Edge = "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";
type Drag = { id: string; mode: "move" | Edge; startX: number; startY: number; orig: Box; preview: Box; swap: Box | null; pushed: Record<string, Box>; removed: string[] };

/** Make room for `box`: every box it overlaps shrinks back from the side it's pushed on; too-small ones are removed. */
function pushAside(box: Box, layout: Box[]): { pushed: Record<string, Box>; removed: string[] } {
  const pushed: Record<string, Box> = {};
  const removed: string[] = [];
  for (const o of layout) {
    if (o.id === box.id || !overlaps(box, o)) continue;
    const options: Box[] = [
      { ...o, w: box.x - o.x },
      { ...o, x: box.x + box.w, w: o.x + o.w - (box.x + box.w) },
      { ...o, h: box.y - o.y },
      { ...o, y: box.y + box.h, h: o.y + o.h - (box.y + box.h) },
    ].filter((c) => c.w >= MIN_W && c.h >= MIN_H && c.x >= o.x && c.y >= o.y && c.x + c.w <= o.x + o.w && c.y + c.h <= o.y + o.h);
    if (!options.length) removed.push(o.id);
    else pushed[o.id] = options.sort((a, b) => b.w * b.h - a.w * a.h)[0];
  }
  return { pushed, removed };
}

/** Dropping a box onto exactly one other box swaps them, if each fits the other's spot. */
function swapTarget(preview: Box, orig: Box, layout: Box[]): Box | null {
  const hits = layout.filter((o) => o.id !== preview.id && overlaps(preview, o));
  if (hits.length !== 1) return null;
  const other = hits[0];
  const moved = { ...other, x: orig.x, y: orig.y };
  const rest = layout.filter((b) => b.id !== preview.id && b.id !== other.id);
  return fits(preview, rest) && fits(moved, [...rest, preview]) ? moved : null;
}

export default function Grid({ data, onToast }: { data: DashData; onToast: (text: string, undo?: () => void) => void }) {
  const allowed = useBoxAllowed();
  const fromAccount = valid(data.layout) ? data.layout : null;
  const [layout, setLayout] = useState<Box[]>(fromAccount ?? DEFAULT_LAYOUT);
  const [locked, setLocked] = useState(data.locked);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const areaRef = useRef<HTMLDivElement>(null);

  // No layout on the account yet: use one this browser saved before, and copy it up.
  const hadAccountLayout = fromAccount !== null;
  useEffect(() => {
    if (hadAccountLayout) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
      if (valid(saved)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved layout is only readable after mount
        setLayout(saved);
        api("settings", "PATCH", { grid_layout: saved }).catch(() => {});
      }
    } catch {}
  }, [hadAccountLayout]);

  const save = useCallback((next: Box[]) => {
    setLayout(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {}
    api("settings", "PATCH", { grid_layout: next }).catch(() => {});
  }, []);

  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cw = size.w / COLS;
  const ch = size.h / ROWS;

  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const dx = Math.round((e.clientX - drag.startX) / cw);
      const dy = Math.round((e.clientY - drag.startY) / ch);
      const o = drag.orig;
      let preview: Box;
      if (drag.mode === "move") {
        preview = { ...o, x: Math.max(0, Math.min(COLS - o.w, o.x + dx)), y: Math.max(0, Math.min(ROWS - o.h, o.y + dy)) };
      } else {
        const left = drag.mode.includes("w");
        const right = drag.mode.includes("e");
        const top = drag.mode.includes("n");
        const bottom = drag.mode.includes("s");
        const x = left ? Math.max(0, Math.min(o.x + o.w - MIN_W, o.x + dx)) : o.x;
        const y = top ? Math.max(0, Math.min(o.y + o.h - MIN_H, o.y + dy)) : o.y;
        const w = left ? o.x + o.w - x : right ? Math.max(MIN_W, Math.min(COLS - o.x, o.w + dx)) : o.w;
        const h = top ? o.y + o.h - y : bottom ? Math.max(MIN_H, Math.min(ROWS - o.y, o.h + dy)) : o.h;
        preview = { ...o, x, y, w, h };
      }
      if (preview.x === drag.preview.x && preview.y === drag.preview.y && preview.w === drag.preview.w && preview.h === drag.preview.h) return;
      const swap = drag.mode === "move" && !fits(preview, layout) ? swapTarget(preview, drag.orig, layout) : null;
      const { pushed, removed } = swap ? { pushed: {}, removed: [] } : pushAside(preview, layout);
      setDrag({ ...drag, preview, swap, pushed, removed });
    };
    const onUp = () => {
      const before = layout;
      const next = layout
        .filter((b) => !drag.removed.includes(b.id))
        .map((b) => (b.id === drag.id ? drag.preview : drag.swap && b.id === drag.swap.id ? drag.swap : (drag.pushed[b.id] ?? b)));
      save(next);
      setDrag(null);
      if (drag.removed.length) {
        const names = before.filter((b) => drag.removed.includes(b.id)).map((b) => boxLabel(b.view));
        onToast(`Removed ${names.join(", ")} — pushed out of space`, () => save(before));
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [drag, cw, ch, layout, save, onToast]);

  function startDrag(e: React.PointerEvent, box: Box, mode: Drag["mode"]) {
    if (locked || e.button !== 0) return;
    if (mode === "move" && (e.target as HTMLElement).closest("select, button, input, a, textarea")) return;
    e.preventDefault();
    setDrag({ id: box.id, mode, startX: e.clientX, startY: e.clientY, orig: box, preview: box, swap: null, pushed: {}, removed: [] });
  }

  function addBox(view: BoxView) {
    const box = freeSpot(layout, view);
    if (!box) return onToast("No free space — shrink or remove a box first.");
    save([...layout, box]);
  }
  function removeBox(box: Box) {
    const before = layout;
    save(layout.filter((b) => b.id !== box.id));
    onToast(`Removed ${boxLabel(box.view)}`, () => save(before));
  }

  const menuViews = useMemo(() => BOX_VIEWS.filter((v) => allowed(v.feature)), [allowed]);
  const shownLayout = layout.filter((b) => allowed(BOX_VIEWS.find((v) => v.view === b.view)?.feature));
  const place = (b: Box): React.CSSProperties => ({ left: b.x * cw, top: b.y * ch, width: b.w * cw, height: b.h * ch });

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col px-3 pb-3">
      <div className="flex items-center gap-2 py-2.5">
        <span className="text-sm text-faint">{new Date(data.today + "T00:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}</span>
        <div className="ml-auto flex items-center gap-2">
          {!locked && (
            <>
              <label className="relative cursor-pointer rounded border border-line px-2.5 py-1 text-xs text-subtle hover:border-faint hover:text-prose">
                + Add box
                <select value="" onChange={(e) => e.target.value && addBox(e.target.value as BoxView)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Add a box">
                  <option value="">Add a box showing…</option>
                  {menuViews.map((v) => (
                    <option key={v.view} value={v.view}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
              <button className="rounded border border-line px-2.5 py-1 text-xs text-subtle hover:border-faint hover:text-prose" onClick={() => confirm("Reset the dashboard to the default layout?") && save(DEFAULT_LAYOUT)}>
                Reset layout
              </button>
            </>
          )}
          <button
            className={chipCls(locked)}
            onClick={() => {
              setLocked(!locked);
              api("settings", "PATCH", { lock_layout: !locked }).catch(() => {});
            }}
            title="Lock the layout so boxes can't be moved by accident"
          >
            {locked ? "🔒 Locked" : "Lock layout"}
          </button>
        </div>
      </div>
      <div ref={areaRef} className={`relative flex-1 ${drag ? "cursor-grabbing select-none" : ""}`}>
        {drag && <div className="absolute rounded-lg border-2 border-dashed border-accent/60" style={place(drag.preview)} />}
        {size.w > 0 &&
          shownLayout.map((box) => {
            const shown = drag?.id === box.id ? drag.preview : drag?.swap?.id === box.id ? drag.swap : (drag?.pushed[box.id] ?? box);
            const doomed = drag?.removed.includes(box.id);
            return (
              <section
                key={box.id}
                className={`group absolute p-1.5 transition-[left,top,width,height] duration-150 ${drag?.id === box.id ? "z-20 opacity-80 duration-0" : ""} ${doomed ? "opacity-30" : ""}`}
                style={place(shown)}
                aria-label={boxLabel(box.view)}
              >
                <div className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
                  <header
                    className={`flex items-center gap-2 border-b border-line px-3 py-1.5 ${locked ? "" : "cursor-grab active:cursor-grabbing"}`}
                    onPointerDown={(e) => startDrag(e, box, "move")}
                  >
                    {!locked && <span className="text-xs text-faint" aria-hidden>⠿</span>}
                    {locked ? (
                      <span className="text-[11px] uppercase tracking-widest text-faint">{boxLabel(box.view)}</span>
                    ) : (
                      <label className="relative">
                        <span className="text-[11px] uppercase tracking-widest text-faint hover:text-prose">{boxLabel(box.view)} ▾</span>
                        <select
                          className="absolute inset-0 cursor-pointer opacity-0"
                          value={box.view}
                          onChange={(e) => save(layout.map((b) => (b.id === box.id ? { ...b, view: e.target.value as BoxView, opt: undefined } : b)))}
                          aria-label="What this box shows"
                        >
                          {menuViews.map((v) => (
                            <option key={v.view} value={v.view}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {!locked && (
                      <button className="ml-auto px-1 text-sm leading-none text-faint opacity-0 hover:text-prose group-hover:opacity-100" onClick={() => removeBox(box)} aria-label="Remove box" title="Remove box">
                        ×
                      </button>
                    )}
                  </header>
                  <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 py-2">
                    <BoxContent view={box.view} opt={box.opt} data={data} onOpt={(o) => save(layout.map((b) => (b.id === box.id ? { ...b, opt: o || undefined } : b)))} />
                  </div>
                </div>
                {!locked &&
                  (["n", "s", "e", "w"] as const).map((side) => (
                    <span
                      key={side}
                      onPointerDown={(e) => startDrag(e, box, side)}
                      aria-hidden
                      className={`absolute ${side === "n" ? "inset-x-3 top-0 h-1.5 cursor-ns-resize" : side === "s" ? "inset-x-3 bottom-0 h-1.5 cursor-ns-resize" : side === "e" ? "inset-y-3 right-0 w-1.5 cursor-ew-resize" : "inset-y-3 left-0 w-1.5 cursor-ew-resize"}`}
                    />
                  ))}
                {!locked &&
                  (["nw", "ne", "sw", "se"] as const).map((c) => (
                    <span
                      key={c}
                      onPointerDown={(e) => startDrag(e, box, c)}
                      aria-hidden
                      title="Drag to resize"
                      className={`absolute h-3 w-3 ${c.includes("n") ? "top-0" : "bottom-0"} ${c.includes("w") ? "left-0" : "right-0"} ${c === "nw" || c === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"}`}
                    />
                  ))}
              </section>
            );
          })}
        {shownLayout.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-subtle">Your dashboard is empty.</p>
            <p className="text-sm text-faint">Use “+ Add box” or “Reset layout”.</p>
          </div>
        )}
      </div>
    </div>
  );
}
