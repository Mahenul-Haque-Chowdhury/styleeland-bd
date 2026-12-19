// Colour names typed in the admin -> the circle shown next to them.
const COLOURS: Record<string, string> = {
  black: "#111418", "jet black": "#0b0c0e", "washed black": "#3a3b3e", white: "#ffffff", "off white": "#f3efe6",
  ivory: "#f7f2e2", cream: "#f3e8cf", beige: "#e3c28c", nude: "#e3bfa5", sand: "#d9c4a0", stone: "#bdb3a2", taupe: "#8f8175",
  grey: "#8d9196", ash: "#a7a9ac", silver: "#c3c6ca", charcoal: "#43464c", "charcoal grey": "#4a4d53", graphite: "#3c3f45",
  slate: "#5c6773", "slate grey": "#66707c", "heather grey": "#c6c8cc", smoke: "#9a9da1",
  red: "#c62f2f", maroon: "#6e1f2b", burgundy: "#6b1a2e", wine: "#652033", crimson: "#b3152f", cherry: "#a5182f", brick: "#9c4334", rust: "#a8502b",
  pink: "#e79bb5", "light pink": "#f6c3de", "hot pink": "#e5347f", "baby pink": "#f6cbd6", magenta: "#c22c82", fuchsia: "#cf2f8f",
  rose: "#cf6679", "dusty rose": "#c4607c", blush: "#eebfbe", coral: "#f0745e", salmon: "#ee8f7c", peach: "#f7bf9b",
  orange: "#e9853b", "burnt orange": "#bd5722", mustard: "#d1a22c", yellow: "#f1cd3a", buttercup: "#f2cf55", lemon: "#f5e260", gold: "#c9a13d",
  green: "#3d8a5a", "light green": "#b5c8b0", olive: "#6b6b3a", "olive green": "#4a6630", "army green": "#4d5634", "bottle green": "#17442f",
  "forest green": "#23532f", emerald: "#118a5f", mint: "#a9dcc3", sage: "#9caf8b", lime: "#a6cf3f", pistachio: "#b9cf95",
  teal: "#1f7a7c", turquoise: "#3fbfb9", aqua: "#7fd3d6", cyan: "#39b7cf", petrol: "#1c5560",
  blue: "#2f5fb3", "light blue": "#9cc0e6", "deep blue": "#1d3c7a", "sky blue": "#86c1ea", sky: "#86c1ea", "baby blue": "#b5d5ee",
  "royal blue": "#2449b8", "ice blue": "#cfe2ee", "powder blue": "#b6cfe0", "steel blue": "#4d7697", "mid blue": "#4f7bb0", "medium blue": "#4f7bb0",
  navy: "#1b2a4a", "navy blue": "#111c40", "midnight blue": "#141d3a", midnight: "#141d3a", cobalt: "#2149a8",
  denim: "#4a6a92", "denim blue": "#4a6a92", indigo: "#37407e", "slate indigo": "#49527a", "dark slate indigo": "#2f3653",
  purple: "#74459a", violet: "#7a55b5", lavender: "#c1b2df", lilac: "#cbb0d8", plum: "#62304f", mauve: "#a77c95",
  brown: "#70492f", chocolate: "#4c3023", coffee: "#573d2e", mocha: "#7e6150", camel: "#b98a56", tan: "#c69c6d", khaki: "#8f7048", copper: "#b06a3f", bronze: "#8c6a3b",
};
const SPELLING: Record<string, string> = { gray: "grey", offwhite: "off white", skyblue: "sky blue", "navyblue": "navy blue", golden: "gold", violate: "violet" };
const MIXED = /\b(mix|mixed|multi|multicolou?r|multicolou?red|assorted|rainbow)\b/;
const RAINBOW = "conic-gradient(#c62f2f, #d1a22c, #3d8a5a, #2f5fb3, #a77c95, #c62f2f)";

/** Move a hex colour towards black (0) or white (255). */
function shade(hex: string, target: number, amount: number): string {
  const part = (i: number) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - amount) + target * amount).toString(16).padStart(2, "0");
  return `#${part(1)}${part(3)}${part(5)}`;
}

function single(name: string): string | null {
  const words = name.split(/[^a-z]+/).filter(Boolean).flatMap((w) => (SPELLING[w] ?? w).split(" "));
  // Longest known run of words; the last one wins ("rose gold" is a gold).
  for (let size = words.length; size > 0; size--) {
    for (let i = words.length - size; i >= 0; i--) {
      const hex = COLOURS[words.slice(i, i + size).join(" ")];
      if (!hex) continue;
      const rest = words.filter((_, j) => j < i || j >= i + size);
      if (rest.some((w) => /^(dark|deep)$/.test(w))) return shade(hex, 0, 0.35);
      if (rest.some((w) => /^(light|pale|soft|pastel)$/.test(w))) return shade(hex, 255, 0.45);
      return hex;
    }
  }
  return null;
}

/** CSS background for a colour name, or null when the name isn't a known colour. */
export function swatchFor(name: string): string | null {
  const text = name.toLowerCase().trim();
  if (MIXED.test(text)) return RAINBOW;
  const parts = text.split(/\s*(?:\+|&|\/|\band\b)\s*/).filter(Boolean).map(single);
  if (parts.length === 2 && parts[0] && parts[1]) return `linear-gradient(135deg, ${parts[0]} 50%, ${parts[1]} 50%)`;
  if (parts.length > 2) return RAINBOW;
  return single(text);
}
