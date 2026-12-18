// MODULE CALIBRATION UTILITIES
// Utilities for identifying matching module models and synchronizing calibration across duplicates.

const normStr = (v) => String(v || "").trim().toLowerCase();

/*
Returns true if two modules represent the same hardware model (by ID or matching name).
*/
export function isSameModuleModel(a, b) {
  if (!a || !b) return false;
  if (a.username && b.username && normStr(a.username) !== normStr(b.username)) {
    return false;
  }
  if (a.id && b.id && normStr(a.id) === normStr(b.id)) return true;
  if (a.name && b.name && normStr(a.name) === normStr(b.name)) return true;
  return false;
}

/*
Calculates the total number of configured controls (jacks + custom controls) on a calibrated module.
*/
export function getCalibrationControlCount(calibration) {
  if (!calibration) return 0;
  const jacksCount = Array.isArray(calibration.jacks)
    ? calibration.jacks.length
    : 0;
  const customCount = Array.isArray(calibration.customControls)
    ? calibration.customControls.length
    : 0;
  return jacksCount + customCount;
}

/*
Reconciles an active rack array so all copies of the same hardware module share the most complete calibration.
*/
export function reconcileRackCalibrations(rack) {
  if (!Array.isArray(rack) || rack.length === 0) return rack;

  const modelMasterMap = new Map();

  rack.forEach((mod) => {
    const modelKey = `${normStr(mod.username)}::${normStr(mod.id || mod.name)}`;
    if (!normStr(mod.id || mod.name)) return;

    const currentCount = getCalibrationControlCount(mod.calibration);
    const existingMaster = modelMasterMap.get(modelKey);
    const existingCount = existingMaster
      ? getCalibrationControlCount(existingMaster.calibration)
      : -1;

    if (!existingMaster || currentCount > existingCount) {
      modelMasterMap.set(modelKey, mod);
    }
  });

  let hasChanged = false;
  const reconciled = rack.map((mod) => {
    const master = modelMasterMap.get(
      `${normStr(mod.username)}::${normStr(mod.id || mod.name)}`
    );
    if (!master || master === mod || !master.calibration) return mod;

    const modCount = getCalibrationControlCount(mod.calibration);
    const masterCount = getCalibrationControlCount(master.calibration);

    if (masterCount > modCount || !mod.calibration) {
      hasChanged = true;
      return {
        ...mod,
        calibration: JSON.parse(JSON.stringify(master.calibration)),
      };
    }
    return mod;
  });

  return hasChanged ? reconciled : rack;
}

/*
Syncs updated calibration to all matching modules in the rack.
*/
export function syncCalibrationToRack(prevRack, targetModule, newCalibration) {
  if (!Array.isArray(prevRack) || !targetModule) return prevRack;
  return prevRack.map((mod) =>
    isSameModuleModel(mod, targetModule)
      ? { ...mod, calibration: JSON.parse(JSON.stringify(newCalibration)) }
      : mod
  );
}

/*
Computes duplicate copy numbers (1), (2), (3) for an array of modules,
returning a map of { [instanceId]: copyNumber } for models that appear more than once.
*/
export function getModuleCopyNumbers(modules = []) {
  const totalCounts = {};
  (modules || []).forEach((m) => {
    const key = m.name || m.id;
    totalCounts[key] = (totalCounts[key] || 0) + 1;
  });

  const currentOccurrences = {};
  const map = {};

  (modules || []).forEach((m) => {
    const key = m.name || m.id;
    const count = (currentOccurrences[key] || 0) + 1;
    currentOccurrences[key] = count;

    if (totalCounts[key] > 1) {
      map[m.instanceId] = count;
    }
  });

  return map;
}

/*
Formats a date string into M/D for the current year (e.g. "11/19")
or M/D/YY if from a different year (e.g. "11/19/25").
*/
export function formatShortDate(isoString) {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "";
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = date.getFullYear();
    const currentYear = new Date().getFullYear();
    return year === currentYear
      ? `${month}/${day}`
      : `${month}/${day}/${String(year).slice(-2)}`;
  } catch (e) {
    console.error("Failed to format date:", e);
    return "";
  }
}

/*
Calibration sidebar category definitions.
*/
export const CALIBRATION_CATEGORIES = [
  {
    key: "input",
    label: "Inputs",
    headerColorClass: "text-[#00ffc4]",
    pillClass: "jack-type-pill--input",
    filter: (i) => i.type === "input",
  },
  {
    key: "output",
    label: "Outputs",
    headerColorClass: "text-[#ff0055]",
    pillClass: "jack-type-pill--output",
    filter: (i) => i.type === "output",
  },
  {
    key: "knob",
    label: "Knobs & Attenuators",
    headerColorClass: "text-[#39ff14]",
    pillClass: "jack-type-pill--knob",
    filter: (i) => i.type === "knob" || i.type === "attenuator",
  },
  {
    key: "custom",
    label: "Custom Parameters",
    headerColorClass: "text-[#bf55ec]",
    pillClass: "jack-type-pill--custom",
    filter: (i) => i.type === "custom",
  },
];

/*
Resolves badge label and pill CSS class for a calibrated control item.
*/
export function getCalibrationBadgeConfig(item, category) {
  const isRotary = item.type === "knob" || item.type === "attenuator";
  const isAtten = item.type === "attenuator";
  const isCustom = item.type === "custom";

  let badgeLabel = item.type.toUpperCase();
  let pillClass = category.pillClass;

  if (isRotary) {
    badgeLabel = isAtten ? "ATTEN" : "KNOB";
    if (isAtten) {
      pillClass = "jack-type-pill--atten";
    }
  } else if (isCustom) {
    badgeLabel = (item.name || item.controlSubtype || "CUSTOM").toUpperCase();
  }

  return { badgeLabel, pillClass, isRotary, isAtten, isCustom };
}

/*
Sorts an array of rack modules by name or brand in ascending or descending order.
*/
export function sortRackModules(
  modules = [],
  sortBy = "name",
  sortOrder = "asc"
) {
  const dir = sortOrder === "desc" ? -1 : 1;
  return [...(modules || [])].sort((a, b) => {
    if (sortBy === "brand" || sortBy === "manufacturer") {
      const brandComp = normStr(a.brand || a.manufacturer).localeCompare(
        normStr(b.brand || b.manufacturer)
      );
      if (brandComp !== 0) return brandComp * dir;
    }
    return (a.name || "").localeCompare(b.name || "") * dir;
  });
}

export const sortControlsByName = (list = []) =>
  [...list].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "", undefined, {
      sensitivity: "base",
      numeric: true,
    })
  );

const extractCustomControls = (cal) =>
  sortControlsByName([
    ...(cal?.customControls || []),
    ...(cal?.jacks || []).filter((j) => j.type === "custom"),
  ]);

/*
Resolves the custom controls array for a placed module instance,
preferring live calibration from activeRack if available.
*/
export function getModuleCustomControls(module, activeRack = []) {
  if (!module) return [];
  const liveMod =
    (activeRack || []).find(
      (m) =>
        String(m.instanceId) === String(module.instanceId) ||
        isSameModuleModel(m, module)
    ) || module;

  const liveCustom = extractCustomControls(liveMod?.calibration);
  return liveCustom.length > 0
    ? liveCustom
    : extractCustomControls(module.calibration);
}

/*
Toggles the SVG hover glow class on a faceplate control wrapper matching jackId.
*/
export function setControlHoverGlow(jackId, isHovering) {
  if (typeof document === "undefined" || !jackId) return;
  const jackEl = document.querySelector(
    `.jack-wrapper[data-jack-id="${jackId}"]`
  );
  jackEl?.classList.toggle("svg-hover-glow", Boolean(isHovering));
}

export const GLOBAL_CALIBRATION_ADMIN = "kaotic";
export const GLOBAL_CALIBRATIONS_KEY = "eurorack_global_calibrations";
export const DEFAULT_CALIBRATION = { isLocked: false, jacks: [], customControls: [] };

export const getModuleKey = (mod) =>
  normStr(mod?.id || mod?.moduleId || mod?.name);

// Deep-clones a module calibration so duplicate instances never share mutable array references
export const cloneCalibration = (cal) =>
  cal ? JSON.parse(JSON.stringify(cal)) : { isLocked: false, jacks: [], customControls: [] };

export const serializeCalibration = (cal) =>
  JSON.stringify(cal || DEFAULT_CALIBRATION);

// Checks whether a module belongs to another user (loaded via the Admin Console)
export const isForeignModule = (mod, activeUserLower) => {
  const modOwner = normStr(mod?.username);
  return Boolean(modOwner && activeUserLower && modOwner !== activeUserLower);
};

// Enriches a backend RackModule row ({ instanceId, username, moduleId, calibration }) with catalog fields
export function enrichRackModule(rawMod, allModules = [], fallbackOwner = "user") {
  const moduleId = rawMod.moduleId ?? rawMod.id;
  const catalogMatch = (allModules || []).find(
    (m) =>
      String(m.id) === String(moduleId) ||
      (rawMod.name && m.name && normStr(m.name) === normStr(rawMod.name))
  );

  let parsedCal = rawMod.calibration;
  if (typeof parsedCal === "string") {
    try {
      parsedCal = JSON.parse(parsedCal || "{}");
    } catch (e) {
      console.error("Failed to parse module calibration JSON:", e);
      parsedCal = null;
    }
  }

  return {
    ...(catalogMatch || {}),
    ...rawMod,
    id: catalogMatch?.id ?? moduleId ?? rawMod.instanceId,
    moduleId: catalogMatch?.id ?? moduleId,
    name: catalogMatch?.name || rawMod.name || String(moduleId || "Unknown Module"),
    brand: catalogMatch?.brand || rawMod.brand || rawMod.manufacturer || "Unknown",
    hp: Number(catalogMatch?.hp ?? rawMod.hp ?? 10),
    u: Number(catalogMatch?.u ?? rawMod.u ?? 3),
    type: catalogMatch?.type || rawMod.type || "",
    image: catalogMatch?.image || rawMod.image || "",
    username: rawMod.username || rawMod.owner || fallbackOwner,
    calibration:
      parsedCal && typeof parsedCal === "object"
        ? { ...DEFAULT_CALIBRATION, ...parsedCal }
        : cloneCalibration(null),
  };
}

// Reads cached global admin calibrations from localStorage
export function readGlobalAdminCalibrations() {
  try {
    const savedGlobal = localStorage.getItem(GLOBAL_CALIBRATIONS_KEY);
    return savedGlobal ? JSON.parse(savedGlobal) : {};
  } catch (e) {
    console.error("Failed to read global calibrations from localStorage:", e);
    return {};
  }
}

// Updates the shared global admin calibration cache in localStorage for reuse across modules
export function persistGlobalAdminCalibrations(items = [], onlyIfRicher = false) {
  const merged = readGlobalAdminCalibrations();
  items.forEach((item) => {
    const key = getModuleKey(item);
    const count = getCalibrationControlCount(item?.calibration);
    if (!key || count === 0) return;
    if (!onlyIfRicher || count > getCalibrationControlCount(merged[key])) {
      merged[key] = item.calibration;
    }
  });
  try {
    localStorage.setItem(GLOBAL_CALIBRATIONS_KEY, JSON.stringify(merged));
  } catch (e) {
    console.error("Failed to update global admin calibrations:", e);
  }
  return merged;
}

// Finds KAOTIC's plotted calibration for a given catalog module
export function findGlobalAdminCalibration(module, serverMap = {}) {
  const key = getModuleKey(module);
  if (!key) return null;
  const localMap = readGlobalAdminCalibrations();
  const serverCal = serverMap[key];
  const localCal = localMap[key];
  const best =
    getCalibrationControlCount(serverCal) > getCalibrationControlCount(localCal)
      ? serverCal
      : localCal;
  return getCalibrationControlCount(best) > 0 ? best : null;
}
