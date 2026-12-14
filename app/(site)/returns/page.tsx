import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Return & Replacement",
  description: "Stylee Land return and replacement policy.",
};

// TODO(styleeland): replace this placeholder with the final Stylee Land Return & Replacement text (Bangla and English).
export default function ReturnsPage() {
  return (
    <SimplePage eyebrow="Legal" title="Return & Replacement">
      <p>
        This page is being prepared for Stylee Land. For any questions, email{" "}
        <a href="mailto:info@styleelandbd.com" className="font-semibold text-ink underline">info@styleelandbd.com</a>{" "}
        or call <a href="tel:+8801577184053" className="font-semibold text-ink underline">01577184053</a>.
      </p>
      <p>Address: Majukhan, Pubail, Gazipur</p>
    </SimplePage>
  );
}
