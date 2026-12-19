import { useCallback } from "react";
import { useModuleEditor } from "./useModuleEditor";
import {
  DEFAULT_OLED_HEIGHT,
  DEFAULT_OLED_WIDTH,
  MAX_BUTTON_SIZE,
  MAX_FADER_SIZE,
  MAX_OLED_HEIGHT,
  MAX_OLED_WIDTH,
  MAX_SWITCH_SIZE,
  MIN_BUTTON_SIZE,
  MIN_FADER_SIZE,
  MIN_OLED_HEIGHT,
  MIN_OLED_WIDTH,
  MIN_SWITCH_SIZE,
  SLIDER_SWITCH_ASPECT,
  clampFaderPositionToContainer,
  clampOledPositionToFaceplate,
  getDefaultControlSize,
  isButtonControl,
  isOledControl,
} from "../utils/moduleCalibrationUtils";
import { getRemInPixels } from "../utils/patchLayoutUtils";

// Handles drag-to-reposition, resize, and fader rotation gestures for faceplate controls in Rack Manager
export default function useControlGestures({
  moduleData,
  overlayRef,
  isLocked = false,
  onSelectControl,
}) {
  const {
    handleUpdateCoordinates,
    handleResizeControl,
    handleResizeBox,
    handleRotateFader,
  } = useModuleEditor(moduleData);

  // Drag-and-drop repositioning handler
  const handleDragMouseDown = useCallback(
    (e, jack) => {
      e.stopPropagation();
      if (
        e.target.closest(
          ".knob-resize-handle, .fader-resize-handle, .fader-rotate-handle"
        )
      ) {
        return;
      }

      // Select control on mousedown so any previously selected control is deselected
      onSelectControl?.(jack.id);

      if (isLocked) return;
      e.preventDefault();

      const wrapper = overlayRef?.current;
      if (!wrapper) return;

      document.body.classList.add("dragging-module");

      const targetEl = e.currentTarget.closest(".jack-wrapper");
      const initialRect = wrapper.getBoundingClientRect();
      const startCenterX = initialRect.left + (jack.x / 100) * initialRect.width;
      const startCenterY = initialRect.top + (jack.y / 100) * initialRect.height;
      const grabOffsetX = e.clientX - startCenterX;
      const grabOffsetY = e.clientY - startCenterY;
      const isFader = jack.type === "fader";
      const isOled = isOledControl(jack);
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
          const rect = wrapper.getBoundingClientRect();

          if (isFader) {
            const desiredXPercent =
              ((moveEvent.clientX - grabOffsetX - rect.left) / rect.width) * 100;
            const desiredYPercent =
              ((moveEvent.clientY - grabOffsetY - rect.top) / rect.height) * 100;
            const clamped = clampFaderPositionToContainer(
              desiredXPercent,
              desiredYPercent,
              jack,
              moduleData,
              wrapper
            );
            lastXPercent = clamped.x;
            lastYPercent = clamped.y;
          } else if (isOled) {
            const desiredXPercent =
              ((moveEvent.clientX - grabOffsetX - rect.left) / rect.width) * 100;
            const desiredYPercent =
              ((moveEvent.clientY - grabOffsetY - rect.top) / rect.height) * 100;
            const clamped = clampOledPositionToFaceplate(
              desiredXPercent,
              desiredYPercent,
              jack,
              moduleData,
              wrapper
            );
            lastXPercent = clamped.x;
            lastYPercent = clamped.y;
          } else {
            const xPixels = moveEvent.clientX - rect.left;
            const yPixels = moveEvent.clientY - rect.top;

            lastXPercent = Number(
              Math.max(0, Math.min(100, (xPixels / rect.width) * 100)).toFixed(2)
            );
            lastYPercent = Number(
              Math.max(0, Math.min(100, (yPixels / rect.height) * 100)).toFixed(2)
            );
          }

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
    [moduleData, isLocked, overlayRef, onSelectControl, handleUpdateCoordinates]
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

      const isButton = isButtonControl(jackData);
      const initialSize =
        Number(jackData.size) ||
        getDefaultControlSize(isButton ? "button" : jackData.type);
      let finalSize = initialSize;
      let didResize = false;

      const rect = knobEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startDist = Math.hypot(e.clientX - centerX, e.clientY - centerY);

      const remScale = 16 / getRemInPixels();
      const isSwitch = jackData.type === "switch";
      const isSliderSwitch = isSwitch && jackData.switchStyle === "slider";
      const isHorizSlider = isSliderSwitch && jackData.orientation === "horizontal";
      const isVertSlider = isSliderSwitch && !isHorizSlider;
      const minSize = isSwitch
        ? MIN_SWITCH_SIZE
        : isButton
        ? MIN_BUTTON_SIZE
        : 20;
      const maxSize = isSwitch
        ? MAX_SWITCH_SIZE
        : isButton
        ? MAX_BUTTON_SIZE
        : 220;

      const onMouseMove = (moveEvent) => {
        const currentDist = Math.hypot(moveEvent.clientX - centerX, moveEvent.clientY - centerY);
        const distDiff = (currentDist - startDist) * remScale;
        const newDiameter = Math.round(initialSize + distDiff * 2);
        const clampedSize = Math.max(minSize, Math.min(maxSize, newDiameter));

        if (clampedSize !== initialSize) {
          didResize = true;
        }
        finalSize = clampedSize;

        // Update visually in rem without touching React state during drag
        const widthUnits = isVertSlider
          ? clampedSize * SLIDER_SWITCH_ASPECT
          : clampedSize;
        const heightUnits = isHorizSlider
          ? clampedSize * SLIDER_SWITCH_ASPECT
          : clampedSize;
        knobEl.style.width = `${widthUnits / 16}rem`;
        knobEl.style.height = `${heightUnits / 16}rem`;
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("resizing-knob");

        // ONLY once released, the size updates to React state and undo history
        if (didResize) {
          handleResizeControl(jackData.id, finalSize);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [onSelectControl, handleResizeControl]
  );

  // Resizes fader length from the center
  const handleFaderResizeMouseDown = useCallback(
    (e, jackData) => {
      e.stopPropagation();
      e.preventDefault();
      onSelectControl?.(jackData.id);

      const faderEl = e.currentTarget.closest(".jack-wrapper");
      if (!faderEl) return;

      document.body.classList.add("resizing-fader");

      const initialLength =
        Number(jackData.size) || getDefaultControlSize("fader");
      let finalLength = initialLength;
      let didResize = false;

      const rect = faderEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const rotationDeg = typeof jackData.rotation === "number" ? jackData.rotation : 0;
      const rad = (rotationDeg * Math.PI) / 180;
      // Unit vector pointing from center toward the bottom resize handle at rotationDeg
      const axisX = -Math.sin(rad);
      const axisY = Math.cos(rad);

      const wrapperEl = overlayRef?.current;
      const zoomScale =
        wrapperEl && wrapperEl.offsetHeight > 0
          ? wrapperEl.getBoundingClientRect().height / wrapperEl.offsetHeight
          : 1;
      const unitScale = 16 / (getRemInPixels() * (zoomScale || 1));

      const startProj = (e.clientX - centerX) * axisX + (e.clientY - centerY) * axisY;

      const onMouseMove = (moveEvent) => {
        moveEvent.preventDefault();
        const currProj =
          (moveEvent.clientX - centerX) * axisX + (moveEvent.clientY - centerY) * axisY;
        const projDiff = (currProj - startProj) * unitScale;
        const newLength = Math.round(initialLength + projDiff * 2);
        const clampedLength = Math.max(
          MIN_FADER_SIZE,
          Math.min(MAX_FADER_SIZE, newLength)
        );

        if (clampedLength !== initialLength) {
          didResize = true;
        }
        finalLength = clampedLength;

        faderEl.style.height = `${clampedLength / 16}rem`;
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("resizing-fader");

        if (didResize) {
          handleResizeControl(jackData.id, finalLength);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [overlayRef, onSelectControl, handleResizeControl]
  );

  // Rotates a fader in 5° steps (-90 to 90)
  const handleFaderRotateMouseDown = useCallback(
    (e, jackData) => {
      e.stopPropagation();
      e.preventDefault();
      onSelectControl?.(jackData.id);

      const faderEl = e.currentTarget.closest(".jack-wrapper");
      if (!faderEl) return;

      document.body.classList.add("rotating-fader");

      const initialRotation = typeof jackData.rotation === "number" ? jackData.rotation : 0;
      let finalRotation = initialRotation;

      const rect = faderEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const onMouseMove = (moveEvent) => {
        moveEvent.preventDefault();
        const dx = moveEvent.clientX - centerX;
        const dy = moveEvent.clientY - centerY;
        const rawDeg = Math.atan2(dx, -dy) * (180 / Math.PI);
        const clampedDeg = Math.max(-90, Math.min(90, rawDeg));
        const snappedDeg = Math.round(clampedDeg / 5) * 5 || 0;

        finalRotation = snappedDeg;
        faderEl.style.transform = `translate(-50%, -50%) rotate(${snappedDeg}deg)`;
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("rotating-fader");

        if (finalRotation !== initialRotation) {
          handleRotateFader(jackData.id, finalRotation);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [onSelectControl, handleRotateFader]
  );

  // Highlights the corresponding calibration card in the sidebar on hover
  const handleCardHover = useCallback((jackId, isHovered) => {
    const card = document.querySelector(`.calibration-item[data-jack-id="${jackId}"]`);
    card?.classList.toggle("svg-hover-glow", Boolean(isHovered));
  }, []);

  // Independent width & height corner resize handler for OLED display boxes
  const handleBoxResizeMouseDown = useCallback(
    (e, controlData) => {
      e.stopPropagation();
      e.preventDefault();
      onSelectControl?.(controlData.id);

      const boxEl = e.currentTarget.closest(".jack-wrapper");
      if (!boxEl) return;

      document.body.classList.add("resizing-knob");

      const initialW = Number(controlData.width) || DEFAULT_OLED_WIDTH;
      const initialH = Number(controlData.height) || DEFAULT_OLED_HEIGHT;
      let finalW = initialW;
      let finalH = initialH;
      let didResize = false;

      const wrapper = overlayRef?.current;
      const wrapperRect = wrapper?.getBoundingClientRect();
      const zoomScale =
        wrapper && wrapper.offsetWidth > 0 && wrapperRect
          ? wrapperRect.width / wrapper.offsetWidth
          : 1;
      const unitScale = 16 / (getRemInPixels() * zoomScale);
      const maxWidthForPos =
        wrapperRect && wrapperRect.width > 0
          ? Math.floor(
              ((100 - (Number(controlData.x) || 0)) / 100) *
                wrapperRect.width *
                unitScale
            )
          : MAX_OLED_WIDTH;
      const maxHeightForPos =
        wrapperRect && wrapperRect.height > 0
          ? Math.floor(
              ((100 - (Number(controlData.y) || 0)) / 100) *
                wrapperRect.height *
                unitScale
            )
          : MAX_OLED_HEIGHT;
      const effectiveMaxW = Math.max(
        MIN_OLED_WIDTH,
        Math.min(MAX_OLED_WIDTH, maxWidthForPos)
      );
      const effectiveMaxH = Math.max(
        MIN_OLED_HEIGHT,
        Math.min(MAX_OLED_HEIGHT, maxHeightForPos)
      );
      const startX = e.clientX;
      const startY = e.clientY;
      const screenEl = boxEl.querySelector(".oled-display-screen");

      const onMouseMove = (moveEvent) => {
        const diffX = (moveEvent.clientX - startX) * unitScale;
        const diffY = (moveEvent.clientY - startY) * unitScale;
        const nextW = Math.max(
          MIN_OLED_WIDTH,
          Math.min(effectiveMaxW, Math.round(initialW + diffX))
        );
        const nextH = Math.max(
          MIN_OLED_HEIGHT,
          Math.min(effectiveMaxH, Math.round(initialH + diffY))
        );

        if (nextW !== initialW || nextH !== initialH) {
          didResize = true;
        }
        finalW = nextW;
        finalH = nextH;

        boxEl.style.width = `${nextW / 16}rem`;
        boxEl.style.height = `${nextH / 16}rem`;
        if (screenEl) {
          const fontRem = Math.max(0.48, Math.min(0.88, (nextH / 16) * 0.4));
          screenEl.style.fontSize = `${fontRem}rem`;
        }
      };

      const onMouseUp = () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.body.classList.remove("resizing-knob");

        if (didResize) {
          handleResizeBox(controlData.id, finalW, finalH);
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [overlayRef, onSelectControl, handleResizeBox]
  );

  return {
    handleDragMouseDown,
    handleResizeMouseDown,
    handleBoxResizeMouseDown,
    handleFaderResizeMouseDown,
    handleFaderRotateMouseDown,
    handleCardHover,
  };
}
