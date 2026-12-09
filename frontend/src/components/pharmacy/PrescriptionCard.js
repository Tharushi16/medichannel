/** One prescription with its medicines. The page supplies the footer (for example the dispense button). */
export default function PrescriptionCard({ item, footer }) {
  return (
    <article className="pharmacy-prescription-card">
      <div className="prescription-top">
        <div className="prescription-patient">
          <div className="patient-avatar">
            {item.patientName?.charAt(0)?.toUpperCase() || "P"}
          </div>

          <div>
            <h3>{item.patientName}</h3>
            <p>
              Appointment #{item.appointmentId} · Consultation #
              {item.consultationId}
            </p>
          </div>
        </div>

        <span
          className={`pharmacy-status ${
            item.status === "PENDING" ? "status-pending" : "status-dispensed"
          }`}
        >
          {item.status}
        </span>
      </div>

      <div className="medicine-heading">
        <h4>Prescribed Medicines</h4>
        <span>{item.medications?.length || 0} items</span>
      </div>

      <div className="medicine-list">
        {item.medications?.map((medicine, index) => (
          <div className="medicine-item" key={`${medicine.name}-${index}`}>
            <div className="medicine-symbol">✚</div>
            <div>
              <strong>{medicine.name}</strong>
              <p>
                {medicine.dosage} · {medicine.frequency} · {medicine.duration}
              </p>
            </div>
          </div>
        ))}
      </div>

      {footer}
    </article>
  );
}
