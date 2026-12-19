// Spellings used to guess the district from a free-text delivery address.
// English and Bangla, plus well-known Dhaka areas people write on their own.
const DISTRICTS: Record<string, string> = {
  Dhaka: "dhaka|ঢাকা|uttara|উত্তরা|dhanmondi|ধানমন্ডি|gulshan|গুলশান|banani|বনানী|mirpur|মিরপুর|mohammadpur|মোহাম্মদপুর|badda|বাড্ডা|jatrabari|যাত্রাবাড়ী|savar|সাভার|khilgaon|খিলগাঁও|motijheel|মতিঝিল|rampura|রামপুরা|keraniganj|কেরানীগঞ্জ|bashundhara|বসুন্ধরা|tejgaon|তেজগাঁও",
  Chattogram: "chattogram|chittagong|chattagram|ctg|চট্টগ্রাম|চিটাগাং", Gazipur: "gazipur|গাজীপুর|গাজিপুর|tongi|টঙ্গী", Narayanganj: "narayanganj|narayangonj|নারায়ণগঞ্জ",
  Narsingdi: "narsingdi|narshingdi|নরসিংদী", Munshiganj: "munshiganj|munshigonj|মুন্সিগঞ্জ|মুন্সীগঞ্জ", Manikganj: "manikganj|manikgonj|মানিকগঞ্জ", Tangail: "tangail|টাঙ্গাইল",
  Kishoreganj: "kishoreganj|kishoregonj|kishorganj|কিশোরগঞ্জ", Faridpur: "faridpur|ফরিদপুর", Gopalganj: "gopalganj|gopalgonj|গোপালগঞ্জ", Madaripur: "madaripur|মাদারীপুর",
  Rajbari: "rajbari|রাজবাড়ী|রাজবাড়ি", Shariatpur: "shariatpur|sariatpur|শরীয়তপুর|শরিয়তপুর", Cumilla: "cumilla|comilla|কুমিল্লা", Feni: "feni|ফেনী", Brahmanbaria: "brahmanbaria|b.baria|b-baria|ব্রাহ্মণবাড়িয়া",
  Noakhali: "noakhali|নোয়াখালী", Lakshmipur: "lakshmipur|laxmipur|লক্ষ্মীপুর|লক্ষীপুর", Chandpur: "chandpur|চাঁদপুর", "Cox's Bazar": "cox's bazar|coxs bazar|cox’s bazar|coxbazar|cox bazar|কক্সবাজার",
  Rangamati: "rangamati|রাঙ্গামাটি|রাঙামাটি", Bandarban: "bandarban|বান্দরবান", Khagrachhari: "khagrachhari|khagrachari|খাগড়াছড়ি", Sylhet: "sylhet|সিলেট", Moulvibazar: "moulvibazar|moulovibazar|মৌলভীবাজার",
  Habiganj: "habiganj|habigonj|হবিগঞ্জ", Sunamganj: "sunamganj|sunamgonj|সুনামগঞ্জ", Rajshahi: "rajshahi|রাজশাহী", Bogura: "bogura|bogra|বগুড়া", Pabna: "pabna|পাবনা", Sirajganj: "sirajganj|sirajgonj|সিরাজগঞ্জ",
  Natore: "natore|নাটোর", Naogaon: "naogaon|নওগাঁ", Chapainawabganj: "chapainawabganj|chapai|চাঁপাইনবাবগঞ্জ|চাঁপাই", Joypurhat: "joypurhat|জয়পুরহাট", Khulna: "khulna|খুলনা", Jashore: "jashore|jessore|যশোর",
  Satkhira: "satkhira|সাতক্ষীরা", Bagerhat: "bagerhat|বাগেরহাট", Kushtia: "kushtia|কুষ্টিয়া", Jhenaidah: "jhenaidah|jhenaidha|ঝিনাইদহ", Chuadanga: "chuadanga|চুয়াডাঙ্গা", Meherpur: "meherpur|মেহেরপুর", Magura: "magura|মাগুরা", Narail: "narail|নড়াইল",
  Barishal: "barishal|barisal|বরিশাল", Bhola: "bhola|ভোলা", Patuakhali: "patuakhali|পটুয়াখালী", Pirojpur: "pirojpur|পিরোজপুর", Barguna: "barguna|বরগুনা", Jhalokati: "jhalokati|jhalokathi|ঝালকাঠি",
  Rangpur: "rangpur|রংপুর", Dinajpur: "dinajpur|দিনাজপুর", Kurigram: "kurigram|কুড়িগ্রাম", Gaibandha: "gaibandha|গাইবান্ধা", Nilphamari: "nilphamari|নীলফামারী", Lalmonirhat: "lalmonirhat|লালমনিরহাট", Thakurgaon: "thakurgaon|ঠাকুরগাঁও", Panchagarh: "panchagarh|পঞ্চগড়",
  Mymensingh: "mymensingh|ময়মনসিংহ", Jamalpur: "jamalpur|জামালপুর", Sherpur: "sherpur|শেরপুর", Netrokona: "netrokona|netrakona|নেত্রকোনা|নেত্রকোণা",
};

const pairs = Object.entries(DISTRICTS).flatMap(([name, list]) => list.split("|").map((alias) => [name, alias.normalize("NFC")] as const));
export const districtNames = pairs.map(([name]) => name);
export const districtAliases = pairs.map(([, alias]) => alias);
