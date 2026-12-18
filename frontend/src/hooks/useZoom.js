import { useState, useCallback, useEffect, useRef } from "react";

const ZOOM_SAVE_DEBOUNCE_MS = 200;
const PINCH_SENSITIVITY = 0.008;
const PINCH_DELTA_THRESHOLD = 50;

// Reads a saved zoom scale from localStorage if it falls within [minScale, maxScale]
function readSavedZoom(storageKey, initialScale, minScale, maxScale) {
  if (!storageKey) return initialScale;
  try {
    const parsed = parseFloat(localStorage.getItem(storageKey));
    if (parsed >= minScale && parsed <= maxScale) return parsed;
  } catch (e) {
    console.error("Error reading zoom from localStorage:", e);
  }
  return initialScale;
}

// Clamps a zoom scale value between minScale and maxScale, rounded to 2 decimals
function clampScale(value, minScale, maxScale) {
  return Math.max(minScale, Math.min(maxScale, Number(value.toFixed(2))));
}

// Manages workspace zoom scale with per-key localStorage persistence, +/- buttons, slider, and Ctrl+wheel
export default function useZoom(
  initialScale = 1.0,
  minScale = 1.0,
  maxScale = 3.0,
  step = 0.1,
  storageKey = "eurorack_workspace_zoom",
) {
  const [zoomState, setZoomState] = useState(() => ({
    key: storageKey,
    scale: readSavedZoom(storageKey, initialScale, minScale, maxScale),
  }));
  const pendingPinchDeltaRef = useRef(0);
  const pinchRafRef = useRef(null);
  const latestZoomRef = useRef({ key: storageKey, scale: zoomState.scale });

  // Synchronously resolve zoomScale during render when storageKey changes
  // so switching patches never paints a single frame at the previous patch's zoom
  let zoomScale = zoomState.scale;
  if (zoomState.key !== storageKey) {
    zoomScale = readSavedZoom(storageKey, initialScale, minScale, maxScale);
    setZoomState({ key: storageKey, scale: zoomScale });
  }
  latestZoomRef.current = { key: storageKey, scale: zoomScale };

  const setZoomScale = useCallback(
    (valOrUpdater) => {
      setZoomState((prev) => {
        const currentScale =
          prev.key === storageKey
            ? prev.scale
            : readSavedZoom(storageKey, initialScale, minScale, maxScale);
        const nextScale =
          typeof valOrUpdater === "function"
            ? valOrUpdater(currentScale)
            : valOrUpdater;
        return { key: storageKey, scale: nextScale };
      });
    },
    [storageKey, initialScale, minScale, maxScale],
  );

  // Debounce localStorage writes so continuous pinch gestures never block the main thread
  useEffect(() => {
    if (!storageKey || zoomState.key !== storageKey) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, String(zoomState.scale));
      } catch (e) {
        console.error("Error saving zoom to localStorage:", e);
      }
    }, ZOOM_SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [zoomState.key, zoomState.scale, storageKey]);

  // Flush the latest zoom and cancel any queued pinch frame on unmount
  useEffect(() => {
    return () => {
      if (pinchRafRef.current !== null) {
        cancelAnimationFrame(pinchRafRef.current);
        pinchRafRef.current = null;
      }
      const { key, scale } = latestZoomRef.current;
      if (key) {
        try {
          localStorage.setItem(key, String(scale));
        } catch (e) {
          console.error("Error saving zoom to localStorage:", e);
        }
      }
    };
  }, []);

  const zoomIn = useCallback(() => {
    setZoomScale((prev) => clampScale(prev + step, minScale, maxScale));
  }, [minScale, maxScale, step, setZoomScale]);

  const zoomOut = useCallback(() => {
    setZoomScale((prev) => clampScale(prev - step, minScale, maxScale));
  }, [minScale, maxScale, step, setZoomScale]);

  const handleSliderChange = useCallback(
    (e) => {
      setZoomScale(parseFloat(e.target.value) / 100);
    },
    [setZoomScale],
  );

  const handleWheel = useCallback(
    (e) => {
      // Only zoom if holding Ctrl/Cmd (standard trackpad pinch and Ctrl+wheel)
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (Math.abs(e.deltaY) >= PINCH_DELTA_THRESHOLD) {
          const delta = e.deltaY < 0 ? step : -step;
          setZoomScale((prev) => clampScale(prev + delta, minScale, maxScale));
          return;
        }

        // Batch rapid trackpad pinch deltas into a single animation frame
        pendingPinchDeltaRef.current += -e.deltaY * PINCH_SENSITIVITY;
        if (pinchRafRef.current === null) {
          pinchRafRef.current = requestAnimationFrame(() => {
            pinchRafRef.current = null;
            const accumulated = pendingPinchDeltaRef.current;
            pendingPinchDeltaRef.current = 0;
            if (accumulated === 0) return;
            setZoomScale((prev) =>
              clampScale(prev + accumulated, minScale, maxScale)
            );
          });
        }
      }
    },
    [minScale, maxScale, step, setZoomScale],
  );

  return {
    zoomScale,
    zoomIn,
    zoomOut,
    handleSliderChange,
    handleWheel,
  };
}
