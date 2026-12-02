import { useState, useContext, useMemo, useCallback, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { DataContext } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { getStorageKey, authFetch } from "../services/authService";
import { generateSlugId } from "../utils/patchLayoutUtils";
import useLocalStorage from "./useLocalStorage";
import useSortControl from "./useSortControl";

const API_URL = import.meta.env.VITE_API_URL || "";

// Unpacks a backend SavedPatch row ({ id, username, name, isPublic, patchData }) into the frontend patch shape
export function unpackSavedPatch(row) {
  if (!row) return null;
  let data = row.patchData;
  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse patchData JSON:", e);
      data = {};
    }
  }
  const parsed = data && typeof data === "object" ? data : {};
  const owner = row.username || row.author || parsed.author || "operator";

  return {
    ...parsed,
    ...row,
    id: row.id || parsed.id,
    name: row.name || parsed.name || "Untitled Patch",
    username: owner,
    author: parsed.author || owner,
    isPublic: Boolean(row.isPublic ?? parsed.isPublic),
    favorite: Boolean(parsed.favorite ?? row.favorite),
    bpm: parsed.bpm ?? row.bpm ?? null,
    caseHp: parsed.caseHp ?? row.caseHp ?? 48,
    notes: parsed.notes ?? row.notes ?? "",
    createdAt: parsed.createdAt || row.createdAt || new Date().toISOString(),
    patchRack: parsed.patchRack || row.patchRack || [],
    connections: parsed.connections || row.connections || [],
  };
}

// Upserts a saved patch (POST if new, PUT if existing) to /api/saved-patches
export async function upsertSavedPatchOnServer(patch, ownerUsername) {
  if (!patch?.id) return;
  const owner = String(ownerUsername || patch.username || patch.author || "operator").trim();
  try {
    const encodedId = encodeURIComponent(patch.id);
    const payload = {
      id: patch.id,
      username: owner,
      name: patch.name || "Untitled Patch",
      isPublic: Boolean(patch.isPublic),
      patchData: patch,
    };

    const checkRes = await authFetch(
      `${API_URL}/api/saved-patches/${encodedId}`
    );
    if (checkRes.status === 401 || checkRes.status === 403) return;
    const exists =
      checkRes.status !== 404 && checkRes.ok && Boolean(await checkRes.text());

    await authFetch(
      exists
        ? `${API_URL}/api/saved-patches/${encodedId}`
        : `${API_URL}/api/saved-patches`,
      {
        method: exists ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  } catch (e) {
    console.error("Failed to sync saved patch with backend:", e);
  }
}

// Manages savedPatches and publicPatches state, server hydration, and Patch Vault sync for DataContext
export function usePatchStorage(username) {
  const patchesKey = getStorageKey("eurorack_saved_patches", username);
  const selectedPatchKey = getStorageKey("eurorack_selected_patch_id", username);

  const [savedPatches, setSavedPatches] = useLocalStorage(patchesKey, []);
  const [publicPatches, setPublicPatches] = useLocalStorage("eurorack_public_patches", []);
  const [selectedPatchId, setSelectedPatchId] = useLocalStorage(selectedPatchKey, null);
  const [selectedVaultPatchId, setSelectedVaultPatchId] = useLocalStorage(
    "eurorack_selected_vault_patch_id",
    null
  );
  const [inspectedModuleId, setInspectedModuleId] = useState(null);
  const [inspectedConnectionId, setInspectedConnectionId] = useState(null);

  const selectedPatch = useMemo(
    () => (savedPatches?.length ? savedPatches.find((p) => p.id === selectedPatchId) || savedPatches[0] : null),
    [savedPatches, selectedPatchId]
  );

  const selectedVaultPatch = useMemo(
    () => (publicPatches?.length ? publicPatches.find((p) => p.id === selectedVaultPatchId) || publicPatches[0] : null),
    [publicPatches, selectedVaultPatchId]
  );

  useEffect(() => {
    setInspectedModuleId(null);
    setInspectedConnectionId(null);
  }, [selectedPatch?.id, selectedVaultPatch?.id]);

  // Hydrate publicPatches from Spring Boot (GET /api/saved-patches/public)
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch(`${API_URL}/api/saved-patches/public`);
        if (!res.ok) return;
        const rows = await res.json();
        if (cancelled || !Array.isArray(rows)) return;

        const serverPatches = rows.map(unpackSavedPatch).filter(Boolean);
        setPublicPatches((prev) => {
          const localList = Array.isArray(prev) ? prev : [];
          const byId = new Map(localList.map((p) => [String(p.id), p]));
          let changed = false;

          serverPatches.forEach((sp) => {
            const existing = byId.get(String(sp.id));
            if (!existing || JSON.stringify(existing) !== JSON.stringify(sp)) {
              byId.set(String(sp.id), sp);
              changed = true;
            }
          });

          return changed ? Array.from(byId.values()) : prev;
        });
      } catch (e) {
        console.error("Failed to fetch public patches from backend:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username, setPublicPatches]);

  // Hydrate user's savedPatches from Spring Boot (GET /api/saved-patches/user/{username})
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch(
          `${API_URL}/api/saved-patches/user/${encodeURIComponent(username)}`
        );
        if (!res.ok) return;
        const rows = await res.json();
        if (cancelled || !Array.isArray(rows)) return;

        const serverPatches = rows.map(unpackSavedPatch).filter(Boolean);
        setSavedPatches((prev) => {
          const localList = Array.isArray(prev) ? prev : [];
          const byId = new Map(localList.map((p) => [String(p.id), p]));
          let changed = false;

          serverPatches.forEach((sp) => {
            const existing = byId.get(String(sp.id));
            if (!existing || JSON.stringify(existing) !== JSON.stringify(sp)) {
              byId.set(String(sp.id), sp);
              changed = true;
            }
          });

          return changed ? Array.from(byId.values()) : prev;
        });
      } catch (e) {
        console.error("Failed to fetch user saved patches from backend:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username, setSavedPatches]);

  // Adds, updates, or removes a patch in the shared Patch Vault list based on its isPublic flag
  const syncPublicPatch = useCallback(
    (patch) => {
      if (!patch?.id) return;
      setPublicPatches((prev) => {
        const list = Array.isArray(prev) ? prev : [];
        if (patch.isPublic) {
          return list.some((p) => p.id === patch.id)
            ? list.map((p) => (p.id === patch.id ? { ...patch, isPublic: true } : p))
            : [{ ...patch, isPublic: true }, ...list];
        }
        return list.filter((p) => p.id !== patch.id);
      });
    },
    [setPublicPatches]
  );

  const removePublicPatch = useCallback(
    (patchId) => {
      if (!patchId) return;
      setPublicPatches((prev) => (Array.isArray(prev) ? prev.filter((p) => p.id !== patchId) : []));
    },
    [setPublicPatches]
  );

  // Flips a saved patch between public and private, syncing both Patch Vault and /api/saved-patches
  const togglePatchVisibility = useCallback(
    (patchId) => {
      if (!patchId) return;
      const activeUsername = username || "operator";

      setSavedPatches((prev) =>
        (Array.isArray(prev) ? prev : []).map((p) => {
          if (p.id !== patchId) return p;
          const updated = { ...p, author: p.author || activeUsername, isPublic: !p.isPublic };
          syncPublicPatch(updated);
          upsertSavedPatchOnServer(updated, activeUsername);
          return updated;
        })
      );
    },
    [username, setSavedPatches, syncPublicPatch]
  );

  // Clones a public community patch from Patch Vault into the current user's personal Saved Patches library
  const savePublicPatchToLibrary = useCallback(
    (vaultPatch) => {
      if (!vaultPatch) return null;
      const clonedPatch = {
        ...JSON.parse(JSON.stringify(vaultPatch)),
        id: generateSlugId(vaultPatch.name, "patch"),
        originalPatchId: vaultPatch.originalPatchId || vaultPatch.id,
        author: vaultPatch.author || "community",
        savedFromVault: true,
        isPublic: false,
        favorite: false,
      };
      setSavedPatches((prev) => [clonedPatch, ...(Array.isArray(prev) ? prev : [])]);
      setSelectedPatchId(clonedPatch.id);
      if (username) {
        upsertSavedPatchOnServer(clonedPatch, username);
      }
      return clonedPatch;
    },
    [username, setSavedPatches, setSelectedPatchId]
  );

  return {
    savedPatches,
    setSavedPatches,
    selectedPatchId,
    setSelectedPatchId,
    selectedPatch,
    publicPatches,
    setPublicPatches,
    selectedVaultPatchId,
    setSelectedVaultPatchId,
    selectedVaultPatch,
    inspectedModuleId,
    setInspectedModuleId,
    inspectedConnectionId,
    setInspectedConnectionId,
    syncPublicPatch,
    removePublicPatch,
    togglePatchVisibility,
    savePublicPatchToLibrary,
  };
}

// Manages sidebar filtering, sorting, and actions for Saved Patches (/saved-patches) and Patch Vault (/patch-vault)
export default function usePatchLibrary() {
  const { pathname } = useLocation();
  const isVault = pathname.includes("/patch-vault");

  const {
    savedPatches,
    setSavedPatches,
    selectedPatch,
    setSelectedPatchId,
    publicPatches,
    selectedVaultPatch,
    setSelectedVaultPatchId,
    savePublicPatchToLibrary,
  } = useContext(DataContext);
  const { currentUser } = useAuth();
  const activeUsername = currentUser?.username || "operator";

  const sortStorageKey = isVault
    ? "eurorack_patch_vault_sort"
    : getStorageKey("eurorack_saved_patches_sort", currentUser?.username);

  const [viewMode, setViewMode] = useState("list");
  const [detailsSubTab, setDetailsSubTab] = useState("rack");
  const [creatorFilter, setCreatorFilter] = useState("all");

  useEffect(() => {
    setViewMode("list");
    setDetailsSubTab("rack");
    setCreatorFilter("all");
  }, [isVault]);

  const sortControl = useSortControl({
    storageKey: sortStorageKey,
    defaultSortBy: "date",
    defaultSortOrder: "desc",
  });
  const { sortBy, sortOrder } = sortControl;

  const sourceList = isVault ? publicPatches : savedPatches;
  const activePatch = isVault ? selectedVaultPatch : selectedPatch;
  const selectPatchById = isVault ? setSelectedVaultPatchId : setSelectedPatchId;

  const sortedPatches = useMemo(() => {
    if (!Array.isArray(sourceList)) return [];
    const activeLower = activeUsername.toLowerCase();

    const filtered = sourceList.filter((patch) => {
      const patchAuthor = (patch.author || (isVault ? "community" : activeUsername)).toLowerCase();
      const isMine = isVault ? patchAuthor === activeLower : !patch.savedFromVault && patchAuthor === activeLower;

      if (creatorFilter === "mine") return isMine;
      if (creatorFilter === "community") return !isMine;
      return true;
    });

    const dir = sortOrder === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (!isVault && sortBy === "favorites") {
        const favDiff = (a.favorite ? 1 : 0) - (b.favorite ? 1 : 0);
        if (favDiff !== 0) return favDiff * dir;
      } else if (sortBy === "name") {
        return (a.name || "").localeCompare(b.name || "") * dir;
      }
      return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * dir;
    });
  }, [sourceList, isVault, sortBy, sortOrder, creatorFilter, activeUsername]);

  const toggleFavorite = (patchId, e) => {
    e?.stopPropagation?.();
    setSavedPatches((prev) =>
      (prev || []).map((p) => {
        if (p.id !== patchId) return p;
        const updated = { ...p, favorite: !p.favorite };
        upsertSavedPatchOnServer(updated, activeUsername);
        return updated;
      })
    );
  };

  const isPatchInUserLibrary = (vaultPatch) =>
    Boolean(
      vaultPatch &&
        Array.isArray(savedPatches) &&
        savedPatches.some((p) => p.id === vaultPatch.id || p.originalPatchId === vaultPatch.id)
    );

  const baseSortFields = [
    {
      value: "date",
      label: `Date (${sortOrder === "asc" ? "Oldest" : "Newest"})`,
      pillLabel: "Date",
      icon: "bi-clock-history",
      pillIcon: "bi-clock-history",
    },
    {
      value: "name",
      label: `Name (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
      pillLabel: "Name",
      dynamicAlphaIcon: true,
    },
  ];

  const sortFields = isVault
    ? baseSortFields
    : [
        ...baseSortFields,
        {
          value: "favorites",
          label: "Favorites",
          pillLabel: "Faves",
          icon: "bi-heart-fill",
          pillIcon: "bi-heart-fill",
          pillIconColor: "text-[#ff007f]",
          activeClass: "active-fav",
        },
      ];

  const filterOptions = isVault
    ? [
        { value: "all", label: "All Creators", pillSuffix: "", icon: "bi-globe2" },
        { value: "community", label: "Other Creators", pillSuffix: " • Comm", icon: "bi-people" },
        { value: "mine", label: "My Published", pillSuffix: " • Mine", icon: "bi-person-check" },
      ]
    : [
        { value: "all", label: "All Patches", pillSuffix: "", icon: "bi-collection" },
        { value: "mine", label: "My Creations", pillSuffix: " • Mine", icon: "bi-person-check" },
        { value: "community", label: "Community Saved", pillSuffix: " • Comm", icon: "bi-globe2" },
      ];

  return {
    isVault,
    activeUsername,
    viewMode,
    setViewMode,
    detailsSubTab,
    setDetailsSubTab,
    creatorFilter,
    setCreatorFilter,
    sortControl,
    sortFields,
    filterOptions,
    sourceList,
    sortedPatches,
    activePatch,
    selectPatchById,
    toggleFavorite,
    isPatchInUserLibrary,
    savePublicPatchToLibrary,
  };
}
