import { useState, useMemo, useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { newsAPI, createSlug, stripHtml } from '../services/api';
import { showErrorToast, showSuccessToast } from '../utils/toast';
import './NewPost.css';

const NewPost = ({ onBack, onSave, editingPost }) => {
  const PINNED_STORIES_LIMIT = 3;
  const [formData, setFormData] = useState({
    title: editingPost?.title || '',
    content: editingPost?.content || '',
    category: editingPost?.category || '',
    tags: editingPost?.tags ? editingPost.tags.join(', ') : '',
    status: editingPost?.status || 'draft',
    featuredImage: editingPost?.coverImage || '',
    excerpt: editingPost?.excerpt || '',
    isFeatured: Boolean(editingPost?.isFeatured)
  });
  const [imagePreview, setImagePreview] = useState(editingPost?.coverImage || '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [pinnedStoriesCount, setPinnedStoriesCount] = useState(0);

  useEffect(() => {
    async function loadPinnedStoriesCount() {
      try {
        const response = await newsAPI.getAll({ featured: true, limit: 1000 });
        if (response?.success) {
          const items = Array.isArray(response.data) ? response.data : [];
          setPinnedStoriesCount(items.length);
        }
      } catch (_error) {
        // Keep count at default when request fails.
      }
    }

    loadPinnedStoriesCount();
  }, []);

  const isCurrentPostPinned = Boolean(editingPost?.isFeatured);
  const remainingPinnedSlots = Math.max(
    0,
    PINNED_STORIES_LIMIT - (isCurrentPostPinned ? pinnedStoriesCount - 1 : pinnedStoriesCount),
  );
  const isPinnedCapReached = remainingPinnedSlots === 0;
  const isPinOptionDisabled = !isCurrentPostPinned && isPinnedCapReached;

  // Rich text editor configuration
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

  const categories = [
    'Application',
    'Admit Card',
    'Result',
    'General'
  ];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error for this field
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
    // Clear error for content field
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
          featuredImage: file.name
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    // Check if content is empty (remove HTML tags for validation)
    const contentText = formData.content.replace(/<[^>]*>/g, '').trim();
    if (!contentText) {
      newErrors.content = 'Content is required';
    }
    
    if (!formData.category) {
      newErrors.category = 'Please select a category';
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
      // Create slug from title
      const slug = editingPost?.slug || createSlug(formData.title);
      
      // Prepare post data for backend
      const postData = {
        title: formData.title.trim(),
        slug: slug,
        content: formData.content,
        excerpt: formData.excerpt.trim() || stripHtml(formData.content).substring(0, 160),
        category: formData.category,
        author: editingPost?.author || 'Admin User',
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        coverImage: formData.featuredImage || '',
        status: status,
        isFeatured: Boolean(formData.isFeatured),
        seoTitle: formData.title.trim(),
        seoDescription: formData.excerpt.trim() || stripHtml(formData.content).substring(0, 160),
        publishedAt: status === 'published' ? (editingPost?.publishedAt || new Date().toISOString()) : null
      };

      // Save or update to backend
      const response = editingPost 
        ? await newsAPI.update(editingPost.id, postData)
        : await newsAPI.create(postData);
      
      if (response.success) {
        showSuccessToast(`Post ${editingPost ? 'updated' : status === 'published' ? 'published' : 'saved as draft'}.`);
        onBack();
      }
    } catch (error) {
      console.error('Error saving post:', error);
      showErrorToast(error.message || 'Could not save post. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDraft = (e) => handleSubmit(e, 'draft');
  const handlePublish = (e) => handleSubmit(e, 'published');

  return (
    <div className="new-post-container">
      <div className="new-post-header">
        <div className="header-left">
          <button className="back-button" onClick={onBack}>
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back to Dashboard
          </button>
          <h1>{editingPost ? 'Edit Post' : 'Create New Post'}</h1>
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

      <div className="new-post-content">
        <div className="editor-section">
          <form className="post-form">
            {/* Title */}
            <div className="form-group">
              <label htmlFor="title">Post Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter post title"
                className={errors.title ? 'error' : ''}
              />
              {errors.title && <span className="error-message">{errors.title}</span>}
            </div>

            {/* Excerpt */}
            <div className="form-group">
              <label htmlFor="excerpt">Excerpt (Optional)</label>
              <textarea
                id="excerpt"
                name="excerpt"
                value={formData.excerpt}
                onChange={handleChange}
                placeholder="Brief summary of the post"
                rows="2"
              />
            </div>

            {/* Content Editor */}
            <div className="form-group">
              <label htmlFor="content">Content *</label>
              <div className={`quill-wrapper ${errors.content ? 'error' : ''}`}>
                <ReactQuill
                  theme="snow"
                  value={formData.content}
                  onChange={handleContentChange}
                  modules={modules}
                  formats={formats}
                  placeholder="Write post content here"
                />
              </div>
              {errors.content && <span className="error-message">{errors.content}</span>}
              <div className="character-count">
                {formData.content.replace(/<[^>]*>/g, '').length} characters
              </div>
            </div>

            {/* Tags */}
            <div className="form-group">
              <label htmlFor="tags">Tags</label>
              <input
                type="text"
                id="tags"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                placeholder="news, admissions, results"
              />
              <small>Separate tags with commas.</small>
            </div>
          </form>
        </div>

        <div className="sidebar-section">
          {/* Post Settings */}
          <div className="settings-card">
            <h3>Post Settings</h3>
            
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className={errors.category ? 'error' : ''}
              >
                <option value="">Select a category</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              {errors.category && <span className="error-message">{errors.category}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>

            <div className="feature-toggle-row">
              <label htmlFor="isFeatured" className="feature-toggle-label">
                <input
                  type="checkbox"
                  id="isFeatured"
                  name="isFeatured"
                  checked={Boolean(formData.isFeatured)}
                  onChange={handleChange}
                  disabled={isPinOptionDisabled}
                />
                <span>Pin to Web Stories rail</span>
              </label>
              <small>
                Pinned stories appear first in homepage 1-minute cards. Slots left: {remainingPinnedSlots}/{PINNED_STORIES_LIMIT}
                {isPinOptionDisabled ? ' (unpin one story to continue)' : ''}
              </small>
            </div>
          </div>

          {/* Featured Image */}
          <div className="settings-card">
            <h3>Featured Image</h3>
            
            <div className="image-upload">
              {imagePreview ? (
                <div className="image-preview">
                  <img src={imagePreview} alt="Preview" />
                  <button 
                    type="button" 
                    className="remove-image"
                    onClick={() => {
                      setImagePreview('');
                      setFormData(prev => ({ ...prev, featuredImage: '' }));
                    }}
                  >
                    <svg viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              ) : (
                <label className="upload-placeholder">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <span>Click to upload image</span>
                  <small>PNG, JPG up to 5MB</small>
                </label>
              )}
            </div>
          </div>

          {/* SEO Preview */}
          <div className="settings-card">
            <h3>SEO Preview</h3>
            <div className="seo-preview">
              <div className="seo-title">{formData.title || 'Post Title'}</div>
              <div className="seo-url">nexto.com/posts/{formData.title.toLowerCase().replace(/\s+/g, '-') || 'post-slug'}</div>
              <div className="seo-description">
                {formData.excerpt || formData.content.substring(0, 160) || 'Post description will appear here...'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewPost;
