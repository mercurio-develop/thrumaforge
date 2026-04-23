"use client";

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";

interface AdminContextValue {
  isAdmin: boolean;
  toggleAdmin: () => void;
}

const AdminContext = createContext<AdminContextValue>({
  isAdmin: false,
  toggleAdmin: () => {},
});

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const sync = () => {
      const val = localStorage.getItem("thrumaforge-admin") === "1";
      setIsAdmin(val);
    };
    
    sync();
    // Only listen for actual storage changes from other windows/tabs
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const toggleAdmin = useCallback(() => {
    setIsAdmin((prev) => {
      const next = !prev;
      localStorage.setItem("thrumaforge-admin", next ? "1" : "0");
      // Don't dispatch storage event manually for same window, 
      // as we already updated state above.
      return next;
    });
  }, []);

  const value = useMemo(() => ({ isAdmin, toggleAdmin }), [isAdmin, toggleAdmin]);

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
