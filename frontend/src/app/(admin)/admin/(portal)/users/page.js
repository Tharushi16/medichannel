"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import "./users.css";
import { apiFetch, userApiError } from "../../../../../lib/api";
import {
  FormError,
  FormSuccess,
  FieldError,
} from "../../../../../components/ui/FormMessages";
import {
  resetPasswordSchema,
  staffAccountSchema,
  validateForm,
} from "../../../../../lib/validation/schemas";

const PAGE_SIZE = 25;

const ROLE_LABELS = {
  ADMIN: "Administrator",
  CUSTOMER: "Patient",
  DOCTOR: "Doctor",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  PHARMACY: "Pharmacy",
};

const STAFF_ROLES = ["DOCTOR", "MANAGER", "CASHIER", "PHARMACY"];

function normalizeUser(user) {
  return {
    ...user,
    name: user.fullName || "Account",
    status: user.active ? "Active" : "Inactive",
  };
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(0);
  const [pageData, setPageData] = useState({
    totalElements: 0,
    totalPages: 0,
  });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [saving, setSaving] = useState(false);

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
  const [resetting, setResetting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const query = new URLSearchParams({
        page: String(page),
        size: String(PAGE_SIZE),
      });

      if (search) query.set("search", search);
      if (roleFilter) query.set("role", roleFilter);
      if (activeFilter !== "") query.set("active", activeFilter);

      const result = await apiFetch(`/admin/users?${query.toString()}`);
      setUsers((result.content || []).map(normalizeUser));
      setPageData({
        totalElements: result.totalElements || 0,
        totalPages: result.totalPages || 0,
      });
    } catch (requestError) {
      setError(userApiError(requestError, "Unable to load user accounts."));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, activeFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function submitSearch(event) {
    event.preventDefault();
    setPage(0);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setRoleFilter("");
    setActiveFilter("");
    setPage(0);
  }

  async function addUser(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const nextErrors = validateForm(staffAccountSchema, {
      fullName,
      email,
      role,
      temporaryPassword,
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
          temporaryPassword,
        }),
      });

      setFullName("");
      setEmail("");
      setRole("DOCTOR");
      setTemporaryPassword("");
      setFieldErrors({});
      setSuccess("Staff account created successfully.");

      // Return to the first page and show the new account.
      setSearch("");
      setSearchInput("");
      setRoleFilter("");
      setActiveFilter("");
      setPage(0);
      setUsers((current) => [normalizeUser(created), ...current].slice(0, PAGE_SIZE));
      setPageData((current) => ({
        ...current,
        totalElements: current.totalElements + 1,
      }));
      if (page !== 0 || search || roleFilter || activeFilter !== "") {
        // The list effect will fetch the first unfiltered page after state changes.
      }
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
      const updated = await apiFetch(
        `/admin/users/${user.id}/active?value=${!user.active}`,
        { method: "PATCH" }
      );
      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? normalizeUser(updated) : item
        )
      );
      setSuccess(
        `${ROLE_LABELS[user.role] || "User"} account ${
          user.active ? "deactivated" : "activated"
        } successfully.`
      );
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
    const nextErrors = validateForm(resetPasswordSchema, {
      temporaryPassword: newPassword,
      confirmPassword,
    });
    setResetErrors(nextErrors);
    setResetError("");
    if (Object.keys(nextErrors).length > 0) return;

    setResetting(true);
    try {
      await apiFetch(`/admin/users/${selectedUser.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ temporaryPassword: newPassword }),
      });
      setSelectedUser(null);
      setNewPassword("");
      setConfirmPassword("");
      setResetErrors({});
      setSuccess(
        "Temporary password set. The staff member must change it at next login."
      );
    } catch (requestError) {
      setResetError(
        userApiError(requestError, "Unable to reset the password.")
      );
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
          <p>Manage patient and staff access to the MediChannel system.</p>
        </div>
        <Link href="/admin/dashboard" className="users-back">
          Back to Dashboard
        </Link>
      </header>

      <div className="users-page-messages">
        <FormError message={error} />
        <FormSuccess message={success} />
      </div>

      <section className="users-form-section">
        <div className="users-section-heading">
          <div>
            <span className="users-eyebrow">STAFF ADMINISTRATION</span>
            <h2>Create Staff Account</h2>
            <p>Create Doctor, Manager, Cashier or Pharmacy accounts.</p>
          </div>
        </div>

        <form onSubmit={addUser} className="users-form">
          <div className="users-field">
            <label htmlFor="staff-full-name">Staff name</label>
            <input
              id="staff-full-name"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              maxLength={150}
              placeholder="Enter staff name"
              required
              aria-invalid={Boolean(fieldErrors.fullName)}
            />
            <FieldError message={fieldErrors.fullName} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-email">Email address</label>
            <input
              id="staff-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              placeholder="Enter email address"
              required
              aria-invalid={Boolean(fieldErrors.email)}
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-role">Staff role</label>
            <select
              id="staff-role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              aria-invalid={Boolean(fieldErrors.role)}
            >
              <option value="DOCTOR">Doctor</option>
              <option value="MANAGER">Manager</option>
              <option value="CASHIER">Cashier</option>
              <option value="PHARMACY">Pharmacy</option>
            </select>
            <FieldError message={fieldErrors.role} />
          </div>

          <div className="users-field">
            <label htmlFor="staff-temporary-password">Temporary password</label>
            <input
              id="staff-temporary-password"
              type="password"
              value={temporaryPassword}
              onChange={(event) => setTemporaryPassword(event.target.value)}
              minLength={8}
              maxLength={72}
              placeholder="Letter, number and symbol"
              required
              aria-invalid={Boolean(fieldErrors.temporaryPassword)}
            />
            <FieldError message={fieldErrors.temporaryPassword} />
          </div>

          <button type="submit" className="users-add-button" disabled={saving}>
            {saving ? "Creating..." : "Create Account"}
          </button>
        </form>
      </section>

      <section className="users-list-section">
        <div className="users-section-heading users-list-heading">
          <div>
            <span className="users-eyebrow">ACCOUNT DIRECTORY</span>
            <h2>All User Accounts</h2>
            <p>{pageData.totalElements} account(s) in the system.</p>
          </div>
          <button
            type="button"
            className="users-refresh-button"
            onClick={loadUsers}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        <form className="users-search-form" onSubmit={submitSearch}>
          <div className="users-search-field">
            <label htmlFor="users-search">Search by account ID or exact email</label>
            <input
              id="users-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Example: 12 or staff@example.com"
            />
          </div>

          <div className="users-search-field">
            <label htmlFor="users-role-filter">Role</label>
            <select
              id="users-role-filter"
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All roles</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div className="users-search-field">
            <label htmlFor="users-active-filter">Account status</label>
            <select
              id="users-active-filter"
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="users-search-actions">
            <button type="submit" className="users-search-button">Search</button>
            <button type="button" className="users-clear-button" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </form>

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>Account ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Password</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan="7" className="users-empty">Loading accounts...</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr><td colSpan="7" className="users-empty">No matching accounts found.</td></tr>
              )}
              {!loading && users.map((user) => {
                const isStaff = STAFF_ROLES.includes(user.role);
                return (
                  <tr key={user.id}>
                    <td>#{user.id}</td>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{ROLE_LABELS[user.role] || user.role}</td>
                    <td>
                      <span className={user.active ? "users-status active" : "users-status inactive"}>
                        {user.status}
                      </span>
                    </td>
                    <td>
                      {user.passwordChangeRequired
                        ? <span className="users-password-pending">Change required</span>
                        : <span className="users-password-normal">Set</span>}
                    </td>
                    <td>
                      <div className="users-actions">
                        <button
                          type="button"
                          className={user.active ? "users-deactivate-button" : "users-activate-button"}
                          onClick={() => toggleStatus(user)}
                          disabled={updatingId === user.id}
                        >
                          {updatingId === user.id
                            ? "Saving..."
                            : user.active ? "Deactivate" : "Activate"}
                        </button>
                        {isStaff && (
                          <button
                            type="button"
                            className="users-reset-button"
                            onClick={() => openResetPassword(user)}
                          >
                            Reset password
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="users-pagination">
          <span>
            Page {page + 1} of {Math.max(pageData.totalPages, 1)}
          </span>
          <div>
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={loading || page === 0}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={loading || page + 1 >= pageData.totalPages}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {selectedUser && (
        <div className="reset-modal-overlay">
          <div
            className="reset-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
          >
            <button
              type="button"
              className="reset-close"
              onClick={closeResetPassword}
              disabled={resetting}
              aria-label="Close password reset"
            >
              Ã—
            </button>
            <span className="users-eyebrow">STAFF SECURITY</span>
            <h2 id="reset-title">Reset staff password</h2>
            <p>The staff member will be required to change this password at next login.</p>

            <div className="reset-user-info">
              <strong>{selectedUser.name}</strong>
              <span>{selectedUser.email}</span>
              <span>{ROLE_LABELS[selectedUser.role] || selectedUser.role}</span>
            </div>

            {resetError && <div className="reset-error" role="alert">{resetError}</div>}

            <form onSubmit={handlePasswordReset}>
              <div className="users-field">
                <label htmlFor="reset-new-password">Temporary password</label>
                <input
                  id="reset-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
                <FieldError message={resetErrors.temporaryPassword} />
              </div>
              <div className="users-field">
                <label htmlFor="reset-confirm-password">Confirm password</label>
                <input
                  id="reset-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
                <FieldError message={resetErrors.confirmPassword} />
              </div>
              <div className="reset-modal-actions">
                <button
                  type="button"
                  className="reset-cancel-button"
                  onClick={closeResetPassword}
                  disabled={resetting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="users-add-button"
                  disabled={resetting}
                >
                  {resetting ? "Resetting..." : "Reset password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}