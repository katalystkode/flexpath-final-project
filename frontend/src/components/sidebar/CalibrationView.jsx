import { useContext, useMemo, useRef } from "react";
import { RackContext } from "../../context/RackContext";
import { ModalContext } from "../../context/ModalContext";
import useSmartPopover from "../../hooks/useSmartPopover";
import useScrollToSelectedCard from "../../hooks/useScrollToSelectedCard";
import useInlineControlEdit from "../../hooks/useInlineControlEdit";
import useControlSizeStepper from "../../hooks/useControlSizeStepper";
import { useModuleEditor } from "../../hooks/useModuleEditor";
import {
  CALIBRATION_CATEGORIES,
  getCalibrationBadgeConfig,
  getControlMatchPeers,
  getControlScalePercent,
  getControlSizeBounds,
  getCustomSwitchPositions,
  getDefaultControlSize,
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
  const { commitCalibration, handleResizeControl, toggleCalibrationLock } =
    useModuleEditor();
  const {
    startHold: startSizeHold,
    stopHold: stopSizeHold,
    handleKeyDown: handleSizeKeyDown,
  } = useControlSizeStepper(activeModule, handleResizeControl);
  const listRef = useRef(null);
  const jumpBarRef = useRef(null);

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
      CALIBRATION_CATEGORIES.filter(
        (cat) =>
          cat.key !== "button" && cat.key !== "oled" && cat.key !== "switch"
      ).flatMap(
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
  const populatedCategories = CALIBRATION_CATEGORIES.map((cat) => ({
    cat,
    items: sortControlsByName(allItems.filter(cat.filter)),
  })).filter(({ items }) => items.length > 0);

  const handleJumpToCategory = (catKey) => {
    const targetEl = listRef.current?.querySelector(
      `[data-calibration-category="${catKey}"]`
    );
    const scrollContainer = listRef.current?.closest(".sidebar-view");
    if (!targetEl || !scrollContainer) return;

    const stickyOffset = (jumpBarRef.current?.offsetHeight || 0) + 10;
    const containerRect = scrollContainer.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const nextTop =
      scrollContainer.scrollTop + (targetRect.top - containerRect.top) - stickyOffset;

    scrollContainer.scrollTo({
      top: Math.max(0, nextTop),
      behavior: "smooth",
    });
  };

  const hasJumpBar = populatedCategories.length > 1;
  const lockButton = (
    <button
      id="toggle-lock-btn"
      onClick={toggleCalibrationLock}
      title={
        isLocked ? "Unlock Module Calibration" : "Lock Module Calibration"
      }
      className={`sidebar-lock-btn shrink-0 ${isLocked ? "locked" : ""}`}
    >
      {isLocked ? lockedIcon : unlockedIcon}
    </button>
  );

  return (
    <div className="flex flex-col">
      {hasJumpBar && (
        <nav
          ref={jumpBarRef}
          className="calibration-jump-bar"
          aria-label="Jump to control category"
        >
          <div className="flex flex-wrap items-center justify-evenly gap-[5px] flex-1 min-w-0">
            {populatedCategories.map(({ cat }) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleJumpToCategory(cat.key)}
                title={`Jump to ${cat.label}`}
                className={`calibration-jump-pill calibration-jump-pill--${cat.key}`}
              >
                {cat.key.toUpperCase()}
              </button>
            ))}
          </div>
          {lockButton}
        </nav>
      )}

      {/* HEADER */}
      <div id="calibration-header" className="mb-[10px] shrink-0">
        <div>
          <div className="flex flex-col justify-center gap-0.5 min-w-0">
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
          {!hasJumpBar && lockButton}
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
            <strong>+ Knob</strong>, <strong>+ Fader</strong>,{" "}
            <strong>+ Switch</strong>, <strong>+ Button</strong>, or{" "}
            <strong>+ OLED</strong>.
          </div>
        ) : (
          populatedCategories.map(({ cat, items: groupItems }) => {
            return (
              <div
                key={cat.key}
                data-calibration-category={cat.key}
                className="mb-2"
              >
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
                      isFader,
                      isSwitch,
                      isCustom,
                      isOled,
                      isButton,
                    } = getCalibrationBadgeConfig(item, cat);

                    const scalePercent = getControlScalePercent(item);
                    const matchPeers = getControlMatchPeers(
                      item,
                      jacks,
                      customControls
                    );
                    const isModalEdited = isCustom || isSwitch;
                    const isEditing = !isModalEdited && inlineEdit.editingId === item.id;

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
                          if (isLocked) return;
                          if (isSwitch) {
                            openModal("editSwitch", { item });
                          } else if (isCustom) {
                            openModal("editControl", { item });
                          } else {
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
                            draftRotation={inlineEdit.draftRotation}
                            setDraftRotation={inlineEdit.setDraftRotation}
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
                                isCustom && !isOled && !isButton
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
                              <span
                                className={`card-title ${
                                  isCustom && !isOled && !isButton
                                    ? "break-words [overflow-wrap:anywhere] whitespace-normal leading-snug"
                                    : "truncate"
                                } block`}
                              >
                                {renderColorizedText(item.name)}
                              </span>
                              {isCustom && item.hideOnFaceplate && (
                                <span className="card-meta text-[0.72rem] italic text-[#8a94a6] block">
                                  Sidebar only
                                </span>
                              )}
                              {isButton &&
                              item.options &&
                              item.options.length > 0 ? (
                                <div className="flex flex-col gap-0.5 mt-0.5">
                                  {item.options.map((opt, idx) => (
                                    <span
                                      key={idx}
                                      className="card-meta block leading-snug break-words [overflow-wrap:anywhere]"
                                    >
                                      {renderColorizedText(opt)}
                                    </span>
                                  ))}
                                </div>
                              ) : isSwitch ? (
                                (() => {
                                  const customPos = getCustomSwitchPositions(item);
                                  if (customPos.length === 0) return null;
                                  return (
                                    <div className="flex flex-col gap-0.5 mt-0.5">
                                      {customPos.map((posLabel, idx) => (
                                        <span
                                          key={idx}
                                          className="card-meta block leading-snug break-words [overflow-wrap:anywhere]"
                                        >
                                          {renderColorizedText(posLabel)}
                                        </span>
                                      ))}
                                    </div>
                                  );
                                })()
                              ) : (
                                item.signalType &&
                                !isRotary &&
                                !isFader &&
                                !isCustom && (
                                  <span className="card-meta truncate block uppercase">
                                    {item.signalType === "both"
                                      ? "AUDIO/CV SIGNAL"
                                      : `${item.signalType} SIGNAL`}
                                  </span>
                                )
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
                                  } else if (isSwitch) {
                                    openModal("editSwitch", { item });
                                  } else {
                                    inlineEdit.startEditing(item);
                                  }
                                }}
                                title={
                                  isCustom
                                    ? "Edit Custom Parameter"
                                    : isSwitch
                                    ? "Edit Switch"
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

                        {/* Match size/length */}
                        {(isRotary || isFader || isSwitch || (isButton && !item.hideOnFaceplate)) && isSelected && !isEditing && !isLocked && (() => {
                          const currentSize =
                            Number(item.size) ||
                            getDefaultControlSize(isButton ? "button" : item.type);
                          const { min: minSize, max: maxSize } = getControlSizeBounds(
                            item,
                            activeModule
                          );

                          return (
                          <div
                            className="calibration-match-bar"
                            onDoubleClick={(e) => e.stopPropagation()}
                          >
                            <div
                              className="calibration-scale-group"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="calibration-match-scale">
                                {isFader ? "Length:" : "Scale:"}{" "}
                                <strong>{scalePercent}%</strong>
                              </span>
                              <div className="calibration-scale-steppers">
                                <button
                                  type="button"
                                  className="calibration-scale-step-btn"
                                  disabled={currentSize <= minSize}
                                  onMouseDown={(e) => startSizeHold(item, -1, e)}
                                  onMouseLeave={stopSizeHold}
                                  onKeyDown={(e) => handleSizeKeyDown(item, -1, e)}
                                  title={
                                    isFader
                                      ? "Decrease Length (Hold to repeat, Shift for larger step)"
                                      : "Decrease Size (Hold to repeat, Shift for larger step)"
                                  }
                                  aria-label={
                                    isFader ? "Decrease Length" : "Decrease Size"
                                  }
                                >
                                  ▼
                                </button>
                                <button
                                  type="button"
                                  className="calibration-scale-step-btn"
                                  disabled={currentSize >= maxSize}
                                  onMouseDown={(e) => startSizeHold(item, 1, e)}
                                  onMouseLeave={stopSizeHold}
                                  onKeyDown={(e) => handleSizeKeyDown(item, 1, e)}
                                  title={
                                    isFader
                                      ? "Increase Length (Hold to repeat, Shift for larger step)"
                                      : "Increase Size (Hold to repeat, Shift for larger step)"
                                  }
                                  aria-label={
                                    isFader ? "Increase Length" : "Increase Size"
                                  }
                                >
                                  ▲
                                </button>
                              </div>
                            </div>
                            {matchPeers.length > 0 && (
                              <div
                                className="relative"
                                data-match-dropdown={item.id}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => togglePopover(e, item.id)}
                                  className={`calibration-match-btn ${
                                    openMatchDropdownId === item.id ? "active" : ""
                                  }`}
                                >
                                  <span>{isFader ? "MATCH LENGTH" : "MATCH SIZE"}</span>
                                  <span className="calibration-match-caret">
                                    {openMatchDropdownId === item.id && isDropUp
                                      ? "▲"
                                      : "▼"}
                                  </span>
                                </button>

                                {openMatchDropdownId === item.id && (
                                  <div
                                    className={`calibration-match-popover custom-scrollbar ${
                                      isDropUp
                                        ? "calibration-match-popover--up"
                                        : "calibration-match-popover--down"
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="calibration-match-popover-header">
                                      {isFader ? "Match Length Of..." : "Match Size Of..."}
                                    </div>
                                    {matchPeers.map((peer) => {
                                      const targetSize =
                                        Number(peer.size) ||
                                        getDefaultControlSize(peer.type);
                                      return (
                                        <button
                                          key={peer.id}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleResizeControl(
                                              item.id,
                                              targetSize
                                            );
                                            closePopover();
                                          }}
                                          className="calibration-match-option"
                                        >
                                          <span className="truncate">
                                            {peer.name.toUpperCase()}
                                          </span>
                                          <span className="calibration-match-option-type">
                                            ({peer.type.toUpperCase()})
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          );
                        })()}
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
