import {
  HP_REM,
  getRemInPixels,
  getModuleU,
  getRowHeightRem,
  groupModulesByRow,
} from "./patchLayoutUtils";

// Rem-based constants
const RAIL_TOP_OFFSET_REM = 1.375; // 22px / 16 = 1.375rem
const SHARED_ROW_STEP_REM = 28.25; // 26.875rem canvas + 1.375rem shared rail = 28.25rem
export const JACK_RING_RADIUS = 10.5; // Radius of the hollow connection ring at the jack

// Dynamic pixel resolvers
export const getHpWidthPx = () => HP_REM * getRemInPixels();
export const getEurorackRowHeightPx = (rowU = 3) =>
  getRowHeightRem(rowU) * getRemInPixels();
export const getTheoreticalRowTopPx = (rowIndex = 0, patchRack = []) => {
  const remPx = getRemInPixels();
  if (patchRack?.length) {
    const rows = groupModulesByRow(patchRack);
    let topRem = RAIL_TOP_OFFSET_REM;
    for (const r of rows) {
      if (r.rowIndex >= (Number(rowIndex) || 0)) break;
      topRem +=
        (r.rowHeightRem || getRowHeightRem(r.rowU)) + RAIL_TOP_OFFSET_REM;
    }
    return topRem * remPx;
  }
  const canvasTopRem =
    RAIL_TOP_OFFSET_REM + (Number(rowIndex) || 0) * SHARED_ROW_STEP_REM;
  return canvasTopRem * remPx;
};

/*
Calculates gravitational sag for a patch cable based on horizontal distance 
(dx) and vertical difference (dy).
*/
export function calculateCableSag(x1, y1, x2, y2) {
  const dx = Math.abs(x2 - x1);
  const dy = y2 - y1;

  const spanDrape = Math.sqrt(dx) * 4.2 + dx * 0.04;
  const verticalDrape = Math.min(60, Math.abs(dy) * 0.1);
  return Math.min(190, Math.max(38, spanDrape + verticalDrape + 14));
}

/*
Generates cable path between output and input destination for a given connection,
with the coordinates plotted in the Rack Manager
*/
export function buildCablePath(
  x1,
  y1,
  x2,
  y2,
  sag = null,
  ringRadius = JACK_RING_RADIUS
) {
  const startY = y1 + ringRadius;
  const endY = y2 + ringRadius;
  const cableSag = sag ?? calculateCableSag(x1, y1, x2, y2);
  return `M ${x1} ${startY} C ${x1} ${y1 + cableSag}, ${x2} ${y2 + cableSag}, ${x2} ${endY}`;
}

/*
Converts a jack's saved (x%, y%) faceplate position into exact (x, y) pixel coordinates
inside the virtual rack
*/
export function resolveJackPosition(
  module,
  xPercent = 50,
  yPercent = 50,
  rowTop = 0
) {
  const hpWidth = getHpWidthPx();
  const rowHeight = getEurorackRowHeightPx(getModuleU(module));
  const modHp = Number(module.hp) || 10;
  const modLeft = (module.hpPosition ?? 0) * hpWidth;
  const modWidth = modHp * hpWidth;

  return {
    x: modLeft + (xPercent / 100) * modWidth,
    y: rowTop + (yPercent / 100) * rowHeight,
  };
}

function resolveEndpointPosition(
  { instanceId, moduleId, moduleName, jackId, jackCoords },
  patchRack,
  activeRack,
  getRowTopOffset
) {
  const mod =
    patchRack.find(
      (m) =>
        String(m.instanceId) === String(instanceId) ||
        (moduleId && String(m.id) === String(moduleId))
    ) ||
    (moduleName
      ? patchRack.find(
          (m) =>
            m.name && m.name.toLowerCase() === String(moduleName).toLowerCase()
        )
      : null);
  if (!mod) return null;

  const liveMod =
    activeRack.find(
      (m) =>
        String(m.instanceId) === String(instanceId) ||
        (m.id && moduleId && String(m.id) === String(moduleId)) ||
        (m.name &&
          moduleName &&
          m.name.toLowerCase() === moduleName.toLowerCase())
    ) || mod;

  const jack = liveMod?.calibration?.jacks?.find((j) => j.id === jackId);
  const xPercent = jack?.x ?? jackCoords?.x ?? 50;
  const yPercent = jack?.y ?? jackCoords?.y ?? 50;
  const row = mod.row ?? 0;

  const domTop = getRowTopOffset ? getRowTopOffset(row) : null;
  const rowTop =
    domTop !== null && domTop !== undefined
      ? domTop
      : getTheoreticalRowTopPx(row, patchRack);

  return resolveJackPosition(mod, xPercent, yPercent, rowTop);
}

/*
Computes all active cable trajectories, endpoints, and Bézier curves
from patch connection state and live rack calibration.
*/
export function computeCableTrajectories({
  connections = [],
  patchRack = [],
  activeRack = [],
  getRowTopOffset = null,
}) {
  if (!connections.length || !patchRack.length) return [];

  return connections
    .map((conn) => {
      const fromPos = resolveEndpointPosition(
        {
          instanceId: conn.fromModuleInstanceId,
          moduleId: conn.fromModuleId,
          moduleName: conn.fromModuleName,
          jackId: conn.fromJackId,
          jackCoords: conn.fromJackCoords,
        },
        patchRack,
        activeRack,
        getRowTopOffset
      );
      const toPos = resolveEndpointPosition(
        {
          instanceId: conn.toModuleInstanceId,
          moduleId: conn.toModuleId,
          moduleName: conn.toModuleName,
          jackId: conn.toJackId,
          jackCoords: conn.toJackCoords,
        },
        patchRack,
        activeRack,
        getRowTopOffset
      );

      if (!fromPos || !toPos) return null;

      return {
        id: conn.id,
        color: conn.color || "#00ffc4",
        x1: fromPos.x,
        y1: fromPos.y,
        x2: toPos.x,
        y2: toPos.y,
        d: buildCablePath(fromPos.x, fromPos.y, toPos.x, toPos.y),
        fromName: `${conn.fromModuleName || "Out"} (${conn.fromJackName || "Out"})`,
        toName: `${conn.toModuleName || "In"} (${conn.toJackName || "In"})`,
      };
    })
    .filter(Boolean);
}
