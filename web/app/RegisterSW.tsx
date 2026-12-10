"use client";

import { useEffect } from "react";

/** Enregistre le service worker (nécessaire pour installer la PWA et lire hors ligne). */
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
