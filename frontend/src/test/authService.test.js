import { describe, it, expect, vi } from "vitest";
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  getStorageKey,
  getAuthToken,
  getAuthHeaders,
  authFetch,
  isUserAdmin,
  isDefaultAdminUsername,
  adminUpdateUser,
  adminDeleteUser,
  changeUserPassword,
  deleteUserAccount,
  ensureBackendUserExists,
} from "../services/authService";

describe("authService", () => {
  it("scopes user storage keys and identifies admin roles", () => {
    expect(getStorageKey("eurorack_active_rack", "Kayla")).toBe(
      "eurorack_kayla_active_rack"
    );
    expect(getStorageKey("eurorack_active_rack", "")).toBe(
      "eurorack_active_rack"
    );

    expect(isDefaultAdminUsername("kaotic")).toBe(true);
    expect(isDefaultAdminUsername("guest")).toBe(false);
    expect(isUserAdmin({ username: "kaotic" })).toBe(true);
    expect(isUserAdmin({ username: "admin", role: "ADMIN" })).toBe(true);
    expect(isUserAdmin({ username: "bob", roles: ["ADMIN"] })).toBe(true);
    expect(isUserAdmin({ username: "bob", role: "USER" })).toBe(false);
    expect(isUserAdmin(null)).toBe(false);
  });

  it("registers new users via POST /api/users, rejects duplicates, and manages user lifecycles", async () => {
    const takenUsers = new Set();

    globalThis.fetch = vi.fn(async (url, options = {}) => {
      const u = String(url);
      if (u.endsWith("/api/users") && options.method === "POST") {
        const body = JSON.parse(options.body || "{}");
        if (takenUsers.has(body.username.toLowerCase())) {
          return { ok: false, status: 409, text: async () => "Conflict" };
        }
        takenUsers.add(body.username.toLowerCase());
        return {
          ok: true,
          status: 201,
          text: async () => JSON.stringify({ username: body.username }),
        };
      }
      if (u.endsWith("/auth/login")) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({ accessToken: { token: "jwt-signup-token" } }),
        };
      }
      if (u.endsWith("/api/profile/roles")) {
        return { ok: true, status: 200, json: async () => ["USER"] };
      }
      return { ok: true, status: 200, text: async () => "", json: async () => ({}) };
    });

    await ensureBackendUserExists("seed_user");
    const user = await registerUser({
      username: "kayla",
      email: "kayla@matrix.io",
      password: "secretPassword",
    });
    expect(user.username).toBe("kayla");
    expect(user.role).toBe("USER");
    expect(getCurrentUser().username).toBe("kayla");
    expect(getAuthToken()).toBe("jwt-signup-token");

    // Duplicate registration rejected by backend
    await expect(
      registerUser({
        username: "kayla",
        email: "kayla@matrix.io",
        password: "secretPassword",
      })
    ).rejects.toThrow(/already taken/i);

    // Admin update & local cleanup
    const updated = await adminUpdateUser("kayla", {
      email: "admin@matrix.io",
      role: "ADMIN",
      newPassword: "adminPass",
    });
    expect(updated.role).toBe("ADMIN");

    localStorage.setItem("eurorack_newbie_active_rack", "[]");
    adminDeleteUser("newbie");
    expect(localStorage.getItem("eurorack_newbie_active_rack")).toBeNull();

    await deleteUserAccount("kayla");
    expect(getCurrentUser()).toBeNull();
    expect(getAuthToken()).toBeNull();
  });

  it("authenticates with Spring Boot JWT (/auth/login), resolves /api/profile/roles, verifies password change, and clears session on 401", async () => {
    let activePassword = "matrix";
    const fetchCalls = [];

    globalThis.fetch = vi.fn(async (url, options = {}) => {
      const u = String(url);
      fetchCalls.push({ url: u, options });

      if (u.endsWith("/auth/login")) {
        const body = JSON.parse(options.body || "{}");
        if (body.username === "admin" && body.password === activePassword) {
          return {
            ok: true,
            status: 200,
            text: async () =>
              JSON.stringify({
                accessToken: { token: "jwt-admin-token" },
              }),
          };
        }
        return { ok: false, status: 401, text: async () => "" };
      }

      if (u.endsWith("/api/profile/roles")) {
        return { ok: true, status: 200, json: async () => ["ADMIN"] };
      }

      if (u.endsWith("/api/profile/change-password")) {
        activePassword = options.body;
        return { ok: true, status: 200, text: async () => "" };
      }

      return { ok: true, status: 200, text: async () => "", json: async () => ({}) };
    });

    // 1. Rejects 401 invalid credentials
    await expect(
      loginUser({ username: "admin", password: "wrong" })
    ).rejects.toThrow(/Invalid username or password/i);
    expect(getAuthToken()).toBeNull();

    // 2. Logs in seeded admin ('admin' / 'matrix') and resolves ADMIN role
    const sessionUser = await loginUser({
      username: "admin",
      password: "matrix",
    });
    expect(getAuthToken()).toBe("jwt-admin-token");
    expect(sessionUser.role).toBe("ADMIN");
    expect(isUserAdmin(sessionUser)).toBe(true);
    expect(getAuthHeaders({ "Content-Type": "application/json" })).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer jwt-admin-token",
    });

    // 3. Rejects wrong currentPassword on changeUserPassword, accepts valid currentPassword
    await expect(
      changeUserPassword("admin", "wrongOld", "newMatrix99")
    ).rejects.toThrow(/Current password is incorrect/i);

    await changeUserPassword("admin", "matrix", "newMatrix99");
    const pwdCall = fetchCalls.find((c) =>
      c.url.endsWith("/api/profile/change-password")
    );
    expect(pwdCall).toBeDefined();
    expect(pwdCall.options.headers.Authorization).toBe("Bearer jwt-admin-token");

    // 4. 401 Unauthorized on protected endpoint clears JWT/session and dispatches matrix-session-expired
    const expiredListener = vi.fn();
    window.addEventListener("matrix-session-expired", expiredListener);
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      text: async () => "",
    }));

    const unauthorizedRes = await authFetch("/api/rack-modules");
    expect(unauthorizedRes.status).toBe(401);
    expect(getAuthToken()).toBeNull();
    expect(getCurrentUser()).toBeNull();
    expect(expiredListener).toHaveBeenCalledTimes(1);
    window.removeEventListener("matrix-session-expired", expiredListener);

    logoutUser();
    expect(getCurrentUser()).toBeNull();
  });
});
