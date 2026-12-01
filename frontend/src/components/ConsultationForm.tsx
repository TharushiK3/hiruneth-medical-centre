
import { useState } from 'react';
import type { Patient } from '../types/Patient';
import type {
  ClinicPrescriptionItem,
  ClinicQuantityUnit,
  ConsultationSubmission,
  OutsidePrescriptionItem,
} from '../types/Consultation';
import type { StockUnit } from '../types/Inventory';
import {
  quantityLabel,
  quantityOptions,
  toStockUnits,
} from '../data/pharmacy';
import OutsidePrescriptionPrint from './OutsidePrescriptionPrint';

const complaintTerms = [
  'Headache',
  'Stomachache',
  'Backache',
  'Earache',
  'Fever',
  'Cough',
  'Dizziness',
  'Nausea',
  'Migraine',
  'Asthma',
  'Diabetes',
  'High blood pressure',
  'Sore throat',
  'Vomiting',
  'Fatigue',
];

const diagnosisTerms = [
  'Migraine',
  'Gastritis',
  'Viral infection',
  'Upper respiratory tract infection',
  'Allergic rhinitis',
  'Tension-type headache',
  'Otitis media',
  'Hypertension',
  'Common cold',
  'Acute gastroenteritis',
];

type ClinicOption = {
  id: string;
  name: string;
  stockUnit: StockUnit;
  availableQuantity: number;
};

type Props = {
  patients: Patient[];
  todayCheckIns: {
    patientId: string;
    orderNumber: number;
  }[];
  clinicCatalogue: ClinicOption[];
  onCheckIn: (id: string) => void;
  onSubmitConsultation: (
    submission: ConsultationSubmission
  ) => boolean | void;
  onSkipPatient?: (id: string) => void;
};

function suggestions(
  value: string,
  options: string[]
): string[] {
  const query = value.trim().toLowerCase();

  return query
    ? options
        .filter((term) =>
          term.toLowerCase().includes(query)
        )
        .slice(0, 6)
    : [];
}

export default function ConsultationForm({
  patients,
  todayCheckIns,
  clinicCatalogue,
  onCheckIn,
  onSubmitConsultation,
  onSkipPatient,
}: Props) {
  const [search, setSearch] = useState('');
  const [patientId, setPatientId] =
    useState<string | null>(null);

  const [medicalHistory, setMedicalHistory] =
    useState('');

  const [diagnosisInput, setDiagnosisInput] =
    useState('');

  const [diagnoses, setDiagnoses] =
    useState<string[]>([]);

  const [doctorAdvice, setDoctorAdvice] =
    useState('');

  const [finalFee, setFinalFee] = useState('');

  // CLINIC MEDICINES

  const [clinicId, setClinicId] = useState('');

  const [enteredQuantity, setEnteredQuantity] =
    useState('');

  const [enteredUnit, setEnteredUnit] =
    useState<ClinicQuantityUnit>('tablet');

  const [packSize, setPackSize] = useState('');

  const [clinicInstructions, setClinicInstructions] =
    useState('');

  const [clinicMedicines, setClinicMedicines] =
    useState<ClinicPrescriptionItem[]>([]);

  // OUTSIDE PHARMACY

  const [outsideChoice, setOutsideChoice] =
    useState<'none' | 'yes'>('none');

  const [outsideName, setOutsideName] =
    useState('');

  const [outsideQuantity, setOutsideQuantity] =
    useState('');

  const [outsideInstructions, setOutsideInstructions] =
    useState('');

  const [outsideMedicines, setOutsideMedicines] =
    useState<OutsidePrescriptionItem[]>([]);

  // SELECTED PATIENT

  const patient = patients.find(
    (item) => item.id === patientId
  );

  const checkIn = todayCheckIns.find(
    (item) => item.patientId === patientId
  );

  const q = search.trim().toLowerCase();

  const matches = q
    ? patients
        .filter(
          (item) =>
            item.fullName.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q) ||
            (item.phone ?? '')
              .toLowerCase()
              .includes(q)
        )
        .slice(0, 8)
    : [];

  // STOCK QUANTITY CONVERSION

  const selectedMedicine = clinicCatalogue.find(
    (med) => med.id === clinicId
  );

  const stockQuantity = selectedMedicine
    ? toStockUnits(
        selectedMedicine.stockUnit,
        enteredUnit,
        Number(enteredQuantity),
        enteredUnit === 'pack' ||
          enteredUnit === 'strip'
          ? Number(packSize)
          : undefined
      )
    : null;

  const hasEnough =
    selectedMedicine &&
    stockQuantity !== null &&
    stockQuantity <= selectedMedicine.availableQuantity;

  const alreadyAdded = clinicMedicines.some(
    (item) => item.medicineId === clinicId
  );

  // FINAL FEE VALIDATION

  const fee = Number(finalFee);

  const feeValid =
    finalFee.trim() !== '' &&
    Number.isFinite(fee) &&
    fee >= 0 &&
    Number.isSafeInteger(Math.round(fee * 100)) &&
    Math.abs(
      fee * 100 - Math.round(fee * 100)
    ) < 0.000001;

  // RESET FORM

  function resetForm() {
    setMedicalHistory('');
    setDiagnosisInput('');
    setDiagnoses([]);
    setDoctorAdvice('');
    setFinalFee('');

    setClinicId('');
    setEnteredQuantity('');
    setEnteredUnit('tablet');
    setPackSize('');
    setClinicInstructions('');
    setClinicMedicines([]);

    setOutsideChoice('none');
    setOutsideMedicines([]);
    setOutsideName('');
    setOutsideQuantity('');
    setOutsideInstructions('');
  }

  function nextPatient() {
    setSearch('');
    setPatientId(null);
    resetForm();
  }

  // SKIP WITHOUT CREATING A CONSULTATION

  function skipPatient() {
    if (!patient) return;

    if (
      !window.confirm(
        `Move past ${patient.fullName} WITHOUT ` +
        `saving a consultation or bill? ` +
        `Any unsaved notes will be discarded. ` +
        `The reception check-in remains.`
      )
    ) {
      return;
    }

    if (checkIn) {
      onSkipPatient?.(patient.id);
    }

    nextPatient();
  }

  // MULTIPLE DIAGNOSES

  function addDiagnosis() {
    const value = diagnosisInput.trim();

    if (!value) return;

    if (
      diagnoses.some(
        (d) =>
          d.toLowerCase() === value.toLowerCase()
      )
    ) {
      setDiagnosisInput('');
      return;
    }

    setDiagnoses((previous) => [
      ...previous,
      value,
    ]);

    setDiagnosisInput('');
  }

  // CLINIC PHARMACY

  function addClinicMedicine() {
    if (
      !selectedMedicine ||
      stockQuantity === null ||
      !hasEnough ||
      alreadyAdded
    ) {
      return;
    }

    setClinicMedicines((previous) => [
      ...previous,
      {
        medicineId: selectedMedicine.id,
        quantity: stockQuantity,
        enteredQuantity: Number(enteredQuantity),
        enteredUnit,

        ...(
          enteredUnit === 'pack' ||
          enteredUnit === 'strip'
            ? {
                unitsPerPack: Number(packSize),
              }
            : {}
        ),

        instructions: clinicInstructions.trim(),
      },
    ]);

    setClinicId('');
    setEnteredQuantity('');
    setPackSize('');
    setClinicInstructions('');
  }

  // OUTSIDE PHARMACY

  function addOutsideMedicine() {
    if (
      !outsideName.trim() ||
      !outsideInstructions.trim()
    ) {
      return;
    }

    setOutsideMedicines((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        name: outsideName.trim(),
        quantity: outsideQuantity.trim(),
        instructions: outsideInstructions.trim(),
      },
    ]);

    setOutsideName('');
    setOutsideQuantity('');
    setOutsideInstructions('');
  }

  // SUBMIT CONSULTATION

  function submitConsultation() {
    if (!patient || !checkIn || !feeValid) {
      return;
    }

    if (diagnosisInput.trim()) {
      window.alert(
        'Click Add Diagnosis first, or clear the unfinished diagnosis.'
      );
      return;
    }

    if (
      outsideName.trim() ||
      outsideInstructions.trim() ||
      outsideQuantity.trim()
    ) {
      window.alert(
        'Click Add Outside Medicine first, or clear the unfinished entry.'
      );
      return;
    }

    if (clinicId && clinicId !== 'none') {
      window.alert(
        'Click Add Clinic Medicine first, or clear the unfinished entry.'
      );
      return;
    }

    const feeLabel =
      fee === 0
        ? 'FREE / NO CHARGE'
        : `Rs. ${fee.toFixed(2)}`;

    if (
      !window.confirm(
        `Submit consultation for ${patient.fullName} ` +
        `with final fee ${feeLabel}?`
      )
    ) {
      return;
    }

    const success = onSubmitConsultation({
      patientId: patient.id,
      dailyOrderNumber: checkIn.orderNumber,

      medicalHistory: medicalHistory.trim(),

      diagnoses: [...diagnoses],

      diagnosis: diagnoses.join('; '),

      doctorAdvice: doctorAdvice.trim(),

      clinicMedicines: clinicMedicines.map(
        (med) => ({ ...med })
      ),

      outsideMedicines: outsideMedicines.map(
        (med) => ({ ...med })
      ),

      finalPatientFee: fee,
    });

    if (success !== false) {
      nextPatient();
    }
  }

  return (
    <section
      className="consultation-form"
      aria-labelledby="consultation-title"
    >
      <h2 id="consultation-title">
        Doctor Consultation (Demo)
      </h2>

      <p className="muted">
        Fictional data only. A checked-in patient
        can be skipped without creating a clinical record.
      </p>

      {/* PATIENT SEARCH */}

      <div className="form-section">
        <h3>1. Find Patient</h3>

        <label htmlFor="patient-search">
          Name, phone or permanent patient ID
        </label>

        <input
          id="patient-search"
          value={search}
          placeholder="Search fictional patient"
          onChange={(event) => {
            setSearch(event.target.value);
            setPatientId(null);
            resetForm();
          }}
        />

        {!patient && matches.length > 0 && (
          <div className="patient-search-results">
            {matches.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setPatientId(item.id);
                  setSearch(item.fullName);
                  resetForm();
                }}
              >
                <strong>{item.fullName}</strong>
                <span>
                  {item.id} · Age {item.age}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {patient && (
        <>
          {/* PATIENT DETAILS */}

          <div className="form-section patient-info">
            <h3>Patient Details</h3>

            <p>
              <strong>{patient.fullName}</strong>
              {' · '}
              {patient.id}
              {' · '}
              Age {patient.age}
            </p>

            {patient.phone && (
              <p>Phone: {patient.phone}</p>
            )}

            <p>
              Today's number:{' '}
              {checkIn
                ? String(checkIn.orderNumber).padStart(3, '0')
                : 'Not checked in'}
            </p>

            {!checkIn && (
              <button
                className="primary-button"
                type="button"
                onClick={() => onCheckIn(patient.id)}
              >
                Check In Patient
              </button>
            )}

            {checkIn && (
              <p className="success-text">
                Patient checked in
              </p>
            )}

            <button
              type="button"
              className="danger-button"
              onClick={skipPatient}
            >
              Next Patient — No Consultation
            </button>

            <p className="muted">
              This clears the form without saving a
              consultation or bill. The reception
              check-in remains.
            </p>
          </div>

          {/* MEDICAL NOTES */}

          <div className="form-section medical-notes">
            <h3>2. Medical Notes & Diagnoses</h3>

            <label htmlFor="medical-history">
              Medical History / Patient Complaints
            </label>

            <textarea
              id="medical-history"
              rows={3}
              value={medicalHistory}
              onChange={(event) =>
                setMedicalHistory(event.target.value)
              }
            />

            {suggestions(
              medicalHistory.match(/[a-zA-Z]+$/)?.[0] ?? '',
              complaintTerms
            ).map((term) => (
              <button
                type="button"
                key={term}
                onClick={() =>
                  setMedicalHistory((prev) =>
                    prev.replace(/[a-zA-Z]+$/, term)
                  )
                }
              >
                {term}
              </button>
            ))}

            <label htmlFor="diagnosis">
              Add diagnosis (one at a time)
            </label>

            <input
              id="diagnosis"
              value={diagnosisInput}
              placeholder="Type a diagnosis and click Add"
              onChange={(event) =>
                setDiagnosisInput(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addDiagnosis();
                }
              }}
            />

            <div className="medical-suggestions">
              {suggestions(
                diagnosisInput,
                diagnosisTerms
              ).map((term) => (
                <button
                  type="button"
                  key={term}
                  onClick={() =>
                    setDiagnosisInput(term)
                  }
                >
                  {term}
                </button>
              ))}
            </div>

            <button
              className="primary-button"
              type="button"
              disabled={!diagnosisInput.trim()}
              onClick={addDiagnosis}
            >
              Add Diagnosis
            </button>

            {diagnoses.length > 0 && (
              <ul>
                {diagnoses.map((term) => (
                  <li key={term}>
                    {term}{' '}
                    <button
                      type="button"
                      onClick={() =>
                        setDiagnoses((prev) =>
                          prev.filter(
                            (value) => value !== term
                          )
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <label htmlFor="doctor-advice">
              Doctor's Advice (Optional)
            </label>

            <textarea
              id="doctor-advice"
              rows={3}
              value={doctorAdvice}
              onChange={(event) =>
                setDoctorAdvice(event.target.value)
              }
            />

            <p className="muted">
              Suggestions are typing aids. The clinician
              must verify every diagnosis.
            </p>
          </div>

          {/* CLINIC MEDICINES */}

          <div className="form-section clinic-medicines">
            <h3>3. Clinic Pharmacy Medicines</h3>

            <label htmlFor="clinic-medicine">
              Medicine
            </label>

            <select
              id="clinic-medicine"
              value={clinicId}
              onChange={(event) => {
                const id = event.target.value;

                setClinicId(id);
                setEnteredQuantity('');
                setPackSize('');
                setClinicInstructions('');

                setEnteredUnit(
                  clinicCatalogue.find(
                    (med) => med.id === id
                  )?.stockUnit ?? 'tablet'
                );

                if (id === 'none') {
                  setClinicMedicines([]);
                }
              }}
            >
              <option value="">
                Select medicine
              </option>

              <option value="none">
                None — no clinic medicines
              </option>

              {clinicCatalogue.map((med) => (
                <option
                  key={med.id}
                  value={med.id}
                  disabled={med.availableQuantity === 0}
                >
                  {med.name} — {med.availableQuantity}{' '}
                  {med.stockUnit} available
                </option>
              ))}
            </select>

            {selectedMedicine && (
              <>
                <label htmlFor="clinic-quantity">
                  Quantity
                </label>

                <input
                  id="clinic-quantity"
                  type="number"
                  min="1"
                  step="1"
                  value={enteredQuantity}
                  onChange={(event) =>
                    setEnteredQuantity(event.target.value)
                  }
                />

                <label htmlFor="clinic-unit">
                  Unit
                </label>

                <select
                  id="clinic-unit"
                  value={enteredUnit}
                  onChange={(event) => {
                    setEnteredUnit(
                      event.target.value as ClinicQuantityUnit
                    );
                    setPackSize('');
                  }}
                >
                  {quantityOptions(
                    selectedMedicine.stockUnit
                  ).map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>

                {(enteredUnit === 'pack' ||
                  enteredUnit === 'strip') && (
                  <>
                    <label htmlFor="clinic-pack-size">
                      How many {selectedMedicine.stockUnit}
                      (s) inside ONE {enteredUnit}?
                    </label>

                    <input
                      id="clinic-pack-size"
                      type="number"
                      min="1"
                      step="1"
                      value={packSize}
                      placeholder="e.g. 2"
                      onChange={(event) =>
                        setPackSize(event.target.value)
                      }
                    />
                  </>
                )}

                <label htmlFor="clinic-instructions">
                  Doctor's Instructions (Optional)
                </label>

                <textarea
                  id="clinic-instructions"
                  rows={2}
                  value={clinicInstructions}
                  onChange={(event) =>
                    setClinicInstructions(event.target.value)
                  }
                />

                {stockQuantity !== null && (
                  <p>
                    Will deduct{' '}
                    <strong>
                      {stockQuantity}{' '}
                      {selectedMedicine.stockUnit}(s)
                    </strong>{' '}
                    after dispensing is confirmed.
                  </p>
                )}

                {!hasEnough && enteredQuantity && (
                  <p>
                    Enter a valid quantity with sufficient
                    usable stock.
                  </p>
                )}

                <button
                  className="primary-button"
                  type="button"
                  disabled={!hasEnough || alreadyAdded}
                  onClick={addClinicMedicine}
                >
                  Add Clinic Medicine
                </button>
              </>
            )}

            {clinicMedicines.length > 0 && (
              <ul>
                {clinicMedicines.map((med) => {
                  const stockUnit =
                    clinicCatalogue.find(
                      (item) =>
                        item.id === med.medicineId
                    )?.stockUnit ?? 'piece';

                  return (
                    <li key={med.medicineId}>
                      <strong>
                        {clinicCatalogue.find(
                          (item) =>
                            item.id === med.medicineId
                        )?.name ?? med.medicineId}
                      </strong>

                      {' — '}
                      {quantityLabel(med, stockUnit)}

                      {med.instructions && (
                        <span className="preserve-lines">
                          {' · '}
                          {med.instructions}
                        </span>
                      )}

                      {' '}
                      <button
                        type="button"
                        onClick={() =>
                          setClinicMedicines((prev) =>
                            prev.filter(
                              (item) =>
                                item.medicineId !==
                                med.medicineId
                            )
                          )
                        }
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* OUTSIDE PHARMACY */}

          <div className="form-section outside-pharmacy-medicines">
            <h3>4. Outside Pharmacy Prescription</h3>

            <label htmlFor="outside-choice">
              Outside medicines?
            </label>

            <select
              id="outside-choice"
              value={outsideChoice}
              onChange={(event) => {
                const value =
                  event.target.value as 'none' | 'yes';

                setOutsideChoice(value);

                if (value === 'none') {
                  setOutsideMedicines([]);
                  setOutsideName('');
                  setOutsideQuantity('');
                  setOutsideInstructions('');
                }
              }}
            >
              <option value="none">
                None — no outside medicines
              </option>

              <option value="yes">
                Add outside medicines
              </option>
            </select>

            {outsideChoice === 'yes' && (
              <>
                <label htmlFor="outside-name">
                  Medicine Name
                </label>

                <input
                  id="outside-name"
                  value={outsideName}
                  onChange={(event) =>
                    setOutsideName(event.target.value)
                  }
                />

                <label htmlFor="outside-quantity">
                  Quantity (Optional)
                </label>

                <input
                  id="outside-quantity"
                  value={outsideQuantity}
                  placeholder="e.g. 1 bottle"
                  onChange={(event) =>
                    setOutsideQuantity(event.target.value)
                  }
                />

                <label htmlFor="outside-instructions">
                  Instructions (Dosage + Frequency + Duration)
                </label>

                <textarea
                  id="outside-instructions"
                  rows={3}
                  value={outsideInstructions}
                  placeholder="Enter full directions in one field"
                  onChange={(event) =>
                    setOutsideInstructions(event.target.value)
                  }
                />

                <button
                  className="primary-button"
                  type="button"
                  disabled={
                    !outsideName.trim() ||
                    !outsideInstructions.trim()
                  }
                  onClick={addOutsideMedicine}
                >
                  Add Outside Medicine
                </button>

                {outsideMedicines.length > 0 && (
                  <ul>
                    {outsideMedicines.map((med) => (
                      <li key={med.id}>
                        <strong>{med.name}</strong>

                        {med.quantity &&
                          ` — ${med.quantity}`}

                        <p className="preserve-lines">
                          {med.instructions}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setOutsideMedicines((prev) =>
                              prev.filter(
                                (item) => item.id !== med.id
                              )
                            )
                          }
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>

          {outsideMedicines.length > 0 && (
            <OutsidePrescriptionPrint
              patientName={patient.fullName}
              patientAge={patient.age}
              medicines={outsideMedicines}
            />
          )}

          {/* FINAL FEE */}

          <div className="form-section consultation-fee">
            <h3>5. Final Patient Fee</h3>

            <p>
              One doctor-entered total. Enter{' '}
              <strong>0</strong> for a free consultation.
              No separate medicine prices are calculated.
            </p>

            <label htmlFor="final-fee">
              Final Patient Fee (LKR)
            </label>

            <input
              id="final-fee"
              type="number"
              min="0"
              step="0.01"
              value={finalFee}
              onChange={(event) =>
                setFinalFee(event.target.value)
              }
            />

            {feeValid && fee === 0 && (
              <p className="success-text">
                FREE / NO CHARGE — this consultation
                will be saved without a cash receipt.
              </p>
            )}
          </div>

          {/* SUBMISSION */}

          <div className="form-section consultation-submission">
            <h3>6. Complete Consultation</h3>

            <p>
              Patient: <strong>{patient.fullName}</strong>
              {' · '}Diagnoses: {diagnoses.length}
              {' · '}Clinic medicines: {clinicMedicines.length}
            </p>

            <p>
              Final fee:{' '}
              {feeValid
                ? `Rs. ${fee.toFixed(2)}`
                : 'Not entered'}
            </p>

            {!checkIn && (
              <p>
                Check in the patient before submitting.
              </p>
            )}

            <button
              className="primary-button"
              type="button"
              disabled={!checkIn || !feeValid}
              onClick={submitConsultation}
            >
              Submit Consultation & Next Patient
            </button>

            <p className="muted">
              Submission saves a demo clinical visit.
              The separate Next Patient action creates
              no clinical consultation record.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
