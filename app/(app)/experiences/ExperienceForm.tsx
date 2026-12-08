"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EXPERIENCE_STATUSES, PATIENT_CONTACT } from "@/lib/lists";
import type { Experience, Link as LinkT } from "@/lib/types";
import { useApp } from "../../components/AppConfig";
import { api, btnCls, errMsg, ghostCls, inputCls, labelCls, quietBtnCls } from "../../ui";

type Draft = Omit<Experience, "id" | "archived_at" | "created_at" | "updated_at">;

const BLANK: Draft = {
  title: "",
  organization: "",
  category: "cs_clinical",
  clinical: true,
  patient_contact: "direct",
  shadowing_specialty: "",
  shadowing_degree: "",
  city: "",
  state: "",
  country: "USA",
  start_date: null,
  end_date: null,
  status: "active",
  typical_hours_per_week: null,
  anticipated_end_date: null,
  contact_name: "",
  contact_title: "",
  contact_email: "",
  contact_phone: "",
  summary: "",
  meaningful_candidate: false,
  color: "",
  links: [],
};

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export default function ExperienceForm({ initial, onDone }: { initial?: Experience; onDone?: () => void }) {
  const router = useRouter();
  const { categories } = useApp();
  const firstCat = categories.find((c) => c.key === BLANK.category) ?? categories[0];
  const [d, setD] = useState<Draft>(initial ? { ...BLANK, ...initial } : { ...BLANK, category: firstCat?.key ?? "other", clinical: firstCat?.clinical ?? false, patient_contact: firstCat?.clinical ? "direct" : "none" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const cat = categories.find((c) => c.key === d.category);
  const isShadowing = cat?.group === "shadowing";
  const inp = `${inputCls} w-full`;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const payload = { ...d, links: d.links.filter((l) => l.url.trim()) };
      if (initial) {
        await api(`experiences/${initial.id}`, "PATCH", payload);
        router.refresh();
        onDone?.();
      } else {
        const { id } = await api<{ id: number }>("experiences", "POST", payload);
        router.push(`/experiences/${id}`);
        router.refresh();
      }
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  const setLink = (i: number, patch: Partial<LinkT>) => set("links", d.links.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2">
          <input autoFocus={!initial} required value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="ED volunteer, Shadowing Dr. Lee…" className={inp} />
        </Field>
        <Field label="Organization">
          <input value={d.organization} onChange={(e) => set("organization", e.target.value)} className={inp} />
        </Field>
        <Field label="Category">
          <select
            value={d.category}
            onChange={(e) => {
              const c = categories.find((x) => x.key === e.target.value);
              setD((x) => ({ ...x, category: e.target.value, clinical: c?.clinical ?? x.clinical, patient_contact: c?.clinical ? x.patient_contact : "none" }));
            }}
            className={inp}
          >
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
          <label className="flex items-center gap-2 text-sm text-subtle">
            <input type="checkbox" checked={d.clinical} onChange={(e) => set("clinical", e.target.checked)} className="accent-[var(--accent)]" />
            Counts as clinical hours
          </label>
          {d.clinical && (
            <Field label="Patient contact">
              <select value={d.patient_contact} onChange={(e) => set("patient_contact", e.target.value)} className={inputCls}>
                {PATIENT_CONTACT.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        {isShadowing && (
          <>
            <Field label="Specialty">
              <input value={d.shadowing_specialty} onChange={(e) => set("shadowing_specialty", e.target.value)} placeholder="Emergency medicine" className={inp} />
            </Field>
            <Field label="Physician degree">
              <select value={d.shadowing_degree} onChange={(e) => set("shadowing_degree", e.target.value)} className={inp}>
                <option value="">—</option>
                <option>MD</option>
                <option>DO</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Field label="Status">
          <select value={d.status} onChange={(e) => set("status", e.target.value)} className={inp}>
            {EXPERIENCE_STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Start date">
          <input type="date" value={d.start_date ?? ""} onChange={(e) => set("start_date", e.target.value || null)} className={inp} />
        </Field>
        <Field label="End date (blank = ongoing)">
          <input type="date" value={d.end_date ?? ""} onChange={(e) => set("end_date", e.target.value || null)} className={inp} />
        </Field>
        <Field label="Typical hours / week">
          <input
            type="number"
            min="0"
            step="0.25"
            value={d.typical_hours_per_week ?? ""}
            onChange={(e) => set("typical_hours_per_week", e.target.value === "" ? null : Number(e.target.value))}
            className={inp}
          />
        </Field>
        <Field label="Anticipated end">
          <input type="date" value={d.anticipated_end_date ?? ""} onChange={(e) => set("anticipated_end_date", e.target.value || null)} className={inp} />
        </Field>
        <Field label="Color">
          <input type="color" value={d.color || cat?.color || "#8aa498"} onChange={(e) => set("color", e.target.value)} className="h-[34px] w-full rounded border border-line bg-canvas" />
        </Field>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Field label="City">
          <input value={d.city} onChange={(e) => set("city", e.target.value)} className={inp} />
        </Field>
        <Field label="State">
          <input value={d.state} onChange={(e) => set("state", e.target.value)} className={inp} />
        </Field>
        <Field label="Country">
          <input value={d.country} onChange={(e) => set("country", e.target.value)} className={inp} />
        </Field>
      </section>

      <section>
        <p className="mb-2 text-xs text-faint">AMCAS asks for a contact for each experience. Record it now, while you still have it.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact name">
            <input value={d.contact_name} onChange={(e) => set("contact_name", e.target.value)} className={inp} />
          </Field>
          <Field label="Contact title">
            <input value={d.contact_title} onChange={(e) => set("contact_title", e.target.value)} className={inp} />
          </Field>
          <Field label="Contact email">
            <input type="email" value={d.contact_email} onChange={(e) => set("contact_email", e.target.value)} className={inp} />
          </Field>
          <Field label="Contact phone">
            <input type="tel" value={d.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} className={inp} />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <Field label="Summary (2–5 sentences: what you do — facts, not the essay)">
          <textarea rows={4} value={d.summary} onChange={(e) => set("summary", e.target.value)} className={inp} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input type="checkbox" checked={d.meaningful_candidate} onChange={(e) => set("meaningful_candidate", e.target.checked)} className="accent-[var(--accent)]" />
          Possible “most meaningful” entry
        </label>
        <div>
          <span className={labelCls}>Links (e.g. a Drive doc with notes)</span>
          <div className="mt-1 space-y-2">
            {d.links.map((l, i) => (
              <div key={i} className="flex gap-2">
                <input value={l.label} onChange={(e) => setLink(i, { label: e.target.value })} placeholder="Label" className={`${inputCls} w-1/3`} />
                <input value={l.url} onChange={(e) => setLink(i, { url: e.target.value })} placeholder="https://" className={`${inputCls} flex-1`} />
                <button type="button" className={ghostCls} onClick={() => set("links", d.links.filter((_, j) => j !== i))} aria-label="Remove link">
                  ×
                </button>
              </div>
            ))}
            <button type="button" className={ghostCls} onClick={() => set("links", [...d.links, { label: "", url: "" }])}>
              + Add link
            </button>
          </div>
        </div>
      </section>

      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button className={btnCls} disabled={busy || !d.title.trim()}>
          {busy ? "Saving…" : initial ? "Save changes" : "Create experience"}
        </button>
        <button type="button" className={quietBtnCls} onClick={() => (onDone ? onDone() : router.back())}>
          Cancel
        </button>
      </div>
    </form>
  );
}
