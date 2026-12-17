import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Returns & Replacement",
  description: "Stylee Land return and replacement policy.",
};

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 mt-2 font-display text-lg font-bold uppercase tracking-[.02em] text-ink">{children}</h2>;
}

export default function ReturnsPage() {
  return (
    <SimplePage eyebrow="Support" title="রিটার্ন ও রিপ্লেসমেন্ট / Return & Replacement">
      <p>
        Stylee Land সবসময় আপনাকে সর্বোচ্চ মানসম্মত, নির্ভুল ও প্রিমিয়াম কোয়ালিটির পণ্য উপহার দিতে প্রতিশ্রুতিবদ্ধ। তবে
        কোনো কারণে যদি আপনার কাছে ক্ষতিগ্রস্ত পণ্য পৌঁছায়, ভুল আইটেম ডেলিভারি হয় কিংবা সাইজ ও ফিটিং আপনার প্রত্যাশা
        অনুযায়ী না হয়, তবে দুশ্চিন্তার কিছু নেই। আমাদের গ্রাহকদের জন্য রয়েছে অত্যন্ত সহজ, দ্রুত এবং নির্ভরযোগ্য
        রিটার্ন ও রিপ্লেসমেন্ট ব্যবস্থা।
      </p>

      <SectionHeading>রিটার্ন ও রিপ্লেসমেন্টের প্রয়োজনীয় শর্তাবলী</SectionHeading>
      <p>কোনো পণ্য রিটার্ন বা এক্সচেঞ্জ করতে চাইলে নিচের শর্তগুলো পূরণ করা আবশ্যক:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>সময়সীমা: ডেলিভারি গ্রহণের পর সর্বোচ্চ ৭ দিনের মধ্যে আমাদের সাপোর্ট টিমকে অবহিত করতে হবে।</li>
        <li>পণ্যের অবস্থা: পণ্যটি অবশ্যই সম্পূর্ণ অব্যবহৃত, না-ধোয়া এবং নতুন অবস্থায় থাকতে হবে।</li>
        <li>ট্যাগ ও প্যাকেজিং: পণ্যের সাথে থাকা মূল প্রাইস ট্যাগ, লেবেল, প্যাকেজিং ব্যাগ এবং এক্সেসরিজ অক্ষত থাকতে হবে।</li>
        <li>প্রোমোশনাল আইটেম: অর্ডারের সাথে কোনো ফ্রি গিফট বা প্রোমোশনাল আইটেম থাকলে সেটিও পণ্যের সাথে ফেরত পাঠাতে হবে।</li>
        <li>যাচাইকরণ: আমাদের কোয়ালিটি কন্ট্রোল টিম পণ্যটি পর্যবেক্ষণ করার পর রিটার্ন বা এক্সচেঞ্জ অনুমোদন করবে।</li>
        <li>স্টক প্রাপ্যতা: স্টকে বিকল্প পণ্য থাকা সাপেক্ষে রিপ্লেসমেন্ট দেওয়া হবে; স্টক না থাকলে রিফান্ড সুবিধা প্রযোজ্য হবে।</li>
        <li>অফেরতযোগ্য ফি: কুরিয়ার ডেলিভারি চার্জ এবং ক্যাশ-অন-ডেলিভারি (COD) সার্ভিস চার্জ অফেরতযোগ্য।</li>
      </ul>

      <SectionHeading>যেসব কারণে রিটার্ন বা রিপ্লেসমেন্ট প্রযোজ্য</SectionHeading>
      <p>আপনি নিম্নোক্ত পরিস্থিতিতে কোনো অতিরিক্ত ঝামেলা ছাড়াই রিটার্ন বা এক্সচেঞ্জের আবেদন করতে পারবেন:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>পণ্য ভাঙা, ছেঁড়া বা ত্রুটিপূর্ণ (Defective) অবস্থায় পেলে</li>
        <li>অর্ডার করা পণ্যের বদলে ভুল পণ্য বা ভুল সাইজ ডেলিভারি হলে</li>
        <li>সঠিক সাইজ বেছে নেওয়ার পরও ফিটিং সমস্যা হলে (সাইজ এক্সচেঞ্জ)</li>
        <li>ছবি বা বিবরণের সাথে পণ্যের রঙ বা ডিজাইনে উল্লেখযোগ্য অসঙ্গতি থাকলে</li>
        <li>প্রিন্ট বা স্টিচিংয়ে (সেলাই) বড় কোনো ত্রুটি থাকলে</li>
      </ul>

      <SectionHeading>সহজ রিটার্ন প্রক্রিয়া (৪টি ধাপ)</SectionHeading>
      <p className="m-0 font-semibold text-ink">ধাপ ১:</p>
      <p className="m-0">পণ্য পাওয়ার ৭ দিনের মধ্যে নিচের যেকোনো মাধ্যমে আমাদের জানান:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>📞 WhatsApp &amp; Call: +880 1577-184053</li>
        <li>📧 Email: styleeland24@gmail.com</li>
        <li>🌐 Website: www.styleeland.com</li>
        <li>📩 Facebook Page: Stylee Land</li>
      </ul>
      <p className="m-0 font-semibold text-ink">ধাপ ২:</p>
      <p className="m-0">সমস্যাটির বিবরণ দিন এবং প্রমাণ হিসেবে একটি স্পষ্ট ছবি বা ভিডিও ক্লিপ পাঠান।</p>
      <p className="m-0 font-semibold text-ink">ধাপ ৩:</p>
      <p className="m-0">আমাদের টিম আবেদনটি অনুমোদন করলে নির্দেশিত উপায়ে পণ্যটি ফেরত পাঠান।</p>
      <p className="m-0 font-semibold text-ink">ধাপ ৪:</p>
      <p className="m-0">পণ্য আমাদের হাতে পৌঁছানোর পর যাচাই শেষেই নতুন পণ্য ডেলিভারি বা রিফান্ড সম্পন্ন করা হবে।</p>

      <SectionHeading>রিফান্ড নীতি (Refund Policy)</SectionHeading>
      <p>রিটার্ন করা পণ্য আমাদের অফিসে পৌঁছানোর পর তা যাচাই সাপেক্ষে রিফান্ড প্রক্রিয়া শুরু হয়:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>রিপ্লেসমেন্ট দেওয়ার মতো স্টক না থাকলে পুরো পণ্যের সমপরিমাণ অর্থ ফেরত দেওয়া হবে।</li>
        <li>শুধুমাত্র অনুমোদিত এবং শর্ত পূরণ করা রিটার্নের ক্ষেত্রেই রিফান্ড প্রদান করা হবে।</li>
        <li>ব্যবহৃত বা গ্রাহক দ্বারা ক্ষতিগ্রস্ত পণ্যে রিফান্ড প্রযোজ্য নয়।</li>
      </ul>
      <p className="m-0 font-semibold text-ink">পেমেন্ট মেথড:</p>
      <p className="m-0">
        বর্তমানে আমরা bKash এবং Nagad-এর মাধ্যমে রিফান্ড প্রদান করে থাকি। (প্রযুক্তিগত কোনো ভুলের কারণে অতিরিক্ত অর্থ
        কাটা হয়ে থাকলে তা যাচাই করে অনতিবিলম্বে ফেরত দেওয়া হয়।)
      </p>
      <p className="m-0 font-semibold text-ink">প্রসেসিং সময়:</p>
      <p className="m-0">সাধারণত রিটার্ন অনুমোদনের ৭ থেকে ১০ কার্যদিবসের মধ্যে রিফান্ড সম্পূর্ণ করা হয়।</p>

      <SectionHeading>গুরুত্বপূর্ণ কিছু নির্দেশাবলী</SectionHeading>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>কাস্টমার সাপোর্ট টিমের সাথে পূর্বযোগাযোগ ও অনুমোদন ছাড়া কোনো পণ্য ফেরত পাঠালে তা গ্রহণযোগ্য হবে না।</li>
        <li>ডিসকাউন্ট, ক্লিয়ারেন্স সেল বা বিশেষ অফারের পণ্যের ক্ষেত্রে সাধারণ রিটার্ন নীতিতে কিছুটা ভিন্নতা থাকতে পারে।</li>
        <li>
          ডিজিটাল স্ক্রিনের ব্রাইটনেস ও কালার সেটিংসের কারণে বাস্তবে কাপড়ের রঙের শেডে সামান্য তারতম্য মনে হতে পারে,
          যা ত্রুটি হিসেবে গণ্য নয়।
        </li>
      </ul>

      <SectionHeading>Return &amp; Replacement Policy</SectionHeading>
      <p>
        At Stylee Land, we strive to supply the whole family with accurately chosen, premium-grade apparel. However, if your
        order arrives damaged, incorrect, or with sizing issues, our streamlined Return &amp; Replacement Policy ensures a
        smooth and stress-free solution.
      </p>

      <SectionHeading>Eligibility Criteria for Return &amp; Replacement</SectionHeading>
      <p>To qualify for an exchange or return, your request must meet the following criteria:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>
          <span className="font-semibold text-ink">Notice Period:</span> You must notify our customer support within 7
          days of receiving your package.
        </li>
        <li>
          <span className="font-semibold text-ink">Product Condition:</span> Items must be completely unworn, unwashed,
          unaltered, and in their original state.
        </li>
        <li>
          <span className="font-semibold text-ink">Original Packaging:</span> All original tags, neck labels, poly bags,
          and accessories must remain attached and undamaged.
        </li>
        <li>
          <span className="font-semibold text-ink">Promotional Items:</span> Any complementary gifts or promotional
          products delivered with the order must be returned as well.
        </li>
        <li>
          <span className="font-semibold text-ink">Verification:</span> All items sent back will undergo quality
          inspection before approval.
        </li>
        <li>
          <span className="font-semibold text-ink">Stock Availability:</span> Replacements depend on current stock. If
          the required item is out of stock, a direct refund will be offered.
        </li>
        <li>
          <span className="font-semibold text-ink">Non-Refundable Fees:</span> Shipping fees and Cash-On-Delivery (COD)
          operational charges are non-refundable.
        </li>
      </ul>

      <SectionHeading>Eligible Reasons for Requesting a Return</SectionHeading>
      <p>You may request a return or exchange under the following circumstances:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Delivery of a damaged, defective, or torn garment</li>
        <li>Receipt of an incorrect item, color, or size relative to your order</li>
        <li>Fit issues requiring a different size exchange</li>
        <li>Major discrepancy between the displayed product image and the physical item</li>
        <li>Manufacturing flaws in print, embroidery, or stitching</li>
      </ul>

      <SectionHeading>Step-by-Step Return Process</SectionHeading>
      <p className="m-0 font-semibold text-ink">Initiate Request:</p>
      <p className="m-0">Contact our support channels within 7 days of delivery:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>📞 WhatsApp &amp; Call: +880 1577-184053</li>
        <li>📧 Email: styleeland24@gmail.com</li>
        <li>🌐 Website: www.styleeland.com</li>
        <li>📩 Facebook Page: Stylee Land</li>
      </ul>
      <p className="m-0 font-semibold text-ink">Provide Details:</p>
      <p className="m-0">Mention your Order ID, reason for return, and attach clear photos/videos showing the issue.</p>
      <p className="m-0 font-semibold text-ink">Dispatch Item:</p>
      <p className="m-0">
        Upon receiving authorization, ship the item back to our designated address following our agent&rsquo;s guidance.
      </p>
      <p className="m-0 font-semibold text-ink">Resolution:</p>
      <p className="m-0">After passing Quality Control, your replacement item will be dispatched, or a refund will be issued.</p>

      <SectionHeading>Refund Policy Details</SectionHeading>
      <p>Once your returned package is received and successfully evaluated by our Quality Control team:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>A full product-value refund will be processed if a replacement item is out of stock.</li>
        <li>Refunds apply exclusively to valid, authorized return cases that meet our guidelines.</li>
        <li>Worn, washed, or customer-damaged products are ineligible for refund or exchange.</li>
      </ul>
      <p className="m-0 font-semibold text-ink">Refund Methods:</p>
      <p className="m-0">
        We issue refunds directly to your bKash or Nagad personal accounts. (Overcharges resulting from digital checkout
        glitches will be refunded promptly upon verification.)
      </p>
      <p className="m-0 font-semibold text-ink">Processing Timeline:</p>
      <p className="m-0">Refunds are typically processed within 7&ndash;10 business days post-approval.</p>

      <SectionHeading>Essential Notes</SectionHeading>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>
          Please do not send items back without obtaining prior authorization from our support team. Unsolicited returns
          will not be processed.
        </li>
        <li>Special conditions or limited exchange rights may apply to items bought during seasonal clearouts or promotional sales.</li>
        <li>
          Minor color variations may occur due to studio lighting or individual display settings and will not be
          categorized as manufacturing defects.
        </li>
      </ul>
    </SimplePage>
  );
}
