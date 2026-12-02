import { useContext, useRef } from "react";
import { PatchContext } from "../../context/PatchContext";
import { DataContext } from "../../context/DataContext";
import { ModalContext } from "../../context/ModalContext";
import useScrollToSelectedCard from "../../hooks/useScrollToSelectedCard";
import { unlockedIcon, lockedIcon } from "../ui/LockIcons";

const getConnectionCardSelector = (connId) =>
  `.rack-module-card[data-connection-id="${String(connId).replace(/"/g, '\\"')}"]`;

export default function ConnectionsView({ readOnlyPatch } = {}) {
  const isReadOnly = readOnlyPatch !== undefined;

  const patchCtx = useContext(PatchContext);
  const dataCtx = useContext(DataContext);
  const { openModal } = useContext(ModalContext);
  const listRef = useRef(null);

  const selectedConnectionId = isReadOnly
    ? dataCtx.inspectedConnectionId
    : patchCtx.selectedConnectionId;

  useScrollToSelectedCard(
    listRef,
    selectedConnectionId,
    getConnectionCardSelector
  );

  if (isReadOnly && !readOnlyPatch) {
    return (
      <p className="empty-rack-msg text-center mt-3">
        Select a patch first to view its rack modules and connections.
      </p>
    );
  }

  const connections = isReadOnly
    ? readOnlyPatch?.connections || []
    : patchCtx.connections || [];
  const setSelectedConnectionId = isReadOnly
    ? dataCtx.setInspectedConnectionId
    : patchCtx.setSelectedConnectionId;
  const isConnectionsLocked = isReadOnly ? true : patchCtx.isConnectionsLocked;
  const setIsConnectionsLocked = patchCtx.setIsConnectionsLocked;

  const notesText = isReadOnly
    ? readOnlyPatch?.notes
    : patchCtx.currentPatchMeta?.notes;
  const hasNote = Boolean(notesText?.trim());

  const handleOpenNotes = () => {
    if (isReadOnly) {
      openModal("patchNote", {
        readOnly: true,
        notes: readOnlyPatch.notes,
        patchName: readOnlyPatch.name,
      });
    } else {
      openModal("patchNote", { readOnly: isConnectionsLocked });
    }
  };

  return (
    <div className="flex flex-col">
      {/* HEADER COUNT, NOTE BUTTON & LOCK */}
      <div className="flex items-center justify-between mb-[13.2px] shrink-0">
        <h2 className="text-[1.1rem] font-bold uppercase tracking-[1.1px] text-[#8a94a6] m-0">
          Connections ({connections.length})
        </h2>

        <div className="flex items-center gap-2">
          {hasNote && (
            <button
              type="button"
              onClick={handleOpenNotes}
              title={
                isReadOnly
                  ? "View Patch Note"
                  : isConnectionsLocked
                    ? "View Patch Note (Locked)"
                    : "View or Edit Patch Note"
              }
              className="sort-pill-btn px-2.5 py-1 rounded-md text-[13px] font-mono flex items-center gap-1.5 cursor-pointer"
            >
              <i className="bi bi-journal-text text-sm text-[#00ffc4]"></i>
              <span className="uppercase tracking-wider font-semibold">
                Notes
              </span>
            </button>
          )}

          {!isReadOnly && (
            <button
              id="toggle-connections-lock-btn"
              onClick={() => setIsConnectionsLocked((prev) => !prev)}
              title={
                isConnectionsLocked ? "Unlock Connections" : "Lock Connections"
              }
              className={`sidebar-lock-btn ${
                isConnectionsLocked ? "locked" : ""
              }`}
            >
              {isConnectionsLocked ? lockedIcon : unlockedIcon}
            </button>
          )}
        </div>
      </div>

      {/* EMPTY STATE */}
      {connections.length === 0 ? (
        <p className="empty-rack-msg text-center">
          {isReadOnly ? (
            "No patch connections in this patch."
          ) : (
            <>
              No patch connections created yet.
              <br />
              Click + Connection in the toolbar to patch!
            </>
          )}
        </p>
      ) : (
        /* CONNECTIONS LIST */
        <div ref={listRef} className="flex flex-col gap-2">
          {connections.map((conn) => {
            const cableColor = conn.color || "#00ffc4";
            const isSelected = selectedConnectionId === conn.id;

            return (
              <div
                key={conn.id}
                data-connection-id={conn.id}
                onClick={() =>
                  setSelectedConnectionId(isSelected ? null : conn.id)
                }
                className={`rack-module-card group flex items-center justify-between p-3 ${
                  isSelected ? "selected" : ""
                }`}
              >
                <div className="flex items-center gap-3 overflow-hidden flex-1 min-w-0">
                  {/* CABLE COLOR BADGE */}
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: cableColor,
                      boxShadow: `0 0 8px ${cableColor}`,
                    }}
                  />

                  {/* CONNECTION DETAILS */}
                  <div className="card-info overflow-hidden min-w-0 flex-1">
                    <div className="overflow-hidden">
                      <span className="card-title truncate block text-[#e1e6ed]">
                        {conn.fromModuleName || "Output Module"}
                        <span className="text-[#00ffc4] mx-1.5 font-bold">
                          ➔
                        </span>
                        {conn.toModuleName || "Input Module"}
                      </span>
                      <span className="card-meta truncate block">
                        {conn.fromJackName || "Out"} ➔ {conn.toJackName || "In"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ACTIONS: EDIT & DELETE (ONLY IN EDITABLE PATCH STUDIO) */}
                {!isReadOnly && !isConnectionsLocked && (
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <button
                      type="button"
                      className="edit-jack-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal("editConnection", { connection: conn });
                      }}
                      title="Edit Connection"
                    >
                      &#9998;
                    </button>
                    <button
                      type="button"
                      className="card-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal("deleteConnection", { connection: conn });
                      }}
                      title="Delete Connection"
                    >
                      <i className="bi bi-trash3-fill"></i>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
