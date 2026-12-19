import { useState, useContext, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";
import useSearch, { getSearchModeConfig } from "../hooks/useSearch";
import useMarquee from "../hooks/useMarquee";
import useOutsideClick from "../hooks/useOutsideClick";
import { DataContext } from "../context/DataContext";
import { RackContext } from "../context/RackContext";
import { PatchContext } from "../context/PatchContext";
import { getModuleCopyNumbers } from "../utils/moduleCalibrationUtils";
import Button from "./ui/Button";

export default function SearchBar() {
  const { pathname } = useLocation();
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useOutsideClick(containerRef, () => setIsOpen(false), isOpen);

  const {
    allModules,
    savedPatches,
    setSelectedPatchId,
    publicPatches,
    setSelectedVaultPatchId,
  } = useContext(DataContext);
  const { activeRack, addModuleToRack, isRackLocked } = useContext(RackContext);
  const { patchRack, addModuleToPatchRack, isLocked: isPatchLocked } =
    useContext(PatchContext);

  const {
    searchContext,
    placeholder,
    isPatchStudio,
    isPatchVault,
    isRackManager,
    isPatchSearch,
  } = getSearchModeConfig(pathname);

  const moduleTypes = useMemo(() => {
    if (!isRackManager || !Array.isArray(allModules)) return [];
    return [...new Set(allModules.map((m) => m.type).filter(Boolean))].sort();
  }, [isRackManager, allModules]);

  const activeRackCopyNumbers = useMemo(
    () => (isPatchStudio ? getModuleCopyNumbers(activeRack) : {}),
    [isPatchStudio, activeRack]
  );

  const activeTypeFilter = isRackManager ? selectedType : "";

  const shouldPulseGlow =
    (isPatchStudio && (patchRack?.length || 0) === 0) ||
    (isRackManager && (activeRack?.length || 0) === 0);

  const contextData = useMemo(
    () => ({ allModules, activeRack, savedPatches, publicPatches }),
    [allModules, activeRack, savedPatches, publicPatches]
  );

  const { results, loading } = useSearch(
    query,
    searchContext,
    contextData,
    activeTypeFilter
  );

  const {
    containerRef: placeholderOverlayRef,
    textRef: placeholderTextRef,
    remeasure: remeasurePlaceholder,
  } = useMarquee([placeholder, query]);

  const closeAndReset = () => {
    setIsOpen(false);
    setQuery("");
    setSelectedType("");
  };

  const hasActiveCriteria = Boolean(query.trim() || activeTypeFilter);

  const statusMessage = !hasActiveCriteria
    ? "Type a module/brand or choose a type above"
    : loading
    ? "Searching..."
    : results.length === 0
    ? isPatchSearch
      ? "No patches found"
      : "No modules found"
    : null;

  return (
    <div
      ref={containerRef}
      onMouseEnter={remeasurePlaceholder}
      className="search-bar-wrapper relative w-[285px] z-[100000]"
    >
      <div className="relative w-full">
        <input
          type="text"
          aria-label={placeholder}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          autoComplete="off"
          className={`search-input relative z-[2] w-full px-[14px] py-[8.5px] rounded-[8.8px] text-[0.9rem] ${
            shouldPulseGlow ? "pulse-glow" : ""
          }`}
        />
        {!query && (
          <div
            ref={placeholderOverlayRef}
            className="search-placeholder-overlay pointer-events-none absolute inset-y-0 left-[14px] right-[14px] z-[3] flex items-center overflow-hidden"
          >
            <span
              ref={placeholderTextRef}
              className="search-placeholder-inner font-sans text-[0.9rem] text-[#8a94a6] select-none"
            >
              {placeholder}
            </span>
          </div>
        )}
      </div>

      {/* DROPDOWN UI */}
      {isOpen && (hasActiveCriteria || (isRackManager && moduleTypes.length > 0)) && (
        <div className="custom-scrollbar absolute top-[calc(100%+6px)] right-0 min-w-full w-[340px] max-h-[380px] overflow-y-auto overscroll-contain bg-[rgba(18,22,31,0.95)] backdrop-blur-[24px] border border-[rgba(0,255,196,0.3)] rounded-[10px] shadow-[0_25px_60px_rgba(0,0,0,0.9)] z-[100001] pointer-events-auto">
          {isRackManager && moduleTypes.length > 0 && (
            <div className="sticky top-0 z-10 flex items-center gap-1.5 px-3 py-2 bg-[#0e131d]/95 border-b border-white/[0.07] overflow-x-auto custom-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedType("")}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wider shrink-0 cursor-pointer border transition-colors ${
                  !selectedType
                    ? "bg-[#00ffc4]/20 text-[#00ffc4] border-[#00ffc4]/60"
                    : "bg-white/[0.04] text-[#8a94a6] border-white/10 hover:text-white"
                }`}
              >
                All
              </button>
              {moduleTypes.map((type) => {
                const isTypeActive = selectedType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      setSelectedType(isTypeActive ? "" : type)
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wider shrink-0 cursor-pointer border transition-colors ${
                      isTypeActive
                        ? "bg-[#00ffc4]/20 text-[#00ffc4] border-[#00ffc4]/60"
                        : "bg-white/[0.04] text-[#8a94a6] border-white/10 hover:text-white"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          )}

          {statusMessage ? (
            <div className="p-4 text-center text-[0.85rem] font-sans text-[#7a8599]">
              {statusMessage}
            </div>
          ) : isPatchSearch ? (
            results.map((item) => {
              const modules = Array.isArray(item.patchRack)
                ? item.patchRack
                : [];
              const moduleNames = modules.map((m) => m.name).filter(Boolean);
              const moduleBrands = [
                ...new Set(
                  modules
                    .map((m) => m.brand || m.manufacturer)
                    .filter(Boolean)
                ),
              ];
              const author = item.author || "operator";

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    (isPatchVault
                      ? setSelectedVaultPatchId
                      : setSelectedPatchId)(item.id);
                    closeAndReset();
                  }}
                  className="flex items-center justify-between px-[14px] py-[10px] border-b border-[rgba(255,255,255,0.05)] hover:bg-[rgba(0,255,196,0.08)] cursor-pointer transition-colors duration-150 group"
                >
                  <div className="flex flex-col overflow-hidden mr-2 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[0.95rem] text-[#e1e6ed] group-hover:text-[#00ffc4] transition-colors font-sans truncate">
                        {item.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#bf55ec]/15 text-[#d98aff] border border-[#bf55ec]/40 shrink-0">
                        @{author}
                      </span>
                      {item.favorite && (
                        <i className="bi bi-heart-fill text-[#ff007f] text-xs shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[0.78rem] text-[#7a8599] font-sans truncate mt-0.5">
                      <span>
                        {modules.length}{" "}
                        {modules.length === 1 ? "module" : "modules"}
                      </span>
                      {item.bpm ? <span>• {item.bpm} BPM</span> : null}
                      {moduleBrands.length > 0 && (
                        <span className="text-[#8a99ad] truncate">
                          • {moduleBrands.slice(0, 3).join(", ")}
                          {moduleBrands.length > 3 ? "..." : ""}
                        </span>
                      )}
                    </div>
                    {moduleNames.length > 0 && (
                      <span className="text-[0.72rem] text-[#556075] font-sans truncate mt-0.5">
                        Modules: {moduleNames.slice(0, 4).join(", ")}
                        {moduleNames.length > 4 ? "..." : ""}
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-1 text-xs font-mono text-[#00ffc4] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                    <span>VIEW</span>
                    <i className="bi bi-chevron-right text-[10px]" />
                  </div>
                </div>
              );
            })
          ) : (
            results.map((item) => {
              const isInPatch =
                isPatchStudio &&
                patchRack.some((m) => m.instanceId === item.instanceId);
              const isTargetLocked = isPatchStudio
                ? isPatchLocked
                : isRackLocked;
              const isDisabled = isTargetLocked || isInPatch;
              const buttonLabel = isTargetLocked
                ? "Locked"
                : isInPatch
                ? "In Patch"
                : "+ Add";

              const copyNum = isPatchStudio
                ? activeRackCopyNumbers[item.instanceId]
                : null;

              return (
                <div
                  key={item.instanceId || item.id}
                  className="flex justify-between items-center px-[14px] py-[10px] border-b border-[rgba(255,255,255,0.05)] hover:bg-[rgba(0,255,196,0.08)] cursor-pointer transition-colors duration-150"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-[0.9rem] text-[#e1e6ed] font-sans">
                      {item.name}
                      {copyNum && (
                        <span className="ml-1.5 text-xs font-mono font-normal text-[#8a94a6]">
                          ({copyNum})
                        </span>
                      )}
                    </span>
                    <span className="text-[0.75rem] text-[#7a8599] font-sans">
                      {item.brand || item.manufacturer || "Unknown"}
                      {item.hp !== undefined ? ` • ${item.hp} HP` : ""}
                    </span>
                  </div>

                  <Button
                    variant={isDisabled ? "secondary" : "danger"}
                    className="ml-3 shrink-0"
                    disabled={isDisabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isDisabled) return;
                      (isPatchStudio
                        ? addModuleToPatchRack
                        : addModuleToRack)(item);
                      closeAndReset();
                    }}
                  >
                    {buttonLabel}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
