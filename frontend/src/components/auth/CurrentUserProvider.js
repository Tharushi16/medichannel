
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const defaultConfig = {
  appName: "MediChannel",
  hospitalName: "Hospital",
};

const CurrentUserContext = createContext({
  user: null,
  loading: true,
  config: defaultConfig,
  refreshUser: async () => null,
  clearUser: () => {},
});

export function CurrentUserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    ...defaultConfig,
    appName:
      process.env.NEXT_PUBLIC_APP_NAME || defaultConfig.appName,
    hospitalName:
      process.env.NEXT_PUBLIC_HOSPITAL_NAME ||
      defaultConfig.hospitalName,
  });

  const refreshUser = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        setUser(null);
        return null;
      }

      const currentUser = await response.json();

      if (!currentUser?.id || !currentUser?.role) {
        setUser(null);
        return null;
      }

      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const clearUser = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const [currentUser, configResponse] = await Promise.all([
          refreshUser(),
          fetch("/api/config", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
          }).catch(() => null),
        ]);

        if (!active) return;

        if (configResponse?.ok) {
          const nextConfig = await configResponse.json();

          if (active && nextConfig) {
            setConfig((previous) => ({
              ...previous,
              ...nextConfig,
            }));
          }
        }

        if (!active) return;

        setUser(currentUser);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, [refreshUser]);

  const value = useMemo(
    () => ({
      user,
      loading,
      config,
      refreshUser,
      clearUser,
    }),
    [user, loading, config, refreshUser, clearUser]
  );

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
