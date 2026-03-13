import { useEffect, useState } from "react";
import { analyticsAPI } from "../services/api";
import "./AnalyticsManager.css";

function AnalyticsManager() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState({ totals: {}, topPosts: [], topPages: [] });

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const response = await analyticsAPI.getOverview();
      setData(response.data || { totals: {}, topPosts: [], topPages: [] });
    } catch (apiError) {
      setError(apiError.message || "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const totals = data?.totals || {};

  return (
    <section className="analytics-manager">
      <div className="analytics-head">
        <div>
          <h2>Analytics Overview</h2>
          <p>Live backend aggregates for posts, pages, users and moderation.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadData}>Refresh</button>
      </div>

      {loading ? <p className="analytics-loading">Loading analytics...</p> : null}
      {error ? <p className="analytics-error">{error}</p> : null}

      {!loading ? (
        <>
          <div className="analytics-stats-grid">
            <article className="analytics-card"><span>Posts</span><strong>{totals.posts || 0}</strong></article>
            <article className="analytics-card"><span>Pages</span><strong>{totals.pages || 0}</strong></article>
            <article className="analytics-card"><span>Users</span><strong>{totals.users || 0}</strong></article>
            <article className="analytics-card"><span>Active Users</span><strong>{totals.activeUsers || 0}</strong></article>
            <article className="analytics-card"><span>Comments</span><strong>{totals.comments || 0}</strong></article>
            <article className="analytics-card"><span>Pending Comments</span><strong>{totals.pendingComments || 0}</strong></article>
            <article className="analytics-card"><span>Categories</span><strong>{totals.categories || 0}</strong></article>
            <article className="analytics-card"><span>Landing Views</span><strong>{totals.landingViews || 0}</strong></article>
          </div>

          <div className="analytics-tables-grid">
            <div className="analytics-table-card">
              <h3>Top Recent Posts</h3>
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Slug</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(data.topPosts) ? data.topPosts : []).map((item) => (
                    <tr key={item.id || item.slug}>
                      <td>{item.title}</td>
                      <td>{item.slug}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="analytics-table-card">
              <h3>Top Pages</h3>
              <table className="data-table compact">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Views</th>
                    <th>Hub Clicks</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(data.topPages) ? data.topPages : []).map((item) => (
                    <tr key={item.id || item.slug}>
                      <td>{item.title}</td>
                      <td>{item.viewCount || 0}</td>
                      <td>{item.hubClickCount || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}

export default AnalyticsManager;
