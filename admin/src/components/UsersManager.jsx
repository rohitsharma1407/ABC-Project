import { useEffect, useState } from "react";
import { usersAPI } from "../services/api";
import { showConfirmDialog } from "../utils/confirm";
import { showErrorToast } from "../utils/toast";
import "./DataManager.css";

const DEFAULT_DRAFT = {
  name: "",
  email: "",
  role: "viewer",
  status: "active",
};

function UsersManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(DEFAULT_DRAFT);

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const response = await usersAPI.getAll();
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (apiError) {
      setError(apiError.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  async function createUser(event) {
    event.preventDefault();
    try {
      await usersAPI.create(draft);
      setDraft(DEFAULT_DRAFT);
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create user.");
    }
  }

  async function toggleStatus(item) {
    try {
      const nextStatus = item.status === "active" ? "blocked" : "active";
      await usersAPI.update(item.id, { status: nextStatus });
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update user.");
    }
  }

  async function removeUser(item) {
    const approved = await showConfirmDialog(`Delete user ${item.email}?`, {
      title: "Delete User",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await usersAPI.delete(item.id);
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete user.");
    }
  }

  return (
    <section className="data-manager">
      <div className="data-manager-head">
        <div>
          <h2>Users Manager</h2>
          <p>Manage audience users, roles, and account status.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadItems}>Refresh</button>
      </div>

      <form className="data-create-form" onSubmit={createUser}>
        <input
          value={draft.name}
          onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
          placeholder="Name"
          required
        />
        <input
          type="email"
          value={draft.email}
          onChange={(event) => setDraft((prev) => ({ ...prev, email: event.target.value }))}
          placeholder="Email"
          required
        />
        <select value={draft.role} onChange={(event) => setDraft((prev) => ({ ...prev, role: event.target.value }))}>
          <option value="viewer">viewer</option>
          <option value="editor">editor</option>
          <option value="admin">admin</option>
        </select>
        <button type="submit" className="btn-primary">Add User</button>
      </form>

      {loading ? <p className="data-loading">Loading users...</p> : null}
      {error ? <p className="data-error">{error}</p> : null}

      {!loading ? (
        <div className="data-table-wrap">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.name}</td>
                  <td>{item.email}</td>
                  <td>{item.role}</td>
                  <td>
                    <span className={`status-badge ${item.status === "active" ? "published" : "archived"}`}>
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <div className="inline-actions">
                      <button type="button" className="btn-inline" onClick={() => toggleStatus(item)}>
                        {item.status === "active" ? "Block" : "Unblock"}
                      </button>
                      <button type="button" className="btn-inline danger" onClick={() => removeUser(item)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export default UsersManager;
