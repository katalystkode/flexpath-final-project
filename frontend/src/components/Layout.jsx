import { Outlet } from "react-router-dom";
import NavBar from "./NavBar";
import Sidebar from "./sidebar/Sidebar";
import Toolbar from "./toolbar/Toolbar";
import ModalContainer from "./modal/ModalContainer";

export default function Layout() {
  return (
    <div className="w-full h-full flex flex-col z-10 relative overflow-hidden">
      <NavBar />
      <div className="flex-1 flex flex-row overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden relative isolate">
          <Toolbar />
          <div className="flex-1 overflow-hidden relative">
            <Outlet />
          </div>
        </div>
      </div>
      <ModalContainer />
    </div>
  );
}
