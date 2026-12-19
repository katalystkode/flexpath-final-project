import { useContext, useRef } from "react";
import WorkspaceContainer from "./WorkspaceContainer";
import PatchCablesOverlay from "./PatchCablesOverlay";
import PatchRackRow from "./PatchRackRow";
import usePatchDragAndDrop from "../../hooks/usePatchDragAndDrop";
import { groupModulesByRow, ROW_CAPACITY_HP, HP_REM } from "../../utils/patchLayoutUtils";
import { PatchContext } from "../../context/PatchContext";
import { RackContext } from "../../context/RackContext";

export default function PatchStudioWorkspace() {
  const {
    caseHp = ROW_CAPACITY_HP,
    patchRack,
    reorderPatchRack,
    moveModuleHp,
    connections,
    isLocked,
    isConnectionsLocked,
    setSelectedConnectionId,
    selectedModuleId,
    setSelectedModuleId,
    setActiveDropdownKey,
    updateKnobValue,
  } = useContext(PatchContext);
  const { activeRack } = useContext(RackContext);

  const modulesContainerRef = useRef(null);

  const activeCaseHp = caseHp || ROW_CAPACITY_HP;
  const rowWidthRem = activeCaseHp * HP_REM;

  const {
    draggedId,
    draggedModHp,
    draggedModU,
    dropTargetRow,
    dropTargetHp,
    dropPosition,
    dropTargetModuleId,
    handleDragStart,
    handleDragEnd,
    handleRowDragOver,
    handleRowDrop,
    handleBottomRowDrop,
    handleWorkspaceClick,
  } = usePatchDragAndDrop({
    patchRack,
    reorderPatchRack,
    moveModuleHp,
    isLocked,
    selectedModuleId,
    setSelectedModuleId,
    setSelectedConnectionId,
    caseHp: activeCaseHp,
  });

  const rows = groupModulesByRow(patchRack);

  return (
    <WorkspaceContainer
      storageKey="eurorack_patch_studio_zoom"
      initialScale={1.0}
      minScale={0.5}
      maxScale={2.0}
      step={0.05}
      canvasClassName="!items-start !pt-8 !pl-[10px] !pr-[87px]"
      editorClassName="!items-start !min-h-0 !min-w-0 !bg-transparent !backdrop-blur-none !shadow-none !pt-2 !pb-4 !px-0"
      onClick={(e) => {
        setActiveDropdownKey?.(null);
        handleWorkspaceClick(e);
      }}
    >
      {/* SIZED WORKSPACE WRAPPER */}
      <div
        className="flex flex-col items-center justify-start select-none overflow-visible w-fit"
        style={{ maxWidth: `${rowWidthRem}rem` }}
      >
        {/* VIRTUAL MODULAR CASE ENCLOSURE */}
        <div
          id="patch-rack-case"
          ref={modulesContainerRef}
          className="relative flex flex-col rounded-2xl select-none"
          style={{
            width: `${rowWidthRem}rem`,
            maxWidth: `${rowWidthRem}rem`,
          }}
        >
          {rows.map((row, index) => (
            <PatchRackRow
              key={row.rowIndex}
              row={row}
              patchRackEmpty={patchRack.length === 0}
              activeRack={activeRack}
              isLocked={isLocked}
              isConnectionsLocked={isConnectionsLocked}
              selectedModuleId={selectedModuleId}
              setSelectedModuleId={setSelectedModuleId}
              draggedId={draggedId}
              draggedModHp={draggedModHp}
              draggedModU={draggedModU}
              dropTargetRow={dropTargetRow}
              dropTargetHp={dropTargetHp}
              dropPosition={dropPosition}
              dropTargetModuleId={dropTargetModuleId}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onRowDragOver={handleRowDragOver}
              onRowDrop={handleRowDrop}
              rowCapacityHp={activeCaseHp}
              rowWidthRem={rowWidthRem}
              onUpdateKnobValue={updateKnobValue}
              isFirstRow={index === 0}
              isLastRow={index === rows.length - 1}
              nextRow={rows[index + 1] || null}
            />
          ))}

          {/* VIRTUAL PATCH CABLES OVERLAY */}
          <PatchCablesOverlay
            containerRef={modulesContainerRef}
            connections={connections}
            patchRack={patchRack}
            activeRack={activeRack}
          />
        </div>

        {/* DRAG-AND-DROP BOTTOM ROW CREATION SLOT */}
        {!isLocked && draggedId && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={handleBottomRowDrop}
            className="mt-3 w-full py-3.5 border-2 border-dashed border-[#00ffc4]/70 bg-[#00ffc4]/10 backdrop-blur-xl text-[#00ffc4] shadow-[0_0_24px_rgba(0,255,196,0.25),inset_0_0_20px_rgba(0,255,196,0.08)] rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer"
          >
            <span className="font-mono text-xs uppercase tracking-widest flex items-center gap-2">
              <i className="bi bi-plus-circle-dotted text-base"></i>
              Drop here to create new {draggedModU}U rack row
            </span>
          </div>
        )}
      </div>
    </WorkspaceContainer>
  );
}
