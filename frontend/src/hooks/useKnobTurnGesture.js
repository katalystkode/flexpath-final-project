import { useCallback } from "react";

// Handles vertical drag-to-turn (-180 to +180 deg) and double-click reset (0 deg) on placed rotary knobs
export default function useKnobTurnGesture({
  module,
  isConnectionsLocked = false,
  onUpdateKnobValue,
}) {
  // Vertical drag-to-turn gesture: drag up to turn clockwise (+180°), drag down to turn CCW (-180°)
  const handleKnobMouseDown = useCallback(
    (e, knob) => {
      e.preventDefault();
      e.stopPropagation(); // Prevents HTML module drag-and-drop from initiating
      if (isConnectionsLocked) return;

      const knobId = knob.id;
      const startY = e.clientY;
      const startAngle = module.knobValues?.[knobId] ?? 0;
      const sensitivity = 1.5; // ~120px vertical drag = 180 degrees
      let currentAngle = startAngle;

      // Locate the SVG needle group inside this knob to rotate visually in real-time
      const knobWrapper = e.currentTarget;
      const needleEl = knobWrapper?.querySelector("g[transform^='rotate']");

      const handleMouseMove = (moveEvent) => {
        moveEvent.preventDefault();
        // Upward drag is positive (turning right/up)
        const deltaY = startY - moveEvent.clientY;
        const sens = moveEvent.shiftKey ? 0.35 : sensitivity; // Shift key for fine-tuning
        const rawAngle = startAngle + deltaY * sens;
        currentAngle = Math.max(-180, Math.min(180, Math.round(rawAngle)));

        if (needleEl) {
          needleEl.setAttribute("transform", `rotate(${currentAngle}, 35, 35)`);
        }
      };

      const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        document.body.classList.remove("dragging-knob");

        // ONLY on mouseup is the data committed to React state and undo history!
        if (currentAngle !== startAngle) {
          onUpdateKnobValue?.(module.instanceId, knobId, currentAngle);
        }
      };

      document.body.classList.add("dragging-knob");
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [module.instanceId, module.knobValues, isConnectionsLocked, onUpdateKnobValue]
  );

  // Double-click snaps knob back to 12:00 center (0°)
  const handleKnobDoubleClick = useCallback(
    (e, knob) => {
      e.preventDefault();
      e.stopPropagation();
      if (isConnectionsLocked) return;
      const currentAngle = module.knobValues?.[knob.id] ?? 0;
      if (currentAngle !== 0) {
        onUpdateKnobValue?.(module.instanceId, knob.id, 0);
      }
    },
    [module.instanceId, module.knobValues, isConnectionsLocked, onUpdateKnobValue]
  );

  return {
    handleKnobMouseDown,
    handleKnobDoubleClick,
  };
}
