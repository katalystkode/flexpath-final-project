import {
  HP_REM,
  RACK_MANAGER_3U_HEIGHT_REM,
  ROW_HEIGHT_3U_REM,
  getRackManagerFaceplateHeightRem,
  getRemInPixels,
} from "./patchLayoutUtils";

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
    headerColorClass: "text-[#00f3ff]",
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
    key: "fader",
    label: "Faders",
    headerColorClass: "text-[#c04dff]",
    pillClass: "jack-type-pill--fader",
    filter: (i) => i.type === "fader",
  },
  {
    key: "switch",
    label: "Switches",
    headerColorClass: "text-[#ff6b00]",
    pillClass: "jack-type-pill--switch",
    filter: (i) => i.type === "switch",
  },
  {
    key: "button",
    label: "Buttons",
    headerColorClass: "text-[#ffe600]",
    pillClass: "jack-type-pill--button",
    filter: (i) => isButtonControl(i),
  },
  {
    key: "oled",
    label: "OLED Displays",
    headerColorClass: "text-[#00ffc4]",
    pillClass: "jack-type-pill--custom",
    filter: (i) => isOledControl(i),
  },
];

/*
Resolves badge label and pill CSS class for a calibrated control item.
*/
export function getCalibrationBadgeConfig(item, category) {
  const isRotary = item.type === "knob" || item.type === "attenuator";
  const isAtten = item.type === "attenuator";
  const isFader = item.type === "fader";
  const isSwitch = item.type === "switch";
  const isCustom = item.type === "custom";
  const isOled = isOledControl(item);
  const isButton = isButtonControl(item);

  let badgeLabel = item.type.toUpperCase();
  let pillClass = category.pillClass;

  if (isRotary) {
    badgeLabel = isAtten ? "ATTEN" : "KNOB";
    if (isAtten) {
      pillClass = "jack-type-pill--atten";
    }
  } else if (isFader) {
    badgeLabel = "FADER";
    pillClass = "jack-type-pill--fader";
  } else if (isSwitch) {
    badgeLabel = item.switchStyle === "slider" ? "SLIDE" : "LEVER";
    pillClass = "jack-type-pill--switch";
  } else if (isCustom) {
    badgeLabel = isOled ? "OLED" : isButton ? "BUTTON" : (item.name || "CUSTOM").toUpperCase();
    if (isButton) {
      pillClass = "jack-type-pill--button";
    }
  }

  return { badgeLabel, pillClass, isRotary, isAtten, isFader, isSwitch, isCustom, isOled, isButton };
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

// Filters rack modules by name and brand, prioritizing matches on the active sort field first
export function filterRackModules(sortedModules = [], query = "", sortBy = "name") {
  const q = normStr(query);
  if (!q) return sortedModules;

  const isBrand = sortBy === "brand" || sortBy === "manufacturer";
  const primaryPrefix = [];
  const primaryContains = [];
  const secondaryPrefix = [];
  const secondaryContains = [];

  (sortedModules || []).forEach((mod) => {
    const nameField = normStr(mod.name);
    const brandField = normStr(mod.brand || mod.manufacturer);
    const primary = isBrand ? brandField : nameField;
    const secondary = isBrand ? nameField : brandField;

    if (primary.startsWith(q)) {
      primaryPrefix.push(mod);
    } else if (primary.includes(q)) {
      primaryContains.push(mod);
    } else if (secondary.startsWith(q)) {
      secondaryPrefix.push(mod);
    } else if (secondary.includes(q)) {
      secondaryContains.push(mod);
    }
  });

  return [
    ...primaryPrefix,
    ...primaryContains,
    ...secondaryPrefix,
    ...secondaryContains,
  ];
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
  const liveMod = (activeRack || []).find(
    (m) =>
      String(m.instanceId) === String(module.instanceId) ||
      isSameModuleModel(m, module)
  );

  if (liveMod?.calibration) {
    return extractCustomControls(liveMod.calibration);
  }
  return extractCustomControls(module.calibration);
}

// Resolves calibrated switch controls for a placed module, preferring live activeRack calibration
export function getModuleSwitches(module, activeRack = []) {
  if (!module) return [];
  const liveMod = (activeRack || []).find(
    (m) =>
      String(m.instanceId) === String(module.instanceId) ||
      isSameModuleModel(m, module)
  );
  const sourceJacks = liveMod?.calibration
    ? liveMod.calibration.jacks || []
    : module.calibration?.jacks || [];
  return sortControlsByName(sourceJacks.filter((j) => j.type === "switch"));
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

// Toggles the sidebar dropdown highlight in Patch Studio / Saved Patches when hovering a switch SVG
export function setSwitchDropdownHoverGlow(moduleInstanceId, switchId, isHovering) {
  if (typeof document === "undefined" || !moduleInstanceId || !switchId) return;
  const key = `${moduleInstanceId}-sw-${switchId}`;
  const el = document.querySelector(`[data-dropdown-key="${key}"]`);
  el?.classList.toggle("switch-dropdown-hover-glow", Boolean(isHovering));
}

// Toggles the sidebar dropdown highlight in Patch Studio / Saved Patches when hovering a button SVG
export function setButtonDropdownHoverGlow(moduleInstanceId, controlId, isHovering) {
  if (typeof document === "undefined" || !moduleInstanceId || !controlId) return;
  const key = `${moduleInstanceId}-${controlId}`;
  const el = document.querySelector(`[data-dropdown-key="${key}"]`);
  el?.classList.toggle("switch-dropdown-hover-glow", Boolean(isHovering));
}

// Toggles the sidebar text input highlight in Patch Studio / Saved Patches when hovering an OLED display
export function setOledInputHoverGlow(moduleInstanceId, controlId, isHovering) {
  if (typeof document === "undefined" || !moduleInstanceId || !controlId) return;
  const key = `${moduleInstanceId}-${controlId}`;
  const el = document.querySelector(`[data-oled-input-key="${key}"]`);
  el?.classList.toggle("oled-input-hover-glow", Boolean(isHovering));
}

export const MIN_FADER_SIZE = 32;
export const MAX_FADER_SIZE = 300;
export const MIN_SWITCH_SIZE = 20;
export const MAX_SWITCH_SIZE = 120;
export const MIN_BUTTON_SIZE = 18;
export const MAX_BUTTON_SIZE = 80;
export const BUTTON_OFF_VALUE = "__off__";

export const isButtonOffValue = (val) => {
  const normalized = String(val ?? "").trim().toLowerCase();
  return (
    normalized === BUTTON_OFF_VALUE ||
    normalized === "off" ||
    normalized === "none"
  );
};

export const hasExplicitOffOption = (options = []) =>
  Array.isArray(options) && options.some(isButtonOffValue);
export const SLIDER_SWITCH_ASPECT = 0.62;
export const DEFAULT_OLED_WIDTH = 72;
export const DEFAULT_OLED_HEIGHT = 32;
export const MIN_OLED_WIDTH = 28;
export const MAX_OLED_WIDTH = 240;
export const MIN_OLED_HEIGHT = 16;
export const MAX_OLED_HEIGHT = 140;

export const isOledControl = (ctrl) =>
  ctrl?.type === "custom" && ctrl?.controlSubtype === "text";

export const isButtonControl = (ctrl) =>
  ctrl?.type === "custom" &&
  (ctrl?.controlSubtype === "dropdown" ||
    (Array.isArray(ctrl?.options) && ctrl.options.length > 0));

export const CONTROL_SIZE_DEFAULTS = {
  knob: 96,
  attenuator: 32,
  fader: 112,
  switch: 40,
  button: 28,
};

const CONTROL_SIZE_STORAGE_KEYS = {
  knob: "last_knob_size",
  attenuator: "last_attenuator_size",
  fader: "last_fader_size",
  switch: "last_switch_size",
  button: "last_button_size",
};

// Bounding-box offsets (in rem) from a fader's center, including Rotate and Resize handles
export function getFaderBoundsOffsetsRem(sizeUnits, rotationDeg = 0) {
  const faderLenRem = Math.max(
    MIN_FADER_SIZE / 16,
    (Number(sizeUnits) || CONTROL_SIZE_DEFAULTS.fader) / 16
  );
  const halfLen = faderLenRem / 2;
  const topReach = halfLen + 1.85;
  const bottomReach = halfLen + 1.7;
  const bodyHalfW = 0.95;
  const handleHalfW = 0.75;

  const cornersRem = [
    [-bodyHalfW, -halfLen],
    [bodyHalfW, -halfLen],
    [-bodyHalfW, halfLen],
    [bodyHalfW, halfLen],
    [-handleHalfW, -topReach],
    [handleHalfW, -topReach],
    [-handleHalfW, bottomReach],
    [handleHalfW, bottomReach],
  ];

  const rad = ((Number(rotationDeg) || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  let minOffsetXRem = Infinity;
  let maxOffsetXRem = -Infinity;
  let minOffsetYRem = Infinity;
  let maxOffsetYRem = -Infinity;

  for (const [lx, ly] of cornersRem) {
    const rx = lx * cos - ly * sin;
    const ry = lx * sin + ly * cos;
    if (rx < minOffsetXRem) minOffsetXRem = rx;
    if (rx > maxOffsetXRem) maxOffsetXRem = rx;
    if (ry < minOffsetYRem) minOffsetYRem = ry;
    if (ry > maxOffsetYRem) maxOffsetYRem = ry;
  }

  return { minOffsetXRem, maxOffsetXRem, minOffsetYRem, maxOffsetYRem };
}

// Measures faceplate and editor container padding in rem, falling back to module HP/U dimensions
function resolveEditorContainerBoundsRem(module = null, overlayEl = null) {
  const resolvedOverlay =
    overlayEl ||
    (typeof document !== "undefined"
      ? document.getElementById("jack-overlay-layer")
      : null);
  const containerEl =
    resolvedOverlay?.closest?.("#module-editor-container") ||
    resolvedOverlay?.closest?.(".editor-container") ||
    (typeof document !== "undefined"
      ? document.getElementById("module-editor-container")
      : null);

  if (resolvedOverlay && containerEl) {
    const rect = resolvedOverlay.getBoundingClientRect();
    const containerRect = containerEl.getBoundingClientRect();
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      containerRect.width > 0 &&
      containerRect.height > 0
    ) {
      const zoomScale =
        resolvedOverlay.offsetWidth > 0
          ? rect.width / resolvedOverlay.offsetWidth
          : 1;
      const pxPerRem = getRemInPixels() * (zoomScale || 1);
      return {
        faceplateWRem: rect.width / pxPerRem,
        faceplateHRem: rect.height / pxPerRem,
        padLeftRem: (rect.left - containerRect.left) / pxPerRem,
        padRightRem: (containerRect.right - rect.right) / pxPerRem,
        padTopRem: (rect.top - containerRect.top) / pxPerRem,
        padBottomRem: (containerRect.bottom - rect.bottom) / pxPerRem,
      };
    }
  }

  return {
    faceplateWRem:
      (Number(module?.hp) || 10) *
      HP_REM *
      (RACK_MANAGER_3U_HEIGHT_REM / ROW_HEIGHT_3U_REM),
    faceplateHRem: getRackManagerFaceplateHeightRem(module),
    padLeftRem: 2.125,
    padRightRem: 2.125,
    padTopRem: 1.5,
    padBottomRem: 1.5,
  };
}

// Clamps fader (x%, y%) coordinates so the fader and its handles stay inside the editor container
export function clampFaderPositionToContainer(
  desiredXPercent,
  desiredYPercent,
  jack,
  module = null,
  overlayEl = null
) {
  const { minOffsetXRem, maxOffsetXRem, minOffsetYRem, maxOffsetYRem } =
    getFaderBoundsOffsetsRem(jack?.size, jack?.rotation);
  const {
    faceplateWRem,
    faceplateHRem,
    padLeftRem,
    padRightRem,
    padTopRem,
    padBottomRem,
  } = resolveEditorContainerBoundsRem(module, overlayEl);

  const desiredXRem = (desiredXPercent / 100) * faceplateWRem;
  const desiredYRem = (desiredYPercent / 100) * faceplateHRem;

  const minXRem = -padLeftRem - minOffsetXRem;
  const maxXRem = faceplateWRem + padRightRem - maxOffsetXRem;
  const minYRem = -padTopRem - minOffsetYRem;
  const maxYRem = faceplateHRem + padBottomRem - maxOffsetYRem;

  const clampedXRem =
    minXRem <= maxXRem
      ? Math.max(minXRem, Math.min(maxXRem, desiredXRem))
      : (minXRem + maxXRem) / 2;
  const clampedYRem =
    minYRem <= maxYRem
      ? Math.max(minYRem, Math.min(maxYRem, desiredYRem))
      : (minYRem + maxYRem) / 2;

  return {
    x: Number(((clampedXRem / faceplateWRem) * 100).toFixed(2)),
    y: Number(((clampedYRem / faceplateHRem) * 100).toFixed(2)),
  };
}

// Clamps a top-left-anchored OLED display box within the module faceplate bounds
export function clampOledPositionToFaceplate(
  desiredXPercent,
  desiredYPercent,
  control = null,
  module = null,
  overlayEl = null
) {
  const { faceplateWRem, faceplateHRem } = resolveEditorContainerBoundsRem(
    module,
    overlayEl
  );
  const widthRem = (Number(control?.width) || DEFAULT_OLED_WIDTH) / 16;
  const heightRem = (Number(control?.height) || DEFAULT_OLED_HEIGHT) / 16;
  const maxX =
    faceplateWRem > 0 ? Math.max(0, 100 - (widthRem / faceplateWRem) * 100) : 100;
  const maxY =
    faceplateHRem > 0 ? Math.max(0, 100 - (heightRem / faceplateHRem) * 100) : 100;

  return {
    x: Number(Math.max(0, Math.min(maxX, desiredXPercent)).toFixed(2)),
    y: Number(Math.max(0, Math.min(maxY, desiredYPercent)).toFixed(2)),
  };
}

// Shrinks a fader length if needed so the fader and its handles fit inside the editor container
export function fitFaderSizeToContainer(
  candidateSize,
  module = null,
  rotationDeg = 0,
  xPercent = 50,
  yPercent = 50
) {
  const clampedCandidate = Math.max(
    MIN_FADER_SIZE,
    Math.min(MAX_FADER_SIZE, Math.round(Number(candidateSize) || CONTROL_SIZE_DEFAULTS.fader))
  );

  if (
    !module &&
    (typeof document === "undefined" ||
      !document.getElementById("module-editor-container"))
  ) {
    return clampedCandidate;
  }

  const {
    faceplateWRem,
    faceplateHRem,
    padLeftRem,
    padRightRem,
    padTopRem,
    padBottomRem,
  } = resolveEditorContainerBoundsRem(module);

  const cxRem = (xPercent / 100) * faceplateWRem;
  const cyRem = (yPercent / 100) * faceplateHRem;
  const insetMarginRem = 0.25;

  const maxLeft = Math.max(0, cxRem + padLeftRem - insetMarginRem);
  const maxRight = Math.max(0, faceplateWRem - cxRem + padRightRem - insetMarginRem);
  const maxTop = Math.max(0, cyRem + padTopRem - insetMarginRem);
  const maxBottom = Math.max(0, faceplateHRem - cyRem + padBottomRem - insetMarginRem);

  const fitsAtSize = (size) => {
    const { minOffsetXRem, maxOffsetXRem, minOffsetYRem, maxOffsetYRem } =
      getFaderBoundsOffsetsRem(size, rotationDeg);
    return (
      -minOffsetXRem <= maxLeft &&
      maxOffsetXRem <= maxRight &&
      -minOffsetYRem <= maxTop &&
      maxOffsetYRem <= maxBottom
    );
  };

  if (fitsAtSize(clampedCandidate)) {
    return clampedCandidate;
  }

  for (let s = clampedCandidate - 1; s >= MIN_FADER_SIZE; s--) {
    if (fitsAtSize(s)) {
      return s;
    }
  }

  return MIN_FADER_SIZE;
}

// Default control size (16 units = 1rem)
export function getDefaultControlSize(type) {
  return CONTROL_SIZE_DEFAULTS[type] || CONTROL_SIZE_DEFAULTS.knob;
}

// Resolves initial control size from existing siblings or localStorage
export function resolveRecentControlSize(
  type,
  moduleJacks = [],
  existingItem = null,
  fitOptions = null
) {
  const finalizeSize = (val) => {
    if (type !== "fader" || !fitOptions) return val;
    return fitFaderSizeToContainer(
      val,
      fitOptions.module,
      fitOptions.rotation ?? 0,
      fitOptions.x ?? 50,
      fitOptions.y ?? 50
    );
  };

  if (existingItem?.type === type && typeof existingItem.size === "number") {
    return finalizeSize(existingItem.size);
  }

  for (let i = (moduleJacks || []).length - 1; i >= 0; i--) {
    if (moduleJacks[i]?.type === type && typeof moduleJacks[i].size === "number") {
      return finalizeSize(moduleJacks[i].size);
    }
  }

  const storageKey = CONTROL_SIZE_STORAGE_KEYS[type];
  if (storageKey) {
    try {
      const stored = Number(localStorage.getItem(storageKey));
      if (stored && !Number.isNaN(stored)) {
        if (type === "fader") {
          return finalizeSize(Math.max(MIN_FADER_SIZE, Math.min(MAX_FADER_SIZE, stored)));
        }
        if (type === "switch") {
          return Math.max(MIN_SWITCH_SIZE, Math.min(MAX_SWITCH_SIZE, stored));
        }
        if (type === "button") {
          return Math.max(MIN_BUTTON_SIZE, Math.min(MAX_BUTTON_SIZE, stored));
        }
        if (type === "knob" && stored < 64) return CONTROL_SIZE_DEFAULTS.knob;
        return stored;
      }
    } catch (e) {
      console.error("Failed to read recent control size from localStorage:", e);
    }
  }

  return finalizeSize(getDefaultControlSize(type));
}

// Saves a resized control's size to localStorage as the default for new controls of that type
export function saveRecentControlSize(type, size) {
  const storageKey = CONTROL_SIZE_STORAGE_KEYS[type];
  if (!storageKey || typeof size !== "number") return;
  try {
    localStorage.setItem(storageKey, String(size));
  } catch (e) {
    console.error("Failed to save recent control size to localStorage:", e);
  }
}

// Default position labels for a switch based on style, orientation, and detent count
export function getDefaultSwitchPositions(
  switchStyle = "lever",
  orientation = "vertical",
  includeCenter = true
) {
  const isHoriz = orientation === "horizontal";
  if (switchStyle === "slider" || !includeCenter) {
    return isHoriz ? ["Left", "Right"] : ["Up", "Down"];
  }
  return isHoriz ? ["Left", "Center", "Right"] : ["Up", "Center", "Down"];
}

// Form field prompt labels matching a switch's orientation and detent count
export function getSwitchPositionFieldLabels(orientation = "vertical", count = 3) {
  const isHoriz = orientation === "horizontal";
  if (count <= 2) {
    return isHoriz
      ? ["Left position", "Right position"]
      : ["Up position", "Down position"];
  }
  return isHoriz
    ? ["Left position", "Center position", "Right position"]
    : ["Up position", "Center position", "Down position"];
}

// Normalizes a switch's position labels, filling any blank entries with directional defaults
export function resolveSwitchPositions(item) {
  const style = item?.switchStyle === "slider" ? "slider" : "lever";
  const orientation = item?.orientation === "horizontal" ? "horizontal" : "vertical";
  const raw = Array.isArray(item?.positions) ? item.positions : [];
  const includeCenter = style === "lever" && (raw.length === 0 || raw.length >= 3);
  const defaults = getDefaultSwitchPositions(style, orientation, includeCenter);
  return defaults.map((fallback, idx) => {
    const trimmed = String(raw[idx] ?? "").trim();
    return trimmed || fallback;
  });
}

// Clamps a stored switch value to a valid position index (0..positions.length - 1)
export function resolveSwitchPositionIndex(item, rawValue) {
  const positions = resolveSwitchPositions(item);
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed >= positions.length) {
    return 0;
  }
  return parsed;
}

// Advances a switch to its next detent, wrapping back to 0
export function cycleSwitchPositionIndex(item, currentIndex = 0) {
  const positions = resolveSwitchPositions(item);
  const safeCurrent = resolveSwitchPositionIndex(item, currentIndex);
  return (safeCurrent + 1) % positions.length;
}

// Returns custom switch position labels for the sidebar card, or [] if all positions use directional defaults
export function getCustomSwitchPositions(item) {
  const style = item?.switchStyle === "slider" ? "slider" : "lever";
  const orientation = item?.orientation === "horizontal" ? "horizontal" : "vertical";
  const positions = resolveSwitchPositions(item);
  const defaults = getDefaultSwitchPositions(style, orientation, positions.length >= 3);
  const allDefault = positions.every(
    (label, idx) => label.toLowerCase() === (defaults[idx] || "").toLowerCase()
  );
  return allDefault ? [] : positions;
}

// Returns [min, max] size bounds for a resizable control (respecting editor bounds for faders)
export function getControlSizeBounds(item, module = null) {
  if (item?.type === "fader") {
    const maxAllowed = fitFaderSizeToContainer(
      MAX_FADER_SIZE,
      module,
      item.rotation ?? 0,
      item.x ?? 50,
      item.y ?? 50
    );
    return { min: MIN_FADER_SIZE, max: Math.max(MIN_FADER_SIZE, maxAllowed) };
  }
  if (item?.type === "switch") {
    return { min: MIN_SWITCH_SIZE, max: MAX_SWITCH_SIZE };
  }
  if (isButtonControl(item)) {
    return { min: MIN_BUTTON_SIZE, max: MAX_BUTTON_SIZE };
  }
  return { min: 20, max: 220 };
}

// Calculates a rotary, fader, switch, or button control's display scale percentage
export function getControlScalePercent(item) {
  const isBtn = isButtonControl(item);
  const type = isBtn ? "button" : item?.type;
  const currentSize = Number(item?.size) || getDefaultControlSize(type);
  const baseline =
    type === "fader"
      ? CONTROL_SIZE_DEFAULTS.fader
      : type === "switch"
      ? CONTROL_SIZE_DEFAULTS.switch
      : type === "button"
      ? CONTROL_SIZE_DEFAULTS.button
      : 84;
  return Math.round((currentSize / baseline) * 100);
}

// Returns sibling controls on the same module for size/length matching
export function getControlMatchPeers(item, jacks = [], customControls = []) {
  if (!item) return [];
  if (item.type === "knob" || item.type === "attenuator") {
    return sortControlsByName(
      jacks.filter(
        (j) => (j.type === "knob" || j.type === "attenuator") && j.id !== item.id
      )
    );
  }
  if (item.type === "fader") {
    return sortControlsByName(
      jacks.filter((j) => j.type === "fader" && j.id !== item.id)
    );
  }
  if (item.type === "switch") {
    return sortControlsByName(
      jacks.filter((j) => j.type === "switch" && j.id !== item.id)
    );
  }
  if (isButtonControl(item)) {
    return sortControlsByName(
      customControls.filter((c) => isButtonControl(c) && c.id !== item.id)
    );
  }
  return [];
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
    if (!key) return;
    const count = getCalibrationControlCount(item?.calibration);

    // Admin's own rack wins, so an empty calibration removes the cache entry
    if (!onlyIfRicher) {
      if (count === 0) delete merged[key];
      else merged[key] = item.calibration;
      return;
    }
    if (count > getCalibrationControlCount(merged[key])) {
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
