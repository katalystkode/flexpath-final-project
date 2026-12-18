import { useCallback } from "react";

// Drag-to-slide (-50 to +50, 0 = center) and double-click reset for Patch Studio faders
export default function useFaderSlideGesture({
  module,
  isConnectionsLocked = false,
  onUpdateKnobValue,
}) {
  const handleFaderMouseDown = useCallback(
    (e, fader) => {
      e.preventDefault();
      e.stopPropagation();
      if (isConnectionsLocked) return;

      const faderId = fader.id;
      const startX = e.clientX;
      const startY = e.clientY;
      const startVal = module.knobValues?.[faderId] ?? 0;
      let currentVal = startVal;

      const rotationDeg = typeof fader.rotation === "number" ? fader.rotation : 0;
      const rad = (rotationDeg * Math.PI) / 180;
      // Unit vector pointing toward the top/max (+50) end of the rotated fader track
      const upX = Math.sin(rad);
      const upY = -Math.cos(rad);

      const faderWrapper = e.currentTarget;
      const capEl = faderWrapper?.querySelector("[data-fader-cap='true']");
      const travelEl = faderWrapper?.querySelector(".fader-cap-travel");

      // Rendered track length, accounts for zoom
      const moduleEl = faderWrapper?.closest("[data-module-instance-id]");
      const zoomScale =
        moduleEl && moduleEl.offsetWidth > 0
          ? moduleEl.getBoundingClientRect().width / moduleEl.offsetWidth
          : 1;
      const baseTravelPx = (travelEl?.offsetHeight || 80) * (zoomScale || 1);
      const safeTravelPx = Math.max(30, baseTravelPx);

      const handleMouseMove = (moveEvent) => {
        moveEvent.preventDefault();
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;
        const projectedPx = dx * upX + dy * upY;
        const fineScale = moveEvent.shiftKey ? 0.35 : 1;
        const deltaUnits = (projectedPx / safeTravelPx) * 100 * fineScale;

        currentVal = Math.max(-50, Math.min(50, Math.round(startVal + deltaUnits)));
        if (capEl) {
          capEl.style.top = `${50 - currentVal}%`;
        }
      };

      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        document.body.classList.remove("dragging-fader");

        if (currentVal !== startVal) {
          onUpdateKnobValue?.(module.instanceId, faderId, currentVal);
        }
      };

      document.body.classList.add("dragging-fader");
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [module.instanceId, module.knobValues, isConnectionsLocked, onUpdateKnobValue]
  );

  // Double-click resets fader cap to center (0)
  const handleFaderDoubleClick = useCallback(
    (e, fader) => {
      e.preventDefault();
      e.stopPropagation();
      if (isConnectionsLocked) return;
      const currentVal = module.knobValues?.[fader.id] ?? 0;
      if (currentVal !== 0) {
        onUpdateKnobValue?.(module.instanceId, fader.id, 0);
      }
    },
    [module.instanceId, module.knobValues, isConnectionsLocked, onUpdateKnobValue]
  );

  return {
    handleFaderMouseDown,
    handleFaderDoubleClick,
  };
}
