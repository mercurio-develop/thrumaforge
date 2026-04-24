"use client";

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";

interface AdminContextValue {
  isAdmin: boolean;
  toggleAdmin: () => void;
  canBeAdmin: boolean;
}

const AdminContext = createContext<AdminContextValue>({
  isAdmin: false,
  toggleAdmin: () => {},
  canBeAdmin: false,
});

export function AdminProvider({ children, canBeAdmin = false }: { children: React.ReactNode, canBeAdmin?: boolean }) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!canBeAdmin) {
      setIsAdmin(false);
      return;
    }

    const sync = () => {
      const val = localStorage.getItem("thrumaforge-admin") === "1";
      setIsAdmin(val);
    };
    
    sync();
    // Only listen for actual storage changes from other windows/tabs
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [canBeAdmin]);

  const toggleAdmin = useCallback(() => {
    if (!canBeAdmin) return;
    setIsAdmin((prev) => {
      const next = !prev;
      localStorage.setItem("thrumaforge-admin", next ? "1" : "0");
      return next;
    });
  }, [canBeAdmin]);

  const value = useMemo(() => ({ isAdmin, toggleAdmin, canBeAdmin }), [isAdmin, toggleAdmin, canBeAdmin]);

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
