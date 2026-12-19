import { useRef } from "react";
import JackControl from "../controls/JackControl";
import RotaryControl from "../controls/RotaryControl";
import FaderControl from "../controls/FaderControl";
import SwitchControl from "../controls/SwitchControl";
import ButtonControl from "../controls/ButtonControl";
import OledDisplayControl from "../controls/OledDisplayControl";
import useControlGestures from "../../hooks/useControlGestures";
import { isButtonControl, isOledControl } from "../../utils/moduleCalibrationUtils";

export default function ControlOverlay({ moduleData, selectedJackId, onSelectControl }) {
  const overlayRef = useRef(null);
  const isLocked = moduleData?.calibration?.isLocked === true;
  const jacks = moduleData?.calibration?.jacks || [];
  const customControls = moduleData?.calibration?.customControls || [];
  const buttonControls = customControls.filter(
    (c) => isButtonControl(c) && !c.hideOnFaceplate
  );
  const oledControls = customControls.filter(
    (c) => isOledControl(c) && !c.hideOnFaceplate
  );

  const {
    handleDragMouseDown,
    handleResizeMouseDown,
    handleBoxResizeMouseDown,
    handleFaderResizeMouseDown,
    handleFaderRotateMouseDown,
    handleCardHover,
  } = useControlGestures({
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

        const isSelected = jack.id === selectedJackId;
        const isFader = jack.type === "fader";
        const isSwitch = jack.type === "switch";
        const isRotary = jack.type === "knob" || jack.type === "attenuator";

        if (isFader) {
          return (
            <FaderControl
              key={jack.id}
              jack={jack}
              isSelected={isSelected}
              isLocked={isLocked}
              cursorClass={isLocked ? "cursor-pointer" : "cursor-grab"}
              onClick={onSelectControl}
              onMouseDown={(e) => handleDragMouseDown(e, jack)}
              onResizeMouseDown={handleFaderResizeMouseDown}
              onRotateMouseDown={handleFaderRotateMouseDown}
              onMouseEnter={() => handleCardHover(jack.id, true)}
              onMouseLeave={() => handleCardHover(jack.id, false)}
            />
          );
        }

        if (isSwitch) {
          return (
            <SwitchControl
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
        }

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

      {buttonControls.map((ctrl) => (
        <ButtonControl
          key={ctrl.id}
          control={ctrl}
          mode="editor"
          isSelected={ctrl.id === selectedJackId}
          isLocked={isLocked}
          cursorClass={isLocked ? "cursor-pointer" : "cursor-grab"}
          onClick={onSelectControl}
          onMouseDown={(e) => handleDragMouseDown(e, ctrl)}
          onResizeMouseDown={handleResizeMouseDown}
          onMouseEnter={() => handleCardHover(ctrl.id, true)}
          onMouseLeave={() => handleCardHover(ctrl.id, false)}
        />
      ))}

      {oledControls.map((ctrl) => (
        <OledDisplayControl
          key={ctrl.id}
          control={ctrl}
          mode="editor"
          isSelected={ctrl.id === selectedJackId}
          isLocked={isLocked}
          cursorClass={isLocked ? "cursor-pointer" : "cursor-grab"}
          onClick={onSelectControl}
          onMouseDown={(e) => handleDragMouseDown(e, ctrl)}
          onResizeMouseDown={handleBoxResizeMouseDown}
          onMouseEnter={() => handleCardHover(ctrl.id, true)}
          onMouseLeave={() => handleCardHover(ctrl.id, false)}
        />
      ))}
    </div>
  );
}
