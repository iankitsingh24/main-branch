"use client";

import { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";

const AuthContext = createContext();

// JWT token se expiry time nikalta hai (no library needed)
function getTokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp ? payload.exp * 1000 : null; // ms mein convert
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const logoutTimerRef = useRef(null);

  const logout = useCallback(() => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("fullName");
    setToken(null);
    setUser(null);
    setIsAdmin(false);
    setFullName("");
  }, []);

  // Token expire hone se 10 sec pehle auto-logout schedule karo
  const scheduleAutoLogout = useCallback((jwt) => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    const expiry = getTokenExpiry(jwt);
    if (!expiry) return;
    const msLeft = expiry - Date.now() - 10000; // 10 sec buffer
    if (msLeft <= 0) {
      logout();
      return;
    }
    logoutTimerRef.current = setTimeout(() => {
      logout();
      alert("Session expired! Please login again.");
    }, msLeft);
  }, [logout]);

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    const savedAdmin = localStorage.getItem("isAdmin");
    const savedName = localStorage.getItem("fullName");
    if (savedToken) {
      // Check if already expired
      const expiry = getTokenExpiry(savedToken);
      if (expiry && Date.now() >= expiry) {
        // Token already expired — clear everything
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("isAdmin");
        localStorage.removeItem("fullName");
      } else {
        setToken(savedToken);
        if (savedUser) setUser(savedUser);
        if (savedAdmin === "true") setIsAdmin(true);
        if (savedName) setFullName(savedName);
        scheduleAutoLogout(savedToken);
      }
    }
    setAuthLoading(false);
    return () => { if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current); };
  }, [scheduleAutoLogout]);

  const login = (newToken, email, admin = false, name = "") => {
    localStorage.setItem("token", newToken);
    localStorage.setItem("user", email);
    localStorage.setItem("isAdmin", admin ? "true" : "false");
    localStorage.setItem("fullName", name);
    setToken(newToken);
    setUser(email);
    setIsAdmin(admin);
    setFullName(name);
    scheduleAutoLogout(newToken);
  };

  const updateFullName = (name) => {
    localStorage.setItem("fullName", name);
    setFullName(name);
  };

  return (
    <AuthContext.Provider value={{ token, user, fullName, isAdmin, authLoading, login, logout, updateFullName }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
