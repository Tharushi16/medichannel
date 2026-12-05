"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CurrentUserContext = createContext({
  user: null,
  loading: true,
  config: {
    appName: "MediChannel",
    hospitalName: "Hospital"
  }
});

export function CurrentUserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    appName: process.env.NEXT_PUBLIC_APP_NAME || "MediChannel",
    hospitalName: process.env.NEXT_PUBLIC_HOSPITAL_NAME || "Hospital"
  });

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" }),
      fetch("/api/config", { credentials: "same-origin", cache: "no-store" })
    ])
      .then(async ([userResponse, configResponse]) => {
        const nextUser = userResponse.ok ? await userResponse.json() : null;
        const nextConfig = configResponse.ok ? await configResponse.json() : {};

        if (!active) return;
        setUser(nextUser);
        setConfig((current) => ({ ...current, ...nextConfig }));
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ user, loading, config }), [user, loading, config]);

  return (
    <CurrentUserContext.Provider value={value}>
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser() {
  return useContext(CurrentUserContext);
}

export function userInitials(user, fallback = "…") {
  const name = String(user?.fullName || "").trim();
  if (!name) return fallback;

  const parts = name.split(/\s+/).filter(Boolean);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
