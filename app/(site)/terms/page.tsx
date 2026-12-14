import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Stylee Land terms and conditions.",
};

// TODO(styleeland): replace this placeholder with the final Stylee Land Terms & Conditions text (Bangla and English).
export default function TermsPage() {
  return (
    <SimplePage eyebrow="Legal" title="Terms & Conditions">
      <p>
        This page is being prepared for Stylee Land. For any questions, email{" "}
        <a href="mailto:info@styleelandbd.com" className="font-semibold text-ink underline">info@styleelandbd.com</a>{" "}
        or call <a href="tel:+8801577184053" className="font-semibold text-ink underline">01577184053</a>.
      </p>
      <p>Address: Majukhan, Pubail, Gazipur</p>
    </SimplePage>
  );
}
