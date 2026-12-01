
import { useState } from 'react';

import DashboardCard from './components/DashboardCard';
import PatientRegistrationForm from './components/PatientRegistrationForm';
import ConsultationForm from './components/ConsultationForm';
import AssistantDashboard from './components/AssistantDashboard';
import PharmacyInventory from './components/PharmacyInventory';
import DailyFinances from './components/DailyFinances';
import PatientHistory from './components/PatientHistory';
import ClinicReports from './components/ClinicReports';

import {
  StaffDemoLogin,
  StaffWorkspace,
} from './components/StaffWorkspace';

import type {
  DemoRole,
  WorkspacePage,
} from './components/StaffWorkspace';

import type {
  AssistantBill,
} from './components/AssistantDashboard';

import type { Patient } from './types/Patient';

import type {
  ConsultationSubmission,
} from './types/Consultation';

import type {
  InventoryState,
  StockMovement,
  StockUnit,
} from './types/Inventory';

import type {
  CashCount,
  CashPayment,
  DemoAssistant,
  ExpenseEntry,
  ExpenseEvent,
  ExpenseInput,
  ExpenseReversal,
} from './types/Finance';

import {
  roundLkr,
  summarizeDay,
  validMoney,
} from './types/Finance';

import {
  INITIAL_BATCHES,
  INITIAL_MEDICINES,
  getClinicDate,
  isValidIsoDate,
  planDispensing,
  quantityLabel,
  usableQuantity,
} from './data/pharmacy';

import './App.css';

// ========================================
// TYPES
// ========================================

type DailyCheckIn = {
  patientId: string;
  clinicDate: string;
  orderNumber: number;
};

type SkippedCheckIn = DailyCheckIn & {
  skippedAt: string;
};

type SubmittedConsultation =
  ConsultationSubmission & {
    submissionId: string;
    clinicDate: string;
  };

function formatLkr(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// ========================================
// MAIN APPLICATION
// ========================================

export default function App() {
  // ======================================
  // DEMO STAFF WORKSPACE
  // ======================================

  const [demoRole, setDemoRole] =
    useState<DemoRole | null>(null);

  const [workspacePage, setWorkspacePage] =
    useState<WorkspacePage>('overview');

  // ======================================
  // PATIENT RECORDS
  // ======================================

  const [patients, setPatients] =
    useState<Patient[]>([
      {
        id: 'HMC-P0001',
        fullName: 'Nimal Perera',
        age: 35,
        phone: '0771234567',
        address: 'Gampola',
      },
      {
        id: 'HMC-P0002',
        fullName: 'Kamala Silva',
        age: 48,
        phone: '0712345678',
        address: 'Kandy',
      },
      {
        id: 'HMC-P0003',
        fullName: 'Nimal Fernando',
        age: 29,
        phone: '',
        address: '',
      },
    ]);

  const [dailyCheckIns, setDailyCheckIns] =
    useState<DailyCheckIn[]>([]);

  const [skippedCheckIns, setSkippedCheckIns] =
    useState<SkippedCheckIn[]>([]);

  const [
    submittedConsultations,
    setSubmittedConsultations,
  ] = useState<SubmittedConsultation[]>([]);

  // ======================================
  // PAYMENTS AND CASH DRAWER
  // ======================================

  const [
    paymentConfirmations,
    setPaymentConfirmations,
  ] = useState<CashPayment[]>([]);

  const [activeAssistant, setActiveAssistant] =
    useState<DemoAssistant>('Assistant 1');

  const [expenseEvents, setExpenseEvents] =
    useState<ExpenseEvent[]>([]);

  const [cashCounts, setCashCounts] =
    useState<CashCount[]>([]);

  // ======================================
  // PHARMACY INVENTORY
  // ======================================

  const [inventory, setInventory] =
    useState<InventoryState>({
      medicines: INITIAL_MEDICINES,
      batches: INITIAL_BATCHES,
      movements: [],
      handovers: [],
    });

  // ======================================
  // TODAY'S DATA
  // ======================================

  const clinicDate = getClinicDate();

  const todayCheckIns = dailyCheckIns.filter(
    (item) => item.clinicDate === clinicDate
  );

  const todaySubmitted =
    submittedConsultations.filter(
      (item) => item.clinicDate === clinicDate
    );

  const todayPayments =
    paymentConfirmations.filter(
      (item) => item.clinicDate === clinicDate
    );

  const financeSummary = summarizeDay(
    clinicDate,
    paymentConfirmations,
    expenseEvents,
    cashCounts
  );

  const todayIncome = financeSummary.income;

  const pendingBills = todaySubmitted.filter(
    (bill) =>
      bill.finalPatientFee > 0 &&
      !todayPayments.some(
        (payment) =>
          payment.submissionId === bill.submissionId
      )
  ).length;

  const lowStockCount =
    inventory.medicines.filter(
      (medicine) =>
        medicine.active &&
        usableQuantity(
          medicine.id,
          inventory.batches,
          clinicDate
        ) <= medicine.lowStockThreshold
    ).length;

  // ======================================
  // DOCTOR'S MEDICINE CATALOGUE
  // ======================================

  const clinicCatalogue = inventory.medicines
    .filter((medicine) => medicine.active)
    .map((medicine) => ({
      id: medicine.id,
      name: medicine.name,
      stockUnit: medicine.stockUnit,

      availableQuantity: usableQuantity(
        medicine.id,
        inventory.batches,
        clinicDate
      ),
    }));

  // ======================================
  // ASSISTANT-FACING BILLS
  // ======================================

  const assistantBills: AssistantBill[] =
    todaySubmitted.map((bill) => {
      const patient = patients.find(
        (item) => item.id === bill.patientId
      );

      return {
        submissionId: bill.submissionId,
        patientId: bill.patientId,

        patientName:
          patient?.fullName ?? bill.patientId,

        patientAge:
          patient?.age ?? 0,

        patientPhone:
          patient?.phone,

        dailyOrderNumber:
          bill.dailyOrderNumber,

        finalPatientFee:
          bill.finalPatientFee,

        feeWaived:
          bill.finalPatientFee === 0,

        clinicMedicines:
          bill.clinicMedicines.map((item) => {
            const medicine =
              inventory.medicines.find(
                (med) => med.id === item.medicineId
              );

            return {
              medicineId: item.medicineId,

              name:
                medicine?.name ?? item.medicineId,

              quantity:
                item.quantity,

              quantityDescription: quantityLabel(
                item,
                medicine?.stockUnit ?? 'piece'
              ),

              instructions:
                item.instructions,

              availableQuantity: usableQuantity(
                item.medicineId,
                inventory.batches,
                clinicDate
              ),
            };
          }),

        paymentReceived:
          bill.finalPatientFee === 0 ||
          todayPayments.some(
            (payment) =>
              payment.submissionId ===
              bill.submissionId
          ),

        dispensedMedicineIds:
          inventory.handovers
            .filter(
              (item) =>
                item.submissionId ===
                bill.submissionId
            )
            .map((item) => item.medicineId),
      };
    });

  // ======================================
  // REGISTER NEW PATIENT
  // ======================================

  function registerPatient(
    details: Omit<Patient, 'id'>
  ) {
    setPatients((previous) => {
      const highest = Math.max(
        0,
        ...previous.map((patient) => {
          const match = patient.id.match(
            /^HMC-P(\d+)$/
          );

          return match
            ? Number(match[1])
            : 0;
        })
      );

      return [
        ...previous,
        {
          ...details,

          id: `HMC-P${String(
            highest + 1
          ).padStart(4, '0')}`,
        },
      ];
    });
  }

  // ======================================
  // CHECK IN PATIENT
  // ======================================

  function checkInPatient(patientId: string) {
    if (
      !patients.some(
        (item) => item.id === patientId
      )
    ) {
      return;
    }

    const date = getClinicDate();

    setDailyCheckIns((previous) => {
      const alreadyCheckedIn = previous.some(
        (item) =>
          item.patientId === patientId &&
          item.clinicDate === date
      );

      if (alreadyCheckedIn) {
        return previous;
      }

      const numbers = previous
        .filter(
          (item) => item.clinicDate === date
        )
        .map((item) => item.orderNumber);

      return [
        ...previous,
        {
          patientId,
          clinicDate: date,

          orderNumber:
            Math.max(0, ...numbers) + 1,
        },
      ];
    });
  }

  // ======================================
  // NEXT PATIENT WITHOUT CONSULTATION
  // ======================================

  function skipPatient(patientId: string) {
    const date = getClinicDate();

    const checkIn = dailyCheckIns.find(
      (item) =>
        item.patientId === patientId &&
        item.clinicDate === date
    );

    if (!checkIn) {
      return;
    }

    const alreadySubmitted =
      submittedConsultations.some(
        (item) =>
          item.patientId === patientId &&
          item.clinicDate === date
      );

    if (alreadySubmitted) {
      return;
    }

    setSkippedCheckIns((previous) => {
      const alreadySkipped = previous.some(
        (item) =>
          item.patientId === patientId &&
          item.clinicDate === date
      );

      if (alreadySkipped) {
        return previous;
      }

      return [
        ...previous,
        {
          patientId,
          clinicDate: date,
          orderNumber: checkIn.orderNumber,

          skippedAt:
            new Date().toISOString(),
        },
      ];
    });
  }

  // ======================================
  // SUBMIT DOCTOR CONSULTATION
  // ======================================

  function handleSubmitConsultation(
    consultation: ConsultationSubmission
  ): boolean {
    const date = getClinicDate();

    const checkedIn = dailyCheckIns.some(
      (item) =>
        item.clinicDate === date &&
        item.patientId === consultation.patientId &&
        item.orderNumber ===
          consultation.dailyOrderNumber
    );

    const feeValid =
      Number.isFinite(
        consultation.finalPatientFee
      ) &&
      consultation.finalPatientFee >= 0;

    const duplicate =
      submittedConsultations.some(
        (item) =>
          item.clinicDate === date &&
          item.patientId === consultation.patientId &&
          item.dailyOrderNumber ===
            consultation.dailyOrderNumber
      );

    const stockValid =
      consultation.clinicMedicines.every(
        (item) =>
          inventory.medicines.some(
            (med) =>
              med.id === item.medicineId &&
              med.active
          ) &&
          Number.isSafeInteger(item.quantity) &&
          item.quantity > 0 &&
          usableQuantity(
            item.medicineId,
            inventory.batches,
            date
          ) >= item.quantity
      );

    if (
      !checkedIn ||
      !feeValid ||
      !stockValid
    ) {
      window.alert(
        'Check-in, final fee or clinic medicine stock is invalid. Please review.'
      );

      return false;
    }

    if (duplicate) {
      window.alert(
        'A consultation was already submitted for this patient check-in.'
      );

      return false;
    }

    // Remove skipped status if patient is consulted

    setSkippedCheckIns((previous) =>
      previous.filter(
        (item) =>
          !(
            item.patientId ===
              consultation.patientId &&
            item.clinicDate === date
          )
      )
    );

    // Save consultation

    setSubmittedConsultations((previous) => [
      {
        ...consultation,

        submissionId:
          crypto.randomUUID(),

        clinicDate: date,

        clinicMedicines:
          consultation.clinicMedicines.map(
            (item) => ({ ...item })
          ),

        outsideMedicines:
          consultation.outsideMedicines.map(
            (item) => ({ ...item })
          ),
      },

      ...previous,
    ]);

    window.alert(
      'Demo consultation submitted. Assistant billing is updated.'
    );

    return true;
  }

  // ======================================
  // CONFIRM CASH PAYMENT
  // ======================================

  function confirmCashPayment(
    submissionId: string
  ) {
    const bill = todaySubmitted.find(
      (item) => item.submissionId === submissionId
    );

    if (!bill || bill.finalPatientFee === 0) {
      return;
    }

    const missingStock =
      bill.clinicMedicines.some(
        (item) =>
          usableQuantity(
            item.medicineId,
            inventory.batches,
            clinicDate
          ) < item.quantity
      );

    if (missingStock) {
      window.alert(
        'Insufficient unexpired stock: resolve this before confirming payment.'
      );

      return;
    }

    const confirmedAt =
      new Date().toISOString();

    setPaymentConfirmations((previous) => {
      const alreadyPaid = previous.some(
        (item) =>
          item.submissionId === submissionId
      );

      if (alreadyPaid) {
        return previous;
      }

      return [
        ...previous,
        {
          submissionId,

          clinicDate:
            bill.clinicDate,

          amount:
            bill.finalPatientFee,

          confirmedAt,

          confirmedBy:
            activeAssistant,
        },
      ];
    });
  }

  // ======================================
  // RECORD CASH EXPENSE
  // ======================================

  function recordCashExpense(
    input: ExpenseInput
  ) {
    const description =
      input.description.trim();

    const today = getClinicDate();

    const current = summarizeDay(
      today,
      paymentConfirmations,
      expenseEvents,
      cashCounts
    );

    if (
      !description ||
      !validMoney(input.amount) ||
      input.amount > current.expected
    ) {
      window.alert(
        'Expense is invalid or exceeds expected drawer cash.'
      );

      return;
    }

    const record: ExpenseEntry = {
      id: crypto.randomUUID(),

      kind: 'expense',

      clinicDate: today,

      category:
        input.category,

      description,

      amount:
        roundLkr(input.amount),

      recordedBy:
        activeAssistant,

      createdAt:
        new Date().toISOString(),
    };

    setExpenseEvents((previous) => [
      ...previous,
      record,
    ]);
  }

  // ======================================
  // REVERSE CASH EXPENSE
  // ======================================

  function reverseCashExpense(
    expenseId: string,
    reason: string
  ) {
    const today = getClinicDate();

    const original = expenseEvents.find(
      (event) =>
        event.id === expenseId &&
        event.kind === 'expense' &&
        event.clinicDate === today
    );

    if (
      !original ||
      !reason.trim() ||
      expenseEvents.some(
        (event) =>
          event.kind === 'expense_reversal' &&
          event.originalExpenseId === expenseId
      )
    ) {
      return;
    }

    const record: ExpenseReversal = {
      id: crypto.randomUUID(),

      kind: 'expense_reversal',

      clinicDate: today,

      originalExpenseId:
        expenseId,

      amount:
        original.amount,

      reason:
        reason.trim(),

      recordedBy:
        activeAssistant,

      createdAt:
        new Date().toISOString(),
    };

    setExpenseEvents((previous) => {
      const alreadyReversed = previous.some(
        (event) =>
          event.kind === 'expense_reversal' &&
          event.originalExpenseId === expenseId
      );

      if (alreadyReversed) {
        return previous;
      }

      return [
        ...previous,
        record,
      ];
    });
  }

  // ======================================
  // PHYSICAL CASH COUNT
  // ======================================

  function recordCashCount(
    actualAmount: number
  ) {
    if (!validMoney(actualAmount, true)) {
      return;
    }

    const record: CashCount = {
      id: crypto.randomUUID(),

      clinicDate: getClinicDate(),

      actualAmount:
        roundLkr(actualAmount),

      countedBy:
        activeAssistant,

      countedAt:
        new Date().toISOString(),
    };

    setCashCounts((previous) => [
      ...previous,
      record,
    ]);
  }

  // ======================================
  // MEDICINE DISPENSING
  // ======================================

  function confirmMedicineHandover(
    submissionId: string,
    medicineId: string
  ) {
    const bill = todaySubmitted.find(
      (item) => item.submissionId === submissionId
    );

    const item = bill?.clinicMedicines.find(
      (med) => med.medicineId === medicineId
    );

    const paid =
      bill?.finalPatientFee === 0 ||
      todayPayments.some(
        (payment) =>
          payment.submissionId === submissionId
      );

    if (!bill || !item || !paid) {
      return;
    }

    const date = getClinicDate();

    const confirmedAt =
      new Date().toISOString();

    setInventory((previous) => {
      const alreadyDispensed =
        previous.handovers.some(
          (handover) =>
            handover.submissionId === submissionId &&
            handover.medicineId === medicineId
        );

      if (alreadyDispensed) {
        return previous;
      }

      const allocations = planDispensing(
        medicineId,
        item.quantity,
        previous.batches,
        date
      );

      if (!allocations) {
        return previous;
      }

      const takenByBatch = new Map(
        allocations.map((allocation) => [
          allocation.batchId,
          allocation.quantity,
        ])
      );

      const updatedBatches =
        previous.batches.map((batch) => ({
          ...batch,

          remainingQuantity:
            batch.remainingQuantity -
            (takenByBatch.get(batch.id) ?? 0),
        }));

      const movements: StockMovement[] =
        allocations.map((allocation) => ({
          id:
            `DISP-${submissionId}-${medicineId}-${allocation.batchId}`,

          batchId:
            allocation.batchId,

          medicineId,

          type: 'dispense',

          quantity:
            allocation.quantity,

          clinicDate: date,

          createdAt:
            confirmedAt,

          submissionId,
        }));

      return {
        ...previous,

        batches:
          updatedBatches,

        movements: [
          ...previous.movements,
          ...movements,
        ],

        handovers: [
          ...previous.handovers,
          {
            submissionId,
            medicineId,
            quantity: item.quantity,
            confirmedAt,
          },
        ],
      };
    });
  }

  // ======================================
  // ADD OR EDIT MEDICINE
  // ======================================

  function saveMedicine(
    medicineId: string | null,
    name: string,
    threshold: number,
    stockUnit: StockUnit
  ) {
    if (
      !name.trim() ||
      !Number.isSafeInteger(threshold) ||
      threshold < 0
    ) {
      return;
    }

    const newMedicineId =
      `MED-${crypto.randomUUID()}`;

    setInventory((previous) => {
      const duplicate =
        previous.medicines.some(
          (item) =>
            item.name.toLowerCase() ===
              name.toLowerCase() &&
            item.id !== medicineId
        );

      if (duplicate) {
        return previous;
      }

      if (medicineId) {
        return {
          ...previous,

          medicines:
            previous.medicines.map((item) =>
              item.id === medicineId
                ? {
                    ...item,
                    name,
                    lowStockThreshold:
                      threshold,
                  }
                : item
            ),
        };
      }

      return {
        ...previous,

        medicines: [
          ...previous.medicines,
          {
            id: newMedicineId,
            name,

            lowStockThreshold:
              threshold,

            stockUnit,
            active: true,
          },
        ],
      };
    });
  }

  // ======================================
  // RECEIVE NEW PHARMACY STOCK
  // ======================================

  function receiveStock(
    medicineId: string,
    batchNumber: string,
    expiryDate: string,
    quantity: number
  ) {
    const date = getClinicDate();

    const validMedicine =
      inventory.medicines.some(
        (med) =>
          med.id === medicineId &&
          med.active
      );

    if (
      !validMedicine ||
      !batchNumber.trim() ||
      !isValidIsoDate(expiryDate) ||
      expiryDate < date ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      return;
    }

    const now =
      new Date().toISOString();

    const batchId =
      crypto.randomUUID();

    const movementId =
      crypto.randomUUID();

    setInventory((previous) => {
      const duplicate =
        previous.batches.some(
          (batch) =>
            batch.medicineId === medicineId &&
            batch.batchNumber.toLowerCase() ===
              batchNumber.trim().toLowerCase()
        );

      if (duplicate) {
        return previous;
      }

      return {
        ...previous,

        batches: [
          ...previous.batches,
          {
            id: batchId,
            medicineId,

            batchNumber:
              batchNumber.trim(),

            expiryDate,

            receivedQuantity:
              quantity,

            remainingQuantity:
              quantity,
          },
        ],

        movements: [
          ...previous.movements,
          {
            id: movementId,
            medicineId,
            batchId,

            type: 'receipt',

            quantity,
            clinicDate: date,

            createdAt: now,
          },
        ],
      };
    });
  }

  // ======================================
  // CHOOSE DEMO STAFF WORKSPACE
  // ======================================

 function chooseDemoRole(role: DemoRole) {
  setDemoRole(role);

  setWorkspacePage(
    role === 'doctor' ? 'overview' : 'billing'
  );

  if (role !== 'doctor') {
    setActiveAssistant(role);
  }
}

  // ======================================
  // INITIAL DEMO WORKSPACE SELECTION
  // ======================================

  if (demoRole === null) {
    return (
      <StaffDemoLogin
        onChoose={chooseDemoRole}
      />
    );
  }

  // ======================================
  // WEBSITE
  // ======================================

  return (
    <StaffWorkspace
      role={demoRole}
      page={workspacePage}
      onNavigate={setWorkspacePage}
      onSwitchRole={() =>
        setDemoRole(null)
      }
    >
      {/* ==================================
          DOCTOR DASHBOARD
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'overview' && (
          <section className="hmc-doctor-overview">
            <h2>Today's Overview</h2>

            <div className="dashboard-grid">
              <DashboardCard
                title="Today's Patients"
                value={String(todayCheckIns.length)}
                description="Fictional check-ins today"
              />

              <DashboardCard
                title="Today's Income"
                value={formatLkr(todayIncome)}
                description="Confirmed demo cash payments"
              />

              <DashboardCard
                title="Pending Bills"
                value={String(pendingBills)}
                description="Excludes free consultations"
              />

              <DashboardCard
                title="Low Stock Medicines"
                value={String(lowStockCount)}
                description="Below threshold or no usable stock"
              />
            </div>

            <h3>Today's Submitted Consultations</h3>

            {todaySubmitted.length === 0 ? (
              <p>No demo consultations submitted today.</p>
            ) : (
              <div className="hmc-overview-list">
                {todaySubmitted.map((record) => {
                  const patient = patients.find(
                    (item) =>
                      item.id === record.patientId
                  );

                  const paid = todayPayments.some(
                    (payment) =>
                      payment.submissionId ===
                      record.submissionId
                  );

                  return (
                    <article
                      className="submitted-bill-card"
                      key={record.submissionId}
                    >
                      <h3>
                        {patient?.fullName ??
                          record.patientId}
                      </h3>

                      <p>
                        Queue number:{' '}
                        {String(
                          record.dailyOrderNumber
                        ).padStart(3, '0')}
                      </p>

                      <p>
                        Final fee:{' '}
                        {formatLkr(
                          record.finalPatientFee
                        )}
                      </p>

                      <p>
                        {record.finalPatientFee === 0
                          ? 'Free / no charge'
                          : paid
                            ? 'Cash received'
                            : 'Awaiting payment'}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

      {/* ==================================
          DOCTOR - PATIENT REGISTRATION
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'patients' && (
          <PatientRegistrationForm
            onRegister={registerPatient}
          />
        )}

      {/* ==================================
          DOCTOR - CONSULTATION
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'consultation' && (
          <ConsultationForm
            patients={patients}
            todayCheckIns={todayCheckIns}
            clinicCatalogue={clinicCatalogue}
            onCheckIn={checkInPatient}
            onSubmitConsultation={
              handleSubmitConsultation
            }
            onSkipPatient={skipPatient}
          />
        )}

      {/* ==================================
          DOCTOR - PATIENT HISTORY
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'history' && (
          <PatientHistory
            patients={patients}
            consultations={submittedConsultations}
            medicines={inventory.medicines}
            payments={paymentConfirmations}
            handovers={inventory.handovers}
          />
        )}

      {/* ==================================
          DOCTOR - PHARMACY INVENTORY
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'inventory' && (
          <PharmacyInventory
            medicines={inventory.medicines}
            batches={inventory.batches}
            movements={inventory.movements}
            clinicDate={clinicDate}
            onSaveMedicine={saveMedicine}
            onReceiveStock={receiveStock}
          />
        )}

      {/* ==================================
          DOCTOR - CLINIC REPORTS
      ================================== */}

      {demoRole === 'doctor' &&
        workspacePage === 'reports' && (
          <ClinicReports
            clinicDate={clinicDate}

            checkIns={dailyCheckIns.map(
              (item) => ({
                clinicDate: item.clinicDate,
              })
            )}

            skippedVisits={skippedCheckIns}

            consultations={submittedConsultations.map(
              (item) => ({
                submissionId: item.submissionId,
                clinicDate: item.clinicDate,
                finalPatientFee:
                  item.finalPatientFee,
              })
            )}

            payments={paymentConfirmations}
            expenseEvents={expenseEvents}
            cashCounts={cashCounts}

            medicines={inventory.medicines}
            batches={inventory.batches}
            movements={inventory.movements}
          />
        )}

      

      {/* ASSISTANTS - BILLING */}

{demoRole !== 'doctor' &&
  workspacePage === 'billing' && (
    <AssistantDashboard
      bills={assistantBills}
      onConfirmPayment={confirmCashPayment}
      onConfirmDispensing={
        confirmMedicineHandover
      }
    />
  )}

      {/* ==================================
          ASSISTANTS - BILLING
      ================================== */}

      {demoRole !== 'doctor' &&
        workspacePage === 'billing' && (
          <AssistantDashboard
            bills={assistantBills}
            onConfirmPayment={confirmCashPayment}
            onConfirmDispensing={
              confirmMedicineHandover
            }
          />
        )}

      {/* ==================================
          ASSISTANTS - DAILY FINANCES
      ================================== */}

      {demoRole !== 'doctor' &&
        workspacePage === 'finances' && (
          <DailyFinances
            clinicDate={clinicDate}
            assistant={activeAssistant}

            onAssistantChange={(assistant) => {
              setActiveAssistant(assistant);
              setDemoRole(assistant);
            }}

            payments={paymentConfirmations}
            expenseEvents={expenseEvents}
            cashCounts={cashCounts}

            onAddExpense={recordCashExpense}
            onReverseExpense={reverseCashExpense}
            onCountCash={recordCashCount}
          />
        )}
    </StaffWorkspace>
  );
}
