import { useEffect, useRef } from "react";
import {
  BUTTON_OFF_VALUE,
  getDefaultControlSize,
  hasExplicitOffOption,
  isButtonOffValue,
} from "../../utils/moduleCalibrationUtils";
import { extractColorFromText, renderColorizedText } from "../../utils/colorUtils";

const BUTTON_EDITOR_ACCENT = "#ffe600";

export default function ButtonControl({
  control,
  mode = "editor",
  value = "",
  isSelected = false,
  isHudOpen = false,
  isLocked = false,
  isReadOnly = false,
  cursorClass = "",
  title,
  onClick,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
  onResizeMouseDown,
  onToggleHud,
  onCloseHud,
  onSelectOption,
}) {
  const wrapperRef = useRef(null);
  const options = control.options || [];
  const rawValue = value || options[0] || "";
  const isSyntheticOff = mode === "patch" && rawValue === BUTTON_OFF_VALUE;
  const isOff = mode === "patch" && isButtonOffValue(rawValue);
  const activeValue = isSyntheticOff ? "" : rawValue;
  const activeIndex = isSyntheticOff ? -1 : Math.max(0, options.indexOf(activeValue));
  const showSyntheticOffOption = !hasExplicitOffOption(options);

  const rawSize = Number(control.size) || getDefaultControlSize("button");
  const sizeRem = rawSize / 16;
  const x = typeof control.x === "number" ? control.x : 50;
  const y = typeof control.y === "number" ? control.y : 50;
  const ledColor =
    mode === "patch"
      ? isOff
        ? "#263040"
        : extractColorFromText(activeValue, BUTTON_EDITOR_ACCENT)
      : BUTTON_EDITOR_ACCENT;
  const openHudLeft = x > 62;

  useEffect(() => {
    if (!isHudOpen || mode !== "patch") return;

    const handleOutsideMouseDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        onCloseHud?.();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseHud?.();
      }
    };

    document.addEventListener("mousedown", handleOutsideMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isHudOpen, mode, onCloseHud]);

  const handleButtonClick = (e) => {
    e.stopPropagation();
    if (mode !== "patch") {
      onClick?.(control.id);
      return;
    }

    if (!isHudOpen) {
      onToggleHud?.(true);
      return;
    }

    if (!isLocked && !isReadOnly && options.length > 0) {
      const nextIndex = isSyntheticOff ? 0 : (activeIndex + 1) % options.length;
      onSelectOption?.(options[nextIndex]);
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`jack-wrapper pointer-events-auto button-control ${
        mode === "patch" ? "button-control--patch" : ""
      } ${isSelected || isHudOpen ? "selected active" : ""} ${
        isHudOpen ? "is-hud-open" : ""
      } ${cursorClass}`}
      data-jack-id={control.id}
      style={{
        width: `${sizeRem}rem`,
        height: `${sizeRem}rem`,
        left: `${x}%`,
        top: `${y}%`,
      }}
      title={
        title ||
        (mode === "patch"
          ? `${control.name}: ${isOff ? "Off" : activeValue || "—"}`
          : `${control.name} (Button)`)
      }
      onClick={handleButtonClick}
      onDragStart={(e) => {
        if (mode === "patch") {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onMouseDown={(e) => {
        if (mode === "patch") {
          e.stopPropagation();
          return;
        }
        onMouseDown?.(e);
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        className="overflow-visible block"
      >
        <defs>
          <linearGradient id={`btn-bezel-${control.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="45%" stopColor="#1e2430" />
            <stop offset="100%" stopColor="#090d14" />
          </linearGradient>
          <radialGradient id={`btn-cap-${control.id}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#353e4e" />
            <stop offset="55%" stopColor="#181d26" />
            <stop offset="100%" stopColor="#090c12" />
          </radialGradient>
          <radialGradient id={`btn-cap-lit-${control.id}`} cx="45%" cy="42%" r="65%">
            <stop offset="0%" stopColor={ledColor} stopOpacity="0.42" />
            <stop offset="48%" stopColor="#1e2430" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#090c12" stopOpacity="1" />
          </radialGradient>
          <radialGradient id={`btn-led-${control.id}`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="48%" stopColor={ledColor} stopOpacity="1" />
            <stop offset="100%" stopColor={ledColor} stopOpacity="0.7" />
          </radialGradient>
          <filter id={`btn-led-glow-${control.id}`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer tactile bezel */}
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={`url(#btn-bezel-${control.id})`}
          stroke="#05070b"
          strokeWidth="3.5"
        />

        {/* Recessed socket */}
        <circle cx="50" cy="50" r="39" fill="#070a0f" />

        {/* Tactile push cap */}
        <circle
          cx="50"
          cy="50"
          r="34"
          fill={isOff ? `url(#btn-cap-${control.id})` : `url(#btn-cap-lit-${control.id})`}
          stroke={ledColor}
          strokeOpacity={isOff ? "0.28" : "0.7"}
          strokeWidth={isOff ? "2.5" : "2.8"}
        />

        {/* Inner LED ring */}
        <circle
          cx="50"
          cy="50"
          r="24"
          fill="none"
          stroke={ledColor}
          strokeOpacity={isOff ? "0.2" : "0.62"}
          strokeWidth={isOff ? "2" : "2.5"}
        />

        {/* Center LED dot */}
        <circle
          cx="50"
          cy="50"
          r={isOff ? "11.5" : "13.5"}
          fill={isOff ? "#1a2230" : `url(#btn-led-${control.id})`}
          stroke={isOff ? "#334155" : "none"}
          strokeWidth={isOff ? "1.5" : "0"}
          filter={isOff ? undefined : `url(#btn-led-glow-${control.id})`}
        />
      </svg>

      {/* Frosty mint mode HUD in Patch Studio / Saved Patches */}
      {mode === "patch" && isHudOpen && (
        <div
          className={`button-mode-hud ${
            openHudLeft ? "button-mode-hud--left" : "button-mode-hud--right"
          }`}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="button-mode-hud-header">
            <span className="button-mode-hud-title">{control.name}</span>
            <button
              type="button"
              className="button-mode-hud-close"
              aria-label={`Close ${control.name} options`}
              onClick={(e) => {
                e.stopPropagation();
                onCloseHud?.();
              }}
            >
              &times;
            </button>
          </div>

          <div className="button-mode-hud-list custom-scrollbar">
            {options.map((opt, idx) => {
              const isOptSelected = !isSyntheticOff && opt === activeValue;
              const isOptOff = isButtonOffValue(opt);
              return (
                <button
                  key={`${idx}-${opt}`}
                  type="button"
                  disabled={isLocked || isReadOnly}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isLocked || isReadOnly) return;
                    onSelectOption?.(opt);
                    onCloseHud?.();
                  }}
                  className={`button-mode-hud-item ${
                    isOptOff ? "button-mode-hud-off" : ""
                  } ${isOptSelected ? "selected" : ""} ${
                    isLocked || isReadOnly ? "readonly" : ""
                  }`}
                >
                  <span className="leading-snug break-words">
                    {renderColorizedText(opt)}
                  </span>
                  {isOptSelected && (
                    <i
                      className={`bi bi-check-lg ${
                        isOptOff ? "text-[#94a3b8]" : "text-[#00ffc4]"
                      } ml-2 shrink-0 text-xs font-bold`}
                    />
                  )}
                </button>
              );
            })}
            {showSyntheticOffOption && (
              <button
                type="button"
                disabled={isLocked || isReadOnly}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isLocked || isReadOnly) return;
                  onSelectOption?.(BUTTON_OFF_VALUE);
                  onCloseHud?.();
                }}
                className={`button-mode-hud-item button-mode-hud-off ${
                  isSyntheticOff ? "selected" : ""
                } ${isLocked || isReadOnly ? "readonly" : ""}`}
              >
                <span className="truncate">Off</span>
                {isSyntheticOff && (
                  <i className="bi bi-check-lg text-[#94a3b8] ml-2 shrink-0 text-xs font-bold" />
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "editor" && !isLocked && onResizeMouseDown && (
        <div
          className="knob-resize-handle button-resize-handle"
          title="Drag to Resize Button"
          onMouseDown={(e) => onResizeMouseDown?.(e, control)}
        >
          <svg
            viewBox="0 0 24 24"
            width="100%"
            height="100%"
            className="overflow-visible"
          >
            <filter
              id={`btn-resize-glow-${control.id}`}
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
              <feDropShadow
                dx="0"
                dy="1.5"
                stdDeviation="2"
                floodColor="#000000"
                floodOpacity="0.9"
              />
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="1.5"
                floodColor={BUTTON_EDITOR_ACCENT}
                floodOpacity="0.6"
              />
            </filter>
            <path
              d="M 4 4 L 4 11.5 L 7.5 9.5 L 14.5 16.5 L 12.5 20 L 20 20 L 20 12.5 L 16.5 14.5 L 9.5 7.5 L 11.5 4 Z"
              fill="#080b0f"
              stroke={BUTTON_EDITOR_ACCENT}
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#btn-resize-glow-${control.id})`}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
