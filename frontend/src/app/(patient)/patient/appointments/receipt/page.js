"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import "./receipt.css";

const SPECIALISTS_BY_ID = {
  "DR-ANANYA": {
    name: "Dr. Ananya Perera",
    speciality: "Cardiology",
    fee: 3500,
  },
  "DR-KAVINDI": {
    name: "Dr. Kavindi Jayawardena",
    speciality: "Dermatology",
    fee: 2800,
  },
  "DR-ROHAN": {
    name: "Dr. Rohan Silva",
    speciality: "Neurology",
    fee: 3800,
  },
  "DR-NIMAL": {
    name: "Dr. Nimal Fernando",
    speciality: "Pediatrics",
    fee: 2500,
  },
  "DR-THARINDU": {
    name: "Dr. Tharindu Wickramasinghe",
    speciality: "Orthopedics",
    fee: 3200,
  },
  "DR-MEERA": {
    name: "Dr. Meera Subramanian",
    speciality: "General Medicine",
    fee: 2200,
  },
};

const SESSIONS_BY_ID = {
  "ananya-sess-1": { date: "2026-11-19", estTime: "11:12 AM", token: "#08" },
  "kavindi-sess-1": { date: "2026-11-20", estTime: "11:40 AM", token: "#06" },
  "rohan-sess-1": { date: "2026-11-19", estTime: "04:00 PM", token: "#11" },
  "nimal-sess-1": { date: "2026-11-19", estTime: "10:50 AM", token: "#05" },
  "sess-1": { date: "2026-11-19", estTime: "07:00 PM", token: "#13" },
  "sess-2": { date: "2026-11-21", estTime: "10:15 AM", token: "#05" },
};

function ConfirmReceiptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [bookingRef, setBookingRef] = useState("REF-5888-NC");

  useEffect(() => {
    const queryRef = searchParams?.get("ref");
    if (queryRef) {
      setBookingRef(queryRef);
      return;
    }
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    setBookingRef(`REF-${randomCode}-NC`);
  }, [searchParams]);

  const receipt = useMemo(() => {
    const doctorId = searchParams?.get("doctor") || "DR-ANANYA";
    const sessionId = searchParams?.get("session") || "ananya-sess-1";
    const mode = (searchParams?.get("mode") || "PHYSICAL").toUpperCase();
    const reason = searchParams?.get("reason") || "General consultation";
    const totalParam = Number(searchParams?.get("total") || 0);
    const paid = searchParams?.get("paid") !== "false";

    const docInfo =
      SPECIALISTS_BY_ID[doctorId] || SPECIALISTS_BY_ID["DR-ANANYA"];
    const sesInfo = SESSIONS_BY_ID[sessionId] || SESSIONS_BY_ID["ananya-sess-1"];
    const totalAmount = totalParam > 0 ? totalParam : docInfo.fee + 350;

    return {
      appointmentNo: sesInfo.token,
      estConsultTime: sesInfo.estTime,
      consultantLabel: `${docInfo.name} (${docInfo.speciality})`,
      modeAndDate: `${mode} • ${sesInfo.date}`,
      reason,
      paymentStatus: paid
        ? `Paid (LKR ${totalAmount.toLocaleString("en-US")})`
        : "Pending",
    };
  }, [searchParams]);

  return (
    <div className="receipt-page">
      <div className="receipt-card">
        {/* Header */}
        <div className="receipt-header">
          <div>
            <p className="receipt-eyebrow">BOOKING CONFIRMED</p>
            <h1 className="receipt-title">
              Appointment Confirmation Receipt
            </h1>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Close receipt"
            className="receipt-close-btn"
          >
            ✕
          </button>
        </div>

        {/* Checkmark & Title */}
        <div className="receipt-status-box">
          <div className="receipt-check-circle">✓</div>
          <h2 className="receipt-confirmed-heading">Appointment Confirmed!</h2>
          <p className="receipt-subtext">
            Your slot has been reserved and added to your patient dashboard.
          </p>
        </div>

        {/* Highlight Boxes */}
        <div className="receipt-highlights">
          <div className="highlight-box">
            <p className="highlight-label">APPOINTMENT #</p>
            <p className="highlight-value-teal">{receipt.appointmentNo}</p>
          </div>

          <div className="highlight-box">
            <p className="highlight-label">BOOKING REF</p>
            <p className="highlight-value-white">{bookingRef}</p>
          </div>

          <div className="highlight-box">
            <p className="highlight-label">EST. CONSULT TIME</p>
            <p className="highlight-value-teal">{receipt.estConsultTime}</p>
          </div>
        </div>

        {/* Receipt Details */}
        <div className="receipt-details">
          <div className="detail-row">
            <span className="detail-label">Consultant</span>
            <span className="detail-value">{receipt.consultantLabel}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Mode &amp; Date</span>
            <span className="detail-value">{receipt.modeAndDate}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Reason</span>
            <span className="detail-value">{receipt.reason}</span>
          </div>

          <div className="detail-total-row">
            <span className="detail-label">Payment Status</span>
            <span className="detail-total-value">{receipt.paymentStatus}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="receipt-actions">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="btn-close-window"
          >
            Close Window
          </button>

          <Link href="/patient/dashboard" className="btn-dashboard">
            View in My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmReceiptPage() {
  return (
    <Suspense
      fallback={
        <div className="receipt-page">
          <div className="receipt-loading">
            Loading confirmation receipt...
          </div>
        </div>
      }
    >
      <ConfirmReceiptContent />
    </Suspense>
  );
}