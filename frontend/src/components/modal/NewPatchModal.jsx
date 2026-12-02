import { useState, useContext } from "react";
import { ModalContext } from "../../context/ModalContext";
import { PatchContext } from "../../context/PatchContext";

export default function NewPatchModal() {
  const { closeModal } = useContext(ModalContext);
  const { startNewPatch, patchRack, connections } = useContext(PatchContext);

  const [name, setName] = useState("");
  const [bpm, setBpm] = useState("");

  const handleConfirm = (e) => {
    e.preventDefault();
    if (typeof startNewPatch === "function") {
      startNewPatch({
        name: name.trim(),
        bpm: bpm && !isNaN(Number(bpm)) ? Number(bpm) : "",
      });
    }
    closeModal();
  };

  const hasContent = (patchRack?.length || 0) > 0 || (connections?.length || 0) > 0;

  return (
    <>
      {/* CLOSE "X" BUTTON */}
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
        <i className="bi bi-file-earmark-plus text-[#00ffc4]"></i> START NEW PATCH
      </h3>

      <p className="modal-body modal-subtitle-text">
        {hasContent
          ? "Starting a new patch will clear the current rack modules and patch connections to open a fresh, blank workspace."
          : "Start a fresh patch project with an empty virtual rack and workspace."}
      </p>

      <form onSubmit={handleConfirm} className="flex flex-col gap-4">
        {/* PATCH NAME */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
            Patch Name <span className="text-[#586275] normal-case">(optional)</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ambient Texture, Acid Bassline..."
            className="modal-input px-3.5 py-2.5 text-sm"
            autoComplete="off"
            autoFocus
          />
          <span className="text-[0.72rem] text-[#586275] font-mono">
            You can enter a name now or add it later when saving.
          </span>
        </div>

        {/* BPM (OPTIONAL) */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
            Tempo / BPM <span className="text-[#586275] normal-case">(optional)</span>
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
          <span className="text-[0.72rem] text-[#586275] font-mono">
            Optional tempo for your patch project.
          </span>
        </div>

        {/* ACTIONS */}
        <div className="modal-actions modal-actions-end mt-2.5">
          <button
            type="button"
            onClick={closeModal}
            className="modal-btn secondary-btn"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="modal-btn add-to-rack-btn"
          >
            START NEW PATCH
          </button>
        </div>
      </form>
    </>
  );
}
