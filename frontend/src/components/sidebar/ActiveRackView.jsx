import { useContext, useMemo } from "react";
import { RackContext } from "../../context/RackContext";
import useSortControl from "../../hooks/useSortControl";
import {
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

  const sortedRack = useMemo(
    () => sortRackModules(activeRack, sortBy, sortOrder),
    [activeRack, sortBy, sortOrder]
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
    <div className="flex flex-col h-full min-h-0">
      {/* HEADER COUNT, SORT & LOCK */}
      <div className="flex items-center justify-between mb-[13.2px] shrink-0">
        <h2 className="text-[1.1rem] font-bold uppercase tracking-[1.1px] text-[#8a94a6] m-0">
          Active Rack ({activeRack.length})
        </h2>

        <div className="flex items-center gap-1.5">
          {activeRack.length > 0 && (
            <SortDropdown
              {...sortControl}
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

      {/* EMPTY STATE */}
      {activeRack.length === 0 ? (
        <p className="empty-rack-msg text-center mt-3">
          No modules in active rack.
          <br />
          Search above to add!
        </p>
      ) : (
        /* SORTED MODULE LIST */
        <div className="flex flex-col">
          {sortedRack.map((module) => {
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
