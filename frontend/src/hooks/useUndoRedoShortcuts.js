import { useEffect } from "react";

// Binds Ctrl/Cmd+Z (Undo) and Ctrl+Y / Ctrl+Shift+Z (Redo) globally, ignoring active text inputs
export default function useUndoRedoShortcuts({ undoAction, redoAction, canUndo, canRedo }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.matches?.("input, textarea, select") || e.target.isContentEditable) return;
      if (!(e.ctrlKey || e.metaKey)) return;

      const key = e.key.toLowerCase();
      const isRedo = key === "y" || (key === "z" && e.shiftKey);
      const isUndo = key === "z" && !e.shiftKey;
      if (!isRedo && !isUndo) return;

      e.preventDefault();
      if (isRedo && canRedo) redoAction();
      if (isUndo && canUndo) undoAction();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undoAction, redoAction, canUndo, canRedo]);
}
