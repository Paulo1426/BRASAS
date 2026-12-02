import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

// Inyectar JWT en cada request automáticamente
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("brasas_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Si el servidor responde 401, limpiar sesión y redirigir al login
api.interceptors.response.use(
  (response) => {
    // DEF-09: guarda el token renovado para que la sesión solo venza por inactividad.
    const nuevo = response.headers?.["x-token"];
    if (nuevo && localStorage.getItem("brasas_token")) localStorage.setItem("brasas_token", nuevo);
    return response;
  },
  (error) => {
    // El 401 del propio login (o del canje de Google) es "credenciales inválidas":
    // recargar borraría el mensaje de error.
    const esLogin =
      error.config?.url?.includes("/auth/login") ||
      error.config?.url?.includes("/auth/google");
    if (error.response?.status === 401 && !esLogin) {
      localStorage.removeItem("brasas_token");
      localStorage.removeItem("brasas_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
