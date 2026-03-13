import { useState, useEffect } from 'react';
import { newsAPI } from '../services/api';
import { showConfirmDialog } from '../utils/confirm';
import { showErrorToast, showSuccessToast } from '../utils/toast';
import NavigationManager from './NavigationManager';
import FooterManager from './FooterManager';
import PageManager from './PageManager';
import AdsManager from './AdsManager';
import SettingsManager from './SettingsManager';
import CategoriesManager from './CategoriesManager';
import CommentsManager from './CommentsManager';
import UsersManager from './UsersManager';
import AnalyticsManager from './AnalyticsManager';
import './Dashboard.css';

const Dashboard = ({ onLogout, onNewPost, onEditPost, onNewNavigation, onNewFooter, onNewPage, onEditPage }) => {
  const PINNED_STORIES_LIMIT = 3;
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [posts, setPosts] = useState([]);
  const [pinnedStoriesCount, setPinnedStoriesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState({
    totalPosts: 0,
    totalViews: 0,
    totalComments: 0,
    activeUsers: 892
  });

  // Fetch posts from backend
  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const [response, pinnedResponse] = await Promise.all([
        newsAPI.getAll({ limit: 10 }),
        newsAPI.getAll({ featured: true, limit: 1000 }),
      ]);
      
      if (response.success) {
        setPosts(response.data);
        
        // Update stats
        setStatsData(prev => ({
          ...prev,
          totalPosts: response.data.length,
          totalViews: response.data.reduce((sum, post) => sum + (post.views || 0), 0),
          totalComments: response.data.reduce((sum, post) => sum + (post.comments || 0), 0)
        }));
      }

      if (pinnedResponse.success) {
        const pinnedItems = Array.isArray(pinnedResponse.data) ? pinnedResponse.data : [];
        setPinnedStoriesCount(pinnedItems.length);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (id) => {
    const approved = await showConfirmDialog('Delete this post?', {
      title: 'Delete Post',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      danger: true,
    });
    if (!approved) {
      return;
    }

    try {
      await newsAPI.delete(id);
      showSuccessToast('Post deleted.');
      fetchPosts(); // Refresh the list
    } catch (error) {
      console.error('Error deleting post:', error);
      showErrorToast('Could not delete post. Please try again.');
    }
  };

  const handleTogglePinned = async (post) => {
    try {
      const response = await newsAPI.update(post.id, {
        isFeatured: !post.isFeatured,
      });

      if (response?.success) {
        fetchPosts();
      }
    } catch (error) {
      console.error('Error toggling pinned status:', error);
      showErrorToast('Could not update pinned status. Please try again.');
    }
  };

  const stats = [
    { 
      title: 'Total Posts', 
      value: statsData.totalPosts.toString(), 
      change: '+12%', 
      trend: 'up',
      icon: '📰',
      color: 'blue'
    },
    { 
      title: 'Total Views', 
      value: statsData.totalViews > 1000 ? `${(statsData.totalViews / 1000).toFixed(1)}K` : statsData.totalViews.toString(), 
      change: '+23%', 
      trend: 'up',
      icon: '👁️',
      color: 'green'
    },
    { 
      title: 'Comments', 
      value: statsData.totalComments.toString(), 
      change: '+8%', 
      trend: 'up',
      icon: '💬',
      color: 'purple'
    },
    { 
      title: 'Active Users', 
      value: statsData.activeUsers.toString(), 
      change: '-3%', 
      trend: 'down',
      icon: '👥',
      color: 'orange'
    }
  ];

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const menuItems = [
    { id: 'overview', icon: '🏠', label: 'Overview' },
    { id: 'posts', icon: '📝', label: 'Posts' },
    { id: 'pages', icon: '📄', label: 'Pages' },
    { id: 'navigation', icon: '🧭', label: 'Navigation' },
    { id: 'footer', icon: '🧾', label: 'Footer Pages' },
    { id: 'ads', icon: '📢', label: 'Google Ads' },
    { id: 'categories', icon: '📁', label: 'Categories' },
    { id: 'comments', icon: '💬', label: 'Comments' },
    { id: 'users', icon: '👥', label: 'Users' },
    { id: 'analytics', icon: '📊', label: 'Analytics' },
    { id: 'settings', icon: '⚙️', label: 'Settings' }
  ];

  const headerTitleMap = {
    overview: 'Dashboard Overview',
    posts: 'Posts Manager',
    pages: 'Pages Manager',
    navigation: 'Navigation Manager',
    footer: 'Footer Pages Manager',
    ads: 'Google Ads Manager',
    categories: 'Categories Manager',
    comments: 'Comments Manager',
    users: 'Users Manager',
    analytics: 'Analytics Manager',
    settings: 'Settings Manager'
  };

  const currentHeaderTitle = headerTitleMap[activeTab] || 'Dashboard';

  const isOverviewOrPosts = activeTab === 'overview' || activeTab === 'posts';

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-icon">N</div>
            {sidebarOpen && <span className="logo-text">NEXTO</span>}
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              title={!sidebarOpen ? item.label : ''}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="logout-btn" onClick={onLogout} title={!sidebarOpen ? 'Logout' : ''}>
            <span className="nav-icon">🚪</span>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-left">
            <button className="toggle-sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
            <h1>{currentHeaderTitle}</h1>
          </div>
          
          <div className="header-right">
            <button className="icon-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="badge">3</span>
            </button>
            
            <div className="user-menu">
              <img src="https://ui-avatars.com/api/?name=Admin+User&background=667eea&color=fff" alt="Admin" />
              <div className="user-info">
                <span className="user-name">Admin User</span>
                <span className="user-role">Super Admin</span>
              </div>
            </div>
          </div>
        </header>

        {isOverviewOrPosts ? (
          <>
            <div className="stats-grid">
              {stats.map((stat, index) => (
                <div key={index} className={`stat-card ${stat.color}`}>
                  <div className="stat-icon">{stat.icon}</div>
                  <div className="stat-content">
                    <div className="stat-label">{stat.title}</div>
                    <div className="stat-value">{stat.value}</div>
                    <div className={`stat-change ${stat.trend}`}>
                      <svg viewBox="0 0 20 20" fill="currentColor">
                        {stat.trend === 'up' ? (
                          <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        ) : (
                          <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        )}
                      </svg>
                      {stat.change}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="content-section">
              <div className="section-header">
                <div className="section-title-group">
                  <h2>Recent Posts</h2>
                  <span className={`pinned-counter ${pinnedStoriesCount >= PINNED_STORIES_LIMIT ? 'full' : ''}`}>
                    Pinned Stories {pinnedStoriesCount}/{PINNED_STORIES_LIMIT}
                  </span>
                </div>
                <button className="btn-primary" onClick={onNewPost}>
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  New Post
                </button>
              </div>

              <div className="table-container">
                {loading ? (
                  <div className="loading-state">
                    <div className="spinner-large"></div>
                    <p>Loading posts...</p>
                  </div>
                ) : posts.length === 0 ? (
                  <div className="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                    </svg>
                    <h3>No posts yet</h3>
                    <p>Create your first post to get started.</p>
                    <button className="btn-primary" onClick={onNewPost}>
                      Create Post
                    </button>
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Author</th>
                        <th>Category</th>
                        <th>Date</th>
                        <th>Stories</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {posts.map(post => (
                        <tr key={post.id}>
                          <td className="post-title">{post.title}</td>
                          <td>{post.author}</td>
                          <td>{post.category}</td>
                          <td className="text-secondary">{formatDate(post.createdAt)}</td>
                          <td>
                            {post.isFeatured ? (
                              <span className="featured-badge">Pinned</span>
                            ) : (
                              <span className="featured-badge muted">Normal</span>
                            )}
                          </td>
                          <td>
                            <span className={`status-badge ${post.status}`}>
                              {post.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button 
                                className="btn-icon" 
                                title={post.isFeatured ? 'Unpin from web stories' : 'Pin in web stories'}
                                onClick={() => handleTogglePinned(post)}
                              >
                                {post.isFeatured ? '★' : '☆'}
                              </button>
                              <button 
                                className="btn-icon" 
                                title="Edit"
                                onClick={() => onEditPost && onEditPost(post)}
                              >
                                <svg viewBox="0 0 20 20" fill="currentColor">
                                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                </svg>
                              </button>
                              <button
                                className="btn-icon"
                                title="Delete"
                                onClick={() => handleDeletePost(post.id)}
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
                )}
              </div>
            </div>

            <div className="quick-actions">
              <div className="action-card" onClick={onNewPost}>
                <div className="action-icon blue">📝</div>
                <h3>Create Post</h3>
                <p>Write and publish a new article</p>
              </div>
              <div className="action-card" onClick={onNewPage}>
                <div className="action-icon cyan">📄</div>
                <h3>Create Page</h3>
                <p>Build custom pages for your site</p>
              </div>
              <div className="action-card" onClick={onNewNavigation}>
                <div className="action-icon green">🧭</div>
                <h3>Add Navigation</h3>
                <p>Create new navigation menu item</p>
              </div>
              <div className="action-card" onClick={onNewFooter}>
                <div className="action-icon purple">🧾</div>
                <h3>Create Footer Section</h3>
                <p>Add new footer section with links</p>
              </div>
            </div>
          </>
        ) : null}

        {activeTab === 'navigation' && (
          <div className="content-section-wrapper">
            <div className="section-header" style={{marginBottom: '1.5rem'}}>
              <h2>Navigation Manager</h2>
              <button className="btn-primary" onClick={onNewNavigation}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                Add Navigation Item
              </button>
            </div>
            <NavigationManager />
          </div>
        )}
        {activeTab === 'pages' && (
          <div className="content-section-wrapper">
            <PageManager onCreateNew={onNewPage} onEditPage={onEditPage} />
          </div>
        )}
        {activeTab === 'footer' && (
          <div className="content-section-wrapper">
            <div className="section-header" style={{marginBottom: '1.5rem'}}>
              <h2>Footer Manager</h2>
              <button className="btn-primary" onClick={onNewFooter}>
                <svg viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                Add Footer Section
              </button>
            </div>
            <FooterManager />
          </div>
        )}
        {activeTab === 'ads' && (
          <div className="content-section-wrapper">
            <AdsManager />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="content-section-wrapper">
            <SettingsManager />
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="content-section-wrapper">
            <CategoriesManager />
          </div>
        )}

        {activeTab === 'comments' && (
          <div className="content-section-wrapper">
            <CommentsManager />
          </div>
        )}

        {activeTab === 'users' && (
          <div className="content-section-wrapper">
            <UsersManager />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="content-section-wrapper">
            <AnalyticsManager />
          </div>
        )}

        {!isOverviewOrPosts && activeTab !== 'navigation' && activeTab !== 'pages' && activeTab !== 'footer' && activeTab !== 'ads' && activeTab !== 'settings' && activeTab !== 'categories' && activeTab !== 'comments' && activeTab !== 'users' && activeTab !== 'analytics' ? (
          <section className="content-section">
            <div className="empty-state">
              <h3>{currentHeaderTitle}</h3>
              <p>This section is ready for your next feature update.</p>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
};

export default Dashboard;
