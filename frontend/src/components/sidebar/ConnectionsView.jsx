import { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PatchContext } from "../../context/PatchContext";
import { DataContext } from "../../context/DataContext";
import { ModalContext } from "../../context/ModalContext";
import useScrollToSelectedCard from "../../hooks/useScrollToSelectedCard";
import { unlockedIcon, lockedIcon } from "../ui/LockIcons";

const getConnectionCardSelector = (connId) =>
  `.rack-module-card[data-connection-id="${String(connId).replace(/"/g, '\\"')}"]`;

function ConnectionCardSummary({ conn, showGrip, gripClassName }) {
  const cableColor = conn.color || "#00ffc4";
  return (
    <div className="flex items-center gap-2.5 overflow-hidden flex-1 min-w-0">
      {showGrip && (
        <i
          className={`bi bi-grip-vertical text-sm shrink-0 -ml-1 ${gripClassName}`}
          aria-hidden="true"
        />
      )}
      <span
        className="w-3.5 h-3.5 rounded-full shrink-0"
        style={{
          backgroundColor: cableColor,
          boxShadow: `0 0 8px ${cableColor}`,
        }}
      />
      <div className="card-info overflow-hidden min-w-0 flex-1">
        <div className="overflow-hidden">
          <span className="card-title truncate block text-[#e1e6ed]">
            {conn.fromModuleName || "Output Module"}
            <span className="text-[#00ffc4] mx-1.5 font-bold">➔</span>
            {conn.toModuleName || "Input Module"}
          </span>
          <span className="card-meta truncate block">
            {conn.fromJackName || "Out"} ➔ {conn.toJackName || "In"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ConnectionsView({ readOnlyPatch } = {}) {
  const isReadOnly = readOnlyPatch !== undefined;

  const patchCtx = useContext(PatchContext);
  const dataCtx = useContext(DataContext);
  const { openModal } = useContext(ModalContext);
  const listRef = useRef(null);
  const ghostRef = useRef(null);
  const suppressClickRef = useRef(false);
  const cleanupDragRef = useRef(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragGhost, setDragGhost] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);

  const selectedConnectionId = isReadOnly
    ? dataCtx.inspectedConnectionId
    : patchCtx.selectedConnectionId;

  useScrollToSelectedCard(
    listRef,
    selectedConnectionId,
    getConnectionCardSelector
  );

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
    };
  }, []);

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
  const reorderConnections = patchCtx.reorderConnections;
  const canReorder =
    !isReadOnly && !isConnectionsLocked && connections.length > 1;

  const computeDropTarget = (sourceId, clientY) => {
    const cards = Array.from(
      listRef.current?.querySelectorAll("[data-connection-id]") || []
    );
    if (cards.length === 0) return null;

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const id = card.getAttribute("data-connection-id");
      const rect = card.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (clientY < midY) {
        return id === sourceId ? null : { id, position: "before" };
      }
    }

    const lastId = cards[cards.length - 1].getAttribute("data-connection-id");
    return lastId === sourceId ? null : { id: lastId, position: "after" };
  };

  const handleCardMouseDown = (e, conn) => {
    if (!canReorder || e.button !== 0 || e.target.closest("button")) return;

    const connId = conn.id;
    const cardRect = e.currentTarget.getBoundingClientRect();
    const startY = e.clientY;
    const offsetY = startY - cardRect.top;
    let pointerY = e.clientY;
    let isDragging = false;
    let currentTarget = null;
    let rafId = null;

    document.body.classList.add("is-reordering-connections");

    const tickAutoScroll = () => {
      const scrollEl = listRef.current?.closest(".sidebar-view");
      if (scrollEl && isDragging) {
        const rect = scrollEl.getBoundingClientRect();
        const topZone = 88;
        const bottomZone = 64;
        const maxSpeed = 12;

        if (pointerY < rect.top + topZone) {
          const ratio = Math.min(1, (rect.top + topZone - pointerY) / topZone);
          scrollEl.scrollTop -= Math.max(2, ratio * maxSpeed);
        } else if (pointerY > rect.bottom - bottomZone) {
          const ratio = Math.min(
            1,
            (pointerY - (rect.bottom - bottomZone)) / bottomZone
          );
          scrollEl.scrollTop += Math.max(2, ratio * maxSpeed);
        }

        const nextTarget = computeDropTarget(connId, pointerY);
        currentTarget = nextTarget;
        setDropTarget((prev) =>
          prev?.id === nextTarget?.id && prev?.position === nextTarget?.position
            ? prev
            : nextTarget
        );
      }
      rafId = requestAnimationFrame(tickAutoScroll);
    };

    const handleMouseMove = (ev) => {
      pointerY = ev.clientY;
      if (!isDragging && Math.abs(ev.clientY - startY) > 4) {
        isDragging = true;
        setDraggedId(connId);
        setDragGhost({
          conn,
          left: cardRect.left,
          top: ev.clientY - offsetY,
          width: cardRect.width,
        });
        rafId = requestAnimationFrame(tickAutoScroll);
      }
      if (isDragging) {
        if (ghostRef.current) {
          ghostRef.current.style.top = `${ev.clientY - offsetY}px`;
        }
        const nextTarget = computeDropTarget(connId, ev.clientY);
        currentTarget = nextTarget;
        setDropTarget((prev) =>
          prev?.id === nextTarget?.id && prev?.position === nextTarget?.position
            ? prev
            : nextTarget
        );
      }
    };

    const cleanup = () => {
      document.body.classList.remove("is-reordering-connections");
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      if (rafId !== null) cancelAnimationFrame(rafId);
      cleanupDragRef.current = null;
    };

    const handleMouseUp = () => {
      cleanup();
      if (isDragging) {
        suppressClickRef.current = true;
        if (currentTarget && currentTarget.id !== connId) {
          reorderConnections?.(connId, currentTarget.id, currentTarget.position);
        }
      }
      setDraggedId(null);
      setDragGhost(null);
      setDropTarget(null);
    };

    cleanupDragRef.current = cleanup;
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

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
      <div className="active-rack-sticky-header">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <h2 className="text-[0.86rem] font-bold uppercase tracking-[0.4px] text-[#8a94a6] m-0 whitespace-nowrap min-w-0 truncate">
            Connections ({connections.length})
          </h2>

          <div className="flex items-center gap-1.5">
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
            const isSelected = selectedConnectionId === conn.id;
            const isDragging = draggedId === conn.id;
            const isDropBefore =
              dropTarget?.id === conn.id && dropTarget?.position === "before";
            const isDropAfter =
              dropTarget?.id === conn.id && dropTarget?.position === "after";

            return (
              <div
                key={conn.id}
                data-connection-id={conn.id}
                onMouseDown={(e) => handleCardMouseDown(e, conn)}
                onClick={() => {
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  setSelectedConnectionId(isSelected ? null : conn.id);
                }}
                className={`rack-module-card group relative flex items-center justify-between p-3 ${
                  isSelected ? "selected" : ""
                } ${canReorder ? "cursor-grab active:cursor-grabbing" : ""} ${
                  isDragging ? "opacity-40 scale-[0.98]" : ""
                }`}
              >
                {isDropBefore && (
                  <div className="absolute -top-[5px] left-1 right-1 h-[2px] rounded-full bg-[#00ffc4] shadow-[0_0_10px_rgba(0,255,196,0.9)] pointer-events-none z-20" />
                )}
                {isDropAfter && (
                  <div className="absolute -bottom-[5px] left-1 right-1 h-[2px] rounded-full bg-[#00ffc4] shadow-[0_0_10px_rgba(0,255,196,0.9)] pointer-events-none z-20" />
                )}
                <ConnectionCardSummary
                  conn={conn}
                  showGrip={canReorder}
                  gripClassName="text-[#586275] group-hover:text-[#00ffc4]/80 transition-colors"
                />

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

      {dragGhost &&
        createPortal(
          <div
            ref={ghostRef}
            className="rack-module-card connection-drag-ghost flex items-center justify-between p-3"
            style={{
              left: `${dragGhost.left}px`,
              top: `${dragGhost.top}px`,
              width: `${dragGhost.width}px`,
            }}
          >
            <ConnectionCardSummary
              conn={dragGhost.conn}
              showGrip
              gripClassName="text-[#00ffc4]/80"
            />
          </div>,
          document.body
        )}
    </div>
  );
}
