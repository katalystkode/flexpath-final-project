import { useContext } from "react";
import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useUndoRedo from "../hooks/useUndoRedo";
import useUndoRedoShortcuts from "../hooks/useUndoRedoShortcuts";
import useLocalStorage from "../hooks/useLocalStorage";
import useFetch from "../hooks/useFetch";
import useSortControl from "../hooks/useSortControl";
import useSearch, { getSearchModeConfig } from "../hooks/useSearch";
import useZoom from "../hooks/useZoom";
import useOutsideClick from "../hooks/useOutsideClick";
import useSmartPopover from "../hooks/useSmartPopover";
import useScrollToSelectedCard from "../hooks/useScrollToSelectedCard";
import useMarquee, { applyMarqueeMeasurement } from "../hooks/useMarquee";
import useWorkspacePan from "../hooks/useWorkspacePan";
import usePasswordChange from "../hooks/usePasswordChange";
import useConnectionForm from "../hooks/useConnectionForm";
import useInlineControlEdit from "../hooks/useInlineControlEdit";
import useFaderSlideGesture from "../hooks/useFaderSlideGesture";
import useControlKeyboardShortcuts from "../hooks/useControlKeyboardShortcuts";
import { useActiveRack, RACK_SYNC_DEBOUNCE_MS } from "../hooks/useActiveRack";
import { AuthProvider } from "../context/AuthContext";
import { DataContext } from "../context/DataContext";
import { RackContext, RackProvider } from "../context/RackContext";
import { usePatchStudio } from "../hooks/usePatchStudio";
import {
  usePatchStorage,
  unpackSavedPatch,
  upsertSavedPatchOnServer,
} from "../hooks/usePatchLibrary";
import { registerUser } from "../services/authService";

describe("Custom Hooks Suite", () => {
  it("useUndoRedo manages present, past, future, and commitSnapshot", () => {
    const { result } = renderHook(() => useUndoRedo({ count: 0 }));
    expect(result.current.state).toEqual({ count: 0 });
    expect(result.current.canUndo).toBe(false);

    act(() => {
      result.current.setState({ count: 1 });
    });
    expect(result.current.state).toEqual({ count: 1 });
    expect(result.current.canUndo).toBe(true);

    act(() => {
      result.current.commitSnapshot({ count: 1 });
      result.current.setState({ count: 2 }, false);
    });
    expect(result.current.state).toEqual({ count: 2 });

    act(() => {
      result.current.undo();
    });
    expect(result.current.state).toEqual({ count: 1 });
    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.redo();
    });
    expect(result.current.state).toEqual({ count: 2 });
  });

  it("useUndoRedoShortcuts triggers undo and redo on Ctrl+Z and Ctrl+Y", () => {
    const undoAction = vi.fn();
    const redoAction = vi.fn();
    renderHook(() =>
      useUndoRedoShortcuts({
        undoAction,
        redoAction,
        canUndo: true,
        canRedo: true,
      })
    );

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true }));
    expect(undoAction).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "y", ctrlKey: true }));
    expect(redoAction).toHaveBeenCalledTimes(1);
  });

  it("useLocalStorage reads and writes JSON values", () => {
    const { result } = renderHook(() =>
      useLocalStorage("test_key", { active: true })
    );
    expect(result.current[0]).toEqual({ active: true });

    act(() => {
      result.current[1]({ active: false });
    });
    expect(JSON.parse(localStorage.getItem("test_key"))).toEqual({ active: false });
  });

  it("useFetch skips null pre-auth URLs and attaches Bearer JWT headers when authenticated", async () => {
    const spy = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve([{ id: 1, name: "Plaits" }]),
      })
    );
    globalThis.fetch = spy;

    // Pre-login null URL should not trigger network request
    const { result: unauthResult } = renderHook(() => useFetch(null));
    expect(unauthResult.current[0]).toBeNull();
    expect(spy).not.toHaveBeenCalled();

    // Authenticated request attaches Authorization: Bearer <token>
    localStorage.setItem("eurorack_jwt_token", "test-jwt-123");
    const { result } = renderHook(() => useFetch("/api/modules"));
    await vi.waitFor(() => {
      expect(result.current[1]).toBe(false);
      expect(result.current[0]).toEqual([{ id: 1, name: "Plaits" }]);
    });
    expect(spy).toHaveBeenCalledWith(
      "/api/modules",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-jwt-123",
        }),
      })
    );
  });

  it("useSortControl toggles sort fields and order with localStorage persistence", () => {
    const { result } = renderHook(() =>
      useSortControl({
        storageKey: "test_sort",
        defaultSortBy: "name",
        defaultSortOrder: "asc",
      })
    );
    expect(result.current.sortBy).toBe("name");
    expect(result.current.sortOrder).toBe("asc");

    act(() => {
      result.current.handleSelectSort("name");
    });
    expect(result.current.sortOrder).toBe("desc");

    act(() => {
      result.current.handleSelectSort("date");
    });
    expect(result.current.sortBy).toBe("date");
    expect(result.current.sortOrder).toBe("desc");

    act(() => {
      result.current.handleSelectOrder("asc");
    });
    expect(result.current.sortOrder).toBe("asc");
  });

  it("useSearch and getSearchModeConfig query backend /api/modules LIKE endpoint and filter locally", async () => {
    vi.useFakeTimers();
    expect(getSearchModeConfig("/patch-studio").searchContext).toBe("studio");
    expect(getSearchModeConfig("/saved-patches").searchContext).toBe("patches");
    expect(getSearchModeConfig("/patch-vault").searchContext).toBe("vault");
    expect(getSearchModeConfig("/rack-manager").searchContext).toBe("global");

    const data = {
      allModules: [
        { id: 1, name: "Beads", brand: "Mutable Instruments", type: "Effect" },
        { id: 2, name: "Maths", brand: "Make Noise", type: "Utility" },
      ],
    };

    const spy = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [
        { id: 1, name: "Beads", brand: "Mutable Instruments", type: "Effect" },
      ],
    }));
    globalThis.fetch = spy;

    const { result } = renderHook(
      ({ q, type }) => useSearch(q, "global", data, type),
      { initialProps: { q: "beads", type: "Effect" } }
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining("/api/modules?query=beads&type=Effect"),
      expect.any(Object)
    );
    expect(result.current.results).toHaveLength(1);
    expect(result.current.results[0].name).toBe("Beads");
    vi.useRealTimers();
  });

  it("useZoom zooms in, zooms out, clamps scale, and handles slider/wheel", () => {
    const { result } = renderHook(() =>
      useZoom(1.0, 1.0, 2.0, 0.25, "test_zoom")
    );
    expect(result.current.zoomScale).toBe(1.0);

    act(() => {
      result.current.zoomIn();
    });
    expect(result.current.zoomScale).toBe(1.25);

    act(() => {
      result.current.zoomOut();
    });
    expect(result.current.zoomScale).toBe(1.0);

    act(() => {
      result.current.handleSliderChange({ target: { value: "150" } });
    });
    expect(result.current.zoomScale).toBe(1.5);

    act(() => {
      result.current.handleWheel({
        ctrlKey: true,
        deltaY: -100,
        preventDefault: vi.fn(),
      });
    });
    expect(result.current.zoomScale).toBe(1.75);
  });

  it("useOutsideClick, useSmartPopover, useMarquee, and useWorkspacePan work cleanly", () => {
    const onOutside = vi.fn();
    renderHook(() => useOutsideClick(".inside-box", onOutside, true));
    document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(onOutside).toHaveBeenCalled();

    const { result: pop } = renderHook(() => useSmartPopover());
    act(() => {
      pop.current.togglePopover(
        {
          stopPropagation: vi.fn(),
          currentTarget: {
            getBoundingClientRect: () => ({ bottom: 100, top: 50 }),
          },
        },
        "menu-1"
      );
    });
    expect(pop.current.openKey).toBe("menu-1");
    act(() => {
      pop.current.closePopover();
    });
    expect(pop.current.openKey).toBeNull();

    const container = document.createElement("div");
    const text = document.createElement("span");
    container.appendChild(text);
    applyMarqueeMeasurement(text, container);
    const { result: mq } = renderHook(() => useMarquee(["dep"]));
    expect(mq.current.remeasure).toBeTypeOf("function");

    const { result: pan } = renderHook(() => useWorkspacePan(1.2, vi.fn()));
    expect(pan.current.editorStyle.transform).toBe("scale(1.2)");

    const scrollBox = document.createElement("div");
    scrollBox.className = "sidebar-view";
    scrollBox.scrollTop = 300;
    scrollBox.scrollTo = vi.fn();
    scrollBox.getBoundingClientRect = () => ({ top: 0, height: 200 });
    const listBox = document.createElement("div");
    const card = document.createElement("div");
    card.className = "calibration-item";
    card.dataset.jackId = "j-top";
    card.getBoundingClientRect = () => ({ top: -250, height: 50 });
    listBox.appendChild(card);
    scrollBox.appendChild(listBox);

    renderHook(() =>
      useScrollToSelectedCard(
        { current: listBox },
        "j-top",
        (id) => `.calibration-item[data-jack-id="${id}"]`
      )
    );
    expect(scrollBox.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });

  it("usePasswordChange validates and submits password updates", async () => {
    globalThis.fetch = vi.fn(async (url, options = {}) => {
      if (String(url).endsWith("/auth/login")) {
        const body = JSON.parse(options.body || "{}");
        return body.password === "oldPassword" || body.password === "newPass123"
          ? {
              ok: true,
              status: 200,
              text: async () =>
                JSON.stringify({ accessToken: { token: "jwt-pw-token" } }),
            }
          : { ok: false, status: 401, text: async () => "" };
      }
      return { ok: true, status: 200, text: async () => "", json: async () => [] };
    });

    await registerUser({
      username: "kayla",
      email: "kayla@matrix.io",
      password: "oldPassword",
    });

    const { result } = renderHook(() => usePasswordChange("kayla"));
    act(() => {
      result.current.togglePasswordForm();
      result.current.setCurrentPassword("oldPassword");
      result.current.setNewPassword("newPass123");
      result.current.setConfirmPassword("mismatch");
    });

    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      await result.current.handlePasswordSubmit({ preventDefault: vi.fn() });
    });
    errSpy.mockRestore();
    expect(result.current.passwordStatus.type).toBe("error");

    act(() => {
      result.current.setConfirmPassword("newPass123");
    });
    await act(async () => {
      await result.current.handlePasswordSubmit({ preventDefault: vi.fn() });
    });
    expect(result.current.passwordStatus.type).toBe("success");
  });

  it("useConnectionForm resolves available output and input jacks", () => {
    const rack = [
      {
        instanceId: "mod-1",
        id: 1,
        name: "Plaits",
        brand: "Mutable Instruments",
        calibration: {
          jacks: [{ id: "j-out", name: "Out", type: "output", signalType: "audio" }],
        },
      },
      {
        instanceId: "mod-2",
        id: 2,
        name: "Beads",
        brand: "Mutable Instruments",
        calibration: {
          jacks: [{ id: "j-in", name: "In L", type: "input", signalType: "audio" }],
        },
      },
    ];

    const { result } = renderHook(() =>
      useConnectionForm({ patchRack: rack, activeRack: rack })
    );
    expect(result.current.fromModuleOptions).toHaveLength(2);
    expect(result.current.outputJackOptions[0].label).toBe("Out");
    expect(result.current.inputJackOptions[0].label).toBe("In L");
  });

  it("useActiveRack, usePatchStudio, and usePatchStorage perform full CRUD", async () => {
    const catalog = [
      { id: 1, name: "Plaits", brand: "Mutable Instruments", hp: 12, u: 3 },
      { id: 2, name: "Beads", brand: "Mutable Instruments", hp: 14, u: 3 },
    ];

    const { result: rackHook } = renderHook(() =>
      useActiveRack("kaotic", catalog, true)
    );
    let added;
    act(() => {
      added = rackHook.current.addModuleToRack(catalog[0]);
    });
    expect(rackHook.current.activeRack).toHaveLength(1);
    expect(rackHook.current.activeModule.instanceId).toBe(added.instanceId);

    // Inspecting another user's module via Admin Console tracks its own undo/redo history
    const foreignMod = {
      ...catalog[1],
      instanceId: "foreign-beads-1",
      username: "otheruser",
      calibration: { isLocked: false, jacks: [], customControls: [] },
    };
    act(() => {
      rackHook.current.setActiveModule(foreignMod);
    });
    expect(rackHook.current.activeModule.instanceId).toBe("foreign-beads-1");
    expect(rackHook.current.canUndo).toBe(false);

    act(() => {
      rackHook.current.setActiveModule({
        ...foreignMod,
        calibration: {
          isLocked: false,
          jacks: [{ id: "j-1", name: "In L", type: "input", x: 25, y: 75 }],
          customControls: [],
        },
      });
    });
    expect(rackHook.current.canUndo).toBe(true);
    expect(rackHook.current.activeModule.calibration.jacks).toHaveLength(1);

    act(() => {
      rackHook.current.undoAction();
    });
    expect(rackHook.current.activeModule.calibration.jacks).toHaveLength(0);
    expect(rackHook.current.canRedo).toBe(true);

    act(() => {
      rackHook.current.redoAction();
    });
    expect(rackHook.current.activeModule.calibration.jacks).toHaveLength(1);

    act(() => {
      rackHook.current.setActiveModule(added);
      rackHook.current.removeModuleFromRack(added.instanceId);
    });
    expect(rackHook.current.activeRack).toHaveLength(0);

    // usePatchStudio
    const { result: studio } = renderHook(() => usePatchStudio("kayla"));
    act(() => {
      studio.current.setCaseHp(84);
      studio.current.addModuleToPatchRack({
        ...catalog[0],
        instanceId: "p-1",
      });
      studio.current.addModuleToPatchRack({
        ...catalog[1],
        instanceId: "p-2",
      });
    });
    expect(studio.current.caseHp).toBe(84);
    expect(studio.current.patchRack).toHaveLength(2);

    let conn;
    let conn2;
    act(() => {
      conn = studio.current.addConnection({
        fromModuleInstanceId: "p-1",
        toModuleInstanceId: "p-2",
      });
      conn2 = studio.current.addConnection({
        fromModuleInstanceId: "p-2",
        toModuleInstanceId: "p-1",
      });
      studio.current.updateKnobValue("p-1", "k-1", 45);
      studio.current.updateCustomValue("p-1", "c-1", "Chord");
      studio.current.moveModuleHp("p-2", 0, 20);
      studio.current.reorderPatchRack("p-2", "p-1", "move-hp", 0, 0);
    });
    expect(studio.current.connections).toHaveLength(2);

    act(() => {
      studio.current.reorderConnections(conn2.id, conn.id, "before");
    });
    expect(studio.current.connections.map((c) => c.id)).toEqual([
      conn2.id,
      conn.id,
    ]);

    act(() => {
      studio.current.updateConnection({ id: conn.id, color: "#ff007f" });
      studio.current.removeConnection(conn.id);
      studio.current.removeConnection(conn2.id);
    });
    expect(studio.current.connections).toHaveLength(0);

    act(() => {
      studio.current.removeModuleFromPatchRack("p-1");
      studio.current.clearPatch();
    });
    expect(studio.current.patchRack).toHaveLength(0);

    // usePatchStorage
    const unpacked = unpackSavedPatch({
      id: "patch-1",
      username: "kayla",
      name: "Drone",
      isPublic: true,
      patchData: JSON.stringify({ bpm: 120, patchRack: [], connections: [] }),
    });
    expect(unpacked.bpm).toBe(120);
    await upsertSavedPatchOnServer(unpacked, "kayla");

    const { result: storage } = renderHook(() => usePatchStorage("kayla"));
    act(() => {
      storage.current.setSavedPatches([unpacked]);
      storage.current.syncPublicPatch(unpacked);
    });
    expect(storage.current.savedPatches).toHaveLength(1);
    expect(storage.current.publicPatches).toHaveLength(1);

    act(() => {
      storage.current.togglePatchVisibility("patch-1");
      storage.current.savePublicPatchToLibrary(unpacked);
      storage.current.removePublicPatch("patch-1");
    });
    expect(storage.current.savedPatches.length).toBeGreaterThanOrEqual(2);
  });

  it("upsertSavedPatchOnServer aborts POST/PUT writes when backend returns 401 or 403 Forbidden", async () => {
    const patch = unpackSavedPatch({
      id: "protected-patch",
      username: "admin",
      name: "Admin Only Patch",
      isPublic: false,
      patchData: "{}",
    });
    const forbiddenCalls = [];
    localStorage.setItem("eurorack_jwt_token", "user-jwt");
    globalThis.fetch = vi.fn(async (url, opts = {}) => {
      forbiddenCalls.push({
        url: String(url),
        method: opts.method || "GET",
        auth: opts.headers?.Authorization,
      });
      return { ok: false, status: 403, text: async () => "Access denied" };
    });

    await upsertSavedPatchOnServer(patch, "admin");
    const patchWriteCalls = forbiddenCalls.filter(
      (c) =>
        c.url.includes("/api/saved-patches") &&
        (c.method === "POST" || c.method === "PUT")
    );
    expect(patchWriteCalls).toHaveLength(0);
    expect(
      forbiddenCalls.some((c) => c.auth === "Bearer user-jwt")
    ).toBe(true);
  });

  it("useInlineControlEdit renames, flips control types/signals, and advances on Save & Next", () => {
    const jacks = [
      { id: "j-1", name: "Jack 1", type: "input", signalType: "cv", x: 20, y: 80, size: "2.625rem" },
      { id: "j-2", name: "Jack 2", type: "output", signalType: "audio", x: 80, y: 80, size: "2.625rem" },
    ];
    let activeMod = {
      instanceId: "mod-1",
      calibration: { isLocked: false, jacks, customControls: [] },
    };
    const commitCalibration = vi.fn((nextCal) => {
      activeMod = { ...activeMod, calibration: nextCal };
    });
    const selectControl = vi.fn();

    const { result, rerender } = renderHook(
      ({ mod }) =>
        useInlineControlEdit({
          activeModule: mod,
          isLocked: false,
          orderedEditableItems: mod.calibration.jacks,
          commitCalibration,
          selectControl,
        }),
      { initialProps: { mod: activeMod } }
    );

    act(() => {
      result.current.startEditing(jacks[0]);
    });
    expect(result.current.editingId).toBe("j-1");

    act(() => {
      result.current.setDraftName("1V/Oct");
      result.current.setDraftType("output");
      result.current.setDraftSignal("both");
    });

    // Save & Next (+1) commits j-1 and jumps straight to j-2
    act(() => {
      result.current.saveEditing(1);
    });
    expect(commitCalibration).toHaveBeenCalledTimes(1);
    expect(activeMod.calibration.jacks[0]).toMatchObject({
      name: "1V/Oct",
      type: "output",
      signalType: "both",
    });
    expect(result.current.editingId).toBe("j-2");
    expect(selectControl).toHaveBeenLastCalledWith("j-2");

    rerender({ mod: activeMod });
    act(() => {
      result.current.setDraftType("fader");
      result.current.setDraftRotation(45);
    });
    act(() => {
      result.current.saveEditing(0);
    });
    expect(activeMod.calibration.jacks[1].type).toBe("fader");
    expect(activeMod.calibration.jacks[1].rotation).toBe(45);
    expect(typeof activeMod.calibration.jacks[1].size).toBe("number");
    expect(result.current.editingId).toBeNull();
  });

  it("useFaderSlideGesture slides rotated faders and resets to center on double-click", () => {
    const onUpdateKnobValue = vi.fn();
    const mod = {
      instanceId: "pizza-1",
      knobValues: { "f-1": 20 },
    };
    const fader = { id: "f-1", name: "Shape", type: "fader", rotation: 45, size: 112 };

    const { result } = renderHook(() =>
      useFaderSlideGesture({
        module: mod,
        isConnectionsLocked: false,
        onUpdateKnobValue,
      })
    );

    const wrapper = document.createElement("div");
    const travel = document.createElement("div");
    travel.className = "fader-cap-travel";
    const cap = document.createElement("div");
    cap.setAttribute("data-fader-cap", "true");
    travel.appendChild(cap);
    wrapper.appendChild(travel);

    act(() => {
      result.current.handleFaderMouseDown(
        {
          clientX: 100,
          clientY: 100,
          currentTarget: wrapper,
          preventDefault: vi.fn(),
          stopPropagation: vi.fn(),
        },
        fader
      );
      window.dispatchEvent(
        new MouseEvent("mousemove", { clientX: 140, clientY: 60 })
      );
      window.dispatchEvent(new MouseEvent("mouseup"));
    });

    expect(onUpdateKnobValue).toHaveBeenCalledWith(
      "pizza-1",
      "f-1",
      expect.any(Number)
    );

    act(() => {
      result.current.handleFaderDoubleClick(
        { preventDefault: vi.fn(), stopPropagation: vi.fn() },
        fader
      );
    });
    expect(onUpdateKnobValue).toHaveBeenLastCalledWith("pizza-1", "f-1", 0);
  });

  it("useControlKeyboardShortcuts records 1 Undo per tap, 1 Undo per held glide, debounces backend writes, and triggers Delete/Backspace", async () => {
    vi.useFakeTimers();
    const putCalls = [];
    const onDeleteControl = vi.fn();
    globalThis.fetch = vi.fn(async (url, opts = {}) => {
      if (opts.method === "PUT" || opts.method === "POST") {
        putCalls.push({ url: String(url), method: opts.method });
      }
      return {
        ok: true,
        status: 200,
        json: async () => [],
        text: async () => "{}",
      };
    });

    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({ username: "kayla", role: "USER" })
    );

    const catalog = [
      { id: 10, name: "Pizza", brand: "Bastl", hp: 8, u: 3 },
    ];

    function NudgeHarness() {
      const rack = useContext(RackContext);
      useControlKeyboardShortcuts({
        activeModule: rack.activeModule,
        selectedJackId: "f-pizza",
        isModalOpen: false,
        onDeleteControl,
      });
      return rack;
    }

    const { result } = renderHook(() => NudgeHarness(), {
      wrapper: ({ children }) => (
        <AuthProvider>
          <DataContext.Provider value={{ allModules: catalog }}>
            <RackProvider>{children}</RackProvider>
          </DataContext.Provider>
        </AuthProvider>
      ),
    });

    act(() => {
      const added = result.current.addModuleToRack({
        ...catalog[0],
        calibration: {
          isLocked: false,
          jacks: [
            { id: "f-pizza", name: "Shape", type: "fader", x: 50, y: 50, size: 80, rotation: 45 },
          ],
          customControls: [],
        },
      });
      result.current.setActiveModule(added);
    });

    // Clear initial add sync
    await act(async () => {
      vi.advanceTimersByTime(RACK_SYNC_DEBOUNCE_MS + 50);
    });
    putCalls.length = 0;

    // Two distinct taps
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", repeat: false, bubbles: true })
      );
    });
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", repeat: false, bubbles: true })
      );
    });

    expect(result.current.activeModule.calibration.jacks[0].x).toBe(50.5);
    expect(putCalls).toHaveLength(0);

    act(() => {
      result.current.undoAction();
    });
    expect(result.current.activeModule.calibration.jacks[0].x).toBe(50.25);

    // Held key glide
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", repeat: false, bubbles: true })
      );
    });
    for (let i = 0; i < 3; i++) {
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", repeat: true, bubbles: true })
        );
      });
    }
    expect(result.current.activeModule.calibration.jacks[0].y).toBe(51);

    act(() => {
      result.current.undoAction();
    });
    expect(result.current.activeModule.calibration.jacks[0].y).toBe(50);
    expect(putCalls).toHaveLength(0);

    await act(async () => {
      vi.advanceTimersByTime(RACK_SYNC_DEBOUNCE_MS + 50);
    });
    expect(putCalls).toHaveLength(1);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
    });
    expect(onDeleteControl).toHaveBeenCalledTimes(2);
    expect(onDeleteControl).toHaveBeenCalledWith(
      expect.objectContaining({ id: "f-pizza", name: "Shape" })
    );

    vi.useRealTimers();
  });

  it("useControlKeyboardShortcuts ignores keystrokes typed inside input fields", () => {
    const setActiveRack = vi.fn();
    const mod = {
      instanceId: "m-1",
      username: "kayla",
      calibration: {
        isLocked: false,
        jacks: [{ id: "j-1", name: "In", type: "input", x: 40, y: 40 }],
        customControls: [],
      },
    };
    renderHook(
      () =>
        useControlKeyboardShortcuts({
          activeModule: mod,
          selectedJackId: "j-1",
          isModalOpen: false,
        }),
      {
        wrapper: ({ children }) => (
          <AuthProvider>
            <RackContext.Provider
              value={{
                activeModule: mod,
                setActiveRack,
                setActiveModule: vi.fn(),
                isEditingForeign: false,
              }}
            >
              {children}
            </RackContext.Provider>
          </AuthProvider>
        ),
      }
    );

    const input = document.createElement("input");
    document.body.appendChild(input);
    act(() => {
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })
      );
    });
    expect(setActiveRack).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });
});
