let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer?.unobserve(entry.target);
        }
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.1 }
  );
  return observer;
}

/**
 * Scans the document for [data-reveal] elements not yet observed and
 * watches them. Safe to call repeatedly (e.g. after route changes) --
 * already-visible or already-watched elements are skipped.
 */
// Tracked in memory, not with a DOM attribute: a scan can run before a
// streamed Suspense boundary (e.g. /search) hydrates, and an attribute added
// then makes React report a hydration mismatch.
const bound = new WeakSet<Element>();

export function scanForReveals(root: ParentNode = document) {
  const els = root.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group]");
  const obs = getObserver();
  els.forEach((el) => {
    if (bound.has(el)) return;
    bound.add(el);
    obs.observe(el);
  });
}
