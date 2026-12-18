import { useState, useEffect, useCallback } from "react";

// Resolves a sensible default rotary diameter (16 units = 1rem) when converting a jack into a knob or attenuator
function resolveRotarySize(existingItem, nextType) {
  const isAtten = nextType === "attenuator";
  if (existingItem?.type === nextType && typeof existingItem.size === "number") {
    return existingItem.size;
  }
  const storageKey = isAtten ? "last_attenuator_size" : "last_knob_size";
  const fallback = isAtten ? 32 : 96;
  try {
    const stored = Number(localStorage.getItem(storageKey));
    if (stored && !Number.isNaN(stored)) {
      return !isAtten && stored < 64 ? 96 : stored;
    }
  } catch (e) {
    console.error("Failed to read recent control size from localStorage:", e);
  }
  return fallback;
}

// Manages inline sidebar card editing state, type/signal toggling, and Tab save-and-next navigation
export default function useInlineControlEdit({
  activeModule,
  isLocked = false,
  orderedEditableItems = [],
  commitCalibration,
  selectControl,
}) {
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState("");
  const [draftType, setDraftType] = useState("input");
  const [draftSignal, setDraftSignal] = useState("cv");

  // Exit inline editing whenever the selected module changes or calibration gets locked
  useEffect(() => {
    setEditingId(null);
  }, [activeModule?.instanceId, isLocked]);

  const startEditing = useCallback(
    (item) => {
      if (!item || item.type === "custom" || isLocked) return;
      setEditingId(item.id);
      setDraftName(item.name || "");
      setDraftType(item.type || "input");
      setDraftSignal(
        item.signalType === "audio" || item.signalType === "both"
          ? item.signalType
          : "cv"
      );
      selectControl?.(item.id);
    },
    [isLocked, selectControl]
  );

  const cancelEditing = useCallback(() => {
    setEditingId(null);
  }, []);

  // Commits the edited control and optionally advances inline editing to the next (+1) or previous (-1) control
  const saveEditing = useCallback(
    (stepDirection = 0) => {
      if (!editingId || !activeModule) return;
      const jacks = activeModule.calibration?.jacks || [];
      const currentItem = jacks.find((j) => j.id === editingId);
      if (!currentItem) {
        setEditingId(null);
        return;
      }

      let nextTarget = null;
      if (stepDirection !== 0 && orderedEditableItems.length > 1) {
        const idx = orderedEditableItems.findIndex((i) => i.id === editingId);
        if (idx !== -1) {
          const nextIdx =
            (idx + stepDirection + orderedEditableItems.length) %
            orderedEditableItems.length;
          nextTarget = orderedEditableItems[nextIdx];
        }
      }

      const trimmedName = draftName.trim() || currentItem.name || "Control";
      const isRotary = draftType === "knob" || draftType === "attenuator";
      const nextSignal = isRotary ? "param" : draftSignal;
      const nextSize = isRotary ? resolveRotarySize(currentItem, draftType) : "2.625rem";

      const didChange =
        trimmedName !== currentItem.name ||
        draftType !== currentItem.type ||
        nextSignal !== currentItem.signalType ||
        nextSize !== currentItem.size;

      if (didChange) {
        const updatedJacks = jacks.map((j) =>
          j.id === editingId
            ? {
                ...j,
                name: trimmedName,
                type: draftType,
                signalType: nextSignal,
                size: nextSize,
              }
            : j
        );

        commitCalibration({
          ...activeModule.calibration,
          jacks: updatedJacks,
        });
      }

      if (nextTarget && nextTarget.id !== editingId) {
        startEditing(nextTarget);
      } else {
        setEditingId(null);
      }
    },
    [
      editingId,
      activeModule,
      orderedEditableItems,
      draftName,
      draftType,
      draftSignal,
      commitCalibration,
      startEditing,
    ]
  );

  return {
    editingId,
    draftName,
    setDraftName,
    draftType,
    setDraftType,
    draftSignal,
    setDraftSignal,
    startEditing,
    cancelEditing,
    saveEditing,
  };
}
