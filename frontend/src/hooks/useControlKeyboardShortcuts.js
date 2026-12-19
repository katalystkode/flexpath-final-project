import { useEffect } from "react";
import { useModuleEditor } from "./useModuleEditor";
import {
  clampFaderPositionToContainer,
  clampOledPositionToFaceplate,
  isButtonControl,
  isOledControl,
} from "../utils/moduleCalibrationUtils";

const NUDGE_STEP_PERCENT = 0.25;
const FAST_NUDGE_STEP_PERCENT = NUDGE_STEP_PERCENT * 2;

// Keyboard shortcuts (arrow-key nudging and Delete/Backspace) for the selected control in Rack Manager
export default function useControlKeyboardShortcuts({
  activeModule,
  selectedJackId,
  isModalOpen = false,
  onDeleteControl,
}) {
  const { handleUpdateCoordinates } = useModuleEditor(activeModule);

  useEffect(() => {
    if (!activeModule || !selectedJackId || isModalOpen) return;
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

      if (e.key === "Delete" || e.key === "Backspace") {
        const jacks = activeModule.calibration?.jacks || [];
        const customControls = activeModule.calibration?.customControls || [];
        const targetItem =
          jacks.find((j) => j.id === selectedJackId) ||
          customControls.find((c) => c.id === selectedJackId);
        if (!targetItem) return;

        e.preventDefault();
        onDeleteControl?.(targetItem);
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

      const jack =
        (activeModule.calibration?.jacks || []).find(
          (j) => j.id === selectedJackId
        ) ||
        (activeModule.calibration?.customControls || []).find(
          (c) =>
            c.id === selectedJackId &&
            (isOledControl(c) || isButtonControl(c))
        );
      if (
        !jack ||
        jack.hideOnFaceplate ||
        (jack.type === "custom" &&
          !isOledControl(jack) &&
          !isButtonControl(jack)) ||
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
      } else if (isOledControl(jack)) {
        const clamped = clampOledPositionToFaceplate(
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
    isModalOpen,
    handleUpdateCoordinates,
    onDeleteControl,
  ]);
}
