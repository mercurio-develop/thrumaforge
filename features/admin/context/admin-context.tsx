"use client";

import { createContext, useContext, useEffect, useState } from "react";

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
    setIsAdmin(localStorage.getItem("thrumaforge-admin") === "1");
  }, []);

  const toggleAdmin = () => {
    setIsAdmin((prev) => {
      const next = !prev;
      localStorage.setItem("thrumaforge-admin", next ? "1" : "0");
      return next;
    });
  };

  return (
    <AdminContext.Provider value={{ isAdmin, toggleAdmin }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  return useContext(AdminContext);
}
