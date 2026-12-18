import Image from "next/image";
import { BADGE_SRC } from "@/lib/badge";
import { getCategories } from "@/lib/products";

const infoLinks = [
  { label: "About Us", href: "/about" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Return & Replacement", href: "/returns" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];
// Social links still set to "#" (no account yet) are hidden until filled in.


const social = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/styleeLandbd",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M13.5 21v-7.9h2.65l.4-3.08H13.5V8.06c0-.89.25-1.5 1.52-1.5h1.63V3.8A21.8 21.8 0 0 0 14.4 3.7c-2.2 0-3.71 1.34-3.71 3.8v2.52H8.03v3.08h2.66V21h2.81Z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M16.5 3c.35 2.1 1.7 3.55 3.9 3.7v2.7c-1.36.06-2.6-.36-3.85-1.18v6.35c0 3.06-2.24 5.43-5.4 5.43-3.1 0-5.5-2.35-5.5-5.32 0-3.05 2.5-5.4 5.6-5.4.32 0 .63.03.93.08v2.8a2.9 2.9 0 0 0-.93-.16c-1.5 0-2.7 1.16-2.7 2.68 0 1.5 1.2 2.63 2.7 2.63 1.55 0 2.77-1.2 2.77-2.9V3h2.48Z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M21.6 7.7a2.8 2.8 0 0 0-1.97-2C18 5.2 12 5.2 12 5.2s-6 0-7.63.5a2.8 2.8 0 0 0-1.97 2C2 9.3 2 12 2 12s0 2.7.4 4.3a2.8 2.8 0 0 0 1.97 2c1.63.5 7.63.5 7.63.5s6 0 7.63-.5a2.8 2.8 0 0 0 1.97-2c.4-1.6.4-4.3.4-4.3s0-2.7-.4-4.3ZM10 15.2V8.8L15.5 12 10 15.2Z" />
      </svg>
    ),
  },
];

export async function Footer() {
  // Departments from the DB (Men, Women, Kids, Home...), so the footer follows the catalog.
  const departments = (await getCategories()).filter((c) => !c.parent);
  const catLinks = [
    ...departments.map((c) => ({
      label: c.name.replace(/\s*accessories$/i, "").replace("LifeStyle", "Lifestyle"),
      href: `/shop/${c.slot.replace(/^cat-/, "")}`,
    })),
    { label: "Combo offers", href: "/combo" },
    { label: "Shop all", href: "/shop" },
  ];

  return (
    <footer className="bg-ink text-paper/78">
      <div
        className="mx-auto grid max-w-[1600px] gap-10 p-[56px_20px_32px]"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))" }}
      >
        <div className="flex flex-col items-start gap-3.5">
          <Image
            src={BADGE_SRC}
            alt="Stylee Land BD"
            width={400}
            height={400}
            className="h-24 w-24"
          />
          <p className="m-0 max-w-62.5 text-[13.5px] leading-relaxed">
            Hand-picked fashion for the whole family, from Gazipur since 2018. Every piece checked by hand.
          </p>
          <div className="mt-1.5 flex gap-2.5">
            {social.filter((s) => s.href !== "#").map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                className="flex h-9 w-9 items-center justify-center border border-paper/25 text-paper transition-colors hover:border-paper/60 hover:text-accent"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[.22em] text-paper">Information</div>
          {infoLinks.map((l) => (
            <a key={l.label} href={l.href} className="vs-underline self-start text-[13.5px] text-paper/78">
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-[.22em] text-paper">Category</div>
          {catLinks.map((l) => (
            <a key={l.href} href={l.href} className="vs-underline self-start text-[13.5px] text-paper/78">
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="text-[11px] font-bold uppercase tracking-[.22em] text-paper">Contact</div>
          <p className="m-0 text-[13px] leading-relaxed">
            <strong className="text-paper">Email</strong>
            <br />
            <a href="mailto:styleeland24@gmail.com" className="vs-underline self-start text-paper/78 hover:text-paper">
              styleeland24@gmail.com
            </a>
          </p>
          <p className="m-0 text-[13px] leading-relaxed">
            <strong className="text-paper">WhatsApp &amp; Call</strong>
            <br />
            <a href="tel:+8801577184053" className="vs-underline self-start text-paper/78 hover:text-paper">
              01577184053
            </a>
          </p>
          <p className="m-0 text-[13px] leading-relaxed">
            <strong className="text-paper">Address</strong>
            <br />
            Majukhan, Pubail, Gazipur
          </p>
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="text-[11px] font-bold uppercase tracking-[.22em] text-paper">Discounts in your inbox</div>
          <p className="m-0 text-[13px] leading-relaxed">Offers first, restocks first. No spam.</p>
          <div className="flex border border-paper/28">
            <input
              placeholder="Email address"
              className="min-w-0 flex-1 border-none bg-transparent p-[13px_14px] text-[13.5px] text-paper outline-none"
            />
            <button className="border-none bg-paper px-4.5 text-[11px] font-bold uppercase tracking-[.16em] text-ink hover:bg-accent hover:text-paper">
              Join
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1600px] flex-wrap justify-between gap-2.5 border-t border-paper/14 p-[18px_20px] text-xs text-paper/55">
        <span>© 2026 Stylee Land. All rights reserved.</span>
        <span>
          Powered by{" "}
          <a href="https://grayvally.tech" target="_blank" rel="noopener noreferrer" className="font-semibold text-paper/80 hover:text-paper">
            GrayVally Software Solutions
          </a>
        </span>
      </div>
    </footer>
  );
}
