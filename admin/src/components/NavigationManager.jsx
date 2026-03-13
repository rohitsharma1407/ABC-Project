import { useEffect, useMemo, useState } from "react";
import { navigationAPI } from "../services/api";
import { showConfirmDialog } from "../utils/confirm";
import { showErrorToast, showSuccessToast } from "../utils/toast";
import "./NavigationManager.css";

function NavigationManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [branding, setBranding] = useState({ logoUrl: "/img/logo.png", logoAlt: "NEXTO logo" });
  const [brandingSaving, setBrandingSaving] = useState(false);

  const [newItem, setNewItem] = useState({ label: "", path: "", icon: "" });
  const [newSubpage, setNewSubpage] = useState({});

  const [editingItemId, setEditingItemId] = useState(null);
  const [editingItemData, setEditingItemData] = useState({ label: "", path: "", icon: "" });

  const [editingSubpageKey, setEditingSubpageKey] = useState("");
  const [editingSubpageData, setEditingSubpageData] = useState({ label: "", path: "" });

  async function loadNavigation() {
    setLoading(true);
    setError("");

    try {
      const response = await navigationAPI.getAll();
      if (response.success) {
        const safeItems = Array.isArray(response.data) ? response.data : [];
        setItems(safeItems);
        if (response.branding) {
          setBranding({
            logoUrl: response.branding.logoUrl || "/img/logo.png",
            logoAlt: response.branding.logoAlt || "NEXTO logo"
          });
        }
      }
    } catch (apiError) {
      setError(apiError.message || "Failed to load navigation");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNavigation();
  }, []);

  const stats = useMemo(() => {
    const totalMenus = items.length;
    const totalSubpages = items.reduce((sum, item) => sum + (item.subpages?.length || 0), 0);
    return { totalMenus, totalSubpages };
  }, [items]);

  async function handleCreateItem(event) {
    event.preventDefault();

    try {
      await navigationAPI.createItem(newItem);
      setNewItem({ label: "", path: "", icon: "" });
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create menu item.");
    }
  }

  function startEditItem(item) {
    setEditingItemId(item.id);
    setEditingItemData({
      label: item.label || "",
      path: item.path || "",
      icon: item.icon || ""
    });
  }

  async function saveEditItem(id) {
    try {
      await navigationAPI.updateItem(id, editingItemData);
      setEditingItemId(null);
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update menu item.");
    }
  }

  async function handleDeleteItem(id) {
    const approved = await showConfirmDialog("Delete this navigation item and all subpages?", {
      title: "Delete Navigation Item",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await navigationAPI.deleteItem(id);
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete menu item.");
    }
  }

  function handleSubpageInput(navId, field, value) {
    setNewSubpage((prev) => ({
      ...prev,
      [navId]: {
        ...(prev[navId] || { label: "", path: "" }),
        [field]: value
      }
    }));
  }

  async function handleCreateSubpage(navId, event) {
    event.preventDefault();
    const payload = newSubpage[navId] || { label: "", path: "" };

    try {
      await navigationAPI.createSubpage(navId, payload);
      setNewSubpage((prev) => ({ ...prev, [navId]: { label: "", path: "" } }));
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create subpage.");
    }
  }

  function startEditSubpage(navId, subpage) {
    const key = `${navId}-${subpage.id}`;
    setEditingSubpageKey(key);
    setEditingSubpageData({
      label: subpage.label || "",
      path: subpage.path || ""
    });
  }

  async function saveEditSubpage(navId, subId) {
    try {
      await navigationAPI.updateSubpage(navId, subId, editingSubpageData);
      setEditingSubpageKey("");
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update subpage.");
    }
  }

  async function handleDeleteSubpage(navId, subId) {
    const approved = await showConfirmDialog("Delete this subpage?", {
      title: "Delete Subpage",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await navigationAPI.deleteSubpage(navId, subId);
      await loadNavigation();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete subpage.");
    }
  }

  async function handleSaveBranding(event) {
    event.preventDefault();
    setBrandingSaving(true);

    try {
      const response = await navigationAPI.updateBranding(branding);
      if (response.success) {
        showSuccessToast("Logo settings saved.");
      }
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not save logo settings.");
    } finally {
      setBrandingSaving(false);
    }
  }

  return (
    <section className="nav-manager">
      <div className="nav-manager-head">
        <div>
          <h2>Main Navigation Manager</h2>
          <p>Create and edit all header pages from admin panel.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadNavigation}>
          Refresh
        </button>
      </div>

      <div className="nav-stats-grid">
        <article className="nav-stat-card">
          <strong>{stats.totalMenus}</strong>
          <span>Top Menus</span>
        </article>
        <article className="nav-stat-card">
          <strong>{stats.totalSubpages}</strong>
          <span>Subpages</span>
        </article>
      </div>

      <form className="nav-create-form" onSubmit={handleSaveBranding}>
        <h3>Site Logo Settings</h3>
        <div className="form-row">
          <label>
            Logo URL
            <input
              value={branding.logoUrl}
              onChange={(e) => setBranding((prev) => ({ ...prev, logoUrl: e.target.value }))}
              placeholder="/img/logo.png or full image URL"
              required
            />
          </label>
          <label>
            Logo Alt Text
            <input
              value={branding.logoAlt}
              onChange={(e) => setBranding((prev) => ({ ...prev, logoAlt: e.target.value }))}
              placeholder="NEXTO logo"
            />
          </label>
        </div>
        <button type="submit" className="btn-primary nav-action-btn" disabled={brandingSaving}>
          {brandingSaving ? "Saving..." : "Save Logo"}
        </button>
      </form>

      <form className="nav-create-form" onSubmit={handleCreateItem}>
        <h3>Create New Top Menu</h3>
        <div className="form-row">
          <label>
            Label
            <input
              value={newItem.label}
              onChange={(e) => setNewItem((prev) => ({ ...prev, label: e.target.value }))}
              placeholder="Example: Results"
              required
            />
          </label>
          <label>
            Path
            <input
              value={newItem.path}
              onChange={(e) => setNewItem((prev) => ({ ...prev, path: e.target.value }))}
              placeholder="Example: /results"
              required
            />
          </label>
          <label>
            Icon (optional)
            <input
              value={newItem.icon}
              onChange={(e) => setNewItem((prev) => ({ ...prev, icon: e.target.value }))}
              placeholder="Optional"
            />
          </label>
        </div>
        <button type="submit" className="btn-primary nav-action-btn">
          Add Top Menu
        </button>
      </form>

      {loading ? <p className="nav-loading">Loading menus...</p> : null}
      {error ? <p className="nav-error">{error}</p> : null}

      {!loading ? (
        <div className="nav-list">
          {items.map((item) => (
            <article className="nav-item-card" key={item.id}>
              <div className="nav-item-top">
                <div className="nav-item-meta">
                  <span className="chip-id">ID {item.id}</span>
                  <span className="chip-count">{item.subpages?.length || 0} subpages</span>
                </div>

                <div className="nav-inline-actions">
                  <button type="button" className="btn-icon-action" onClick={() => startEditItem(item)}>
                    Edit
                  </button>
                  <button type="button" className="btn-icon-action danger" onClick={() => handleDeleteItem(item.id)}>
                    Delete
                  </button>
                </div>
              </div>

              {editingItemId === item.id ? (
                <div className="edit-grid">
                  <input
                    value={editingItemData.label}
                    onChange={(e) => setEditingItemData((prev) => ({ ...prev, label: e.target.value }))}
                    placeholder="Label"
                  />
                  <input
                    value={editingItemData.path}
                    onChange={(e) => setEditingItemData((prev) => ({ ...prev, path: e.target.value }))}
                    placeholder="Path"
                  />
                  <input
                    value={editingItemData.icon}
                    onChange={(e) => setEditingItemData((prev) => ({ ...prev, icon: e.target.value }))}
                    placeholder="Icon"
                  />
                  <div className="edit-actions">
                    <button type="button" className="btn-primary nav-action-btn" onClick={() => saveEditItem(item.id)}>
                      Save
                    </button>
                    <button type="button" className="btn-secondary nav-action-btn" onClick={() => setEditingItemId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="nav-item-display">
                  <h3>{item.label}</h3>
                  <p>{item.path}</p>
                </div>
              )}

              <div className="subpage-section">
                <h4>Subpages</h4>
                <div className="subpage-list">
                  {(item.subpages || []).map((subpage) => {
                    const rowKey = `${item.id}-${subpage.id}`;
                    const isEditingSub = editingSubpageKey === rowKey;

                    return (
                      <div className="subpage-row" key={rowKey}>
                        {isEditingSub ? (
                          <>
                            <input
                              value={editingSubpageData.label}
                              onChange={(e) => setEditingSubpageData((prev) => ({ ...prev, label: e.target.value }))}
                              placeholder="Subpage label"
                            />
                            <input
                              value={editingSubpageData.path}
                              onChange={(e) => setEditingSubpageData((prev) => ({ ...prev, path: e.target.value }))}
                              placeholder="Subpage path"
                            />
                            <button
                              type="button"
                              className="btn-inline success"
                              onClick={() => saveEditSubpage(item.id, subpage.id)}
                            >
                              Save
                            </button>
                            <button type="button" className="btn-inline" onClick={() => setEditingSubpageKey("")}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <div className="subpage-title">{subpage.label}</div>
                            <div className="subpage-path">{subpage.path}</div>
                            <button type="button" className="btn-inline" onClick={() => startEditSubpage(item.id, subpage)}>
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-inline danger"
                              onClick={() => handleDeleteSubpage(item.id, subpage.id)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form className="subpage-create-row" onSubmit={(e) => handleCreateSubpage(item.id, e)}>
                  <input
                    value={newSubpage[item.id]?.label || ""}
                    onChange={(e) => handleSubpageInput(item.id, "label", e.target.value)}
                    placeholder="New subpage label"
                    required
                  />
                  <input
                    value={newSubpage[item.id]?.path || ""}
                    onChange={(e) => handleSubpageInput(item.id, "path", e.target.value)}
                    placeholder="/parent/new-subpage"
                    required
                  />
                  <button type="submit" className="btn-primary nav-action-btn">
                    Add Subpage
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default NavigationManager;
