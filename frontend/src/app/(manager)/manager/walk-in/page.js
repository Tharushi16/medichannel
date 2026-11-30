"use client";

import ReceptionPage from "../reception/page";

// Walk-in and reception use the same persisted appointment workflow. Keeping
// one implementation prevents the two Manager menu items from drifting apart
// or accidentally creating client-only/demo appointments.
export default function WalkInAppointmentsPage() {
  return <ReceptionPage />;
}
