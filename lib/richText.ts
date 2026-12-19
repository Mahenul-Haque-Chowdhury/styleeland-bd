// Minimal rich-text allowlist for product descriptions.
// Only bold and italic are supported; everything else is stripped to plain
// text. Newlines are preserved as <br>. Runs on both the client (before save)
// and the server (defence in depth), so it must not depend on the DOM.

const ALLOWED = new Set(["b", "strong", "i", "em"]);

// Must be idempotent: text is sanitised in the editor and again on the server,
// and innerHTML is already escaped. Existing entities are kept as they are, so
// "&" does not grow into "&amp;amp;" on every save.
function escapeText(s: string): string {
  return s
    .replace(/&(?:amp;)+/g, "&amp;")
    .replace(/&(?!(?:amp|lt|gt|quot|nbsp|#39);)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Returns a safe HTML string containing only <b>/<strong>/<i>/<em> tags (no
 * attributes) plus <br>. Any other markup is removed and its text content kept
 * and escaped.
 */
export function sanitizeRichText(input: string): string {
  if (!input) return "";

  // Normalise common block/line breaks to \n first, then to <br> at the end.
  const html = input
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/\s*(p|div)\s*>/gi, "\n")
    .replace(/<\s*(p|div)[^>]*>/gi, "");

  let out = "";
  const tagRe = /<\/?([a-zA-Z0-9]+)[^>]*>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(html)) !== null) {
    out += escapeText(html.slice(lastIndex, match.index));
    lastIndex = tagRe.lastIndex;

    const raw = match[0];
    const name = match[1].toLowerCase();
    const isClosing = raw.startsWith("</");
    if (ALLOWED.has(name)) {
      out += isClosing ? `</${name}>` : `<${name}>`;
    }
    // non-allowed tags: drop the tag, keep surrounding text
  }
  out += escapeText(html.slice(lastIndex));

  // Collapse 3+ newlines, trim, then convert to <br>.
  out = out.replace(/\n{3,}/g, "\n\n").trim().replace(/\n/g, "<br>");

  // Drop empty formatting tags left behind (e.g. "<b></b>").
  let prev;
  do {
    prev = out;
    out = out.replace(/<(b|strong|i|em)>\s*<\/\1>/g, "");
  } while (out !== prev);

  return out.slice(0, 8000);
}

/** Stored description (escaped, <br> line breaks) -> the plain text it reads as. */
export function richTextToPlain(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    // Last, so "&amp;lt;" becomes "&lt;" and not "<".
    .replace(/&(?:amp;)+/g, "&");
}

/** Plain text typed in the admin -> the stored form (escaped, <br> breaks). */
export function plainToRichText(text: string): string {
  return escapeText(text).replace(/\n{3,}/g, "\n\n").trim().replace(/\n/g, "<br>");
}
