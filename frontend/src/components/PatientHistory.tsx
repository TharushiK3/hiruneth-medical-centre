
import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';

import type { Patient } from '../types/Patient';
import type {
  ConsultationHistoryRecord,
} from '../types/History';

import type {
  Medicine,
  DispensingRecord,
} from '../types/Inventory';

import type { CashPayment } from '../types/Finance';
import { quantityLabel } from '../data/pharmacy';

import './PatientHistory.css';

type Props = {
  patients: Patient[];
  consultations: ConsultationHistoryRecord[];
  medicines: Medicine[];
  payments: CashPayment[];
  handovers: DispensingRecord[];
};

function formatMoney(value: number): string {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PatientHistory({
  patients,
  consultations,
  medicines,
  payments,
  handovers,
}: Props) {
  const [query, setQuery] = useState('');

  const [selectedPatientId, setSelectedPatientId] =
    useState('');

  const [expandedVisitId, setExpandedVisitId] =
    useState<string | null>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) return patients;

    return patients.filter(
      (patient) =>
        patient.fullName.toLowerCase().includes(q) ||
        patient.id.toLowerCase().includes(q) ||
        (patient.phone ?? '')
          .toLowerCase()
          .includes(q)
    );
  }, [patients, query]);

  const selectedPatient = patients.find(
    (patient) =>
      patient.id === selectedPatientId
  );

  const visits = consultations
    .filter(
      (item) =>
        item.patientId === selectedPatientId
    )
    .sort(
      (a, b) =>
        b.clinicDate.localeCompare(a.clinicDate) ||
        b.dailyOrderNumber - a.dailyOrderNumber
    );

  function visitCode(
    visit: ConsultationHistoryRecord
  ): string {
    return (
      `HMC-V${visit.clinicDate.replace(/-/g, '')}` +
      `-${String(visit.dailyOrderNumber).padStart(3, '0')}`
    );
  }

  function selectPatient(id: string) {
    setSelectedPatientId(id);
    setExpandedVisitId(null);
  }

  return (
    <section
      className="hmc-history"
      aria-labelledby="hmc-history-title"
    >
      <div className="hmc-history-heading">
        <div>
          <h2 id="hmc-history-title">
            Patient History & Previous Consultations
          </h2>

          <p>
            Doctor workspace preview —
            fictional session data only.
          </p>
        </div>

        <span className="hmc-history-label">
          DOCTOR VIEW · DEMO
        </span>
      </div>

      {/* PATIENT SEARCH */}

      <label htmlFor="history-patient-search">
        Find a patient by name, ID or phone
      </label>

      <input
        id="history-patient-search"
        type="search"
        value={query}
        placeholder="Search demo patient records"
        onChange={(
          event: ChangeEvent<HTMLInputElement>
        ) => setQuery(event.target.value)}
      />

      <div className="hmc-history-layout">
        <div
          className="hmc-history-patient-list"
          aria-label="Patient search results"
        >
          {matches.length === 0 ? (
            <p>No matching patients.</p>
          ) : (
            matches.map((patient) => {
              const count = consultations.filter(
                (visit) =>
                  visit.patientId === patient.id
              ).length;

              return (
                <button
                  key={patient.id}
                  type="button"
                  className={
                    selectedPatientId === patient.id
                      ? 'hmc-history-patient selected'
                      : 'hmc-history-patient'
                  }
                  aria-pressed={
                    selectedPatientId === patient.id
                  }
                  onClick={() =>
                    selectPatient(patient.id)
                  }
                >
                  <strong>{patient.fullName}</strong>

                  <span>
                    {patient.id} · {count} visit
                    {count === 1 ? '' : 's'}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* PATIENT HISTORY DETAILS */}

        <div className="hmc-history-detail">
          {!selectedPatient ? (
            <p className="hmc-history-empty">
              Select a fictional patient to see their
              previous consultations.
            </p>
          ) : (
            <>
              <div className="hmc-history-summary">
                <h3>{selectedPatient.fullName}</h3>

                <p>
                  Patient ID: {selectedPatient.id}
                  {' · '}
                  Age: {selectedPatient.age} years
                </p>

                {selectedPatient.phone && (
                  <p>
                    Phone: {selectedPatient.phone}
                  </p>
                )}

                {selectedPatient.address && (
                  <p>
                    Address: {selectedPatient.address}
                  </p>
                )}

                <strong>
                  Total recorded visits: {visits.length}
                </strong>
              </div>

              {visits.length === 0 ? (
                <p>
                  No consultation has been submitted for
                  this patient during this session.
                </p>
              ) : (
                visits.map((visit) => {
                  const isOpen =
                    expandedVisitId ===
                    visit.submissionId;

                  const payment = payments.find(
                    (item) =>
                      item.submissionId ===
                      visit.submissionId
                  );

                  const doneCount =
                    visit.clinicMedicines.filter(
                      (med) =>
                        handovers.some(
                          (item) =>
                            item.submissionId ===
                              visit.submissionId &&
                            item.medicineId ===
                              med.medicineId
                        )
                    ).length;

                  return (
                    <article
                      className="hmc-history-visit"
                      key={visit.submissionId}
                    >
                      <button
                        type="button"
                        className="hmc-history-visit-trigger"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setExpandedVisitId(
                            isOpen
                              ? null
                              : visit.submissionId
                          )
                        }
                      >
                        <span>
                          <strong>
                            {visit.clinicDate}
                            {' · '}
                            Visit{' '}
                            {String(
                              visit.dailyOrderNumber
                            ).padStart(3, '0')}
                          </strong>

                          <small>
                            {visitCode(visit)}
                          </small>
                        </span>

                        <span>
                          {isOpen
                            ? 'Hide details −'
                            : 'View details +'}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="hmc-history-visit-body">
                          <p>
                            <strong>Clinic date:</strong>{' '}
                            {visit.clinicDate}
                          </p>

                          <p>
                            <strong>
                              Medical history / complaints
                            </strong>
                          </p>

                          <p className="hmc-history-notes">
                            {visit.medicalHistory ||
                              'Not recorded'}
                          </p>

                          <h4>Diagnoses</h4>

                          {visit.diagnoses.length ? (
                            <ul>
                              {visit.diagnoses.map(
                                (diagnosis) => (
                                  <li key={diagnosis}>
                                    {diagnosis}
                                  </li>
                                )
                              )}
                            </ul>
                          ) : (
                            <p>Not recorded</p>
                          )}

                          <p>
                            <strong>
                              Doctor advice
                            </strong>
                          </p>

                          <p className="hmc-history-notes">
                            {visit.doctorAdvice ||
                              'Not recorded'}
                          </p>

                          {/* CLINIC MEDICINES */}

                          <h4>Clinic medicines</h4>

                          {visit.clinicMedicines.length === 0 ? (
                            <p>None</p>
                          ) : (
                            <ul>
                              {visit.clinicMedicines.map(
                                (med) => {
                                  const medicine =
                                    medicines.find(
                                      (item) =>
                                        item.id ===
                                        med.medicineId
                                    );

                                  return (
                                    <li key={med.medicineId}>
                                      <strong>
                                        {medicine?.name ??
                                          med.medicineId}
                                      </strong>

                                      {' · Quantity: '}
                                      {quantityLabel(
                                        med,
                                        medicine?.stockUnit ??
                                          'piece'
                                      )}

                                      {med.instructions && (
                                        <span className="hmc-history-instruction">
                                          Instructions:{' '}
                                          {med.instructions}
                                        </span>
                                      )}
                                    </li>
                                  );
                                }
                              )}
                            </ul>
                          )}

                          {/* OUTSIDE MEDICINES */}

                          <h4>
                            Outside pharmacy prescription
                          </h4>

                          {visit.outsideMedicines.length === 0 ? (
                            <p>None</p>
                          ) : (
                            <ul>
                              {visit.outsideMedicines.map(
                                (med) => (
                                  <li key={med.id}>
                                    <strong>
                                      {med.name}
                                    </strong>

                                    {med.quantity &&
                                      ` — ${med.quantity}`}

                                    <span className="hmc-history-instruction">
                                      {med.instructions}
                                    </span>
                                  </li>
                                )
                              )}
                            </ul>
                          )}

                          {/* BILLING STATUS */}

                          <div className="hmc-history-visit-footer">
                            <p>
                              <strong>
                                Final doctor-entered fee:
                              </strong>{' '}
                              {formatMoney(
                                visit.finalPatientFee
                              )}
                            </p>

                            <p>
                              <strong>Payment:</strong>{' '}
                              {visit.finalPatientFee === 0
                                ? 'Free / no charge'
                                : payment
                                  ? 'Confirmed (demo)'
                                  : 'Pending'}
                            </p>

                            <p>
                              <strong>
                                Clinic medicines handed over:
                              </strong>{' '}
                              {doneCount} /{' '}
                              {visit.clinicMedicines.length}
                            </p>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </>
          )}
        </div>
      </div>

      <p className="hmc-history-warning">
        Demo only. Clinical notes are temporarily
        stored in browser memory and disappear on
        refresh. This screen is not access-controlled.
        Real records must be protected by a secure
        backend with doctor-only permissions.
      </p>
    </section>
  );
}
