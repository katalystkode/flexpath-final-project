import PatchRackModule from "./PatchRackModule";
import {
  ROW_CAPACITY_HP,
  HP_REM,
  ROW_WIDTH_REM,
  getRowHeightRem,
} from "../../utils/patchLayoutUtils";

export default function PatchRackRow({
  row,
  patchRackEmpty,
  activeRack = [],
  isLocked,
  isConnectionsLocked = false,
  selectedModuleId,
  setSelectedModuleId,
  draggedId,
  draggedModHp,
  draggedModU = 3,
  dropTargetRow,
  dropTargetHp,
  dropPosition,
  dropTargetModuleId,
  onDragStart,
  onDragEnd,
  onRowDragOver,
  onRowDrop,
  rowCapacityHp = ROW_CAPACITY_HP,
  rowWidthRem = ROW_WIDTH_REM,
  onUpdateKnobValue,
  isFirstRow = true,
  isLastRow = true,
  nextRow = null,
}) {
  const rowU = row.rowU || 3;
  const rowHeightRem = row.rowHeightRem || getRowHeightRem(rowU);
  const isRowDropIndicator =
    draggedId &&
    dropTargetRow === row.rowIndex &&
    (dropPosition === "row-above" || dropPosition === "row-below");
  const isAbove = dropPosition === "row-above";

  const renderRail = (isTop, badgeRow, roundedClass) => (
    <div
      className={`patch-mounting-rail ${
        isTop ? "patch-mounting-rail--top" : "patch-mounting-rail--bottom"
      } h-[1.375rem] w-full flex items-center justify-between px-3 select-none relative border-none ${roundedClass}`}
    >
      <div className="w-full flex justify-between items-center overflow-hidden pointer-events-none">
        {Array.from({ length: rowCapacityHp }).map((_, i) => (
          <span
            key={i}
            className="inline-block w-[0.375rem] h-[0.375rem] rounded-full bg-[#0a151b] border border-[#00ffc4]/80 shadow-[0_0_4px_rgba(0,255,196,0.6),inset_0_0_2px_rgba(0,255,196,0.5)] shrink-0"
          />
        ))}
      </div>

      {badgeRow && badgeRow.modules.length > 0 && (
        <span className="absolute right-3 text-[9px] font-mono tracking-wider text-[#00ffc4] bg-[#0c1017]/60 backdrop-blur-xl px-2.5 py-0.5 rounded-full border border-[#00ffc4]/30 uppercase pointer-events-none shadow-[0_2px_10px_rgba(0,0,0,0.3),0_0_12px_rgba(0,255,196,0.15)]">
          Row {badgeRow.rowIndex + 1} • {badgeRow.rowU || 3}U • {badgeRow.rowHp}
          /{rowCapacityHp} HP
        </span>
      )}
    </div>
  );

  return (
    <div
      id={`patch-rack-row-${row.rowIndex}`}
      className={`patch-rack-row ${
        isFirstRow && isLastRow ? "patch-rack-row--single" : ""
      } relative flex flex-col select-none border-none ${
        isFirstRow && isLastRow
          ? "rounded-2xl"
          : isFirstRow
          ? "rounded-t-2xl rounded-b-none"
          : isLastRow
          ? "rounded-b-2xl rounded-t-none"
          : "rounded-none"
      }`}
      style={{
        width: `${rowWidthRem}rem`,
        maxWidth: `${rowWidthRem}rem`,
      }}
    >
      {/* TOP MOUNTING RAIL (Only rendered on the first row of the case) */}
      {isFirstRow && renderRail(true, row, "rounded-t-2xl")}

      {/* MODULES CANVAS ROW (1 HP Snap Grid Canvas) */}
      <div
        id={`patch-modules-container-${row.rowIndex}`}
        onDragOver={(e) => onRowDragOver(e, row.rowIndex)}
        onDrop={(e) => onRowDrop(e, row.rowIndex)}
        className="patch-row-canvas relative border-none"
        style={{
          height: `${rowHeightRem}rem`,
          minHeight: `${rowHeightRem}rem`,
          width: `${rowWidthRem}rem`,
          minWidth: `${rowWidthRem}rem`,
        }}
      >
        {/* CREATE ROW ABOVE / BELOW INDICATOR */}
        {isRowDropIndicator && (
          <div
            className={`absolute ${
              isAbove ? "-top-1" : "-bottom-1"
            } left-0 right-0 h-2 bg-[#00ffc4] shadow-[0_0_18px_#00ffc4] z-50 pointer-events-none rounded-full flex items-center justify-center`}
          >
            <span
              className={`absolute ${
                isAbove ? "top-2" : "bottom-2"
              } whitespace-nowrap bg-[#0d121c]/95 border border-[#00ffc4] text-[#00ffc4] font-mono font-bold text-[10px] tracking-wider px-2.5 py-0.5 rounded shadow-[0_0_12px_rgba(0,255,196,0.6)]`}
            >
              + CREATE {draggedModU}U ROW {isAbove ? "ABOVE" : "BELOW"}
            </span>
          </div>
        )}

        {patchRackEmpty ? (
          /* EMPTY RACK STATE */
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#8a99ad]">
            <div className="w-14 h-14 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl flex items-center justify-center mb-3 text-[#00ffc4] shadow-[0_8px_24px_rgba(0,0,0,0.4),0_0_20px_rgba(0,255,196,0.12),inset_0_1px_0_rgba(255,255,255,0.18)]">
              <i className="bi bi-grid-3x3-gap text-2xl" />
            </div>
            <h4 className="text-white/90 font-mono text-[1.0156rem] uppercase tracking-wider mb-1 font-semibold">
              Patch Rack Is Empty
            </h4>
            <p className="text-[0.9125rem] text-[#8a99ad] max-w-sm">
              Search modules from your Active Rack in the top search bar to snap
              them into your virtual eurorack <br/>({rowCapacityHp} HP Case).
            </p>
          </div>
        ) : (
          /* ACTIVE MODULES PLACED AT EXACT HP POSITIONS */
          row.modules.map((module) => {
            const isBeingDragged = draggedId === module.instanceId;
            const isHoveredForBelow =
              dropPosition === "below" &&
              String(dropTargetModuleId) === String(module.instanceId);

            const liveModule =
              activeRack.find(
                (m) =>
                  String(m.instanceId) === String(module.instanceId) ||
                  (m.id && module.id && String(m.id) === String(module.id)) ||
                  (m.name &&
                    module.name &&
                    m.name.toLowerCase() === module.name.toLowerCase())
              ) || module;

            return (
              <PatchRackModule
                key={module.instanceId}
                module={module}
                liveModule={liveModule}
                isLocked={isLocked}
                isConnectionsLocked={isConnectionsLocked}
                isSelected={selectedModuleId === module.instanceId}
                isBeingDragged={isBeingDragged}
                isHoveredForBelow={isHoveredForBelow}
                onSelect={setSelectedModuleId}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                onUpdateKnobValue={onUpdateKnobValue}
              />
            );
          })
        )}

        {/* 1 HP SNAPPING DROP PREVIEW SILHOUETTE GHOST */}
        {draggedId &&
          dropTargetRow === row.rowIndex &&
          dropPosition === "horizontal" &&
          dropTargetHp !== null && (
            <div
              className="absolute top-0 bottom-0 z-[45] pointer-events-none rounded-lg transition-all duration-75 flex flex-col items-center justify-center border-2 border-dashed border-[#00ffc4] bg-[#00ffc4]/15 backdrop-blur-md shadow-[0_0_1.75rem_rgba(0,255,196,0.35),inset_0_0_1.25rem_rgba(0,255,196,0.15)]"
              style={{
                left: `${dropTargetHp * HP_REM}rem`,
                width: `${draggedModHp * HP_REM}rem`,
              }}
            >
              <div className="bg-[#080d16]/85 backdrop-blur-md border border-[#00ffc4] text-[#00ffc4] font-mono text-[10px] font-bold px-2 py-0.5 rounded shadow whitespace-nowrap">
                {dropTargetHp} HP • {draggedModHp} HP Wide
              </div>
            </div>
          )}
      </div>

      {/* BOTTOM MOUNTING RAIL (Shared with next row when multi-row) */}
      {renderRail(
        false,
        !isLastRow ? nextRow : null,
        isLastRow ? "rounded-b-2xl" : "rounded-none"
      )}
    </div>
  );
}
