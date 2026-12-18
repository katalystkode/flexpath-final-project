import { useEffect, useRef } from "react";

const TYPE_OPTIONS = [
  { value: "input", label: "INPUT", activeClass: "inline-edit-pill--input" },
  { value: "output", label: "OUTPUT", activeClass: "inline-edit-pill--output" },
  { value: "knob", label: "KNOB", activeClass: "inline-edit-pill--knob" },
  { value: "attenuator", label: "ATTEN", activeClass: "inline-edit-pill--attenuator" },
  { value: "fader", label: "FADER", activeClass: "inline-edit-pill--fader" },
];

const SIGNAL_OPTIONS = [
  { value: "audio", label: "AUDIO" },
  { value: "cv", label: "CV" },
  { value: "both", label: "AUDIO/CV" },
];

export default function InlineControlEditor({
  itemId,
  draftName,
  setDraftName,
  draftType,
  setDraftType,
  draftSignal,
  setDraftSignal,
  draftRotation = 0,
  setDraftRotation,
  onSave,
  onCancel,
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const isJack = draftType === "input" || draftType === "output";
  const isFader = draftType === "fader";
  const isHorizontalFader = Math.abs(draftRotation) === 90;
  const isDiagonalFader = draftRotation !== 0 && !isHorizontalFader;

  // Auto-focus with the blinking caret placed at the end of the existing label
  useEffect(() => {
    const el = inputRef.current;
    if (el) {
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
    }
  }, [itemId]);

  // Save (if modified) and exit inline editing when clicking anywhere outside this card
  useEffect(() => {
    const handleOutsideMouseDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onSaveRef.current(0);
      }
    };
    document.addEventListener("mousedown", handleOutsideMouseDown, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown, true);
    };
  }, []);

  const keepInputFocus = (fn) => {
    fn();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      onSave(0);
    } else if (e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      onSave(e.shiftKey ? -1 : 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-2 w-full"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1.5 w-full">
        <input
          ref={inputRef}
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Control name..."
          className="inline-edit-input"
        />
        <button
          type="button"
          onClick={() => onSave(0)}
          title="Save (Enter)"
          className="inline-edit-action-btn inline-edit-action-btn--save"
        >
          &#10003;
        </button>
        <button
          type="button"
          onClick={onCancel}
          title="Cancel (Esc)"
          className="inline-edit-action-btn inline-edit-action-btn--cancel"
        >
          &times;
        </button>
      </div>

      <div className="grid grid-cols-5 gap-1.5 w-full">
        {TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => keepInputFocus(() => setDraftType(opt.value))}
            className={`inline-edit-pill ${draftType === opt.value ? opt.activeClass : ""}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {isJack && (
        <div className="grid grid-cols-3 gap-1.5 w-full">
          {SIGNAL_OPTIONS.map((sig) => (
            <button
              key={sig.value}
              type="button"
              onClick={() => keepInputFocus(() => setDraftSignal(sig.value))}
              className={`inline-edit-pill inline-edit-pill--signal ${
                draftSignal === sig.value ? "inline-edit-pill--signal-active" : ""
              }`}
            >
              {sig.label}
            </button>
          ))}
        </div>
      )}

      {isFader && (
        <div className="grid grid-cols-3 gap-1.5 w-full">
          <button
            type="button"
            onClick={() => keepInputFocus(() => setDraftRotation?.(0))}
            className={`inline-edit-pill inline-edit-pill--signal ${
              draftRotation === 0 ? "inline-edit-pill--fader" : ""
            }`}
          >
            VERTICAL
          </button>
          <button
            type="button"
            onClick={() => keepInputFocus(() => setDraftRotation?.(90))}
            className={`inline-edit-pill inline-edit-pill--signal ${
              isHorizontalFader ? "inline-edit-pill--fader" : ""
            }`}
          >
            HORIZONTAL
          </button>
          <button
            type="button"
            onClick={() =>
              keepInputFocus(() =>
                setDraftRotation?.(draftRotation === 45 ? -45 : 45)
              )
            }
            className={`inline-edit-pill inline-edit-pill--signal ${
              isDiagonalFader ? "inline-edit-pill--fader" : ""
            }`}
          >
            DIAGONAL
          </button>
        </div>
      )}

      <div className="inline-edit-hints">
        <span className="flex items-center gap-1">
          <kbd className="inline-edit-kbd">ENTER</kbd>
          <span>Save</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="inline-edit-kbd inline-edit-kbd--accent">TAB</kbd>
          <span className="text-[#94a3b8]">Save &amp; Next</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="inline-edit-kbd">ESC</kbd>
          <span>Cancel</span>
        </span>
      </div>
    </div>
  );
}
