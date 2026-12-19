import { useState, useEffect, useMemo } from "react";
import useLocalStorage from "./useLocalStorage";
import useUndoRedo from "./useUndoRedo";
import { getStorageKey } from "../services/authService";
import {
  CASE_SIZES,
  DEFAULT_CASE_HP,
  generateSlugId,
  reorderPatchModules,
  moveModuleByHp,
  normalizeRows,
  placeNewModuleInRack,
} from "../utils/patchLayoutUtils";

// Reads the saved Eurorack case width (48/60/84/104 HP) from localStorage, falling back to 48 HP
function readSavedCaseHp(caseHpKey) {
  try {
    const parsed = parseInt(localStorage.getItem(caseHpKey), 10);
    return CASE_SIZES.includes(parsed) ? parsed : DEFAULT_CASE_HP;
  } catch (e) {
    console.error("Error reading case HP from localStorage:", e);
    return DEFAULT_CASE_HP;
  }
}

// Restores any unsaved work-in-progress Patch Studio modules and cables from localStorage on mount
function readInitialPatchState(caseHpKey, patchRackKey, connectionsKey) {
  const initialHp = readSavedCaseHp(caseHpKey);
  let initialRack = [];
  let initialConnections = [];
  try {
    const saved = localStorage.getItem(patchRackKey);
    if (saved) initialRack = normalizeRows(JSON.parse(saved), initialHp);
  } catch (e) {
    console.error("Error reading patch rack from localStorage:", e);
  }
  try {
    const saved = localStorage.getItem(connectionsKey);
    if (saved) initialConnections = JSON.parse(saved);
  } catch (e) {
    console.error("Error reading patch connections from localStorage:", e);
  }
  return { patchRack: initialRack, connections: initialConnections };
}

// Manages Patch Studio workspace state: placed modules, cables, locks, case HP sizing, and undo/redo history
export function usePatchStudio(username) {
  const caseHpKey = getStorageKey("eurorack_case_hp", username);
  const connectionsLockKey = getStorageKey("eurorack_connections_locked", username);
  const patchMetaKey = getStorageKey("eurorack_current_patch_meta", username);
  const patchRackKey = getStorageKey("eurorack_patch_rack", username);
  const connectionsKey = getStorageKey("eurorack_patch_connections", username);

  const [caseHp, setCaseHpState] = useState(() => readSavedCaseHp(caseHpKey));

  const [isLocked, setIsLocked] = useState(false);
  const [isConnectionsLocked, setIsConnectionsLocked] = useLocalStorage(connectionsLockKey, false);
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState(null);
  const [focusedControlTarget, setFocusedControlTarget] = useState(null);
  const [activeOledKey, setActiveOledKey] = useState(null);
  const [activeDropdownKey, setActiveDropdownKey] = useState(null);
  const [currentPatchMeta, setCurrentPatchMeta] = useLocalStorage(patchMetaKey, { name: "", bpm: "" });

  const initialPresent = useMemo(
    () => readInitialPatchState(caseHpKey, patchRackKey, connectionsKey),
    [caseHpKey, patchRackKey, connectionsKey]
  );

  // Core Undo/Redo state machine for the combined patch rack & connections
  const {
    state: patchState,
    setState: setPatchState,
    commitSnapshot,
    undo: undoAction,
    redo: redoAction,
    canUndo,
    canRedo,
  } = useUndoRedo(initialPresent);

  const { patchRack, connections } = patchState;

  // Sync patchRack and connections changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(patchRackKey, JSON.stringify(patchRack));
    } catch (e) {
      console.error("Failed to save patch rack:", e);
    }
  }, [patchRack, patchRackKey]);

  useEffect(() => {
    try {
      localStorage.setItem(connectionsKey, JSON.stringify(connections));
    } catch (e) {
      console.error("Failed to save patch connections:", e);
    }
  }, [connections, connectionsKey]);

  // Direct patch rack setter with optional undo recording
  const setPatchRack = (updater, recordHistory = true) => {
    setPatchState((prev) => ({
      ...prev,
      patchRack: typeof updater === "function" ? updater(prev.patchRack) : updater,
    }), recordHistory);
  };

  // Direct connections setter with optional undo recording
  const setConnections = (updater, recordHistory = true) => {
    setPatchState((prev) => ({
      ...prev,
      connections: typeof updater === "function" ? updater(prev.connections) : updater,
    }), recordHistory);
  };

  // Change Eurorack case width capacity and reflow placed modules to avoid edge overflow
  const setCaseHp = (newHp) => {
    const val = Number(newHp);
    if (!CASE_SIZES.includes(val)) return;
    setCaseHpState(val);
    try {
      localStorage.setItem(caseHpKey, String(val));
    } catch (e) {
      console.error("Failed to save case HP:", e);
    }
    setPatchRack((prev) => normalizeRows(prev, val));
  };

  // Add module into next available open slot in patch rack (creates 1U row above 3U row on first 1U module)
  const addModuleToPatchRack = (module) => {
    if (isLocked) return;
    setPatchState((prev) => {
      if (prev.patchRack.some((m) => String(m.instanceId) === String(module.instanceId))) return prev;
      return { ...prev, patchRack: placeNewModuleInRack(prev.patchRack, module, caseHp) };
    });
  };

  // Guarded module removal with cascading cable removal (atomic in undo history!)
  const removeModuleFromPatchRack = (instanceId) => {
    if (isLocked) return;
    setPatchState((prev) => ({
      patchRack: prev.patchRack.filter((m) => String(m.instanceId) !== String(instanceId)),
      connections: prev.connections.filter(
        (c) => String(c.fromModuleInstanceId) !== String(instanceId) && String(c.toModuleInstanceId) !== String(instanceId)
      ),
    }));
    if (selectedModuleId === instanceId) setSelectedModuleId(null);
  };

  // Reorder / move modules in patch rack (across & within rows)
  const reorderPatchRack = (draggedInstanceId, targetInstanceId, position = "move-hp", targetRow = null, targetHp = null) => {
    if (isLocked || !draggedInstanceId) return;
    setPatchState((prev) => ({
      ...prev,
      patchRack: reorderPatchModules(prev.patchRack, draggedInstanceId, targetInstanceId, position, targetRow, targetHp, caseHp),
    }));
  };

  // Direct horizontal move in 1 HP increments with collision guard
  const moveModuleHp = (instanceId, targetRow, targetHp) => {
    if (isLocked) return;
    setPatchState((prev) => ({
      ...prev,
      patchRack: moveModuleByHp(prev.patchRack, instanceId, targetRow, targetHp, caseHp),
    }));
  };

  // Shared helper to update nested per-module key/value map fields (knobValues or customValues)
  const updateModuleMapField = (instanceId, fieldName, key, val, recordHistory = true) => {
    setPatchState((prev) => ({
      ...prev,
      patchRack: prev.patchRack.map((mod) =>
        String(mod.instanceId) === String(instanceId)
          ? { ...mod, [fieldName]: { ...(mod[fieldName] || {}), [key]: val } }
          : mod
      ),
    }), recordHistory);
  };

  // Update knob rotation angle (-180 to 180 deg) on a placed module instance
  const updateKnobValue = (instanceId, knobId, angle, recordHistory = true) => {
    if (isConnectionsLocked) return;
    updateModuleMapField(instanceId, "knobValues", knobId, angle, recordHistory);
  };

  // Update custom control value (mode, dropdown option, or notes) on a placed module instance
  const updateCustomValue = (instanceId, controlId, value, recordHistory = true) => {
    updateModuleMapField(instanceId, "customValues", controlId, value, recordHistory);
  };

  // Add new patch cable connection
  const addConnection = (connection) => {
    if (isLocked || isConnectionsLocked) return null;
    const newConnection = {
      id: connection.id || generateSlugId("cable", "conn"),
      color: connection.color || "#00ffc4",
      ...connection,
    };
    setPatchState((prev) => ({ ...prev, connections: [...prev.connections, newConnection] }));
    return newConnection;
  };

  // Update existing connection by ID
  const updateConnection = (updatedConnection) => {
    if (isLocked || isConnectionsLocked) return;
    setPatchState((prev) => ({
      ...prev,
      connections: prev.connections.map((c) => (c.id === updatedConnection.id ? { ...c, ...updatedConnection } : c)),
    }));
  };

  // Remove connection by ID
  const removeConnection = (connectionId) => {
    if (isLocked || isConnectionsLocked) return;
    setPatchState((prev) => ({
      ...prev,
      connections: prev.connections.filter((c) => c.id !== connectionId),
    }));
    if (selectedConnectionId === connectionId) setSelectedConnectionId(null);
  };

  // Reorder connections in the sidebar list (supports Undo/Redo)
  const reorderConnections = (sourceId, targetId, position = "before") => {
    if (isConnectionsLocked || !sourceId || !targetId || sourceId === targetId) {
      return;
    }
    setPatchState((prev) => {
      const list = prev.connections;
      const sourceIdx = list.findIndex((c) => c.id === sourceId);
      const targetIdx = list.findIndex((c) => c.id === targetId);
      if (sourceIdx === -1 || targetIdx === -1) return prev;

      const next = [...list];
      const [moved] = next.splice(sourceIdx, 1);
      const adjustedTargetIdx = next.findIndex((c) => c.id === targetId);
      const insertIdx =
        position === "after" ? adjustedTargetIdx + 1 : adjustedTargetIdx;

      if (insertIdx === sourceIdx) return prev;
      next.splice(insertIdx, 0, moved);
      return { ...prev, connections: next };
    });
  };

  const focusSidebarControl = (selector) => {
    setSelectedConnectionId(null);
    if (!selector) setActiveDropdownKey(null);
    setFocusedControlTarget(selector ? { selector, ts: Date.now() } : null);
  };

  // Start fresh new patch project with blank rack and workspace
  const startNewPatch = (meta = { name: "", bpm: "", notes: "" }) => {
    setPatchState({ patchRack: [], connections: [] });
    setCurrentPatchMeta({ name: "", bpm: "", notes: "", ...meta });
    setIsLocked(false);
    setSelectedModuleId(null);
    setSelectedConnectionId(null);
    setFocusedControlTarget(null);
    setActiveOledKey(null);
    setActiveDropdownKey(null);
  };

  // Clear entire patch (both modules and connections) when unlocked
  const clearPatch = () => {
    if (!isLocked) startNewPatch();
  };

  return {
    caseHp, setCaseHp,
    patchRack, setPatchRack,
    addModuleToPatchRack, removeModuleFromPatchRack,
    reorderPatchRack, moveModuleHp,
    connections, setConnections,
    addConnection, updateConnection, removeConnection, reorderConnections,
    selectedConnectionId, setSelectedConnectionId,
    selectedModuleId, setSelectedModuleId,
    focusedControlTarget, focusSidebarControl,
    activeOledKey, setActiveOledKey,
    activeDropdownKey, setActiveDropdownKey,
    clearPatch, startNewPatch,
    currentPatchMeta, setCurrentPatchMeta,
    updateKnobValue, updateCustomValue,
    isLocked, setIsLocked,
    isConnectionsLocked, setIsConnectionsLocked,
    commitSnapshot, undoAction, redoAction, canUndo, canRedo,
  };
}
