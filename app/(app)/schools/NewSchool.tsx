"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SCHOOL_DEGREES, SCHOOL_TIERS } from "@/lib/lists";
import Modal from "../../components/Modal";
import { api, btnCls, errMsg, inputCls, labelCls } from "../../ui";

/** "+ Add school": the basics, then the school's page for everything else. */
export default function NewSchool() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState({ name: "", degree: "MD", city: "", state: "", tier: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof d, v: string) => setD((x) => ({ ...x, [k]: v }));

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id } = await api<{ id: number }>("schools", "POST", d);
      router.push(`/schools/${id}?edit=1`);
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  const f = (label: string, el: React.ReactNode) => (
    <label className="flex flex-col gap-1">
      <span className={labelCls}>{label}</span>
      {el}
    </label>
  );

  return (
    <>
      <button className={btnCls} onClick={() => setOpen(true)}>
        + Add school
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a school">
        <form onSubmit={create} className="space-y-4">
          {f("Name", <input autoFocus required value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="University of Colorado School of Medicine" className={`${inputCls} py-2`} />)}
          <div className="grid grid-cols-2 gap-3">
            {f("City", <input value={d.city} onChange={(e) => set("city", e.target.value)} className={inputCls} />)}
            {f("State", <input value={d.state} onChange={(e) => set("state", e.target.value)} placeholder="CO" className={inputCls} />)}
            {f(
              "Degree",
              <select value={d.degree} onChange={(e) => set("degree", e.target.value)} className={inputCls}>
                {SCHOOL_DEGREES.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.label}
                  </option>
                ))}
              </select>
            )}
            {f(
              "Tier",
              <select value={d.tier} onChange={(e) => set("tier", e.target.value)} className={inputCls}>
                <option value="">Not sure yet</option>
                {SCHOOL_TIERS.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="text-xs text-faint">You’ll fill in stats, costs, requirements, dates and notes on the next page.</p>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className={btnCls} disabled={busy || !d.name.trim()}>
            Add school
          </button>
        </form>
      </Modal>
    </>
  );
}
