import { useState } from "react";

const HELPER_SESSION_KEY = "eurorack_rack_helper_collapsed";
const MOD_KEY_LABEL = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "CTRL";

function readInitialCollapsed() {
  try {
    return sessionStorage.getItem(HELPER_SESSION_KEY) === "true";
  } catch (e) {
    console.error("Failed to read helper state from sessionStorage:", e);
    return false;
  }
}

export default function ControlShortcutHelper() {
  const [isCollapsed, setIsCollapsed] = useState(readInitialCollapsed);
  const [justCollapsed, setJustCollapsed] = useState(false);

  const setCollapsedState = (next) => {
    setIsCollapsed(next);
    setJustCollapsed(next);
    try {
      sessionStorage.setItem(HELPER_SESSION_KEY, String(next));
    } catch (e) {
      console.error("Failed to save helper state to sessionStorage:", e);
    }
  };

  return (
    <div
      className={`rack-controls-helper ${
        isCollapsed ? "rack-controls-helper--collapsed" : ""
      } ${justCollapsed ? "rack-controls-helper--pulse" : ""}`}
    >
      <button
        type="button"
        onClick={() => setCollapsedState(false)}
        title="Show Control Shortcuts"
        aria-label="Show Control Shortcuts"
        tabIndex={isCollapsed ? 0 : -1}
        className="rack-helper-expand-btn"
      >
        ?
      </button>

      <div className="rack-helper-content" aria-hidden={isCollapsed}>
        <div className="rack-helper-row">
          <span className="rack-helper-highlight">Drag &amp; drop</span>
          <span>controls</span>
        </div>

        <div className="rack-helper-row">
          <kbd className="rack-helper-kbd">&larr; &uarr; &darr; &rarr;</kbd>
          <span className="rack-helper-action">Nudge</span>
        </div>

        <div className="rack-helper-row">
          <kbd className="rack-helper-kbd rack-helper-kbd--accent">SHIFT</kbd>
          <span>+</span>
          <kbd className="rack-helper-kbd">&larr; &uarr; &darr; &rarr;</kbd>
          <span className="rack-helper-action">2x</span>
        </div>

        <div className="rack-helper-row">
          <kbd className="rack-helper-kbd rack-helper-kbd--accent">{MOD_KEY_LABEL}</kbd>
          <span>+</span>
          <kbd className="rack-helper-kbd">Z</kbd>
          <span className="rack-helper-action">Undo</span>
        </div>

        <div className="rack-helper-row">
          <kbd className="rack-helper-kbd rack-helper-kbd--accent">{MOD_KEY_LABEL}</kbd>
          <span>+</span>
          <kbd className="rack-helper-kbd">Y</kbd>
          <span className="rack-helper-action">Redo</span>
        </div>

        <div className="rack-helper-row">
          <kbd className="rack-helper-kbd">DELETE</kbd>
          <span>/</span>
          <kbd className="rack-helper-kbd">&#9003;</kbd>
          <span className="rack-helper-action">Control</span>
        </div>

        <button
          type="button"
          onClick={() => setCollapsedState(true)}
          title="Minimize Shortcuts"
          aria-label="Minimize Shortcuts"
          tabIndex={isCollapsed ? -1 : 0}
          className="rack-helper-minimize-btn"
        >
          <span className="rack-helper-bar-half rack-helper-bar-half--left" />
          <span className="rack-helper-bar-half rack-helper-bar-half--right" />
        </button>
      </div>
    </div>
  );
}
