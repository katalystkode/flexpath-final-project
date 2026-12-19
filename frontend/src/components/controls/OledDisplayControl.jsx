import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_OLED_HEIGHT,
  DEFAULT_OLED_WIDTH,
} from "../../utils/moduleCalibrationUtils";
import { renderColorizedText } from "../../utils/colorUtils";

const OLED_ACCENT = "#00ffc4";

function computeOledFontRem(widthUnits, heightUnits, text, { singleLine = false, isUppercase = false } = {}) {
  const innerW = Math.max(0.8, widthUnits / 16 - 0.5);
  const innerH = Math.max(0.6, heightUnits / 16 - 0.25);
  const trimmed = String(text || "").trim();
  const len = Math.max(1, trimmed.length);
  const words = trimmed.split(/\s+/).filter(Boolean);
  const longestWordLen = words.reduce((max, w) => Math.max(max, w.length), 1);
  const charWidth = isUppercase ? 0.74 : 0.68;

  // Always fit the longest single word on one unbroken line
  const maxForLongestWord = innerW / (longestWordLen * charWidth);

  if (singleLine || words.length <= 1) {
    const byHeight = innerH * (len <= 4 ? 0.78 : 0.62);
    const byLineWidth = innerW / (len * charWidth);
    return Number(
      Math.max(0.28, Math.min(2.4, byHeight, byLineWidth, maxForLongestWord)).toFixed(3)
    );
  }

  const byHeight = innerH * 0.42;
  const byTotalWidth = (innerW * 1.75) / (len * charWidth);
  return Number(
    Math.max(
      0.28,
      Math.min(1.15, byHeight, byTotalWidth, maxForLongestWord)
    ).toFixed(3)
  );
}

export default function OledDisplayControl({
  control,
  mode = "editor",
  value = "",
  isSelected = false,
  isLocked = false,
  cursorClass = "",
  title,
  onClick,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
  onResizeMouseDown,
  onChangeValue,
  onEditingChange,
}) {
  const [isEditingText, setIsEditingText] = useState(false);
  const [originalValue, setOriginalValue] = useState("");
  const inputRef = useRef(null);
  const isEditingRef = useRef(false);
  const onEditingChangeRef = useRef(onEditingChange);

  useEffect(() => {
    onEditingChangeRef.current = onEditingChange;
  }, [onEditingChange]);

  const setEditing = (next) => {
    isEditingRef.current = next;
    setIsEditingText(next);
    onEditingChangeRef.current?.(next);
  };

  const widthUnits = Number(control.width) || DEFAULT_OLED_WIDTH;
  const heightUnits = Number(control.height) || DEFAULT_OLED_HEIGHT;
  const x = typeof control.x === "number" ? control.x : 50;
  const y = typeof control.y === "number" ? control.y : 50;
  const displayText = String(value ?? "").trim();
  const isShowingPlaceholder =
    mode !== "patch" || (!isEditingText && !displayText);
  const activeTextForSizing =
    mode === "patch"
      ? isEditingText
        ? String(value || control.name || "")
        : displayText || control.name || ""
      : control.name || "";
  const fontRem = computeOledFontRem(widthUnits, heightUnits, activeTextForSizing, {
    singleLine: mode === "patch" && isEditingText,
    isUppercase: isShowingPlaceholder,
  });

  useEffect(() => {
    return () => {
      if (isEditingRef.current) {
        onEditingChangeRef.current?.(false);
      }
    };
  }, []);

  useEffect(() => {
    if (isEditingText) {
      const input = inputRef.current;
      if (input) {
        input.focus();
        const len = input.value.length;
        input.setSelectionRange(len, len);
      }
    }
  }, [isEditingText]);

  useEffect(() => {
    if (isLocked && isEditingText) {
      setEditing(false);
    }
  }, [isLocked, isEditingText]);

  const handleClick = (e) => {
    e.stopPropagation();
    if (mode === "patch") {
      onClick?.(control.id);
      if (!isLocked && !isEditingText) {
        setOriginalValue(String(value ?? ""));
        setEditing(true);
      }
      return;
    }
    onClick?.(control.id);
  };

  return (
    <div
      className={`jack-wrapper pointer-events-auto oled-display-control ${
        mode === "patch" ? "oled-display-control--patch" : ""
      } ${isSelected || isEditingText ? "selected active" : ""} ${cursorClass}`}
      data-jack-id={control.id}
      style={{
        width: `${widthUnits / 16}rem`,
        height: `${heightUnits / 16}rem`,
        left: `${x}%`,
        top: `${y}%`,
      }}
      title={
        title ||
        (mode === "patch"
          ? isLocked
            ? `${control.name}: ${displayText || "—"}`
            : `${control.name}: ${displayText || "Click to enter value"}`
          : `${control.name} (OLED)`)
      }
      onClick={handleClick}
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
      <div
        className="oled-display-screen"
        style={{ fontSize: `${fontRem}rem` }}
      >
        {mode === "patch" && isEditingText ? (
          <input
            ref={inputRef}
            type="text"
            value={value ?? ""}
            placeholder={control.name}
            onChange={(e) => onChangeValue?.(e.target.value)}
            onFocus={() => onEditingChangeRef.current?.(true)}
            onBlur={() => setEditing(false)}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onDragStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                setEditing(false);
              } else if (e.key === "Escape") {
                onChangeValue?.(originalValue);
                setEditing(false);
              }
            }}
            className="oled-display-input"
            aria-label={control.name}
            autoComplete="off"
          />
        ) : mode === "patch" ? (
          displayText ? (
            <span className="oled-display-text">
              {renderColorizedText(displayText)}
            </span>
          ) : (
            <span className="oled-display-placeholder">{control.name}</span>
          )
        ) : (
          <span className="oled-display-placeholder">{control.name}</span>
        )}
      </div>

      {mode === "editor" && !isLocked && onResizeMouseDown && (
        <div
          className="knob-resize-handle oled-resize-handle"
          title="Drag to Resize Width & Height"
          onMouseDown={(e) => onResizeMouseDown?.(e, control)}
        >
          <svg
            viewBox="0 0 24 24"
            width="100%"
            height="100%"
            className="overflow-visible"
          >
            <filter
              id={`oled-resize-glow-${control.id}`}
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
                floodColor={OLED_ACCENT}
                floodOpacity="0.6"
              />
            </filter>
            <path
              d="M 4 4 L 4 11.5 L 7.5 9.5 L 14.5 16.5 L 12.5 20 L 20 20 L 20 12.5 L 16.5 14.5 L 9.5 7.5 L 11.5 4 Z"
              fill="#080b0f"
              stroke={OLED_ACCENT}
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#oled-resize-glow-${control.id})`}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
