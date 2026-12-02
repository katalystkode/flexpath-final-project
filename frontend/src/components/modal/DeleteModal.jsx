import { useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ModalContext } from "../../context/ModalContext";
import { RackContext } from "../../context/RackContext";
import { PatchContext } from "../../context/PatchContext";
import { DataContext, API_URL } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { deleteUserAccount, authFetch } from "../../services/authService";
import { useModuleEditor } from "../../hooks/useModuleEditor";

/*
Unified Delete Confirmation Modal handling all deletion actions across Matrix I/O:
- deleteModule / deletePatchModule
- deletePatch / deleteSavedPatch
- deleteControl / deleteConnection
- deleteAccount
 */
export default function DeleteModal(props) {
  const location = useLocation();
  const navigate = useNavigate();
  const { closeModal, openModal, activeModal, modalProps } =
    useContext(ModalContext);
  const { removeModuleFromRack, activeModule } = useContext(RackContext);
  const { commitCalibration } = useModuleEditor();
  const {
    removeModuleFromPatchRack,
    removeConnection,
    clearPatch,
    isLocked,
  } = useContext(PatchContext);
  const {
    setSavedPatches,
    selectedPatch,
    setSelectedPatchId,
    removePublicPatch,
    setPublicPatches,
  } = useContext(DataContext);
  const { currentUser, logout } = useAuth();

  const returnToAdminConsole = () => {
    openModal("adminConsole", {
      initialTab: modalProps?.initialTab || "modules",
      initialSearchQuery: modalProps?.initialSearchQuery || "",
    });
  };

  // DELETE MODULE (RACK MANAGER, PATCH STUDIO, OR ADMIN CONSOLE)
  if (activeModal === "deleteModule" || activeModal === "deletePatchModule") {
    const isFromAdmin = Boolean(modalProps?.fromAdminConsole);
    const isPatchStudio =
      !isFromAdmin &&
      (location.pathname.includes("/patch-studio") ||
        activeModal === "deletePatchModule");

    const targetInstanceId =
      modalProps?.instanceId ||
      modalProps?.module?.instanceId ||
      (!isPatchStudio ? activeModule?.instanceId : null);

    const moduleName =
      modalProps?.moduleName ||
      modalProps?.module?.name ||
      (!isPatchStudio ? activeModule?.name : null) ||
      "this module";

    const ownerUsername = modalProps?.module?.username;

    const handleCancelModule = () => {
      if (isFromAdmin) {
        returnToAdminConsole();
      } else {
        closeModal();
      }
    };

    const handleDeleteModule = async () => {
      if (isFromAdmin && typeof modalProps?.onConfirmDelete === "function") {
        await modalProps.onConfirmDelete();
        returnToAdminConsole();
        return;
      }
      if (targetInstanceId) {
        if (isPatchStudio) {
          removeModuleFromPatchRack?.(targetInstanceId);
        } else {
          removeModuleFromRack?.(targetInstanceId);
        }
      }
      closeModal();
    };

    return (
      <>
        {isFromAdmin && (
          <button
            type="button"
            className="modal-x-close"
            title="Close"
            onClick={handleCancelModule}
          >
            &times;
          </button>
        )}
        <h3 className="modal-title modal-title-spaced">DELETE MODULE</h3>
        <p className="modal-body modal-body-spaced">
          {isPatchStudio ? (
            <>
              Are you sure you want to delete{" "}
              <strong className="text-white">{moduleName}</strong> from patch
              rack with all connections and knob positions?
            </>
          ) : (
            <>
              Are you sure you want to delete{" "}
              <strong className="text-white">{moduleName}</strong>
              {isFromAdmin && ownerUsername ? (
                <>
                  {" "}
                  (<strong className="text-[#00ffc4]">@{ownerUsername}</strong>)
                </>
              ) : null}{" "}
              from {isFromAdmin ? "their" : "your"} active rack? This will
              remove all associated custom controls and jack calibrations.
            </>
          )}
        </p>
        <div className="modal-actions modal-actions-end">
          <button
            type="button"
            onClick={handleCancelModule}
            className="modal-btn secondary-btn"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteModule}
            className="modal-btn danger-btn"
          >
            DELETE
          </button>
        </div>
      </>
    );
  }

  // DELETE CONTROL OR PATCH CONNECTION
  if (activeModal === "deleteControl" || activeModal === "deleteConnection") {
    const isConnectionDelete =
      location.pathname.includes("/patch-studio") ||
      activeModal === "deleteConnection" ||
      Boolean(modalProps?.connection);

    if (isConnectionDelete) {
      const connection = modalProps?.connection || modalProps?.item;
      if (!connection) return null;

      const fromDesc = `${connection.fromModuleName || "Output Module"} (${
        connection.fromJackName || "Out"
      })`;
      const toDesc = `${connection.toModuleName || "Input Module"} (${
        connection.toJackName || "In"
      })`;

      const handleDeleteConnection = () => {
        if (connection.id) {
          removeConnection(connection.id);
        }
        closeModal();
      };

      return (
        <>
          <h3 className="modal-title modal-title-spaced">
            Delete Patch Connection
          </h3>
          <p className="modal-body modal-body-spaced">
            This will delete the connection between &quot;{fromDesc}&quot; and
            &quot;{toDesc}&quot;. Are you sure you want to proceed?
          </p>
          <div className="modal-actions">
            <button
              type="button"
              onClick={closeModal}
              className="modal-btn secondary-btn"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteConnection}
              className="modal-btn danger-btn"
            >
              Delete
            </button>
          </div>
        </>
      );
    }

    const item = modalProps?.item;
    if (!item || !activeModule) return null;

    const controlTypeDesc =
      item.type === "custom" ? "custom parameter" : item.type;

    const handleDeleteControl = () => {
      const updatedJacks = (activeModule.calibration?.jacks || []).filter(
        (j) => j.id !== item.id
      );
      const updatedCustom = (
        activeModule.calibration?.customControls || []
      ).filter((c) => c.id !== item.id);

      commitCalibration({
        ...activeModule.calibration,
        jacks: updatedJacks,
        customControls: updatedCustom,
      });

      closeModal();
    };

    return (
      <>
        <h3 className="modal-title modal-title-spaced">
          Delete Calibrated Control
        </h3>
        <p className="modal-body modal-body-spaced">
          This will delete the calibrated {controlTypeDesc} &quot;{item.name}
          &quot;. Are you sure you want to proceed?
        </p>
        <div className="modal-actions">
          <button
            type="button"
            onClick={closeModal}
            className="modal-btn secondary-btn"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteControl}
            className="modal-btn danger-btn"
          >
            Delete
          </button>
        </div>
      </>
    );
  }

  // DELETE PATCH / SAVED PATCH / ACCOUNT
  const isFromAdmin = Boolean(modalProps?.fromAdminConsole);
  const isDeleteAccount = activeModal === "deleteAccount";
  const isSavedPatches =
    !isDeleteAccount &&
    (location.pathname.includes("/saved-patches") ||
      activeModal === "deleteSavedPatch");

  const targetPatch = props?.patch || modalProps?.patch || selectedPatch;
  const targetAccountUsername =
    modalProps?.targetUsername || currentUser?.username;
  const patchOwner = targetPatch?.username || targetPatch?.author;

  const handleDeletePatchOrAccount = async () => {
    if (isFromAdmin && typeof modalProps?.onConfirmDelete === "function") {
      await modalProps.onConfirmDelete();
      returnToAdminConsole();
      return;
    }

    if (isDeleteAccount) {
      const uname = currentUser?.username?.toLowerCase();
      if (uname) {
        setPublicPatches?.((prev) =>
          (Array.isArray(prev) ? prev : []).filter(
            (p) => (p.author || p.username || "").toLowerCase() !== uname
          )
        );
      }
      await deleteUserAccount(currentUser?.username);
      logout?.();
      closeModal();
      navigate("/");
      return;
    }

    if (isSavedPatches) {
      if (targetPatch?.id) {
        authFetch(
          `${API_URL}/api/saved-patches/${encodeURIComponent(targetPatch.id)}`,
          { method: "DELETE" }
        ).catch((e) => console.error("Failed to delete saved patch from backend:", e));
        setSavedPatches((prev) =>
          (prev || []).filter((p) => p.id !== targetPatch.id)
        );
        removePublicPatch?.(targetPatch.id);
        setSelectedPatchId((prev) => (prev === targetPatch.id ? null : prev));
      }
    } else if (!isLocked && typeof clearPatch === "function") {
      clearPatch();
    }
    closeModal();
  };

  const handleCancel = () => {
    if (isFromAdmin) {
      returnToAdminConsole();
    } else if (isDeleteAccount) {
      openModal("settings");
    } else {
      closeModal();
    }
  };

  return (
    <>
      {(isSavedPatches || isDeleteAccount || isFromAdmin) && (
        <button
          type="button"
          className="modal-x-close"
          title="Close"
          onClick={handleCancel}
        >
          &times;
        </button>
      )}

      <h3 className="modal-title modal-title-spaced">
        {isDeleteAccount ? "DELETE ACCOUNT" : "DELETE PATCH"}
      </h3>

      <p className="modal-body modal-body-spaced">
        {isDeleteAccount ? (
          isFromAdmin ? (
            <>
              Are you sure you want to delete user account{" "}
              {targetAccountUsername && (
                <strong className="text-[#00ffc4]">
                  @{targetAccountUsername}
                </strong>
              )}{" "}
              with all of their saved patches and module configurations?
            </>
          ) : (
            <>
              Are you sure you want to delete your account{" "}
              {currentUser?.username && (
                <strong className="text-white">(@{currentUser.username})</strong>
              )}{" "}
              with all of your saved patches and module configurations?
            </>
          )
        ) : isSavedPatches ? (
          <>
            Are you sure you want to delete{" "}
            <strong className="text-white">
              &quot;{targetPatch?.name || "this patch"}&quot;
            </strong>
            {isFromAdmin && patchOwner ? (
              <>
                {" "}
                (<strong className="text-[#00ffc4]">@{patchOwner}</strong>)
              </>
            ) : null}
            ? This will permanently remove it from{" "}
            {isFromAdmin ? "their" : "your"} saved patches library.
          </>
        ) : (
          "Are you sure you want to delete this patch? This will remove all modules, patch connections, and knob positions from the virtual rack."
        )}
      </p>

      <div className="modal-actions modal-actions-end">
        <button
          type="button"
          onClick={handleCancel}
          className="modal-btn secondary-btn"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleDeletePatchOrAccount}
          className="modal-btn danger-btn"
        >
          DELETE
        </button>
      </div>
    </>
  );
}
