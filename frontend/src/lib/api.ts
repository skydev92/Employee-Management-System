import axios from "axios";

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export const api = axios.create({
  baseURL: "",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config;
    if (!original || original._retry || err.response?.status !== 401) {
      throw err;
    }
    if (original.url?.includes("/auth/refresh") || original.url?.includes("/auth/login")) {
      throw err;
    }
    original._retry = true;
    if (!refreshPromise) {
      refreshPromise = api
        .post<{ accessToken: string }>("/api/auth/refresh")
        .then((res) => {
          setAccessToken(res.data.accessToken);
          return res.data.accessToken;
        })
        .catch(() => {
          setAccessToken(null);
          return null;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }
    const token = await refreshPromise;
    if (!token) throw err;
    original.headers.Authorization = `Bearer ${token}`;
    return api(original);
  },
);
