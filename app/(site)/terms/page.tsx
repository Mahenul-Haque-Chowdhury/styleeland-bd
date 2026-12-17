import type { Metadata } from "next";
import { SimplePage } from "@/components/SimplePage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Stylee Land terms and conditions.",
};

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="m-0 mt-2 font-display text-lg font-bold uppercase tracking-[.02em] text-ink">{children}</h2>;
}

export default function TermsPage() {
  return (
    <SimplePage eyebrow="Legal" title="নিয়ম ও শর্তাদি / Terms & Conditions">
      <p>
        Stylee Land-এ স্বাগতম। আমরা এখানে &ldquo;আমরা&rdquo;, &ldquo;আমাদের&rdquo; অথবা &ldquo;Stylee Land&rdquo; নামেও পরিচিত।
        এই ওয়েবসাইট, ফেসবুক পেজ, মোবাইল প্ল্যাটফর্ম অথবা আমাদের যেকোনো অনলাইন সেবা ব্যবহার করার আগে নিচের নিয়মাবলী
        মনোযোগ সহকারে পড়ুন। এই সাইট ব্যবহার করার মাধ্যমে আপনি এই শর্তাবলী মেনে চলতে সম্মত হচ্ছেন। যদি আপনি এই
        শর্তাবলীর সাথে একমত না হন, তাহলে অনুগ্রহ করে আমাদের সেবা ব্যবহার করবেন না।
      </p>

      <SectionHeading>ভূমিকা</SectionHeading>
      <p>
        Stylee Land যেকোনো সময় পূর্ব ঘোষণা ছাড়াই এই নিয়ম ও শর্তাবলীর যেকোনো অংশ পরিবর্তন, সংশোধন, সংযোজন অথবা অপসারণ
        করার অধিকার সংরক্ষণ করে। পরিবর্তনসমূহ ওয়েবসাইটে প্রকাশের সাথে সাথে কার্যকর হবে। নিয়মিত এই পেজ পর্যালোচনা করা
        ব্যবহারকারীর দায়িত্ব। আমাদের সেবা ব্যবহার অব্যাহত রাখার মাধ্যমে আপনি আপডেটকৃত শর্তাবলী মেনে নিচ্ছেন বলে গণ্য
        হবে।
      </p>

      <SectionHeading>ব্যবহারকারী, পাসওয়ার্ড এবং নিরাপত্তা</SectionHeading>
      <p>
        যদি কোনো ব্যবহারকারী আমাদের ওয়েবসাইটে অ্যাকাউন্ট তৈরি করেন, তাহলে সেই অ্যাকাউন্টের নিরাপত্তা এবং গোপনীয়তা
        রক্ষা করা সম্পূর্ণ ব্যবহারকারীর দায়িত্ব। ব্যবহারকারীর অ্যাকাউন্ট ব্যবহার করে সংঘটিত যেকোনো কার্যকলাপের জন্য
        ব্যবহারকারী নিজেই দায়ী থাকবেন।
      </p>
      <p>
        যদি কোনো অননুমোদিত প্রবেশ, পাসওয়ার্ড ফাঁস অথবা নিরাপত্তাজনিত সমস্যা দেখা যায়, তাহলে ব্যবহারকারীকে দ্রুত
        Stylee Land-কে অবহিত করতে হবে। ব্যবহারকারীর অবহেলার কারণে সৃষ্ট কোনো ক্ষতির জন্য Stylee Land দায়ী থাকবে না।
      </p>

      <SectionHeading>সেবা</SectionHeading>
      <p>
        Stylee Land গাজীপুরভিত্তিক একটি ফ্যাশন ও ই-কমার্স ব্র্যান্ড, ২০১৮ সাল থেকে পুরুষ, নারী ও শিশুদের পোশাক এবং
        লাইফস্টাইল পণ্য নিয়ে কাজ করছে। আমরা ওয়েবসাইট ও ফেসবুক পেজের মাধ্যমে সারা বাংলাদেশে গ্রাহকদের সেবা প্রদান করি।
      </p>
      <p>আমাদের পণ্যের মধ্যে রয়েছে:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>টি-শার্ট</li>
        <li>পোলো শার্ট</li>
        <li>শার্ট</li>
        <li>প্যান্ট</li>
        <li>ট্রাউজার</li>
        <li>প্রিমিয়াম ক্যাজুয়াল ওয়্যার</li>
      </ul>
      <p>আমাদের প্রতিটি পণ্য যত্নসহকারে বাছাই ও যাচাই করা হয়, যার মাধ্যমে আমরা উন্নত মান নিশ্চিত করে যুক্তিসঙ্গত মূল্যে পণ্য সরবরাহ করি।</p>

      <SectionHeading>গোপনীয়তা</SectionHeading>
      <p>
        ব্যবহারকারী সম্মতি দিচ্ছেন যে তিনি আমাদের গোপনীয়তা নীতি পড়েছেন এবং তা মেনে চলতে সম্মত। ব্যবহারকারীর ব্যক্তিগত
        তথ্য নিরাপদ রাখার জন্য আমরা যথাসম্ভব নিরাপত্তা ব্যবস্থা গ্রহণ করি। তবে ইন্টারনেটভিত্তিক যোগাযোগ সম্পূর্ণ নিরাপদ
        হবে এমন নিশ্চয়তা প্রদান করা সম্ভব নয়।
      </p>

      <SectionHeading>সীমিত ব্যবহারকারী অধিকার</SectionHeading>
      <p>
        ওয়েবসাইটের কোনো তথ্য, ছবি, ভিডিও, ডিজাইন, লেখা অথবা অন্যান্য কনটেন্ট অনুমতি ছাড়া কপি, পুনঃপ্রকাশ, পরিবর্তন বা
        বাণিজ্যিকভাবে ব্যবহার করা যাবে না।
      </p>
      <p>পূর্ব লিখিত অনুমতি ব্যতীত কোনো কনটেন্ট ব্যবহার করা কপিরাইট এবং মেধা স্বত্ব আইনের লঙ্ঘন হিসেবে বিবেচিত হবে।</p>

      <SectionHeading>ব্যবহারকারীর আচরণ এবং নিয়ম</SectionHeading>
      <p>ব্যবহারকারী সম্মত হচ্ছেন যে তিনি এমন কোনো তথ্য বা কনটেন্ট প্রকাশ, আপলোড বা প্রচার করবেন না যা:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>মানহানিকর</li>
        <li>অশালীন</li>
        <li>বেআইনি</li>
        <li>আপত্তিকর</li>
        <li>বিভ্রান্তিকর</li>
        <li>প্রতারণামূলক</li>
        <li>ক্ষতিকর</li>
      </ul>
      <p>কোনো ভাইরাস, ক্ষতিকর সফটওয়্যার অথবা সিস্টেম ক্ষতিগ্রস্ত করতে পারে এমন কার্যকলাপ সম্পূর্ণ নিষিদ্ধ।</p>

      <SectionHeading>বিশেষ ছাড় ও অফার</SectionHeading>
      <p>Stylee Land যেকোনো সময় বিশেষ অফার, ডিসকাউন্ট অথবা প্রোমোশনাল সুবিধা প্রদান করতে পারে। তবে একাধিক অফার একসাথে প্রযোজ্য নাও হতে পারে।</p>
      <p>বিশেষ ছাড়, কুপন অথবা প্রোমোশনাল অফার কোম্পানির নির্ধারিত শর্ত অনুযায়ী প্রযোজ্য হবে।</p>

      <SectionHeading>পণ্যের বিবরণ</SectionHeading>
      <p>
        আমরা যথাসম্ভব সঠিকভাবে পণ্যের বিবরণ, ছবি এবং তথ্য প্রদর্শনের চেষ্টা করি। তবে ডিভাইসের স্ক্রিন, লাইটিং অথবা
        প্রযুক্তিগত কারণে পণ্যের রঙ বা ডিজাইনে সামান্য পার্থক্য থাকতে পারে।
      </p>
      <p>Stylee Land কোনো তথ্য সম্পূর্ণ ত্রুটিমুক্ত হবে এমন নিশ্চয়তা প্রদান করে না।</p>

      <SectionHeading>তৃতীয় পক্ষের সাইটের লিঙ্ক</SectionHeading>
      <p>আমাদের ওয়েবসাইটে তৃতীয় পক্ষের ওয়েবসাইটের লিঙ্ক থাকতে পারে। এসব সাইটের কনটেন্ট, নিরাপত্তা অথবা কার্যক্রমের জন্য Stylee Land দায়ী নয়।</p>

      <SectionHeading>Stylee Land-এর অপব্যবহার</SectionHeading>
      <p>
        ব্যবহারকারীরা ওয়েবসাইটে আপলোড করা যেকোনো কনটেন্টের জন্য সম্পূর্ণভাবে দায়ী থাকবেন। কপিরাইট লঙ্ঘন, প্রতারণা, ভুয়া
        তথ্য প্রদান অথবা অনৈতিক কার্যকলাপ শনাক্ত হলে কোম্পানি প্রয়োজনীয় আইনি ব্যবস্থা গ্রহণ করতে পারবে।
      </p>

      <SectionHeading>অর্ডার গ্রহণ এবং মূল্য নির্ধারণ</SectionHeading>
      <p>কিছু পরিস্থিতিতে কোনো অর্ডার গ্রহণ, বাতিল অথবা প্রত্যাখ্যান করার অধিকার Stylee Land সংরক্ষণ করে।</p>
      <p>আমরা যেকোনো সময়:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>পণ্যের মূল্য পরিবর্তন</li>
        <li>স্টক আপডেট</li>
        <li>অর্ডার বাতিল</li>
        <li>অতিরিক্ত তথ্য যাচাই করতে পারি।</li>
      </ul>

      <SectionHeading>ট্রেডমার্ক এবং কপিরাইট</SectionHeading>
      <p>ওয়েবসাইটের সকল ডিজাইন, লোগো, কনটেন্ট, ছবি, লেখা এবং অন্যান্য উপাদান Stylee Land অথবা সংশ্লিষ্ট মালিকদের সম্পত্তি। অনুমতি ছাড়া এগুলো ব্যবহার করা যাবে না।</p>

      <SectionHeading>প্রত্যাবর্তন এবং প্রতিস্থাপন নীতি (Return &amp; Exchange)</SectionHeading>
      <p>গ্রাহকের সন্তুষ্টি আমাদের অগ্রাধিকার। যদি কোনো পণ্য ক্ষতিগ্রস্ত, ভুল অথবা সাইজ সমস্যাযুক্ত হয়, তাহলে এক্সচেঞ্জের সুবিধা প্রদান করা হবে।</p>
      <p className="m-0 font-semibold text-ink">এক্সচেঞ্জের শর্তাবলী:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>পণ্য গ্রহণের ৩ দিনের মধ্যে আমাদের অবহিত করতে হবে</li>
        <li>পণ্য সম্পূর্ণ অব্যবহৃত ও আসল অবস্থায় থাকতে হবে</li>
        <li>অরিজিনাল ট্যাগ এবং প্যাকেজিং অক্ষত থাকতে হবে</li>
      </ul>

      <SectionHeading>রিটার্ন এবং প্রতিস্থাপনের কারণ</SectionHeading>
      <p>নিম্নোক্ত কারণে রিটার্ন অথবা এক্সচেঞ্জ প্রযোজ্য হতে পারে:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>ভুল পণ্য ডেলিভারি হলে</li>
        <li>ক্ষতিগ্রস্ত বা ত্রুটিপূর্ণ পণ্য পেলে</li>
        <li>সাইজ সমস্যা হলে</li>
        <li>ডিজাইন বা রঙের অসামঞ্জস্যতা থাকলে</li>
      </ul>

      <SectionHeading>প্রত্যর্পণ নীতি (Refund Policy)</SectionHeading>
      <p>
        বর্তমানে Stylee Land শুধুমাত্র Cash on Delivery (COD) এবং নির্ধারিত অনলাইন পেমেন্ট মাধ্যমে অর্ডার গ্রহণ করে। তাই
        অধিকাংশ ক্ষেত্রে রিফান্ডের পরিবর্তে এক্সচেঞ্জ সুবিধা প্রদান করা হয়।
      </p>
      <p>বিশেষ পরিস্থিতিতে কোম্পানির যাচাই ও অনুমোদনের ভিত্তিতে রিফান্ড প্রক্রিয়া করা হতে পারে।</p>

      <SectionHeading>অর্ডার বাতিলকরণ</SectionHeading>
      <p>অর্ডার কনফার্ম হওয়ার আগে গ্রাহক অর্ডার বাতিল করতে পারবেন। অর্ডার কনফার্ম এবং শিপমেন্ট প্রক্রিয়া শুরু হওয়ার পর বাতিলকরণ অনুরোধ গ্রহণযোগ্য নাও হতে পারে।</p>

      <SectionHeading>সরকারি আইন</SectionHeading>
      <p>এই নিয়ম ও শর্তাবলী বাংলাদেশের প্রচলিত আইন অনুযায়ী পরিচালিত হবে এবং যেকোনো বিরোধ ঢাকার আদালতের অধীন বিবেচিত হবে।</p>

      <SectionHeading>আইনি বিরোধ</SectionHeading>
      <p>ব্যবহারকারী এবং Stylee Land-এর মধ্যে কোনো বিরোধ সৃষ্টি হলে উভয় পক্ষ পারস্পরিক আলোচনার মাধ্যমে সমাধানের চেষ্টা করবে। প্রয়োজনে বিষয়টি বাংলাদেশের আইন অনুযায়ী নিষ্পত্তি করা হবে।</p>

      <SectionHeading>প্রতারণামূলক/সন্দেহজনক অর্ডার বাতিলকরণ</SectionHeading>
      <p>নিরাপদ কেনাকাটার অভিজ্ঞতা নিশ্চিত করার জন্য আমরা নিয়মিত অর্ডার পর্যবেক্ষণ করি। সন্দেহজনক কার্যকলাপ বা ভুয়া অর্ডার শনাক্ত হলে কোম্পানি পূর্ব ঘোষণা ছাড়াই তা বাতিল করার অধিকার সংরক্ষণ করে।</p>

      <SectionHeading>ক্ষতিপূরণ</SectionHeading>
      <p>ব্যবহারকারীর কোনো বেআইনি কার্যকলাপ, শর্ত লঙ্ঘন অথবা তৃতীয় পক্ষের ক্ষতির কারণে কোম্পানির কোনো ক্ষতি হলে ব্যবহারকারী তার জন্য সম্পূর্ণ দায়ী থাকবেন।</p>

      <SectionHeading>ওয়ারেন্টির অস্বীকৃতি ও দায়ের সীমাবদ্ধতা</SectionHeading>
      <p>ওয়েবসাইটের সকল তথ্য যথাসম্ভব নির্ভুল রাখার চেষ্টা করা হয়। তবে প্রযুক্তিগত ত্রুটি, সার্ভার সমস্যা অথবা সাময়িক সেবা বিঘ্নের জন্য Stylee Land দায়ী থাকবে না।</p>

      <SectionHeading>পেমেন্ট এবং শিপিং</SectionHeading>
      <p>আমরা সারা বাংলাদেশে হোম ডেলিভারি সুবিধা প্রদান করি। ডেলিভারির সময় অঞ্চল এবং পরিস্থিতির ওপর নির্ভর করে পরিবর্তিত হতে পারে।</p>

      <SectionHeading>ক্ষতির ঝুঁকি</SectionHeading>
      <p>পণ্য গ্রাহকের কাছে সফলভাবে হস্তান্তরের পর ক্ষতি অথবা ঝুঁকির দায় সম্পূর্ণ গ্রাহকের ওপর বর্তাবে।</p>

      <SectionHeading>সমাপ্তি</SectionHeading>
      <p>Stylee Land যেকোনো সময় ব্যবহারকারীর সেবা ব্যবহার সীমিত বা বন্ধ করার অধিকার সংরক্ষণ করে যদি ব্যবহারকারী এই শর্তাবলী লঙ্ঘন করেন অথবা অনৈতিক কার্যকলাপে জড়িত থাকেন।</p>

      <SectionHeading>Terms and Conditions</SectionHeading>
      <p>
        Welcome to Stylee Land. Throughout this platform, we may be referred to as &ldquo;we,&rdquo; &ldquo;our,&rdquo; or
        &ldquo;Stylee Land.&rdquo; Before using our website, Facebook page, mobile platform, or any of our online services,
        please carefully read the following Terms and Conditions. By accessing or using our services, you acknowledge and
        agree to comply with these terms. If you do not agree with any part of these Terms and Conditions, please refrain
        from using our services.
      </p>

      <SectionHeading>Introduction</SectionHeading>
      <p>
        Stylee Land reserves the right to change, modify, update, or remove any part of these Terms and Conditions at any
        time without prior notice. Any changes will become effective immediately upon being published on the website.
        Users are encouraged to review this page regularly. Continued use of our services after updates are posted
        constitutes acceptance of the revised Terms and Conditions.
      </p>

      <SectionHeading>User Account, Password, and Security</SectionHeading>
      <p>
        If a user creates an account on our website, the user is solely responsible for maintaining the confidentiality
        and security of their account information and password. The user accepts full responsibility for all activities
        conducted under their account.
      </p>
      <p>
        If any unauthorized access, password breach, or security issue occurs, the user must notify Stylee Land
        immediately. Stylee Land will not be liable for any loss or damage resulting from the user&rsquo;s failure to
        maintain account security.
      </p>

      <SectionHeading>Services</SectionHeading>
      <p>
        Stylee Land is a Gazipur-based fashion and e-commerce brand, offering clothing and lifestyle products for men, women
        and kids since 2018. We serve customers all over Bangladesh through our website and Facebook page.
      </p>
      <p>Our product categories include:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>T-Shirts</li>
        <li>Polo Shirts</li>
        <li>Casual &amp; Formal Shirts</li>
        <li>Pants &amp; Trousers</li>
        <li>Activewear &amp; Jerseys</li>
        <li>Modern Lifestyle Apparel</li>
      </ul>
      <p>
        Every product is hand-picked and checked before it is listed, allowing us to maintain high quality standards while
        offering products at competitive prices.
      </p>

      <SectionHeading>Privacy</SectionHeading>
      <p>
        By using our services, users acknowledge that they have read and agreed to our privacy practices. We take
        reasonable measures to protect users&rsquo; personal information and maintain confidentiality. However, no online
        communication or data transmission can be guaranteed to be completely secure.
      </p>

      <SectionHeading>Limited User Rights</SectionHeading>
      <p>
        No content from this website, including text, graphics, logos, images, videos, or designs, may be copied,
        reproduced, modified, distributed, or commercially used without prior written permission from Stylee Land.
      </p>
      <p>Unauthorized use of any website content may violate copyright and intellectual property laws.</p>

      <SectionHeading>User Conduct and Rules</SectionHeading>
      <p>Users agree not to upload, publish, transmit, or distribute any content that is:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Defamatory or offensive</li>
        <li>Illegal or harmful</li>
        <li>Obscene or objectionable</li>
        <li>Fraudulent or misleading</li>
      </ul>
      <p>
        Users are strictly prohibited from transmitting viruses, malicious software, or engaging in any activity that may
        harm the website, services, or other users.
      </p>

      <SectionHeading>Special Discounts &amp; Promotions</SectionHeading>
      <p>
        Stylee Land may occasionally offer promotional discounts, coupon offers, or special campaigns. However, multiple
        promotional offers may not be combined unless explicitly stated.
      </p>
      <p>All discounts and promotional campaigns are subject to company policies and specific terms.</p>

      <SectionHeading>Product Description</SectionHeading>
      <p>
        We strive to ensure that all product descriptions, images, and information displayed on our website are as
        accurate as possible. However, due to lighting conditions, device display settings, or technical limitations,
        slight differences in color or appearance may occur.
      </p>
      <p>
        Stylee Land does not guarantee that all product descriptions or website content will always be completely accurate,
        complete, or error-free.
      </p>

      <SectionHeading>Links to Third-Party Sites</SectionHeading>
      <p>
        Our website may contain links to third-party websites for user convenience. Stylee Land has no control over these
        external websites and is not responsible for their content, security, or practices.
      </p>

      <SectionHeading>Misuse of Stylee Land</SectionHeading>
      <p>
        Users are solely responsible for any content they upload or share through our platforms. Stylee Land reserves the
        right to take appropriate action against any misuse, including copyright violations, fraudulent activities,
        false information, or unethical behavior.
      </p>

      <SectionHeading>Order Acceptance and Pricing</SectionHeading>
      <p>Stylee Land reserves the right to refuse, cancel, or limit any order at its sole discretion.</p>
      <p>We reserve the right to:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Change product prices at any time</li>
        <li>Update stock availability</li>
        <li>Request additional verification details</li>
        <li>Cancel orders due to technical errors or stock limitations</li>
      </ul>
      <p>All prices displayed on the website are subject to change without prior notice.</p>

      <SectionHeading>Trademark and Copyright</SectionHeading>
      <p>
        All trademarks, logos, designs, content, graphics, text, and materials displayed on this website are the property
        of Stylee Land or their respective owners. No material from this website may be used or reproduced without prior
        authorization.
      </p>

      <SectionHeading>Return and Replacement Policy</SectionHeading>
      <p>
        Customer satisfaction is our priority. If a customer receives a damaged, defective, incorrect, or size-mismatched
        product, we offer hassle-free exchange facilities.
      </p>
      <p className="m-0 font-semibold text-ink">Conditions for exchange:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Customers must contact us within 3 days of receiving the delivery.</li>
        <li>The product must remain unused and in original condition.</li>
        <li>Original tags and packaging must be intact.</li>
      </ul>

      <SectionHeading>Reasons for Return and Replacement</SectionHeading>
      <p>Returns or exchanges may be accepted for the following reasons:</p>
      <ul className="m-0 list-disc space-y-1 pl-5">
        <li>Wrong product delivered</li>
        <li>Damaged or defective item</li>
        <li>Size mismatch</li>
        <li>Design or color inconsistency</li>
      </ul>

      <SectionHeading>Refund Policy</SectionHeading>
      <p>
        Currently, Stylee Land primarily processes orders via Cash on Delivery (COD) and authorized payment gateways.
        Therefore, in most cases, exchange facilities are provided instead of direct monetary refunds.
      </p>
      <p>Refunds may only be processed under exceptional circumstances after thorough company verification and approval.</p>

      <SectionHeading>Order Cancellation</SectionHeading>
      <p>
        Customers may cancel an order before order confirmation. Once an order has been confirmed and shipment processing
        has commenced, cancellation requests may no longer be accepted.
      </p>

      <SectionHeading>Governing Law</SectionHeading>
      <p>
        These Terms and Conditions shall be governed and interpreted in accordance with the laws of Bangladesh. Any
        disputes arising from the use of this website shall fall under the jurisdiction of the courts of Dhaka,
        Bangladesh.
      </p>

      <SectionHeading>Legal Disputes</SectionHeading>
      <p>
        In the event of any dispute between the user and Stylee Land, both parties agree to attempt resolution through
        mutual discussion. If unresolved, disputes shall be settled according to applicable Bangladeshi laws.
      </p>

      <SectionHeading>Fraudulent Order Cancellation</SectionHeading>
      <p>
        To ensure a safe shopping experience, Stylee Land regularly monitors transactions and activities. Suspicious,
        fraudulent, or harmful activities may result in immediate order cancellation without prior notice.
      </p>

      <SectionHeading>Indemnification</SectionHeading>
      <p>
        Users agree to compensate and hold harmless Stylee Land against any claims, damages, liabilities, or expenses
        arising from violations of these Terms and Conditions or unlawful activities conducted by the user.
      </p>

      <SectionHeading>Disclaimer of Warranty / Limitation of Liability</SectionHeading>
      <p>
        While we strive to maintain accurate information and uninterrupted services, Stylee Land does not guarantee that
        the website will always remain error-free, secure, or continuously available. Stylee Land shall not be liable for
        any direct, indirect, incidental, or consequential damages arising from the use of the website or services.
      </p>

      <SectionHeading>Payment and Shipping</SectionHeading>
      <p>
        We provide nationwide delivery services across Bangladesh. Delivery timelines may vary depending on destination,
        courier efficiency, weather conditions, or unforeseen events.
      </p>

      <SectionHeading>Risk of Loss</SectionHeading>
      <p>
        The risk of loss or damage to products transfers completely to the customer once the product has been
        successfully delivered.
      </p>

      <SectionHeading>Termination</SectionHeading>
      <p>
        Stylee Land reserves the right to suspend or terminate access to our services if a user violates these Terms and
        Conditions or engages in unauthorized activities.
      </p>
    </SimplePage>
  );
}
