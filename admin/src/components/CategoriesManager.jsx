import { useEffect, useState } from "react";
import { categoriesAPI } from "../services/api";
import { showConfirmDialog } from "../utils/confirm";
import { showErrorToast } from "../utils/toast";
import "./DataManager.css";

function CategoriesManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ name: "", slug: "", description: "" });

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const response = await categoriesAPI.getAll({ includeInactive: true });
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (apiError) {
      setError(apiError.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      await categoriesAPI.create(draft);
      setDraft({ name: "", slug: "", description: "" });
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create category.");
    }
  }

  async function toggleStatus(item) {
    try {
      await categoriesAPI.update(item.id, { isActive: !item.isActive });
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update category status.");
    }
  }

  async function removeItem(item) {
    const approved = await showConfirmDialog(`Delete category \"${item.name}\"?`, {
      title: "Delete Category",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await categoriesAPI.delete(item.id);
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete category.");
    }
  }

  return (
    <section className="data-manager">
      <div className="data-manager-head">
        <div>
          <h2>Categories Manager</h2>
          <p>Manage category labels and visibility from admin.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadItems}>Refresh</button>
      </div>

      <form className="data-create-form" onSubmit={handleCreate}>
        <input
          value={draft.name}
          onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
          placeholder="Category name"
          required
        />
        <input
          value={draft.slug}
          onChange={(event) => setDraft((prev) => ({ ...prev, slug: event.target.value }))}
          placeholder="category-slug (optional)"
        />
        <input
          value={draft.description}
          onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
          placeholder="Short description (optional)"
        />
        <button type="submit" className="btn-primary">Add Category</button>
      </form>

      {loading ? <p className="data-loading">Loading categories...</p> : null}
      {error ? <p className="data-error">{error}</p> : null}

      {!loading ? (
        <div className="data-table-wrap">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  <td>{item.name}</td>
                  <td>{item.slug}</td>
                  <td>
                    <span className={`status-badge ${item.isActive ? "published" : "draft"}`}>
                      {item.isActive ? "active" : "inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="inline-actions">
                      <button type="button" className="btn-inline" onClick={() => toggleStatus(item)}>
                        {item.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button type="button" className="btn-inline danger" onClick={() => removeItem(item)}>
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

export default CategoriesManager;
