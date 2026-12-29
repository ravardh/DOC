import axios from "axios";


const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  timeout: 30000,
});

// Add a request interceptor to attach the Bearer token from localStorage
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.url && config.url.startsWith('/api/')) {
      config.url = config.url.slice(4); // remove leading '/api'
    } else if (config.url === '/api') {
      config.url = '/';
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle token expiration and network errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    // Keep the original axios error so callers can still read error.response
    if (!error.response) {
      console.error("Network error:", error.message);
      error.message = "Network error. Please check your connection.";
      return Promise.reject(error);
    }

    // A failed login is also a 401; let the login page show the message instead of reloading
    const isLoginRequest = error.config?.url?.startsWith("/auth/login");
    if (error.response.status === 401 && !isLoginRequest) {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    // Handle other errors
    error.message =
      error.response?.data?.message || "An error occurred. Please try again.";
    return Promise.reject(error);
  }
);

export default axiosInstance;
