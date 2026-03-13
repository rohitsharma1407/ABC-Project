import { useState, useEffect } from 'react';
import { pageAPI } from '../services/api';
import { showConfirmDialog } from '../utils/confirm';
import { showErrorToast, showSuccessToast } from '../utils/toast';
import './PageManager.css';

const PageManager = ({ onCreateNew, onEditPage }) => {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      setLoading(true);
      const response = await pageAPI.getAll();
      if (response.success) {
        setPages(Array.isArray(response.data) ? response.data : []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load pages');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePage = async (id) => {
    const approved = await showConfirmDialog('Delete this page?', {
      title: 'Delete Page',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await pageAPI.delete(id);
      showSuccessToast('Page deleted.');
      loadPages();
    } catch (err) {
      showErrorToast(`Could not delete page: ${err.message}`);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const filteredPages = pages.filter(page => {
    const matchesSearch = page.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         page.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || page.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const landingPages = pages.filter((page) => {
    const tags = Array.isArray(page.tags) ? page.tags.map((tag) => String(tag || '').toLowerCase()) : [];
    return tags.includes('landing-page') || /-\d{4}$/.test(String(page.slug || ''));
  });

  const topLandingPages = [...landingPages]
    .sort((a, b) => {
      const byHubClicks = Number(b.hubClickCount || 0) - Number(a.hubClickCount || 0);
      if (byHubClicks !== 0) {
        return byHubClicks;
      }

      const byViews = Number(b.viewCount || 0) - Number(a.viewCount || 0);
      if (byViews !== 0) {
        return byViews;
      }

      return String(a.title || '').localeCompare(String(b.title || ''));
    })
    .slice(0, 10);

  const totalLandingViews = landingPages.reduce((sum, page) => sum + Number(page.viewCount || 0), 0);
  const totalHubClicks = landingPages.reduce((sum, page) => sum + Number(page.hubClickCount || 0), 0);

  return (
    <div className="page-manager">
      <div className="page-manager-header">
        <div>
          <h2>Pages Manager</h2>
          <p>Create, edit, and manage site pages.</p>
        </div>
        <button className="btn-primary" onClick={onCreateNew}>
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Create New Page
        </button>
      </div>

      <div className="manager-stats">
        <div className="stat-box">
          <span className="stat-label">Total Pages</span>
          <span className="stat-value">{pages.length}</span>
        </div>
        <div className="stat-box">
          <span className="stat-label">Published</span>
          <span className="stat-value">{pages.filter(p => p.status === 'published').length}</span>
        </div>
        <div className="stat-box">
          <span className="stat-label">Drafts</span>
          <span className="stat-value">{pages.filter(p => p.status === 'draft').length}</span>
        </div>
        <div className="stat-box accent-indigo">
          <span className="stat-label">Landing Pages</span>
          <span className="stat-value">{landingPages.length}</span>
        </div>
        <div className="stat-box accent-emerald">
          <span className="stat-label">Hub Clicks</span>
          <span className="stat-value">{totalHubClicks}</span>
        </div>
        <div className="stat-box accent-amber">
          <span className="stat-label">Landing Views</span>
          <span className="stat-value">{totalLandingViews}</span>
        </div>
      </div>

      <div className="landing-performance-panel">
        <div className="landing-performance-head">
          <div>
            <h3>Top Landing Page Performance</h3>
            <p>Live leaderboard for homepage hub clicks and page views.</p>
          </div>
          <span className="landing-performance-badge">Top 10</span>
        </div>

        {topLandingPages.length === 0 ? (
          <div className="landing-performance-empty">
            Landing page analytics are not available yet.
          </div>
        ) : (
          <div className="landing-performance-table">
            <table>
              <thead>
                <tr>
                  <th>Landing Page</th>
                  <th>Hub Clicks</th>
                  <th>Views</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {topLandingPages.map((page, index) => (
                  <tr key={page.id}>
                    <td className="landing-title-cell">
                      <span className="landing-rank">#{index + 1}</span>
                      <div className="landing-title-wrap">
                        <span className="page-title">{page.title}</span>
                        <span className="landing-slug">/{page.slug}</span>
                      </div>
                    </td>
                    <td>{Number(page.hubClickCount || 0)}</td>
                    <td>{Number(page.viewCount || 0)}</td>
                    <td>
                      <span className={`status-badge ${page.status}`}>
                        {page.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="manager-controls">
        <div className="search-box">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
          </svg>
          <input
            type="text"
            placeholder="Search by title or slug"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-box">
          <select 
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="page-manager-content">
        {error && (
          <div className="error-banner">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading pages...</p>
          </div>
        ) : filteredPages.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <h3>No pages found</h3>
            <p>{searchTerm || filterStatus !== 'all' ? 'Adjust filters and try again.' : 'Create your first page to start.'}</p>
            {!searchTerm && filterStatus === 'all' && (
              <button className="btn-primary" onClick={onCreateNew}>
                Create Page
              </button>
            )}
          </div>
        ) : (
          <div className="pages-table">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Slug</th>
                  <th>Hub Clicks</th>
                  <th>Views</th>
                  <th>Status</th>
                  <th>Type</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPages.map(page => (
                  <tr key={page.id} className={`status-${page.status}`}>
                    <td className="title-cell">
                      <span className="page-title">{page.title}</span>
                    </td>
                    <td className="slug-cell">{page.slug}</td>
                    <td>{Number(page.hubClickCount || 0)}</td>
                    <td>{Number(page.viewCount || 0)}</td>
                    <td>
                      <span className={`status-badge ${page.status}`}>
                        {page.status}
                      </span>
                    </td>
                    <td>{page.pageType}</td>
                    <td>{formatDate(page.createdAt)}</td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="btn-icon edit"
                          title="Edit"
                          onClick={() => onEditPage && onEditPage(page)}
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor">
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                        </button>
                        <button
                          className="btn-icon delete"
                          title="Delete"
                          onClick={() => handleDeletePage(page.id)}
                        >
                          <svg viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PageManager;
