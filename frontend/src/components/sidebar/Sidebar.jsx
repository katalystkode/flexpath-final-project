import { useContext, useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { RackContext } from "../../context/RackContext";
import { PatchContext } from "../../context/PatchContext";
import { DataContext } from "../../context/DataContext";
import { useCardMarqueeObserver } from "../../hooks/useMarquee";
import usePatchLibrary from "../../hooks/usePatchLibrary";
import ActiveRackView from "./ActiveRackView";
import CalibrationView from "./CalibrationView";
import PatchRackView from "./PatchRackView";
import ConnectionsView from "./ConnectionsView";
import SavedPatchesView from "./SavedPatchesView";

export default function Sidebar() {
  const { pathname } = useLocation();
  const sidebarRef = useCardMarqueeObserver(pathname);

  const {
    rackSidebarTab = "rack",
    setRackSidebarTab,
    isRackLocked,
    activeModule,
  } = useContext(RackContext);
  const {
    selectedConnectionId,
    isLocked: isPatchRackLocked,
    isConnectionsLocked,
    focusedControlTarget,
    focusSidebarControl,
  } = useContext(PatchContext);
  const { inspectedConnectionId } = useContext(DataContext);
  const [patchStudioTab, setPatchStudioTab] = useState("rack");
  const [showBackToTop, setShowBackToTop] = useState(false);
  const sidebarViewRef = useRef(null);
  const isCalibrationLocked = activeModule?.calibration?.isLocked === true;

  const patchLibrary = usePatchLibrary();
  const {
    isVault,
    viewMode,
    setViewMode,
    detailsSubTab,
    setDetailsSubTab,
    activePatch,
  } = patchLibrary;

  const isRackManager = pathname.includes("/rack-manager");
  const isPatchStudio = pathname.includes("/patch-studio");
  const isSavedOrVault =
    pathname.includes("/saved-patches") || pathname.includes("/patch-vault");

  // Switch to the Connections tab automatically when a cable SVG is clicked in Patch Studio
  useEffect(() => {
    if (isPatchStudio && selectedConnectionId) {
      setPatchStudioTab("connections");
    }
  }, [isPatchStudio, selectedConnectionId]);

  // Switch to the Patch Rack tab automatically when a switch, button, or OLED is clicked in Patch Studio
  useEffect(() => {
    if (isPatchStudio && focusedControlTarget) {
      setPatchStudioTab("rack");
    }
  }, [isPatchStudio, focusedControlTarget]);

  // Switch to Details -> Connections automatically when a cable SVG is clicked in Saved Patches / Patch Vault
  useEffect(() => {
    if (isSavedOrVault && inspectedConnectionId) {
      setViewMode("details");
      setDetailsSubTab("connections");
    }
  }, [isSavedOrVault, inspectedConnectionId, setViewMode, setDetailsSubTab]);

  let tabs = [];
  let activeTab = "";
  let onSelectTab = null;
  let showBackToLibraryBtn = false;
  let viewContent = null;

  if (isRackManager) {
    tabs = [
      { key: "rack", label: "ACTIVE RACK", isLocked: isRackLocked },
      {
        key: "calibration",
        label: "MODULE CALIBRATION",
        isLocked: isCalibrationLocked,
      },
    ];
    activeTab = rackSidebarTab;
    onSelectTab = setRackSidebarTab;
    viewContent =
      rackSidebarTab === "rack" ? <ActiveRackView /> : <CalibrationView />;
  } else if (isPatchStudio) {
    tabs = [
      { key: "rack", label: "PATCH RACK", isLocked: isPatchRackLocked },
      {
        key: "connections",
        label: "CONNECTIONS",
        isLocked: isConnectionsLocked,
      },
    ];
    activeTab = patchStudioTab;
    onSelectTab = (tabKey) => {
      setPatchStudioTab(tabKey);
      if (tabKey === "connections") {
        focusSidebarControl?.(null);
      }
    };
    viewContent =
      patchStudioTab === "rack" ? <PatchRackView /> : <ConnectionsView />;
  } else if (isSavedOrVault) {
    if (viewMode === "list") {
      tabs = [
        { key: "list", label: isVault ? "PATCH VAULT" : "SAVED PATCHES" },
        {
          key: "details",
          label: "DETAILS",
          title: "Inspect modules, custom parameters, and cable connections",
        },
      ];
      activeTab = "list";
      onSelectTab = setViewMode;
      viewContent = <SavedPatchesView {...patchLibrary} />;
    } else {
      showBackToLibraryBtn = true;
      tabs = [
        { key: "rack", label: "PATCH RACK" },
        { key: "connections", label: "CONNECTIONS" },
      ];
      activeTab = detailsSubTab;
      onSelectTab = setDetailsSubTab;
      viewContent =
        detailsSubTab === "connections" ? (
          <ConnectionsView readOnlyPatch={activePatch} />
        ) : (
          <PatchRackView readOnlyPatch={activePatch} />
        );
    }
  }

  // Track sidebar scroll position for the floating Back to top pill
  useEffect(() => {
    const el = sidebarViewRef.current;
    if (!el) {
      setShowBackToTop(false);
      return;
    }

    const updateVisibility = () => {
      setShowBackToTop(el.scrollTop > 180);
    };

    updateVisibility();
    el.addEventListener("scroll", updateVisibility, { passive: true });
    return () => el.removeEventListener("scroll", updateVisibility);
  }, [pathname, activeTab, viewMode]);

  const handleBackToTop = () => {
    sidebarViewRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <aside
      ref={sidebarRef}
      className="sidebar-container w-[396px] h-full flex flex-col pt-[22px] pr-[13.2px] pb-[22px] pl-[22px] gap-[4.4px] border-r border-[rgba(255,255,255,0.03)] shadow-[10px_0_30px_rgba(0,0,0,0.5)] overflow-hidden shrink-0 transition-[width,padding] duration-300 ease-in-out z-10 isolate"
    >
      {tabs.length > 0 ? (
        <div className="flex flex-col h-full min-h-0">
          <div className="sidebar-header">
            <div className="sidebar-tab-bar">
              {showBackToLibraryBtn && (
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  title={
                    isVault ? "Back to Patch Vault" : "Back to Saved Patches"
                  }
                  className="sidebar-tab !flex-none !px-3.5 flex items-center justify-center text-[#00ffc4]"
                >
                  <i className="bi bi-arrow-left text-base leading-none"></i>
                </button>
              )}
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  title={
                    tab.isLocked
                      ? `${tab.title || tab.label} (Locked)`
                      : tab.title
                  }
                  onClick={() => onSelectTab?.(tab.key)}
                  className={`sidebar-tab ${
                    activeTab === tab.key ? "active" : ""
                  }`}
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <span>{tab.label}</span>
                    {tab.isLocked && (
                      <i
                        className="bi bi-lock-fill text-[#ff0055] text-[0.9rem] leading-none drop-shadow-[0_0_5px_rgba(255,0,85,0.75)]"
                        aria-label="Locked"
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex-1 min-h-0 flex flex-col">
            <div ref={sidebarViewRef} className="sidebar-view custom-scrollbar">
              {viewContent}
            </div>
            <button
              type="button"
              onClick={handleBackToTop}
              aria-label="Back to top"
              aria-hidden={!showBackToTop}
              tabIndex={showBackToTop ? 0 : -1}
              className={`sidebar-back-to-top ${showBackToTop ? "visible" : ""}`}
            >
              <i className="bi bi-arrow-up text-xs leading-none" aria-hidden="true" />
              <span>Back to top</span>
            </button>
          </div>
        </div>
      ) : (
        <h2 className="text-[1.1rem] uppercase tracking-[1.1px] text-[#8a94a6] mb-[13.2px] shrink-0">
          Select a workspace
        </h2>
      )}
    </aside>
  );
}
