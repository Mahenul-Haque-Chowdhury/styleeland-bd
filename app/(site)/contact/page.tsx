import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Stylee Land for order support and inquiries.",
};

export default function ContactPage() {
  return (
    <SimplePage eyebrow="Get in touch" title="Contact">
      <p>
        Call or WhatsApp <a href="tel:+8801577184053" className="font-semibold text-ink underline">01577184053</a>, available 10am to 10pm for order tracking and returns.
      </p>
      <p>
        Email <a href="mailto:styleeland24@gmail.com" className="font-semibold text-ink underline">styleeland24@gmail.com</a>
      </p>
      <p>
        Facebook <a href="https://www.facebook.com/styleeLandbd" className="font-semibold text-ink underline">facebook.com/styleeLandbd</a>{" "}
        or message us on <a href="https://m.me/styleeLandbd" className="font-semibold text-ink underline">Messenger</a>
      </p>
      <p>
        Address: Majukhan, Pubail, Gazipur
      </p>
    </SimplePage>
  );
}
