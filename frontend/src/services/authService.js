// AUTH SERVICE
// Thin client for Spring Security JWT authentication (/auth/login),
// role resolution (/api/profile), user management (/api/users), and session storage.

const CURRENT_USER_STORAGE_KEY = "eurorack_current_user";
const JWT_TOKEN_STORAGE_KEY = "eurorack_jwt_token";
const DEFAULT_ADMIN_USERNAMES = new Set(["kaotic"]);
const API_URL = import.meta.env.VITE_API_URL || "";

const USER_SCOPED_BASE_KEYS = [
  "eurorack_active_rack",
  "eurorack_active_module_id",
  "eurorack_saved_patches",
  "eurorack_selected_patch_id",
  "eurorack_patch_rack",
  "eurorack_patch_connections",
  "eurorack_case_hp",
  "eurorack_current_patch_meta",
  "eurorack_active_rack_locked",
  "eurorack_connections_locked",
  "eurorack_saved_patches_sort",
];

const hasAdminAuthority = (roles) =>
  Array.isArray(roles) &&
  roles.some((r) => String(r).toUpperCase().includes("ADMIN"));

export function isDefaultAdminUsername(username) {
  return Boolean(
    username &&
      DEFAULT_ADMIN_USERNAMES.has(String(username).trim().toLowerCase())
  );
}

function resolveRole(username, role) {
  if (role === "ADMIN" || isDefaultAdminUsername(username)) return "ADMIN";
  return role || "USER";
}

function saveSessionUser(user) {
  const sessionUser = {
    username: user.username,
    email: user.email || `${user.username}@matrix.io`,
    role: resolveRole(user.username, user.role),
  };
  localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(sessionUser));
  return sessionUser;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(JWT_TOKEN_STORAGE_KEY) || null;
  } catch (e) {
    console.error("Failed to read JWT token:", e);
    return null;
  }
}

export function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  return token
    ? { ...extraHeaders, Authorization: `Bearer ${token}` }
    : { ...extraHeaders };
}

// Authenticated fetch wrapper: attaches Bearer JWT and clears expired sessions on 401
export async function authFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: getAuthHeaders(options.headers || {}),
  });

  if (res.status === 401 && !String(url).includes("/auth/login")) {
    logoutUser();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("matrix-session-expired"));
    }
  }
  return res;
}

async function requestBackendJwt(username, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    return { ok: false, status: res.status, token: null };
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  const token = data?.accessToken?.token || data?.token || null;
  if (token) {
    localStorage.setItem(JWT_TOKEN_STORAGE_KEY, token);
  }
  return { ok: true, status: res.status, token };
}

async function fetchProfileRoles() {
  try {
    const res = await authFetch(`${API_URL}/api/profile/roles`);
    if (!res.ok) return [];
    const roles = await res.json();
    return Array.isArray(roles) ? roles : [];
  } catch (e) {
    console.error("Failed to fetch profile roles:", e);
    return [];
  }
}

export async function ensureBackendUserExists(username, password = "matrix") {
  if (!username) return;
  const clean = String(username).trim();
  const current = getCurrentUser();
  if (
    getAuthToken() &&
    current?.username?.toLowerCase() === clean.toLowerCase()
  ) {
    return;
  }

  try {
    const res = await authFetch(
      `${API_URL}/api/users/${encodeURIComponent(clean)}`
    );
    if (res.status === 401 || res.status === 403) return;
    const text = res.ok ? await res.text() : "";
    if (!text) {
      await fetch(`${API_URL}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean, password }),
      });
    }
  } catch (e) {
    console.error("Failed to sync user with backend:", e);
  }
}

export function isUserAdmin(user) {
  if (!user) return false;
  if (isDefaultAdminUsername(user.username)) return true;
  if (String(user.role || "").toUpperCase() === "ADMIN") return true;
  return hasAdminAuthority(user.roles);
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.error("Failed to read current user:", e);
    return null;
  }
}

export function getStorageKey(baseKey, username) {
  if (!username) return baseKey;
  const cleanUser = username.trim().toLowerCase();
  const suffix = baseKey.replace(/^eurorack_/, "");
  return `eurorack_${cleanUser}_${suffix}`;
}

export async function registerUser({ username, email, password }) {
  if (!username?.trim()) throw new Error("Username is required.");
  if (!email?.trim()) throw new Error("Email is required.");
  if (!password || password.length < 4) {
    throw new Error("Password must be at least 4 characters.");
  }

  const cleanUser = username.trim();
  const createRes = await fetch(`${API_URL}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: cleanUser, password }),
  });

  if (!createRes.ok) {
    throw new Error(`Username "${cleanUser}" is already taken.`);
  }

  let role = resolveRole(cleanUser);
  const jwtRes = await requestBackendJwt(cleanUser, password);
  if (jwtRes.token && hasAdminAuthority(await fetchProfileRoles())) {
    role = "ADMIN";
  }

  return saveSessionUser({ username: cleanUser, email: email.trim(), role });
}

export async function loginUser({ username, password }) {
  if (!username?.trim()) throw new Error("Username is required.");
  if (!password) throw new Error("Password is required.");

  const cleanUser = username.trim();
  const loginRes = await requestBackendJwt(cleanUser, password);
  if (!loginRes.ok) {
    throw new Error("Invalid username or password.");
  }

  const roles = await fetchProfileRoles();
  const role = hasAdminAuthority(roles) ? "ADMIN" : resolveRole(cleanUser);
  return saveSessionUser({ username: cleanUser, role });
}

export async function adminUpdateUser(targetUsername, updates = {}) {
  const trimmedNewPassword = updates.newPassword?.trim();
  const updatedUser = {
    username: targetUsername,
    email: updates.email || `${targetUsername}@matrix.io`,
    role: resolveRole(targetUsername, updates.role),
  };

  try {
    await ensureBackendUserExists(targetUsername, trimmedNewPassword || "matrix");
    if (trimmedNewPassword) {
      await authFetch(
        `${API_URL}/api/users/${encodeURIComponent(targetUsername)}/password`,
        {
          method: "PUT",
          headers: { "Content-Type": "text/plain" },
          body: trimmedNewPassword,
        }
      );
    }
    if (updates.role) {
      const isPromoting = String(updates.role).toUpperCase() === "ADMIN";
      await authFetch(
        isPromoting
          ? `${API_URL}/api/users/${encodeURIComponent(targetUsername)}/roles`
          : `${API_URL}/api/users/${encodeURIComponent(targetUsername)}/roles/ADMIN`,
        isPromoting
          ? {
              method: "POST",
              headers: { "Content-Type": "text/plain" },
              body: "ADMIN",
            }
          : { method: "DELETE" }
      );
    }
  } catch (e) {
    console.error("Failed to sync admin user update to backend:", e);
  }

  const current = getCurrentUser();
  if (current?.username?.toLowerCase() === targetUsername.toLowerCase()) {
    saveSessionUser({ ...current, ...updatedUser });
  }
  return updatedUser;
}

export function adminDeleteUser(targetUsername) {
  if (!targetUsername) return;
  const cleanTarget = String(targetUsername).trim().toLowerCase();
  try {
    USER_SCOPED_BASE_KEYS.forEach((baseKey) =>
      localStorage.removeItem(getStorageKey(baseKey, cleanTarget))
    );
  } catch (e) {
    console.error("Failed to remove user-scoped storage keys:", e);
  }
}

export function logoutUser() {
  try {
    localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    localStorage.removeItem(JWT_TOKEN_STORAGE_KEY);
  } catch (e) {
    console.error("Failed to remove current user session:", e);
  }
}

export async function changeUserPassword(
  username,
  currentPassword,
  newPassword
) {
  if (!username) throw new Error("No active operator session.");
  if (!currentPassword) throw new Error("Current password is required.");
  if (!newPassword || newPassword.length < 4) {
    throw new Error("New password must be at least 4 characters.");
  }

  const verifyRes = await requestBackendJwt(username, currentPassword);
  if (!verifyRes.ok) {
    throw new Error("Current password is incorrect.");
  }

  const updateRes = await authFetch(`${API_URL}/api/profile/change-password`, {
    method: "PUT",
    headers: { "Content-Type": "text/plain" },
    body: newPassword,
  });
  if (!updateRes.ok) {
    throw new Error("Failed to update password.");
  }

  await requestBackendJwt(username, newPassword);
  return getCurrentUser();
}

export async function deleteUserAccount(username) {
  if (!username) return;
  try {
    await authFetch(`${API_URL}/api/users/${encodeURIComponent(username)}`, {
      method: "DELETE",
    });
  } catch (e) {
    console.error("Failed to delete user account on server:", e);
  }
  adminDeleteUser(username);
  logoutUser();
}
