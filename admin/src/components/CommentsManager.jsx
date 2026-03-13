import { useEffect, useState } from "react";
import { commentsAPI } from "../services/api";
import { showConfirmDialog } from "../utils/confirm";
import { showErrorToast } from "../utils/toast";
import "./DataManager.css";

function CommentsManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const response = await commentsAPI.getAll();
      setItems(Array.isArray(response.data) ? response.data : []);
    } catch (apiError) {
      setError(apiError.message || "Failed to load comments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  const statusCounts = items.reduce(
    (acc, item) => {
      const key = String(item?.status || "pending").toLowerCase();
      if (key === "approved") acc.approved += 1;
      else if (key === "rejected") acc.rejected += 1;
      else acc.pending += 1;
      acc.all += 1;
      return acc;
    },
    { all: 0, pending: 0, approved: 0, rejected: 0 },
  );

  const filteredByStatus = items.filter((item) => {
    if (statusFilter === "all") {
      return true;
    }

    return String(item?.status || "").toLowerCase() === statusFilter;
  });

  const pendingQueue = [...items]
    .filter((item) => String(item?.status || "").toLowerCase() === "pending")
    .sort((a, b) => {
      const aTime = new Date(a?.createdAt || 0).getTime() || 0;
      const bTime = new Date(b?.createdAt || 0).getTime() || 0;
      return bTime - aTime;
    })
    .slice(0, 5);

  const filteredItems = filteredByStatus.filter((item) => {
    const query = String(searchQuery || "").trim().toLowerCase();
    if (!query) {
      return true;
    }

    const haystack = [item.postTitle, item.postSlug, item.authorName, item.authorEmail, item.content]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  async function updateStatus(item, status) {
    try {
      await commentsAPI.update(item.id, { status });
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not update comment.");
    }
  }

  async function removeItem(item) {
    const approved = await showConfirmDialog("Delete this comment?", {
      title: "Delete Comment",
      confirmText: "Delete",
      cancelText: "Cancel",
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await commentsAPI.delete(item.id);
      await loadItems();
    } catch (apiError) {
      showErrorToast(apiError.message || "Could not delete comment.");
    }
  }

  return (
    <section className="data-manager">
      <div className="data-manager-head">
        <div>
          <h2>Comments Manager</h2>
          <p>Review, approve, and reject comments quickly.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadItems}>Refresh</button>
      </div>

      <div className="data-filter-bar">
        <div className="data-filter-group">
          {[
            { key: "all", label: "All" },
            { key: "pending", label: "Pending" },
            { key: "approved", label: "Approved" },
            { key: "rejected", label: "Rejected" },
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              className={`filter-chip ${statusFilter === option.key ? "active" : ""}`}
              onClick={() => setStatusFilter(option.key)}
            >
              {option.label} ({statusCounts[option.key] || 0})
            </button>
          ))}
        </div>

        <input
          className="filter-search-input"
          type="search"
          placeholder="Search post, author, or text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />
      </div>

      {loading ? <p className="data-loading">Loading comments...</p> : null}
      {error ? <p className="data-error">{error}</p> : null}

      {!loading && pendingQueue.length > 0 ? (
        <section className="pending-queue-card">
          <div className="pending-queue-head">
            <h3>Pending Queue</h3>
            <span>{pendingQueue.length} newest</span>
          </div>

          <div className="pending-queue-list">
            {pendingQueue.map((item) => (
              <article key={`queue-${item.id}`} className="pending-queue-item">
                <div className="pending-queue-meta">
                  <strong>{item.authorName}</strong>
                  <span>{item.postTitle || item.postSlug || "-"}</span>
                </div>
                <p>{item.content}</p>
                <div className="inline-actions">
                  <button type="button" className="btn-inline success" onClick={() => updateStatus(item, "approved")}>Approve</button>
                  <button type="button" className="btn-inline danger" onClick={() => updateStatus(item, "rejected")}>Reject</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {!loading ? (
        <div className="data-table-wrap">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>ID</th>
                <th>Post</th>
                <th>Author</th>
                <th>Comment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6}>No comments for current filter.</td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.postTitle || item.postSlug || "-"}</td>
                    <td>{item.authorName}</td>
                    <td className="text-wrap">{item.content}</td>
                    <td>
                      <span className={`status-badge ${item.status === "approved" ? "published" : item.status === "rejected" ? "archived" : "draft"}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div className="inline-actions">
                        <button type="button" className="btn-inline success" onClick={() => updateStatus(item, "approved")}>Approve</button>
                        <button type="button" className="btn-inline" onClick={() => updateStatus(item, "pending")}>Hold</button>
                        <button type="button" className="btn-inline danger" onClick={() => updateStatus(item, "rejected")}>Reject</button>
                        <button type="button" className="btn-inline danger" onClick={() => removeItem(item)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export default CommentsManager;
