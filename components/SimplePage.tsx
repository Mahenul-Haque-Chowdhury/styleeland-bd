export function SimplePage({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className="vs-fade-in mx-auto max-w-[760px] px-5 pb-16 pt-14">
      <div className="mb-2 text-[11px] font-bold uppercase tracking-[.24em] text-accent">{eyebrow}</div>
      <h1
        className="m-0 mb-7 font-display font-extrabold uppercase tracking-[.01em]"
        style={{ fontSize: "clamp(28px,4vw,46px)", lineHeight: 1 }}
      >
        {title}
      </h1>
      {/* Long legal/info pages can run to many screens on mobile -- a
          scroll-triggered [data-reveal] on this whole block would need
          10% of it in view to ever fire, which on a tall page means the
          text stays invisible for a long scroll. A one-shot fade-in on
          page load reads as motion without hiding the content. */}
      <div className="flex flex-col gap-4 text-sm leading-relaxed text-muted">{children}</div>
    </section>
  );
}
