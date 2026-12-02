import { useContext, useRef } from "react";
import { useLocation } from "react-router-dom";
import WorkspaceContainer from "./WorkspaceContainer";
import PatchCablesOverlay from "./PatchCablesOverlay";
import PatchRackRow from "./PatchRackRow";
import {
  groupModulesByRow,
  ROW_CAPACITY_HP,
  HP_REM,
} from "../../utils/patchLayoutUtils";
import { DataContext } from "../../context/DataContext";
import { RackContext } from "../../context/RackContext";

export default function SavedPatchesWorkspace() {
  const { pathname } = useLocation();
  const isVault = pathname.includes("/patch-vault");

  const {
    selectedPatch,
    selectedVaultPatch,
    savedPatches,
    publicPatches,
    inspectedModuleId: selectedModuleId,
    setInspectedModuleId: setSelectedModuleId,
    inspectedConnectionId: selectedConnectionId,
    setInspectedConnectionId: setSelectedConnectionId,
  } = useContext(DataContext);
  const { activeRack } = useContext(RackContext);

  const modulesContainerRef = useRef(null);

  const activePatch = isVault ? selectedVaultPatch : selectedPatch;
  const sourceList = isVault ? publicPatches : savedPatches;
  const hasPatches = (sourceList?.length || 0) > 0;
  const patchRack = activePatch?.patchRack || [];
  const isEmpty = !activePatch || patchRack.length === 0;

  const baseStorageKey = isVault
    ? "eurorack_patch_vault_zoom"
    : "eurorack_saved_patches_zoom";
  const storageKey =
    !isEmpty && activePatch?.id
      ? `${
          isVault ? "eurorack_vault_patch_zoom_" : "eurorack_saved_patch_zoom_"
        }${activePatch.id}`
      : baseStorageKey;

  const connections = activePatch?.connections || [];
  const activeCaseHp = activePatch?.caseHp || ROW_CAPACITY_HP;
  const rowWidthRem = activeCaseHp * HP_REM;
  const rows = isEmpty ? [] : groupModulesByRow(patchRack);

  return (
    <WorkspaceContainer
      storageKey={storageKey}
      initialScale={1.0}
      minScale={0.5}
      maxScale={2.0}
      step={0.05}
      canvasClassName={
        isEmpty
          ? "!pt-[20px] !pl-[10px] !pr-[87px]"
          : "!items-start !pt-8 !pl-[10px] !pr-[87px]"
      }
      editorClassName={`!bg-transparent !backdrop-blur-none !shadow-none !pt-2 !pb-4 !px-0 ${
        isEmpty ? "" : "!items-start !min-h-0 !min-w-0"
      }`}
      onClick={
        isEmpty
          ? undefined
          : () => {
              setSelectedModuleId(null);
              setSelectedConnectionId(null);
            }
      }
    >
      {isEmpty ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-12 text-center text-[#8a99ad]">
          <div className="flex flex-col items-center px-12 py-10 rounded-3xl border border-white/10 bg-[rgba(18,22,31,0.55)] backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <div className="w-16 h-16 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl flex items-center justify-center mb-4 text-[#00ffc4] shadow-[0_8px_24px_rgba(0,0,0,0.4),0_0_20px_rgba(0,255,196,0.12),inset_0_1px_0_rgba(255,255,255,0.18)]">
              <i
                className={`bi ${
                  isVault ? "bi-globe2" : "bi-collection"
                } text-3xl`}
              />
            </div>
            <h3 className="text-white font-mono text-[1.4625rem] uppercase tracking-wider mb-3 font-semibold">
              {isVault
                ? hasPatches
                  ? "Select a Public Patch from Patch Vault"
                  : "Patch Vault is Empty"
                : hasPatches
                  ? "Select a Patch to Inspect"
                  : "No Saved Patches Yet"}
            </h3>
            <p className="text-[1.314rem] text-[#8a99ad] max-w-2xl">
              {isVault
                ? hasPatches
                  ? "Browse or search public community patches to inspect their rack layout, custom parameters, and cable routing—or save them to your own library."
                  : "Publish a patch as PUBLIC when saving in Patch Studio (or toggle a patch to PUBLIC in Saved Patches) to share it in the universal Patch Vault."
                : hasPatches
                  ? "Choose a saved patch from the sidebar library to view its complete Eurorack case, knob calibrations, and cable routing."
                  : "Design patches in Patch Studio and click SAVE in the toolbar to archive your modular patches."}
            </p>
          </div>
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-start select-none overflow-visible w-fit"
          style={{ maxWidth: `${rowWidthRem}rem` }}
        >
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
                patchRackEmpty={false}
                activeRack={activeRack}
                isLocked={true}
                isConnectionsLocked={true}
                selectedModuleId={selectedModuleId}
                setSelectedModuleId={setSelectedModuleId}
                rowCapacityHp={activeCaseHp}
                rowWidthRem={rowWidthRem}
                isFirstRow={index === 0}
                isLastRow={index === rows.length - 1}
                nextRow={rows[index + 1] || null}
              />
            ))}

            <PatchCablesOverlay
              containerRef={modulesContainerRef}
              connections={connections}
              patchRack={patchRack}
              activeRack={activeRack}
              selectedConnectionId={selectedConnectionId}
              setSelectedConnectionId={setSelectedConnectionId}
            />
          </div>
        </div>
      )}
    </WorkspaceContainer>
  );
}
