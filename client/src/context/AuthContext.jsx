import { createContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem("messmate_token");
      const storedUser = localStorage.getItem("messmate_user");

      if (token) {
        try {
          // Attempt to verify with backend
          const res = await authApi.me();
          if (res?.user) {
            setUser(res.user);
            localStorage.setItem("messmate_user", JSON.stringify(res.user));
          } else if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
        } catch (err) {
          localStorage.removeItem("messmate_token");
          localStorage.removeItem("messmate_user");
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async ({ email, password, role = "student", name, authProvider }) => {
    try {
      const res = await authApi.login({ email, password, role, name, authProvider });
      if (res?.success && res.token) {
        localStorage.setItem("messmate_token", res.token);
        localStorage.setItem("messmate_user", JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      }
      throw new Error(res?.message || "Login failed.");
    } catch (err) {
      if (err?.status) {
        throw err;
      }
      throw new Error("Cannot reach backend server. Make sure the server is running on port 5000.");
    }
  };

  const register = async ({ name, email, password, role = "student", roomNumber = "", staffRole = "", phone = "" }) => {
    try {
      const res = await authApi.register({ name, email, password, role, roomNumber, staffRole, phone });
      if (res?.success && res.token) {
        localStorage.setItem("messmate_token", res.token);
        localStorage.setItem("messmate_user", JSON.stringify(res.user));
        setUser(res.user);
        return res.user;
      }
      throw new Error(res?.message || "Registration failed.");
    } catch (err) {
      if (err?.status) {
        throw err;
      }
      throw new Error("Cannot reach backend server. Make sure the server is running on port 5000.");
    }
  };

  const logout = () => {
    try {
      authApi.logout();
    } catch (err) {
      // silent
    }
    localStorage.removeItem("messmate_user");
    localStorage.removeItem("messmate_token");
    setUser(null);
  };

  const updateUserProfile = async (payload) => {
    const res = await authApi.updateProfile(payload);
    if (res?.success && res.user) {
      localStorage.setItem("messmate_user", JSON.stringify(res.user));
      setUser(res.user);
      return res.user;
    }
    throw new Error(res?.message || "Failed to update profile.");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
}
