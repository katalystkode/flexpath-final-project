import { useState, useContext, useRef } from "react";
import { ModalContext } from "../../context/ModalContext";
import { RackContext } from "../../context/RackContext";
import { useModuleEditor } from "../../hooks/useModuleEditor";
import ColorKeywordTip from "../ui/ColorKeywordTip";
import {
  getDefaultSwitchPositions,
  getSwitchPositionFieldLabels,
  resolveRecentControlSize,
  resolveSwitchPositions,
} from "../../utils/moduleCalibrationUtils";

function getInitialPositionSlots(item, defaultStyle = "slider") {
  if (!item) {
    return {
      start: "",
      center: "",
      end: "",
      hasCenter: defaultStyle === "lever",
    };
  }
  const style = item.switchStyle === "slider" ? "slider" : "lever";
  const raw = Array.isArray(item.positions) ? item.positions : [];
  if (style === "slider") {
    return {
      start: raw[0] || "",
      center: "",
      end: raw[1] || "",
      hasCenter: false,
    };
  }
  if (raw.length === 2) {
    return {
      start: raw[0] || "",
      center: "",
      end: raw[1] || "",
      hasCenter: false,
    };
  }
  return {
    start: raw[0] || "",
    center: raw[1] || "",
    end: raw[2] || "",
    hasCenter: true,
  };
}

export default function SwitchWizardModal(props) {
  const { closeModal, modalProps, activeModal } = useContext(ModalContext);
  const { activeModule, setSelectedJackId } = useContext(RackContext);
  const { commitCalibration, addControl } = useModuleEditor();

  const item = props?.item || modalProps?.item || null;
  const isEditMode = activeModal === "editSwitch" || Boolean(item);
  const initialX = props?.coords?.x ?? modalProps?.coords?.x ?? 50;
  const initialY = props?.coords?.y ?? modalProps?.coords?.y ?? 50;

  const defaultStyle = item
    ? item.switchStyle === "slider"
      ? "slider"
      : "lever"
    : "slider";
  const defaultOrientation = item
    ? item.orientation === "horizontal"
      ? "horizontal"
      : "vertical"
    : defaultStyle === "slider"
    ? "horizontal"
    : "vertical";

  const [step, setStep] = useState(isEditMode ? "config" : "choice");
  const [switchStyle, setSwitchStyle] = useState(defaultStyle);
  const [orientation, setOrientation] = useState(defaultOrientation);
  const [slots, setSlots] = useState(() =>
    getInitialPositionSlots(item, defaultStyle)
  );
  const labelInputRef = useRef(null);

  if (isEditMode && (!item || !activeModule)) return null;

  const isLever = switchStyle === "lever";
  const showCenter = isLever && slots.hasCenter;
  const fieldCount = showCenter ? 3 : 2;
  const fieldLabels = getSwitchPositionFieldLabels(orientation, fieldCount);
  const defaultPlaceholders = getDefaultSwitchPositions(
    switchStyle,
    orientation,
    showCenter
  );

  const handleStyleChange = (nextStyle) => {
    setSwitchStyle(nextStyle);
    if (!isEditMode) {
      setOrientation(nextStyle === "slider" ? "horizontal" : "vertical");
    }
    if (nextStyle === "slider") {
      setSlots((prev) => ({ ...prev, hasCenter: false }));
    } else {
      setSlots((prev) => ({ ...prev, hasCenter: true }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const controlLabel = (labelInputRef.current?.value || "").trim();
    if (!controlLabel) return;

    const rawPositions = showCenter
      ? [slots.start, slots.center, slots.end]
      : [slots.start, slots.end];
    const resolvedPositions = resolveSwitchPositions({
      switchStyle,
      orientation,
      positions: rawPositions,
    });

    if (isEditMode) {
      const updatedJacks = (activeModule.calibration?.jacks || []).map((j) =>
        j.id === item.id
          ? {
              ...j,
              name: controlLabel,
              switchStyle,
              orientation,
              positions: resolvedPositions,
            }
          : j
      );
      commitCalibration({
        ...activeModule.calibration,
        jacks: updatedJacks,
      });
      closeModal();
      return;
    }

    const resolvedSize = resolveRecentControlSize(
      "switch",
      activeModule?.calibration?.jacks
    );

    const newSwitch = {
      id: `switch-${Date.now()}`,
      type: "switch",
      name: controlLabel,
      signalType: "param",
      switchStyle,
      orientation,
      positions: resolvedPositions,
      x: initialX,
      y: initialY,
      size: resolvedSize,
    };

    addControl(newSwitch);
    setSelectedJackId(newSwitch.id);
    closeModal();
  };

  if (step === "choice") {
    return (
      <>
        <h3 className="modal-title">Add Switch Control</h3>
        <p className="modal-body modal-helper-text">
          Choose the hardware switch type on your module:
        </p>

        <div className="control-type-choices">
          <label
            onClick={() => handleStyleChange("slider")}
            className={`control-choice-card ${
              switchStyle === "slider" ? "active" : ""
            }`}
          >
            <input
              type="radio"
              name="switch-style-choice"
              value="slider"
              checked={switchStyle === "slider"}
              onChange={() => handleStyleChange("slider")}
              className="control-choice-radio"
            />
            <div className="flex flex-col text-left">
              <span className="control-choice-title">Slide Switch</span>
              <span className="control-choice-desc">
                2-position rectangular slide switch (e.g. XAOC Sofia)
              </span>
            </div>
          </label>

          <label
            onClick={() => handleStyleChange("lever")}
            className={`control-choice-card ${
              switchStyle === "lever" ? "active" : ""
            }`}
          >
            <input
              type="radio"
              name="switch-style-choice"
              value="lever"
              checked={switchStyle === "lever"}
              onChange={() => handleStyleChange("lever")}
              className="control-choice-radio"
            />
            <div className="flex flex-col text-left">
              <span className="control-choice-title">Lever Switch</span>
              <span className="control-choice-desc">
                2 or 3-position metal bat toggle (e.g. Noise Engineering
                Loquelic Iteritas)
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
            onClick={() => setStep("config")}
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
      <h3 className="modal-title">
        {isEditMode
          ? "Edit Switch Control"
          : isLever
          ? "Configure Lever Switch"
          : "Configure Slide Switch"}
      </h3>

      <form id="switch-modal-form" onSubmit={handleSubmit}>
        {isEditMode && (
          <div className="form-group modal-form-group">
            <label className="modal-label-text">Switch Type</label>
            <div className="signal-type-selector">
              <div
                className="segment-glider segment-glider-half"
                style={{
                  transform: `translateX(${isLever ? 100 : 0}%)`,
                }}
              />
              <button
                type="button"
                className={`segment-btn ${!isLever ? "active" : ""}`}
                onClick={() => handleStyleChange("slider")}
              >
                SLIDE
              </button>
              <button
                type="button"
                className={`segment-btn ${isLever ? "active" : ""}`}
                onClick={() => handleStyleChange("lever")}
              >
                LEVER
              </button>
            </div>
          </div>
        )}

        <div className="form-group modal-form-group">
          <label htmlFor="switch-name-input" className="modal-label-text">
            Control Label <span className="modal-required-star">*</span>
          </label>
          <input
            ref={labelInputRef}
            id="switch-name-input"
            type="text"
            placeholder="e.g. On, Off, Mode..."
            defaultValue={isEditMode ? item?.name || "" : ""}
            className="modal-input modal-control-input"
            required
            autoComplete="off"
            autoFocus
          />
        </div>

        <div className="form-group modal-form-group">
          <label className="modal-label-text">Orientation</label>
          <div className="signal-type-selector">
            <div
              className="segment-glider segment-glider-half"
              style={{
                transform: `translateX(${orientation === "vertical" ? 0 : 100}%)`,
              }}
            />
            <button
              type="button"
              className={`segment-btn ${
                orientation === "vertical" ? "active" : ""
              }`}
              onClick={() => setOrientation("vertical")}
            >
              VERTICAL
            </button>
            <button
              type="button"
              className={`segment-btn ${
                orientation === "horizontal" ? "active" : ""
              }`}
              onClick={() => setOrientation("horizontal")}
            >
              HORIZONTAL
            </button>
          </div>
        </div>

        <div className="form-group modal-form-group-spaced">
          <div className="modal-options-header">
            <label className="modal-label-text">Position Labels</label>
            {isLever && !showCenter && (
              <button
                type="button"
                onClick={() => setSlots((prev) => ({ ...prev, hasCenter: true }))}
                className="modal-option-add-btn"
              >
                + Center
              </button>
            )}
          </div>
          {isLever && (
            <p className="switch-modal-hint">
              {showCenter
                ? "Remove center if bi-directional (2 positions). Blank fields use directional defaults."
                : "2-position lever. Blank fields use directional defaults."}
            </p>
          )}
          {!isLever && (
            <p className="switch-modal-hint">
              Optional — blank fields use directional defaults.
            </p>
          )}

          <div className="switch-positions-list">
            <div className="switch-position-field">
              <label htmlFor="switch-pos-start" className="switch-position-label">
                {fieldLabels[0]}:
              </label>
              <input
                id="switch-pos-start"
                type="text"
                value={slots.start}
                onChange={(e) =>
                  setSlots((prev) => ({ ...prev, start: e.target.value }))
                }
                placeholder={`Default: ${defaultPlaceholders[0]}`}
                className="modal-input modal-option-input"
                autoComplete="off"
              />
            </div>

            {showCenter && (
              <div className="switch-position-field">
                <label
                  htmlFor="switch-pos-center"
                  className="switch-position-label"
                >
                  {fieldLabels[1]}:
                </label>
                <div className="modal-option-row">
                  <input
                    id="switch-pos-center"
                    type="text"
                    value={slots.center}
                    onChange={(e) =>
                      setSlots((prev) => ({ ...prev, center: e.target.value }))
                    }
                    placeholder={`Default: ${defaultPlaceholders[1]}`}
                    className="modal-input modal-option-input"
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSlots((prev) => ({
                        ...prev,
                        center: "",
                        hasCenter: false,
                      }))
                    }
                    className="modal-option-delete-btn"
                    title="Remove Center Position"
                    aria-label="Remove Center Position"
                  >
                    &times;
                  </button>
                </div>
              </div>
            )}

            <div className="switch-position-field">
              <label htmlFor="switch-pos-end" className="switch-position-label">
                {fieldLabels[showCenter ? 2 : 1]}:
              </label>
              <input
                id="switch-pos-end"
                type="text"
                value={slots.end}
                onChange={(e) =>
                  setSlots((prev) => ({ ...prev, end: e.target.value }))
                }
                placeholder={`Default: ${defaultPlaceholders[showCenter ? 2 : 1]}`}
                className="modal-input modal-option-input"
                autoComplete="off"
              />
            </div>
          </div>
          <ColorKeywordTip />
        </div>

        <div
          className={`modal-actions ${
            !isEditMode ? "modal-actions-between" : "modal-actions-end"
          } !mt-7`}
        >
          {!isEditMode && (
            <button
              type="button"
              onClick={() => setStep("choice")}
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
