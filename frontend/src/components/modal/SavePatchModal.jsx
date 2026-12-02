import { useState, useContext, useMemo } from "react";
import { ModalContext } from "../../context/ModalContext";
import { PatchContext } from "../../context/PatchContext";
import { DataContext } from "../../context/DataContext";
import { RackContext } from "../../context/RackContext";
import { useAuth } from "../../context/AuthContext";
import { upsertSavedPatchOnServer } from "../../hooks/usePatchLibrary";
import { generateSlugId } from "../../utils/patchLayoutUtils";

function getNextPatchDefaultName(savedPatches = []) {
  const existingNames = new Set(
    (savedPatches || []).map((p) => (p.name || "").trim().toLowerCase())
  );
  let index = 1;
  while (existingNames.has(`patch ${index}`.toLowerCase())) {
    index++;
  }
  return `Patch ${index}`;
}

export default function SavePatchModal({ patch: metaPatch } = {}) {
  const isEditMeta = Boolean(metaPatch);
  const { closeModal } = useContext(ModalContext);
  const {
    patchRack,
    connections,
    caseHp,
    currentPatchMeta,
    setCurrentPatchMeta,
  } = useContext(PatchContext);
  const {
    savedPatches,
    setSavedPatches,
    publicPatches,
    setSelectedPatchId,
    syncPublicPatch,
  } = useContext(DataContext);
  const { activeRack } = useContext(RackContext);
  const { currentUser } = useAuth();

  const activeUsername = currentUser?.username || "operator";

  // Check if the user loaded an existing saved patch into Patch Studio (including an admin editing another user's patch)
  const editingPatch = useMemo(() => {
    if (isEditMeta) return metaPatch;
    if (!currentPatchMeta?.id) return null;
    const ownMatch = Array.isArray(savedPatches)
      ? savedPatches.find((p) => p.id === currentPatchMeta.id)
      : null;
    if (ownMatch) return ownMatch;

    const patchOwner = currentPatchMeta?.author;
    if (patchOwner && patchOwner.toLowerCase() !== activeUsername.toLowerCase()) {
      const publicMatch = Array.isArray(publicPatches)
        ? publicPatches.find((p) => p.id === currentPatchMeta.id)
        : null;
      return (
        publicMatch || {
          ...currentPatchMeta,
          username: patchOwner,
          author: patchOwner,
        }
      );
    }
    return null;
  }, [isEditMeta, metaPatch, currentPatchMeta, savedPatches, publicPatches, activeUsername]);

  const defaultName = useMemo(
    () => getNextPatchDefaultName(savedPatches),
    [savedPatches]
  );

  const [patchName, setPatchName] = useState(() =>
    isEditMeta
      ? metaPatch?.name || ""
      : currentPatchMeta?.name || editingPatch?.name || ""
  );
  const [bpm, setBpm] = useState(() => {
    const initialBpm = isEditMeta
      ? metaPatch?.bpm
      : currentPatchMeta?.bpm ?? editingPatch?.bpm;
    return initialBpm ? String(initialBpm) : "";
  });
  const [isPublic, setIsPublic] = useState(() =>
    Boolean(editingPatch ? editingPatch.isPublic : currentPatchMeta?.isPublic)
  );
  const [saveMode, setSaveMode] = useState(() =>
    editingPatch ? "overwrite" : "new"
  );

  const handleSave = (e) => {
    e.preventDefault();
    const finalName =
      patchName.trim() ||
      (saveMode === "overwrite" && editingPatch
        ? editingPatch.name
        : defaultName);
    const finalBpm = bpm && !isNaN(Number(bpm)) ? Number(bpm) : null;

    if (isEditMeta && metaPatch) {
      const updatedPatch = {
        ...metaPatch,
        name: finalName,
        bpm: finalBpm,
      };

      setSavedPatches((prev) =>
        (prev || []).map((p) => (p.id === metaPatch.id ? updatedPatch : p))
      );
      if (updatedPatch.isPublic) {
        syncPublicPatch?.(updatedPatch);
      }
      upsertSavedPatchOnServer(
        updatedPatch,
        updatedPatch.username || updatedPatch.author || activeUsername
      );
      if (currentPatchMeta?.id === updatedPatch.id) {
        setCurrentPatchMeta?.((prev) => ({
          ...prev,
          name: updatedPatch.name,
          bpm: updatedPatch.bpm || "",
        }));
      }
      closeModal();
      return;
    }

    // Sync each module in patchRack with latest calibration from activeRack so public patches are self-contained
    const enrichedPatchRack = JSON.parse(JSON.stringify(patchRack || [])).map(
      (mod) => {
        const liveMod = (activeRack || []).find(
          (m) =>
            String(m.instanceId) === String(mod.instanceId) ||
            (m.id && mod.id && String(m.id) === String(mod.id)) ||
            (m.name &&
              mod.name &&
              m.name.toLowerCase() === mod.name.toLowerCase())
        );
        if (liveMod?.calibration) {
          return {
            ...mod,
            calibration: JSON.parse(JSON.stringify(liveMod.calibration)),
          };
        }
        return mod;
      }
    );

    const patchNotes = currentPatchMeta?.notes || "";

    if (saveMode === "overwrite" && editingPatch) {
      const targetAuthor =
        editingPatch.author ||
        editingPatch.username ||
        currentPatchMeta?.author ||
        activeUsername;
      const isForeignOwner =
        targetAuthor.toLowerCase() !== activeUsername.toLowerCase();

      const updatedPatch = {
        ...editingPatch,
        name: finalName,
        bpm: finalBpm,
        notes: patchNotes,
        author: targetAuthor,
        savedFromVault: false,
        isPublic,
        createdAt: new Date().toISOString(),
        caseHp: caseHp || 104,
        modulesCount: enrichedPatchRack.length,
        connectionsCount: connections.length,
        patchRack: enrichedPatchRack,
        connections: JSON.parse(JSON.stringify(connections)),
      };

      if (!isForeignOwner) {
        setSavedPatches((prev) =>
          (prev || []).map((p) => (p.id === editingPatch.id ? updatedPatch : p))
        );
        setSelectedPatchId?.(updatedPatch.id);
      }
      syncPublicPatch?.(updatedPatch);
      upsertSavedPatchOnServer(updatedPatch, targetAuthor);
      setCurrentPatchMeta?.({
        id: updatedPatch.id,
        name: updatedPatch.name,
        bpm: updatedPatch.bpm || "",
        notes: updatedPatch.notes || "",
        isPublic: updatedPatch.isPublic,
        author: updatedPatch.author,
      });
    } else {
      const newPatch = {
        id: generateSlugId(finalName, "patch"),
        name: finalName,
        bpm: finalBpm,
        notes: patchNotes,
        author: activeUsername,
        savedFromVault: false,
        isPublic,
        favorite: false,
        createdAt: new Date().toISOString(),
        caseHp: caseHp || 104,
        modulesCount: enrichedPatchRack.length,
        connectionsCount: connections.length,
        patchRack: enrichedPatchRack,
        connections: JSON.parse(JSON.stringify(connections)),
      };

      setSavedPatches((prev) => [newPatch, ...(prev || [])]);
      syncPublicPatch?.(newPatch);
      upsertSavedPatchOnServer(newPatch, activeUsername);
      setSelectedPatchId?.(newPatch.id);
      setCurrentPatchMeta?.({
        id: newPatch.id,
        name: newPatch.name,
        bpm: newPatch.bpm || "",
        notes: newPatch.notes || "",
        isPublic: newPatch.isPublic,
        author: newPatch.author,
      });
    }

    closeModal();
  };

  return (
    <>
      {/* X CLOSE BUTTON */}
      <button
        type="button"
        className="modal-x-close danger-hover"
        title="Close"
        onClick={closeModal}
      >
        &times;
      </button>

      {/* MODAL TITLE */}
      <h3 className="modal-title modal-title-with-icon">
        <i
          className={`bi ${
            isEditMeta ? "bi-pencil-square" : "bi-floppy"
          } text-[#00ffc4]`}
        ></i>{" "}
        {isEditMeta ? "EDIT PATCH DETAILS" : "SAVE PATCH"}
      </h3>

      <p className="modal-body modal-subtitle-text">
        {isEditMeta ? (
          <>
            Update the name and tempo (BPM) for{" "}
            <strong className="text-white">&quot;{metaPatch.name}&quot;</strong>
            .
          </>
        ) : (
          <>
            Save the current rack layout ({patchRack.length}{" "}
            {patchRack.length === 1 ? "module" : "modules"},{" "}
            {connections.length}{" "}
            {connections.length === 1 ? "connection" : "connections"}) to your
            patch library.
          </>
        )}
      </p>

      <form onSubmit={handleSave} className="flex flex-col gap-4">
        {/* SAVE MODE (Shown only in Patch Studio when editing an existing saved patch) */}
        {!isEditMeta && editingPatch && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
              Save Destination
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSaveMode("overwrite")}
                className={`px-3 py-2.5 rounded-lg font-mono text-xs font-semibold border transition-all duration-150 cursor-pointer flex flex-col items-start gap-0.5 text-left ${
                  saveMode === "overwrite"
                    ? "bg-[#00ffc4]/15 border-[#00ffc4] text-[#00ffc4] shadow-[0_0_12px_rgba(0,255,196,0.2)]"
                    : "bg-[#10151f]/80 border-white/10 text-[#8a94a6] hover:text-white hover:border-white/25"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <i className="bi bi-arrow-repeat"></i> OVERWRITE
                </span>
                <span className="text-[10px] font-sans font-normal opacity-80 truncate w-full">
                  Replace &quot;{editingPatch.name}&quot; (creator: @
                  {editingPatch.author || activeUsername})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSaveMode("new")}
                className={`px-3 py-2.5 rounded-lg font-mono text-xs font-semibold border transition-all duration-150 cursor-pointer flex flex-col items-start gap-0.5 text-left ${
                  saveMode === "new"
                    ? "bg-[#00ffc4]/15 border-[#00ffc4] text-[#00ffc4] shadow-[0_0_12px_rgba(0,255,196,0.2)]"
                    : "bg-[#10151f]/80 border-white/10 text-[#8a94a6] hover:text-white hover:border-white/25"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <i className="bi bi-plus-circle"></i> SAVE AS NEW
                </span>
                <span className="text-[10px] font-sans font-normal opacity-80 truncate w-full">
                  Keep original (@{editingPatch.author || activeUsername})
                  intact
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[1fr_140px] gap-3 items-start">
          {/* PATCH NAME */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
              Patch Name
            </label>
            <input
              type="text"
              value={patchName}
              onChange={(e) => setPatchName(e.target.value)}
              placeholder={`e.g. ${defaultName}`}
              className="modal-input px-3.5 py-2.5 text-sm"
              autoComplete="off"
              autoFocus
            />
            <span className="text-[0.72rem] text-[#586275] font-mono">
              Leave blank to keep &quot;
              {saveMode === "overwrite" && editingPatch
                ? editingPatch.name
                : defaultName}
              &quot;
            </span>
          </div>

          {/* BPM (OPTIONAL) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
              BPM <span className="text-[#586275] normal-case">(optional)</span>
            </label>
            <input
              type="number"
              min="20"
              max="300"
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              placeholder="e.g. 120"
              className="modal-input px-3.5 py-2.5 text-sm"
              autoComplete="off"
            />
          </div>
        </div>

        {/* VISIBILITY: PRIVATE VS PUBLIC (Only when saving from Patch Studio) */}
        {!isEditMeta && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
              Patch Visibility
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`px-3 py-2.5 rounded-lg font-mono text-xs font-semibold border transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 ${
                  !isPublic
                    ? "bg-[#00ffc4]/15 border-[#00ffc4] text-[#00ffc4] shadow-[0_0_12px_rgba(0,255,196,0.2)]"
                    : "bg-[#10151f]/80 border-white/10 text-[#8a94a6] hover:text-white hover:border-white/25"
                }`}
              >
                <i className="bi bi-lock-fill text-sm"></i>
                <span>PRIVATE</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`px-3 py-2.5 rounded-lg font-mono text-xs font-semibold border transition-all duration-150 cursor-pointer flex items-center justify-center gap-2 ${
                  isPublic
                    ? "bg-[#00ffc4]/15 border-[#00ffc4] text-[#00ffc4] shadow-[0_0_12px_rgba(0,255,196,0.2)]"
                    : "bg-[#10151f]/80 border-white/10 text-[#8a94a6] hover:text-white hover:border-white/25"
                }`}
              >
                <i className="bi bi-globe2 text-sm"></i>
                <span>PUBLIC (PATCH VAULT)</span>
              </button>
            </div>
            <span className="text-[0.72rem] text-[#586275] font-mono">
              {isPublic
                ? `Shared publicly in Patch Vault under @${activeUsername}`
                : "Only visible in your personal Saved Patches"}
            </span>
          </div>
        )}

        {/* ACTIONS */}
        <div className="modal-actions modal-actions-end mt-2.5">
          <button
            type="button"
            onClick={closeModal}
            className="modal-btn secondary-btn"
          >
            Cancel
          </button>

          <button type="submit" className="modal-btn add-to-rack-btn">
            {isEditMeta
              ? "SAVE CHANGES"
              : saveMode === "overwrite" && editingPatch
              ? "OVERWRITE"
              : "SAVE"}
          </button>
        </div>
      </form>
    </>
  );
}
