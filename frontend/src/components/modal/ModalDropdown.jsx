import { useState, useRef } from "react";
import useOutsideClick from "../../hooks/useOutsideClick";

export default function ModalDropdown({
  value,
  onChange,
  options = [],
  placeholder = "-- Select --",
  disabled = false,
  maxHeightClass = "max-h-[210px]",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [dynamicMaxHeight, setDynamicMaxHeight] = useState(null);
  const containerRef = useRef(null);

  useOutsideClick(containerRef, () => setIsOpen(false), isOpen);

  const handleToggleOpen = (e) => {
    if (disabled || options.length === 0) return;
    if (!isOpen) {
      const triggerEl = e.currentTarget;
      const modalPanel = triggerEl.closest?.(".modal-panel");
      if (triggerEl && modalPanel) {
        const triggerRect = triggerEl.getBoundingClientRect();
        const panelRect = modalPanel.getBoundingClientRect();
        const availableSpace = Math.floor(
          panelRect.bottom - triggerRect.bottom - 14
        );
        if (availableSpace > 140) {
          setDynamicMaxHeight(Math.min(260, availableSpace));
        } else {
          setDynamicMaxHeight(185);
        }
      } else {
        setDynamicMaxHeight(null);
      }
    }
    setIsOpen((prev) => !prev);
  };

  const selectedOption = options.find(
    (opt) => String(opt.value) === String(value)
  );

  const renderBadge = (badge) => {
    if (!badge) return null;

    return (
      <span className="modal-dropdown-badge text-xs font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded shrink-0 ml-2">
        {badge}
      </span>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* TRIGGER BUTTON */}
      <button
        type="button"
        disabled={disabled || options.length === 0}
        onClick={handleToggleOpen}
        className={`modal-input modal-dropdown-trigger w-full px-3 py-2 text-sm flex items-center justify-between cursor-pointer transition-all duration-150 ${
          isOpen
            ? "!border-[#00ffcc] !shadow-[0_0_12px_rgba(0,255,204,0.25)]"
            : ""
        } ${
          disabled || options.length === 0
            ? "opacity-50 !cursor-not-allowed"
            : ""
        }`}
      >
        {selectedOption ? (
          <div className="flex items-center justify-between overflow-hidden flex-1 mr-2 text-left">
            <div className="flex items-center gap-1.5 overflow-hidden truncate">
              <span className="font-semibold text-white truncate">
                {selectedOption.label}
              </span>
              {selectedOption.subLabel && (
                <span className="text-xs text-[#8a94a6] truncate font-sans">
                  ({selectedOption.subLabel})
                </span>
              )}
            </div>
            {renderBadge(selectedOption.badge)}
          </div>
        ) : (
          <span className="text-[#8a94a6] text-sm truncate">{placeholder}</span>
        )}

        <i
          className={`bi bi-chevron-down text-xs ml-1.5 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#00ffc4]" : "text-[#8a94a6]"
          }`}
        />
      </button>

      {/* DROPDOWN MENU */}
      {isOpen && options.length > 0 && (
        <div
          className={`modal-dropdown-menu modal-dropdown-popover custom-scrollbar absolute top-[calc(100%+4px)] left-0 right-0 z-50 ${
            dynamicMaxHeight ? "" : maxHeightClass
          } overflow-y-auto rounded-lg p-1.5 flex flex-col gap-0.5`}
          style={
            dynamicMaxHeight ? { maxHeight: `${dynamicMaxHeight}px` } : undefined
          }
        >
          {options.map((option) => {
            const isSelected = String(option.value) === String(value);

            return (
              <div
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`modal-dropdown-item flex items-center justify-between px-3 py-1.5 rounded-md text-sm cursor-pointer ${
                  isSelected ? "selected" : ""
                }`}
              >
                <div className="flex items-center gap-1.5 overflow-hidden flex-1 mr-2">
                  <span className="font-semibold text-[#ffffff] shrink-0">
                    {option.label}
                  </span>
                  {option.subLabel && (
                    <span className="text-xs text-[#8a94a6] truncate font-sans">
                      ({option.subLabel})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {renderBadge(option.badge)}
                  {isSelected && (
                    <i className="bi bi-check-lg text-[#00ffc4] ml-1 shrink-0 text-sm font-bold" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
