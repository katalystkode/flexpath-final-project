import { useEffect, useMemo, useRef, useCallback } from "react";
import useLocalStorage from "./useLocalStorage";
import useUndoRedo from "./useUndoRedo";
import { getStorageKey, authFetch } from "../services/authService";
import {
  GLOBAL_CALIBRATION_ADMIN,
  DEFAULT_CALIBRATION,
  getModuleKey,
  cloneCalibration,
  serializeCalibration,
  isForeignModule,
  enrichRackModule,
  persistGlobalAdminCalibrations,
  findGlobalAdminCalibration,
  reconcileRackCalibrations,
  isSameModuleModel,
  getCalibrationControlCount,
  sortRackModules,
} from "../utils/moduleCalibrationUtils";
import { generateSlugId } from "../utils/patchLayoutUtils";

const API_URL = import.meta.env.VITE_API_URL || "";
export const RACK_SYNC_DEBOUNCE_MS = 1500;

// Loads the user's cached active rack from localStorage for instant initial render
function readInitialRack(rackStorageKey, ownerUsername) {
  try {
    const saved = localStorage.getItem(rackStorageKey);
    const parsed = saved ? JSON.parse(saved) : [];
    const list = (Array.isArray(parsed) ? parsed : []).map((m) =>
      ownerUsername && !m.username ? { ...m, username: ownerUsername } : m
    );
    return reconcileRackCalibrations(list);
  } catch (e) {
    console.error("Error reading initial rack from localStorage:", e);
    return [];
  }
}

// Fetches all rack module rows belonging to a user from /api/rack-modules/user/{username}
async function fetchUserRackRows(targetUsername) {
  const res = await authFetch(
    `${API_URL}/api/rack-modules/user/${encodeURIComponent(targetUsername)}`
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return Array.isArray(rows) ? rows : null;
}

// Upserts a single rack module record (PUT when known on server, POST if new) to /api/rack-modules
async function upsertRackModuleOnServer(
  mod,
  ownerUsername,
  knownServerIds = null,
  keepalive = false
) {
  if (!mod?.instanceId || !mod?.id || !ownerUsername) return;
  const instanceKey = String(mod.instanceId);
  const encodedId = encodeURIComponent(instanceKey);
  const payload = {
    instanceId: mod.instanceId,
    username: ownerUsername,
    moduleId: mod.id,
    calibration: mod.calibration || DEFAULT_CALIBRATION,
  };

  if (knownServerIds?.has(instanceKey)) {
    const putRes = await authFetch(`${API_URL}/api/rack-modules/${encodedId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive,
    });
    if (putRes.status !== 404) return;
  } else if (!keepalive) {
    const checkRes = await authFetch(`${API_URL}/api/rack-modules/${encodedId}`);
    if (checkRes.status === 401 || checkRes.status === 403) return;
    const exists =
      checkRes.status !== 404 && checkRes.ok && Boolean(await checkRes.text());
    if (exists) {
      knownServerIds?.add(instanceKey);
      await authFetch(`${API_URL}/api/rack-modules/${encodedId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return;
    }
  }

  const postRes = await authFetch(`${API_URL}/api/rack-modules`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive,
  });
  if (postRes.ok) {
    knownServerIds?.add(instanceKey);
  }
}

// Manages the user's active rack inventory, selected module, undo/redo history, and backend calibration sync
export function useActiveRack(username, allModules = [], isAdmin = false) {
  const rackStorageKey = getStorageKey("eurorack_active_rack", username);
  const lockStorageKey = getStorageKey("eurorack_active_rack_locked", username);
  const selectedIdKey = getStorageKey("eurorack_selected_module_id", username);
  const activeUserLower = String(username || "").trim().toLowerCase();
  const isAdminAccount = Boolean(
    isAdmin || activeUserLower === GLOBAL_CALIBRATION_ADMIN
  );

  const serverCalibrationsRef = useRef({});
  const syncedJsonByInstanceRef = useRef({});
  const knownServerIdsRef = useRef(new Set());
  const foreignSyncedJsonRef = useRef(null);
  const syncTimerRef = useRef(null);
  const foreignSyncTimerRef = useRef(null);
  const latestRackRef = useRef(null);
  const pendingOwnerRef = useRef(username);
  const usernameRef = useRef(username);
  usernameRef.current = username;
  const isAdminAccountRef = useRef(isAdminAccount);
  isAdminAccountRef.current = isAdminAccount;
  const allModulesRef = useRef(allModules);
  allModulesRef.current = allModules;

  const initialRack = useMemo(
    () => readInitialRack(rackStorageKey, username),
    [rackStorageKey, username]
  );

  const {
    state: activeRack,
    setState: setActiveRack,
    undo: undoRack,
    redo: redoRack,
    canUndo: canUndoRack,
    canRedo: canRedoRack,
  } = useUndoRedo(initialRack);

  // Dedicated undo/redo history for another user's module opened via Admin Console
  const {
    state: foreignModule,
    setState: setForeignModule,
    reset: resetForeignModule,
    undo: undoForeign,
    redo: redoForeign,
    canUndo: canUndoForeign,
    canRedo: canRedoForeign,
  } = useUndoRedo(null);

  const [isRackLocked, setIsRackLocked] = useLocalStorage(lockStorageKey, false);
  const [ownActiveId, setOwnActiveId] = useLocalStorage(selectedIdKey, null);

  // Derive the user's selected rack module directly from activeRack so edits and undo/redo stay instantly aligned
  const ownActiveModule = useMemo(() => {
    if (!activeRack?.length) return null;
    return (
      activeRack.find((m) => m.instanceId === ownActiveId) ||
      sortRackModules(activeRack)[0]
    );
  }, [activeRack, ownActiveId]);

  const isEditingForeign = Boolean(foreignModule);
  const activeModule = isEditingForeign ? foreignModule : ownActiveModule;

  const activeModuleRef = useRef(activeModule);
  activeModuleRef.current = activeModule;
  const foreignModuleRef = useRef(foreignModule);
  foreignModuleRef.current = foreignModule;
  latestRackRef.current = activeRack;

  const flushOwnRackSync = useCallback((keepalive = false) => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const activeOwner = pendingOwnerRef.current || usernameRef.current;
    const rackSnapshot = latestRackRef.current;
    if (!activeOwner || !Array.isArray(rackSnapshot)) return;

    (async () => {
      try {
        for (const mod of rackSnapshot) {
          if (!mod?.instanceId || !mod?.id) continue;
          const calJson = serializeCalibration(mod.calibration);
          if (syncedJsonByInstanceRef.current[mod.instanceId] === calJson) {
            continue;
          }
          syncedJsonByInstanceRef.current[mod.instanceId] = calJson;
          await upsertRackModuleOnServer(
            mod,
            activeOwner,
            knownServerIdsRef.current,
            keepalive
          );
        }
      } catch (e) {
        console.error("Failed to sync active rack modules to backend:", e);
      }
    })();
  }, []);

  const flushForeignModuleSync = useCallback((keepalive = false) => {
    if (foreignSyncTimerRef.current) {
      clearTimeout(foreignSyncTimerRef.current);
      foreignSyncTimerRef.current = null;
    }
    const targetForeign = foreignModuleRef.current;
    if (!isAdminAccountRef.current || !targetForeign) return;
    const calJson = serializeCalibration(targetForeign.calibration);
    if (foreignSyncedJsonRef.current === calJson) return;

    const owner = String(targetForeign.username || "").trim();
    if (!owner) return;

    foreignSyncedJsonRef.current = calJson;
    upsertRackModuleOnServer(
      targetForeign,
      owner,
      knownServerIdsRef.current,
      keepalive
    ).catch((e) =>
      console.error("Failed to sync admin-edited module to backend:", e)
    );
  }, []);

  // Flush any pending debounced calibration writes immediately if the tab refreshes/closes or provider unmounts
  useEffect(() => {
    const handlePageExit = () => {
      if (syncTimerRef.current) flushOwnRackSync(true);
      if (foreignSyncTimerRef.current) flushForeignModuleSync(true);
    };
    window.addEventListener("pagehide", handlePageExit);
    window.addEventListener("beforeunload", handlePageExit);
    return () => {
      window.removeEventListener("pagehide", handlePageExit);
      window.removeEventListener("beforeunload", handlePageExit);
      handlePageExit();
    };
  }, [flushOwnRackSync, flushForeignModuleSync]);

  // Routes selection or calibration updates to foreignModule history when editing via Admin Console, or ownActiveId otherwise
  const setActiveModule = useCallback(
    (nextOrUpdater, recordHistory = true) => {
      const next =
        typeof nextOrUpdater === "function"
          ? nextOrUpdater(activeModuleRef.current)
          : nextOrUpdater;

      if (next && isForeignModule(next, activeUserLower)) {
        if (foreignModuleRef.current?.instanceId === next.instanceId) {
          setForeignModule(next, recordHistory);
        } else {
          foreignSyncedJsonRef.current = serializeCalibration(next.calibration);
          resetForeignModule(next);
        }
        return;
      }

      if (foreignModuleRef.current) {
        foreignSyncedJsonRef.current = null;
        resetForeignModule(null);
      }
      setOwnActiveId(next?.instanceId || null);
    },
    [activeUserLower, setForeignModule, resetForeignModule, setOwnActiveId]
  );

  // Clear any inspected foreign module (and flush pending syncs) if the logged-in user changes
  useEffect(() => {
    foreignSyncedJsonRef.current = null;
    resetForeignModule(null);
    return () => {
      if (syncTimerRef.current) flushOwnRackSync(true);
      if (foreignSyncTimerRef.current) flushForeignModuleSync(true);
    };
  }, [activeUserLower, resetForeignModule, flushOwnRackSync, flushForeignModuleSync]);

  // Backfill catalog metadata (image, name, hp) on rack items once /api/modules finishes loading
  useEffect(() => {
    if (!Array.isArray(allModules) || allModules.length === 0) return;
    setActiveRack((prev) => {
      if (!Array.isArray(prev) || prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((mod) => {
        const enriched = enrichRackModule(mod, allModules, username);
        if (
          enriched.name !== mod.name ||
          enriched.brand !== mod.brand ||
          enriched.hp !== mod.hp ||
          enriched.image !== mod.image
        ) {
          changed = true;
          return enriched;
        }
        return mod;
      });
      return changed ? sortRackModules(next) : prev;
    }, false);
  }, [allModules, username, setActiveRack]);

  // Hydrate the logged-in user's activeRack from Spring Boot (GET /api/rack-modules/user/{username})
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchUserRackRows(username);
        if (cancelled || !rows?.length) return;

        setActiveRack((prev) => {
          const byInstance = new Map(
            (Array.isArray(prev) ? prev : []).map((m) => [String(m.instanceId), m])
          );
          let changed = false;

          rows.forEach((row) => {
            if (!row?.instanceId) return;
            const id = String(row.instanceId);
            knownServerIdsRef.current.add(id);
            const enriched = enrichRackModule(row, allModulesRef.current, username);
            const enrichedJson = serializeCalibration(enriched.calibration);
            syncedJsonByInstanceRef.current[id] = enrichedJson;

            const existing = byInstance.get(id);
            if (!existing) {
              byInstance.set(id, enriched);
              changed = true;
            } else if (serializeCalibration(existing.calibration) !== enrichedJson) {
              byInstance.set(id, { ...existing, calibration: enriched.calibration });
              changed = true;
            }
          });

          return changed
            ? sortRackModules(reconcileRackCalibrations(Array.from(byInstance.values())))
            : prev;
        }, false);
      } catch (e) {
        console.error("Failed to fetch user active rack from backend:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username, setActiveRack]);

  // Fetch global admin calibrations (/api/rack-modules/user/kaotic) and backfill any uncalibrated rack modules
  useEffect(() => {
    if (!username || !isAdminAccount) return;
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchUserRackRows(GLOBAL_CALIBRATION_ADMIN);
        if (cancelled || !rows) return;

        const merged = persistGlobalAdminCalibrations(rows, true);
        serverCalibrationsRef.current = merged;

        setActiveRack((prev) => {
          if (!Array.isArray(prev) || prev.length === 0) return prev;
          let changed = false;
          const next = prev.map((mod) => {
            if (getCalibrationControlCount(mod.calibration) > 0) return mod;
            const adminCal = merged[getModuleKey(mod)];
            if (getCalibrationControlCount(adminCal) > 0) {
              changed = true;
              return { ...mod, calibration: cloneCalibration(adminCal) };
            }
            return mod;
          });
          return changed ? next : prev;
        }, false);
      } catch (e) {
        console.error("Failed to fetch global admin calibrations from backend:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username, isAdminAccount, setActiveRack]);

  // Reconcile duplicate module calibrations, cache activeRack locally, and sync updates to /api/rack-modules
  useEffect(() => {
    if (!Array.isArray(activeRack)) return;

    if (activeRack.length > 0) {
      const reconciled = reconcileRackCalibrations(activeRack);
      if (reconciled !== activeRack) {
        setActiveRack(reconciled, false);
        return;
      }
    }

    try {
      localStorage.setItem(rackStorageKey, JSON.stringify(activeRack));
    } catch (error) {
      console.error("Failed to save active rack to localStorage:", error);
    }

    if (isAdminAccount) {
      serverCalibrationsRef.current = persistGlobalAdminCalibrations(activeRack);
    }

    if (!username) return;

    const hasUnsyncedChanges = activeRack.some(
      (mod) =>
        mod?.instanceId &&
        mod?.id &&
        syncedJsonByInstanceRef.current[mod.instanceId] !==
          serializeCalibration(mod.calibration)
    );
    if (!hasUnsyncedChanges) return;

    pendingOwnerRef.current = username;
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = setTimeout(() => {
      flushOwnRackSync(false);
    }, RACK_SYNC_DEBOUNCE_MS);
  }, [
    activeRack,
    rackStorageKey,
    isAdminAccount,
    username,
    setActiveRack,
    flushOwnRackSync,
  ]);

  // Debounce admin edits to another user's module
  useEffect(() => {
    if (!isAdminAccount || !foreignModule) return;
    const calJson = serializeCalibration(foreignModule.calibration);
    if (foreignSyncedJsonRef.current === calJson) return;

    if (foreignSyncTimerRef.current) {
      clearTimeout(foreignSyncTimerRef.current);
    }
    foreignSyncTimerRef.current = setTimeout(() => {
      flushForeignModuleSync(false);
    }, RACK_SYNC_DEBOUNCE_MS);
  }, [foreignModule, isAdminAccount, flushForeignModuleSync]);

  // Adds a catalog module to the active rack, inheriting existing or global admin calibrations when available
  const addModuleToRack = (module) => {
    if (isRackLocked) return null;

    const existingMatch = (activeRack || []).find(
      (m) => isSameModuleModel(m, module) && getCalibrationControlCount(m.calibration) > 0
    );
    const adminCalibration = findGlobalAdminCalibration(module, serverCalibrationsRef.current);
    const calibrationSource = existingMatch?.calibration || adminCalibration || module.calibration;

    const newInstance = {
      ...module,
      username: username || module?.username,
      instanceId: generateSlugId(module?.name || module?.id, "mod"),
      calibration: cloneCalibration(calibrationSource),
    };

    setActiveRack((prev) => sortRackModules([...prev, newInstance]));
    setActiveModule(newInstance);
    return newInstance;
  };

  // Removes a module instance from local state and deletes its record from /api/rack-modules
  const removeModuleFromRack = (instanceId) => {
    if (isRackLocked) return;

    if (instanceId) {
      authFetch(`${API_URL}/api/rack-modules/${encodeURIComponent(instanceId)}`, {
        method: "DELETE",
      }).catch((e) => console.error("Failed to delete rack module from backend:", e));
    }

    if (foreignModuleRef.current?.instanceId === instanceId) {
      foreignSyncedJsonRef.current = null;
      resetForeignModule(null);
      return;
    }

    const deletedIndex = activeRack.findIndex((m) => m.instanceId === instanceId);
    const updatedRack = activeRack.filter((m) => m.instanceId !== instanceId);

    setActiveRack(updatedRack);
    delete syncedJsonByInstanceRef.current[instanceId];
    knownServerIdsRef.current.delete(String(instanceId));

    if (ownActiveModule?.instanceId === instanceId) {
      const nextMod = updatedRack[deletedIndex > 0 ? deletedIndex - 1 : 0];
      setOwnActiveId(nextMod?.instanceId || null);
    }
  };

  return {
    activeRack,
    setActiveRack,
    activeModule,
    setActiveModule,
    isEditingForeign,
    addModuleToRack,
    removeModuleFromRack,
    undoAction: isEditingForeign ? undoForeign : undoRack,
    redoAction: isEditingForeign ? redoForeign : redoRack,
    canUndo: isEditingForeign ? canUndoForeign : canUndoRack,
    canRedo: isEditingForeign ? canRedoForeign : canRedoRack,
    isRackLocked,
    setIsRackLocked,
  };
}
