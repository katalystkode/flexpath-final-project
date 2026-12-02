import { useState, useContext, useRef } from "react";
import { ModalContext } from "../../context/ModalContext";
import { RackContext } from "../../context/RackContext";
import { useModuleEditor } from "../../hooks/useModuleEditor";

export default function AddControlModal(props) {
  const { closeModal, modalProps, activeModal } = useContext(ModalContext);
  const { activeModule, setSelectedJackId } = useContext(RackContext);
  const { commitCalibration, addControl, addCustomControl } = useModuleEditor();

  const item = props?.item || modalProps?.item || null;
  const isCustomWizard = activeModal === "customWizard";
  const isEditMode =
    !isCustomWizard && (activeModal === "editControl" || Boolean(item));

  const type = isCustomWizard
    ? "custom"
    : isEditMode
    ? item?.type || "input"
    : props?.type || modalProps?.type || "input";
  const initialX = props?.coords?.x ?? modalProps?.coords?.x ?? 50;
  const initialY = props?.coords?.y ?? modalProps?.coords?.y ?? 50;

  const [wizardStep, setWizardStep] = useState("choice");
  const [customSubtype, setCustomSubtype] = useState("dropdown");

  const isRotary = type === "knob" || type === "attenuator";
  const isCustom = isCustomWizard || type === "custom";
  const isDropdown =
    isCustom &&
    (isCustomWizard
      ? customSubtype === "dropdown"
      : item?.controlSubtype === "dropdown");

  const getInitialSignalIndex = () => {
    if (!isEditMode) return 1;
    if (item?.signalType === "cv") return 1;
    if (item?.signalType === "both") return 2;
    return 0;
  };

  const labelInputRef = useRef(null);
  const initialControlLabel = isEditMode ? item?.name || "" : "";
  const [activeRotaryIndex, setActiveRotaryIndex] = useState(() =>
    type === "attenuator" ? 1 : 0
  );
  const [activeSignalIndex, setActiveSignalIndex] = useState(
    getInitialSignalIndex
  );
  const [options, setOptions] = useState(() =>
    item?.options && item.options.length > 0 ? item.options : ["", ""]
  );

  if (isEditMode && (!item || !activeModule)) return null;

  const handleAddOption = () => setOptions((prev) => [...prev, ""]);
  const handleRemoveOption = (index) =>
    setOptions((prev) => prev.filter((_, i) => i !== index));
  const handleOptionChange = (index, val) => {
    setOptions((prev) => {
      const updated = [...prev];
      updated[index] = val;
      return updated;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const controlLabel = labelInputRef.current?.value || "";
    if (!controlLabel.trim()) return;

    const resolvedType = isRotary
      ? activeRotaryIndex === 0
        ? "knob"
        : "attenuator"
      : type;
    const signalType = isRotary
      ? "param"
      : ["audio", "cv", "both"][activeSignalIndex];

    if (isCustomWizard) {
      const filteredOptions = options.map((opt) => opt.trim()).filter(Boolean);
      if (customSubtype === "dropdown" && filteredOptions.length === 0) return;

      const newCustom = {
        id: `custom-${Date.now()}`,
        type: "custom",
        controlSubtype: customSubtype,
        name: controlLabel.trim(),
        options: customSubtype === "dropdown" ? filteredOptions : [],
        x: initialX,
        y: initialY,
      };

      addCustomControl(newCustom);
      closeModal();
      return;
    }

    if (isEditMode) {
      const filteredOptions = options.map((opt) => opt.trim()).filter(Boolean);

      const updatedJacks = (activeModule.calibration?.jacks || []).map((j) => {
        if (j.id !== item.id) return j;
        return {
          ...j,
          type: resolvedType,
          name: controlLabel.trim(),
          signalType: !isRotary && !isCustom ? signalType : j.signalType,
          options: isDropdown ? filteredOptions : j.options,
          size: isRotary
            ? activeRotaryIndex === 0
              ? j.size && j.type === "knob"
                ? j.size
                : 96
              : j.size && j.type === "attenuator"
              ? j.size
              : 32
            : j.size,
        };
      });

      const updatedCustom = (
        activeModule.calibration?.customControls || []
      ).map((c) => {
        if (c.id !== item.id) return c;
        return {
          ...c,
          name: controlLabel.trim(),
          options: isDropdown ? filteredOptions : c.options,
        };
      });

      commitCalibration({
        ...activeModule.calibration,
        jacks: updatedJacks,
        customControls: updatedCustom,
      });
      closeModal();
      return;
    }

    // Add mode: resolve initial size for rotary or jack
    const getRecentSize = () => {
      const isAtten = activeRotaryIndex === 1;
      const targetType = isAtten ? "attenuator" : "knob";
      const typeKey = isAtten ? "last_attenuator_size" : "last_knob_size";
      const fallback = isAtten ? 32 : 96;

      const moduleJacks = activeModule?.calibration?.jacks || [];
      for (let i = moduleJacks.length - 1; i >= 0; i--) {
        if (
          moduleJacks[i].type === targetType &&
          typeof moduleJacks[i].size === "number"
        ) {
          return moduleJacks[i].size;
        }
      }

      try {
        const stored = localStorage.getItem(typeKey);
        if (stored && !isNaN(Number(stored))) {
          const num = Number(stored);
          if (!isAtten && num < 64) return 96;
          return num;
        }
      } catch (e) {
        console.error("Failed to read recent control size:", e);
      }

      return fallback;
    };

    const resolvedSize = isRotary ? getRecentSize() : "2.625rem";

    if (isRotary && typeof resolvedSize === "number") {
      try {
        localStorage.setItem(
          resolvedType === "attenuator"
            ? "last_attenuator_size"
            : "last_knob_size",
          String(resolvedSize)
        );
      } catch (e) {
        console.error("Failed to save recent control size:", e);
      }
    }

    const newControl = {
      id: `${resolvedType}-${Date.now()}`,
      type: resolvedType,
      name: controlLabel.trim(),
      signalType,
      x: initialX,
      y: initialY,
      size: resolvedSize,
    };

    addControl(newControl);
    setSelectedJackId(newControl.id);
    closeModal();
  };

  const modalTitle = isRotary
    ? "Configure Rotary Control"
    : isCustom
    ? isDropdown
      ? "Configure Fixed Options"
      : "Configure Custom Text Input"
    : `Configure ${type.toUpperCase()} Jack`;

  if (isCustomWizard && wizardStep === "choice") {
    return (
      <>
        <h3 className="modal-title">Add Custom Parameter</h3>
        <p className="modal-body modal-helper-text">
          Choose how this parameter should behave:
        </p>

        <div className="control-type-choices">
          <label
            onClick={() => setCustomSubtype("dropdown")}
            className={`control-choice-card ${
              customSubtype === "dropdown" ? "active" : ""
            }`}
          >
            <input
              type="radio"
              name="control-mode-choice"
              value="dropdown"
              checked={customSubtype === "dropdown"}
              onChange={() => setCustomSubtype("dropdown")}
              className="control-choice-radio"
            />
            <div>
              <span className="control-choice-title">
                Fixed Options (Dropdown)
              </span>
            </div>
          </label>

          <label
            onClick={() => setCustomSubtype("text")}
            className={`control-choice-card ${
              customSubtype === "text" ? "active" : ""
            }`}
          >
            <input
              type="radio"
              name="control-mode-choice"
              value="text"
              checked={customSubtype === "text"}
              onChange={() => setCustomSubtype("text")}
              className="control-choice-radio"
            />
            <div>
              <span className="control-choice-title">
                Custom Text (Free-form Input)
              </span>
            </div>
          </label>
        </div>

        <div className="modal-actions mt-5">
          <button
            type="button"
            onClick={closeModal}
            className="modal-btn secondary-btn"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setWizardStep("config")}
            className="modal-btn add-to-rack-btn"
          >
            Continue
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <h3 className="modal-title">{modalTitle}</h3>

      <form id="jack-modal-form" onSubmit={handleSubmit}>
        {/* ROTARY SELECTOR */}
        {isRotary && (
          <div className="form-group modal-form-group-compact">
            <label className="modal-label-upper">Control Role</label>
            <div className="signal-type-selector">
              <div
                className="segment-glider segment-glider-half"
                style={{
                  transform: `translateX(${activeRotaryIndex * 100}%)`,
                }}
              />
              <button
                type="button"
                className={`segment-btn ${
                  activeRotaryIndex === 0 ? "active" : ""
                }`}
                onClick={() => setActiveRotaryIndex(0)}
              >
                MAIN KNOB
              </button>
              <button
                type="button"
                className={`segment-btn ${
                  activeRotaryIndex === 1 ? "active" : ""
                }`}
                onClick={() => setActiveRotaryIndex(1)}
              >
                ATTENUATOR
              </button>
            </div>
          </div>
        )}

        {/* HELPER TEXT FOR CUSTOM TEXT INPUT */}
        {isCustom && !isDropdown && (
          <div className="modal-helper-text">
            This creates an open text field on the module faceplate where you
            can type custom values during patch creation. Ideal for multi-FX
            modules.
          </div>
        )}

        {/* UNIVERSAL NAME INPUT */}
        <div className="form-group modal-form-group">
          <label htmlFor="control-name" className="modal-label-text">
            Control Label <span className="modal-required-star">*</span>
          </label>
          <input
            ref={labelInputRef}
            type="text"
            id="control-name"
            placeholder={
              isRotary
                ? "e.g. Fold, Resonance..."
                : isCustom
                ? "e.g. FX Type, Wavetable, Algorithm..."
                : "e.g. V/OCT, Audio In..."
            }
            defaultValue={initialControlLabel}
            className="modal-input modal-control-input"
            required
            autoComplete="off"
            autoFocus
          />
        </div>

        {/* SIGNAL SELECTOR FOR JACKS */}
        {!isRotary && !isCustom && (
          <div className="form-group modal-form-group">
            <label className="modal-label-text">Signal Type</label>
            <div className="signal-type-selector">
              <div
                className="segment-glider segment-glider-third"
                style={{
                  transform: `translateX(${activeSignalIndex * 100}%)`,
                }}
              />
              <button
                type="button"
                className={`segment-btn ${
                  activeSignalIndex === 0 ? "active" : ""
                }`}
                onClick={() => setActiveSignalIndex(0)}
              >
                AUDIO
              </button>
              <button
                type="button"
                className={`segment-btn ${
                  activeSignalIndex === 1 ? "active" : ""
                }`}
                onClick={() => setActiveSignalIndex(1)}
              >
                CV
              </button>
              <button
                type="button"
                className={`segment-btn ${
                  activeSignalIndex === 2 ? "active" : ""
                }`}
                onClick={() => setActiveSignalIndex(2)}
              >
                BOTH
              </button>
            </div>
          </div>
        )}

        {/* OPTIONS EDITOR FOR CUSTOM DROPDOWNS */}
        {isDropdown && (
          <div className="form-group modal-form-group-spaced">
            <div className="modal-options-header">
              <label className="modal-label-text">
                Options <span className="modal-required-star">*</span>
              </label>
              <button
                type="button"
                onClick={handleAddOption}
                className="modal-option-add-btn"
              >
                + Add
              </button>
            </div>
            <div className="modal-options-list">
              {options.map((opt, index) => (
                <div key={index} className="modal-option-row">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    placeholder="Option..."
                    className="modal-input modal-option-input"
                    required
                  />
                  {options.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      className="modal-option-delete-btn"
                      title="Delete Option"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODAL ACTIONS */}
        <div
          className={`modal-actions ${
            isCustomWizard ? "modal-actions-between" : "modal-actions-end"
          } !mt-7`}
        >
          {isCustomWizard && (
            <button
              type="button"
              onClick={() => setWizardStep("choice")}
              className="modal-btn secondary-btn"
            >
              &larr; Back
            </button>
          )}
          <div className="modal-actions-end">
            <button
              type="button"
              onClick={closeModal}
              className="modal-btn secondary-btn"
            >
              Cancel
            </button>
            <button type="submit" className="modal-btn add-to-rack-btn">
              {isEditMode ? "Save" : "Place"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
