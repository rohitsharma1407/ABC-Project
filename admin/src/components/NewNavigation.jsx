import { useState } from 'react';
import { navigationAPI } from '../services/api';
import './NewNavigation.css';

const NewNavigation = ({ onBack, onSave }) => {
  const [formData, setFormData] = useState({
    label: '',
    path: '',
    icon: ''
  });

  const [subpages, setSubpages] = useState([]);
  const [newSubpage, setNewSubpage] = useState({ label: '', path: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubpageChange = (e) => {
    const { name, value } = e.target;
    setNewSubpage(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addSubpage = (e) => {
    e.preventDefault();
    if (newSubpage.label.trim() && newSubpage.path.trim()) {
      setSubpages(prev => [
        ...prev,
        {
          id: Date.now(),
          label: newSubpage.label,
          path: newSubpage.path
        }
      ]);
      setNewSubpage({ label: '', path: '' });
    }
  };

  const removeSubpage = (id) => {
    setSubpages(prev => prev.filter(sub => sub.id !== id));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.label.trim()) {
      newErrors.label = 'Label is required';
    }
    
    if (!formData.path.trim()) {
      newErrors.path = 'Path is required';
    } else if (!formData.path.startsWith('/')) {
      newErrors.path = 'Path must start with /';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    
    try {
      const navigationData = {
        label: formData.label.trim(),
        path: formData.path.trim(),
        icon: formData.icon.trim(),
        subpages: subpages
      };

      const response = await navigationAPI.createItem(navigationData);
      
      if (response.success) {
        setSuccess('Navigation item created successfully!');
        setTimeout(() => {
          onBack();
          if (onSave) onSave();
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving navigation:', error);
      setErrors({ submit: error.message || 'Failed to save navigation item' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="new-navigation-container">
      <div className="new-navigation-header">
        <div className="header-left">
          <button className="back-button" onClick={onBack}>
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>
          <h1>Create Navigation Item</h1>
        </div>
        <div className="header-actions">
          <button 
            className="btn-primary" 
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? 'Creating...' : 'Create Navigation Item'}
          </button>
        </div>
      </div>

      <div className="new-navigation-content">
        {success && (
          <div className="success-message">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            {success}
          </div>
        )}

        {errors.submit && (
          <div className="error-message">
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {errors.submit}
          </div>
        )}

        <form className="navigation-form">
          <div className="form-section">
            <h2>Main Navigation Item</h2>
            
            <div className="form-group">
              <label htmlFor="label">Navigation Label *</label>
              <input
                type="text"
                id="label"
                name="label"
                value={formData.label}
                onChange={handleChange}
                placeholder="e.g., JEE MAINS, NEET, UPSC"
                className={errors.label ? 'error' : ''}
              />
              {errors.label && <span className="error-text">{errors.label}</span>}
              <small>The label displayed in navigation menu</small>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="path">Path *</label>
                <input
                  type="text"
                  id="path"
                  name="path"
                  value={formData.path}
                  onChange={handleChange}
                  placeholder="e.g., /jee-mains, /neet"
                  className={errors.path ? 'error' : ''}
                />
                {errors.path && <span className="error-text">{errors.path}</span>}
                <small>Must start with / (e.g., /category-name)</small>
              </div>

              <div className="form-group">
                <label htmlFor="icon">Icon (Optional)</label>
                <input
                  type="text"
                  id="icon"
                  name="icon"
                  value={formData.icon}
                  onChange={handleChange}
                  placeholder="e.g., 📚 or icon-name"
                />
                <small>Emoji or icon class name</small>
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="section-header">
              <h2>Sub-pages (Optional)</h2>
              <span className="badge">{subpages.length}</span>
            </div>

            <div className="subpages-list">
              {subpages.length === 0 ? (
                <div className="empty-subpages">
                  <p>No sub-pages added yet</p>
                </div>
              ) : (
                subpages.map(subpage => (
                  <div key={subpage.id} className="subpage-item">
                    <div className="subpage-info">
                      <span className="subpage-label">{subpage.label}</span>
                      <span className="subpage-path">{subpage.path}</span>
                    </div>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeSubpage(subpage.id)}
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))
              )}
            </div>

            <form className="add-subpage-form" onSubmit={addSubpage}>
              <div className="form-row">
                <input
                  type="text"
                  name="label"
                  value={newSubpage.label}
                  onChange={handleSubpageChange}
                  placeholder="Sub-page label"
                  className="form-input"
                />
                <input
                  type="text"
                  name="path"
                  value={newSubpage.path}
                  onChange={handleSubpageChange}
                  placeholder="/sub-page-path"
                  className="form-input"
                />
                <button type="submit" className="btn-secondary">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add
                </button>
              </div>
            </form>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onBack}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Creating...' : 'Create Navigation Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewNavigation;
