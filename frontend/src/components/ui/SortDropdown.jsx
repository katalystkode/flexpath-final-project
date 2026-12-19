/*
Reusable Sort & Filter Dropdown Pill Component used across Active Rack,
Saved Patches, Patch Vault, and Admin Console.
*/
export default function SortDropdown({
  sortBy,
  sortOrder,
  isSortOpen,
  setIsSortOpen,
  sortRef,
  handleSelectSort,
  handleSelectOrder,
  fields = [],
  sectionLabel = "Sort By",
  ascLabel = "Ascending (A-Z)",
  descLabel = "Descending (Z-A)",
  filterOptions = null,
  filterValue = null,
  onSelectFilter = null,
  filterSectionLabel = "Creator Filter",
  title = "Sort options",
  compact = false,
}) {
  const activeField =
    fields.find((f) => f.value === sortBy) || fields[0] || {};
  const activeFilter = filterOptions?.find((f) => f.value === filterValue);

  const pillIcon =
    activeField.pillIcon ||
    (sortOrder === "desc" ? "bi-sort-alpha-up" : "bi-sort-alpha-down");
  const pillIconColor = activeField.pillIconColor || "text-[#00ffc4]";

  return (
    <div ref={sortRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsSortOpen((prev) => !prev)}
        title={title}
        className={`sort-pill-btn rounded-md font-mono flex items-center cursor-pointer ${
          compact
            ? "px-2 py-1 text-[12px] gap-1.5"
            : "px-2.5 py-1 text-[13px] gap-2"
        } ${isSortOpen ? "open" : ""}`}
      >
        <i className={`bi ${pillIcon} text-sm ${pillIconColor}`}></i>
        <span className="uppercase tracking-wider font-semibold">
          {activeField.pillLabel || activeField.label}{" "}
          {sortOrder === "asc" ? "↑" : "↓"}
          {activeFilter?.pillSuffix || ""}
        </span>
        <i
          className={`bi bi-chevron-down text-[11px] transition-all duration-150 ${
            isSortOpen ? "rotate-180 text-[#00ffc4]" : "text-[#586275]"
          }`}
        />
      </button>

      {isSortOpen && (
        <div className="modal-dropdown-popover absolute right-0 top-[calc(100%+4px)] z-50 min-w-[195px] p-1.5 rounded-lg flex flex-col gap-0.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748b] px-2.5 py-1 select-none">
            {sectionLabel}
          </div>

          {fields.map((field) => {
            const isActive = sortBy === field.value;
            const activeClass = field.activeClass || "active";
            const itemIcon =
              field.icon ||
              (field.dynamicAlphaIcon
                ? sortOrder === "desc"
                  ? "bi-sort-alpha-up"
                  : "bi-sort-alpha-down"
                : null);

            return (
              <button
                key={field.value}
                type="button"
                onClick={() => handleSelectSort(field.value)}
                className={`sort-dropdown-item w-full text-left px-3 py-2 rounded text-sm font-mono flex items-center justify-between cursor-pointer ${
                  isActive ? activeClass : ""
                }`}
              >
                <div className="flex items-center gap-2">
                  {itemIcon && <i className={`bi ${itemIcon} text-sm`}></i>}
                  <span>{field.label}</span>
                </div>
                {isActive && <i className="bi bi-check-lg text-sm"></i>}
              </button>
            );
          })}

          <div className="border-t border-white/10 my-1" />
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748b] px-2.5 py-1 select-none">
            Order
          </div>

          <button
            type="button"
            onClick={() => handleSelectOrder("asc")}
            className={`sort-dropdown-item w-full text-left px-3 py-2 rounded text-sm font-mono flex items-center justify-between cursor-pointer ${
              sortOrder === "asc" ? "active" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <i className="bi bi-sort-up-alt text-sm"></i>
              <span>{ascLabel}</span>
            </div>
            {sortOrder === "asc" && <i className="bi bi-check-lg text-sm"></i>}
          </button>

          <button
            type="button"
            onClick={() => handleSelectOrder("desc")}
            className={`sort-dropdown-item w-full text-left px-3 py-2 rounded text-sm font-mono flex items-center justify-between cursor-pointer ${
              sortOrder === "desc" ? "active" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <i className="bi bi-sort-down text-sm"></i>
              <span>{descLabel}</span>
            </div>
            {sortOrder === "desc" && (
              <i className="bi bi-check-lg text-sm"></i>
            )}
          </button>

          {filterOptions && filterOptions.length > 0 && (
            <>
              <div className="border-t border-white/10 my-1" />
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748b] px-2.5 py-1 select-none">
                {filterSectionLabel}
              </div>

              {filterOptions.map((opt) => {
                const isSelected = filterValue === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onSelectFilter?.(opt.value);
                      setIsSortOpen(false);
                    }}
                    className={`sort-dropdown-item w-full text-left px-3 py-2 rounded text-sm font-mono flex items-center justify-between cursor-pointer ${
                      isSelected ? "active" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {opt.icon && <i className={`bi ${opt.icon} text-sm`}></i>}
                      <span>{opt.label}</span>
                    </div>
                    {isSelected && <i className="bi bi-check-lg text-sm"></i>}
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
