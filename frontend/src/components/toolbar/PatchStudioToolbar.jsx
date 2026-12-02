import { useContext } from "react";
import { ModalContext } from "../../context/ModalContext";
import { PatchContext } from "../../context/PatchContext";
import { CASE_SIZES } from "../../utils/patchLayoutUtils";
import useUndoRedoShortcuts from "../../hooks/useUndoRedoShortcuts";

export default function PatchStudioToolbar() {
  const { openModal } = useContext(ModalContext);
  const {
    isLocked,
    isConnectionsLocked,
    patchRack,
    caseHp,
    setCaseHp,
    undoAction,
    redoAction,
    canUndo,
    canRedo,
  } = useContext(PatchContext);

  useUndoRedoShortcuts({ undoAction, redoAction, canUndo, canRedo });

  const isEmpty = patchRack.length === 0;
  const isAddDisabled = isConnectionsLocked || isEmpty;
  const addDisabledTitle = isEmpty
    ? "Add modules to Patch Rack first"
    : isConnectionsLocked
    ? "Connections are locked"
    : "";

  return (
    <div className="toolbar">
      {/* LEFT: CONNECTION & UNDO / REDO CONTROLS */}
      <div className="toolbar-left flex items-center gap-2">
        <button
          type="button"
          onClick={() => openModal("addConnection")}
          disabled={isAddDisabled}
          className="btn-tactile"
          title={addDisabledTitle || "Add Connection"}
        >
          + CONNECTION
        </button>

        <button
          type="button"
          onClick={() => openModal("patchNote", { readOnly: false })}
          disabled={isAddDisabled}
          className="btn-tactile"
          title={addDisabledTitle || "Add or Edit Patch Note"}
        >
          + NOTE
        </button>

        <div className="flex items-center gap-1 ml-2">
          <button
            type="button"
            onClick={undoAction}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="btn-tactile"
          >
            ↺
          </button>
          <button
            type="button"
            onClick={redoAction}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="btn-tactile"
          >
            ↻
          </button>
        </div>
      </div>

      {/* CENTER: CASE SIZE SELECTOR */}
      <div className="toolbar-center flex items-center justify-center shrink-0">
        <div className="flex items-center gap-1.5 bg-[#0b1019]/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/[0.08] shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] shrink-0">
          <span className="text-xs font-mono tracking-widest text-[#8a99ad] uppercase px-1.5 select-none font-semibold whitespace-nowrap">
            Case
          </span>
          <div className="flex items-center gap-1">
            {CASE_SIZES.map((size) => {
              const isActive = (caseHp || 48) === size;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setCaseHp(size)}
                  className={`px-3 py-1 text-[13.5px] font-mono font-semibold rounded transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-[#00ffc4]/20 text-[#00ffc4] border border-[#00ffc4]/50 shadow-[0_0_10px_rgba(0,255,196,0.3)]"
                      : "text-[#8a99ad] hover:text-[#00ffc4] hover:bg-[#00ffc4]/12 hover:border-[#00ffc4]/60 hover:shadow-[0_0_10px_rgba(0,255,196,0.22)] border border-transparent"
                  }`}
                  title={`Set virtual case width to ${size} HP`}
                >
                  {size} HP
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT: SAVE & DELETE BUTTONS */}
      <div className="toolbar-right flex items-center gap-2">
        <button
          type="button"
          onClick={() => openModal("newPatch")}
          className="btn-tactile flex items-center"
          title="New patch"
        >
          <i className="bi bi-file-earmark-plus text-[#00ffc4] mr-2 text-base"></i>{" "}
          NEW
        </button>

        <button
          type="button"
          onClick={() => openModal("savePatch")}
          disabled={isEmpty}
          title={isEmpty ? "No modules to save" : "Save Patch"}
          className="btn-tactile flex items-center"
        >
          <i className="bi bi-floppy text-[#00ffc4] mr-2 text-base"></i> SAVE
        </button>

        <button
          type="button"
          onClick={() => openModal("deletePatch")}
          disabled={isLocked || isEmpty}
          title={
            isLocked
              ? "Patch Rack is locked"
              : isEmpty
              ? "No modules to delete"
              : "Delete Patch"
          }
          className="danger-btn"
        >
          <i className="bi bi-trash3 text-base"></i> DELETE
        </button>
      </div>
    </div>
  );
}
