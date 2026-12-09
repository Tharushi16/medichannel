"use client";

import { useEffect, useState } from "react";
import "./users.css";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  FormError,
  FormSuccess,
  FieldError
} from "../../../../../components/ui/FormMessages";
import { resetPasswordSchema, staffAccountSchema, validateForm } from "../../../../../lib/validation/schemas";

function normalizeUser(user) {
  return {
    ...user,
    name: user.fullName || "Staff account",
    status: user.active ? "Active" : "Inactive"
  };
}

function roleLabel(role) {
  return {
    DOCTOR: "Doctor",
    MANAGER: "Manager",
    CASHIER: "Cashier",
    PHARMACY: "Pharmacy"
  }[role] || role;
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("DOCTOR");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetErrors, setResetErrors] = useState({});
  const [resetError, setResetError] = useState("");

  useEffect(() => {
    let mounted = true;

    // No fallback/demo users: this list must reflect the authenticated
    // administrator's current database state.
    apiFetch("/admin/users?page=0&size=100")
      .then((accounts) => {
        if (mounted) {
          setUsers((accounts.content || []).filter((account) => ["DOCTOR", "MANAGER", "CASHIER", "PHARMACY"].includes(account.role)).map(normalizeUser).sort((left, right) =>
            new Date(right.createdAt || 0) - new Date(left.createdAt || 0)
          ));
        }
      })
      .catch((requestError) => {
        if (mounted) setError(userApiError(requestError, "Unable to load staff accounts."));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  async function addUser(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const nextErrors = validateForm(staffAccountSchema, {
      fullName,
      email,
      role,
      temporaryPassword
    });
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const created = await apiFetch("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          role,
          temporaryPassword
        })
      });

      setUsers((current) => [normalizeUser(created), ...current]);
      setFullName("");
      setEmail("");
      setRole("DOCTOR");
      setTemporaryPassword("");
      setFieldErrors({});
      setSuccess("Staff account created successfully.");
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to create the staff account."));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(user) {
    setError("");
    setSuccess("");
    setUpdatingId(user.id);
    try {
      const updated = await apiFetch(`/admin/users/${user.id}/active?value=${!user.active}`, {
        method: "PATCH"
      });
      setUsers((current) => current.map((item) => item.id === user.id ? normalizeUser(updated) : item));
      setSuccess(`Account ${user.active ? "deactivated" : "activated"} successfully.`);
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to update the account status."));
    } finally {
      setUpdatingId(null);
    }
  }

  function openResetPassword(user) {
    setSelectedUser(user);
    setNewPassword("");
    setConfirmPassword("");
    setResetErrors({});
    setResetError("");
    setError("");
    setSuccess("");
  }

  function closeResetPassword() {
    if (resetting) return;
    setSelectedUser(null);
    setNewPassword("");
    setConfirmPassword("");
    setResetErrors({});
    setResetError("");
  }

  async function handlePasswordReset(event) {
    event.preventDefault();
    const nextErrors = validateForm(resetPasswordSchema, { temporaryPassword: newPassword, confirmPassword });
    setResetErrors(nextErrors);
    setResetError("");
    if (Object.keys(nextErrors).length > 0) return;

    setResetting(true);
    try {
      await apiFetch(`/admin/users/${selectedUser.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ temporaryPassword: newPassword })
      });
      setSelectedUser(null);
      setNewPassword("");
      setConfirmPassword("");
      setResetErrors({});
      setSuccess("Password reset successfully. The staff member must change it at next login.");
    } catch (requestError) {
      setResetError(userApiError(requestError, "Unable to reset the password."));
    } finally {
      setResetting(false);
    }
  }

  return (
    <main className="users-page">
      <header className="users-header">
        <div>
          <p className="users-brand">MEDICHANNEL / ADMIN</p>
          <h1>User Management</h1>
          <p>Create and manage staff accounts.</p>
        </div>
        <a href="/admin/dashboard" className="users-back">Back to Dashboard</a>
      </header>

      <section className="users-form-section">
        <h2>Create Staff Account</h2>
        <FormError message={error} />
        <FormSuccess message={success} />
        <form onSubmit={addUser} className="users-form">
          <div className="users-field">
            <label htmlFor="staff-full-name">Staff Name</label>
            <input id="staff-full-name" type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={150} placeholder="Enter staff name" required aria-invalid={Boolean(fieldErrors.fullName)} />
            <FieldError message={fieldErrors.fullName} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-email">Email Address</label>
            <input id="staff-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} placeholder="Enter email address" required aria-invalid={Boolean(fieldErrors.email)} />
            <FieldError message={fieldErrors.email} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-role">Staff Role</label>
            <select id="staff-role" value={role} onChange={(event) => setRole(event.target.value)} aria-invalid={Boolean(fieldErrors.role)}>
              <option value="DOCTOR">Doctor</option>
              <option value="MANAGER">Manager</option>
              <option value="CASHIER">Cashier</option>
              <option value="PHARMACY">Pharmacy</option>
            </select>
            <FieldError message={fieldErrors.role} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-temporary-password">Temporary Password</label>
            <input id="staff-temporary-password" type="password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength={8} maxLength={72} placeholder="Letter, number and symbol" required aria-invalid={Boolean(fieldErrors.temporaryPassword)} />
            <FieldError message={fieldErrors.temporaryPassword} />
          </div>

          <button type="submit" className="users-add-button" disabled={saving}>
            {saving ? "Creating..." : "Create Account"}
          </button>
        </form>
      </section>

      <section className="users-list-section">
        <h2>Staff Accounts</h2>
        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr><th>Staff Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="5">Loading staff accounts...</td></tr>}
              {!loading && users.length === 0 && <tr><td colSpan="5">No staff accounts found.</td></tr>}
              {!loading && users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td>{roleLabel(user.role)}</td>
                  <td><span className={user.active ? "users-status active" : "users-status inactive"}>{user.status}</span></td>
                  <td>
                    <div className="users-actions">
                      <button type="button" className="users-status-button" onClick={() => toggleStatus(user)} disabled={updatingId === user.id}>
                        {updatingId === user.id ? "Saving..." : user.active ? "Deactivate" : "Activate"}
                      </button>
                      <button type="button" className="users-reset-button" onClick={() => openResetPassword(user)}>Reset Password</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedUser && (
        <div className="reset-modal-overlay">
          <div className="reset-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <button type="button" className="reset-close" onClick={closeResetPassword} aria-label="Close">&times;</button>
            <h2 id="reset-title">Reset Password</h2>
            <p>Set a new temporary password for this staff account.</p>
            <div className="reset-user-info"><strong>{selectedUser.name}</strong><span>{selectedUser.email}</span><span>{roleLabel(selectedUser.role)}</span></div>
            <FormError message={resetError} />
            <form onSubmit={handlePasswordReset}>
              <div className="users-field">
                <label htmlFor="reset-password">New Password</label>
                <input id="reset-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} maxLength={72} placeholder="Letter, number and symbol" required aria-invalid={Boolean(resetErrors.temporaryPassword)} />
                <FieldError message={resetErrors.temporaryPassword} />
              </div>
              <div className="users-field">
                <label htmlFor="reset-confirm-password">Confirm New Password</label>
                <input id="reset-confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} placeholder="Confirm new password" required aria-invalid={Boolean(resetErrors.confirmPassword)} />
                <FieldError message={resetErrors.confirmPassword} />
              </div>
              <div className="reset-modal-actions">
                <button type="button" className="reset-cancel-button" onClick={closeResetPassword} disabled={resetting}>Cancel</button>
                <button type="submit" className="users-reset-button" disabled={resetting}>{resetting ? "Resetting..." : "Confirm Reset"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
