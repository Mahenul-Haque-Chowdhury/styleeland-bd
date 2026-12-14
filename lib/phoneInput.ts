// Customer phone entry for BD mobile numbers (01XXXXXXXXX, 11 digits).
// Accepts Bangla digits and a pasted +88 / 88 country prefix, drops
// everything else, and caps the result at 11 digits so extra keystrokes
// can't produce an invalid number.
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function normalizePhoneInput(raw: string): string {
  let d = raw.replace(/[০-৯]/g, (c) => String(BN_DIGITS.indexOf(c))).replace(/\D/g, "");
  if (d.startsWith("880") && d.length > 11) d = d.slice(2);
  return d.slice(0, 11);
}

export function isValidBdPhone(phone: string): boolean {
  return /^01[3-9]\d{8}$/.test(phone);
}
