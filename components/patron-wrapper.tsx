"use client";

import { useState, useEffect } from "react";
import { PatronOffering } from "./patron-offering";

export function PatronWrapper() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-patron', handleOpen);
    return () => window.removeEventListener('open-patron', handleOpen);
  }, []);

  return <PatronOffering isOpen={isOpen} onClose={() => setIsOpen(false)} />;
}
