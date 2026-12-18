import { useState, useEffect, useCallback } from "react";
import { resolveRecentControlSize } from "../utils/moduleCalibrationUtils";

// Manages inline sidebar card editing state, type/signal/orientation toggling, and Tab save-and-next navigation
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
  const [draftRotation, setDraftRotation] = useState(0);

  // Exit inline editing whenever the selected module changes or calibration gets locked
  useEffect(() => {
    setEditingId(null);
  }, [activeModule?.instanceId, isLocked]);

  const startEditing = useCallback(
    (item) => {
      if (!item || item.type === "custom" || item.type === "switch" || isLocked) return;
      setEditingId(item.id);
      setDraftName(item.name || "");
      setDraftType(item.type || "input");
      setDraftSignal(
        item.signalType === "audio" || item.signalType === "both"
          ? item.signalType
          : "cv"
      );
      setDraftRotation(typeof item.rotation === "number" ? item.rotation : 0);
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
      const isFader = draftType === "fader";
      const nextSignal = isRotary || isFader ? "param" : draftSignal;
      const nextSize =
        isRotary || isFader
          ? resolveRecentControlSize(
              draftType,
              jacks,
              currentItem,
              isFader
                ? {
                    module: activeModule,
                    rotation: draftRotation,
                    x: currentItem.x,
                    y: currentItem.y,
                  }
                : null
            )
          : "2.625rem";
      const prevRotation =
        typeof currentItem.rotation === "number" ? currentItem.rotation : 0;

      const didChange =
        trimmedName !== currentItem.name ||
        draftType !== currentItem.type ||
        nextSignal !== currentItem.signalType ||
        nextSize !== currentItem.size ||
        (isFader && draftRotation !== prevRotation);

      if (didChange) {
        const updatedJacks = jacks.map((j) => {
          if (j.id !== editingId) return j;
          const updated = {
            ...j,
            name: trimmedName,
            type: draftType,
            signalType: nextSignal,
            size: nextSize,
          };
          if (isFader) {
            updated.rotation = draftRotation;
          } else {
            delete updated.rotation;
          }
          return updated;
        });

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
      draftRotation,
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
    draftRotation,
    setDraftRotation,
    startEditing,
    cancelEditing,
    saveEditing,
  };
}
