
import type {
  OutsidePrescriptionItem,
} from '../types/Consultation';

type Props = {
  patientName: string;
  patientAge: number;
  medicines: OutsidePrescriptionItem[];
};

const clinic = {
  name: 'HIRUNETH MEDICAL CENTRE',
  doctor: 'Dr. Indika Karunathilake',
  credentials:
    'M.B.B.S. Ass MCGP, DFM, MRCGP, ' +
    'Family Physician. Reg. No. 17350',
  contact:
    'Keerapane, Gampola. Tel : 081 2 353 332',
};

export default function OutsidePrescriptionPrint({
  patientName,
  patientAge,
  medicines,
}: Props) {
  if (medicines.length === 0) {
    return null;
  }

  const date = new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'Asia/Colombo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }
  ).format(new Date());

  const incomplete = medicines.some(
    (med) =>
      !med.name.trim() ||
      !med.instructions.trim()
  );

  return (
    <section
      className="outside-print-module"
      aria-label="Outside prescription preview"
    >
      <h3>
        Prescription Print Preview (Demo)
      </h3>

      <p className="muted">
        A5 portrait. Verify all details before printing.
      </p>

      <div
        id="hmc-print-prescription"
        className="hmc-paper"
      >
        <header className="hmc-paper-header">
          <h1>{clinic.name}</h1>
          <h2>{clinic.doctor}</h2>
          <p>{clinic.credentials}</p>
          <p>{clinic.contact}</p>
        </header>

        <div className="hmc-patient-fields">
          <div className="hmc-field">
            <span>Name :</span>
            <span className="hmc-dotted-value">
              {patientName}
            </span>
          </div>

          <div className="hmc-patient-bottom">
            <div className="hmc-field">
              <span>Age :</span>
              <span className="hmc-dotted-value">
                {patientAge}
              </span>
            </div>

            <div className="hmc-field">
              <span>Date :</span>
              <span className="hmc-dotted-value">
                {date}
              </span>
            </div>
          </div>
        </div>

        <div className="hmc-prescription-content">
          {medicines.map((med, index) => (
            <div
              className="hmc-prescribed-item"
              key={med.id}
            >
              <p className="hmc-medicine-name">
                {index + 1}. {med.name}
                {med.quantity
                  ? ` — ${med.quantity}`
                  : ''}
              </p>

              <p className="preserve-lines">
                {med.instructions}
              </p>
            </div>
          ))}
        </div>

        <div
          className="hmc-signature-space"
          aria-label="Space for doctor's signature"
        />
      </div>

      {incomplete && (
        <p className="prescription-warning">
          Complete medicine names and instructions
          before printing.
        </p>
      )}

      <button
        type="button"
        className="primary-button prescription-print-button"
        disabled={incomplete}
        onClick={() => window.print()}
      >
        Print Prescription
      </button>
    </section>
  );
}
