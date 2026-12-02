import { useState, useContext } from "react";
import { ModalContext } from "../../context/ModalContext";
import { PatchContext } from "../../context/PatchContext";

export default function PatchNoteModal({
  readOnly = false,
  notes: passedNotes,
  patchName,
}) {
  const { closeModal } = useContext(ModalContext);
  const {
    currentPatchMeta,
    setCurrentPatchMeta,
    isConnectionsLocked,
  } = useContext(PatchContext);

  const isLockedReadOnly = readOnly || isConnectionsLocked;
  const initialText =
    passedNotes !== undefined
      ? passedNotes || ""
      : currentPatchMeta?.notes || "";
  const hasExistingNote = Boolean(initialText.trim());

  const [noteText, setNoteText] = useState(initialText);

  const handleSave = (e) => {
    e.preventDefault();
    setCurrentPatchMeta?.((prev) => ({
      ...(prev || {}),
      notes: noteText.trim(),
    }));
    closeModal();
  };

  const handleDeleteNote = () => {
    if (isLockedReadOnly) return;
    setCurrentPatchMeta?.((prev) => ({
      ...(prev || {}),
      notes: "",
    }));
    closeModal();
  };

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
        <i className="bi bi-journal-text text-[#00ffc4]"></i>{" "}
        {isLockedReadOnly
          ? "PATCH NOTE"
          : hasExistingNote
          ? "EDIT PATCH NOTE"
          : "ADD PATCH NOTE"}
      </h3>

      <p className="modal-body modal-subtitle-text">
        {isLockedReadOnly
          ? patchName
            ? `Performance notes & signal flow details for "${patchName}".`
            : "Performance notes & signal flow details for this patch."
          : hasExistingNote
          ? "Add more details or edit your patch performance notes below."
          : "Document performance tips, modulation notes, or uncalibrated hardware settings for this patch."}
      </p>

      {isLockedReadOnly ? (
        <div className="flex flex-col gap-4">
          <div className="p-4 rounded-xl bg-[#090d14]/90 border border-white/10 text-[#e1e6ed] text-sm font-sans leading-relaxed whitespace-pre-wrap max-h-[320px] overflow-y-auto custom-scrollbar">
            {initialText.trim() || "No patch notes recorded."}
          </div>

          <div className="modal-actions modal-actions-end mt-1.5">
            <button
              type="button"
              onClick={closeModal}
              className="modal-btn add-to-rack-btn"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
              Patch Notes
            </label>
            <textarea
              rows={7}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="e.g. Slowly sweep the cutoff knob on Filter while Plaits is in Chord mode..."
              className="modal-input px-3.5 py-2.5 text-sm leading-relaxed resize-y min-h-[140px] max-h-[320px] custom-scrollbar"
              autoFocus
            />
          </div>

          <div className="modal-actions modal-actions-between mt-2">
            <div>
              {hasExistingNote && (
                <button
                  type="button"
                  onClick={handleDeleteNote}
                  className="modal-btn danger-btn !py-2 !px-3.5 !text-xs"
                  title="Delete Patch Note"
                >
                  <i className="bi bi-trash3"></i> DELETE NOTE
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                className="modal-btn secondary-btn"
              >
                Cancel
              </button>

              <button type="submit" className="modal-btn add-to-rack-btn">
                SAVE NOTE
              </button>
            </div>
          </div>
        </form>
      )}
    </>
  );
}
