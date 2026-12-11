const configuredBackendUrl = import.meta.env.VITE_BACKEND_URL?.trim();
const backendUrl = (
  configuredBackendUrl ||
  (import.meta.env.DEV ? "" : window.location.origin)
).replace(/\/+$/, "");
const authTokenKey = "ozone.auth.token";

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getStoredToken() {
  return localStorage.getItem(authTokenKey) || sessionStorage.getItem(authTokenKey);
}

async function request(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = {};
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) headers["Content-Type"] = "application/json";

  const token = auth ? getStoredToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(
    `${backendUrl}${path.startsWith("/") ? "" : "/"}${path}`,
    {
      method,
      headers,
      ...(body !== undefined
        ? { body: isFormData ? body : JSON.stringify(body) }
        : {}),
      ...(signal ? { signal } : {}),
    },
  );
  const responseText = await response.text();
  let data = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `API request failed with status ${response.status}.`,
      response.status,
    );
  }

  return { data };
}

const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  put: (path, body, options) => request(path, { ...options, method: "PUT", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
};

export function getBackendAssetUrl(path) {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path)) return path;
  return `${backendUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default api;
