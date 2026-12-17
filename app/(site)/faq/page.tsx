import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about payment, delivery, and returns at Stylee Land.",
};

const faqs = [
  { q: "How do I pay?", a: "Cash on delivery, nationwide. Pay the courier when your parcel arrives." },
  { q: "How long does delivery take?", a: "Inside Dhaka and nearby areas, 1 to 3 working days. Outside Dhaka, 2 to 5 working days." },
  { q: "Can I change my order after placing it?", a: "Yes, call or WhatsApp us before your order ships and we'll update it." },
  { q: "Do you deliver outside Dhaka?", a: "Yes, we deliver nationwide across Bangladesh." },
  { q: "How much is delivery?", a: "Tk 70 inside Dhaka and Tk 120 outside Dhaka. Some products ship free, marked on the product page." },
  { q: "Can I check the product before paying?", a: "Yes. Check your parcel in front of the delivery person, then pay." },
  { q: "What if the product is damaged, wrong or doesn't fit?", a: "Tell us within 7 days of delivery and we will sort it out. See the Return & Replacement page for details." },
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
