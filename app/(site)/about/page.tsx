import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "About Us",
  description: "Stylee Land, a Bangladesh-based fashion brand. Cash on delivery, nationwide.",
};

// TODO(styleeland): replace this placeholder with the final Stylee Land About Us text (Bangla and English).
export default function AboutPage() {
  return (
    <SimplePage eyebrow="Our story" title="About Us">
      <p>
        This page is being prepared for Stylee Land. For any questions, email{" "}
        <a href="mailto:info@styleelandbd.com" className="font-semibold text-ink underline">info@styleelandbd.com</a>{" "}
        or call <a href="tel:+8801577184053" className="font-semibold text-ink underline">01577184053</a>.
      </p>
      <p>Address: Majukhan, Pubail, Gazipur</p>
    </SimplePage>
  );
}
