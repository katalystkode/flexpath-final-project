import { useState } from "react";
import { changeUserPassword } from "../services/authService";

// Manages password change form state, client-side confirmation matching, and backend submission
export default function usePasswordChange(username) {
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState({ type: "", message: "" });

  const togglePasswordForm = () => {
    setIsChangingPassword((prev) => !prev);
    setPasswordStatus({ type: "", message: "" });
  };

  // Verifies new password confirmation and updates the user's password via /api/profile/change-password
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: "", message: "" });

    try {
      if (newPassword !== confirmPassword) {
        throw new Error("New passwords do not match.");
      }
      await changeUserPassword(username, currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsChangingPassword(false);
      setPasswordStatus({ type: "success", message: "Password updated successfully." });
    } catch (err) {
      console.error("Failed to update password:", err);
      setPasswordStatus({
        type: "error",
        message: err?.message || "Failed to update password.",
      });
    }
  };

  return {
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
  };
}
