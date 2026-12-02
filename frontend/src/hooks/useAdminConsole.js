import {
  useState,
  useEffect,
  useContext,
  useMemo,
  useCallback,
  useDeferredValue,
} from "react";
import { useNavigate } from "react-router-dom";
import { DataContext, API_URL } from "../context/DataContext";
import { RackContext } from "../context/RackContext";
import { PatchContext } from "../context/PatchContext";
import { ModalContext } from "../context/ModalContext";
import { useAuth } from "../context/AuthContext";
import * as authService from "../services/authService";
import {
  cloneCalibration,
  enrichRackModule,
  getCalibrationControlCount,
} from "../utils/moduleCalibrationUtils";
import { unpackSavedPatch } from "./usePatchLibrary";
import useSortControl from "./useSortControl";

// Registers a username in the discovered users map if not already present
function ensureDiscoveredUser(discoveredUsers, username) {
  if (!username) return;
  const key = username.toLowerCase();
  if (!discoveredUsers.has(key)) {
    discoveredUsers.set(key, {
      username,
      email: `${username}@matrix.io`,
      role: authService.isDefaultAdminUsername(username) ? "ADMIN" : "USER",
    });
  }
}

// Sorts admin list items primarily by owner username or item name based on active sort selection
function compareByUserOrName(a, b, sortBy, dir) {
  const ownerA = a.username || a.author || "";
  const ownerB = b.username || b.author || "";
  const userComp = ownerA.localeCompare(ownerB);
  if (sortBy === "username" && userComp !== 0) return userComp * dir;
  const nameComp = (a.name || "").localeCompare(b.name || "");
  if (nameComp !== 0) return sortBy === "name" ? nameComp * dir : nameComp;
  return userComp * dir;
}

// Groups a flat list of modules or patches under their owner username for sectioned Admin Console rendering
function groupByUser(list, fieldKey, sortBy, sortOrder) {
  const dir = sortOrder === "desc" ? -1 : 1;
  const groupsMap = new Map();
  list.forEach((item) => {
    const uname = item.username || item.author || "user";
    if (!groupsMap.has(uname)) groupsMap.set(uname, []);
    groupsMap.get(uname).push(item);
  });
  return Array.from(groupsMap.entries())
    .sort(([uA], [uB]) => uA.localeCompare(uB) * dir)
    .map(([username, entries]) => ({
      username,
      [fieldKey]: [...entries].sort((a, b) => {
        const comp = (a.name || "").localeCompare(b.name || "");
        return sortBy === "name" ? comp * dir : comp;
      }),
    }));
}

const matchesQuery = (q, ...values) =>
  !q || values.some((v) => String(v || "").toLowerCase().includes(q));

// Manages Admin Console state, search/sort filtering, and cross-user CRUD across modules, patches, and users
export default function useAdminConsole() {
  const navigate = useNavigate();
  const { closeModal, openModal, modalProps } = useContext(ModalContext);
  const { currentUser, setCurrentUser } = useAuth();
  const {
    allModules,
    savedPatches,
    setSavedPatches,
    setSelectedPatchId,
    publicPatches,
    setPublicPatches,
    setSelectedVaultPatchId,
  } = useContext(DataContext);
  const { activeRack, setActiveRack, setActiveModule, setRackSidebarTab } =
    useContext(RackContext);
  const { setPatchRack, setConnections, setCaseHp, setCurrentPatchMeta } =
    useContext(PatchContext);

  const [activeTab, setActiveTab] = useState(
    () => modalProps?.initialTab || "modules"
  );
  const [searchQuery, setSearchQuery] = useState(
    () => modalProps?.initialSearchQuery || ""
  );

  const sortControl = useSortControl({
    storageKey: "eurorack_admin_console_sort",
    defaultSortBy: "username",
    defaultSortOrder: "asc",
  });
  const { sortBy, sortOrder } = sortControl;

  const [allRackModules, setAllRackModules] = useState([]);
  const [allSavedPatches, setAllSavedPatches] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  const [editingUsername, setEditingUsername] = useState(null);
  const [editUserForm, setEditUserForm] = useState({
    email: "",
    role: "USER",
    newPassword: "",
  });

  const loadAdminData = useCallback(async () => {
    const discoveredUsers = new Map();
    const rackModulesMap = new Map();
    const patchesMap = new Map();
    const activeUser = currentUser?.username || "user";

    const registerModule = (m, owner, overwrite = true) => {
      if (!m?.instanceId) return;
      const id = String(m.instanceId);
      if (!overwrite && rackModulesMap.has(id)) return;
      const enriched = enrichRackModule(m, allModules, owner);
      rackModulesMap.set(id, enriched);
      ensureDiscoveredUser(discoveredUsers, enriched.username);
    };

    const registerPatch = (p, owner, overwrite = true) => {
      if (!p?.id) return;
      const id = String(p.id);
      if (!overwrite && patchesMap.has(id)) return;
      const normalized = unpackSavedPatch({
        ...p,
        username: p.username || p.author || owner,
      });
      if (!normalized) return;
      patchesMap.set(id, normalized);
      ensureDiscoveredUser(discoveredUsers, normalized.username);
    };

      if (currentUser?.username) {
        const key = currentUser.username.toLowerCase();
        const existing = discoveredUsers.get(key) || {};
        discoveredUsers.set(key, {
          ...existing,
          ...currentUser,
          role: authService.isUserAdmin(currentUser)
            ? "ADMIN"
            : currentUser.role || existing.role || "USER",
        });
      }

      (activeRack || []).forEach((m) => registerModule(m, activeUser));
      (savedPatches || []).forEach((p) => registerPatch(p, activeUser));
      (publicPatches || []).forEach((p) =>
        registerPatch(p, p.author || "user", false)
      );

      try {
        const [rackRes, patchRes, usersRes] = await Promise.allSettled([
          authService.authFetch(`${API_URL}/api/rack-modules`),
          authService.authFetch(`${API_URL}/api/saved-patches`),
          authService.authFetch(`${API_URL}/api/users`),
        ]);

        if (rackRes.status === "fulfilled" && rackRes.value.ok) {
          const apiRackMods = await rackRes.value.json();
          (Array.isArray(apiRackMods) ? apiRackMods : []).forEach((m) =>
            registerModule(m, m.username || "user", false)
          );
        }
        if (patchRes.status === "fulfilled" && patchRes.value.ok) {
          const apiPatches = await patchRes.value.json();
          (Array.isArray(apiPatches) ? apiPatches : []).forEach((p) =>
            registerPatch(p, p.username || "user", false)
          );
        }
        if (usersRes.status === "fulfilled" && usersRes.value.ok) {
          const apiUsers = await usersRes.value.json();
          await Promise.all(
            (Array.isArray(apiUsers) ? apiUsers : []).map(async (u) => {
              if (!u?.username) return;
              ensureDiscoveredUser(discoveredUsers, u.username);
              try {
                const rolesRes = await authService.authFetch(
                  `${API_URL}/api/users/${encodeURIComponent(u.username)}/roles`
                );
                if (rolesRes.ok) {
                  const roles = await rolesRes.json();
                  const isAdm =
                    authService.isDefaultAdminUsername(u.username) ||
                    (Array.isArray(roles) &&
                      roles.some((r) => String(r).toUpperCase().includes("ADMIN")));
                  const existing = discoveredUsers.get(u.username.toLowerCase());
                  if (existing) {
                    discoveredUsers.set(u.username.toLowerCase(), {
                      ...existing,
                      role: isAdm ? "ADMIN" : "USER",
                    });
                  }
                }
              } catch (e) {
                console.error("Failed to load user roles in Admin Console:", e);
              }
            })
          );
        }
      } catch (e) {
        console.error("Failed to fetch admin data from backend:", e);
      }

      setAllRackModules(Array.from(rackModulesMap.values()));
      setAllSavedPatches(Array.from(patchesMap.values()));
      setAllUsers(Array.from(discoveredUsers.values()));
  }, [
    activeRack,
    allModules,
    savedPatches,
    publicPatches,
    currentUser,
  ]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const cleanQuery = deferredSearchQuery.trim().toLowerCase().replace(/^@/, "");
  const sortDir = sortOrder === "desc" ? -1 : 1;

  const filteredRackModules = useMemo(
    () =>
      allRackModules
        .filter((m) =>
          matchesQuery(cleanQuery, m.name, m.brand, m.username, m.instanceId)
        )
        .sort((a, b) => compareByUserOrName(a, b, sortBy, sortDir)),
    [allRackModules, cleanQuery, sortBy, sortDir]
  );

  const groupedRackModulesByUser = useMemo(
    () => groupByUser(filteredRackModules, "items", sortBy, sortOrder),
    [filteredRackModules, sortBy, sortOrder]
  );

  const filteredSavedPatches = useMemo(
    () =>
      allSavedPatches
        .filter((p) =>
          matchesQuery(cleanQuery, p.name, p.username || p.author, p.id)
        )
        .sort((a, b) => compareByUserOrName(a, b, sortBy, sortDir)),
    [allSavedPatches, cleanQuery, sortBy, sortDir]
  );

  const groupedSavedPatchesByUser = useMemo(
    () => groupByUser(filteredSavedPatches, "patches", sortBy, sortOrder),
    [filteredSavedPatches, sortBy, sortOrder]
  );

  const filteredUsers = useMemo(
    () =>
      allUsers
        .filter((u) => matchesQuery(cleanQuery, u.username, u.email, u.role))
        .sort(
          (a, b) => (a.username || "").localeCompare(b.username || "") * sortDir
        ),
    [allUsers, cleanQuery, sortDir]
  );

  // Opens a user's rack module directly in Rack Manager's calibration editor
  const handleEditRackModule = (item) => {
    if (!item) return;
    setActiveModule({ ...item, calibration: cloneCalibration(item.calibration) });
    setRackSidebarTab?.("calibration");
    closeModal();
    navigate("/rack-manager");
  };

  // Deletes a rack module from /api/rack-modules and removes it from local state
  const performDeleteRackModule = async (item) => {
    if (!item?.instanceId) return;
    const targetId = String(item.instanceId);

    try {
      await authService.authFetch(
        `${API_URL}/api/rack-modules/${encodeURIComponent(targetId)}`,
        { method: "DELETE" }
      );
    } catch (e) {
      console.error("Admin operation error:", e);
    }

    setActiveRack(
      (prev) =>
        (Array.isArray(prev) ? prev : []).filter(
          (m) => String(m.instanceId) !== targetId
        ),
      false
    );
    setAllRackModules((prev) =>
      prev.filter((m) => String(m.instanceId) !== targetId)
    );
  };

  // Opens the delete confirmation modal before removing a rack module
  const handleDeleteRackModule = (item) => {
    if (!item?.instanceId) return;
    openModal("deleteModule", {
      module: item,
      instanceId: item.instanceId,
      moduleName: item.name,
      fromAdminConsole: true,
      initialTab: "modules",
      initialSearchQuery: searchQuery,
      onConfirmDelete: () => performDeleteRackModule(item),
    });
  };

  // Navigates to Saved Patches or Patch Vault with the selected patch pre-loaded for inspection
  const handleViewPatch = (patch) => {
    if (!patch) return;
    const setTargetList = patch.isPublic ? setPublicPatches : setSavedPatches;
    const setTargetId = patch.isPublic
      ? setSelectedVaultPatchId
      : setSelectedPatchId;

    setTargetList((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      return list.some((p) => p.id === patch.id) ? list : [patch, ...list];
    });
    setTargetId(patch.id);
    closeModal();
    navigate(patch.isPublic ? "/patch-vault" : "/saved-patches");
  };

  // Loads a saved patch into Patch Studio so an admin can inspect, edit, and save changes
  const handleEditPatch = (patch) => {
    if (!patch) return;
    if (patch.caseHp) setCaseHp(patch.caseHp);
    setPatchRack(JSON.parse(JSON.stringify(patch.patchRack || [])));
    setConnections(JSON.parse(JSON.stringify(patch.connections || [])));
    setCurrentPatchMeta({
      id: patch.id,
      name: patch.name || "",
      bpm: patch.bpm || "",
      notes: patch.notes || "",
      isPublic: Boolean(patch.isPublic),
      author: patch.username || patch.author || "user",
    });
    closeModal();
    navigate("/patch-studio");
  };

  // Toggles a saved patch between public (Patch Vault) and private on /api/saved-patches
  const handleTogglePatchVisibility = async (patch) => {
    if (!patch?.id) return;
    const nextPublic = !patch.isPublic;
    const updatedPatch = { ...patch, isPublic: nextPublic };

    try {
      await authService.authFetch(
        `${API_URL}/api/saved-patches/${encodeURIComponent(patch.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: updatedPatch.id,
            username: updatedPatch.username,
            name: updatedPatch.name,
            isPublic: nextPublic,
            patchData: updatedPatch,
          }),
        }
      );
    } catch (e) {
      console.error("Admin operation error:", e);
    }

    setSavedPatches((prev) =>
      (Array.isArray(prev) ? prev : []).map((p) =>
        p.id === patch.id ? { ...p, isPublic: nextPublic } : p
      )
    );
    setPublicPatches((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      if (nextPublic) {
        return list.some((p) => p.id === patch.id)
          ? list.map((p) => (p.id === patch.id ? updatedPatch : p))
          : [updatedPatch, ...list];
      }
      return list.filter((p) => p.id !== patch.id);
    });
    setAllSavedPatches((prev) =>
      prev.map((p) => (p.id === patch.id ? updatedPatch : p))
    );
  };

  // Deletes a saved patch from /api/saved-patches and syncs local state lists
  const performDeletePatch = async (patch) => {
    if (!patch?.id) return;
    const targetId = String(patch.id);

    try {
      await authService.authFetch(
        `${API_URL}/api/saved-patches/${encodeURIComponent(targetId)}`,
        { method: "DELETE" }
      );
    } catch (e) {
      console.error("Admin operation error:", e);
    }

    setSavedPatches((prev) =>
      (Array.isArray(prev) ? prev : []).filter((p) => String(p.id) !== targetId)
    );
    setPublicPatches((prev) =>
      (Array.isArray(prev) ? prev : []).filter((p) => String(p.id) !== targetId)
    );
    setAllSavedPatches((prev) =>
      prev.filter((p) => String(p.id) !== targetId)
    );
  };

  // Opens the delete confirmation modal before deleting a saved patch
  const handleDeletePatch = (patch) => {
    if (!patch?.id) return;
    openModal("deleteSavedPatch", {
      patch,
      fromAdminConsole: true,
      initialTab: "patches",
      initialSearchQuery: searchQuery,
      onConfirmDelete: () => performDeletePatch(patch),
    });
  };

  // Populates inline edit state for updating a user's email, role, or password
  const handleStartEditUser = (user) => {
    setEditingUsername(user.username);
    setEditUserForm({
      email: user.email || `${user.username}@matrix.io`,
      role: user.role || "USER",
      newPassword: "",
    });
  };

  const handleCancelEditUser = () => {
    setEditingUsername(null);
    setEditUserForm({ email: "", role: "USER", newPassword: "" });
  };

  // Persists admin role/password updates for a user account via authService
  const handleSaveUserEdit = async (targetUsername) => {
    if (!targetUsername) return;
    const updated = await authService.adminUpdateUser(
      targetUsername,
      editUserForm
    );

    if (
      currentUser?.username?.toLowerCase() === targetUsername.toLowerCase()
    ) {
      setCurrentUser?.({
        ...currentUser,
        email: updated.email,
        role: updated.role,
      });
    }

    setAllUsers((prev) =>
      prev.map((u) =>
        u.username.toLowerCase() === targetUsername.toLowerCase()
          ? { ...u, email: updated.email, role: updated.role }
          : u
      )
    );
    setEditingUsername(null);
  };

  // Deletes a user account from /api/users and purges their modules and patches from state
  const performDeleteUser = async (targetUsername) => {
    if (
      !targetUsername ||
      currentUser?.username?.toLowerCase() === targetUsername.toLowerCase()
    ) {
      return;
    }

    try {
      await authService.authFetch(
        `${API_URL}/api/users/${encodeURIComponent(targetUsername)}`,
        { method: "DELETE" }
      );
    } catch (e) {
      console.error("Admin operation error:", e);
    }

    authService.adminDeleteUser(targetUsername);

    const lower = targetUsername.toLowerCase();
    setAllUsers((prev) =>
      prev.filter((u) => u.username.toLowerCase() !== lower)
    );
    setAllRackModules((prev) =>
      prev.filter((m) => (m.username || "").toLowerCase() !== lower)
    );
    setAllSavedPatches((prev) =>
      prev.filter((p) => (p.username || "").toLowerCase() !== lower)
    );
    setPublicPatches((prev) =>
      (Array.isArray(prev) ? prev : []).filter(
        (p) => (p.author || p.username || "").toLowerCase() !== lower
      )
    );
  };

  // Opens the delete confirmation modal before removing a user account
  const handleDeleteUser = (targetUsername) => {
    if (
      !targetUsername ||
      currentUser?.username?.toLowerCase() === targetUsername.toLowerCase()
    ) {
      return;
    }
    openModal("deleteAccount", {
      targetUsername,
      fromAdminConsole: true,
      initialTab: "users",
      initialSearchQuery: searchQuery,
      onConfirmDelete: () => performDeleteUser(targetUsername),
    });
  };

  // Jumps to the modules or patches tab pre-filtered to a specific @username
  const handleFilterByUser = (username, targetTab = "modules") => {
    setSearchQuery(`@${username}`);
    setActiveTab(targetTab);
  };

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    allUsers,
    allRackModules,
    allSavedPatches,
    groupedRackModulesByUser,
    groupedSavedPatchesByUser,
    filteredUsers,
    ...sortControl,
    editingUsername,
    editUserForm,
    setEditUserForm,
    handleEditRackModule,
    handleDeleteRackModule,
    handleViewPatch,
    handleEditPatch,
    handleTogglePatchVisibility,
    handleDeletePatch,
    handleStartEditUser,
    handleCancelEditUser,
    handleSaveUserEdit,
    handleDeleteUser,
    handleFilterByUser,
    getCalibrationControlCount,
    currentUser,
  };
}
