import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about payment, delivery, and returns at Stylee Land.",
};

const faqs = [
  { q: "How do I pay?", a: "Cash on delivery, nationwide. Pay the courier when your parcel arrives." },
  { q: "How long does delivery take?", a: "Most orders ship within 48 hours and arrive in 2 to 5 days depending on your location." },
  { q: "Can I change my order after placing it?", a: "Yes, call or WhatsApp us before your order ships and we'll update it." },
  { q: "Do you deliver outside Dhaka?", a: "Yes, we deliver nationwide across Bangladesh." },
];

export default function FaqPage() {
  return (
    <SimplePage eyebrow="Help" title="Frequently asked questions">
      {faqs.map((f) => (
        <div key={f.q}>
          <div className="mb-1 font-semibold text-ink">{f.q}</div>
          <p className="m-0">{f.a}</p>
        </div>
      ))}
    </SimplePage>
  );
}
