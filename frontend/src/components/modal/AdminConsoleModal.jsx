import { useContext } from "react";
import { ModalContext } from "../../context/ModalContext";
import useAdminConsole from "../../hooks/useAdminConsole";
import SortDropdown from "../ui/SortDropdown";

export default function AdminConsoleModal() {
  const { closeModal, openModal } = useContext(ModalContext);
  const {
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
    sortBy,
    sortOrder,
    isSortOpen,
    setIsSortOpen,
    sortRef,
    handleSelectSort,
    handleSelectOrder,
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
  } = useAdminConsole();

  return (
    <>
      {/* X CLOSE BUTTON */}
      <button
        type="button"
        className="modal-x-close"
        title="Close"
        onClick={closeModal}
      >
        &times;
      </button>

      {/* HEADER */}
      <div className="flex items-center justify-between pr-8 mb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openModal("settings")}
            title="Back to Settings"
            className="px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[#00ffc4] text-sm font-mono cursor-pointer transition-colors"
          >
            <i className="bi bi-arrow-left"></i>
          </button>
          <h3 className="modal-title m-0 flex items-center gap-2 text-white">
            <i className="bi bi-shield-lock-fill text-[#00ffc4]"></i>
            <span>ADMIN CONSOLE</span>
          </h3>
          <span className="px-2 py-0.5 rounded text-xs font-mono font-bold uppercase tracking-wider bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/40">
            ROOT ACCESS
          </span>
        </div>
      </div>

      {/* 3-TAB NAVIGATION BAR: RACK MODULES (ITEMS) | SAVED PATCHES (GROUPS) | USERS */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#090d14] border border-white/[0.08] mb-3">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={`py-2 px-2.5 rounded-md font-mono text-sm font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "modules"
              ? "bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/45 shadow-[0_0_12px_rgba(0,255,196,0.18)]"
              : "bg-transparent text-[#8a94a6] hover:text-white border border-transparent"
          }`}
        >
          <i className="bi bi-cpu"></i>
          <span>Rack Modules ({allRackModules.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("patches")}
          className={`py-2 px-2.5 rounded-md font-mono text-sm font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "patches"
              ? "bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/45 shadow-[0_0_12px_rgba(0,255,196,0.18)]"
              : "bg-transparent text-[#8a94a6] hover:text-white border border-transparent"
          }`}
        >
          <i className="bi bi-collection-play"></i>
          <span>Saved Patches ({allSavedPatches.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`py-2 px-2.5 rounded-md font-mono text-sm font-bold uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
            activeTab === "users"
              ? "bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/45 shadow-[0_0_12px_rgba(0,255,196,0.18)]"
              : "bg-transparent text-[#8a94a6] hover:text-white border border-transparent"
          }`}
        >
          <i className="bi bi-people-fill"></i>
          <span>Users ({allUsers.length})</span>
        </button>
      </div>

      {/* SEARCH BAR & SORT DROPDOWN */}
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748b]"></i>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === "modules"
                ? "Filter rack modules by name, brand, @username, or instanceId..."
                : activeTab === "patches"
                ? "Filter saved patches by title, @username, or patch ID..."
                : "Filter users by username, email, or role..."
            }
            className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#0d121c] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-[#e1e6ed] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              title="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-[#64748b] hover:text-white bg-transparent border-0 cursor-pointer p-0"
            >
              &times;
            </button>
          )}
        </div>

        {/* SORT DROPDOWN PILL (Matches Rack Manager & Saved Patches) */}
        <SortDropdown
          sortBy={activeTab === "users" ? "username" : sortBy}
          sortOrder={sortOrder}
          isSortOpen={isSortOpen}
          setIsSortOpen={setIsSortOpen}
          sortRef={sortRef}
          handleSelectSort={handleSelectSort}
          handleSelectOrder={handleSelectOrder}
          sectionLabel="Sort Field"
          title={`Sort by ${
            sortBy === "name" && activeTab !== "users" ? "Name" : "Username"
          } (${sortOrder === "desc" ? "Descending Z-A" : "Ascending A-Z"})`}
          fields={
            activeTab === "users"
              ? [
                  {
                    value: "username",
                    label: `Username (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
                    pillLabel: "User",
                  },
                ]
              : [
                  {
                    value: "username",
                    label: `Username (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
                    pillLabel: "User",
                  },
                  {
                    value: "name",
                    label: `${
                      activeTab === "modules" ? "Module Name" : "Patch Name"
                    } (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
                    pillLabel: "Name",
                  },
                ]
          }
        />
      </div>

      {/* SCROLLABLE TABLE CONTENT */}
      <div className="h-[21.25rem] overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-3">
        {/* TAB 1: ALL RACK MODULES (GROUPED BY USERNAME) */}
        {activeTab === "modules" && (
          <>
            {groupedRackModulesByUser.length === 0 ? (
              <div className="py-12 text-center text-[#7a8599] font-mono text-sm">
                No calibrated rack modules found across users.
              </div>
            ) : (
              groupedRackModulesByUser.map(({ username, items }) => (
                <div
                  key={username}
                  className="flex flex-col gap-2 p-2.5 rounded-xl bg-[#0b0f17]/80 border border-white/[0.06]"
                >
                  {/* USER GROUP HEADER */}
                  <div className="flex items-center justify-between px-2 py-1 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <i className="bi bi-person-badge text-sm text-[#00ffc4]"></i>
                      <span className="font-mono text-sm font-bold text-[#00ffc4] tracking-wider">
                        @{username}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#8a94a6] uppercase">
                      {items.length} {items.length === 1 ? "Module" : "Modules"}
                    </span>
                  </div>

                  {items.map((item) => {
                    const controlCount = getCalibrationControlCount(
                      item.calibration
                    );
                    const isLocked = item.calibration?.isLocked === true;

                    return (
                      <div
                        key={`${item.username}-${item.instanceId}`}
                        className="flex items-center justify-between p-3 rounded-lg bg-[#101622]/90 border border-white/[0.07] hover:border-[#00ffc4]/40 transition-colors"
                      >
                        <div className="flex flex-col min-w-0 flex-1 mr-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-base text-white truncate">
                              {item.name}
                            </span>
                            <span className="px-2 py-0.5 rounded text-xs font-mono bg-white/[0.05] text-[#8a94a6] border border-white/10">
                              {item.instanceId}
                            </span>
                            {isLocked && (
                              <span className="px-2 py-0.5 rounded text-xs font-mono text-[#ff0055] bg-[#ff0055]/10 border border-[#ff0055]/30">
                                LOCKED
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-[#8a94a6] font-mono mt-0.5 truncate">
                            {item.brand} • {item.hp} HP ({item.u || 3}U) •{" "}
                            <span className="text-[#00ffc4]">
                              {controlCount} calibrated{" "}
                              {controlCount === 1 ? "control" : "controls"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditRackModule(item)}
                            title="View and edit this module's calibrated jacks, knobs, and custom controls in Rack Manager"
                            className="px-3 py-1.5 rounded text-xs font-mono font-bold bg-[#00ffc4]/15 hover:bg-[#00ffc4]/25 text-[#00ffc4] border border-[#00ffc4]/40 cursor-pointer transition-colors flex items-center gap-1.5"
                          >
                            <i className="bi bi-sliders"></i>
                            <span>VIEW / EDIT</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteRackModule(item)}
                            title="Delete this rack module item"
                            className="px-2.5 py-1.5 rounded text-xs font-mono font-bold bg-[#ff0055]/15 hover:bg-[#ff0055]/30 text-[#ff3366] border border-[#ff0055]/40 cursor-pointer transition-colors"
                          >
                            <i className="bi bi-trash3-fill"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </>
        )}

        {/* TAB 2: ALL SAVED PATCHES (GROUPED BY USERNAME) */}
        {activeTab === "patches" && (
          <>
            {groupedSavedPatchesByUser.length === 0 ? (
              <div className="py-12 text-center text-[#7a8599] font-mono text-sm">
                No saved patches found across users.
              </div>
            ) : (
              groupedSavedPatchesByUser.map(({ username, patches }) => (
                <div
                  key={username}
                  className="flex flex-col gap-2 p-2.5 rounded-xl bg-[#0b0f17]/80 border border-white/[0.06]"
                >
                  {/* USER GROUP HEADER */}
                  <div className="flex items-center justify-between px-2 py-1 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <i className="bi bi-person-badge text-sm text-[#00ffc4]"></i>
                      <span className="font-mono text-sm font-bold text-[#00ffc4] tracking-wider">
                        @{username}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#8a94a6] uppercase">
                      {patches.length}{" "}
                      {patches.length === 1 ? "Saved Patch" : "Saved Patches"}
                    </span>
                  </div>

                  {patches.map((patch) => {
                    const modCount = Array.isArray(patch.patchRack)
                      ? patch.patchRack.length
                      : 0;
                    const connCount = Array.isArray(patch.connections)
                      ? patch.connections.length
                      : 0;
                    const owner = patch.username || patch.author || "user";

                    return (
                      <div
                        key={`${owner}-${patch.id}`}
                        className="flex items-center justify-between p-3 rounded-lg bg-[#101622]/90 border border-white/[0.07] hover:border-[#00ffc4]/40 transition-colors"
                      >
                        <div className="flex flex-col min-w-0 flex-1 mr-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-base text-white truncate">
                              {patch.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleTogglePatchVisibility(patch)}
                              title="Click to toggle Public / Private visibility"
                              className={`px-2 py-0.5 rounded text-xs font-mono font-bold uppercase cursor-pointer border transition-colors ${
                                patch.isPublic
                                  ? "bg-[#00ffc4]/15 text-[#00ffc4] border-[#00ffc4]/40 hover:bg-[#00ffc4]/25"
                                  : "bg-white/[0.05] text-[#8a94a6] border-white/15 hover:text-white"
                              }`}
                            >
                              {patch.isPublic ? "PUBLIC" : "PRIVATE"}
                            </button>
                          </div>
                          <div className="text-sm text-[#8a94a6] font-mono mt-0.5 truncate">
                            {modCount} {modCount === 1 ? "module" : "modules"}{" "}
                            • {connCount}{" "}
                            {connCount === 1 ? "connection" : "connections"}
                            {patch.bpm ? ` • ${patch.bpm} BPM` : ""} • ID:{" "}
                            {patch.id}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleViewPatch(patch)}
                            title="Inspect this patch"
                            className="px-2.5 py-1.5 rounded text-xs font-mono font-bold bg-white/[0.06] hover:bg-white/[0.12] text-[#e1e6ed] border border-white/15 cursor-pointer transition-colors"
                          >
                            VIEW
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEditPatch(patch)}
                            title="Load this patch into Patch Studio to edit and save"
                            className="px-3 py-1.5 rounded text-xs font-mono font-bold bg-[#00ffc4]/15 hover:bg-[#00ffc4]/25 text-[#00ffc4] border border-[#00ffc4]/40 cursor-pointer transition-colors flex items-center gap-1.5"
                          >
                            <i className="bi bi-pencil-square"></i>
                            <span>EDIT</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeletePatch(patch)}
                            title="Delete this saved patch group"
                            className="px-2.5 py-1.5 rounded text-xs font-mono font-bold bg-[#ff0055]/15 hover:bg-[#ff0055]/30 text-[#ff3366] border border-[#ff0055]/40 cursor-pointer transition-colors"
                          >
                            <i className="bi bi-trash3-fill"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </>
        )}

        {/* TAB 3: ALL USERS */}
        {activeTab === "users" && (
          <>
            {filteredUsers.length === 0 ? (
              <div className="py-12 text-center text-[#7a8599] font-mono text-sm">
                No users found.
              </div>
            ) : (
              filteredUsers.map((user) => {
                const isEditing = editingUsername === user.username;
                const isSelf =
                  currentUser?.username?.toLowerCase() ===
                  user.username?.toLowerCase();
                const userModuleCount = allRackModules.filter(
                  (m) =>
                    (m.username || "").toLowerCase() ===
                    user.username.toLowerCase()
                ).length;
                const userPatchCount = allSavedPatches.filter(
                  (p) =>
                    (p.username || p.author || "").toLowerCase() ===
                    user.username.toLowerCase()
                ).length;

                return (
                  <div
                    key={user.username}
                    className="flex flex-col p-3 rounded-lg bg-[#101622]/90 border border-white/[0.07] hover:border-[#00ffc4]/40 transition-colors gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col min-w-0 flex-1 mr-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-base text-white">
                            @{user.username}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-mono font-bold uppercase ${
                              String(user.role).toUpperCase() === "ADMIN"
                                ? "bg-[#00ffc4]/15 text-[#00ffc4] border border-[#00ffc4]/40"
                                : "bg-[#bf55ec]/15 text-[#d98aff] border border-[#bf55ec]/40"
                            }`}
                          >
                            {user.role || "USER"}
                          </span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded text-xs font-mono bg-white/[0.06] text-[#8a94a6]">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-[#8a94a6] font-mono mt-0.5 truncate">
                          {user.email || `${user.username}@matrix.io`} •{" "}
                          <button
                            type="button"
                            onClick={() =>
                              handleFilterByUser(user.username, "modules")
                            }
                            className="text-[#00ffc4] hover:underline bg-transparent border-0 p-0 font-mono text-sm cursor-pointer"
                          >
                            {userModuleCount} rack{" "}
                            {userModuleCount === 1 ? "module" : "modules"}
                          </button>{" "}
                          •{" "}
                          <button
                            type="button"
                            onClick={() =>
                              handleFilterByUser(user.username, "patches")
                            }
                            className="text-[#00ffc4] hover:underline bg-transparent border-0 p-0 font-mono text-sm cursor-pointer"
                          >
                            {userPatchCount} saved{" "}
                            {userPatchCount === 1 ? "patch" : "patches"}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleFilterByUser(user.username, "modules")
                          }
                          title="View this user's rack modules and patches"
                          className="px-2.5 py-1.5 rounded text-xs font-mono font-bold bg-white/[0.06] hover:bg-white/[0.12] text-[#e1e6ed] border border-white/15 cursor-pointer transition-colors"
                        >
                          VIEW ITEMS
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? handleCancelEditUser()
                              : handleStartEditUser(user)
                          }
                          title="Edit this user's email, role, or password"
                          className="px-3 py-1.5 rounded text-xs font-mono font-bold bg-[#00ffc4]/15 hover:bg-[#00ffc4]/25 text-[#00ffc4] border border-[#00ffc4]/40 cursor-pointer transition-colors"
                        >
                          {isEditing ? "CANCEL" : "EDIT"}
                        </button>

                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(user.username)}
                          title={
                            isSelf
                              ? "Cannot delete your own active admin account"
                              : "Delete user and cascade remove their items & patches"
                          }
                          className={`px-2.5 py-1.5 rounded text-xs font-mono font-bold border transition-colors ${
                            isSelf
                              ? "opacity-40 cursor-not-allowed bg-white/5 text-[#64748b] border-white/10"
                              : "bg-[#ff0055]/15 hover:bg-[#ff0055]/30 text-[#ff3366] border-[#ff0055]/40 cursor-pointer"
                          }`}
                        >
                          <i className="bi bi-trash3-fill"></i>
                        </button>
                      </div>
                    </div>

                    {/* INLINE EDIT FORM FOR USER */}
                    {isEditing && (
                      <div className="mt-1 pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                        <div>
                          <label className="block text-xs font-mono uppercase text-[#8a94a6] mb-1">
                            Email
                          </label>
                          <input
                            type="email"
                            value={editUserForm.email}
                            onChange={(e) =>
                              setEditUserForm((prev) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono uppercase text-[#8a94a6] mb-1">
                            Role
                          </label>
                          <select
                            value={editUserForm.role}
                            onChange={(e) =>
                              setEditUserForm((prev) => ({
                                ...prev,
                                role: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-[#00ffc4] outline-none cursor-pointer"
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div className="flex-1">
                            <label className="block text-xs font-mono uppercase text-[#8a94a6] mb-1">
                              New Password (Optional)
                            </label>
                            <input
                              type="password"
                              value={editUserForm.newPassword}
                              placeholder="Leave blank to keep"
                              onChange={(e) =>
                                setEditUserForm((prev) => ({
                                  ...prev,
                                  newPassword: e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-white outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveUserEdit(user.username)}
                            className="px-3 py-1.5 rounded text-xs font-mono font-bold bg-[#00ffc4] text-[#070a10] hover:brightness-110 cursor-pointer shrink-0"
                          >
                            SAVE
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}
      </div>

      {/* FOOTER ACTIONS */}
      <div className="modal-actions mt-4 flex justify-end">
        <button
          type="button"
          onClick={closeModal}
          className="modal-btn secondary-btn"
        >
          Close
        </button>
      </div>
    </>
  );
}
