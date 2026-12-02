import { useContext, useState, useEffect } from "react";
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

  const { rackSidebarTab = "rack", setRackSidebarTab } =
    useContext(RackContext);
  const { selectedConnectionId } = useContext(PatchContext);
  const { inspectedConnectionId } = useContext(DataContext);
  const [patchStudioTab, setPatchStudioTab] = useState("rack");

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
      { key: "rack", label: "ACTIVE RACK" },
      { key: "calibration", label: "MODULE CALIBRATION" },
    ];
    activeTab = rackSidebarTab;
    onSelectTab = setRackSidebarTab;
    viewContent =
      rackSidebarTab === "rack" ? <ActiveRackView /> : <CalibrationView />;
  } else if (isPatchStudio) {
    tabs = [
      { key: "rack", label: "PATCH RACK" },
      { key: "connections", label: "CONNECTIONS" },
    ];
    activeTab = patchStudioTab;
    onSelectTab = setPatchStudioTab;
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
                  title={tab.title}
                  onClick={() => onSelectTab?.(tab.key)}
                  className={`sidebar-tab ${
                    activeTab === tab.key ? "active" : ""
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-view custom-scrollbar">{viewContent}</div>
        </div>
      ) : (
        <h2 className="text-[1.1rem] uppercase tracking-[1.1px] text-[#8a94a6] mb-[13.2px] shrink-0">
          Select a workspace
        </h2>
      )}
    </aside>
  );
}
