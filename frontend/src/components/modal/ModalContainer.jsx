import { useContext, useRef } from "react";
import { ModalContext } from "../../context/ModalContext";
import DeleteModal from "./DeleteModal";
import SavePatchModal from "./SavePatchModal";
import NewPatchModal from "./NewPatchModal";
import AddControlModal from "./AddControlModal";
import SwitchWizardModal from "./SwitchWizardModal";
import SettingsModal from "./SettingsModal";
import AdminConsoleModal from "./AdminConsoleModal";
import AddConnectionModal from "./AddConnectionModal";
import PatchNoteModal from "./PatchNoteModal";

export default function ModalContainer() {
  const { activeModal, modalProps, closeModal } = useContext(ModalContext);
  const mouseDownTargetRef = useRef(null);

  if (!activeModal) return null;

  const renderModalContent = () => {
    switch (activeModal) {
      case "deleteModule":
      case "deletePatchModule":
      case "deletePatch":
      case "deleteSavedPatch":
      case "deleteControl":
      case "deleteConnection":
      case "deleteAccount":
        return <DeleteModal {...modalProps} />;
      case "savePatch":
      case "editPatchMeta":
        return <SavePatchModal {...modalProps} />;
      case "newPatch":
        return <NewPatchModal {...modalProps} />;
      case "addControl":
      case "editControl":
      case "customWizard":
        return <AddControlModal {...modalProps} />;
      case "switchWizard":
      case "editSwitch":
        return <SwitchWizardModal {...modalProps} />;
      case "settings":
        return <SettingsModal {...modalProps} />;
      case "adminConsole":
        return <AdminConsoleModal {...modalProps} />;
      case "addConnection":
      case "editConnection":
        return <AddConnectionModal {...modalProps} />;
      case "patchNote":
        return <PatchNoteModal {...modalProps} />;
      default:
        return null;
    }
  };

  // Closes modal only if both mousedown and mouseup (click) originated on the backdrop
  const handleBackdropClick = (e) => {
    if (
      e.target.classList.contains("modal") &&
      mouseDownTargetRef.current?.classList?.contains("modal")
    ) {
      closeModal();
    }
    mouseDownTargetRef.current = null;
  };

  const isWide =
    activeModal === "addConnection" ||
    activeModal === "editConnection" ||
    activeModal === "savePatch" ||
    activeModal === "editPatchMeta" ||
    activeModal === "patchNote" ||
    activeModal === "settings" ||
    activeModal === "adminConsole";

  return (
    <div
      className="modal"
      onMouseDown={(e) => {
        mouseDownTargetRef.current = e.target;
      }}
      onClick={handleBackdropClick}
    >
      <div className={`modal-panel ${isWide ? "modal-panel-wide" : ""}`}>
        <div className="modal-content">{renderModalContent()}</div>
      </div>
    </div>
  );
}
