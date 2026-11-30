"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightOnRectangle as LogOut } from "@deemlol/next-icons";

export default function LogoutButton({ className }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        cache: "no-store"
      });
    } finally {
      // The server clears the HTTP-only cookie. Redirect even if the request
      // reports an error so the protected screen is not left visible.
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleLogout}
      disabled={loggingOut}
      aria-busy={loggingOut}
    >
      <LogOut size={18} strokeWidth={1.7} aria-hidden="true" />
      {loggingOut ? "Logging out..." : "Logout"}
    </button>
  );
}
