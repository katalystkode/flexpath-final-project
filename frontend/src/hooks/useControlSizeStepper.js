import { useEffect, useRef } from "react";
import {
  getControlSizeBounds,
  getDefaultControlSize,
  isButtonControl,
} from "../utils/moduleCalibrationUtils";

const HOLD_DELAY_MS = 280;
const REPEAT_INTERVAL_MS = 65;

// Press-and-hold and keyboard size stepping for resizable controls in the calibration sidebar
export default function useControlSizeStepper(activeModule, handleResizeControl) {
  const resizeControlRef = useRef(handleResizeControl);
  resizeControlRef.current = handleResizeControl;
  const holdCleanupRef = useRef(null);

  useEffect(() => {
    return () => {
      holdCleanupRef.current?.();
    };
  }, []);

  const stopHold = () => {
    holdCleanupRef.current?.();
    holdCleanupRef.current = null;
  };

  const startHold = (item, delta, e) => {
    e.stopPropagation();
    if (e.button !== undefined && e.button !== 0) return;
    stopHold();

    const { min: minSize, max: maxSize } = getControlSizeBounds(item, activeModule);
    const step = e.shiftKey ? 12 : 4;
    let size =
      Number(item.size) ||
      getDefaultControlSize(isButtonControl(item) ? "button" : item.type);

    const applyStep = (recordHistory) => {
      const next = Math.max(minSize, Math.min(maxSize, Math.round(size + delta * step)));
      if (next === size) return false;
      size = next;
      resizeControlRef.current(item.id, next, recordHistory);
      return true;
    };

    if (!applyStep(true)) return;

    let repeatInterval = null;
    const holdDelay = setTimeout(() => {
      repeatInterval = setInterval(() => {
        if (!applyStep(false)) stopHold();
      }, REPEAT_INTERVAL_MS);
    }, HOLD_DELAY_MS);

    const cleanup = () => {
      clearTimeout(holdDelay);
      clearInterval(repeatInterval);
      window.removeEventListener("mouseup", stopHold);
      window.removeEventListener("blur", stopHold);
    };

    holdCleanupRef.current = cleanup;
    window.addEventListener("mouseup", stopHold);
    window.addEventListener("blur", stopHold);
  };

  const handleKeyDown = (item, delta, e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();

    const { min: minSize, max: maxSize } = getControlSizeBounds(item, activeModule);
    const currentSize =
      Number(item.size) ||
      getDefaultControlSize(isButtonControl(item) ? "button" : item.type);
    const step = e.shiftKey ? 12 : 4;
    const next = Math.max(
      minSize,
      Math.min(maxSize, Math.round(currentSize + delta * step))
    );
    if (next !== currentSize) {
      resizeControlRef.current(item.id, next, !e.repeat);
    }
  };

  return { startHold, stopHold, handleKeyDown };
}
