// EURORACK PATCH LAYOUT & ARRANGEMENT UTILITIES
// Mathematical functions for configurable HP row normalization, 1U & 3U row management,
// 1 HP incremental snapping, and collision avoidance

export const CASE_SIZES = [48, 60, 84, 104];
export const DEFAULT_CASE_HP = 48;
export const ROW_CAPACITY_HP = 104;

// Relative units (rem)
export const HP_REM = 1.0625; // 1 HP = 17px / 16px = 1.0625rem
export const ROW_HEIGHT_3U_REM = 26.875; // Standard 430px Eurorack 3U row height = 26.875rem
const ROW_HEIGHT_1U_REM = ROW_HEIGHT_3U_REM / 3; // 1U row is 1/3 the height of a 3U row (~8.9583rem)
export const RACK_MANAGER_3U_HEIGHT_REM = 29;
export const ROW_WIDTH_REM = ROW_CAPACITY_HP * HP_REM; // 110.5rem (104 HP)

// Determines whether a module is 1U or 3U (defaults to 3U)
export function getModuleU(module) {
  if (!module) return 3;
  if (Number(module.u) === 1) return 1;
  if (Number(module.u) === 3) return 3;
  if (typeof module.name === "string" && /\b1u\b/i.test(module.name)) return 1;
  if (typeof module.id === "string" && /-1u\b/i.test(module.id)) return 1;
  return 3;
}

// Returns the rem height for a 1U or 3U faceplate in Rack Manager
export function getRackManagerFaceplateHeightRem(module) {
  return getModuleU(module) === 1
    ? RACK_MANAGER_3U_HEIGHT_REM / 3
    : RACK_MANAGER_3U_HEIGHT_REM;
}

// Returns the rem height for a 1U or 3U row
export function getRowHeightRem(rowU = 3) {
  return Number(rowU) === 1 ? ROW_HEIGHT_1U_REM : ROW_HEIGHT_3U_REM;
}

// Generates an ID from any name/label + 4-char hash (e.g. "beads-k9x2", "ambient-drone-7m4p")
export function generateSlugId(label, fallback = "item") {
  const baseSlug = String(label || fallback)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 16)
    .replace(/-+$/, "");
  const hash = Math.random().toString(36).substring(2, 6);
  return `${baseSlug || fallback}-${hash}`;
}

// Dynamic rem-to-pixel resolver (scales with browser root font-size)
export function getRemInPixels() {
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const fontSize = parseFloat(
      getComputedStyle(document.documentElement).fontSize
    );
    if (!isNaN(fontSize) && fontSize > 0) return fontSize;
  }
  return 16;
}

// Groups modules by row index with calculated row HP totals and 1U/3U row height metadata
export function groupModulesByRow(modules = []) {
  if (!modules?.length) {
    return [
      {
        rowIndex: 0,
        rowU: 3,
        rowHeightRem: ROW_HEIGHT_3U_REM,
        modules: [],
        rowHp: 0,
      },
    ];
  }

  const rowsMap = new Map();
  modules.forEach((module) => {
    const r = module.row ?? 0;
    if (!rowsMap.has(r)) rowsMap.set(r, []);
    rowsMap.get(r).push(module);
  });

  const sortedRowKeys = Array.from(rowsMap.keys()).sort((a, b) => a - b);
  return sortedRowKeys.map((idx) => {
    const rowModules = rowsMap.get(idx) || [];
    const rowU = rowModules.length > 0 ? getModuleU(rowModules[0]) : 3;
    const rowHeightRem = getRowHeightRem(rowU);
    const totalHp = rowModules.reduce(
      (sum, m) => sum + (Number(m.hp) || 10),
      0
    );
    return {
      rowIndex: idx,
      rowU,
      rowHeightRem,
      modules: rowModules,
      rowHp: totalHp,
    };
  });
}

// Helper to find the first open horizontal HP slot in a given list of row modules
function findOpenHpInRow(rowMods, hpNeeded, capacityHp) {
  if (rowMods.length === 0) {
    return hpNeeded <= capacityHp ? 0 : null;
  }

  // Check open slot at the beginning of the row before the first module
  const firstStart = Math.max(0, rowMods[0].hpPosition ?? 0);
  if (firstStart >= hpNeeded) {
    return 0;
  }

  // Check open slots/gaps between consecutive modules in this row
  let currentOccupiedEnd = Math.max(
    0,
    (rowMods[0].hpPosition ?? 0) + (Number(rowMods[0].hp) || 10)
  );

  for (let i = 1; i < rowMods.length; i++) {
    const nextStart = Math.max(0, rowMods[i].hpPosition ?? 0);
    if (nextStart - currentOccupiedEnd >= hpNeeded) {
      return currentOccupiedEnd;
    }
    currentOccupiedEnd = Math.max(
      currentOccupiedEnd,
      nextStart + (Number(rowMods[i].hp) || 10)
    );
  }

  // Check open slot after the last module in this row
  return capacityHp - currentOccupiedEnd >= hpNeeded
    ? currentOccupiedEnd
    : null;
}

// Inserts a module at the start (0 HP) of a newly created row at newRowIndex, shifting rows >= newRowIndex down by 1
function insertAtNewRow(
  modules,
  item,
  newRowIndex,
  capacityHp = ROW_CAPACITY_HP
) {
  const shifted = modules.map((m) =>
    (m.row ?? 0) >= newRowIndex ? { ...m, row: (m.row ?? 0) + 1 } : m
  );
  return normalizeRows(
    [...shifted, { ...item, row: newRowIndex, hpPosition: 0 }],
    capacityHp
  );
}

/* Places a newly added module (1U or 3U) into the patch rack:
If a 1U module is added and no 1U row exists yet, it automatically creates a 1U row ABOVE the 3U row(s).
If a 1U row already exists, it places the 1U module into the first available slot in an existing 1U row
(or creates a new 1U row right after the existing 1U row if full).
If a 3U module is added, it places it into the first available slot in an existing 3U row
(or creates a 3U row below any existing rows).
*/
export function placeNewModuleInRack(
  modules = [],
  newModule,
  capacityHp = ROW_CAPACITY_HP
) {
  if (!newModule) return modules;

  const modU = getModuleU(newModule);
  const modHp = Number(newModule.hp) || 10;
  const normalized = normalizeRows(modules, capacityHp);
  const itemWithU = { ...newModule, u: modU };

  if (normalized.length === 0) {
    return insertAtNewRow([], itemWithU, 0, capacityHp);
  }

  const rows = groupModulesByRow(normalized);
  const matchingRows = rows.filter((r) => r.rowU === modU);

  // Check if any existing row of the same U (1U or 3U) has room
  for (const r of matchingRows) {
    const sortedMods = [...r.modules].sort(
      (a, b) => (a.hpPosition ?? 0) - (b.hpPosition ?? 0)
    );
    const openHp = findOpenHpInRow(sortedMods, modHp, capacityHp);
    if (openHp !== null) {
      return normalizeRows(
        [...normalized, { ...itemWithU, row: r.rowIndex, hpPosition: openHp }],
        capacityHp
      );
    }
  }

  // No existing row of modU has room (or no row of modU exists yet)
  if (modU === 1) {
    const insertRowIndex =
      matchingRows.length === 0
        ? 0
        : matchingRows[matchingRows.length - 1].rowIndex + 1;
    return insertAtNewRow(normalized, itemWithU, insertRowIndex, capacityHp);
  }

  const maxRow = rows.reduce((max, r) => Math.max(max, r.rowIndex), -1);
  return insertAtNewRow(normalized, itemWithU, maxRow + 1, capacityHp);
}

// Normalizes row indices (0, 1, 2...), ensures 1U and 3U modules never share a row,
// and cleanly reflows/wraps overflowing modules when case size shrinks
export function normalizeRows(modules, capacityHp = ROW_CAPACITY_HP) {
  if (!modules?.length) return [];

  // Group by existing row index first
  const rawRowMap = new Map();
  for (const mod of modules) {
    const r = typeof mod.row === "number" ? mod.row : 0;
    if (!rawRowMap.has(r)) rawRowMap.set(r, []);
    rawRowMap.get(r).push(mod);
  }

  const sortedRawRowIndices = Array.from(rawRowMap.keys()).sort(
    (a, b) => a - b
  );

  // Build ordered logical rows where each logical row is strictly 1U or 3U.
  // If legacy data had 1U and 3U mixed in the same row, put 1U above 3U.
  const logicalRows = [];
  for (const rIdx of sortedRawRowIndices) {
    const group = rawRowMap.get(rIdx) || [];
    const mods1U = group
      .filter((m) => getModuleU(m) === 1)
      .sort((a, b) => (a.hpPosition ?? 0) - (b.hpPosition ?? 0));
    const mods3U = group
      .filter((m) => getModuleU(m) !== 1)
      .sort((a, b) => (a.hpPosition ?? 0) - (b.hpPosition ?? 0));

    if (mods1U.length > 0) logicalRows.push(mods1U);
    if (mods3U.length > 0) logicalRows.push(mods3U);
  }

  const result = [];
  let currentRow = 0;

  for (const rowMods of logicalRows) {
    let currentHp = 0;

    for (const mod of rowMods) {
      const hp = Number(mod.hp) || 10;
      const modU = getModuleU(mod);
      let targetHp =
        typeof mod.hpPosition === "number"
          ? Math.round(mod.hpPosition)
          : currentHp;

      if (targetHp < currentHp) {
        targetHp = currentHp;
      }

      // If module exceeds capacityHp in currentRow, wrap it to a new row of the same U
      if (targetHp + hp > capacityHp && currentHp > 0) {
        currentRow++;
        targetHp = 0;
      }

      const maxStart = Math.max(0, capacityHp - hp);
      const finalHpPos = Math.max(0, Math.min(maxStart, targetHp));

      result.push({
        ...mod,
        u: modU,
        row: currentRow,
        hp,
        hpPosition: finalHpPos,
      });

      currentHp = finalHpPos + hp;
    }

    currentRow++;
  }

  return result;
}

// Drops a module at an exact 1 HP position in a compatible row, shifting overlapping modules to the right
function insertAtHp(
  remaining,
  draggedItem,
  targetRow,
  targetHp,
  capacityHp = ROW_CAPACITY_HP
) {
  const targetRowIdx = Number(targetRow);
  const draggedHp = Number(draggedItem.hp) || 10;
  const draggedU = getModuleU(draggedItem);
  const insertHp = Math.max(
    0,
    Math.min(capacityHp - draggedHp, Math.round(targetHp))
  );

  const rowMods = remaining
    .filter((m) => (m.row ?? 0) === targetRowIdx)
    .sort((a, b) => (a.hpPosition ?? 0) - (b.hpPosition ?? 0));

  // Guard: if targetRow contains modules of a different U height, insert as a new row below targetRow instead
  if (rowMods.length > 0 && getModuleU(rowMods[0]) !== draggedU) {
    return insertAtNewRow(
      remaining,
      draggedItem,
      targetRowIdx + 1,
      capacityHp
    );
  }

  draggedItem.row = targetRowIdx;
  draggedItem.hpPosition = insertHp;

  const otherRows = remaining.filter((m) => (m.row ?? 0) !== targetRowIdx);

  // Shift modules to the right of insertHp so there are no overlaps
  let nextHp = insertHp + draggedHp;
  const shiftedMods = rowMods.map((mod) => {
    const modHp = Number(mod.hp) || 10;
    const currentHp = mod.hpPosition ?? 0;

    if (currentHp + modHp <= insertHp || currentHp < insertHp) {
      return { ...mod };
    }

    const newStart = Math.max(currentHp, nextHp);
    nextHp = newStart + modHp;
    return { ...mod, hpPosition: newStart };
  });

  // If overflowing capacityHp, push modules backward from the right edge
  if (shiftedMods.length > 0 && nextHp > capacityHp) {
    let rightEdge = capacityHp;
    for (let i = shiftedMods.length - 1; i >= 0; i--) {
      const m = shiftedMods[i];
      const mHp = Number(m.hp) || 10;
      if ((m.hpPosition ?? 0) + mHp > rightEdge) {
        m.hpPosition = Math.max(0, rightEdge - mHp);
      }
      rightEdge = m.hpPosition ?? 0;
    }
    if (draggedItem.hpPosition + draggedHp > rightEdge) {
      draggedItem.hpPosition = Math.max(0, rightEdge - draggedHp);
    }
  }

  return normalizeRows([...otherRows, ...shiftedMods, draggedItem], capacityHp);
}

// Main dispatcher for module drag-and-drop placement
export function reorderPatchModules(
  modules,
  draggedId,
  targetId,
  position = "move-hp",
  targetRow = null,
  targetHp = null,
  capacityHp = ROW_CAPACITY_HP
) {
  const dragged = modules?.find(
    (m) => String(m.instanceId) === String(draggedId)
  );
  if (!dragged) return modules || [];

  const remaining = modules.filter(
    (m) => String(m.instanceId) !== String(draggedId)
  );
  const draggedItem = { ...dragged };
  const baseRow = Number(targetRow) || 0;

  switch (position) {
    case "move-hp":
      return insertAtHp(
        remaining,
        draggedItem,
        targetRow,
        targetHp,
        capacityHp
      );
    case "below": {
      const target = remaining.find(
        (m) => String(m.instanceId) === String(targetId)
      );
      const newRow = (target ? target.row ?? 0 : 0) + 1;
      return insertAtNewRow(remaining, draggedItem, newRow, capacityHp);
    }
    case "row-above":
      return insertAtNewRow(remaining, draggedItem, baseRow, capacityHp);
    case "row-below":
      return insertAtNewRow(remaining, draggedItem, baseRow + 1, capacityHp);
    case "new-row-bottom": {
      const maxRow = remaining.reduce((max, m) => Math.max(max, m.row ?? 0), -1);
      return insertAtNewRow(remaining, draggedItem, maxRow + 1, capacityHp);
    }
    default:
      return modules;
  }
}

// Direct 1 HP horizontal nudge with collision avoidance
export function moveModuleByHp(
  modules,
  instanceId,
  targetRow,
  targetHp,
  capacityHp = ROW_CAPACITY_HP
) {
  const target = modules?.find(
    (m) => String(m.instanceId) === String(instanceId)
  );
  if (!target) return modules || [];

  const modHp = Number(target.hp) || 10;
  const targetRowIdx = Number(targetRow ?? target.row ?? 0);
  const clampedHp = Math.max(
    0,
    Math.min(capacityHp - modHp, Math.round(targetHp))
  );

  // Check collision with other modules in this row
  const hasOverlap = modules.some((other) => {
    if (
      String(other.instanceId) === String(instanceId) ||
      (other.row ?? 0) !== targetRowIdx
    )
      return false;
    const start = other.hpPosition ?? 0;
    const end = start + (Number(other.hp) || 10);
    return clampedHp < end && clampedHp + modHp > start;
  });

  if (hasOverlap) return modules;

  return modules.map((m) =>
    String(m.instanceId) === String(instanceId)
      ? { ...m, row: targetRowIdx, hpPosition: clampedHp }
      : m
  );
}
