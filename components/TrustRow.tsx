const items = [
  {
    title: "Quality guaranteed",
    text: "Premium fabrics, stitched and checked piece by piece.",
    icon: (
      <>
        <path d="M12 3l7 3v5.5c0 4.2-2.8 7.6-7 9.5-4.2-1.9-7-5.3-7-9.5V6l7-3Z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  {
    title: "Support 24/7",
    text: "Call or WhatsApp us any hour, we answer.",
    icon: (
      <>
        <path d="M4 12a8 8 0 0 1 16 0v5a3 3 0 0 1-3 3h-2" />
        <rect x="2.5" y="12" width="4" height="6" />
        <rect x="17.5" y="12" width="4" height="6" />
      </>
    ),
  },
  {
    title: "100% cash on delivery",
    text: "Pay the courier after you see the product.",
    icon: (
      <>
        <rect x="2.5" y="6" width="19" height="12" />
        <circle cx="12" cy="12" r="2.6" />
      </>
    ),
  },
  {
    title: "Fast delivery",
    text: "Inside Dhaka 24 to 48h, outside 2 to 4 days.",
    icon: (
      <>
        <path d="M2.5 16V7h11v9" />
        <path d="M13.5 10h4l3.5 3.5V16h-7.5" />
        <circle cx="6.5" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </>
    ),
  },
];

export function TrustRow() {
  return (
    <section data-reveal className="border-b border-hairline bg-paper">
      <div className="mx-auto grid max-w-[1600px] gap-8 p-[44px_20px]" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
        {items.map((item) => (
          <div key={item.title} className="flex items-start gap-3.5">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ff0000" strokeWidth="1.6" className="flex-none">
              {item.icon}
            </svg>
            <div>
              <div className="mb-1.5 text-[12.5px] font-bold uppercase tracking-[.16em]">{item.title}</div>
              <p className="m-0 text-[13.5px] leading-relaxed text-muted">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
