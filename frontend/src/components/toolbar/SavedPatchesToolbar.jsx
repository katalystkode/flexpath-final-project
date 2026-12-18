import { useContext, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useMarquee from "../../hooks/useMarquee";
import { DataContext } from "../../context/DataContext";
import { PatchContext } from "../../context/PatchContext";
import { ModalContext } from "../../context/ModalContext";
import { useAuth } from "../../context/AuthContext";

export default function SavedPatchesToolbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isVault = location.pathname.includes("/patch-vault");

  const {
    selectedPatch,
    selectedVaultPatch,
    savedPatches,
    setSelectedPatchId,
    savePublicPatchToLibrary,
    togglePatchVisibility,
  } = useContext(DataContext);
  const { setPatchRack, setConnections, setCaseHp, setCurrentPatchMeta } =
    useContext(PatchContext);
  const { openModal } = useContext(ModalContext);
  const { currentUser } = useAuth();

  const activePatch = isVault ? selectedVaultPatch : selectedPatch;
  const defaultTitle = isVault ? "PATCH VAULT" : "PATCH ARCHIVE";

  const { containerRef: titleRef, textRef: titleTextRef } = useMarquee([
    activePatch?.name,
    activePatch?.id,
  ]);

  const activeUsername = currentUser?.username || "operator";
  const patchAuthor =
    activePatch?.author || (isVault ? "community" : activeUsername);
  const isOwnPatch = patchAuthor.toLowerCase() === activeUsername.toLowerCase();
  const isOwnCreation = !activePatch?.savedFromVault && isOwnPatch;

  const usedHp = (activePatch?.patchRack || []).reduce(
    (sum, mod) => sum + (Number(mod.hp) || 0),
    0
  );

  // Find if this vault patch already exists in the current user's Saved Patches library
  const existingSavedCopy = useMemo(() => {
    if (!isVault || !activePatch || !Array.isArray(savedPatches)) return null;
    return (
      savedPatches.find(
        (p) =>
          p.id === activePatch.id || p.originalPatchId === activePatch.id
      ) || null
    );
  }, [isVault, activePatch, savedPatches]);

  const handleSaveToLibrary = () => {
    if (!activePatch) return;
    if (existingSavedCopy) {
      setSelectedPatchId(existingSavedCopy.id);
      navigate("/saved-patches");
      return;
    }
    savePublicPatchToLibrary(activePatch);
  };

  const handleLoadToStudio = () => {
    if (!activePatch) return;
    if (activePatch.patchRack) {
      setPatchRack(JSON.parse(JSON.stringify(activePatch.patchRack)));
    }
    if (activePatch.connections) {
      setConnections(JSON.parse(JSON.stringify(activePatch.connections)));
    }
    if (activePatch.caseHp) {
      setCaseHp(activePatch.caseHp);
    }

    const targetSavedId = isVault
      ? existingSavedCopy?.id || null
      : activePatch.id;

    setCurrentPatchMeta?.({
      id: targetSavedId,
      name: activePatch.name || "",
      bpm: activePatch.bpm || "",
      notes: activePatch.notes || "",
      isPublic: isVault ? false : Boolean(activePatch.isPublic),
      author: patchAuthor,
    });

    if (!isVault && activePatch.id) {
      try {
        const savedZoom = localStorage.getItem(
          `eurorack_saved_patch_zoom_${activePatch.id}`
        );
        if (savedZoom !== null) {
          localStorage.setItem("eurorack_patch_studio_zoom", savedZoom);
        }
      } catch (e) {
        console.error("Failed to carry saved patch zoom to Patch Studio:", e);
      }
    }

    navigate("/patch-studio");
  };

  return (
    <div className="toolbar">
      {/* LEFT: PATCH TITLE & METADATA */}
      <div className="toolbar-left !flex-none flex items-center gap-2.5 overflow-hidden">
        <div
          ref={titleRef}
          title={activePatch?.name || defaultTitle}
          className="toolbar-patch-title max-w-[210px] overflow-hidden shrink-0"
        >
          <span
            ref={titleTextRef}
            className="toolbar-patch-title-inner inline-block whitespace-nowrap font-mono text-sm font-bold uppercase tracking-wider text-white"
          >
            {activePatch?.name || defaultTitle}
          </span>
        </div>

        {activePatch && (isVault || !isOwnCreation) && (
          <span
            className={`px-2 py-0.5 rounded text-xs font-mono font-semibold shrink-0 border ${
              isVault && isOwnPatch
                ? "bg-[#00ffc4]/15 text-[#00ffc4] border-[#00ffc4]/40"
                : "bg-[#bf55ec]/15 text-[#d98aff] border-[#bf55ec]/40"
            }`}
            title={
              isVault
                ? undefined
                : `Saved from community creator @${patchAuthor}`
            }
          >
            by @{patchAuthor}
          </span>
        )}

        {activePatch?.bpm && (
          <span className="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/30 shrink-0">
            {activePatch.bpm} BPM
          </span>
        )}

        {!isVault && activePatch && (
          <button
            type="button"
            onClick={() =>
              openModal("editPatchMeta", { patch: activePatch })
            }
            title="Edit patch name & BPM"
            className="p-1 text-[#8a94a6] hover:text-[#00ffc4] hover:scale-125 hover:drop-shadow-[0_0_6px_rgba(0,255,196,0.6)] transition-all duration-150 cursor-pointer inline-flex items-center justify-center shrink-0"
          >
            <span className="text-lg leading-none">&#9998;</span>
          </button>
        )}
      </div>

      {/* CENTER: MODULE & CONNECTION STATS */}
      <div className="toolbar-center flex-1 flex items-center justify-center shrink-0">
        {activePatch && (
          <div className="flex items-center gap-2.5 font-mono text-sm text-[#8a99ad]">
            <span>
              {activePatch.modulesCount || activePatch.patchRack?.length || 0}{" "}
              Modules
            </span>
            <span>•</span>
            <span>
              {activePatch.connectionsCount ||
                activePatch.connections?.length ||
                0}{" "}
              Connections
            </span>
            <span>•</span>
            <span>{usedHp} HP</span>
          </div>
        )}
      </div>

      {/* RIGHT: PRIVACY, EDIT & DELETE BUTTONS */}
      <div className="toolbar-right !flex-none flex items-center gap-2">
        {isVault ? (
          activePatch && (
            <>
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className={`btn-tactile flex items-center ${
                  existingSavedCopy ? "text-[#00ffc4]" : "text-white"
                }`}
                title={
                  existingSavedCopy
                    ? "Already in your Saved Patches — click to view in Saved Patches"
                    : `Save "${activePatch.name}" by @${patchAuthor} to your Saved Patches`
                }
              >
                <i
                  className={`bi ${
                    existingSavedCopy
                      ? "bi-bookmark-check-fill"
                      : "bi-bookmark-plus"
                  } text-[#00ffc4] mr-2 text-base`}
                ></i>
                {existingSavedCopy ? "SAVED IN LIBRARY" : "+ SAVE PATCH"}
              </button>

              <button
                type="button"
                onClick={handleLoadToStudio}
                className="btn-tactile text-[#00ffc4] flex items-center"
                title="Load this public patch into Patch Studio to play or remix"
              >
                <i className="bi bi-box-arrow-up-right mr-2 text-base"></i>{" "}
                STUDIO
              </button>
            </>
          )
        ) : (
          <>
            {activePatch && isOwnCreation && (
              <button
                type="button"
                onClick={() => togglePatchVisibility(activePatch.id)}
                title={
                  activePatch.isPublic
                    ? "Public in Patch Vault — click to make Private"
                    : "Private patch — click to share publicly in Patch Vault"
                }
                className={`btn-tactile flex items-center gap-2 ${
                  activePatch.isPublic
                    ? "!text-[#00ffc4] !border !border-[#00ffc4]/40 !bg-[#00ffc4]/10"
                    : "text-[#8a94a6]"
                }`}
              >
                <i
                  className={`bi ${
                    activePatch.isPublic
                      ? "bi-globe2 text-[#00ffc4]"
                      : "bi-lock-fill text-[#8a94a6]"
                  } text-base`}
                ></i>
                <span>{activePatch.isPublic ? "PUBLIC" : "PRIVATE"}</span>
              </button>
            )}

            {activePatch && (
              <button
                type="button"
                onClick={handleLoadToStudio}
                className="btn-tactile text-[#00ffc4] flex items-center"
                title="Load this patch into Patch Studio to edit"
              >
                <i className="bi bi-box-arrow-up-right mr-2 text-base"></i> EDIT
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                openModal("deleteSavedPatch", { patch: activePatch })
              }
              disabled={!activePatch}
              title={activePatch ? "Delete saved patch" : "No patch selected"}
              className="danger-btn flex items-center"
            >
              <i className="bi bi-trash3 text-base"></i> DELETE
            </button>
          </>
        )}
      </div>
    </div>
  );
}
