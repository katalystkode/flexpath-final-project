import { useState, useEffect, useRef, useCallback } from "react";
import { ROW_CAPACITY_HP, getModuleU } from "../utils/patchLayoutUtils";
import useModuleKeyboardNudge from "./useModuleKeyboardNudge";

// 1x1 transparent image to suppress the browser's default blown-up native drag ghost
const EMPTY_DRAG_IMAGE = typeof window !== "undefined" ? new Image() : null;
if (EMPTY_DRAG_IMAGE) {
  EMPTY_DRAG_IMAGE.src =
    "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
}

const INITIAL_DROP_INTENT = {
  position: "horizontal",
  targetRow: null,
  targetHp: null,
  targetModuleId: null,
};

const ROW_CREATE_POSITIONS = new Set(["row-above", "row-below", "new-row-bottom", "below"]);

// Manages module image drag-and-drop, 1 HP grid snapping, collision resolution, and 1U/3U row creation
export default function usePatchDragAndDrop({
  patchRack = [],
  reorderPatchRack,
  moveModuleHp,
  isLocked = false,
  selectedModuleId = null,
  setSelectedModuleId,
  setSelectedConnectionId,
  caseHp = ROW_CAPACITY_HP,
}) {
  const [draggedId, setDraggedId] = useState(null);
  const [grabOffsetHp, setGrabOffsetHp] = useState(0);
  const [dropIntent, setDropIntent] = useState(INITIAL_DROP_INTENT);

  const dropIntentRef = useRef(INITIAL_DROP_INTENT);
  const dropCommittedRef = useRef(false);

  // Updates drop preview state only when the target row, HP slot, or drop mode actually changes
  const updateDropIntent = useCallback(
    (position, targetRow = null, targetHp = null, targetModuleId = null) => {
      const prev = dropIntentRef.current;
      if (
        prev.position === position &&
        prev.targetRow === targetRow &&
        prev.targetHp === targetHp &&
        prev.targetModuleId === targetModuleId
      ) {
        return;
      }
      const next = { position, targetRow, targetHp, targetModuleId };
      dropIntentRef.current = next;
      setDropIntent(next);
    },
    []
  );

  useModuleKeyboardNudge({ patchRack, selectedModuleId, isLocked, moveModuleHp, caseHp });

  // Deselects active module and cable when clicking empty background space on the Patch Studio canvas
  const handleWorkspaceClick = (e) => {
    if (
      !e.target.closest(
        ".patch-cable-group, .rack-module-card, .jack-wrapper, button, input, select"
      )
    ) {
      setSelectedConnectionId?.(null);
      setSelectedModuleId?.(null);
    }
  };

  useEffect(() => {
    return () => {
      document.body.classList.remove("dragging-module");
    };
  }, []);

  const draggedMod = draggedId
    ? patchRack.find((m) => String(m.instanceId) === String(draggedId))
    : null;
  const draggedModHp = draggedMod ? Number(draggedMod.hp) || 10 : 10;
  const draggedModU = draggedMod ? getModuleU(draggedMod) : 3;

  // Resets active drag state and restores default body cursor styles
  const clearDragState = useCallback(() => {
    document.body.classList.remove("dragging-module");
    setDraggedId(null);
    setGrabOffsetHp(0);
    dropIntentRef.current = INITIAL_DROP_INTENT;
    setDropIntent(INITIAL_DROP_INTENT);
  }, []);

  // Dispatches the resolved drop intent to reorderPatchRack once per drag gesture
  const commitDropIntent = useCallback(
    (intent = dropIntentRef.current) => {
      if (isLocked || !draggedId || dropCommittedRef.current) return false;
      const { position, targetRow, targetHp, targetModuleId } = intent;

      let args = null;
      if (position === "below" && targetModuleId) {
        args = [draggedId, targetModuleId, "below"];
      } else if ((position === "row-above" || position === "row-below") && targetRow !== null) {
        args = [draggedId, null, position, targetRow];
      } else if (position === "new-row-bottom") {
        args = [draggedId, null, "new-row-bottom"];
      } else if (position === "horizontal" && targetRow !== null && targetHp !== null) {
        args = [draggedId, null, "move-hp", targetRow, targetHp];
      }

      if (!args) return false;
      dropCommittedRef.current = true;
      reorderPatchRack?.(...args);
      return true;
    },
    [isLocked, draggedId, reorderPatchRack]
  );

  // Global window dragover & drop listeners so users can drag and mouse-up
  // ABOVE the top row (outside the rack component) to create a new 1U or 3U row up top
  useEffect(() => {
    if (!draggedId || isLocked) return;

    const allowDrop = (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    };

    const handleWindowDragOver = (e) => {
      if (e.target?.closest?.("[id^='patch-modules-container-']")) return;

      const firstCanvasEl = document.getElementById("patch-modules-container-0");
      if (firstCanvasEl && e.clientY <= firstCanvasEl.getBoundingClientRect().top + 8) {
        allowDrop(e);
        updateDropIntent("row-above", 0, null, null);
        return;
      }

      const caseEl = document.getElementById("patch-rack-case");
      if (caseEl && e.clientY >= caseEl.getBoundingClientRect().bottom - 8) {
        allowDrop(e);
        updateDropIntent("new-row-bottom", null, null, null);
        return;
      }

      if (ROW_CREATE_POSITIONS.has(dropIntentRef.current.position)) {
        allowDrop(e);
      }
    };

    const handleWindowDrop = (e) => {
      if (dropCommittedRef.current) return;
      e.preventDefault();
      commitDropIntent();
      clearDragState();
    };

    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("drop", handleWindowDrop);
    return () => {
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("drop", handleWindowDrop);
    };
  }, [draggedId, isLocked, updateDropIntent, commitDropIntent, clearDragState]);

  // Captures the grabbed HP offset inside the module and suppresses the browser's default drag ghost
  const handleDragStart = (e, module) => {
    if (isLocked) {
      e.preventDefault();
      return;
    }
    dropCommittedRef.current = false;
    setDraggedId(module.instanceId);
    document.body.classList.add("dragging-module");

    const rect = e.currentTarget.getBoundingClientRect();
    const modHp = Number(module.hp) || 10;
    const hpWidthInMod = rect.width / modHp || 1;
    setGrabOffsetHp(Math.floor((e.clientX - rect.left) / hpWidthInMod));

    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(module.instanceId));
    if (e.dataTransfer.setDragImage && EMPTY_DRAG_IMAGE) {
      e.dataTransfer.setDragImage(EMPTY_DRAG_IMAGE, 0, 0);
    }
  };

  // Computes real-time 1 HP snap coordinates or row-creation intent while dragging over a rack row
  const handleRowDragOver = (e, rowIndex) => {
    if (isLocked || !draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    const rect = e.currentTarget.getBoundingClientRect();
    const hpWidthInRow = rect.width / caseHp;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const allModulesInRow = patchRack.filter((m) => (m.row ?? 0) === rowIndex);
    const rowU = allModulesInRow.length > 0 ? getModuleU(allModulesInRow[0]) : draggedModU;

    if (rowU !== draggedModU) {
      updateDropIntent(mouseY < rect.height * 0.5 ? "row-above" : "row-below", rowIndex, null, null);
      return;
    }

    const otherModulesInRow = allModulesInRow.filter(
      (m) => String(m.instanceId) !== String(draggedId)
    );

    if (rowIndex === 0 && otherModulesInRow.length > 0 && mouseY < 14) {
      updateDropIntent("row-above", 0, null, null);
      return;
    }

    const hoveredMod = otherModulesInRow.find((m) => {
      const startX = (m.hpPosition ?? 0) * hpWidthInRow;
      return mouseX >= startX && mouseX <= startX + (Number(m.hp) || 10) * hpWidthInRow;
    });

    if (hoveredMod && mouseY > rect.height * 0.65) {
      updateDropIntent("below", rowIndex, null, hoveredMod.instanceId);
      return;
    }

    const rawTargetHp = Math.round(mouseX / hpWidthInRow) - (grabOffsetHp || 0);
    const clampedHp = Math.max(0, Math.min(caseHp - draggedModHp, rawTargetHp));

    const hasOverlap = otherModulesInRow.some((other) => {
      const otherStart = other.hpPosition ?? 0;
      const otherEnd = otherStart + (Number(other.hp) || 10);
      return clampedHp < otherEnd && clampedHp + draggedModHp > otherStart;
    });

    let resolvedHp = clampedHp;
    if (hasOverlap && hoveredMod) {
      const modStartX = (hoveredMod.hpPosition ?? 0) * hpWidthInRow;
      const modWidthX = (Number(hoveredMod.hp) || 10) * hpWidthInRow;
      const isLeftHalf = mouseX < modStartX + modWidthX / 2;
      const insertHp = isLeftHalf
        ? hoveredMod.hpPosition ?? 0
        : (hoveredMod.hpPosition ?? 0) + (Number(hoveredMod.hp) || 10);
      resolvedHp = Math.max(0, Math.min(caseHp - draggedModHp, insertHp));
    }

    updateDropIntent("horizontal", rowIndex, resolvedHp, null);
  };

  const handleRowDrop = (e, rowIndex) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLocked && draggedId) {
      commitDropIntent({
        ...dropIntentRef.current,
        targetRow: dropIntentRef.current.targetRow ?? rowIndex,
      });
    }
    clearDragState();
  };

  const handleBottomRowDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLocked && draggedId) {
      commitDropIntent({ ...INITIAL_DROP_INTENT, position: "new-row-bottom" });
    }
    clearDragState();
  };

  const handleDragEnd = () => {
    if (
      !dropCommittedRef.current &&
      ROW_CREATE_POSITIONS.has(dropIntentRef.current.position) &&
      dropIntentRef.current.position !== "below"
    ) {
      commitDropIntent();
    }
    clearDragState();
  };

  return {
    draggedId,
    draggedModHp,
    draggedModU,
    dropTargetRow: dropIntent.targetRow,
    dropTargetHp: dropIntent.targetHp,
    dropPosition: dropIntent.position,
    dropTargetModuleId: dropIntent.targetModuleId,
    handleDragStart,
    handleRowDragOver,
    handleRowDrop,
    handleBottomRowDrop,
    handleDragEnd,
    handleWorkspaceClick,
  };
}
