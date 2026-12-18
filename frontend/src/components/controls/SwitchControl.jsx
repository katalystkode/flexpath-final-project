import {
  SLIDER_SWITCH_ASPECT,
  getDefaultControlSize,
  resolveSwitchPositions,
  resolveSwitchPositionIndex,
} from "../../utils/moduleCalibrationUtils";

const SWITCH_ORANGE = "#ff6b00";

function getLeverState(positionIndex, totalPositions) {
  if (totalPositions >= 3) {
    if (positionIndex === 0) return "start";
    if (positionIndex === 1) return "center";
    return "end";
  }
  return positionIndex === 0 ? "start" : "end";
}

function LeverSwitchSvg({ jackId, orientation, leverState, isSelected }) {
  const nutGradId = `sw-nut-${jackId}`;
  const batGradId = `sw-bat-${jackId}`;
  const tipGradId = `sw-tip-${jackId}`;
  const isHoriz = orientation === "horizontal";

  // Vertical: start = Up (-90deg from +X, drawn up along -Y), end = Down (+Y)
  // Rotating the bat group -90deg maps Up -> Left (start) and Down -> Right (end)
  const batRotation = isHoriz ? -90 : 0;

  return (
    <svg
      className={`jack-svg switch-jack module-control-svg overflow-visible ${
        isSelected ? "active-control-glow" : ""
      }`}
      data-jack-id={jackId}
      width="100%"
      height="100%"
      viewBox="0 0 70 70"
    >
      <defs>
        <linearGradient id={nutGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="45%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={batGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffc266" />
          <stop offset="30%" stopColor="#ff7300" />
          <stop offset="72%" stopColor="#e04e00" />
          <stop offset="100%" stopColor="#7a2400" />
        </linearGradient>
        <radialGradient id={tipGradId} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff0cc" />
          <stop offset="35%" stopColor="#ff9433" />
          <stop offset="75%" stopColor="#ff6200" />
          <stop offset="100%" stopColor="#8c2d00" />
        </radialGradient>
      </defs>

      <polygon
        points="35,10 56.6,22.5 56.6,47.5 35,60 13.4,47.5 13.4,22.5"
        fill={`url(#${nutGradId})`}
        stroke="#05070a"
        strokeWidth="2.2"
        className="switch-metallic-bezel"
      />
      <circle cx="35" cy="35" r="17" fill="#111827" stroke="#475569" strokeWidth="1.5" />
      <circle
        cx="35"
        cy="35"
        r="12"
        fill="#030508"
        stroke="#1e293b"
        strokeWidth="1.4"
      />

      <g transform={`rotate(${batRotation}, 35, 35)`}>
        {leverState === "center" ? (
          <>
            <circle cx="35" cy="37" r="10.2" fill="rgba(0,0,0,0.8)" />
            <circle
              cx="35"
              cy="35"
              r="9.4"
              fill={`url(#${tipGradId})`}
              stroke="#05070a"
              strokeWidth="1.8"
            />
          </>
        ) : leverState === "start" ? (
          <>
            <path
              d="M 30.5 36 L 27.2 12 C 27.2 6.2 42.8 6.2 42.8 12 L 39.5 36 Z"
              fill="rgba(0,0,0,0.65)"
              transform="translate(0, 2.5)"
            />
            <path
              d="M 30.8 35 L 27.2 11.5 C 27.2 5.8 42.8 5.8 42.8 11.5 L 39.2 35 Z"
              fill={`url(#${batGradId})`}
              stroke="#05070a"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <ellipse
              cx="35"
              cy="11.5"
              rx="6.8"
              ry="4.2"
              fill={`url(#${tipGradId})`}
            />
          </>
        ) : (
          <>
            <path
              d="M 30.5 34 L 27.2 58 C 27.2 63.8 42.8 63.8 42.8 58 L 39.5 34 Z"
              fill="rgba(0,0,0,0.65)"
              transform="translate(0, 2.5)"
            />
            <path
              d="M 30.8 35 L 27.2 58.5 C 27.2 64.2 42.8 64.2 42.8 58.5 L 39.2 35 Z"
              fill={`url(#${batGradId})`}
              stroke="#05070a"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <ellipse
              cx="35"
              cy="58.5"
              rx="6.8"
              ry="4.2"
              fill={`url(#${tipGradId})`}
            />
          </>
        )}
      </g>
    </svg>
  );
}

function SliderSwitchSvg({ jackId, orientation, isEnd, isSelected }) {
  const frameGradId = `sw-sl-frame-${jackId}`;
  const nubGradId = `sw-sl-nub-${jackId}`;
  const nubTopGradId = `sw-sl-top-${jackId}`;
  const isHoriz = orientation === "horizontal";

  if (isHoriz) {
    const nubX = isEnd ? 38 : 8;
    return (
      <svg
        className={`jack-svg switch-jack module-control-svg overflow-visible ${
          isSelected ? "active-control-glow" : ""
        }`}
        data-jack-id={jackId}
        width="100%"
        height="100%"
        viewBox="0 0 72 44"
      >
        <defs>
          <linearGradient id={frameGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={nubGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffb366" />
            <stop offset="30%" stopColor="#ff6b00" />
            <stop offset="78%" stopColor="#cc4400" />
            <stop offset="100%" stopColor="#661f00" />
          </linearGradient>
          <linearGradient id={nubTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffd9b3" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#ff6b00" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#661f00" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        <rect
          x="2"
          y="2"
          width="68"
          height="40"
          rx="7"
          fill={`url(#${frameGradId})`}
          stroke="#64748b"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          className="switch-metallic-bezel"
        />
        <rect
          x="6"
          y="7"
          width="60"
          height="30"
          rx="4"
          fill="#030508"
          stroke="#0f172a"
          strokeWidth="1.2"
        />

        <g transform={`translate(${nubX}, 9)`}>
          <rect x="0" y="2" width="26" height="25" rx="3.5" fill="rgba(0,0,0,0.75)" />
          <rect
            x="0"
            y="0"
            width="26"
            height="26"
            rx="3.5"
            fill={`url(#${nubGradId})`}
            stroke="#ffd9b3"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <rect
            x="2"
            y="2"
            width="22"
            height="22"
            rx="2"
            fill={`url(#${nubTopGradId})`}
          />
          <line x1="8" y1="5.5" x2="8" y2="20.5" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="13" y1="5.5" x2="13" y2="20.5" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="18" y1="5.5" x2="18" y2="20.5" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  const nubY = isEnd ? 38 : 8;
  return (
    <svg
      className={`jack-svg switch-jack module-control-svg overflow-visible ${
        isSelected ? "active-control-glow" : ""
      }`}
      data-jack-id={jackId}
      width="100%"
      height="100%"
      viewBox="0 0 44 72"
    >
      <defs>
        <linearGradient id={frameGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={nubGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffb366" />
          <stop offset="30%" stopColor="#ff6b00" />
          <stop offset="78%" stopColor="#cc4400" />
          <stop offset="100%" stopColor="#661f00" />
        </linearGradient>
        <linearGradient id={nubTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffd9b3" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#ff6b00" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#661f00" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="40"
        height="68"
        rx="7"
        fill={`url(#${frameGradId})`}
        stroke="#64748b"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        className="switch-metallic-bezel"
      />
      <rect
        x="7"
        y="6"
        width="30"
        height="60"
        rx="4"
        fill="#030508"
        stroke="#0f172a"
        strokeWidth="1.2"
      />

      <g transform={`translate(9, ${nubY})`}>
        <rect x="0" y="2" width="26" height="25" rx="3.5" fill="rgba(0,0,0,0.75)" />
        <rect
          x="0"
          y="0"
          width="26"
          height="26"
          rx="3.5"
          fill={`url(#${nubGradId})`}
          stroke="#ffd9b3"
          strokeOpacity="0.7"
          strokeWidth="1"
        />
        <rect
          x="2"
          y="2"
          width="22"
          height="22"
          rx="2"
          fill={`url(#${nubTopGradId})`}
        />
        <line x1="5.5" y1="8" x2="20.5" y2="8" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="5.5" y1="13" x2="20.5" y2="13" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="5.5" y1="18" x2="20.5" y2="18" stroke="#4d1800" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function SwitchControl({
  jack,
  isSelected,
  isLocked,
  isInteractive = true,
  positionIndex = 0,
  cursorClass = "",
  title,
  onClick,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
  onResizeMouseDown,
}) {
  const switchStyle = jack.switchStyle === "slider" ? "slider" : "lever";
  const orientation = jack.orientation === "horizontal" ? "horizontal" : "vertical";
  const positions = resolveSwitchPositions(jack);
  const activeIdx = resolveSwitchPositionIndex(jack, positionIndex);
  const activeLabel = positions[activeIdx];

  const baseSize = Number(jack.size) || getDefaultControlSize("switch");
  const isSlider = switchStyle === "slider";
  const widthUnits =
    isSlider && orientation === "vertical"
      ? baseSize * SLIDER_SWITCH_ASPECT
      : baseSize;
  const heightUnits =
    isSlider && orientation === "horizontal"
      ? baseSize * SLIDER_SWITCH_ASPECT
      : baseSize;

  return (
    <div
      className={`${
        isInteractive ? "jack-wrapper pointer-events-auto" : "pointer-events-none"
      } switch-control switch-control--${switchStyle} ${
        isSelected ? "selected active" : ""
      } ${cursorClass}`}
      data-jack-id={jack.id}
      style={{
        width: `${widthUnits / 16}rem`,
        height: `${heightUnits / 16}rem`,
        left: `${jack.x}%`,
        top: `${jack.y}%`,
      }}
      title={title || `${jack.name}: ${activeLabel}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(jack.id);
      }}
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {isSlider ? (
        <SliderSwitchSvg
          jackId={jack.id}
          orientation={orientation}
          isEnd={activeIdx > 0}
          isSelected={isSelected}
        />
      ) : (
        <LeverSwitchSvg
          jackId={jack.id}
          orientation={orientation}
          leverState={getLeverState(activeIdx, positions.length)}
          isSelected={isSelected}
        />
      )}

      {!isLocked && isInteractive && onResizeMouseDown && (
        <div
          className="knob-resize-handle switch-resize-handle"
          title="Drag to Resize"
          onMouseDown={(e) => onResizeMouseDown?.(e, jack)}
        >
          <svg
            viewBox="0 0 24 24"
            width="100%"
            height="100%"
            className="overflow-visible"
          >
            <filter
              id={`switch-resize-glow-${jack.id}`}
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
                floodColor={SWITCH_ORANGE}
                floodOpacity="0.55"
              />
            </filter>
            <path
              d="M 4 4 L 4 11.5 L 7.5 9.5 L 14.5 16.5 L 12.5 20 L 20 20 L 20 12.5 L 16.5 14.5 L 9.5 7.5 L 11.5 4 Z"
              fill="#080b0f"
              stroke={SWITCH_ORANGE}
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#switch-resize-glow-${jack.id})`}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
