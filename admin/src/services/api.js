const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to handle API responses
const handleResponse = async (response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  
  return data;
};

// News API
export const newsAPI = {
  // Get all news
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/news${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url);
    return handleResponse(response);
  },

  // Get news by ID
  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/news/${id}`);
    return handleResponse(response);
  },

  // Create new post
  create: async (postData) => {
    const response = await fetch(`${API_BASE_URL}/news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData),
    });
    return handleResponse(response);
  },

  // Update post
  update: async (id, postData) => {
    const response = await fetch(`${API_BASE_URL}/news/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData),
    });
    return handleResponse(response);
  },

  // Delete post
  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/news/${id}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },
};

export const navigationAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/navigation`);
    return handleResponse(response);
  },

  getBranding: async () => {
    const response = await fetch(`${API_BASE_URL}/navigation/branding`);
    return handleResponse(response);
  },

  updateBranding: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/navigation/branding`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  createItem: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/navigation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  updateItem: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/navigation/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  deleteItem: async (id) => {
    const response = await fetch(`${API_BASE_URL}/navigation/${id}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },

  createSubpage: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/navigation/${id}/subpages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  updateSubpage: async (id, subId, payload) => {
    const response = await fetch(`${API_BASE_URL}/navigation/${id}/subpages/${subId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  deleteSubpage: async (id, subId) => {
    const response = await fetch(`${API_BASE_URL}/navigation/${id}/subpages/${subId}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },
};

export const footerAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE_URL}/footer`);
    return handleResponse(response);
  },

  getSocialLinks: async () => {
    const response = await fetch(`${API_BASE_URL}/footer/social-links`);
    return handleResponse(response);
  },

  updateSocialLinks: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/footer/social-links`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  createSection: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/footer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  updateSection: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/footer/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  deleteSection: async (id) => {
    const response = await fetch(`${API_BASE_URL}/footer/${id}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },

  createLink: async (id, payload) => {
    const response = await fetch(`${API_BASE_URL}/footer/${id}/links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  updateLink: async (id, linkId, payload) => {
    const response = await fetch(`${API_BASE_URL}/footer/${id}/links/${linkId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },

  deleteLink: async (id, linkId) => {
    const response = await fetch(`${API_BASE_URL}/footer/${id}/links/${linkId}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },
};

// Page API
export const pageAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/pages${queryString ? `?${queryString}` : ''}`;
    const response = await fetch(url);
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await fetch(`${API_BASE_URL}/pages/${id}`);
    return handleResponse(response);
  },

  create: async (pageData) => {
    const response = await fetch(`${API_BASE_URL}/pages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pageData),
    });
    return handleResponse(response);
  },

  update: async (id, pageData) => {
    const response = await fetch(`${API_BASE_URL}/pages/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pageData),
    });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await fetch(`${API_BASE_URL}/pages/${id}`, {
      method: 'DELETE',
    });
    return handleResponse(response);
  },
};

export const adsAPI = {
  getSettings: async () => {
    const response = await fetch(`${API_BASE_URL}/ads`);
    return handleResponse(response);
  },

  updateSettings: async (payload) => {
    const response = await fetch(`${API_BASE_URL}/ads`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return handleResponse(response);
  },
};

// Helper function to create slug from title
export const createSlug = (title) => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Helper function to strip HTML tags
export const stripHtml = (html) => {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
};
