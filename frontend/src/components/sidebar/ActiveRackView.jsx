import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { RackContext } from "../../context/RackContext";
import useSortControl from "../../hooks/useSortControl";
import {
  filterRackModules,
  getModuleCopyNumbers,
  sortRackModules,
} from "../../utils/moduleCalibrationUtils";
import { unlockedIcon, lockedIcon } from "../ui/LockIcons";
import SortDropdown from "../ui/SortDropdown";

export default function ActiveRackView() {
  const {
    activeRack,
    activeModule,
    setActiveModule,
    isRackLocked,
    setIsRackLocked,
  } = useContext(RackContext);

  const sortControl = useSortControl({
    storageKey: "eurorack_active_rack_sort",
    defaultSortBy: "name",
    defaultSortOrder: "asc",
  });
  const { sortBy, sortOrder } = sortControl;
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const handleToggleSearch = () => {
    setIsSearchOpen((prev) => {
      if (prev) setSearchQuery("");
      return !prev;
    });
  };

  const handleCloseSearch = () => {
    setSearchQuery("");
    setIsSearchOpen(false);
  };

  const sortedRack = useMemo(
    () => sortRackModules(activeRack, sortBy, sortOrder),
    [activeRack, sortBy, sortOrder]
  );

  const visibleRack = useMemo(
    () => filterRackModules(sortedRack, searchQuery, sortBy),
    [sortedRack, searchQuery, sortBy]
  );

  const copyNumbers = useMemo(
    () => getModuleCopyNumbers(activeRack),
    [activeRack]
  );

  const sortFields = [
    {
      value: "name",
      label: `Name (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
      pillLabel: "Name",
    },
    {
      value: "brand",
      label: `Brand (${sortOrder === "desc" ? "Z-A" : "A-Z"})`,
      pillLabel: "Brand",
    },
  ];

  return (
    <div className="flex flex-col">
      <div className="active-rack-sticky-header">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
        <h2 className="text-[0.86rem] font-bold uppercase tracking-[0.4px] text-[#8a94a6] m-0 whitespace-nowrap min-w-0 truncate">
          Active Rack ({activeRack.length})
        </h2>

        <div className="flex items-center gap-1 shrink-0">
          {activeRack.length > 0 && (
            <button
              type="button"
              onClick={handleToggleSearch}
              title={isSearchOpen ? "Close Rack Filter" : "Filter Active Rack"}
              aria-label={isSearchOpen ? "Close Rack Filter" : "Filter Active Rack"}
              className={`sidebar-search-btn ${isSearchOpen ? "active" : ""}`}
            >
              <i className="bi bi-search" aria-hidden="true" />
            </button>
          )}

          {activeRack.length > 0 && (
            <SortDropdown
              {...sortControl}
              compact
              fields={sortFields}
              sectionLabel="Sort Field"
              title={`Sort modules by: ${
                sortBy === "name" ? "Name" : "Brand"
              } (${
                sortOrder === "desc" ? "Descending Z-A" : "Ascending A-Z"
              })`}
            />
          )}

          {/* LOCK BUTTON */}
          <button
            id="toggle-rack-lock-btn"
            onClick={() => setIsRackLocked((prev) => !prev)}
            title={isRackLocked ? "Unlock Active Rack" : "Lock Active Rack"}
            className={`sidebar-lock-btn ${isRackLocked ? "locked" : ""}`}
          >
            {isRackLocked ? lockedIcon : unlockedIcon}
          </button>
        </div>
      </div>

      {activeRack.length > 0 && (
        <div
          className={`active-rack-search-wrap ${
            isSearchOpen ? "active-rack-search-wrap--open" : ""
          }`}
        >
          <div className="active-rack-search-inner">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  handleCloseSearch();
                }
              }}
              placeholder="Search name or brand..."
              aria-label="Filter active rack by name or brand"
              tabIndex={isSearchOpen ? 0 : -1}
              className="active-rack-search-input"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                title="Clear Filter"
                aria-label="Clear Filter"
                className="active-rack-search-clear"
              >
                &times;
              </button>
            )}
          </div>
        </div>
      )}
      </div>

      {/* EMPTY STATE */}
      {activeRack.length === 0 ? (
        <p className="empty-rack-msg text-center mt-3">
          No modules in active rack.
          <br />
          Search above to add!
        </p>
      ) : visibleRack.length === 0 ? (
        <p className="empty-rack-msg text-center mt-3">
          No modules match &ldquo;{searchQuery.trim()}&rdquo;.
        </p>
      ) : (
        /* SORTED MODULE LIST */
        <div className="flex flex-col">
          {visibleRack.map((module) => {
            const isSelected = activeModule?.instanceId === module.instanceId;
            const copyNum = copyNumbers[module.instanceId];

            return (
              <div
                key={module.instanceId}
                onClick={() => setActiveModule(module)}
                className={`rack-module-card group ${
                  isSelected ? "selected" : ""
                }`}
              >
                <div className="card-info overflow-hidden">
                  <span className="card-title truncate">
                    {module.name}
                    {copyNum && (
                      <span className="ml-1.5 text-sm font-mono font-normal text-[#8a94a6] tracking-normal">
                        ({copyNum})
                      </span>
                    )}
                  </span>
                  <span className="card-meta truncate">
                    {module.brand || module.manufacturer || "Unknown"} •{" "}
                    {module.hp || 0} HP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
