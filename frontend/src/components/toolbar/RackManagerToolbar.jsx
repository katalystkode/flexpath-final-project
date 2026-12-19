import { useContext } from "react";
import { RackContext } from "../../context/RackContext";
import { ModalContext } from "../../context/ModalContext";
import useUndoRedoShortcuts from "../../hooks/useUndoRedoShortcuts";

export default function RackManagerToolbar() {
  const {
    undoAction,
    redoAction,
    canUndo,
    canRedo,
    isRackLocked,
    activeRack,
    activeModule,
    setRackSidebarTab,
  } = useContext(RackContext);
  const { openModal } = useContext(ModalContext);

  const isControlsDisabled = isRackLocked || !activeModule;
  const controlsDisabledTitle =
    !activeModule && (activeRack?.length || 0) === 0
      ? "Add modules to Active Rack first"
      : !activeModule
      ? "Select a module first"
      : isRackLocked
      ? "Active Rack is locked"
      : "";

  useUndoRedoShortcuts({ undoAction, redoAction, canUndo, canRedo });

  return (
    <div className="toolbar toolbar--rack-manager">
      {/* LEFT SIDE: CONTROL ADDITION BUTTONS */}
      <div className="toolbar-left flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "input" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Input"}
        >
          + INPUT
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "output" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Output"}
        >
          + OUTPUT
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "knob" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Knob"}
        >
          + KNOB
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "fader" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Fader"}
        >
          + FADER
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("switchWizard");
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Switch"}
        >
          + SWITCH
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "custom", controlSubtype: "dropdown" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add Button or Sidebar Dropdown"}
        >
          + BUTTON
        </button>

        <button
          type="button"
          onClick={() => {
            setRackSidebarTab?.("calibration");
            openModal("addControl", { type: "custom", controlSubtype: "text" });
          }}
          disabled={isControlsDisabled}
          className={`btn-tactile ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
          title={controlsDisabledTitle || "Add OLED Display or Sidebar Text Field"}
        >
          + OLED
        </button>
      </div>

      {/* CENTER: UNDO / REDO BUTTONS */}
      <div className="toolbar-center">
        <button
          type="button"
          onClick={undoAction}
          disabled={!canUndo}
          title="Undo"
          className="btn-tactile"
        >
          ↺
        </button>

        <button
          type="button"
          onClick={redoAction}
          disabled={!canRedo}
          title="Redo"
          className="btn-tactile"
        >
          ↻
        </button>
      </div>

      {/* RIGHT SIDE: DELETE MODULE BUTTON */}
      <div className="toolbar-right">
        <button
          type="button"
          onClick={() => openModal("deleteModule")}
          disabled={isControlsDisabled}
          title={
            (activeRack?.length || 0) === 0
              ? "No modules in rack"
              : isRackLocked
              ? "Active Rack is locked"
              : "Delete Module"
          }
          className={`danger-btn flex items-center ${isControlsDisabled ? "opacity-40 cursor-not-allowed" : ""}`}
        >
          <i className="bi bi-trash3 text-base"></i> DELETE
        </button>
      </div>
    </div>
  );
}