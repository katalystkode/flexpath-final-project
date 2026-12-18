import { useEffect } from "react";
import { useModuleEditor } from "./useModuleEditor";
import { clampFaderPositionToContainer } from "../utils/moduleCalibrationUtils";

const NUDGE_STEP_PERCENT = 0.25;
const FAST_NUDGE_STEP_PERCENT = NUDGE_STEP_PERCENT * 2;

// Arrow-key nudging for the selected faceplate control in Rack Manager
export default function useControlKeyboardNudge({
  activeModule,
  selectedJackId,
  isRackLocked = false,
  isModalOpen = false,
}) {
  const { handleUpdateCoordinates } = useModuleEditor(activeModule);

  useEffect(() => {
    if (!activeModule || !selectedJackId || isRackLocked || isModalOpen) return;
    if (activeModule.calibration?.isLocked === true) return;

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.target?.matches?.(
          "input, textarea, select, [contenteditable='true']"
        )
      ) {
        return;
      }

      const step = e.shiftKey ? FAST_NUDGE_STEP_PERCENT : NUDGE_STEP_PERCENT;
      let dx = 0;
      let dy = 0;

      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;

      const jack = (activeModule.calibration?.jacks || []).find(
        (j) => j.id === selectedJackId
      );
      if (
        !jack ||
        jack.type === "custom" ||
        typeof jack.x !== "number" ||
        typeof jack.y !== "number"
      ) {
        return;
      }

      e.preventDefault();

      const desiredX = jack.x + dx;
      const desiredY = jack.y + dy;
      let nextX;
      let nextY;

      if (jack.type === "fader") {
        const clamped = clampFaderPositionToContainer(
          desiredX,
          desiredY,
          jack,
          activeModule
        );
        nextX = clamped.x;
        nextY = clamped.y;
      } else {
        nextX = Number(Math.max(0, Math.min(100, desiredX)).toFixed(2));
        nextY = Number(Math.max(0, Math.min(100, desiredY)).toFixed(2));
      }

      if (nextX === jack.x && nextY === jack.y) return;

      // Record undo history per distinct tap, while grouping held auto-repeats into one undo step
      handleUpdateCoordinates(jack.id, nextX, nextY, !e.repeat);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeModule,
    selectedJackId,
    isRackLocked,
    isModalOpen,
    handleUpdateCoordinates,
  ]);
}
