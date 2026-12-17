import { PageHeader } from "./PageHeader";

export function SimplePage({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className="vs-fade-in mx-auto max-w-[960px] px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <PageHeader eyebrow={eyebrow} title={title} />
      {/* One-shot fade on load, not scroll-reveal: long legal pages would
          otherwise stay hidden until 10% of them is in view. */}
      <div className="flex flex-col gap-4 rounded-[28px] bg-white p-6 text-[15px] leading-relaxed text-muted ring-1 ring-card-line sm:p-10 [&_h2]:m-0 [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-[22px] [&_h2]:text-ink [&_h3]:font-display [&_h3]:text-ink [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}
