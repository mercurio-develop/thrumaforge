"use client";

import { useState, useEffect } from "react";

/**
 * Hook to detect if the user is on a desktop/computer.
 * Based on screen size and user agent.
 */
export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const checkIsDesktop = () => {
      // Check for mobile user agents
      const ua = navigator.userAgent.toLowerCase();
      const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua);
      
      // Check for screen width (usually > 1024px for desktops)
      const isWideScreen = window.innerWidth >= 1024;
      
      // Combine: Not a mobile UA AND has a reasonably wide screen
      // Or just not a mobile UA if we want to be more inclusive of small laptops
      setIsDesktop(!isMobileUA);
    };

    checkIsDesktop();
    window.addEventListener("resize", checkIsDesktop);
    return () => window.removeEventListener("resize", checkIsDesktop);
  }, []);

  return isDesktop;
}
