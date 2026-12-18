// components/LandingDescription.tsx
// Turns a product's plain-text description into a clean card for the landing page:
//   "* Title: body", "✅ text", "✔️ text" -> bullet (bold title if there is one)
//   "Short line?" / "Short line:" -> subheading
//   anything else     -> paragraph
// WhatsApp/Facebook leftovers (**bold** marks, hashtag lines) are dropped.
// The admin editor saves line breaks as <br> and escapes & < >, so those are
// turned back into plain text first. Descriptions with real formatting
// (<b>, <i>...) are rendered as HTML inside the same card.

type Block =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: { title: string; body: string }[] };

const BULLET = /^\s*(?:[✅✔✓☑•]\uFE0F?\s*|(?:[*\-–]|\d+[.)])\s+)/u;
const HASHTAGS = /^(?:#[^\s#]+\s*)+$/;

const breaksToLines = (html: string) => html.replace(/<br\s*\/?>/gi, "\n");

// &amp; goes last so "&amp;lt;" becomes "&lt;", not "<". React escapes the output.
const decode = (t: string) =>
  t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&(?:amp;)+/g, "&");

function parse(raw: string): Block[] {
  const blocks: Block[] = [];
  const lines = raw
    .split("\n")
    .map((l) => l.replace(/\*\*/g, "").trim().replace(/^\*(\S.*\S)\*$/, "$1"))
    .filter((l) => l && !HASHTAGS.test(l));
  // The card has its own heading, so drop a leading "Product Details" line.
  if (lines[0] && /^product details:?$/i.test(lines[0])) lines.shift();

  for (const line of lines) {
    if (BULLET.test(line)) {
      const text = line.replace(BULLET, "");
      const m = text.match(/^([^:：]{2,40})[:：]\s*(.+)$/);
      const item = m ? { title: m[1].trim(), body: m[2].trim() } : { title: "", body: text };
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else if (line.length <= 60 && /[?？:：]$/.test(line)) {
      blocks.push({ kind: "h", text: line.replace(/[:：]$/, "") });
    } else {
      blocks.push({ kind: "p", text: line });
    }
  }
  return blocks;
}

export function LandingDescription({ text }: { text: string }) {
  const lines = breaksToLines(text);
  const isHtml = /<[a-z][\s\S]*>/i.test(lines);

  return (
    <section className="mt-8 overflow-hidden rounded-[22px] border border-hairline bg-white">
      <h2 className="m-0 border-b border-hairline px-5 py-4 font-display text-[22px] text-ink">প্রোডাক্টের বিস্তারিত</h2>
      {isHtml ? (
        <div
          className="whitespace-pre-line px-5 py-5 text-[14.5px] leading-relaxed text-ink [&_b]:font-bold [&_i]:italic [&_strong]:font-bold"
          dangerouslySetInnerHTML={{ __html: text }}
        />
      ) : (
        <div className="flex flex-col gap-3.5 px-5 py-5">
          {parse(decode(lines)).map((b, i) =>
            b.kind === "h" ? (
              <h3 key={i} className="m-0 mt-1 text-[16px] font-bold text-ink">
                {b.text}
              </h3>
            ) : b.kind === "p" ? (
              <p key={i} className="m-0 text-[14.5px] leading-relaxed text-muted">
                {b.text}
              </p>
            ) : (
              <ul key={i} className="m-0 flex list-none flex-col gap-3 p-0">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-accent/10 text-accent">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden>
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                    <span className="text-[14.5px] leading-relaxed text-muted">
                      {it.title && <strong className="font-bold text-ink">{it.title}: </strong>}
                      {it.body}
                    </span>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}
    </section>
  );
}
