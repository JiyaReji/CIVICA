/**
 * API Configuration Service
 * Handles API endpoint management and HTTP requests
 * Production-grade implementation
 */

// Use relative URLs - Vite dev server proxy forwards /api to backend
// In production, same-origin serves both frontend and API
const API_BASE_URL = '';

export const API_ENDPOINTS = {
  // Authentication
  LOGIN: `${API_BASE_URL}/api/auth/login`,
  SIGNUP: `${API_BASE_URL}/api/auth/signup`,
  USER_ME: `${API_BASE_URL}/api/auth/me`,
  USER_UPDATE: `${API_BASE_URL}/api/auth/me`,
  USER_PROFILE_PIC: `${API_BASE_URL}/api/auth/me/profile-picture`,
  USER_COVER_PIC: `${API_BASE_URL}/api/auth/me/cover-photo`,
  LOGOUT: `${API_BASE_URL}/api/auth/logout`,
  REFRESH_TOKEN: `${API_BASE_URL}/api/auth/refresh`,
  ME: `${API_BASE_URL}/api/auth/me`,

  // Authority
  AUTHORITY_LOGIN: `${API_BASE_URL}/api/authority/login`,
  AUTHORITY_DASHBOARD: `${API_BASE_URL}/api/authority/dashboard`,
  AUTHORITY_STATS: `${API_BASE_URL}/api/authority/stats`,

  // Posts/Issues
  POSTS: `${API_BASE_URL}/api/posts`,
  POSTS_ME: `${API_BASE_URL}/api/posts/me`,
  POST_DETAIL: (id) => `${API_BASE_URL}/api/posts/${id}`,
  POST_REACT: (id) => `${API_BASE_URL}/api/posts/${id}/react`,
  POST_VOTE: (id) => `${API_BASE_URL}/api/posts/${id}/vote`,
  POST_UPDATE_STATUS: (id) => `${API_BASE_URL}/api/posts/${id}/status`,
  POST_SEARCH: `${API_BASE_URL}/api/posts/search`,

  // Comments
  COMMENTS: `${API_BASE_URL}/api/comments`,
  COMMENT_DETAIL: (id) => `${API_BASE_URL}/api/comments/${id}`,

  // Maps
  MAPS_MARKERS: `${API_BASE_URL}/api/maps/markers`,
  MAPS_HEATMAP: `${API_BASE_URL}/api/maps/heatmap`,
  MAPS_STATS: `${API_BASE_URL}/api/maps/stats`,

  // Analytics
  ANALYTICS_OVERVIEW: `${API_BASE_URL}/api/analytics/overview`,
  ANALYTICS_TRENDS: `${API_BASE_URL}/api/analytics/trends`,
  ANALYTICS_ISSUES: `${API_BASE_URL}/api/analytics/issues`,

  // Media
  UPLOAD_IMAGE: `${API_BASE_URL}/api/posts/upload`,
  UPLOAD_VIDEO: `${API_BASE_URL}/api/video/upload`,
  UPLOAD_AUDIO: `${API_BASE_URL}/api/voice/upload`,

  // Health
  HEALTH: `${API_BASE_URL}/api/health`,
  STATUS: `${API_BASE_URL}/api/status`
};

/**
 * HTTP Request Handler
 * Includes error handling, auth token, and response parsing
 */
class APIClient {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.defaultHeaders = {
      'Content-Type': 'application/json'
    };
  }

  /**
   * Get authorization token from localStorage
   */
  getAuthToken() {
    return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  }

  /**
   * Make HTTP request
   */
  async request(endpoint, options = {}) {
    const {
      method = 'GET',
      body = null,
      headers = {},
      timeout = 30000,
      ...otherOptions
    } = options;

    // Prepare request headers
    const requestHeaders = {
      ...this.defaultHeaders,
      ...headers
    };

    // Add authentication token if available
    const token = this.getAuthToken();
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    // Prepare request config
    const config = {
      method,
      headers: requestHeaders,
      ...otherOptions
    };

    // Add body if present
    if (body) {
      if (body instanceof FormData || body instanceof URLSearchParams) {
        config.body = body;
        // Let browser set correct Content-Type (especially for multipart boundaries)
        delete requestHeaders['Content-Type'];
      } else {
        config.body = typeof body === 'string' ? body : JSON.stringify(body);
      }
    }

    // Create abort controller for timeout
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), timeout);

    try {
      const response = await fetch(endpoint, {
        ...config,
        signal: abortController.signal
      });

      clearTimeout(timeoutId);

      // Parse response
      const contentType = response.headers.get('content-type');
      let data = null;

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      // Handle errors
      if (!response.ok) {
        const error = new Error(data.message || `HTTP ${response.status}`);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return { status: response.status, data };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timeout - server not responding');
      }

      // Check if token is invalid (401)
      if (error.status === 401 && typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = '/login';
      }

      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * GET request
   */
  async get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  /**
   * PUT request
   */
  async put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }

  /**
   * DELETE request
   */
  async delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  /**
   * PATCH request
   */
  async patch(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PATCH', body });
  }

  /**
   * Upload file (FormData)
   */
  async uploadFile(endpoint, file, fieldName = 'file', additionalData = {}) {
    const formData = new FormData();
    formData.append(fieldName, file);

    // Add additional form fields
    Object.keys(additionalData).forEach(key => {
      formData.append(key, additionalData[key]);
    });

    const token = this.getAuthToken();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 60000); // 1 minute for uploads

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: formData,
        signal: abortController.signal
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        const error = new Error(data.message || `HTTP ${response.status}`);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return { status: response.status, data };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Upload timeout - server not responding');
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

// Export singleton instance
export const apiClient = new APIClient();

/**
 * Batch request handler for multiple API calls
 */
export const batchRequests = async (requests) => {
  return Promise.allSettled(requests.map(req => apiClient.request(req.endpoint, req.options)));
};

/**
 * Retry logic for failed requests
 */
export const retryRequest = async (endpoint, options = {}, maxRetries = 3, delay = 1000) => {
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await apiClient.request(endpoint, options);
    } catch (error) {
      lastError = error;

      // Don't retry on client errors (4xx)
      if (error.status && error.status >= 400 && error.status < 500) {
        throw error;
      }

      // Wait before retrying
      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError;
};

export default apiClient;
