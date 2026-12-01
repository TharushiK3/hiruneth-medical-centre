
import { useState } from 'react';
import type { ChangeEvent } from 'react';

import {
  DEMO_ASSISTANTS,
  OPENING_FLOAT_LKR,
  summarizeDay,
} from '../types/Finance';

import type {
  CashCount,
  CashPayment,
  ExpenseEvent,
} from '../types/Finance';

import type {
  Medicine,
  StockBatch,
  StockMovement,
} from '../types/Inventory';

import { usableQuantity } from '../data/pharmacy';
import './ClinicReports.css';

type CheckInSummary = {
  clinicDate: string;
};

type ConsultationSummary = {
  submissionId: string;
  clinicDate: string;
  finalPatientFee: number;
};

type Props = {
  clinicDate: string;
  checkIns: CheckInSummary[];
  skippedVisits?: CheckInSummary[];
  consultations: ConsultationSummary[];
  payments: CashPayment[];
  expenseEvents: ExpenseEvent[];
  cashCounts: CashCount[];
  medicines: Medicine[];
  batches: StockBatch[];
  movements: StockMovement[];
};

function money(value: number): string {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function shiftDate(
  date: string,
  days: number
): string {
  const [year, month, day] = date
    .split('-')
    .map(Number);

  const utc = new Date(
    Date.UTC(year, month - 1, day + days)
  );

  return utc.toISOString().slice(0, 10);
}

function csvCell(
  value: string | number
): string {
  const text = String(value);

  const safe = /^[=+@\-\t\r]/.test(text)
    ? `'${text}`
    : text;

  return `"${safe.replaceAll('"', '""')}"`;
}

export default function ClinicReports({
  clinicDate,
  checkIns,
  skippedVisits = [],
  consultations,
  payments,
  expenseEvents,
  cashCounts,
  medicines,
  batches,
  movements,
}: Props) {
  const [selectedDate, setSelectedDate] =
    useState(clinicDate);

  const day = selectedDate || clinicDate;

  // DAILY CLINIC STATISTICS

  const dailyCheckIns = checkIns.filter(
    (item) => item.clinicDate === day
  );

  const dailyVisits = consultations.filter(
    (item) => item.clinicDate === day
  );

  const skippedCount = skippedVisits.filter(
    (item) => item.clinicDate === day
  ).length;

  const freeCount = dailyVisits.filter(
    (item) => item.finalPatientFee === 0
  ).length;

  const dailyPayments = payments.filter(
    (item) => item.clinicDate === day
  );

  const dailyMovements = movements.filter(
    (item) => item.clinicDate === day
  );

  const summary = summarizeDay(
    day,
    payments,
    expenseEvents,
    cashCounts
  );

  const paidIds = new Set(
    payments.map(
      (item) => item.submissionId
    )
  );

  const pendingBills = dailyVisits.filter(
    (visit) =>
      visit.finalPatientFee > 0 &&
      !paidIds.has(visit.submissionId)
  ).length;

  const billedTotal = dailyVisits.reduce(
    (sum, visit) =>
      sum + visit.finalPatientFee,
    0
  );

  // PHARMACY REPORTS

  const dispensed = dailyMovements.filter(
    (item) => item.type === 'dispense'
  );

  const stockReceived = dailyMovements.filter(
    (item) => item.type === 'receipt'
  );

  const dispensedUnits = dispensed.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const receivedUnits = stockReceived.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const medicineIds = [
    ...new Set(
      dispensed.map(
        (item) => item.medicineId
      )
    ),
  ];

  const medicineTotals = medicineIds
    .map((medicineId) => {
      const medicine = medicines.find(
        (item) => item.id === medicineId
      );

      return {
        medicineId,
        name:
          medicine?.name ?? medicineId,
        unit:
          medicine?.stockUnit ?? 'piece',
        units: dispensed
          .filter(
            (item) =>
              item.medicineId === medicineId
          )
          .reduce(
            (sum, item) =>
              sum + item.quantity,
            0
          ),
      };
    })
    .sort(
      (a, b) =>
        b.units - a.units ||
        a.name.localeCompare(b.name)
    );

  // CURRENT STOCK SNAPSHOT

  const lowStockNow = medicines.filter(
    (medicine) =>
      medicine.active &&
      usableQuantity(
        medicine.id,
        batches,
        clinicDate
      ) <= medicine.lowStockThreshold
  );

  // SEVEN-DAY SUMMARY

  const lastSevenDays = Array.from(
    { length: 7 },
    (_, index) => {
      const date = shiftDate(
        day,
        index - 6
      );

      const totals = summarizeDay(
        date,
        payments,
        expenseEvents,
        cashCounts
      );

      return {
        date,

        visits: consultations.filter(
          (item) =>
            item.clinicDate === date
        ).length,

        income: totals.income,
        expenses: totals.spent,
      };
    }
  );

  // ASSISTANT CASH ACTIVITY

  const assistantRows = DEMO_ASSISTANTS.map(
    (name) => ({
      name,

      received: dailyPayments
        .filter(
          (payment) =>
            payment.confirmedBy === name
        )
        .reduce(
          (sum, payment) =>
            sum + payment.amount,
          0
        ),

      expenses: expenseEvents
        .filter(
          (event) =>
            event.clinicDate === day &&
            event.recordedBy === name
        )
        .reduce(
          (sum, event) =>
            sum +
            (event.kind === 'expense'
              ? event.amount
              : -event.amount),
          0
        ),
    })
  );

  // CSV EXPORT

  function downloadCsv() {
    const rows: Array<
      Array<string | number>
    > = [
      [
        'Hiruneth Medical Centre - DEMO Daily Report',
        day,
      ],

      ['Metric', 'Value'],

      ['Patient check-ins', dailyCheckIns.length],

      ['Consultations submitted', dailyVisits.length],

      [
        'Free consultations (no cash receipt)',
        freeCount,
      ],

      [
        'Skipped / no consultation',
        skippedCount,
      ],

      ['Bills still unpaid', pendingBills],

      [
        'Total fees billed',
        billedTotal.toFixed(2),
      ],

      [
        'Cash payments confirmed',
        dailyPayments.length,
      ],

      [
        'Cash received',
        summary.income.toFixed(2),
      ],

      [
        'Opening float (not income)',
        OPENING_FLOAT_LKR.toFixed(2),
      ],

      [
        'Net cash expenses',
        summary.spent.toFixed(2),
      ],

      [
        'Expected closing cash',
        summary.expected.toFixed(2),
      ],

      [
        'Last counted cash',
        summary.latestCount
          ? summary.latestCount.actualAmount.toFixed(2)
          : 'Not counted',
      ],

      [
        'Cash variance',
        summary.variance !== null
          ? summary.variance.toFixed(2)
          : 'Not counted',
      ],

      [
        'Medicine units dispensed',
        dispensedUnits,
      ],

      [
        'Stock units received',
        receivedUnits,
      ],

      [],

      [
        'Dispensed medicine',
        'Units',
      ],

      ...medicineTotals.map(
        (item) => [
          item.name,
          `${item.units} ${item.unit}`,
        ]
      ),
    ];

    const csv =
      '\uFEFF' +
      rows
        .map((row) =>
          row.map(csvCell).join(',')
        )
        .join('\r\n');

    const blob = new Blob(
      [csv],
      {
        type: 'text/csv;charset=utf-8',
      }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `HMC-demo-report-${day}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }

  return (
    <section
      className="hmc-reports"
      aria-labelledby="hmc-reports-title"
    >
      {/* HEADER */}

      <header className="hmc-reports-heading">
        <div>
          <h2 id="hmc-reports-title">
            Clinic Reports & Daily Statistics
          </h2>

          <p>
            Owner / doctor overview —
            fictional session data only.
          </p>
        </div>

        <span className="hmc-reports-badge">
          REPORT PREVIEW
        </span>
      </header>

      {/* DATE FILTER */}

      <div className="hmc-reports-toolbar">
        <div>
          <label htmlFor="hmc-report-date">
            Reporting date (Sri Lanka)
          </label>

          <input
            id="hmc-report-date"
            type="date"
            max={clinicDate}
            value={day}
            onChange={(
              event: ChangeEvent<HTMLInputElement>
            ) =>
              setSelectedDate(event.target.value)
            }
          />
        </div>

        <button
          type="button"
          onClick={downloadCsv}
        >
          Download daily report (CSV)
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="hmc-reports-metrics">
        <div>
          <span>Patient check-ins</span>
          <strong>{dailyCheckIns.length}</strong>
        </div>

        <div>
          <span>Consultations submitted</span>
          <strong>{dailyVisits.length}</strong>
        </div>

        <div>
          <span>Free consultations</span>
          <strong>{freeCount}</strong>
        </div>

        <div>
          <span>Skipped / no consultation</span>
          <strong>{skippedCount}</strong>
        </div>

        <div>
          <span>Bills still unpaid</span>
          <strong>{pendingBills}</strong>
        </div>

        <div>
          <span>
            Fees billed (not cash received)
          </span>
          <strong>{money(billedTotal)}</strong>
        </div>

        <div>
          <span>
            Cash payments on selected day
          </span>
          <strong>{dailyPayments.length}</strong>
        </div>

        <div>
          <span>Cash income collected</span>
          <strong>{money(summary.income)}</strong>
        </div>

        <div>
          <span>Net cash expenses</span>
          <strong>{money(summary.spent)}</strong>
        </div>

        <div>
          <span>Expected closing cash</span>
          <strong>{money(summary.expected)}</strong>
        </div>
      </div>

      {/* CASH AND PHARMACY PANELS */}

      <div className="hmc-reports-panels">
        <article className="hmc-reports-panel">
          <h3>Cash reconciliation</h3>

          <dl className="hmc-reports-details">
            <div>
              <dt>Opening float (not income)</dt>
              <dd>{money(OPENING_FLOAT_LKR)}</dd>
            </div>

            <div>
              <dt>Cash received</dt>
              <dd>{money(summary.income)}</dd>
            </div>

            <div>
              <dt>Expenses after reversals</dt>
              <dd>− {money(summary.spent)}</dd>
            </div>

            <div>
              <dt>Expected drawer cash</dt>
              <dd>{money(summary.expected)}</dd>
            </div>

            <div>
              <dt>Actual physical count</dt>
              <dd>
                {summary.latestCount
                  ? money(
                      summary.latestCount.actualAmount
                    )
                  : 'Not counted'}
              </dd>
            </div>

            <div>
              <dt>
                Difference (actual − expected)
              </dt>
              <dd>
                {summary.variance === null
                  ? 'Not counted'
                  : money(summary.variance)}
              </dd>
            </div>
          </dl>

          <p className="hmc-reports-note">
            Cash counts are recorded in Daily Income
            & Cash Drawer. This report does not
            close the day.
          </p>
        </article>

        <article className="hmc-reports-panel">
          <h3>Pharmacy activity</h3>

          <dl className="hmc-reports-details">
            <div>
              <dt>
                Recorded stock units dispensed
                (mixed types)
              </dt>
              <dd>{dispensedUnits}</dd>
            </div>

            <div>
              <dt>
                Stock units received on selected day
              </dt>
              <dd>{receivedUnits}</dd>
            </div>

            <div>
              <dt>
                Medicines currently low / out of stock
              </dt>
              <dd>{lowStockNow.length}</dd>
            </div>
          </dl>

          <p className="hmc-reports-note">
            Low-stock figures use today's inventory,
            not a historical snapshot.
          </p>

          <h4>Dispensed medicines</h4>

          {medicineTotals.length === 0 ? (
            <p>
              No medicines dispensed on this date.
            </p>
          ) : (
            <div className="hmc-reports-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Units handed over</th>
                  </tr>
                </thead>

                <tbody>
                  {medicineTotals.map((item) => (
                    <tr key={item.medicineId}>
                      <td>{item.name}</td>
                      <td>
                        {item.units} {item.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>

      {/* ASSISTANT ACTIVITY */}

      <h3>Cash activity by assistant</h3>

      <div className="hmc-reports-scroll">
        <table>
          <thead>
            <tr>
              <th>Assistant</th>
              <th>Cash collected</th>
              <th>Net expenses entered</th>
            </tr>
          </thead>

          <tbody>
            {assistantRows.map((row) => (
              <tr key={row.name}>
                <td>{row.name}</td>
                <td>{money(row.received)}</td>
                <td>{money(row.expenses)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* WEEKLY SUMMARY */}

      <h3>
        7-day operational summary
      </h3>

      <div className="hmc-reports-scroll">
        <table>
          <thead>
            <tr>
              <th>Clinic date</th>
              <th>Consultations</th>
              <th>Cash income</th>
              <th>Net expenses</th>
            </tr>
          </thead>

          <tbody>
            {lastSevenDays.map((item) => (
              <tr key={item.date}>
                <td>{item.date}</td>
                <td>{item.visits}</td>
                <td>{money(item.income)}</td>
                <td>{money(item.expenses)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="hmc-reports-disclaimer">
        Demo only. Data resets on refresh.
        This report is not access-controlled.
        Production reporting requires authenticated
        staff, permanent records and audit trails.
      </p>
    </section>
  );
}
