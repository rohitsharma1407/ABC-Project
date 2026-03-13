import { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import NewPost from './components/NewPost';
import NewNavigation from './components/NewNavigation';
import NewFooter from './components/NewFooter';
import NewPage from './components/NewPage';
import { authAPI } from './services/api';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [editingPost, setEditingPost] = useState(null);
  const [editingPage, setEditingPage] = useState(null);

  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        return;
      }

      try {
        await authAPI.me();
        setIsAuthenticated(true);
      } catch (_error) {
        localStorage.removeItem('adminToken');
        setIsAuthenticated(false);
      }
    }

    restoreSession();
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    await authAPI.logout();
    setIsAuthenticated(false);
    setCurrentView('dashboard');
  };

  const handleNewPost = () => {
    setEditingPost(null);
    setCurrentView('newpost');
  };

  const handleEditPost = (post) => {
    setEditingPost(post);
    setCurrentView('newpost');
  };

  const handleNewNavigation = () => {
    setCurrentView('newnavigation');
  };

  const handleNewFooter = () => {
    setCurrentView('newfooter');
  };

  const handleNewPage = () => {
    setEditingPage(null);
    setCurrentView('newpage');
  };

  const handleEditPage = (page) => {
    setEditingPage(page);
    setCurrentView('newpage');
  };

  const handleBackToDashboard = () => {
    setEditingPost(null);
    setEditingPage(null);
    setCurrentView('dashboard');
  };

  const renderView = () => {
    switch (currentView) {
      case 'newpost':
        return <NewPost onBack={handleBackToDashboard} editingPost={editingPost} />;
      case 'newnavigation':
        return <NewNavigation onBack={handleBackToDashboard} />;
      case 'newfooter':
        return <NewFooter onBack={handleBackToDashboard} />;
      case 'newpage':
        return <NewPage onBack={handleBackToDashboard} editingPage={editingPage} />;
      default:
        return (
          <Dashboard 
            onLogout={handleLogout} 
            onNewPost={handleNewPost}
            onEditPost={handleEditPost}
            onNewNavigation={handleNewNavigation}
            onNewFooter={handleNewFooter}
            onNewPage={handleNewPage}
            onEditPage={handleEditPage}
          />
        );
    }
  };

  return (
    <div className="app">
      {isAuthenticated ? renderView() : <Login onLogin={handleLogin} />}
    </div>
  );
}

export default App;
