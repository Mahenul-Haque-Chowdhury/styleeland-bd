import { Fragment } from "react";
import { ITALIC, parseProductDetails, type DetailSection } from "@/lib/productDetails";

/** Plain text with **bold** and italic marks. */
function Rich({ text }: { text: string }) {
  return text.split("**").map((part, i) => {
    const inner = part.split(ITALIC).map((t, j) => (j % 2 ? <em key={j}>{t}</em> : <Fragment key={j}>{t}</Fragment>));
    return i % 2 ? (
      <strong key={i} className="font-bold text-ink">
        {inner}
      </strong>
    ) : (
      <Fragment key={i}>{inner}</Fragment>
    );
  });
}

function Section({ section, wide }: { section: DetailSection; wide: boolean }) {
  return (
    <section className={`min-w-0 border-t border-ink pt-4 ${wide ? "@xl:col-span-2" : ""}`}>
      <h3 className="m-0 mb-3.5 text-[15px] font-bold leading-snug text-ink">{section.title || "Highlights"}</h3>
      <div className="flex flex-col gap-4 text-[13.5px] leading-relaxed text-muted">
        {section.paras.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {section.paras.map((p, i) => (
              <p key={i} className="m-0">
                <Rich text={p} />
              </p>
            ))}
          </div>
        )}
        {section.specs.length > 0 && (
          <dl className="m-0">
            {section.specs.map((s, i) => (
              <div key={i} className="grid grid-cols-[minmax(84px,34%)_1fr] gap-4 border-b border-hairline py-2.5 first:pt-0 last:border-b-0">
                <dt className="font-semibold text-ink">{s.label}</dt>
                <dd className="m-0">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {section.points.length > 0 && (
          <ul className={`m-0 grid list-none gap-x-8 gap-y-2.5 p-0 ${wide && section.points.length > 3 ? "@xl:grid-cols-2" : ""}`}>
            {section.points.map((p, i) => (
              <li key={i} className="flex gap-2.5">
                {p.mark ? (
                  <span aria-hidden className="w-3.5 flex-none text-center text-[12px]">
                    {p.mark}
                  </span>
                ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden className="mt-1 flex-none text-ink">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                )}
                <span className="min-w-0">
                  <Rich text={p.text} />
                </span>
              </li>
            ))}
          </ul>
        )}
        {section.chips.length > 0 && (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {section.chips.map((c, i) => (
              <li key={i} className="rounded bg-paper px-3 py-1.5 text-[12.5px] font-semibold text-ink">
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/** The description block under the product hero, also the admin's live preview.
 *  Sized by its container, so the preview fits a narrow column. */
export function ProductDetails({ description }: { description: string }) {
  const { intro, sections, closing } = parseProductDetails(description);
  if (!intro.length && !sections.length && !closing.length) return null;
  // Only a short opening line is set large; a full paragraph stays body text.
  const hasLead = intro.length > 0 && intro[0].length <= 160;
  const lead = hasLead ? intro[0] : null;
  const rest = hasLead ? intro.slice(1) : intro;

  // Specs need the full width; a section left alone on its row takes it too.
  const wide = sections.map((s) => s.specs.length > 0);
  for (let i = 0, col = 0; i < sections.length; i++) {
    if (wide[i]) col = 0;
    else if (col === 1) col = 0;
    else if (i + 1 === sections.length || wide[i + 1]) wide[i] = true;
    else col = 1;
  }

  return (
    <div className="@container">
    <div className="grid gap-x-14 gap-y-8 rounded-md bg-white p-5 ring-1 ring-hairline-2 @xl:p-8 @4xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] @4xl:p-12">
      <div className={sections.length ? "min-w-0" : "min-w-0 max-w-180 @4xl:col-span-2"}>
        <h2 className="m-0 font-display text-[28px] leading-none text-ink @4xl:text-[34px]">Product details</h2>
        {lead && (
          <p className="m-0 mt-5 text-[16px] font-semibold leading-relaxed text-ink @4xl:text-[17px]">
            <Rich text={lead} />
          </p>
        )}
        {rest.map((p, i) => (
          <p key={i} className="m-0 mt-3 first-of-type:mt-5 text-[14px] leading-relaxed text-muted">
            <Rich text={p} />
          </p>
        ))}
      </div>

      {sections.length > 0 && (
        <div className="grid min-w-0 items-start gap-x-10 gap-y-8 @xl:grid-cols-2">
          {sections.map((s, i) => (
            <Section key={i} section={s} wide={wide[i]} />
          ))}
        </div>
      )}

      {closing.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-hairline pt-6 text-[13px] leading-relaxed text-muted @4xl:col-span-2">
          {closing.map((p, i) => (
            <p key={i} className="m-0">
              <Rich text={p} />
            </p>
          ))}
        </div>
      )}
    </div>
    </div>
  );
}
