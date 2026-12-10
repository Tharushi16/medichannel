import { X } from "lucide-react";

import "./staff-shell.css";

/**
 * Shared staff portal frame: desktop sidebar, mobile drawer, topbar and page slot.
 * The layout that uses it owns the drawer state.
 */
export default function StaffShell({
  label,
  sidebar,
  topbar,
  drawerOpen = false,
  onCloseDrawer,
  children,
}) {
  return (
    <div className="staff-layout">
      <div className="staff-sidebar-desktop">{sidebar}</div>

      {drawerOpen && (
        <div
          className="staff-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${label} navigation menu`}
          onClick={(event) => {
            if (event.target === event.currentTarget) onCloseDrawer();
          }}
        >
          <div className="staff-drawer-panel">
            {sidebar}

            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close navigation menu"
              className="staff-drawer-close"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="staff-main-area">
        {topbar}

        <main className="staff-content">{children}</main>
      </div>
    </div>
  );
}
