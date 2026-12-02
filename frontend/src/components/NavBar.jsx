import { useContext } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "../assets/images/logo/matrix-io-logo.png";
import SearchBar from "./SearchBar";
import { ModalContext } from "../context/ModalContext";

const NAV_LINKS = [
  { to: "/rack-manager", label: "RACK MANAGER" },
  { to: "/patch-studio", label: "PATCH STUDIO" },
  { to: "/saved-patches", label: "SAVED PATCHES" },
  { to: "/patch-vault", label: "PATCH VAULT" },
];

export default function NavBar() {
  const { activeModal, openModal } = useContext(ModalContext);
  const isSettingsOpen = activeModal === "settings";

  return (
    <header className="navbar-header sticky top-0 relative z-[99999] flex items-center justify-between h-[74px] px-[28px] shrink-0 shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
      {/* LOGO */}
      <div className="ml-[18px]">
        <Link to="/rack-manager" className="inline-flex items-center no-underline">
          <img
            src={logo}
            alt="MATRIX IO"
            className="navbar-logo max-h-[72px] h-[72px] w-auto block object-contain"
          />
        </Link>
      </div>

      {/* NAVIGATION LINKS */}
      <nav className="flex items-stretch gap-[8px]">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              isActive ? "nav-tab active" : "nav-tab"
            }
          >
            {link.label}
          </NavLink>
        ))}

        {/* SETTINGS */}
        <button
          type="button"
          title="Settings"
          className={`nav-tab inline-flex items-center justify-center w-[44px] !p-0 ${
            isSettingsOpen ? "active" : ""
          }`}
          onClick={() => openModal("settings")}
        >
          <i className="bi bi-gear-fill text-[1.1rem] settings-gear-icon"></i>
        </button>
      </nav>

      <SearchBar />
    </header>
  );
}
