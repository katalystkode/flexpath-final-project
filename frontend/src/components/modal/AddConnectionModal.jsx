import { useContext } from "react";
import { ModalContext } from "../../context/ModalContext";
import { PatchContext } from "../../context/PatchContext";
import { RackContext } from "../../context/RackContext";
import useConnectionForm, { CABLE_COLORS } from "../../hooks/useConnectionForm";
import { generateSlugId } from "../../utils/patchLayoutUtils";
import ModalDropdown from "./ModalDropdown";

export default function AddConnectionModal(props) {
  const { closeModal, modalProps, activeModal } = useContext(ModalContext);
  const { patchRack, addConnection, updateConnection } =
    useContext(PatchContext);
  const { activeRack } = useContext(RackContext);

  const connection = props?.connection || modalProps?.connection || null;
  const isEditMode = activeModal === "editConnection" || Boolean(connection);

  const {
    fromModuleId,
    setFromModuleId,
    fromJackId,
    setFromJackId,
    toModuleId,
    setToModuleId,
    toJackId,
    setToJackId,
    selectedColor,
    setSelectedColor,
    fromModule,
    toModule,
    availableOutputs,
    availableInputs,
    fromModuleOptions,
    toModuleOptions,
    outputJackOptions,
    inputJackOptions,
  } = useConnectionForm({
    patchRack,
    activeRack,
    initialConnection: isEditMode ? connection : null,
  });

  if (isEditMode && !connection) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!fromModule || !toModule || !fromJackId || !toJackId) return;

    const fromJack = fromModule.calibration?.jacks?.find(
      (j) => j.id === fromJackId
    );
    const toJack = toModule.calibration?.jacks?.find((j) => j.id === toJackId);

    if (!fromJack || !toJack) return;

    const payload = {
      id: isEditMode ? connection.id : generateSlugId("cable", "conn"),
      fromModuleInstanceId: fromModule.instanceId,
      fromModuleId: fromModule.id,
      fromModuleName: fromModule.name,
      fromModuleImage: fromModule.image,
      fromJackId: fromJack.id,
      fromJackName: fromJack.name || "Output",
      fromJackCoords: { x: fromJack.x, y: fromJack.y },
      toModuleInstanceId: toModule.instanceId,
      toModuleId: toModule.id,
      toModuleName: toModule.name,
      toModuleImage: toModule.image,
      toJackId: toJack.id,
      toJackName: toJack.name || "Input",
      toJackCoords: { x: toJack.x, y: toJack.y },
      color: selectedColor,
    };

    if (isEditMode) {
      updateConnection({ ...connection, ...payload });
    } else {
      addConnection(payload);
    }
    closeModal();
  };

  const canSubmit = fromModule && toModule && fromJackId && toJackId;

  return (
    <>
      {/* X CLOSE BUTTON */}
      <button
        type="button"
        className={`modal-x-close ${isEditMode ? "danger-hover" : ""}`}
        title="Close"
        onClick={closeModal}
      >
        &times;
      </button>

      {/* MODAL TITLE */}
      <h3 className="modal-title modal-title-with-icon">
        <i className="bi bi-bezier2" style={{ color: selectedColor }}></i>{" "}
        {isEditMode ? "EDIT PATCH CONNECTION" : "CREATE PATCH CONNECTION"}
      </h3>

      <p className="modal-body modal-subtitle-text">
        {isEditMode
          ? "Adjust the source output jack, destination input jack, or cable color for this patch cord."
          : "Route an output jack signal from one module to an input jack on another module."}
      </p>

      {/* EMPTY RACK WARNING */}
      {!isEditMode && patchRack.length === 0 ? (
        <div className="p-4 bg-[rgba(255,0,85,0.08)] border border-[rgba(255,0,85,0.3)] rounded-lg text-center my-3">
          <p className="text-[#ff0055] font-semibold text-sm mb-1">
            No modules currently in Patch Rack!
          </p>
          <p className="text-[#8a94a6] text-xs">
            Use the search bar above in Patch Studio to add modules to your
            patch before creating connections.
          </p>
          <div className="modal-actions mt-4">
            <button
              type="button"
              onClick={closeModal}
              className="modal-btn secondary-btn"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* SOURCE (OUTPUT) & DESTINATION (INPUT) GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* SOURCE (OUTPUT) PANEL */}
            <div className="conn-source-panel p-3.5 rounded-lg border flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#ff0055] shadow-[0_0_8px_#ff0055]"></span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#ff0055]">
                  Source (Output)
                </span>
              </div>

              {/* MODULE SELECT */}
              <div className="flex flex-col gap-1">
                <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
                  Module
                </label>
                <ModalDropdown
                  value={fromModuleId}
                  onChange={(val) => {
                    setFromModuleId(val);
                    setFromJackId("");
                  }}
                  options={fromModuleOptions}
                  placeholder="-- Select Module --"
                />
              </div>

              {/* OUTPUT JACK SELECT */}
              <div className="flex flex-col gap-1">
                <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
                  Output Jack
                </label>
                {availableOutputs.length === 0 ? (
                  <p className="text-xs text-[#7a8599] italic py-2">
                    No output jacks calibrated on this module yet.
                  </p>
                ) : (
                  <ModalDropdown
                    value={fromJackId}
                    onChange={(val) => setFromJackId(val)}
                    options={outputJackOptions}
                    placeholder="-- Select Output Jack --"
                  />
                )}
              </div>
            </div>

            {/* DESTINATION (INPUT) PANEL */}
            <div className="conn-dest-panel p-3.5 rounded-lg border flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#00ffc4] shadow-[0_0_8px_#00ffc4]"></span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#00ffc4]">
                  Destination (Input)
                </span>
              </div>

              {/* MODULE SELECT */}
              <div className="flex flex-col gap-1">
                <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
                  Module
                </label>
                <ModalDropdown
                  value={toModuleId}
                  onChange={(val) => {
                    setToModuleId(val);
                    setToJackId("");
                  }}
                  options={toModuleOptions}
                  placeholder="-- Select Module --"
                />
              </div>

              {/* INPUT JACK SELECT */}
              <div className="flex flex-col gap-1">
                <label className="text-[0.78rem] text-[#8a94a6] uppercase font-mono tracking-wide">
                  Input Jack
                </label>
                {availableInputs.length === 0 ? (
                  <p className="text-xs text-[#7a8599] italic py-2">
                    No input jacks calibrated on this module yet.
                  </p>
                ) : (
                  <ModalDropdown
                    value={toJackId}
                    onChange={(val) => setToJackId(val)}
                    options={inputJackOptions}
                    placeholder="-- Select Input Jack --"
                  />
                )}
              </div>
            </div>
          </div>

          {/* CABLE COLOR PICKER */}
          <div className="conn-color-panel p-3.5 rounded-lg border flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-[#a0a7b4]">
                Cable Color
              </label>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-3 h-3 rounded-full ${
                    selectedColor === "#1a1a1a" ? "border border-white/40" : ""
                  }`}
                  style={{
                    backgroundColor: selectedColor,
                    boxShadow:
                      selectedColor === "#1a1a1a"
                        ? "0 0 8px rgba(255, 255, 255, 0.4)"
                        : `0 0 10px ${selectedColor}`,
                  }}
                />
                <span className="text-xs font-mono text-[#e1e6ed]">
                  {CABLE_COLORS.find((c) => c.hex === selectedColor)?.name ||
                    selectedColor}
                </span>
              </div>
            </div>

            {/* COLOR PALETTE SWATCHES */}
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              {CABLE_COLORS.map((c) => {
                const isSelected = selectedColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => setSelectedColor(c.hex)}
                    className={`relative w-7 h-7 rounded-full border-2 transition-transform duration-150 hover:scale-110 flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? "border-white scale-115"
                        : "border-white/20 scale-100 shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                    }`}
                    style={{
                      backgroundColor: c.hex,
                      boxShadow: isSelected
                        ? c.hex === "#1a1a1a"
                          ? "0 0 14px rgba(255, 255, 255, 0.5), 0 0 4px #ffffff"
                          : `0 0 14px ${c.hex}, 0 0 4px ${c.hex}`
                        : undefined,
                    }}
                  >
                    {isSelected && (
                      <i
                        className={`bi bi-check-lg text-xs font-black ${
                          c.hex === "#ffffff" || c.hex === "#ffea00"
                            ? "text-black"
                            : "text-white"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* MODAL ACTIONS */}
          <div className="modal-actions mt-3">
            <button
              type="button"
              onClick={closeModal}
              className="modal-btn secondary-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="modal-btn add-to-rack-btn"
            >
              {isEditMode ? "Save" : "Connect"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
