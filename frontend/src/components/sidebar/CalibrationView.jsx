import { useContext, useMemo, useRef } from "react";
import { RackContext } from "../../context/RackContext";
import { ModalContext } from "../../context/ModalContext";
import useSmartPopover from "../../hooks/useSmartPopover";
import useScrollToSelectedCard from "../../hooks/useScrollToSelectedCard";
import useInlineControlEdit from "../../hooks/useInlineControlEdit";
import { useModuleEditor } from "../../hooks/useModuleEditor";
import {
  CALIBRATION_CATEGORIES,
  getCalibrationBadgeConfig,
  getModuleCopyNumbers,
  setControlHoverGlow,
  sortControlsByName,
} from "../../utils/moduleCalibrationUtils";
import { renderColorizedText } from "../../utils/colorUtils";
import { unlockedIcon, lockedIcon } from "../ui/LockIcons";
import InlineControlEditor from "./InlineControlEditor";

const getCalibrationCardSelector = (jackId) =>
  `.calibration-item[data-jack-id="${String(jackId).replace(/"/g, '\\"')}"]`;

export default function CalibrationView({
  selectedJackId: propSelectedJackId,
  onSelectControl,
}) {
  const {
    activeRack,
    activeModule,
    selectedJackId: ctxSelectedJackId,
    setSelectedJackId,
  } = useContext(RackContext);
  const { openModal } = useContext(ModalContext);
  const { commitCalibration, handleResizeKnob, toggleCalibrationLock } =
    useModuleEditor();
  const listRef = useRef(null);

  const {
    openKey: openMatchDropdownId,
    isDropUp,
    togglePopover,
    closePopover,
  } = useSmartPopover("data-match-dropdown", 210);

  const selectedJackId =
    propSelectedJackId !== undefined ? propSelectedJackId : ctxSelectedJackId;
  const selectControl = onSelectControl || setSelectedJackId;

  useScrollToSelectedCard(listRef, selectedJackId, getCalibrationCardSelector);

  const copyNumbers = useMemo(
    () => getModuleCopyNumbers(activeRack),
    [activeRack]
  );
  const copyNum = activeModule ? copyNumbers[activeModule.instanceId] : null;
  const isLocked = activeModule?.calibration?.isLocked === true;
  const rawJacks = activeModule?.calibration?.jacks;
  const jacks = useMemo(() => rawJacks || [], [rawJacks]);
  const customControls = activeModule?.calibration?.customControls || [];

  const orderedEditableItems = useMemo(
    () =>
      CALIBRATION_CATEGORIES.filter((cat) => cat.key !== "custom").flatMap(
        (cat) => sortControlsByName(jacks.filter(cat.filter))
      ),
    [jacks]
  );

  const inlineEdit = useInlineControlEdit({
    activeModule,
    isLocked,
    orderedEditableItems,
    commitCalibration,
    selectControl,
  });

  /* EMPTY STATE */
  if (!activeModule) {
    return (
      <div className="flex flex-col items-center justify-center p-5 text-center text-[#586275]">
        <p className="empty-rack-msg text-center">
          No module selected.
          <br />
          Select a module from Active Rack to view calibration.
        </p>
      </div>
    );
  }

  const allItems = [...jacks, ...customControls];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* HEADER */}
      <div id="calibration-header" className="mb-[10px] shrink-0">
        <div>
          <div className="flex flex-col justify-center gap-0.5">
            <span className="text-[0.9rem] uppercase tracking-[1.2px] text-[#00ffc4] font-bold">
              {activeModule.brand ||
                activeModule.manufacturer ||
                "Unknown Brand"}
            </span>
            <h3 className="m-0 text-[1.38rem] font-bold text-white leading-tight flex items-baseline">
              <span>{activeModule.name}</span>
              {copyNum && (
                <span className="ml-2 text-sm font-mono font-normal text-[#8a94a6] tracking-normal">
                  ({copyNum})
                </span>
              )}
            </h3>
          </div>
          <button
            id="toggle-lock-btn"
            onClick={toggleCalibrationLock}
            title={
              isLocked
                ? "Unlock Module Calibration"
                : "Lock Module Calibration"
            }
            className={`sidebar-lock-btn ${isLocked ? "locked" : ""}`}
          >
            {isLocked ? lockedIcon : unlockedIcon}
          </button>
        </div>
      </div>

      {/* CONTROLS LIST */}
      <div
        ref={listRef}
        id="view-calibration"
        className="flex flex-col flex-1 min-h-0"
      >
        {allItems.length === 0 ? (
          <div className="p-4 bg-[rgba(18,21,26,0.5)] backdrop-blur-md border border-dashed border-[rgba(255,255,255,0.12)] rounded-lg text-center text-[#7a8599] text-[0.85rem]">
            No controls added yet.
            <br />
            Click <strong>+ Input</strong>, <strong>+ Output</strong>,{" "}
            <strong>+ Knob</strong>, or <strong>+ Custom</strong>.
          </div>
        ) : (
          CALIBRATION_CATEGORIES.map((cat) => {
            const groupItems = sortControlsByName(allItems.filter(cat.filter));
            if (groupItems.length === 0) return null;

            return (
              <div key={cat.key} className="mb-2">
                <div
                  className={`calibration-group-title flex justify-between items-center ${cat.headerColorClass}`}
                >
                  <span>
                    {cat.label} ({groupItems.length})
                  </span>
                </div>

                <div className="flex flex-col">
                  {groupItems.map((item) => {
                    const isSelected = item.id === selectedJackId;
                    const {
                      badgeLabel,
                      pillClass,
                      isRotary,
                      isAtten,
                      isCustom,
                    } = getCalibrationBadgeConfig(item, cat);

                    const currentSize =
                      item.size || (isAtten ? 64 : isRotary ? 96 : 78);
                    const scalePercent = Math.round((currentSize / 84) * 100);
                    const otherRotaries = isRotary
                      ? sortControlsByName(
                          jacks.filter(
                            (j) =>
                              (j.type === "knob" || j.type === "attenuator") &&
                              j.id !== item.id
                          )
                        )
                      : [];

                    const isEditing = !isCustom && inlineEdit.editingId === item.id;

                    return (
                      <div
                        key={item.id}
                        data-jack-id={item.id}
                        onClick={() => {
                          if (!isEditing) {
                            selectControl?.(isSelected ? null : item.id);
                          }
                        }}
                        onDoubleClick={() => {
                          if (!isLocked && !isCustom) {
                            inlineEdit.startEditing(item);
                          }
                        }}
                        onMouseEnter={() => setControlHoverGlow(item.id, true)}
                        onMouseLeave={() => setControlHoverGlow(item.id, false)}
                        className={`rack-module-card calibration-item group flex flex-col items-stretch relative ${
                          isSelected || isEditing ? "selected" : ""
                        } ${openMatchDropdownId === item.id ? "z-40" : "z-[1]"}`}
                      >
                        {isEditing ? (
                          <InlineControlEditor
                            itemId={item.id}
                            draftName={inlineEdit.draftName}
                            setDraftName={inlineEdit.setDraftName}
                            draftType={inlineEdit.draftType}
                            setDraftType={inlineEdit.setDraftType}
                            draftSignal={inlineEdit.draftSignal}
                            setDraftSignal={inlineEdit.setDraftSignal}
                            onSave={inlineEdit.saveEditing}
                            onCancel={inlineEdit.cancelEditing}
                          />
                        ) : (
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-[12px] min-w-0 flex-1">
                            {/* CONTROL TYPE PILLS */}
                            <span
                              className={`jack-type-pill ${pillClass} shrink-0 ${
                                isRotary && !isAtten
                                  ? "mr-[calc(0.5rem+1ch+0.5px)]"
                                  : "mr-2"
                              } ${
                                isCustom
                                  ? `${
                                      badgeLabel.includes(" ")
                                        ? "w-min whitespace-normal"
                                        : "whitespace-nowrap"
                                    } text-center leading-[1.2] !py-1 !px-1.5 break-normal`
                                  : "whitespace-nowrap"
                              }`}
                              title={badgeLabel}
                            >
                              {badgeLabel}
                            </span>

                            {/* CONTROL DETAILS */}
                            <div className="card-info min-w-0 flex-1">
                              {isCustom &&
                              item.options &&
                              item.options.length > 0 ? (
                                <div className="flex flex-col gap-1 text-[1.05rem] font-medium leading-snug">
                                  {item.options.map((opt, idx) => (
                                    <div
                                      key={idx}
                                      className="break-words [overflow-wrap:anywhere]"
                                    >
                                      {renderColorizedText(opt)}
                                    </div>
                                  ))}
                                </div>
                              ) : isCustom && item.placeholder ? (
                                <div className="text-[1.05rem] font-medium italic leading-snug break-words [overflow-wrap:anywhere]">
                                  {renderColorizedText(item.placeholder)}
                                </div>
                              ) : (
                                <span
                                  className={`card-title ${
                                    isCustom
                                      ? "break-words [overflow-wrap:anywhere] whitespace-normal leading-snug"
                                      : "truncate"
                                  } block`}
                                >
                                  {renderColorizedText(item.name)}
                                </span>
                              )}
                              {item.signalType && !isRotary && !isCustom && (
                                <span className="card-meta truncate block uppercase">
                                  {item.signalType === "both"
                                    ? "AUDIO/CV SIGNAL"
                                    : `${item.signalType} SIGNAL`}
                                </span>
                              )}
                            </div>
                          </div>

                          {!isLocked && (
                            <div className="flex items-center gap-1 shrink-0 ml-2">
                              <button
                                type="button"
                                className="edit-jack-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isCustom) {
                                    openModal("editControl", { item });
                                  } else {
                                    inlineEdit.startEditing(item);
                                  }
                                }}
                                title={
                                  isCustom
                                    ? "Edit Custom Parameter"
                                    : "Edit Control (or Double-Click Card)"
                                }
                              >
                                &#9998;
                              </button>
                              <button
                                type="button"
                                className="delete-jack-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openModal("deleteControl", { item });
                                }}
                                title="Delete Control"
                              >
                                &times;
                              </button>
                            </div>
                          )}
                        </div>
                        )}

                        {/* MATCH SIZE OF KNOB FEATURE */}
                        {isRotary && isSelected && !isEditing && !isLocked && (
                          <div className="flex items-center justify-between w-full mt-[8px] pt-[8px] border-t border-dashed border-[rgba(255,255,255,0.1)]">
                            <span className="text-[0.85rem] text-[#94a3b8] font-medium">
                              Scale:{" "}
                              <strong className="text-[#f1f5f9] font-bold">
                                {scalePercent}%
                              </strong>
                            </span>
                            {otherRotaries.length > 0 && (
                              <div
                                className="relative"
                                data-match-dropdown={item.id}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => togglePopover(e, item.id)}
                                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono font-semibold transition-all duration-150 cursor-pointer ${
                                    openMatchDropdownId === item.id
                                      ? "bg-[#18202c] border border-[#00ffc4] text-[#00ffc4] shadow-[0_0_8px_rgba(0,255,196,0.3)]"
                                      : "bg-[#18202c] hover:bg-[#202938] border border-[#2e3b4e] hover:border-[#00ffc4]/60 text-[#94a3b8] hover:text-[#e2e8f0]"
                                  }`}
                                >
                                  <span>MATCH SIZE</span>
                                  <span className="text-[8px] text-[#00ffc4] transition-transform duration-150">
                                    {openMatchDropdownId === item.id && isDropUp
                                      ? "▲"
                                      : "▼"}
                                  </span>
                                </button>

                                {openMatchDropdownId === item.id && (
                                  <div
                                    className={`absolute right-0 z-50 min-w-[180px] max-w-[260px] max-h-[190px] overflow-y-auto custom-scrollbar p-1 bg-[#18202c]/98 border border-[#00ffc4]/60 rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.92),0_0_12px_rgba(0,255,196,0.22)] backdrop-blur-2xl flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-100 ${
                                      isDropUp
                                        ? "bottom-[calc(100%+4px)]"
                                        : "top-[calc(100%+4px)]"
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="text-[10.5px] uppercase font-mono tracking-wider text-[#8a94a6] px-2 py-1 border-b border-white/5 mb-0.5 select-none">
                                      Match Size Of...
                                    </div>
                                    {otherRotaries.map((k) => {
                                      const targetSize =
                                        k.size ||
                                        (k.type === "attenuator" ? 64 : 96);
                                      const typeLabel =
                                        k.type === "attenuator"
                                          ? "ATTENUATOR"
                                          : "KNOB";
                                      return (
                                        <button
                                          key={k.id}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleResizeKnob(
                                              item.id,
                                              targetSize
                                            );
                                            closePopover();
                                          }}
                                          className="w-full text-left px-2 py-1.5 text-xs font-mono rounded cursor-pointer transition-colors flex items-center justify-between text-[#cbd5e1] hover:bg-[#00ffc4]/15 hover:text-[#00ffc4]"
                                        >
                                          <span className="truncate">
                                            {k.name.toUpperCase()}
                                          </span>
                                          <span className="text-[10px] font-semibold text-[#8a94a6] ml-2 shrink-0">
                                            ({typeLabel})
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
