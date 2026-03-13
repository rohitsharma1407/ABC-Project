import { API_BASE_URL } from '../config/api';

const ADMIN_TOKEN_KEY = 'adminToken';
const ADMIN_REFRESH_TOKEN_KEY = 'adminRefreshToken';

const getAdminToken = () => {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
};

const getRefreshToken = () => {
  return localStorage.getItem(ADMIN_REFRESH_TOKEN_KEY) || '';
};

const setAuthTokens = ({ token, refreshToken }) => {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  }
  if (refreshToken) {
    localStorage.setItem(ADMIN_REFRESH_TOKEN_KEY, refreshToken);
  }
};

export const clearAuthTokens = () => {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_REFRESH_TOKEN_KEY);
};

const getAuthHeaders = () => {
  const token = getAdminToken();
  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
};

let refreshPromise = null;

const tryRefreshAccessToken = async () => {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken }),
  });

  const data = await handleResponse(response);
  if (data.success && data.data?.token && data.data?.refreshToken) {
    setAuthTokens({ token: data.data.token, refreshToken: data.data.refreshToken });
    return data.data.token;
  }

  throw new Error('Session expired. Please login again.');
};

const apiFetch = async (url, options = {}, { auth = false, retryOnAuth = true } = {}) => {
  const headers = {
    ...(options.headers || {}),
  };

  if (auth) {
    Object.assign(headers, getAuthHeaders());
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401 && auth && retryOnAuth) {
    try {
      if (!refreshPromise) {
        refreshPromise = tryRefreshAccessToken();
      }

      await refreshPromise;
      refreshPromise = null;

      return apiFetch(url, options, { auth, retryOnAuth: false });
    } catch (_error) {
      refreshPromise = null;
      clearAuthTokens();
      throw new Error('Session expired. Please login again.');
    }
  }

  return response;
};

// Helper function to handle API responses
const handleResponse = async (response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  
  return data;
};

export const authAPI = {
  login: async (credentials) => {
    const response = await apiFetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    }, { auth: false, retryOnAuth: false });

    const data = await handleResponse(response);
    if (data.success && data.data?.token && data.data?.refreshToken) {
      setAuthTokens({ token: data.data.token, refreshToken: data.data.refreshToken });
    }

    return data;
  },

  me: async () => {
    const response = await apiFetch(`${API_BASE_URL}/auth/me`, {}, { auth: true });

    return handleResponse(response);
  },

  logout: async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearAuthTokens();
      return { success: true };
    }

    try {
      const response = await apiFetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      }, { auth: false, retryOnAuth: false });

      const data = await handleResponse(response);
      clearAuthTokens();
      return data;
    } catch (_error) {
      clearAuthTokens();
      return { success: true };
    }
  },
};

// News API
export const newsAPI = {
  // Get all news
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/news${queryString ? `?${queryString}` : ''}`;
    const response = await apiFetch(url, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  // Get news by ID
  getById: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/news/${id}`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  // Create new post
  create: async (postData) => {
    const response = await apiFetch(`${API_BASE_URL}/news`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData),
    }, { auth: true });
    return handleResponse(response);
  },

  // Update post
  update: async (id, postData) => {
    const response = await apiFetch(`${API_BASE_URL}/news/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData),
    }, { auth: true });
    return handleResponse(response);
  },

  // Delete post
  delete: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/news/${id}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },
};

export const navigationAPI = {
  getAll: async () => {
    const response = await apiFetch(`${API_BASE_URL}/navigation`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  getBranding: async () => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/branding`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  updateBranding: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/branding`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  createItem: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  updateItem: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  deleteItem: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/${id}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },

  createSubpage: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/${id}/subpages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  updateSubpage: async (id, subId, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/${id}/subpages/${subId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  deleteSubpage: async (id, subId) => {
    const response = await apiFetch(`${API_BASE_URL}/navigation/${id}/subpages/${subId}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },
};

export const footerAPI = {
  getAll: async () => {
    const response = await apiFetch(`${API_BASE_URL}/footer`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  getSocialLinks: async () => {
    const response = await apiFetch(`${API_BASE_URL}/footer/social-links`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  updateSocialLinks: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/social-links`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  createSection: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/footer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  updateSection: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  deleteSection: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/${id}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },

  createLink: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/${id}/links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  updateLink: async (id, linkId, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/${id}/links/${linkId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },

  deleteLink: async (id, linkId) => {
    const response = await apiFetch(`${API_BASE_URL}/footer/${id}/links/${linkId}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },
};

// Page API
export const pageAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/pages${queryString ? `?${queryString}` : ''}`;
    const response = await apiFetch(url, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  getById: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/pages/${id}`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  create: async (pageData) => {
    const response = await apiFetch(`${API_BASE_URL}/pages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pageData),
    }, { auth: true });
    return handleResponse(response);
  },

  update: async (id, pageData) => {
    const response = await apiFetch(`${API_BASE_URL}/pages/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pageData),
    }, { auth: true });
    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/pages/${id}`, {
      method: 'DELETE',
    }, { auth: true });
    return handleResponse(response);
  },
};

export const adsAPI = {
  getSettings: async () => {
    const response = await apiFetch(`${API_BASE_URL}/ads`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  updateSettings: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/ads`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });
    return handleResponse(response);
  },
};

export const siteSettingsAPI = {
  getSettings: async () => {
    const response = await apiFetch(`${API_BASE_URL}/site-settings`, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  updateSettings: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/site-settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },
};

export const categoriesAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/categories${queryString ? `?${queryString}` : ''}`;
    const response = await apiFetch(url, {}, { auth: false, retryOnAuth: false });
    return handleResponse(response);
  },

  create: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  update: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'DELETE',
    }, { auth: true });

    return handleResponse(response);
  },
};

export const commentsAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/comments${queryString ? `?${queryString}` : ''}`;
    const response = await apiFetch(url, {}, { auth: true });
    return handleResponse(response);
  },

  create: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  update: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/comments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/comments/${id}`, {
      method: 'DELETE',
    }, { auth: true });

    return handleResponse(response);
  },
};

export const usersAPI = {
  getAll: async (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/users${queryString ? `?${queryString}` : ''}`;
    const response = await apiFetch(url, {}, { auth: true });
    return handleResponse(response);
  },

  create: async (payload) => {
    const response = await apiFetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  update: async (id, payload) => {
    const response = await apiFetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }, { auth: true });

    return handleResponse(response);
  },

  delete: async (id) => {
    const response = await apiFetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
    }, { auth: true });

    return handleResponse(response);
  },
};

export const analyticsAPI = {
  getOverview: async () => {
    const response = await apiFetch(`${API_BASE_URL}/analytics/overview`, {}, { auth: true });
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
