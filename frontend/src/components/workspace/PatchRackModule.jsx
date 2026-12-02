import RotaryControl from "../controls/RotaryControl";
import useKnobTurnGesture from "../../hooks/useKnobTurnGesture";
import { HP_REM } from "../../utils/patchLayoutUtils";

/*
Renders an individual Eurorack module faceplate inside a rack row,
including "+ CREATE ROW BELOW" drop indicator, faceplate artwork, and calibrated rotary knobs.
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

  const currentMod = liveModule || module;
  const knobs = (currentMod?.calibration?.jacks || []).filter(
    (j) => j.type === "knob" || j.type === "attenuator"
  );

  const { handleKnobMouseDown, handleKnobDoubleClick } = useKnobTurnGesture({
    module,
    isConnectionsLocked,
    onUpdateKnobValue,
  });

  return (
    <div
      data-module-instance-id={module.instanceId}
      data-draggable-module={!isLocked ? "true" : undefined}
      draggable={!isLocked}
      onDragStart={(e) => onDragStart(e, module)}
      onDragEnd={onDragEnd}
      onClick={(e) => {
        e.stopPropagation();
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

      {/* ROTARY KNOB CONTROLS OVERLAY (Interactive knobs on non-blocking layer) */}
      <div className="absolute inset-0 pointer-events-none overflow-visible z-[25]">
        {knobs.map((knob) => {
          const isAtten = knob.type === "attenuator";
          const knobSize = Number(knob.size) || (isAtten ? 32 : 96);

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
              cursorClass={isConnectionsLocked ? "cursor-default" : "cursor-ns-resize"}
              title={titleText}
              isLocked={isConnectionsLocked}
              isInteractive={true}
              onMouseDown={(e) => handleKnobMouseDown(e, knob)}
              onDoubleClick={(e) => handleKnobDoubleClick(e, knob)}
            />
          );
        })}
      </div>
    </div>
  );
}
