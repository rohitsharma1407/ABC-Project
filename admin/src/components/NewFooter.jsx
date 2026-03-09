import { useState } from 'react';
import { footerAPI } from '../services/api';
import './NewFooter.css';

const NewFooter = ({ onBack, onSave }) => {
  const [formData, setFormData] = useState({
    title: ''
  });

  const [links, setLinks] = useState([]);
  const [newLink, setNewLink] = useState({ label: '', path: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState('');

  const handleTitleChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      title: value
    }));
    if (errors.title) {
      setErrors(prev => ({
        ...prev,
        title: ''
      }));
    }
  };

  const handleLinkChange = (e) => {
    const { name, value } = e.target;
    setNewLink(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addLink = (e) => {
    e.preventDefault();
    if (newLink.label.trim() && newLink.path.trim()) {
      setLinks(prev => [
        ...prev,
        {
          id: Date.now(),
          label: newLink.label,
          path: newLink.path
        }
      ]);
      setNewLink({ label: '', path: '' });
    }
  };

  const removeLink = (id) => {
    setLinks(prev => prev.filter(link => link.id !== id));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Section title is required';
    }
    
    if (links.length === 0) {
      newErrors.links = 'Add at least one link';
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
      const footerData = {
        title: formData.title.trim(),
        links: links
      };

      const response = await footerAPI.createSection(footerData);
      
      if (response.success) {
        setSuccess('Footer section created successfully!');
        setTimeout(() => {
          onBack();
          if (onSave) onSave();
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving footer:', error);
      setErrors({ submit: error.message || 'Failed to save footer section' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="new-footer-container">
      <div className="new-footer-header">
        <div className="header-left">
          <button className="back-button" onClick={onBack}>
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>
          <h1>Create Footer Section</h1>
        </div>
        <div className="header-actions">
          <button 
            className="btn-primary" 
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? 'Creating...' : 'Create Section'}
          </button>
        </div>
      </div>

      <div className="new-footer-content">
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

        <form className="footer-form">
          <div className="form-section">
            <h2>Section Information</h2>
            
            <div className="form-group">
              <label htmlFor="title">Section Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleTitleChange}
                placeholder="e.g., Company, Support, Categories"
                className={errors.title ? 'error' : ''}
              />
              {errors.title && <span className="error-text">{errors.title}</span>}
              <small>The title of this footer section</small>
            </div>
          </div>

          <div className="form-section">
            <div className="section-header">
              <h2>Footer Links</h2>
              <span className="badge">{links.length}</span>
            </div>

            {errors.links && <span className="error-text">{errors.links}</span>}

            <div className="links-list">
              {links.length === 0 ? (
                <div className="empty-links">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <p>No links added yet</p>
                </div>
              ) : (
                links.map(link => (
                  <div key={link.id} className="link-item">
                    <div className="link-info">
                      <span className="link-label">{link.label}</span>
                      <span className="link-path">{link.path}</span>
                    </div>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeLink(link.id)}
                      title="Remove link"
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))
              )}
            </div>

            <form className="add-link-form" onSubmit={addLink}>
              <div className="form-row">
                <input
                  type="text"
                  name="label"
                  value={newLink.label}
                  onChange={handleLinkChange}
                  placeholder="Link label (e.g., About Us)"
                  className="form-input"
                />
                <input
                  type="text"
                  name="path"
                  value={newLink.path}
                  onChange={handleLinkChange}
                  placeholder="Link path (e.g., /about)"
                  className="form-input"
                />
                <button type="submit" className="btn-secondary">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add Link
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
              {saving ? 'Creating...' : 'Create Section'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewFooter;
