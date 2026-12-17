import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read the Stylee Land privacy policy.",
};

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 mt-2 font-display text-lg font-bold uppercase tracking-[.02em] text-ink">{children}</h2>;
}

export default function PrivacyPage() {
  return (
    <SimplePage eyebrow="Legal" title="প্রাইভেসি পলিসি / Privacy Policy">
      <p>
        Stylee Land-এ আমরা আপনার ব্যক্তিগত গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দিয়ে থাকি। আপনি আমাদের উপর যে আস্থা ও বিশ্বাস রাখেন,
        সেটি আমরা অত্যন্ত যত্নের সাথে সংরক্ষণ করি।
      </p>
      <p>
        এই প্রাইভেসি পলিসিতে ব্যাখ্যা করা হয়েছে, কীভাবে Stylee Land আপনার ব্যক্তিগত তথ্য সংগ্রহ, ব্যবহার, সংরক্ষণ এবং সুরক্ষা
        প্রদান করে যখন আপনি আমাদের ওয়েবসাইট, অনলাইন প্ল্যাটফর্ম বা সেবা ব্যবহার করেন।
      </p>
      <p>
        আমাদের ওয়েবসাইট বা সেবা ব্যবহার করার মাধ্যমে আপনি এই প্রাইভেসি পলিসিতে উল্লেখিত নিয়ম অনুযায়ী আপনার তথ্য সংগ্রহ ও
        ব্যবহারের জন্য সম্মতি প্রদান করছেন।
      </p>

      <SectionHeading>ব্যবসায়িক তথ্য</SectionHeading>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>ব্যবসার নাম: Stylee Land</li>
        <li>🌐 ওয়েবসাইট: www.styleeland.com</li>
        <li>📧 ইমেইল: styleeland24@gmail.com</li>
        <li>📞 WhatsApp &amp; Call: +880 1577-184053</li>
        <li>📍 ঠিকানা: Majukhan, Pubail, Gazipur</li>
      </ul>

      <SectionHeading>আমরা কোন তথ্য সংগ্রহ করি?</SectionHeading>
      <p>আমাদের ওয়েবসাইট বা সেবা ব্যবহার করার সময় কিছু তথ্য স্বয়ংক্রিয়ভাবে সংগ্রহ হতে পারে, যেমন:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>আইপি ঠিকানা (IP Address)</li>
        <li>ব্যবহৃত ডিভাইস ও ব্রাউজারের বিবরণ</li>
        <li>কুকিজের (Cookies) মাধ্যমে ব্রাউজিং সম্পর্কিত তথ্য</li>
        <li>ওয়েবসাইট ব্যবহারের সাধারণ কার্যকলাপ</li>
      </ul>
      <p>এছাড়াও অর্ডার প্রসেসিং ও সেবার প্রয়োজনে আমরা ব্যবহারকারীর কাছ থেকে সরাসরি কিছু ব্যক্তিগত তথ্য সংগ্রহ করে থাকি, যেমন:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>পূর্ণ নাম</li>
        <li>মোবাইল নম্বর</li>
        <li>ইমেইল ঠিকানা</li>
        <li>পূর্ণাঙ্গ ডেলিভারি ঠিকানা ও পোস্টাল কোড</li>
        <li>অর্ডার ও কেনাকাটা সংক্রান্ত তথ্য</li>
        <li>প্রয়োজনানুসারে পেমেন্ট সম্পর্কিত তথ্য</li>
      </ul>

      <p>অর্ডার ফর্মে সঠিক মোবাইল নম্বর দেওয়ার পর অর্ডার সম্পূর্ণ না করলেও আপনার দেওয়া নাম, নম্বর, ঠিকানা ও পণ্যের তথ্য সংরক্ষিত হয়, যাতে অর্ডার সম্পূর্ণ করতে সহায়তার জন্য আমরা যোগাযোগ করতে পারি।</p>

      <SectionHeading>তথ্য সংগ্রহের উদ্দেশ্য</SectionHeading>
      <p>আমরা ব্যবহারকারীর তথ্য বিভিন্ন গুরুত্বপূর্ণ উদ্দেশ্যে ব্যবহার করি, যেমন:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>অর্ডার নিশ্চিতকরণ, ট্র্যাক করা ও প্রসেসিং</li>
        <li>পণ্য দ্রুত ডেলিভারি সম্পন্ন করা</li>
        <li>কাস্টমার সাপোর্ট ও যোগাযোগ বজায় রাখা</li>
        <li>প্রতারণা প্রতিরোধ ও নিরাপত্তা পর্যবেক্ষণ</li>
        <li>ওয়েবসাইট ও সেবার মান ক্রমাগত উন্নয়ন</li>
        <li>আকর্ষক মার্কেটিং ও প্রোমোশনাল অফার প্রদান</li>
        <li>ব্যবসায়িক বিশ্লেষণ ও অভ্যন্তরীণ রিপোর্টিং</li>
        <li>প্রয়োজনীয় আইনি বাধ্যবাধকতা পরিচালনা</li>
      </ul>

      <SectionHeading>তথ্য শেয়ারিং (Information Sharing)</SectionHeading>
      <p>Stylee Land গ্রাহকের অনুমতি ছাড়া কোনো ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা অনৈতিকভাবে শেয়ার করে না।</p>
      <p>তবে ব্যবসায়িক পরিচালনায় কিছু বিশেষ পরিস্থিতিতে তথ্য শেয়ার করা হতে পারে, যেমন:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>কুরিয়ার ও লজিস্টিক পার্টনারদের সাথে (ডেলিভারির সুবিধার্থে)</li>
        <li>পেমেন্ট গেটওয়ে বা ব্যাংক যাচাইয়ের জন্য</li>
        <li>আইনগত বাধ্যবাধকতা বা সরকারি কর্তৃপক্ষের প্রশাসনিক অনুরোধে</li>
        <li>প্রতারণা প্রতিরোধ ও নিরাপত্তা তদন্তে</li>
      </ul>

      <SectionHeading>আপনার নিয়ন্ত্রণ ও পছন্দ</SectionHeading>
      <p>ব্যবহারকারী যেকোনো সময়:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>আমাদের মার্কেটিং SMS বা ইমেইল বন্ধ করার অনুরোধ (Unsubscribe) করতে পারবেন।</li>
        <li>তার ব্যক্তিগত তথ্য আপডেট বা সংশোধন করতে পারবেন।</li>
        <li>অ্যাকাউন্ট সম্পর্কিত তথ্য আমাদের সার্ভার থেকে মুছে ফেলার (Data Deletion) অনুরোধ করতে পারবেন।</li>
      </ul>

      <SectionHeading>তথ্যের নিরাপত্তা</SectionHeading>
      <p>
        গ্রাহকের ব্যক্তিগত তথ্য সুরক্ষার জন্য আমরা উপযুক্ত টেকনিক্যাল ও প্রশাসনিক নিরাপত্তা ব্যবস্থা গ্রহণ করি। শুধুমাত্র
        অনুমোদিত কর্মীরাই কার্যসম্পাদনের প্রয়োজনে নির্দিষ্ট তথ্যে প্রবেশাধিকার পান।
      </p>
      <p>
        তবে ইন্টারনেটভিত্তিক যোগাযোগ শতভাগ ঝুঁকি মুক্ত নয়, তাই প্রযুক্তিগত অনাকাঙ্ক্ষিত কোনো সমস্যার ক্ষেত্রে Stylee Land
        সর্বোচ্চ সতর্কতামূলক ব্যবস্থা নিশ্চিতে সচেষ্ট থাকে।
      </p>

      <SectionHeading>শিপিং &amp; পেমেন্ট সম্পর্কিত তথ্য</SectionHeading>
      <p>Stylee Land সারা বাংলাদেশে সুনির্দিষ্ট ডেলিভারি সুবিধা প্রদান করে।</p>
      <p className="m-0 font-semibold text-ink">আমাদের কুরিয়ার পার্টনার:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Steadfast Courier</li>
        <li>Pathao Courier</li>
      </ul>
      <p className="m-0 font-semibold text-ink">সম্ভাব্য ডেলিভারি সময়:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>ঢাকা ও আশপাশের এলাকা: ১ থেকে ৩ কার্যদিবস</li>
        <li>ঢাকার বাইরে: ২ থেকে ৫ কার্যদিবস</li>
      </ul>
      <p>
        বর্তমানে আমরা প্রধানত Cash on Delivery (COD) সুবিধা প্রদান করি। তবে বিশেষ কিছু অর্ডার বা পরিস্থিতির ভিত্তিতে
        আংশিক বা পূর্ণাঙ্গ অগ্রিম পেমেন্ট নেওয়া হতে পারে।
      </p>

      <SectionHeading>আপনার অধিকার</SectionHeading>
      <p>আমাদের গ্রাহক হিসেবে আপনার অধিকার রয়েছে:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>আমাদের কাছে আপনার কী তথ্য সংরক্ষিত আছে তা জানার</li>
        <li>যেকোনো ভুল তথ্য সংশোধনের অনুরোধ করার</li>
        <li>ব্যক্তিগত তথ্য মুছে ফেলার বা ব্যবহারে সীমাবদ্ধতা আনার অনুরোধ জানানোর</li>
      </ul>

      <SectionHeading>নীতিমালা পরিবর্তন</SectionHeading>
      <p>
        Stylee Land যেকোনো সময় পূর্ব ঘোষণা ছাড়াই এই প্রাইভেসি পলিসি পরিবর্তন বা পরিমার্জন করার অধিকার সংরক্ষণ করে। ওয়েবসাইটে
        প্রকাশের সাথে সাথেই নতুন নীতিমালা কার্যকর হবে।
      </p>

      <SectionHeading>Privacy Policy</SectionHeading>
      <p>
        At Stylee Land, we highly value and respect your personal privacy. We are fully committed to protecting the trust
        you place in us while using our website, online platforms, and services.
      </p>
      <p>
        This Privacy Policy explains how Stylee Land collects, uses, stores, and safeguards your personal information when
        you interact with our platform.
      </p>
      <p>
        By accessing or using our website and services, you agree to the collection and use of information in accordance
        with this Privacy Policy.
      </p>

      <SectionHeading>Business Information</SectionHeading>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Business Name: Stylee Land</li>
        <li>🌐 Website: www.styleeland.com</li>
        <li>📧 Email: styleeland24@gmail.com</li>
        <li>📞 WhatsApp &amp; Call: +880 1577-184053</li>
        <li>📍 Address: Majukhan, Pubail, Gazipur</li>
      </ul>

      <SectionHeading>What Information We Collect</SectionHeading>
      <p>While browsing or purchasing from our platform, certain non-personal information may automatically be collected, including:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>IP address and location data</li>
        <li>Device characteristics and browser type</li>
        <li>Browsing history and interaction patterns via cookies</li>
        <li>Overall website usage activity</li>
      </ul>
      <p>We also collect personal information explicitly provided by you during account creation or checkout, including:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Full name</li>
        <li>Mobile phone number</li>
        <li>Email address</li>
        <li>Delivery address and postal code</li>
        <li>Order history and transaction details</li>
        <li>Payment details (when applicable)</li>
      </ul>

      <p>Once you enter a valid mobile number in checkout, we save the name, phone number, address, and product details you have entered even if you do not submit the order, so we can contact you to help complete it.</p>

      <SectionHeading>Purpose of Information Collection</SectionHeading>
      <p>We utilize customer information to ensure a smooth shopping experience, specifically for:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Order placement, confirmation, and fulfilment</li>
        <li>Managing product logistics and dispatch</li>
        <li>Providing responsive customer support</li>
        <li>Preventing fraudulent transactions and ensuring system security</li>
        <li>Optimizing website interface and performance</li>
        <li>Delivering tailored promotional campaigns and updates</li>
        <li>Business intelligence, auditing, and analytics</li>
      </ul>

      <SectionHeading>Information Sharing</SectionHeading>
      <p>Stylee Land does not sell, rent, or trade your personal data to third parties under any circumstances.</p>
      <p>Information is shared strictly on a need-to-know basis with trusted partners, including:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Designated courier and logistics providers (for product delivery)</li>
        <li>Payment processing networks (for transaction verification)</li>
        <li>Law enforcement or government bodies upon valid legal request</li>
        <li>Fraud protection agencies when investigating suspicious activity</li>
      </ul>

      <SectionHeading>Your Control and Rights</SectionHeading>
      <p>As a user, you hold full control over your personal data:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>
          <span className="font-semibold text-ink">Marketing Preferences:</span> You may opt-out of promotional emails or
          SMS notifications at any time.
        </li>
        <li>
          <span className="font-semibold text-ink">Data Access &amp; Correction:</span> You can request access to or update
          your stored personal information.
        </li>
        <li>
          <span className="font-semibold text-ink">Data Erasure:</span> You may request the deletion of your account and
          related data from our systems.
        </li>
      </ul>

      <SectionHeading>Data Security</SectionHeading>
      <p>
        We implement reasonable technical and organizational protocols to prevent unauthorized access, disclosure, or
        alteration of your personal data. Access to sensitive data is strictly limited to authorized personnel handling
        operational tasks.
      </p>
      <p>
        While we take rigorous measures, no method of digital transmission over the internet can be guaranteed as
        completely immune to breach.
      </p>

      <SectionHeading>Shipping &amp; Payment Details</SectionHeading>
      <p>Stylee Land provides nationwide home delivery services across Bangladesh.</p>
      <p className="m-0 font-semibold text-ink">Courier Partners:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Steadfast Courier</li>
        <li>Pathao Courier</li>
      </ul>
      <p className="m-0 font-semibold text-ink">Estimated Delivery Timeline:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Dhaka City &amp; Suburbs: 1&ndash;3 business days</li>
        <li>Outside Dhaka: 2&ndash;5 business days</li>
      </ul>
      <p>
        We primarily operate on a Cash on Delivery (COD) model. However, advance payment may be requested for specific
        custom orders, location constraints, or special conditions.
      </p>

      <SectionHeading>Policy Updates</SectionHeading>
      <p>
        Stylee Land reserves the right to update or modify this Privacy Policy at any time without prior notice. Any
        revisions will take effect immediately upon publication on our official website.
      </p>
    </SimplePage>
  );
}
