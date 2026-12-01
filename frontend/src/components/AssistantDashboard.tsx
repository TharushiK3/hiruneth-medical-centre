
import './AssistantDashboard.css';

export type AssistantMedicine = {
  medicineId: string;
  name: string;

  // Number of counted inventory units
  quantity: number;

  // Friendly description: e.g. 1 pack of 2 tablets
  quantityDescription?: string;

  instructions: string;
  availableQuantity: number;
};

export type AssistantBill = {
  submissionId: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientPhone?: string;
  dailyOrderNumber: number;
  finalPatientFee: number;

  feeWaived?: boolean;

  clinicMedicines: AssistantMedicine[];
  paymentReceived: boolean;
  dispensedMedicineIds: string[];
};

type Props = {
  bills: AssistantBill[];

  onConfirmPayment: (
    submissionId: string
  ) => void;

  onConfirmDispensing: (
    submissionId: string,
    medicineId: string
  ) => void;
};

function formatMoney(value: number): string {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AssistantDashboard({
  bills,
  onConfirmPayment,
  onConfirmDispensing,
}: Props) {
  const unpaid = bills.filter(
    (bill) => !bill.paymentReceived
  );

  const paid = bills.filter(
    (bill) => bill.paymentReceived
  );

  const cashPaid = paid.filter(
    (bill) => !bill.feeWaived
  );

  const collected = cashPaid.reduce(
    (total, bill) =>
      total + bill.finalPatientFee,
    0
  );

  const pendingDispensing = paid.filter(
    (bill) =>
      bill.clinicMedicines.some(
        (medicine) =>
          !bill.dispensedMedicineIds.includes(
            medicine.medicineId
          )
      )
  ).length;

  function confirmPayment(bill: AssistantBill) {
    if (
      bill.feeWaived ||
      bill.finalPatientFee === 0
    ) {
      return;
    }

    const shortage = bill.clinicMedicines.some(
      (medicine) =>
        !bill.dispensedMedicineIds.includes(
          medicine.medicineId
        ) &&
        medicine.availableQuantity <
          medicine.quantity
    );

    if (shortage) {
      window.alert(
        'Insufficient unexpired stock. Resolve this before collecting payment.'
      );
      return;
    }

    const confirmed = window.confirm(
      `Confirm you physically received ` +
      `${formatMoney(bill.finalPatientFee)} ` +
      `in cash from ${bill.patientName}?`
    );

    if (confirmed) {
      onConfirmPayment(bill.submissionId);
    }
  }

  function confirmDispensing(
    bill: AssistantBill,
    medicine: AssistantMedicine
  ) {
    const alreadyDispensed =
      bill.dispensedMedicineIds.includes(
        medicine.medicineId
      );

    if (
      !bill.paymentReceived ||
      alreadyDispensed ||
      medicine.availableQuantity <
        medicine.quantity
    ) {
      return;
    }

    const description =
      medicine.quantityDescription ??
      `${medicine.quantity} inventory units`;

    const confirmed = window.confirm(
      `Confirm you handed over ${description} ` +
      `of ${medicine.name} to ${bill.patientName}?`
    );

    if (confirmed) {
      onConfirmDispensing(
        bill.submissionId,
        medicine.medicineId
      );
    }
  }

  return (
    <section
      className="assistant-dashboard"
      aria-labelledby="assistant-dashboard-title"
    >
      <div className="assistant-dashboard-heading">
        <div>
          <h2 id="assistant-dashboard-title">
            Assistant Dashboard
          </h2>

          <p>
            Cash collection and pharmacy handover —
            demonstration only.
          </p>
        </div>

        <span className="assistant-demo-label">
          FRONTEND DEMO
        </span>
      </div>

      {/* SUMMARY */}

      <div className="assistant-summary-grid">
        <div className="assistant-summary-tile">
          <span>Awaiting payment</span>
          <strong>{unpaid.length}</strong>
        </div>

        <div className="assistant-summary-tile">
          <span>Paid / settled</span>
          <strong>{paid.length}</strong>
        </div>

        <div className="assistant-summary-tile">
          <span>Cash collected today</span>
          <strong>
            {formatMoney(collected)}
          </strong>
        </div>

        <div className="assistant-summary-tile">
          <span>
            Paid bills needing dispensing
          </span>
          <strong>{pendingDispensing}</strong>
        </div>
      </div>

      {bills.length === 0 ? (
        <p className="assistant-empty">
          No consultations have been submitted today.
        </p>
      ) : (
        <div className="assistant-bill-list">
          {bills.map((bill) => {
            const shortage =
              bill.clinicMedicines.some(
                (medicine) =>
                  !bill.dispensedMedicineIds.includes(
                    medicine.medicineId
                  ) &&
                  medicine.availableQuantity <
                    medicine.quantity
              );

            const allDispensed =
              bill.clinicMedicines.every(
                (medicine) =>
                  bill.dispensedMedicineIds.includes(
                    medicine.medicineId
                  )
              );

            return (
              <article
                className="assistant-bill"
                key={bill.submissionId}
              >
                {/* PATIENT */}

                <div className="assistant-bill-header">
                  <div>
                    <h3>{bill.patientName}</h3>

                    <p>
                      No.{' '}
                      {String(
                        bill.dailyOrderNumber
                      ).padStart(3, '0')}
                      {' · '}
                      {bill.patientId}
                      {' · '}
                      Age {bill.patientAge}
                    </p>

                    {bill.patientPhone && (
                      <p>
                        Phone: {bill.patientPhone}
                      </p>
                    )}
                  </div>

                  <span
                    className={
                      bill.paymentReceived
                        ? 'assistant-status paid'
                        : 'assistant-status pending'
                    }
                  >
                    {bill.feeWaived
                      ? 'Free / no charge'
                      : bill.paymentReceived
                        ? 'Payment confirmed'
                        : 'Awaiting payment'}
                  </span>
                </div>

                {/* FINAL FEE */}

                <div className="assistant-bill-total">
                  <span>
                    Doctor-entered final fee
                  </span>

                  <strong>
                    {formatMoney(
                      bill.finalPatientFee
                    )}
                  </strong>
                </div>

                <div className="assistant-action-row">
                  <button
                    type="button"
                    className="assistant-primary-button"
                    disabled={
                      bill.paymentReceived ||
                      shortage
                    }
                    onClick={() =>
                      confirmPayment(bill)
                    }
                  >
                    {bill.feeWaived
                      ? 'Free / no charge — no cash needed'
                      : bill.paymentReceived
                        ? 'Payment already confirmed'
                        : 'Confirm Cash Received'}
                  </button>
                </div>

                {shortage &&
                  !bill.paymentReceived && (
                    <p
                      className="assistant-safety-note"
                      role="alert"
                    >
                      Insufficient unexpired stock for
                      one or more medicines.
                    </p>
                  )}

                {/* MEDICINE HANDOVER */}

                <div className="assistant-medicine-section">
                  <h4>
                    Clinic medicines to dispense
                  </h4>

                  {bill.clinicMedicines.length === 0 ? (
                    <p>
                      No clinic medicines prescribed.
                    </p>
                  ) : (
                    <div className="assistant-medicine-list">
                      {bill.clinicMedicines.map(
                        (medicine) => {
                          const done =
                            bill.dispensedMedicineIds.includes(
                              medicine.medicineId
                            );

                          return (
                            <label
                              className="assistant-medicine"
                              key={medicine.medicineId}
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                disabled={
                                  !bill.paymentReceived ||
                                  done ||
                                  medicine.availableQuantity <
                                    medicine.quantity
                                }
                                onChange={() =>
                                  confirmDispensing(
                                    bill,
                                    medicine
                                  )
                                }
                              />

                              <span>
                                <strong>
                                  {medicine.name}
                                </strong>

                                {' — Quantity: '}
                                {medicine.quantityDescription ??
                                  `${medicine.quantity} stock units`}

                                {medicine.instructions && (
                                  <small>
                                    Doctor's instructions:{' '}
                                    {medicine.instructions}
                                  </small>
                                )}

                                <small>
                                  Unexpired stock available:{' '}
                                  {medicine.availableQuantity}
                                </small>

                                <small>
                                  {done
                                    ? 'Handed over (demo confirmed)'
                                    : medicine.availableQuantity <
                                        medicine.quantity
                                      ? 'Insufficient usable stock'
                                      : bill.paymentReceived
                                        ? 'Tick after actual handover'
                                        : 'Confirm payment first'}
                                </small>
                              </span>
                            </label>
                          );
                        }
                      )}
                    </div>
                  )}

                  <p className="assistant-dispensing-status">
                    Dispensing:{' '}
                    {allDispensed
                      ? 'Complete'
                      : 'Pending'}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="assistant-safety-note">
        Prototype only. Confirmations are temporary
        browser data, and stock resets on refresh.
        Real payments and dispensing require a
        secure, audited backend.
      </p>
    </section>
  );
}
