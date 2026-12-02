import { useRef } from "react";
import JackControl from "../controls/JackControl";
import RotaryControl from "../controls/RotaryControl";
import useControlGestures from "../../hooks/useControlGestures";

export default function ControlOverlay({ moduleData, selectedJackId, onSelectControl }) {
  const overlayRef = useRef(null);
  const isLocked = moduleData?.calibration?.isLocked === true;
  const jacks = moduleData?.calibration?.jacks || [];

  const { handleDragMouseDown, handleResizeMouseDown, handleCardHover } = useControlGestures({
    moduleData,
    overlayRef,
    isLocked,
    onSelectControl,
  });

  return (
    <div
      ref={overlayRef}
      id="jack-overlay-layer"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
    >
      {jacks.map((jack) => {
        if (jack.type === "custom" || typeof jack.x !== "number" || typeof jack.y !== "number") {
          return null;
        }

        const isRotary = jack.type === "knob" || jack.type === "attenuator";
        const isSelected = jack.id === selectedJackId;
        const ControlComponent = isRotary ? RotaryControl : JackControl;

        return (
          <ControlComponent
            key={jack.id}
            jack={jack}
            isSelected={isSelected}
            isLocked={isLocked}
            cursorClass={isLocked ? "cursor-pointer" : "cursor-grab"}
            onClick={onSelectControl}
            onMouseDown={(e) => handleDragMouseDown(e, jack)}
            onResizeMouseDown={handleResizeMouseDown}
            onMouseEnter={() => handleCardHover(jack.id, true)}
            onMouseLeave={() => handleCardHover(jack.id, false)}
          />
        );
      })}
    </div>
  );
}
