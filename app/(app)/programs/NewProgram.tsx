"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PROGRAM_TEMPLATES, PROGRAM_TYPES } from "@/lib/lists";
import Modal from "../../components/Modal";
import { api, btnCls, errMsg, inputCls, labelCls } from "../../ui";

export default function NewProgram() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [template, setTemplate] = useState("postbac");
  const [type, setType] = useState("postbac");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id } = await api<{ id: number }>("programs", "POST", { name, template, type, status: "researching" });
      router.push(`/programs/${id}`);
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  const t = PROGRAM_TEMPLATES.find((x) => x.key === template);

  return (
    <>
      <button className={btnCls} onClick={() => setOpen(true)}>
        + New program
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New program">
        <form onSubmit={create} className="space-y-4">
          <label className="flex flex-col gap-1">
            <span className={labelCls}>Name</span>
            <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Harvard Extension School Premedical Program" className={`${inputCls} py-2`} />
          </label>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1">
              <span className={labelCls}>Start from</span>
              <select
                value={template}
                onChange={(e) => {
                  setTemplate(e.target.value);
                  const tt = PROGRAM_TEMPLATES.find((x) => x.key === e.target.value);
                  if (tt && tt.key !== "blank") setType(tt.type);
                }}
                className={inputCls}
              >
                {PROGRAM_TEMPLATES.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelCls}>Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
                {PROGRAM_TYPES.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {t && t.items.length > 0 && (
            <p className="text-xs text-faint">
              Pre-fills a generic checklist: {t.items.join(", ")}. Edit it to match the program’s real requirements.
            </p>
          )}
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className={btnCls} disabled={busy || !name.trim()}>
            Create
          </button>
        </form>
      </Modal>
    </>
  );
}
