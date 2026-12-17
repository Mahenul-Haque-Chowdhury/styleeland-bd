const items = [
  {
    title: "Quality guaranteed",
    text: "Hand-picked fabrics, checked piece by piece before they ship.",
    icon: (
      <>
        <path d="M12 3l7 3v5.5c0 4.2-2.8 7.6-7 9.5-4.2-1.9-7-5.3-7-9.5V6l7-3Z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  {
    title: "Real people, quick replies",
    text: "Call or WhatsApp us and we get back to you fast.",
    icon: (
      <>
        <path d="M4 12a8 8 0 0 1 16 0v5a3 3 0 0 1-3 3h-2" />
        <rect x="2.5" y="12" width="4" height="6" rx="1.5" />
        <rect x="17.5" y="12" width="4" height="6" rx="1.5" />
      </>
    ),
  },
  {
    title: "100% cash on delivery",
    text: "Pay the courier after you see the product.",
    icon: (
      <>
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <circle cx="12" cy="12" r="2.6" />
      </>
    ),
  },
  {
    title: "Fast delivery",
    text: "Inside Dhaka 1 to 3 days, outside 2 to 5 days.",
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
    <section className="mx-auto max-w-[1600px] px-3 py-16 sm:px-5 sm:py-20">
      <div data-reveal-group className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.title}
            className="flex flex-col gap-4 rounded-[24px] bg-white p-5 ring-1 ring-card-line transition-shadow duration-300 hover:shadow-card-hover sm:p-7"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-ink text-paper">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
                {item.icon}
              </svg>
            </span>
            <div>
              <div className="mb-1.5 font-display text-[19px] leading-tight text-ink sm:text-[21px]">{item.title}</div>
              <p className="m-0 text-[13px] leading-relaxed text-muted sm:text-[13.5px]">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
