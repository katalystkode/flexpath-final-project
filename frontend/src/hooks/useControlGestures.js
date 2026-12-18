import { useCallback } from "react";
import { useModuleEditor } from "./useModuleEditor";
import { getRemInPixels } from "../utils/patchLayoutUtils";

// Handles drag-to-reposition and corner-handle resize gestures for faceplate controls in Rack Manager
export default function useControlGestures({
  moduleData,
  overlayRef,
  isLocked = false,
  onSelectControl,
}) {
  const { handleUpdateCoordinates, handleResizeKnob } = useModuleEditor(moduleData);

  // Drag-and-drop repositioning handler
  const handleDragMouseDown = useCallback(
    (e, jack) => {
      e.stopPropagation();
      if (e.target.closest(".knob-resize-handle")) return; // Don't drag if clicking resize handle

      // Select control on mousedown so any previously selected control is deselected
      onSelectControl?.(jack.id);

      if (isLocked) return;
      e.preventDefault();

      const wrapper = overlayRef?.current;
      if (!wrapper) return;

      document.body.classList.add("dragging-module");

      const targetEl = e.currentTarget.closest(".jack-wrapper");
      const rect = wrapper.getBoundingClientRect();
      const threshold = 3;
      let isDragging = false;
      let startX = e.clientX;
      let startY = e.clientY;
      let lastXPercent = jack.x;
      let lastYPercent = jack.y;

      const onMouseMove = (moveEvent) => {
        moveEvent.preventDefault();

        const dx = Math.abs(moveEvent.clientX - startX);
        const dy = Math.abs(moveEvent.clientY - startY);

        if (!isDragging && (dx > threshold || dy > threshold)) {
          isDragging = true;
          if (targetEl) targetEl.style.zIndex = "1000";
        }

        if (isDragging) {
          const xPixels = moveEvent.clientX - rect.left;
          const yPixels = moveEvent.clientY - rect.top;

          lastXPercent = Number(Math.max(0, Math.min(100, (xPixels / rect.width) * 100)).toFixed(2));
          lastYPercent = Number(Math.max(0, Math.min(100, (yPixels / rect.height) * 100)).toFixed(2));

          // Move visually in real-time without touching React state during the drag
          if (targetEl) {
            targetEl.style.left = `${lastXPercent}%`;
            targetEl.style.top = `${lastYPercent}%`;
          }
        }
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("dragging-module");

        if (targetEl) targetEl.style.zIndex = "100";

        // ONLY once dropped the coordinates update to React state and undo history
        if (isDragging) {
          handleUpdateCoordinates(jack.id, lastXPercent, lastYPercent);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [isLocked, overlayRef, onSelectControl, handleUpdateCoordinates]
  );

  // Resize handler for rotary knobs & attenuators
  const handleResizeMouseDown = useCallback(
    (e, jackData) => {
      e.stopPropagation();
      e.preventDefault();
      onSelectControl?.(jackData.id);

      const knobEl = e.currentTarget.closest(".jack-wrapper");
      if (!knobEl) return;

      document.body.classList.add("resizing-knob");

      const initialSize = Number(jackData.size) || (jackData.type === "attenuator" ? 32 : 96);
      let finalSize = initialSize;
      let didResize = false;

      const rect = knobEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startDist = Math.hypot(e.clientX - centerX, e.clientY - centerY);

      const remScale = 16 / getRemInPixels();

      const onMouseMove = (moveEvent) => {
        const currentDist = Math.hypot(moveEvent.clientX - centerX, moveEvent.clientY - centerY);
        const distDiff = (currentDist - startDist) * remScale;
        const newDiameter = Math.round(initialSize + distDiff * 2);
        const clampedSize = Math.max(20, Math.min(220, newDiameter));

        if (clampedSize !== initialSize) {
          didResize = true;
        }
        finalSize = clampedSize;

        // Update visually in rem without touching React state during drag
        knobEl.style.width = `${clampedSize / 16}rem`;
        knobEl.style.height = `${clampedSize / 16}rem`;
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("resizing-knob");

        // ONLY once released, the size updates to React state and undo history
        if (didResize) {
          handleResizeKnob(jackData.id, finalSize);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [onSelectControl, handleResizeKnob]
  );

  // Highlights the corresponding calibration card in the sidebar on hover
  const handleCardHover = useCallback((jackId, isHovered) => {
    const card = document.querySelector(`.calibration-item[data-jack-id="${jackId}"]`);
    card?.classList.toggle("svg-hover-glow", Boolean(isHovered));
  }, []);

  return {
    handleDragMouseDown,
    handleResizeMouseDown,
    handleCardHover,
  };
}
