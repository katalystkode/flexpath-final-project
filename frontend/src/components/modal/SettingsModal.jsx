import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ModalContext } from "../../context/ModalContext";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import usePasswordChange from "../../hooks/usePasswordChange";

export default function SettingsModal() {
  const navigate = useNavigate();
  const { closeModal, openModal } = useContext(ModalContext);
  const { theme, setTheme, isRainPaused, setIsRainPaused } = useTheme();
  const { currentUser, isAdmin, logout } = useAuth();

  const {
    isChangingPassword,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    passwordStatus,
    togglePasswordForm,
    handlePasswordSubmit,
  } = usePasswordChange(currentUser?.username);

  const matrixEnabled = theme === "matrix";

  const handleToggle = () => {
    const nextTheme = matrixEnabled ? "dark" : "matrix";
    setTheme(nextTheme);
  };

  const handleLogout = () => {
    logout();
    closeModal();
    navigate("/");
  };

  return (
    <>
      {/* X CLOSE BUTTON */}
      <button
        type="button"
        id="settings-x-close-btn"
        className="modal-x-close"
        title="Close"
        onClick={closeModal}
      >
        &times;
      </button>

      <h3 className="modal-title settings-modal-title">
        <i className="bi bi-gear-fill"></i> SETTINGS
      </h3>

      <div className="settings-section">
        {/* OPERATOR SESSION SECTION */}
        <div className="settings-group">
          <div className="settings-group-header">Operator Session</div>

          <div className="settings-card-row">
            <div className="settings-operator-info">
              <div className="settings-avatar">
                <i className="bi bi-person-fill text-lg"></i>
              </div>
              <div>
                <div className="settings-item-title">
                  <span>
                    {currentUser ? currentUser.username : "Guest Operator"}
                  </span>
                  {isAdmin && (
                    <span className="settings-admin-badge">ADMIN</span>
                  )}
                </div>
                <div className="settings-item-subtitle">
                  {currentUser ? currentUser.email : "Local unassigned session"}
                </div>
              </div>
            </div>

            {currentUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="settings-action-btn settings-action-btn-danger"
              >
                <i className="bi bi-box-arrow-right"></i>
                LOG OUT
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  closeModal();
                  navigate("/");
                }}
                className="settings-action-btn settings-action-btn-mint"
              >
                LOGIN
              </button>
            )}
          </div>
        </div>

        {/* ADMINISTRATOR ACCESS SECTION (ONLY VISIBLE TO ADMINS) */}
        {isAdmin && (
          <div className="settings-group">
            <div className="settings-group-header">Administrator Access</div>

            <div className="settings-card-row settings-card-row-admin">
              <div>
                <div className="settings-item-title">Admin Console</div>
                <div className="settings-item-subtitle">
                  View, edit, and delete all users, rack modules, and saved
                  patches.
                </div>
              </div>

              <button
                type="button"
                id="open-admin-console-btn"
                onClick={() => openModal("adminConsole")}
                className="settings-action-btn settings-action-btn-mint"
              >
                <i className="bi bi-shield-lock-fill"></i>
                OPEN CONSOLE
              </button>
            </div>
          </div>
        )}

        {/* ACCESSIBILITY & VISUALS SECTION */}
        <div className="settings-group">
          <div className="settings-group-header">Accessibility & Visuals</div>

          <div className="settings-item-subtitle -mb-1">
            Pro tip: The application looks best in full screen mode.
          </div>

          <div className="settings-row-inline !items-end">
            <div>
              <div className="settings-item-title">Matrix Mode</div>
              <div className="settings-item-subtitle">
                Enable/disable the digital rain background animation.
              </div>
            </div>

            <label className="settings-switch translate-y-[1px]">
              <input
                type="checkbox"
                checked={matrixEnabled}
                onChange={handleToggle}
              />
              <span
                className={`settings-switch-slider ${
                  matrixEnabled ? "active" : ""
                }`}
              />
              <span
                className={`settings-switch-knob ${
                  matrixEnabled ? "active" : ""
                }`}
              />
            </label>
          </div>

          {matrixEnabled && (
            <div className="settings-row-inline !items-end pt-2 mt-1 border-t border-white/[0.06]">
              <div>
                <div className="settings-item-title">Pause Rain Animation</div>
                <div className="settings-item-subtitle">
                  Keep the digital rain backdrop visible as a still background.
                </div>
              </div>

              <label className="settings-switch translate-y-[1px]">
                <input
                  type="checkbox"
                  checked={isRainPaused}
                  onChange={() => setIsRainPaused(!isRainPaused)}
                />
                <span
                  className={`settings-switch-slider ${
                    isRainPaused ? "active" : ""
                  }`}
                />
                <span
                  className={`settings-switch-knob ${
                    isRainPaused ? "active" : ""
                  }`}
                />
              </label>
            </div>
          )}
        </div>

        {/* ACCOUNT SECURITY & MANAGEMENT SECTION */}
        {currentUser && (
          <div className="settings-group">
            <div className="settings-group-header">
              Account Security & Management
            </div>

            {/* CHANGE PASSWORD ROW */}
            <div className="settings-card-column">
              <div className="settings-row-inline">
                <div>
                  <div className="settings-item-title">Change Password</div>
                  <div className="settings-item-subtitle">
                    Update your operator credentials.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={togglePasswordForm}
                  className="settings-action-btn settings-action-btn-mint"
                >
                  <i className="bi bi-key-fill"></i>
                  {isChangingPassword ? "CANCEL" : "CHANGE PASSWORD"}
                </button>
              </div>

              {passwordStatus.message && (
                <div
                  className={`settings-status-banner ${
                    passwordStatus.type === "error" ? "error" : "success"
                  }`}
                >
                  {passwordStatus.message}
                </div>
              )}

              {isChangingPassword && (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="settings-password-form"
                >
                  <div className="settings-password-inputs">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password..."
                      className="w-full px-3 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-white outline-none"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 4 characters)..."
                      className="w-full px-3 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-white outline-none"
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password..."
                      className="w-full px-3 py-1.5 rounded bg-[#090d14] border border-[#2c3545] focus:border-[#00ffc4] text-sm font-mono text-white outline-none"
                    />
                  </div>

                  <button type="submit" className="settings-action-btn-solid">
                    UPDATE
                  </button>
                </form>
              )}
            </div>

            {/* DELETE ACCOUNT ROW */}
            <div className="settings-card-row settings-card-row-danger">
              <div>
                <div className="settings-item-title">Delete Account</div>
                <div className="settings-item-subtitle">
                  Permanently remove your account, saved patches, and
                  calibrations.
                </div>
              </div>

              <button
                type="button"
                onClick={() => openModal("deleteAccount")}
                className="settings-action-btn settings-action-btn-danger"
              >
                <i className="bi bi-person-x-fill"></i>
                DELETE ACCOUNT
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL ACTIONS */}
      <div className="modal-actions settings-modal-actions">
        <button
          type="button"
          id="close-settings-btn"
          className="modal-btn add-to-rack-btn settings-save-btn"
          onClick={closeModal}
        >
          Save
        </button>
      </div>
    </>
  );
}
