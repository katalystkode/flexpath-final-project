import { useContext, useMemo } from "react";
import { PatchContext } from "../../context/PatchContext";
import { RackContext } from "../../context/RackContext";
import { DataContext } from "../../context/DataContext";
import { ModalContext } from "../../context/ModalContext";
import useSmartPopover from "../../hooks/useSmartPopover";
import {
  BUTTON_OFF_VALUE,
  getModuleCopyNumbers,
  getModuleCustomControls,
  getModuleSwitches,
  hasExplicitOffOption,
  isButtonOffValue,
  resolveSwitchPositionIndex,
  resolveSwitchPositions,
  setControlHoverGlow,
} from "../../utils/moduleCalibrationUtils";
import { renderColorizedText } from "../../utils/colorUtils";
import { unlockedIcon, lockedIcon } from "../ui/LockIcons";

export default function PatchRackView({ readOnlyPatch } = {}) {
  const isReadOnly = readOnlyPatch !== undefined;

  const patchCtx = useContext(PatchContext);
  const dataCtx = useContext(DataContext);
  const { activeRack } = useContext(RackContext);
  const { openModal } = useContext(ModalContext);

  const {
    openKey: openDropdownKey,
    isDropUp,
    togglePopover,
    closePopover,
  } = useSmartPopover("data-dropdown-key", 210);

  const patchRack = useMemo(
    () =>
      isReadOnly ? readOnlyPatch?.patchRack || [] : patchCtx.patchRack || [],
    [isReadOnly, readOnlyPatch, patchCtx.patchRack]
  );

  // Calculate copy numbers for duplicate modules: (1), (2), (3) etc.
  const copyNumbers = useMemo(
    () => getModuleCopyNumbers(patchRack),
    [patchRack]
  );

  if (isReadOnly && !readOnlyPatch) {
    return (
      <p className="empty-rack-msg text-center mt-3">
        Select a patch first to view its rack modules and connections.
      </p>
    );
  }

  const selectedModuleId = isReadOnly
    ? dataCtx.inspectedModuleId
    : patchCtx.selectedModuleId;
  const setSelectedModuleId = isReadOnly
    ? dataCtx.setInspectedModuleId
    : patchCtx.setSelectedModuleId;
  const isLocked = isReadOnly ? true : patchCtx.isLocked;
  const setIsLocked = patchCtx.setIsLocked;
  const updateCustomValue = patchCtx.updateCustomValue;
  const updateKnobValue = patchCtx.updateKnobValue;
  const activeOledKey = isReadOnly
    ? null
    : patchCtx.activeOledKey;

  const notesText = isReadOnly
    ? readOnlyPatch?.notes
    : patchCtx.currentPatchMeta?.notes;
  const hasNote = Boolean(notesText?.trim());

  const handleOpenNotes = () => {
    if (isReadOnly) {
      openModal("patchNote", {
        readOnly: true,
        notes: readOnlyPatch.notes,
        patchName: readOnlyPatch.name,
      });
    } else {
      openModal("patchNote", { readOnly: isLocked });
    }
  };

  return (
    <div className="flex flex-col">
      {/* HEADER COUNT, NOTE BUTTON & LOCK */}
      <div className="flex items-center justify-between mb-[13.2px] shrink-0">
        <h2 className="text-[1.1rem] font-bold uppercase tracking-[1.1px] text-[#8a94a6] m-0">
          Patch Rack ({patchRack.length})
        </h2>
        <div className="flex items-center gap-2">
          {hasNote && (
            <button
              type="button"
              onClick={handleOpenNotes}
              title={
                isReadOnly
                  ? "View Patch Note"
                  : isLocked
                  ? "View Patch Note (Locked)"
                  : "View or Edit Patch Note"
              }
              className="sort-pill-btn px-2.5 py-1 rounded-md text-[13px] font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <i className="bi bi-journal-text text-sm text-[#00ffc4]"></i>
              <span className="uppercase tracking-wider font-semibold">
                Notes
              </span>
            </button>
          )}
          {!isReadOnly && (
            <button
              id="toggle-patch-lock-btn"
              onClick={() => setIsLocked((prev) => !prev)}
              title={isLocked ? "Unlock Patch Rack" : "Lock Patch Rack"}
              className={`sidebar-lock-btn ${isLocked ? "locked" : ""}`}
            >
              {isLocked ? lockedIcon : unlockedIcon}
            </button>
          )}
        </div>
      </div>

      {/* EMPTY STATE */}
      {patchRack.length === 0 ? (
        <p className="empty-rack-msg text-center">
          {isReadOnly ? (
            "No modules in this patch rack."
          ) : (
            <>
              No modules in patch rack.
              <br />
              Search active rack above to add modules!
            </>
          )}
        </p>
      ) : (
        /* MODULE LIST */
        <div className="flex flex-col gap-2">
          {patchRack.map((module) => {
            const isSelected =
              String(selectedModuleId) === String(module.instanceId);
            const copyNum = copyNumbers[module.instanceId];
            const displayName = `${module.name}${
              copyNum ? ` (${copyNum})` : ""
            }`;
            const customControls = getModuleCustomControls(module, activeRack);
            const moduleSwitches = getModuleSwitches(module, activeRack);
            const hasSidebarControls =
              moduleSwitches.length > 0 || customControls.length > 0;
            const hasOpenDropdown = Boolean(
              openDropdownKey &&
                openDropdownKey.startsWith(`${module.instanceId}-`)
            );

            return (
              <div
                key={module.instanceId}
                onClick={() =>
                  setSelectedModuleId(isSelected ? null : module.instanceId)
                }
                className={`rack-module-card group flex items-center justify-between p-3 relative ${
                  isSelected ? "selected" : ""
                } ${hasOpenDropdown ? "z-40" : "z-[1]"}`}
              >
                {/* MODULE INFO */}
                <div className="card-info !overflow-visible min-w-0 flex-1">
                  <div className="overflow-hidden">
                    <span className="card-title truncate block">
                      {module.name}
                      {copyNum && (
                        <span className="ml-1.5 text-sm font-mono font-normal text-[#8a94a6] tracking-normal">
                          ({copyNum})
                        </span>
                      )}
                    </span>
                    <span className="card-meta truncate block">
                      {module.brand || module.manufacturer || "Unknown"} •{" "}
                      {module.hp || 0} HP
                    </span>
                  </div>

                  {/* SWITCH & CUSTOM CONTROLS DROPDOWNS & INPUTS */}
                  {hasSidebarControls && (
                    <div className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 mt-2 pt-2 border-t border-white/[0.06]">
                      {moduleSwitches.map((sw) => {
                        const positions = resolveSwitchPositions(sw);
                        const activeIdx = resolveSwitchPositionIndex(
                          sw,
                          module.knobValues?.[sw.id]
                        );
                        const currentLabel = positions[activeIdx];

                        if (isReadOnly) {
                          const readOnlyKey = `${module.instanceId}-sw-${sw.id}`;
                          return (
                            <div key={sw.id} className="contents">
                              <span className="text-xs font-mono text-[#00ffc4] font-semibold uppercase tracking-wider shrink-0 select-none">
                                {sw.name}:
                              </span>
                              <div
                                data-dropdown-key={readOnlyKey}
                                className="w-full inline-flex items-center px-2.5 py-1 text-sm font-mono font-bold rounded bg-[#10151f]/90 border border-[#2c3545] text-[#e1e6ed] min-w-0 transition-all duration-150"
                              >
                                <span className="truncate">
                                  {renderColorizedText(currentLabel)}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        const dropdownKey = `${module.instanceId}-sw-${sw.id}`;
                        const isOpen = openDropdownKey === dropdownKey;

                        return (
                          <div key={sw.id} className="contents">
                            <span
                              className="text-xs font-mono text-[#00ffc4] font-semibold uppercase tracking-wider shrink-0 select-none"
                              onClick={(e) => e.stopPropagation()}
                              onMouseEnter={() => setControlHoverGlow(sw.id, true)}
                              onMouseLeave={() => setControlHoverGlow(sw.id, false)}
                            >
                              {sw.name}:
                            </span>
                            <div
                              className="relative min-w-0"
                              data-dropdown-key={dropdownKey}
                              onClick={(e) => e.stopPropagation()}
                              onMouseEnter={() => setControlHoverGlow(sw.id, true)}
                              onMouseLeave={() => setControlHoverGlow(sw.id, false)}
                            >
                              <button
                                type="button"
                                disabled={isLocked}
                                title={currentLabel}
                                onClick={(e) => togglePopover(e, dropdownKey)}
                                className={`w-full inline-flex items-center justify-between gap-1.5 px-2.5 py-1 text-sm font-mono font-bold rounded bg-[#10151f]/90 border transition-all duration-150 cursor-pointer min-w-0 ${
                                  isOpen
                                    ? "border-[#00ffc4] shadow-[0_0_8px_rgba(0,255,196,0.3)] text-[#00ffc4]"
                                    : "border-[#2c3545] hover:border-[#00ffc4]/70 text-[#e1e6ed]"
                                } ${
                                  isLocked
                                    ? "opacity-60 cursor-not-allowed"
                                    : ""
                                }`}
                              >
                                <span className="truncate">
                                  {renderColorizedText(currentLabel)}
                                </span>
                                <span className="text-[9px] text-[#00ffc4]/80 transition-transform duration-150 shrink-0">
                                  {isOpen && isDropUp ? "▲" : "▼"}
                                </span>
                              </button>

                              {isOpen && (
                                <div
                                  className={`modal-dropdown-menu modal-dropdown-popover absolute right-0 min-w-full w-max max-w-[280px] z-50 max-h-[190px] overflow-y-auto custom-scrollbar p-1.5 rounded-lg flex flex-col gap-0.5 ${
                                    isDropUp
                                      ? "bottom-[calc(100%+4px)]"
                                      : "top-[calc(100%+4px)]"
                                  }`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="text-[10px] uppercase font-mono tracking-wider text-[#8a94a6] px-2 py-1 border-b border-white/5 mb-0.5 select-none flex items-center justify-between gap-3">
                                    <span>{sw.name} Position</span>
                                    <span className="text-[9px] text-[#6b7280]">
                                      ({positions.length})
                                    </span>
                                  </div>
                                  {positions.map((posLabel, posIdx) => {
                                    const isPosSelected = activeIdx === posIdx;
                                    return (
                                      <button
                                        key={`${posIdx}-${posLabel}`}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateKnobValue?.(
                                            module.instanceId,
                                            sw.id,
                                            posIdx
                                          );
                                          closePopover();
                                        }}
                                        className={`modal-dropdown-item w-full px-2.5 py-1.5 text-sm font-mono rounded-md cursor-pointer flex items-center justify-between gap-2 text-left ${
                                          isPosSelected ? "selected" : ""
                                        }`}
                                      >
                                        <span className="font-semibold leading-snug break-words">
                                          {renderColorizedText(posLabel)}
                                        </span>
                                        {isPosSelected && (
                                          <i className="bi bi-check-lg text-[#00ffc4] ml-1.5 shrink-0 text-sm font-bold" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {customControls.map((ctrl) => {
                        const isDropdown =
                          ctrl.controlSubtype === "dropdown" ||
                          (ctrl.options && ctrl.options.length > 0);
                        const isText = ctrl.controlSubtype === "text";
                        const options = ctrl.options || [];
                        const currentVal =
                          module.customValues?.[ctrl.id] ??
                          options[0] ??
                          ctrl.placeholder ??
                          (isReadOnly ? "—" : "");

                        const isButtonOff =
                          isDropdown && isButtonOffValue(currentVal);
                        const isSyntheticOff =
                          isDropdown && currentVal === BUTTON_OFF_VALUE;
                        const showSyntheticOffOption =
                          isDropdown && !hasExplicitOffOption(options);

                        if (isReadOnly) {
                          const inputKey = `${module.instanceId}-${ctrl.id}`;
                          const isBtn = isDropdown && options.length > 0;
                          return (
                            <div key={ctrl.id} className="contents">
                              <span
                                className="text-xs font-mono text-[#00ffc4] font-semibold uppercase tracking-wider shrink-0 select-none"
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={() => setControlHoverGlow(ctrl.id, false)}
                              >
                                {ctrl.name}:
                              </span>
                              <div
                                {...(isBtn
                                  ? { "data-dropdown-key": inputKey }
                                  : { "data-oled-input-key": inputKey })}
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={() => setControlHoverGlow(ctrl.id, false)}
                                className="w-full inline-flex items-center px-2.5 py-1 text-sm font-mono font-bold rounded bg-[#10151f]/90 border border-[#2c3545] text-[#e1e6ed] min-w-0 transition-all duration-150"
                              >
                                <span
                                  className={`truncate ${
                                    isButtonOff ? "text-[#64748b] italic font-normal" : ""
                                  }`}
                                >
                                  {isButtonOff
                                    ? "Off"
                                    : renderColorizedText(String(currentVal))}
                                </span>
                              </div>
                            </div>
                          );
                        }

                        const dropdownKey = `${module.instanceId}-${ctrl.id}`;
                        const isOpen = openDropdownKey === dropdownKey;

                        if (isDropdown && options.length > 0) {
                          return (
                            <div key={ctrl.id} className="contents">
                              <span
                                className="text-xs font-mono text-[#00ffc4] font-semibold uppercase tracking-wider shrink-0 select-none"
                                onClick={(e) => e.stopPropagation()}
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={() => setControlHoverGlow(ctrl.id, false)}
                              >
                                {ctrl.name}:
                              </span>
                              <div
                                className="relative min-w-0"
                                data-dropdown-key={dropdownKey}
                                onClick={(e) => e.stopPropagation()}
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={() => setControlHoverGlow(ctrl.id, false)}
                              >
                                <button
                                  type="button"
                                  disabled={isLocked}
                                  title={isButtonOff ? "Off" : String(currentVal)}
                                  onClick={(e) => togglePopover(e, dropdownKey)}
                                  className={`w-full inline-flex items-center justify-between gap-1.5 px-2.5 py-1 text-sm font-mono font-bold rounded bg-[#10151f]/90 border transition-all duration-150 cursor-pointer min-w-0 ${
                                    isOpen
                                      ? "border-[#00ffc4] shadow-[0_0_8px_rgba(0,255,196,0.3)] text-[#00ffc4]"
                                      : "border-[#2c3545] hover:border-[#00ffc4]/70 text-[#e1e6ed]"
                                  } ${
                                    isLocked
                                      ? "opacity-60 cursor-not-allowed"
                                      : ""
                                  }`}
                                >
                                  <span
                                    className={`truncate ${
                                      isButtonOff
                                        ? "text-[#64748b] italic font-normal"
                                        : ""
                                    }`}
                                  >
                                    {isButtonOff
                                      ? "Off"
                                      : renderColorizedText(currentVal)}
                                  </span>
                                  <span className="text-[9px] text-[#00ffc4]/80 transition-transform duration-150 shrink-0">
                                    {isOpen && isDropUp ? "▲" : "▼"}
                                  </span>
                                </button>

                                {/* DROPDOWN MENU POPOVER */}
                                {isOpen && (
                                  <div
                                    className={`modal-dropdown-menu modal-dropdown-popover absolute right-0 min-w-full w-max max-w-[280px] z-50 max-h-[190px] overflow-y-auto custom-scrollbar p-1.5 rounded-lg flex flex-col gap-0.5 ${
                                      isDropUp
                                        ? "bottom-[calc(100%+4px)]"
                                        : "top-[calc(100%+4px)]"
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="text-[10px] uppercase font-mono tracking-wider text-[#8a94a6] px-2 py-1 border-b border-white/5 mb-0.5 select-none flex items-center justify-between gap-3">
                                      <span>Select {ctrl.name}</span>
                                      <span className="text-[9px] text-[#6b7280]">
                                        ({options.length})
                                      </span>
                                    </div>
                                    {options.map((opt) => {
                                      const isOptSelected = currentVal === opt;
                                      return (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            updateCustomValue?.(
                                              module.instanceId,
                                              ctrl.id,
                                              opt
                                            );
                                            closePopover();
                                          }}
                                          className={`modal-dropdown-item w-full px-2.5 py-1.5 text-sm font-mono rounded-md cursor-pointer flex items-center justify-between gap-2 text-left ${
                                            isOptSelected ? "selected" : ""
                                          }`}
                                        >
                                          <span className="font-semibold leading-snug break-words">
                                            {renderColorizedText(opt)}
                                          </span>
                                          {isOptSelected && (
                                            <i className="bi bi-check-lg text-[#00ffc4] ml-1.5 shrink-0 text-sm font-bold" />
                                          )}
                                        </button>
                                      );
                                    })}
                                    {showSyntheticOffOption && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updateCustomValue?.(
                                            module.instanceId,
                                            ctrl.id,
                                            BUTTON_OFF_VALUE
                                          );
                                          closePopover();
                                        }}
                                        className={`modal-dropdown-item w-full px-2.5 py-1.5 text-sm font-mono rounded-md cursor-pointer flex items-center justify-between text-left border-t border-white/10 mt-0.5 pt-1.5 text-[#8a94a6] ${
                                          isSyntheticOff ? "selected" : ""
                                        }`}
                                      >
                                        <span className="truncate italic">Off</span>
                                        {isSyntheticOff && (
                                          <i className="bi bi-check-lg text-[#94a3b8] ml-1.5 shrink-0 text-sm font-bold" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        }

                        // OLED DISPLAY PARAMETER INPUT
                        if (isText || !options.length) {
                          const inputKey = `${module.instanceId}-${ctrl.id}`;
                          const controlledVal = module.customValues?.[ctrl.id] ?? "";
                          const isActiveOled = activeOledKey === inputKey;
                          return (
                            <div key={ctrl.id} className="contents">
                              <span
                                className="text-xs font-mono text-[#00ffc4] font-semibold uppercase tracking-wider shrink-0 select-none"
                                onClick={(e) => e.stopPropagation()}
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={() => setControlHoverGlow(ctrl.id, false)}
                              >
                                {ctrl.name}:
                              </span>
                              <input
                                data-oled-input-key={inputKey}
                                type="text"
                                disabled={isLocked}
                                value={controlledVal}
                                placeholder={
                                  ctrl.placeholder || "Enter value..."
                                }
                                onClick={(e) => e.stopPropagation()}
                                onMouseEnter={() => setControlHoverGlow(ctrl.id, true)}
                                onMouseLeave={(e) => {
                                  if (document.activeElement !== e.currentTarget) {
                                    setControlHoverGlow(ctrl.id, false);
                                  }
                                }}
                                onFocus={() => setControlHoverGlow(ctrl.id, true)}
                                onBlur={() => setControlHoverGlow(ctrl.id, false)}
                                onChange={(e) =>
                                  updateCustomValue?.(
                                    module.instanceId,
                                    ctrl.id,
                                    e.target.value
                                  )
                                }
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === "Enter") {
                                    e.currentTarget.blur();
                                  }
                                }}
                                className={`w-full px-2.5 py-1 text-sm font-mono bg-[#10151f]/90 border border-[#2c3545] focus:border-[#00ffc4] focus:shadow-[0_0_10px_rgba(0,255,196,0.45)] text-[#e1e6ed] rounded outline-none min-w-0 transition-all duration-150 ${
                                  isActiveOled ? "oled-input-active-glow" : ""
                                }`}
                              />
                            </div>
                          );
                        }

                        return null;
                      })}
                    </div>
                  )}
                </div>

                {/* REMOVE FROM PATCH RACK BUTTON */}
                {!isReadOnly && !isLocked && (
                  <button
                    type="button"
                    title="Remove from patch"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal("deletePatchModule", {
                        module,
                        instanceId: module.instanceId,
                        moduleName: displayName,
                      });
                    }}
                    className={`card-delete-btn shrink-0 ml-2 ${
                      isSelected ? "visible" : ""
                    }`}
                  >
                    <i className="bi bi-trash3-fill"></i>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
