import { useState, useCallback } from "react";

const MAX_HISTORY = 30;

// Appends a JSON snapshot to a history stack, skipping consecutive duplicates and capping its size
const pushSnapshot = (stack, json) =>
  stack[stack.length - 1] === json ? stack : [...stack, json].slice(-MAX_HISTORY);

// Combined undo/redo state machine: one pure state object holds present + past + future (JSON snapshots)
export default function useUndoRedo(initialPresent) {
  const [history, setHistory] = useState({ present: initialPresent, past: [], future: [] });

  // Set a new state and optionally save the old state to the undo history
  const set = useCallback((newPresent, recordHistory = true) => {
    setHistory((h) => {
      const next = typeof newPresent === "function" ? newPresent(h.present) : newPresent;

      // Unrecorded updates (e.g. continuous mousemove ticks during drag) skip history entirely
      if (!recordHistory) return { ...h, present: next };

      const currentJson = JSON.stringify(h.present);
      if (currentJson === JSON.stringify(next)) return h;

      return { present: next, past: pushSnapshot(h.past, currentJson), future: [] };
    });
  }, []);

  // Commit an explicit snapshot into the undo history (e.g. state before drag/resize began)
  const commitSnapshot = useCallback((snapshot) => {
    if (!snapshot) return;
    setHistory((h) => ({ ...h, past: pushSnapshot(h.past, JSON.stringify(snapshot)), future: [] }));
  }, []);

  // Resets present state and clears both undo and redo stacks
  const reset = useCallback((newPresent) => {
    setHistory({ present: newPresent, past: [], future: [] });
  }, []);

  const undo = useCallback(() => {
    setHistory(({ present, past, future }) =>
      past.length === 0
        ? { present, past, future }
        : {
            present: JSON.parse(past[past.length - 1]),
            past: past.slice(0, -1),
            future: [...future, JSON.stringify(present)],
          }
    );
  }, []);

  const redo = useCallback(() => {
    setHistory(({ present, past, future }) =>
      future.length === 0
        ? { present, past, future }
        : {
            present: JSON.parse(future[future.length - 1]),
            past: [...past, JSON.stringify(present)],
            future: future.slice(0, -1),
          }
    );
  }, []);

  return {
    state: history.present,
    setState: set,
    commitSnapshot,
    reset,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
