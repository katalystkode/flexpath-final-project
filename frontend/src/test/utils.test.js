import { describe, it, expect } from "vitest";
import {
  CASE_SIZES,
  DEFAULT_CASE_HP,
  getModuleU,
  getRowHeightRem,
  generateSlugId,
  getRemInPixels,
  groupModulesByRow,
  placeNewModuleInRack,
  normalizeRows,
  reorderPatchModules,
  moveModuleByHp,
} from "../utils/patchLayoutUtils";
import {
  isSameModuleModel,
  getCalibrationControlCount,
  reconcileRackCalibrations,
  syncCalibrationToRack,
  getModuleCopyNumbers,
  formatShortDate,
  CALIBRATION_CATEGORIES,
  getCalibrationBadgeConfig,
  getDefaultControlSize,
  fitFaderSizeToContainer,
  resolveRecentControlSize,
  saveRecentControlSize,
  getCustomSwitchPositions,
  getDefaultSwitchPositions,
  getSwitchPositionFieldLabels,
  resolveSwitchPositions,
  resolveSwitchPositionIndex,
  cycleSwitchPositionIndex,
  getModuleSwitches,
  getControlScalePercent,
  getControlMatchPeers,
  sortRackModules,
  filterRackModules,
  getModuleCustomControls,
  setControlHoverGlow,
  getModuleKey,
  readGlobalAdminCalibrations,
  findGlobalAdminCalibration,
  GLOBAL_CALIBRATIONS_KEY,
} from "../utils/moduleCalibrationUtils";
import {
  getHpWidthPx,
  getEurorackRowHeightPx,
  getTheoreticalRowTopPx,
  calculateCableSag,
  buildCablePath,
  resolveJackPosition,
  computeCableTrajectories,
} from "../utils/patchCableUtils";

describe("patchLayoutUtils", () => {
  it("resolves 1U and 3U module heights and row heights", () => {
    expect(CASE_SIZES).toEqual([48, 60, 84, 104]);
    expect(DEFAULT_CASE_HP).toBe(48);
    expect(getModuleU(null)).toBe(3);
    expect(getModuleU({ u: 1 })).toBe(1);
    expect(getModuleU({ u: 3 })).toBe(3);
    expect(getModuleU({ name: "Quadratt 1U" })).toBe(1);
    expect(getModuleU({ id: "intellijel-1u" })).toBe(1);
    expect(getModuleU({ name: "Plaits" })).toBe(3);
    expect(getRowHeightRem(1)).toBeLessThan(getRowHeightRem(3));
    expect(getRemInPixels()).toBeGreaterThan(0);
  });

  it("generates human-readable slug IDs", () => {
    const slug = generateSlugId("Mutable Instruments Beads!", "mod");
    expect(slug).toMatch(/^mutable-instrume-[a-z0-9]+$/);
    const fallbackSlug = generateSlugId("", "patch");
    expect(fallbackSlug).toMatch(/^patch-[a-z0-9]+$/);
  });

  it("groups, places, normalizes, reorders, and nudges modules across 1U and 3U rows", () => {
    expect(groupModulesByRow([])[0].modules).toEqual([]);

    let rack = [];
    const mod3U = { instanceId: "m1", id: 1, name: "Plaits", hp: 12, u: 3 };
    const mod3U2 = { instanceId: "m2", id: 2, name: "Beads", hp: 14, u: 3 };
    const mod1U = { instanceId: "m3", id: 3, name: "Quadratt 1U", hp: 14, u: 1 };

    rack = placeNewModuleInRack(rack, mod3U, 48);
    expect(rack).toHaveLength(1);
    expect(rack[0].row).toBe(0);
    expect(rack[0].hpPosition).toBe(0);

    rack = placeNewModuleInRack(rack, mod3U2, 48);
    expect(rack).toHaveLength(2);
    expect(rack[1].hpPosition).toBe(12);

    // Adding a 1U module places a 1U row at row 0 above the 3U row
    rack = placeNewModuleInRack(rack, mod1U, 48);
    expect(rack).toHaveLength(3);
    const rows = groupModulesByRow(rack);
    expect(rows[0].rowU).toBe(1);
    expect(rows[1].rowU).toBe(3);

    // Move module by HP without collision
    const moved = moveModuleByHp(rack, "m2", 1, 20, 48);
    expect(moved.find((m) => m.instanceId === "m2").hpPosition).toBe(20);

    // Collision guard blocks overlap with m1 (0..12)
    const blocked = moveModuleByHp(moved, "m2", 1, 4, 48);
    expect(blocked.find((m) => m.instanceId === "m2").hpPosition).toBe(20);

    // Reorder modes
    const reorderedHp = reorderPatchModules(moved, "m2", "m1", "move-hp", 1, 0, 48);
    expect(reorderedHp.find((m) => m.instanceId === "m2").hpPosition).toBe(0);

    const reorderedBelow = reorderPatchModules(reorderedHp, "m2", "m1", "below", 1, 0, 48);
    expect(reorderedBelow.length).toBe(3);

    const reorderedAbove = reorderPatchModules(reorderedBelow, "m2", "m1", "row-above", 1, 0, 48);
    expect(reorderedAbove.length).toBe(3);

    const reorderedRowBelow = reorderPatchModules(reorderedAbove, "m2", "m1", "row-below", 1, 0, 48);
    expect(reorderedRowBelow.length).toBe(3);

    const reorderedBottom = reorderPatchModules(reorderedRowBelow, "m2", "m1", "new-row-bottom", 1, 0, 48);
    expect(reorderedBottom.length).toBe(3);

    // Wrap overflowing row when capacity shrinks
    const wrapped = normalizeRows(
      [
        { instanceId: "a", hp: 30, u: 3, row: 0, hpPosition: 0 },
        { instanceId: "b", hp: 30, u: 3, row: 0, hpPosition: 30 },
      ],
      48
    );
    expect(wrapped[0].row).toBe(0);
    expect(wrapped[1].row).toBe(1);
  });
});

describe("moduleCalibrationUtils", () => {
  it("compares models, counts controls, reconciles duplicates, and syncs calibrations", () => {
    const modA = {
      instanceId: "beads-1",
      id: 10,
      name: "Beads",
      brand: "Mutable Instruments",
      username: "kayla",
      calibration: {
        jacks: [{ id: "j1", type: "input", name: "In L" }],
        customControls: [{ id: "c1", type: "custom", name: "Quality" }],
      },
    };
    const modB = {
      instanceId: "beads-2",
      id: 10,
      name: "Beads",
      brand: "Mutable Instruments",
      username: "kayla",
      calibration: { jacks: [], customControls: [] },
    };
    const foreignMod = { ...modB, username: "other" };

    expect(isSameModuleModel(modA, modB)).toBe(true);
    expect(isSameModuleModel(modA, foreignMod)).toBe(false);
    expect(getCalibrationControlCount(modA.calibration)).toBe(2);
    expect(getCalibrationControlCount(null)).toBe(0);

    const reconciled = reconcileRackCalibrations([modA, modB]);
    expect(getCalibrationControlCount(reconciled[1].calibration)).toBe(2);

    const updatedCal = {
      jacks: [
        { id: "j1", type: "input", name: "In L" },
        { id: "j2", type: "output", name: "Out L" },
      ],
      customControls: [],
    };
    const synced = syncCalibrationToRack([modA, modB], modA, updatedCal);
    expect(synced[0].calibration.jacks).toHaveLength(2);
    expect(synced[1].calibration.jacks).toHaveLength(2);

    const copies = getModuleCopyNumbers([modA, modB]);
    expect(copies).toEqual({ "beads-1": 1, "beads-2": 2 });
  });

  it("formats dates, badges, sorting, custom controls, hover glow, and admin calibrations", () => {
    const thisYear = new Date().getFullYear();
    expect(formatShortDate(`${thisYear}-05-09T12:00:00Z`)).toMatch(/^\d+\/\d+$/);
    expect(formatShortDate("2022-05-09T12:00:00Z")).toMatch(/^\d+\/\d+\/22$/);
    expect(formatShortDate("")).toBe("");

    CALIBRATION_CATEGORIES.forEach((cat) => {
      expect(typeof cat.filter).toBe("function");
    });

    const attenBadge = getCalibrationBadgeConfig(
      { type: "attenuator", name: "FM" },
      CALIBRATION_CATEGORIES[2]
    );
    expect(attenBadge.badgeLabel).toBe("ATTEN");
    expect(attenBadge.isAtten).toBe(true);

    const faderBadge = getCalibrationBadgeConfig(
      { type: "fader", name: "Crossfader", rotation: 45 },
      CALIBRATION_CATEGORIES[3]
    );
    expect(faderBadge.badgeLabel).toBe("FADER");
    expect(faderBadge.isFader).toBe(true);

    expect(getDefaultControlSize("knob")).toBe(96);
    expect(getDefaultControlSize("attenuator")).toBe(32);
    expect(getDefaultControlSize("fader")).toBe(112);
    saveRecentControlSize("fader", 290);
    expect(resolveRecentControlSize("fader", [])).toBe(290);
    const pizzaMod = { name: "Pizza", hp: 8, u: 3 };
    const downsizedHoriz = resolveRecentControlSize("fader", [], null, {
      module: pizzaMod,
      rotation: 90,
      x: 50,
      y: 50,
    });
    expect(downsizedHoriz).toBeLessThan(160);
    expect(
      fitFaderSizeToContainer(290, { name: "Quadratt 1U", hp: 14, u: 1 }, 0)
    ).toBeLessThan(150);
    expect(getControlScalePercent({ type: "fader", size: 112 })).toBe(100);
    expect(
      getControlMatchPeers({ id: "f1", type: "fader" }, [
        { id: "f1", type: "fader", name: "A" },
        { id: "f2", type: "fader", name: "B" },
        { id: "k1", type: "knob", name: "C" },
      ])
    ).toHaveLength(1);

    const customBadge = getCalibrationBadgeConfig(
      { type: "custom", name: "Mode" },
      CALIBRATION_CATEGORIES[4]
    );
    expect(customBadge.badgeLabel).toBe("MODE");

    const list = [
      { name: "Zebra", brand: "Make Noise" },
      { name: "Alpha", brand: "Intellijel" },
    ];
    expect(sortRackModules(list, "name", "asc")[0].name).toBe("Alpha");
    expect(sortRackModules(list, "brand", "desc")[0].brand).toBe("Make Noise");

    const modWithCustom = {
      instanceId: "m1",
      id: "plaits",
      calibration: { customControls: [{ id: "c1", type: "custom", name: "Model" }] },
    };
    expect(getModuleCustomControls(modWithCustom, [modWithCustom])).toHaveLength(1);

    const el = document.createElement("div");
    el.className = "jack-wrapper";
    el.dataset.jackId = "j-test";
    document.body.appendChild(el);
    setControlHoverGlow("j-test", true);
    expect(el.classList.contains("svg-hover-glow")).toBe(true);
    setControlHoverGlow("j-test", false);
    expect(el.classList.contains("svg-hover-glow")).toBe(false);
    document.body.removeChild(el);

    localStorage.setItem(
      GLOBAL_CALIBRATIONS_KEY,
      JSON.stringify({
        plaits: { jacks: [{ id: "j1", type: "output" }], customControls: [] },
      })
    );
    expect(getModuleKey({ id: "Plaits" })).toBe("plaits");
    expect(readGlobalAdminCalibrations().plaits.jacks).toHaveLength(1);
    expect(findGlobalAdminCalibration({ id: "plaits" }).jacks).toHaveLength(1);
  });
});

describe("patchCableUtils", () => {
  it("calculates cable sag, Bezier paths, jack positions, and full cable trajectories", () => {
    expect(getHpWidthPx()).toBeGreaterThan(0);
    expect(getEurorackRowHeightPx(3)).toBeGreaterThan(getEurorackRowHeightPx(1));

    const sag = calculateCableSag(10, 20, 250, 120);
    expect(sag).toBeGreaterThanOrEqual(38);
    expect(sag).toBeLessThanOrEqual(190);

    const path = buildCablePath(10, 20, 250, 120);
    expect(path).toContain("M 10");
    expect(path).toContain("C ");

    const patchRack = [
      {
        instanceId: "osc-1",
        id: 1,
        name: "Plaits",
        hp: 12,
        u: 3,
        row: 0,
        hpPosition: 0,
        calibration: { jacks: [{ id: "out-1", type: "output", x: 50, y: 80 }] },
      },
      {
        instanceId: "fx-1",
        id: 2,
        name: "Beads",
        hp: 14,
        u: 3,
        row: 0,
        hpPosition: 12,
        calibration: { jacks: [{ id: "in-1", type: "input", x: 25, y: 75 }] },
      },
    ];

    expect(getTheoreticalRowTopPx(1, patchRack)).toBeGreaterThan(0);
    const pos = resolveJackPosition(patchRack[0], 50, 80, 22);
    expect(pos.x).toBeGreaterThan(0);
    expect(pos.y).toBeGreaterThan(0);

    const trajectories = computeCableTrajectories({
      connections: [
        {
          id: "conn-1",
          color: "#ff007f",
          fromModuleInstanceId: "osc-1",
          fromModuleName: "Plaits",
          fromJackId: "out-1",
          fromJackName: "Out",
          toModuleInstanceId: "fx-1",
          toModuleName: "Beads",
          toJackId: "in-1",
          toJackName: "In L",
        },
      ],
      patchRack,
      activeRack: patchRack,
    });
    expect(trajectories).toHaveLength(1);
    expect(trajectories[0].id).toBe("conn-1");
    expect(trajectories[0].d).toContain("M ");
  });

  it("resolves switch defaults, field labels, cycling, and subtitles", () => {
    expect(getDefaultSwitchPositions("lever", "vertical", true)).toEqual([
      "Up",
      "Center",
      "Down",
    ]);
    expect(getDefaultSwitchPositions("slider", "horizontal", true)).toEqual([
      "Left",
      "Right",
    ]);
    expect(getSwitchPositionFieldLabels("horizontal", 3)).toEqual([
      "Left position",
      "Center position",
      "Right position",
    ]);

    const lever = {
      id: "sw-1",
      type: "switch",
      name: "Algo",
      switchStyle: "lever",
      orientation: "vertical",
      positions: ["VO", "", "PM"],
    };
    expect(resolveSwitchPositions(lever)).toEqual(["VO", "Center", "PM"]);
    expect(resolveSwitchPositionIndex(lever, 99)).toBe(0);
    expect(cycleSwitchPositionIndex(lever, 0)).toBe(1);
    expect(cycleSwitchPositionIndex(lever, 2)).toBe(0);
    expect(getCustomSwitchPositions(lever)).toEqual(["VO", "Center", "PM"]);

    const slider = {
      id: "sw-2",
      type: "switch",
      name: "Bypass",
      switchStyle: "slider",
      orientation: "horizontal",
      positions: ["Off", "On"],
    };
    expect(cycleSwitchPositionIndex(slider, 0)).toBe(1);
    expect(cycleSwitchPositionIndex(slider, 1)).toBe(0);
    expect(getCustomSwitchPositions(slider)).toEqual(["Off", "On"]);
    expect(
      getCustomSwitchPositions({
        type: "switch",
        switchStyle: "slider",
        orientation: "horizontal",
        positions: ["Left", "Right"],
      })
    ).toEqual([]);
    expect(
      getModuleSwitches({ instanceId: "m1", calibration: { jacks: [lever, slider] } })
    ).toHaveLength(2);

    const rackList = [
      { id: 1, name: "Beads", brand: "Mutable Instruments" },
      { id: 2, name: "Filter 8", brand: "Joranalogue" },
      { id: 3, name: "Batumi", brand: "Xaoc Devices" },
      { id: 4, name: "Hertz Donut", brand: "Industrial Music Electronics" },
    ];
    expect(filterRackModules(rackList, "f", "name").map((m) => m.name)).toEqual([
      "Filter 8",
    ]);
    expect(filterRackModules(rackList, "x", "brand").map((m) => m.name)).toEqual([
      "Batumi",
    ]);
    expect(filterRackModules(rackList, "hertz", "brand").map((m) => m.name)).toEqual([
      "Hertz Donut",
    ]);
    expect(filterRackModules(rackList, "", "name")).toHaveLength(4);
  });
});
