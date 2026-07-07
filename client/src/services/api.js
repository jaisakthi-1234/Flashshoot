import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'https://flashshoot.onrender.com').replace(/\/$/, '');

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Axios Request Interceptor: Attach JWT Token automatically from local storage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Event Endpoints
export const getAdminEvents = () => api.get('/events');
export const getEventDetailsBySlug = (slug) => api.get(`/events/${slug}`);
export const createEvent = (eventData) => api.post('/events', eventData);
export const updateEvent = (id, eventData) => api.put(`/events/${id}`, eventData);
export const deleteEvent = (id) => api.delete(`/events/${id}`);

// Photo Endpoints
export const getPhotos = (eventId, page = 1, limit = 24, search = '') => {
  let url = `/photos/${eventId}?page=${page}&limit=${limit}`;
  if (search) {
    url += `&search=${encodeURIComponent(search)}`;
  }
  return api.get(url);
};

export const uploadPhotos = (formData, onUploadProgress) => {
  return api.post('/photos/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress
  });
};

export const deletePhoto = (id) => api.delete(`/photos/${id}`);

export const getSinglePhotoDownloadUrl = (id, watermark = false) => {
  return `${API_BASE_URL}/api/photos/download/${id}${watermark ? '?watermark=true' : ''}`;
};

export const getZipPhotosDownloadUrl = (eventId) => {
  return `${API_BASE_URL}/api/photos/download-all/${eventId}`;
};

export const getQrCodeDownloadUrl = (eventId) => {
  return `${API_BASE_URL}/api/qr/${eventId}`;
};

// Analytics Endpoints
export const getDashboardStats = () => api.get('/analytics/dashboard');

export default api;
export { API_BASE_URL };
