// Turns a stored product description (escaped text, <br> breaks, optional
// <b>/<i>) into structured parts for the product page. Descriptions are usually
// pasted from Facebook/WhatsApp posts, so emoji bullets, **bold** marks and
// hashtag lines are read as formatting. Other emoji are shown as typed.
//
// Inline bold is left as **text** and italic as ITALIC marks for the renderer.
import { richTextToPlain } from "./richText";

export const ITALIC = "\uE000";

export type DetailSection = {
  title: string;
  paras: string[];
  /** mark: a coloured heart/dot used as the bullet; "" means a tick. */
  points: { mark: string; text: string }[];
  specs: { label: string; value: string }[];
  chips: string[];
};
export type ProductDetailsData = { intro: string[]; sections: DetailSection[]; closing: string[] };

const EMOJI = "(?:(?![©®™])\\p{Extended_Pictographic}|\\p{Regional_Indicator}|[\\u{1F3FB}-\\u{1F3FF}]|\\uFE0F|\\u200D)";
const LEAD_EMOJI = new RegExp(`^(?:${EMOJI}|\\s)+`, "u");
const TAIL_EMOJI = new RegExp(`(?:${EMOJI}|\\s)+$`, "u");
// Ticks, dashes, numbers, and the coloured hearts/dots used for colour lists.
const BULLET = /^(?:[✅✔✓☑•💙🖤💗💚🧡🤍🩶💜💛🤎🩷🩵🔴🟠🟡🟢🔵🟣🟤⚫⚪]\uFE0F?\s*|(?:[*\-–]|\d+[.)])\s+)/u;
const HASHTAGS = /^(?:#[^\s#]+\s*)+$/;
const NOISE = /^(?:order now|product details)[:!.]*$/i;

/** Wrap each line of a formatted run, so the marks always pair up per line. */
const mark = (m: string) => (_: string, inner: string) =>
  inner.split(/<br\s*\/?>|\n/i).map((l) => (l.trim() ? m + l.trim() + m : "")).join("\n");

const strip = (s: string) => s.replaceAll("**", "").replaceAll(ITALIC, "").trim();

const bare = (s: string) => s.replace(LEAD_EMOJI, "").replace(TAIL_EMOJI, "");

function tidy(line: string): string {
  const s = line.replace(/^\*([^*\s][^*]*)\*$/, "$1");
  // An odd number of ** means one was never closed: drop them all.
  return (s.split("**").length % 2 === 0 ? s.replaceAll("**", "") : s).trim();
}

export function parseProductDetails(html: string): ProductDetailsData {
  const text = richTextToPlain(
    html.replace(/<(?:b|strong)>([\s\S]*?)<\/(?:b|strong)>/gi, mark("**")).replace(/<(?:i|em)>([\s\S]*?)<\/(?:i|em)>/gi, mark(ITALIC))
  );
  const intro: string[] = [];
  const closing: string[] = [];
  const sections: DetailSection[] = [];
  const prose: string[] = []; // every line in its original order
  let current: DetailSection | null = null;
  let blank = false;

  const open = (title: string) => {
    current = { title, paras: [], points: [], specs: [], chips: [] };
    sections.push(current);
    return current;
  };
  const hasList = (s: DetailSection) => s.points.length + s.specs.length + s.chips.length > 0;

  for (const raw of text.split("\n").map((l) => l.trim())) {
    if (!raw) {
      blank = true;
      continue;
    }
    const bullet = raw.match(BULLET)?.[0].trim() ?? "";
    const isBullet = bullet !== "";
    const mark = /^(?:[✅✔✓☑•*\-–]|\d)/u.test(bullet) ? "" : bullet;
    const line = tidy(isBullet ? raw.replace(BULLET, "") : raw);
    const plain = strip(line);
    const words = bare(plain); // without emoji at either end, for matching only
    if (!plain || HASHTAGS.test(words) || NOISE.test(words)) continue;
    const cur = current as DetailSection | null;
    const started = sections.some((s) => s.title);
    const row = words.match(/^(\d{1,3}|[0-9]?X{0,4}[SML])\s*=\s*(.+)$/i);
    const parts = plain.split("|").map((p) => p.trim()).filter(Boolean);

    if (row) {
      (cur ?? open("")).specs.push({ label: row[1], value: row[2] });
    } else if (parts.length >= 3 && parts.every((p) => p.length <= 24)) {
      (cur ?? open("")).chips.push(...parts);
    } else if (isBullet && !(plain.length > 90 && !started)) {
      const section = cur ?? sections.find((s) => !s.title) ?? open("");
      const spec = plain.match(/^([^:：]{2,40})[:：]\s+(.+)$/);
      if (spec) section.specs.push({ label: `${mark} ${spec[1]}`.trim(), value: spec[2].trim() });
      else section.points.push({ mark, text: line });
    } else if (!isBullet && plain.length <= 70 && (/[?？:：]$/.test(words) || /^\*\*[^*]+\*\*$/.test(bare(line)))) {
      open(plain.replace(/\s*[:：]$/, ""));
      prose.push(`**${plain}**`);
      blank = false;
      continue;
    } else if (!started) {
      // A sentence that merely opens with an emoji keeps it.
      intro.push(/^\p{Extended_Pictographic}/u.test(bullet) ? tidy(raw) : line);
      current = null;
    } else if (cur && !hasList(cur) && !(blank && cur.paras.length)) {
      cur.paras.push(line);
    } else {
      closing.push(line);
      current = null;
    }
    prose.push(line);
    blank = false;
  }

  // Ordinary paragraphs with no list anywhere: leave them as written.
  if (!sections.some(hasList)) return { intro: prose, sections: [], closing: [] };

  return {
    intro,
    closing: [...sections.filter((s) => !hasList(s) && !s.paras.length).map((s) => s.title), ...closing],
    sections: sections.filter((s) => hasList(s) || s.paras.length),
  };
}
