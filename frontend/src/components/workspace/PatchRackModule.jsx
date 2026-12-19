import { useContext, useState } from "react";
import { PatchContext } from "../../context/PatchContext";
import RotaryControl from "../controls/RotaryControl";
import FaderControl from "../controls/FaderControl";
import SwitchControl from "../controls/SwitchControl";
import ButtonControl from "../controls/ButtonControl";
import OledDisplayControl from "../controls/OledDisplayControl";
import useKnobTurnGesture from "../../hooks/useKnobTurnGesture";
import useFaderSlideGesture from "../../hooks/useFaderSlideGesture";
import {
  cycleSwitchPositionIndex,
  getDefaultControlSize,
  isButtonControl,
  isOledControl,
  resolveSwitchPositionIndex,
  resolveSwitchPositions,
  setButtonDropdownHoverGlow,
  setOledInputHoverGlow,
  setSwitchDropdownHoverGlow,
} from "../../utils/moduleCalibrationUtils";
import { HP_REM } from "../../utils/patchLayoutUtils";

/*
Renders an individual Eurorack module faceplate inside a rack row,
including "+ CREATE ROW BELOW" drop indicator, faceplate artwork, rotary knobs, and faders.
*/
export default function PatchRackModule({
  module,
  liveModule,
  isLocked,
  isConnectionsLocked = false,
  isSelected,
  isBeingDragged,
  isHoveredForBelow,
  onSelect,
  onDragStart,
  onDragEnd,
  onUpdateKnobValue,
}) {
  const moduleHp = Number(module.hp) || 10;
  const moduleWidthRem = moduleHp * HP_REM;
  const moduleLeftRem = (module.hpPosition ?? 0) * HP_REM;

  const [editingOledId, setEditingOledId] = useState(null);
  const [hoveredOledId, setHoveredOledId] = useState(null);
  const [openButtonHudId, setOpenButtonHudId] = useState(null);
  const [hoveredButtonId, setHoveredButtonId] = useState(null);
  const isControlInteraction = Boolean(
    editingOledId || hoveredOledId || openButtonHudId || hoveredButtonId
  );
  const patchCtx = useContext(PatchContext);
  const currentMod = liveModule || module;
  const allControls = currentMod?.calibration?.jacks || [];
  const knobs = allControls.filter(
    (j) => j.type === "knob" || j.type === "attenuator"
  );
  const faders = allControls.filter((j) => j.type === "fader");
  const switches = allControls.filter((j) => j.type === "switch");
  const customControls = currentMod?.calibration?.customControls || [];
  const buttonControls = customControls.filter(
    (c) => isButtonControl(c) && !c.hideOnFaceplate
  );
  const oledControls = customControls.filter(
    (c) => isOledControl(c) && !c.hideOnFaceplate
  );

  const { handleKnobMouseDown, handleKnobDoubleClick } = useKnobTurnGesture({
    module,
    isConnectionsLocked,
    onUpdateKnobValue,
  });

  const { handleFaderMouseDown, handleFaderDoubleClick } = useFaderSlideGesture({
    module,
    isConnectionsLocked,
    onUpdateKnobValue,
  });

  return (
    <div
      data-module-instance-id={module.instanceId}
      data-draggable-module={!isLocked && !isControlInteraction ? "true" : undefined}
      draggable={!isLocked && !isControlInteraction}
      onDragStart={(e) => {
        if (
          isControlInteraction ||
          e.target?.closest?.(".oled-display-control, .button-control")
        ) {
          e.preventDefault();
          return;
        }
        onDragStart(e, module);
      }}
      onDragEnd={onDragEnd}
      onClick={(e) => {
        e.stopPropagation();
        patchCtx?.setActiveDropdownKey?.(null);
        onSelect?.(module.instanceId);
      }}
      className={`group absolute top-0 bottom-0 flex items-center justify-center transition-[opacity,transform,filter] duration-150 ${
        isLocked
          ? "cursor-default"
          : "cursor-grab active:cursor-grabbing hover:brightness-105"
      } ${
        isSelected
          ? "ring-2 ring-[#00ffc4] shadow-[0_0_18px_rgba(0,255,196,0.5)]"
          : ""
      } ${
        isBeingDragged
          ? "opacity-35 scale-[0.96] z-50 pointer-events-none"
          : openButtonHudId
          ? "z-50"
          : isSelected
          ? "z-30"
          : "z-10"
      }`}
      style={{
        left: `${moduleLeftRem}rem`,
        width: `${moduleWidthRem}rem`,
      }}
      title={
        isLocked
          ? `${module.name} (${moduleHp} HP) - Locked`
          : `${module.name} (${moduleHp} HP at ${module.hpPosition ?? 0} HP)`
      }
    >
      {/* CREATE ROW BELOW INDICATOR */}
      {isHoveredForBelow && (
        <div className="absolute -bottom-1 left-0 right-0 h-2 bg-[#00ffc4] shadow-[0_0_18px_#00ffc4] z-40 pointer-events-none rounded-full flex items-center justify-center">
          <span className="absolute top-2 whitespace-nowrap bg-[#0d121c]/95 border border-[#00ffc4] text-[#00ffc4] font-mono font-bold text-[10px] tracking-wider px-2 py-0.5 rounded shadow-[0_0_12px_rgba(0,255,196,0.6)]">
            + CREATE ROW BELOW
          </span>
        </div>
      )}

      {/* MODULE FACEPLATE IMAGE */}
      <img
        src={module.image}
        alt={module.name}
        draggable={false}
        className="h-full w-full object-fill block select-none pointer-events-none"
      />

      {/* ROTARY KNOB & FADER CONTROLS OVERLAY (Interactive knobs on non-blocking layer) */}
      <div className="absolute inset-0 pointer-events-none overflow-visible z-[25]">
        {knobs.map((knob) => {
          const knobSize = Number(knob.size) || getDefaultControlSize(knob.type);

          const currentAngle = module.knobValues?.[knob.id] ?? 0;
          const percent = Math.round((currentAngle / 180) * 100);
          const titleText = isConnectionsLocked
            ? `${knob.name || "Knob"} (${percent >= 0 ? "+" : ""}${percent}%) • Locked (Connections locked)`
            : `${knob.name || "Knob"} (${percent >= 0 ? "+" : ""}${percent}%) • Drag up/down to adjust, double-click to center`;

          return (
            <RotaryControl
              key={knob.id}
              jack={{ ...knob, size: knobSize }}
              angle={currentAngle}
              cursorClass={isConnectionsLocked ? "cursor-not-allowed" : "cursor-ns-resize"}
              title={titleText}
              isLocked={isConnectionsLocked}
              isInteractive={true}
              onMouseDown={(e) => handleKnobMouseDown(e, knob)}
              onDoubleClick={(e) => handleKnobDoubleClick(e, knob)}
            />
          );
        })}

        {faders.map((fader) => {
          const faderLength =
            Number(fader.size) || getDefaultControlSize("fader");
          const currentVal = module.knobValues?.[fader.id] ?? 0;
          const percent = Math.round(currentVal + 50);
          const titleText = isConnectionsLocked
            ? `${fader.name || "Fader"} (${percent}%) • Locked (Connections locked)`
            : `${fader.name || "Fader"} (${percent}%) • Drag to slide, double-click to center`;

          return (
            <FaderControl
              key={fader.id}
              jack={{ ...fader, size: faderLength }}
              value={currentVal}
              cursorClass={isConnectionsLocked ? "cursor-not-allowed" : "cursor-grab"}
              title={titleText}
              isLocked={isConnectionsLocked}
              isInteractive={true}
              onMouseDown={(e) => handleFaderMouseDown(e, fader)}
              onDoubleClick={(e) => handleFaderDoubleClick(e, fader)}
            />
          );
        })}

        {switches.map((sw) => {
          const switchSize = Number(sw.size) || getDefaultControlSize("switch");
          const positions = resolveSwitchPositions(sw);
          const activeIdx = resolveSwitchPositionIndex(
            sw,
            module.knobValues?.[sw.id]
          );
          const activeLabel = positions[activeIdx];
          const titleText = isConnectionsLocked
            ? `${sw.name || "Switch"}: ${activeLabel} • Locked (Connections locked)`
            : `${sw.name || "Switch"}: ${activeLabel} • Click to toggle`;

          return (
            <SwitchControl
              key={sw.id}
              jack={{ ...sw, size: switchSize }}
              positionIndex={activeIdx}
              cursorClass={isConnectionsLocked ? "cursor-not-allowed" : "cursor-pointer"}
              title={titleText}
              isLocked={isConnectionsLocked}
              isInteractive={true}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseEnter={() =>
                setSwitchDropdownHoverGlow(module.instanceId, sw.id, true)
              }
              onMouseLeave={() =>
                setSwitchDropdownHoverGlow(module.instanceId, sw.id, false)
              }
              onClick={() => {
                const key = `${module.instanceId}-sw-${sw.id}`;
                patchCtx?.setActiveDropdownKey?.(key);
                patchCtx?.focusSidebarControl?.(
                  `[data-dropdown-key="${key}"]`
                );
                if (isConnectionsLocked) return;
                onUpdateKnobValue?.(
                  module.instanceId,
                  sw.id,
                  cycleSwitchPositionIndex(sw, activeIdx)
                );
              }}
            />
          );
        })}

        {buttonControls.map((ctrl) => {
          const isHudOpen = openButtonHudId === ctrl.id;
          return (
            <ButtonControl
              key={ctrl.id}
              control={ctrl}
              mode="patch"
              value={module.customValues?.[ctrl.id] ?? ctrl.options?.[0] ?? ""}
              isHudOpen={isHudOpen}
              isLocked={isConnectionsLocked}
              isReadOnly={isLocked && isConnectionsLocked}
              cursorClass="cursor-pointer"
              onMouseEnter={() => {
                setHoveredButtonId(ctrl.id);
                setButtonDropdownHoverGlow(module.instanceId, ctrl.id, true);
              }}
              onMouseLeave={() => {
                setHoveredButtonId((prev) => (prev === ctrl.id ? null : prev));
                setButtonDropdownHoverGlow(module.instanceId, ctrl.id, false);
              }}
              onToggleHud={(open) => {
                const key = `${module.instanceId}-${ctrl.id}`;
                setOpenButtonHudId(open ? ctrl.id : null);
                patchCtx?.setActiveDropdownKey?.(open ? key : null);
                if (open) {
                  patchCtx?.focusSidebarControl?.(
                    `[data-dropdown-key="${key}"]`
                  );
                }
              }}
              onCloseHud={() => {
                const key = `${module.instanceId}-${ctrl.id}`;
                setOpenButtonHudId((prev) => (prev === ctrl.id ? null : prev));
                patchCtx?.setActiveDropdownKey?.((prev) =>
                  prev === key ? null : prev
                );
              }}
              onSelectOption={(nextOpt) =>
                patchCtx?.updateCustomValue?.(module.instanceId, ctrl.id, nextOpt)
              }
            />
          );
        })}

        {oledControls.map((ctrl) => (
          <OledDisplayControl
            key={ctrl.id}
            control={ctrl}
            mode="patch"
            value={module.customValues?.[ctrl.id] ?? ""}
            isLocked={isConnectionsLocked}
            cursorClass={isConnectionsLocked ? "cursor-not-allowed" : "cursor-text"}
            onMouseEnter={() => {
              setHoveredOledId(ctrl.id);
              setOledInputHoverGlow(module.instanceId, ctrl.id, true);
            }}
            onMouseLeave={() => {
              setHoveredOledId((prev) => (prev === ctrl.id ? null : prev));
              setOledInputHoverGlow(module.instanceId, ctrl.id, false);
            }}
            onChangeValue={(nextVal) =>
              patchCtx?.updateCustomValue?.(module.instanceId, ctrl.id, nextVal)
            }
            onClick={() => {
              patchCtx?.setActiveDropdownKey?.(null);
              patchCtx?.focusSidebarControl?.(
                `[data-oled-input-key="${module.instanceId}-${ctrl.id}"]`
              );
            }}
            onEditingChange={(editing) => {
              const key = `${module.instanceId}-${ctrl.id}`;
              setEditingOledId((prev) =>
                editing ? ctrl.id : prev === ctrl.id ? null : prev
              );
              patchCtx?.setActiveOledKey?.((prev) =>
                editing ? key : prev === key ? null : prev
              );
            }}
          />
        ))}
      </div>
    </div>
  );
}
