import { useState, useContext, useRef } from "react";
import { ModalContext } from "../../context/ModalContext";
import { RackContext } from "../../context/RackContext";
import { useModuleEditor } from "../../hooks/useModuleEditor";
import ColorKeywordTip from "../ui/ColorKeywordTip";
import {
  DEFAULT_OLED_HEIGHT,
  DEFAULT_OLED_WIDTH,
  resolveRecentControlSize,
  saveRecentControlSize,
} from "../../utils/moduleCalibrationUtils";

export default function AddControlModal(props) {
  const { closeModal, modalProps, activeModal } = useContext(ModalContext);
  const { activeModule, setSelectedJackId } = useContext(RackContext);
  const { commitCalibration, addControl, addCustomControl } = useModuleEditor();

  const item = props?.item || modalProps?.item || null;
  const isEditMode = activeModal === "editControl" || Boolean(item);

  const type = isEditMode
    ? item?.type || "input"
    : props?.type || modalProps?.type || "input";
  const initialX = props?.coords?.x ?? modalProps?.coords?.x ?? 50;
  const initialY = props?.coords?.y ?? modalProps?.coords?.y ?? 50;

  const customSubtype = isEditMode
    ? item?.controlSubtype || "dropdown"
    : props?.controlSubtype || modalProps?.controlSubtype || "dropdown";

  const isRotary = type === "knob" || type === "attenuator";
  const isFader = type === "fader";
  const isCustom = type === "custom";
  const isDropdown = isCustom && customSubtype === "dropdown";

  const labelInputRef = useRef(null);
  const initialControlLabel = isEditMode ? item?.name || "" : "";
  const [activeRotaryIndex, setActiveRotaryIndex] = useState(0);
  const [activeFaderOrientationIndex, setActiveFaderOrientationIndex] =
    useState(0);
  const [activeSignalIndex, setActiveSignalIndex] = useState(1);
  const [options, setOptions] = useState(() =>
    item?.options && item.options.length > 0 ? item.options : ["", ""]
  );
  const [showOnFaceplate, setShowOnFaceplate] = useState(
    () => !item?.hideOnFaceplate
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
    const signalType =
      isRotary || isFader
        ? "param"
        : ["audio", "cv", "both"][activeSignalIndex];
    const resolvedFaderRotation = [0, 90, 45][activeFaderOrientationIndex] ?? 0;

    if (isCustom && !isEditMode) {
      const filteredOptions = options.map((opt) => opt.trim()).filter(Boolean);
      if (isDropdown && filteredOptions.length === 0) return;

      const resolvedButtonSize = isDropdown
        ? resolveRecentControlSize(
            "button",
            activeModule?.calibration?.customControls
          )
        : null;

      const newCustom = {
        id: `custom-${Date.now()}`,
        type: "custom",
        controlSubtype: customSubtype,
        name: controlLabel.trim(),
        options: isDropdown ? filteredOptions : [],
        x: initialX,
        y: initialY,
        hideOnFaceplate: !showOnFaceplate,
        ...(isDropdown
          ? { size: resolvedButtonSize }
          : { width: DEFAULT_OLED_WIDTH, height: DEFAULT_OLED_HEIGHT }),
      };

      addCustomControl(newCustom);
      setSelectedJackId(newCustom.id);
      closeModal();
      return;
    }

    if (isEditMode) {
      const filteredOptions = options.map((opt) => opt.trim()).filter(Boolean);
      if (isDropdown && filteredOptions.length === 0) return;

      const updatedCustom = (
        activeModule.calibration?.customControls || []
      ).map((c) => {
        if (c.id !== item.id) return c;
        return {
          ...c,
          name: controlLabel.trim(),
          options: isDropdown ? filteredOptions : c.options,
          hideOnFaceplate: !showOnFaceplate,
        };
      });

      commitCalibration({
        ...activeModule.calibration,
        customControls: updatedCustom,
      });
      closeModal();
      return;
    }

    const resolvedSize =
      isRotary || isFader
        ? resolveRecentControlSize(
            resolvedType,
            activeModule?.calibration?.jacks,
            null,
            isFader
              ? {
                  module: activeModule,
                  rotation: resolvedFaderRotation,
                  x: initialX,
                  y: initialY,
                }
              : null
          )
        : "2.625rem";

    if (isRotary) {
      saveRecentControlSize(resolvedType, resolvedSize);
    }

    const newControl = {
      id: `${resolvedType}-${Date.now()}`,
      type: resolvedType,
      name: controlLabel.trim(),
      signalType,
      x: initialX,
      y: initialY,
      size: resolvedSize,
      ...(isFader ? { rotation: resolvedFaderRotation } : {}),
    };

    addControl(newControl);
    setSelectedJackId(newControl.id);
    closeModal();
  };

  const modalTitle = isRotary
    ? "Configure Rotary Control"
    : isFader
    ? "Configure Fader Control"
    : isCustom
    ? isDropdown
      ? "Configure Button"
      : "Configure OLED Display"
    : `Configure ${type.toUpperCase()} Jack`;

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

        {/* HELPER TEXT FOR OLED DISPLAY */}
        {isCustom && !isDropdown && (
          <div className="modal-helper-text">
            Places a resizable OLED screen box on the faceplate where you can
            type settings during patch creation. Ideal for multi-FX or
            menu-driven modules.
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
                : isFader
                ? "e.g. Crossfader, Decay, Ch 1..."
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

        {/* Fader orientation */}
        {isFader && (
          <div className="form-group modal-form-group">
            <label className="modal-label-text">Orientation</label>
            <div className="signal-type-selector">
              <div
                className="segment-glider segment-glider-third"
                style={{
                  transform: `translateX(${activeFaderOrientationIndex * 100}%)`,
                }}
              />
              <button
                type="button"
                className={`segment-btn ${
                  activeFaderOrientationIndex === 0 ? "active" : ""
                }`}
                onClick={() => setActiveFaderOrientationIndex(0)}
              >
                VERTICAL
              </button>
              <button
                type="button"
                className={`segment-btn ${
                  activeFaderOrientationIndex === 1 ? "active" : ""
                }`}
                onClick={() => setActiveFaderOrientationIndex(1)}
              >
                HORIZONTAL
              </button>
              <button
                type="button"
                className={`segment-btn ${
                  activeFaderOrientationIndex === 2 ? "active" : ""
                }`}
                onClick={() => setActiveFaderOrientationIndex(2)}
              >
                DIAGONAL
              </button>
            </div>
          </div>
        )}

        {/* SIGNAL SELECTOR FOR JACKS */}
        {!isRotary && !isFader && !isCustom && (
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

        {isCustom && (
          <div className="form-group modal-form-group-spaced">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showOnFaceplate}
                onChange={(e) => setShowOnFaceplate(e.target.checked)}
                className="mt-0.5 accent-[#00ffc4] cursor-pointer"
              />
              <span className="flex flex-col">
                <span className="text-sm font-medium text-[#e1e6ed]">
                  Show on module faceplate
                </span>
                <span className="text-xs text-[#94a3b8] leading-snug mt-0.5">
                  {isDropdown
                    ? "Uncheck for hidden or shift-combo settings (e.g., Shift + knob) to keep it as a sidebar-only dropdown."
                    : "Uncheck if the module has no physical screen to keep it as a sidebar-only text field (e.g., Preset #)."}
                </span>
              </span>
            </label>
          </div>
        )}

        {isDropdown && <ColorKeywordTip />}

        {/* MODAL ACTIONS */}
        <div className="modal-actions modal-actions-end !mt-7">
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
