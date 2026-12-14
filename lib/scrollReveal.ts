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
 * already-visible or already-watched elements are skipped via a data
 * attribute marker.
 */
export function scanForReveals(root: ParentNode = document) {
  const els = root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-reveal-bound]), [data-reveal-group]:not([data-reveal-bound])");
  const obs = getObserver();
  els.forEach((el) => {
    el.setAttribute("data-reveal-bound", "");
    obs.observe(el);
  });
}
