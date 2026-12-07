import { useEffect, useState } from "react";
import api from "../api";
import { AuthContext } from "./authContext";

const authTokenKey = "ozone.auth.token";

function clearStoredTokens() {
  localStorage.removeItem(authTokenKey);
  sessionStorage.removeItem(authTokenKey);
}

function getStoredToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(authTokenKey) || sessionStorage.getItem(authTokenKey);
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    if (!getStoredToken()) return undefined;

    api
      .get("/api/users/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch((error) => {
        if (!active) return;
        clearStoredTokens();
        setAuthError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials, rememberMe) => {
    const { data } = await api.post("/api/users/login", credentials, { auth: false });
    if (!data.token || !data.user) {
      throw new Error("The login response was incomplete.");
    }

    clearStoredTokens();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(authTokenKey, data.token);
    setAuthError("");
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    clearStoredTokens();
    setUser(null);
    setAuthError("");
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
  };

  const value = {
    user,
    loading,
    authError,
    login,
    logout,
    updateUser,
    profileName: user?.name || user?.username || "",
    role: user?.role || "",
    email: user?.email || "",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
