import { useRef, useEffect, useLayoutEffect, useCallback } from "react";

// Measures text overflow inside a clipped container and sets CSS marquee variables (--marquee-offset & --marquee-duration)
export function applyMarqueeMeasurement(textEl, containerEl) {
  if (!textEl) return;
  const boxEl = containerEl || textEl.parentElement;
  if (!boxEl) return;

  // Measure the true unclipped width of the text content
  const prevWidth = textEl.style.width;
  const prevMaxWidth = textEl.style.maxWidth;
  const prevFlexShrink = textEl.style.flexShrink;
  const prevOverflow = textEl.style.overflow;
  const prevTextOverflow = textEl.style.textOverflow;

  // Collapse textEl width first so an active :hover/.selected max-content rule cannot inflate boxEl.clientWidth
  textEl.style.width = "0px";
  const visibleWidth = boxEl.clientWidth;
  if (visibleWidth === 0) {
    textEl.style.width = prevWidth;
    return;
  }

  textEl.style.width = "max-content";
  textEl.style.maxWidth = "none";
  textEl.style.flexShrink = "0";
  textEl.style.overflow = "visible";
  textEl.style.textOverflow = "clip";
  const fullTextWidth = Math.ceil(
    Math.max(textEl.scrollWidth, textEl.offsetWidth),
  );

  textEl.style.width = prevWidth;
  textEl.style.maxWidth = prevMaxWidth;
  textEl.style.flexShrink = prevFlexShrink;
  textEl.style.overflow = prevOverflow;
  textEl.style.textOverflow = prevTextOverflow;

  const overflow = Math.ceil(fullTextWidth - visibleWidth);
  const targetEl = containerEl || textEl;

  if (overflow > 2) {
    // Exact distance so the last character stops cleanly inside the right edge
    const offsetPx = -(overflow + 4);
    // Consistent, gentle reading speed (~35px/sec during the 25% active scroll phase)
    const scrollPhaseSeconds = Math.max(2.0, overflow / 35 + 1.1);
    const totalCycleSeconds = Math.min(
      18,
      Math.max(8.0, scrollPhaseSeconds * 4),
    );

    targetEl.style.setProperty("--marquee-offset", `${offsetPx}px`);
    targetEl.style.setProperty(
      "--marquee-duration",
      `${totalCycleSeconds.toFixed(2)}s`,
    );
    targetEl.dataset.overflow = "true";
  } else {
    delete targetEl.dataset.overflow;
    targetEl.style.removeProperty("--marquee-offset");
    targetEl.style.removeProperty("--marquee-duration");
  }
}

// Skips redundant measurements when a sidebar card's text and container width have not changed
function measureCardTextElement(el) {
  if (!el || !el.classList.contains("truncate")) return;
  const boxEl = el.parentElement;
  if (!boxEl) return;

  const prevWidth = el.style.width;
  el.style.width = "0px";
  const parentWidth = boxEl.clientWidth;
  el.style.width = prevWidth;
  if (parentWidth === 0) return;

  const currentKey = `v4__${el.textContent || ""}__${parentWidth}`;
  if (el.dataset.measuredKey === currentKey) return;

  el.dataset.measuredKey = currentKey;
  applyMarqueeMeasurement(el);
}

// Watches sidebar cards via MutationObserver, window resize, and hover to keep marquee distances accurate
export function useCardMarqueeObserver(pathname) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scanAllCards = () => {
      const elements = container.querySelectorAll(
        ".rack-module-card .card-title.truncate, .rack-module-card .card-meta.truncate",
      );
      elements.forEach(measureCardTextElement);
    };

    const handleMouseOver = (e) => {
      const card = e.target.closest?.(".rack-module-card");
      if (!card) return;
      const elements = card.querySelectorAll(
        ".card-title.truncate, .card-meta.truncate",
      );
      elements.forEach(measureCardTextElement);
    };

    scanAllCards();

    const mutationObserver = new MutationObserver(scanAllCards);
    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    window.addEventListener("resize", scanAllCards);
    container.addEventListener("mouseover", handleMouseOver);

    return () => {
      mutationObserver.disconnect();
      window.removeEventListener("resize", scanAllCards);
      container.removeEventListener("mouseover", handleMouseOver);
    };
  }, [pathname]);

  return containerRef;
}

// Attaches ResizeObserver-backed marquee overflow measurement to a single text/container ref pair
export default function useMarquee(deps = []) {
  const containerRef = useRef(null);
  const textRef = useRef(null);

  const remeasure = useCallback(() => {
    if (textRef.current && containerRef.current) {
      applyMarqueeMeasurement(textRef.current, containerRef.current);
    }
  }, []);

  useLayoutEffect(() => {
    remeasure();

    const boxEl = containerRef.current;
    if (!boxEl || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      remeasure();
    });
    ro.observe(boxEl);

    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remeasure, ...deps]);

  return { containerRef, textRef, remeasure };
}
