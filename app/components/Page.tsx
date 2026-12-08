/** The general page layout: max ~1000px, a title row with the one primary action on the right. */
export default function Page({ title, action, sub, children, wide }: { title: string; action?: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto w-full ${wide ? "max-w-6xl" : "max-w-[1000px]"} px-4 pt-6 pb-16 sm:px-6 sm:pt-8`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium text-prose">{title}</h1>
          {sub && <div className="mt-1 text-sm text-faint">{sub}</div>}
        </div>
        {action && <div className="flex items-center gap-2">{action}</div>}
      </div>
      {children}
    </main>
  );
}

/** One-sentence empty state with a button. */
export function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-5 py-10 text-center">
      <p className="mb-4 text-sm text-subtle">{text}</p>
      {children}
    </div>
  );
}
