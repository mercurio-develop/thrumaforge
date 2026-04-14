"use client";

import { useState, useEffect } from "react";
import { IdentityModal } from "./identity-modal";
import { User } from "@/lib/types";

export function UserWrapper({ initialUser }: { initialUser: User | null }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-identity', handleOpen);
    
    return () => window.removeEventListener('open-identity', handleOpen);
  }, []);

  return <IdentityModal isOpen={isOpen} onClose={() => setIsOpen(false)} />;
}
