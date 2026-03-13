import { useState, useMemo } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { pageAPI, createSlug, stripHtml } from '../services/api';
import { showErrorToast, showSuccessToast } from '../utils/toast';
import './NewPage.css';

const NewPage = ({ onBack, onSave, editingPage }) => {
  const [formData, setFormData] = useState({
    title: editingPage?.title || '',
    content: editingPage?.content || '',
    description: editingPage?.description || '',
    pageType: editingPage?.pageType || 'page',
    navLink: editingPage?.navLink || '',
    category: editingPage?.category || '',
    status: editingPage?.status || 'draft',
    coverImage: editingPage?.coverImage || '',
    seoTitle: editingPage?.seoTitle || '',
    seoDescription: editingPage?.seoDescription || '',
    seoKeywords: editingPage?.seoKeywords || '',
  });

  const [imagePreview, setImagePreview] = useState(editingPage?.coverImage || '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'font': [] }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'script': 'sub'}, { 'script': 'super' }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      [{ 'align': [] }],
      ['blockquote', 'code-block'],
      ['link', 'image', 'video'],
      ['clean']
    ],
    clipboard: {
      matchVisual: false,
    }
  }), []);

  const formats = [
    'header', 'font', 'size',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'script',
    'list', 'bullet', 'indent',
    'align',
    'blockquote', 'code-block',
    'link', 'image', 'video'
  ];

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

  const handleContentChange = (value) => {
    setFormData(prev => ({
      ...prev,
      content: value
    }));
    if (errors.content) {
      setErrors(prev => ({
        ...prev,
        content: ''
      }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        setFormData(prev => ({
          ...prev,
          coverImage: file.name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Page title is required';
    }
    
    const contentText = formData.content.replace(/<[^>]*>/g, '').trim();
    if (!contentText) {
      newErrors.content = 'Page content is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e, status) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    
    try {
      const slug = editingPage?.slug || createSlug(formData.title);
      
      const pageData = {
        title: formData.title.trim(),
        slug: slug,
        content: formData.content,
        description: formData.description.trim() || stripHtml(formData.content).substring(0, 160),
        pageType: formData.pageType,
        navLink: formData.navLink.trim(),
        category: formData.category || 'General',
        author: editingPage?.author || 'Admin',
        coverImage: formData.coverImage || '',
        status: status,
        seoTitle: formData.seoTitle.trim(),
        seoDescription: formData.seoDescription.trim() || stripHtml(formData.content).substring(0, 160),
        seoKeywords: formData.seoKeywords.trim(),
        publishedAt: status === 'published' ? (editingPage?.publishedAt || new Date().toISOString()) : null
      };

      const response = editingPage 
        ? await pageAPI.update(editingPage.id, pageData)
        : await pageAPI.create(pageData);
      
      if (response.success) {
        showSuccessToast(`Page ${editingPage ? 'updated' : status === 'published' ? 'published' : 'saved'}.`);
        onBack();
        if (onSave) onSave();
      }
    } catch (error) {
      console.error('Error saving page:', error);
      showErrorToast(error.message || 'Could not save page.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = (e) => handleSubmit(e, 'draft');
  const handlePublish = (e) => handleSubmit(e, 'published');

  return (
    <div className="new-page-container">
      <div className="new-page-header">
        <div className="header-left">
          <button className="back-button" onClick={onBack}>
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>
          <h1>{editingPage ? 'Edit Page' : 'Create New Page'}</h1>
        </div>
        <div className="header-actions">
          <button 
            className="btn-secondary" 
            onClick={handleSaveDraft}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button 
            className="btn-primary" 
            onClick={handlePublish}
            disabled={saving}
          >
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>

      <div className="new-page-content">
        <div className="editor-section">
          <form className="page-form">
            {/* Title */}
            <div className="form-group">
              <label htmlFor="title">Page Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter page title"
                className={errors.title ? 'error' : ''}
              />
              {errors.title && <span className="error-message">{errors.title}</span>}
            </div>

            {/* Description */}
            <div className="form-group">
              <label htmlFor="description">Description (Optional)</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief page summary"
                rows="2"
              />
            </div>

            {/* Content Editor */}
            <div className="form-group">
              <label htmlFor="content">Page Content *</label>
              <div className={`quill-wrapper ${errors.content ? 'error' : ''}`}>
                <ReactQuill
                  theme="snow"
                  value={formData.content}
                  onChange={handleContentChange}
                  modules={modules}
                  formats={formats}
                  placeholder="Write page content here"
                />
              </div>
              {errors.content && <span className="error-message">{errors.content}</span>}
            </div>

            {/* Page Settings */}
            <div className="form-section-divider">
              <h3>Page Settings</h3>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="pageType">Page Type</label>
                <select
                  id="pageType"
                  name="pageType"
                  value={formData.pageType}
                  onChange={handleChange}
                >
                  <option value="page">Regular Page</option>
                  <option value="custom">Custom Page</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="category">Category</label>
                <input
                  type="text"
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="e.g., About, Contact, Help"
                />
              </div>

              <div className="form-group">
                <label htmlFor="navLink">Navigation Link (Optional)</label>
                <input
                  type="text"
                  id="navLink"
                  name="navLink"
                  value={formData.navLink}
                  onChange={handleChange}
                  placeholder="/about-us"
                />
              </div>
            </div>

            {/* Cover Image */}
            <div className="form-group">
              <label htmlFor="coverImage">Cover Image</label>
              <div className="image-upload">
                <input
                  type="file"
                  id="coverImage"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="file-input"
                />
                {imagePreview && (
                  <div className="image-preview">
                    <img src={imagePreview} alt="Preview" />
                  </div>
                )}
              </div>
            </div>

            {/* SEO Settings */}
            <div className="form-section-divider">
              <h3>SEO Settings</h3>
            </div>

            <div className="form-group">
              <label htmlFor="seoTitle">SEO Title</label>
              <input
                type="text"
                id="seoTitle"
                name="seoTitle"
                value={formData.seoTitle}
                onChange={handleChange}
                placeholder="SEO page title (50-60 characters)"
              />
              <small>Recommended: 50-60 characters</small>
            </div>

            <div className="form-group">
              <label htmlFor="seoDescription">SEO Description</label>
              <textarea
                id="seoDescription"
                name="seoDescription"
                value={formData.seoDescription}
                onChange={handleChange}
                placeholder="Meta description (150-160 characters)"
                rows="3"
              />
              <small>Recommended: 150-160 characters</small>
            </div>

            <div className="form-group">
              <label htmlFor="seoKeywords">SEO Keywords</label>
              <input
                type="text"
                id="seoKeywords"
                name="seoKeywords"
                value={formData.seoKeywords}
                onChange={handleChange}
                placeholder="Keywords separated by commas"
              />
            </div>

            {/* Form Actions */}
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={onBack}>
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-secondary" 
                onClick={handleSaveDraft}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Draft'}
              </button>
              <button 
                type="submit" 
                className="btn-primary" 
                onClick={handlePublish}
                disabled={saving}
              >
                {saving ? 'Publishing...' : 'Publish'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewPage;
