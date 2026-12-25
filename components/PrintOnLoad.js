"use client";
import { useEffect } from "react";

export default function PrintOnLoad({ enabled }) {
  useEffect(() => {
    if (enabled) {
      const t = setTimeout(() => window.print(), 450);
      return () => clearTimeout(t);
    }
  }, [enabled]);
  return null;
}
