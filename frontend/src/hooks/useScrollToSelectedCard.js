import { useEffect } from "react";

// Smoothly scrolls the sidebar scroll container so the newly selected card is clearly visible
export default function useScrollToSelectedCard(
  containerRef,
  selectedId,
  getCardSelector,
  scrollContainerSelector = ".sidebar-view"
) {
  // Re-evaluate card visibility and scroll position whenever the selected ID changes
  useEffect(() => {
    if (!selectedId || !containerRef?.current) return;

    const selector = getCardSelector(selectedId);
    const cardEl = selector ? containerRef.current.querySelector(selector) : null;
    if (!cardEl) return;

    const scrollContainer = cardEl.closest(scrollContainerSelector);
    if (!scrollContainer) return;

    const containerRect = scrollContainer.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    if (containerRect.height === 0) return;

    const cardTop = cardRect.top - containerRect.top + scrollContainer.scrollTop;
    const cardBottom = cardTop + cardRect.height;
    const viewTop = scrollContainer.scrollTop;
    const viewBottom = viewTop + containerRect.height;

    // Skip scrolling if the entire card is already comfortably in view
    if (cardTop >= viewTop + 8 && cardBottom <= viewBottom - 8) return;

    const centeredTop = Math.max(
      0,
      cardTop - (containerRect.height - cardRect.height) / 2
    );

    if (typeof scrollContainer.scrollTo === "function") {
      scrollContainer.scrollTo({ top: centeredTop, behavior: "smooth" });
    } else {
      scrollContainer.scrollTop = centeredTop;
    }
  }, [containerRef, selectedId, getCardSelector, scrollContainerSelector]);
}
