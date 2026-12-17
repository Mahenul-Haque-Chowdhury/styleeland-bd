import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "About Us",
  description: "Stylee Land BD: hand-picked fashion from Gazipur since 2018. Cash on delivery all over Bangladesh.",
};

export default function AboutPage() {
  return (
    <SimplePage eyebrow="Our story · আমাদের গল্প" title="Hung with care">
      <p>
        Stylee Land started in 2018 with a simple idea: every piece on our rail should be something we&apos;d happily wear
        ourselves. We pick each style for its fabric, fit and finish before it ever reaches our page.
      </p>
      <p>From our home in Gazipur we ship to every corner of Bangladesh, and you only pay when the parcel is in your hands.</p>
      <dl className="m-0 mt-2 grid grid-cols-3 gap-3 border-y border-hairline py-6">
        {[
          ["2018", "Since"],
          ["64", "Districts served"],
          ["COD", "Pay on delivery"],
        ].map(([k, v]) => (
          <div key={v}>
            <dt className="font-display text-[30px] leading-none text-ink">{k}</dt>
            <dd className="m-0 mt-1.5 text-[12.5px] text-muted-2">{v}</dd>
          </div>
        ))}
      </dl>
      <h2>Get in touch</h2>
      <p>
        Email <a href="mailto:styleeland24@gmail.com" className="font-semibold text-ink underline">styleeland24@gmail.com</a> or
        call <a href="tel:+8801577184053" className="font-semibold text-ink underline">01577184053</a>.
        <br />
        Address: Majukhan, Pubail, Gazipur
      </p>
    </SimplePage>
  );
}
