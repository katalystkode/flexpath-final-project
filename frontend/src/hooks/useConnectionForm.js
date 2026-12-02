import { useState, useMemo } from "react";

// Cable Color Palette
export const CABLE_COLORS = [
  { name: "Sub-Zero Cyan", hex: "#00ffc4" },
  { name: "Atomic Pink", hex: "#ff007f" },
  { name: "Electric Yellow", hex: "#c4fa02" },
  { name: "Acid Green", hex: "#39ff14" },
  { name: "Ultraviolet", hex: "#b026ff" },
  { name: "Optic Orange", hex: "#ff6a00" },
  { name: "Ion Blue", hex: "#00bfff" },
  { name: "Cyber Red", hex: "#fc0314" },
  { name: "Ghost White", hex: "#ffffff" },
  { name: "Void Black", hex: "#1a1a1a" },
];

// Finds a placed module in the patch rack by instanceId, catalog ID, or case-insensitive name
function findPatchModule(moduleId, moduleName, patchRack = []) {
  if (moduleId) {
    const byId = patchRack.find(
      (m) =>
        String(m.instanceId) === String(moduleId) ||
        String(m.id) === String(moduleId)
    );
    if (byId) return byId;
  }
  if (moduleName) {
    const target = String(moduleName).trim().toLowerCase();
    return (
      patchRack.find((m) => String(m.name || "").trim().toLowerCase() === target) ||
      null
    );
  }
  return null;
}

// Merges a placed patch module with its latest calibration from activeRack when available
function resolveLiveModule(moduleId, moduleName, patchRack, activeRack) {
  const raw = findPatchModule(moduleId, moduleName, patchRack);
  if (!raw) return null;
  const live = activeRack?.find(
    (m) =>
      String(m.instanceId) === String(raw.instanceId) ||
      String(m.id) === String(raw.id)
  );
  return live?.calibration ? { ...raw, calibration: live.calibration } : raw;
}

// Picks the initial dropdown module ID when opening the add or edit connection modal
function resolveInitialModuleId(modId, modName, fallbackMod, patchRack) {
  const matched = findPatchModule(modId, modName, patchRack) || fallbackMod;
  return matched?.instanceId ? String(matched.instanceId) : "";
}

// Extracts calibrated input or output jacks matching targetType ("input" | "output") from a module
function getAvailableJacks(mod, targetType) {
  const jacks = mod?.calibration?.jacks;
  if (!Array.isArray(jacks)) return [];
  return jacks.filter((j) => (j.type || "").toLowerCase() === targetType);
}

// Formats calibrated jacks into { value, label, badge } items for ModalDropdown
const toJackOptions = (jacks, fallbackLabel) =>
  jacks.map((jack) => ({
    value: jack.id,
    label: jack.name || fallbackLabel,
    badge: (jack.signalType || "audio").toUpperCase(),
  }));

// Manages source/destination module, jack, and cable color state for AddConnectionModal
export default function useConnectionForm({
  patchRack = [],
  activeRack = [],
  initialConnection = null,
}) {
  const [fromModuleId, setFromModuleId] = useState(() =>
    resolveInitialModuleId(
      initialConnection?.fromModuleInstanceId || initialConnection?.fromModuleId,
      initialConnection?.fromModuleName,
      patchRack[0],
      patchRack
    )
  );

  const [fromJackId, setFromJackId] = useState(
    () => initialConnection?.fromJackId || ""
  );

  const [toModuleId, setToModuleId] = useState(() =>
    resolveInitialModuleId(
      initialConnection?.toModuleInstanceId || initialConnection?.toModuleId,
      initialConnection?.toModuleName,
      patchRack[1] || patchRack[0],
      patchRack
    )
  );

  const [toJackId, setToJackId] = useState(
    () => initialConnection?.toJackId || ""
  );

  const [selectedColor, setSelectedColor] = useState(
    () => initialConnection?.color || CABLE_COLORS[0].hex
  );

  const fromModule = useMemo(
    () =>
      resolveLiveModule(
        fromModuleId,
        initialConnection?.fromModuleName,
        patchRack,
        activeRack
      ),
    [patchRack, activeRack, fromModuleId, initialConnection?.fromModuleName]
  );

  const toModule = useMemo(
    () =>
      resolveLiveModule(
        toModuleId,
        initialConnection?.toModuleName,
        patchRack,
        activeRack
      ),
    [patchRack, activeRack, toModuleId, initialConnection?.toModuleName]
  );

  const availableOutputs = useMemo(
    () => getAvailableJacks(fromModule, "output"),
    [fromModule]
  );

  const availableInputs = useMemo(
    () => getAvailableJacks(toModule, "input"),
    [toModule]
  );

  const moduleOptions = useMemo(
    () =>
      patchRack.map((mod) => ({
        value: String(mod.instanceId),
        label: mod.name,
        subLabel: mod.brand || mod.manufacturer || "Eurorack",
      })),
    [patchRack]
  );

  const outputJackOptions = useMemo(
    () => toJackOptions(availableOutputs, "Output"),
    [availableOutputs]
  );

  const inputJackOptions = useMemo(
    () => toJackOptions(availableInputs, "Input"),
    [availableInputs]
  );

  return {
    fromModuleId,
    setFromModuleId,
    fromJackId,
    setFromJackId,
    toModuleId,
    setToModuleId,
    toJackId,
    setToJackId,
    selectedColor,
    setSelectedColor,
    fromModule,
    toModule,
    availableOutputs,
    availableInputs,
    fromModuleOptions: moduleOptions,
    toModuleOptions: moduleOptions,
    outputJackOptions,
    inputJackOptions,
  };
}
