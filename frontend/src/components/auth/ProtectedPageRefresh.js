"use client";

import { useEffect } from "react";

export default function ProtectedPageRefresh({ children }) {
  useEffect(() => {
    function handlePageShow(event) {
      if (event.persisted) window.location.reload();
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  return <>{children}</>;
}