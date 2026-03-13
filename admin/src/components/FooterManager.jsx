import { useEffect, useMemo, useState } from "react";
import { footerAPI } from "../services/api";
import { showConfirmDialog } from "../utils/confirm";
import { showErrorToast, showSuccessToast } from "../utils/toast";
import "./FooterManager.css";

function FooterManager() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [socialLinks, setSocialLinks] = useState([]);
  const [socialSaving, setSocialSaving] = useState(false);

  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [newLink, setNewLink] = useState({});

  const [editingSectionId, setEditingSectionId] = useState(null);
  const [editingSectionTitle, setEditingSectionTitle] = useState("");

  const [editingLinkKey, setEditingLinkKey] = useState("");
  const [editingLinkData, setEditingLinkData] = useState({ label: "", path: "" });

  async function loadSections() {
    setLoading(true);
    setError("");

    try {
      const response = await footerAPI.getAll();
      if (response.success) {
        setSections(Array.isArray(response.data) ? response.data : []);
        setSocialLinks(Array.isArray(response.socialLinks) ? response.socialLinks : []);
      }
    } catch (apiError) {
      setError(apiError.message || "Failed to load footer sections");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSections();
  }, []);

  const stats = useMemo(() => {
    const totalSections = sections.length;
    const totalLinks = sections.reduce((sum, section) => sum + (section.links?.length || 0), 0);
    return { totalSections, totalLinks };
  }, [sections]);

  async function handleCreateSection(event) {
    event.preventDefault();

    try {
      await footerAPI.createSection({ title: newSectionTitle });
      setNewSectionTitle("");
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create footer section.");
    }
  }

  function startEditSection(section) {
    setEditingSectionId(section.id);
    setEditingSectionTitle(section.title || "");
  }

  async function saveSection(sectionId) {
    try {
      await footerAPI.updateSection(sectionId, { title: editingSectionTitle });
      setEditingSectionId(null);
      setEditingSectionTitle("");
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update footer section.");
    }
  }

  async function deleteSection(sectionId) {
    const approved = await showConfirmDialog("Delete this footer section and all links?", {
      title: "Delete Footer Section",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await footerAPI.deleteSection(sectionId);
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete footer section.");
    }
  }

  function updateNewLink(sectionId, field, value) {
    setNewLink((prev) => ({
      ...prev,
      [sectionId]: {
        ...(prev[sectionId] || { label: "", path: "" }),
        [field]: value,
      },
    }));
  }

  async function createLink(sectionId, event) {
    event.preventDefault();
    const payload = newLink[sectionId] || { label: "", path: "" };

    try {
      await footerAPI.createLink(sectionId, payload);
      setNewLink((prev) => ({ ...prev, [sectionId]: { label: "", path: "" } }));
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not create footer link.");
    }
  }

  function startEditLink(sectionId, link) {
    const key = `${sectionId}-${link.id}`;
    setEditingLinkKey(key);
    setEditingLinkData({ label: link.label || "", path: link.path || "" });
  }

  async function saveLink(sectionId, linkId) {
    try {
      await footerAPI.updateLink(sectionId, linkId, editingLinkData);
      setEditingLinkKey("");
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update footer link.");
    }
  }

  async function deleteLink(sectionId, linkId) {
    const approved = await showConfirmDialog("Delete this footer link?", {
      title: "Delete Footer Link",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await footerAPI.deleteLink(sectionId, linkId);
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete footer link.");
    }
  }

  function updateSocialField(index, field, value) {
    setSocialLinks((prev) =>
      prev.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
    );
  }

  function addSocialRow() {
    setSocialLinks((prev) => [...prev, { id: Date.now(), name: "", url: "" }]);
  }

  function removeSocialRow(index) {
    setSocialLinks((prev) => prev.filter((_item, itemIndex) => itemIndex !== index));
  }

  async function saveSocialLinks(event) {
    event.preventDefault();
    setSocialSaving(true);

    try {
      const payload = {
        socialLinks: socialLinks.map((item) => ({ name: item.name, url: item.url })),
      };
      await footerAPI.updateSocialLinks(payload);
      showSuccessToast("Social links saved.");
      await loadSections();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not save social links.");
    } finally {
      setSocialSaving(false);
    }
  }

  return (
    <section className="footer-manager">
      <div className="footer-manager-head">
        <div>
          <h2>Footer Pages Manager</h2>
          <p>Manage all footer sections and links from admin panel.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadSections}>
          Refresh
        </button>
      </div>

      <div className="footer-stats-grid">
        <article className="footer-stat-card">
          <strong>{stats.totalSections}</strong>
          <span>Sections</span>
        </article>
        <article className="footer-stat-card">
          <strong>{stats.totalLinks}</strong>
          <span>Links</span>
        </article>
      </div>

      <form className="footer-create-form" onSubmit={saveSocialLinks}>
        <h3>Social Media Links</h3>
        <div className="footer-links-list" style={{ marginBottom: "1rem" }}>
          {socialLinks.map((item, index) => (
            <div className="footer-link-row" key={`${item.id || index}-${index}`}>
              <input
                value={item.name || ""}
                onChange={(e) => updateSocialField(index, "name", e.target.value)}
                placeholder="Platform name (e.g., Instagram)"
                required
              />
              <input
                value={item.url || ""}
                onChange={(e) => updateSocialField(index, "url", e.target.value)}
                placeholder="https://instagram.com/your-page"
                required
              />
              <button type="button" className="btn-inline danger" onClick={() => removeSocialRow(index)}>
                Delete
              </button>
            </div>
          ))}
        </div>
        <div className="footer-create-row" style={{ justifyContent: "flex-start", gap: "0.75rem" }}>
          <button type="button" className="btn-inline" onClick={addSocialRow}>
            Add Social Link
          </button>
          <button type="submit" className="btn-primary footer-action-btn" disabled={socialSaving}>
            {socialSaving ? "Saving..." : "Save Social Links"}
          </button>
        </div>
      </form>

      <form className="footer-create-form" onSubmit={handleCreateSection}>
        <h3>Create Footer Section</h3>
        <div className="footer-create-row">
          <input
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="Example: Quick Links"
            required
          />
          <button type="submit" className="btn-primary footer-action-btn">
            Add Section
          </button>
        </div>
      </form>

      {loading ? <p className="footer-loading">Loading footer sections...</p> : null}
      {error ? <p className="footer-error">{error}</p> : null}

      {!loading ? (
        <div className="footer-section-list">
          {sections.map((section) => (
            <article className="footer-section-card" key={section.id}>
              <div className="footer-section-head">
                <div className="footer-section-meta">
                  <span className="chip-id">ID {section.id}</span>
                  <span className="chip-count">{section.links?.length || 0} links</span>
                </div>
                <div className="footer-actions-inline">
                  <button type="button" className="btn-inline" onClick={() => startEditSection(section)}>
                    Edit
                  </button>
                  <button type="button" className="btn-inline danger" onClick={() => deleteSection(section.id)}>
                    Delete
                  </button>
                </div>
              </div>

              {editingSectionId === section.id ? (
                <div className="footer-edit-row">
                  <input
                    value={editingSectionTitle}
                    onChange={(e) => setEditingSectionTitle(e.target.value)}
                    placeholder="Section title"
                  />
                  <button type="button" className="btn-inline success" onClick={() => saveSection(section.id)}>
                    Save
                  </button>
                  <button type="button" className="btn-inline" onClick={() => setEditingSectionId(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <h3 className="footer-section-title">{section.title}</h3>
              )}

              <div className="footer-links-list">
                {(section.links || []).map((link) => {
                  const rowKey = `${section.id}-${link.id}`;
                  const editing = editingLinkKey === rowKey;

                  return (
                    <div className="footer-link-row" key={rowKey}>
                      {editing ? (
                        <>
                          <input
                            value={editingLinkData.label}
                            onChange={(e) => setEditingLinkData((prev) => ({ ...prev, label: e.target.value }))}
                            placeholder="Link label"
                          />
                          <input
                            value={editingLinkData.path}
                            onChange={(e) => setEditingLinkData((prev) => ({ ...prev, path: e.target.value }))}
                            placeholder="Link path"
                          />
                          <button type="button" className="btn-inline success" onClick={() => saveLink(section.id, link.id)}>
                            Save
                          </button>
                          <button type="button" className="btn-inline" onClick={() => setEditingLinkKey("")}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="footer-link-label">{link.label}</div>
                          <div className="footer-link-path">{link.path}</div>
                          <button type="button" className="btn-inline" onClick={() => startEditLink(section.id, link)}>
                            Edit
                          </button>
                          <button type="button" className="btn-inline danger" onClick={() => deleteLink(section.id, link.id)}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <form className="footer-link-create" onSubmit={(event) => createLink(section.id, event)}>
                <input
                  value={newLink[section.id]?.label || ""}
                  onChange={(e) => updateNewLink(section.id, "label", e.target.value)}
                  placeholder="New link label"
                  required
                />
                <input
                  value={newLink[section.id]?.path || ""}
                  onChange={(e) => updateNewLink(section.id, "path", e.target.value)}
                  placeholder="/new-link"
                  required
                />
                <button type="submit" className="btn-primary footer-action-btn">
                  Add Link
                </button>
              </form>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export default FooterManager;
