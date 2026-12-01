
import { useState } from 'react';
import type { FormEvent } from 'react';

import {
  DEMO_ASSISTANTS,
  OPENING_FLOAT_LKR,
  roundLkr,
  summarizeDay,
  validMoney,
} from '../types/Finance';

import type {
  CashCount,
  CashPayment,
  DemoAssistant,
  ExpenseCategory,
  ExpenseEntry,
  ExpenseEvent,
  ExpenseInput,
} from '../types/Finance';

import './DailyFinances.css';

type Props = {
  clinicDate: string;
  assistant: DemoAssistant;
  onAssistantChange: (
    assistant: DemoAssistant
  ) => void;
  payments: CashPayment[];
  expenseEvents: ExpenseEvent[];
  cashCounts: CashCount[];
  onAddExpense: (input: ExpenseInput) => void;
  onReverseExpense: (
    expenseId: string,
    reason: string
  ) => void;
  onCountCash: (
    actualAmount: number
  ) => void;
};

const CATEGORIES: ExpenseCategory[] = [
  'Clinic supplies',
  'Stationery',
  'Medicine bags',
  'Cleaning',
  'Other',
];

function formatLkr(
  amount: number
): string {
  return `Rs. ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DailyFinances({
  clinicDate,
  assistant,
  onAssistantChange,
  payments,
  expenseEvents,
  cashCounts,
  onAddExpense,
  onReverseExpense,
  onCountCash,
}: Props) {
  const [category, setCategory] =
    useState<ExpenseCategory>(
      'Clinic supplies'
    );

  const [description, setDescription] =
    useState('');

  const [expenseAmount, setExpenseAmount] =
    useState('');

  const [actualCash, setActualCash] =
    useState('');

  const summary = summarizeDay(
    clinicDate,
    payments,
    expenseEvents,
    cashCounts
  );

  const dailyExpenses = expenseEvents.filter(
    (event) =>
      event.clinicDate === clinicDate
  );

  const dailyPayments = payments.filter(
    (payment) =>
      payment.clinicDate === clinicDate
  );

  const reversedIds = new Set(
    dailyExpenses
      .filter(
        (event) =>
          event.kind === 'expense_reversal'
      )
      .map(
        (event) =>
          event.originalExpenseId
      )
  );

  const expenseRecords = dailyExpenses.filter(
    (event): event is ExpenseEntry =>
      event.kind === 'expense'
  );

  const activity = [
    ...dailyPayments.map((entry) => ({
      id: `payment-${entry.submissionId}`,
      when: entry.confirmedAt,
      by: entry.confirmedBy,
      what:
        `Cash payment · Bill ` +
        entry.submissionId.slice(0, 8),
      amount: entry.amount,
    })),

    ...dailyExpenses.map((entry) => ({
      id: entry.id,
      when: entry.createdAt,
      by: entry.recordedBy,

      what:
        entry.kind === 'expense'
          ? `${entry.category} · ${entry.description}`
          : `Expense reversal · ${entry.reason}`,

      amount:
        entry.kind === 'expense'
          ? -entry.amount
          : entry.amount,
    })),
  ].sort((a, b) =>
    b.when.localeCompare(a.when)
  );

  function submitExpense(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const amount = Number(expenseAmount);

    if (
      !description.trim() ||
      !validMoney(amount)
    ) {
      window.alert(
        'Enter an expense description and a positive amount (maximum 2 decimals).'
      );
      return;
    }

    if (amount > summary.expected) {
      window.alert(
        'Expense exceeds the expected cash available in the drawer.'
      );
      return;
    }

    const confirmed = window.confirm(
      `Record ${formatLkr(amount)} paid from the cash drawer for ${description.trim()}?`
    );

    if (!confirmed) {
      return;
    }

    onAddExpense({
      category,
      description: description.trim(),
      amount: roundLkr(amount),
    });

    setDescription('');
    setExpenseAmount('');
  }

  function reverseExpense(
    entry: ExpenseEntry
  ) {
    if (reversedIds.has(entry.id)) {
      return;
    }

    const reason = window.prompt(
      `Reverse ${formatLkr(entry.amount)} for "${entry.description}"?
Only do this when cash is returned or the entry was incorrect. Enter a reason:`
    )?.trim();

    if (!reason) {
      return;
    }

    const confirmed = window.confirm(
      'Append this reversal to the demo ledger? The original record will remain visible.'
    );

    if (confirmed) {
      onReverseExpense(entry.id, reason);
    }
  }

  function saveCashCount(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const amount = Number(actualCash);

    if (
      !actualCash.trim() ||
      !validMoney(amount, true)
    ) {
      window.alert(
        'Enter an actual cash count of zero or more, with at most 2 decimals.'
      );
      return;
    }

    onCountCash(roundLkr(amount));

    setActualCash('');
  }

  return (
    <section
      className="hmc-finance"
      aria-labelledby="hmc-finance-title"
    >
      <header className="hmc-finance-heading">
        <div>
          <h2 id="hmc-finance-title">
            Daily Income & Cash Drawer (Demo)
          </h2>

          <p>
            Clinic date: {clinicDate} · Sri Lanka time
          </p>
        </div>

        <span className="hmc-finance-tag">
          FRONTEND DEMO
        </span>
      </header>

      {/* ASSISTANT SELECTION */}

      <div className="hmc-finance-staff">
        <label htmlFor="hmc-finance-operator">
          Current assistant for demo payment
          and expense entries
        </label>

        <select
          id="hmc-finance-operator"
          value={assistant}
          onChange={(event) =>
            onAssistantChange(
              event.target.value as DemoAssistant
            )
          }
        >
          {DEMO_ASSISTANTS.map((name) => (
            <option
              value={name}
              key={name}
            >
              {name}
            </option>
          ))}
        </select>

        <small>
          This selector is not authentication
          or staff permission control.
        </small>
      </div>

      {/* DAILY FINANCIAL SUMMARY */}

      <div className="hmc-finance-metrics">
        <div>
          <span>
            Opening float (not income)
          </span>

          <strong>
            {formatLkr(OPENING_FLOAT_LKR)}
          </strong>
        </div>

        <div>
          <span>
            Confirmed cash income
          </span>

          <strong>
            {formatLkr(summary.income)}
          </strong>
        </div>

        <div>
          <span>
            Net cash expenses
          </span>

          <strong>
            {formatLkr(summary.spent)}
          </strong>
        </div>

        <div>
          <span>
            Expected cash in drawer
          </span>

          <strong>
            {formatLkr(summary.expected)}
          </strong>
        </div>
      </div>

      <div className="hmc-finance-forms">
        {/* CASH EXPENSE FORM */}

        <form
          className="hmc-finance-panel"
          onSubmit={submitExpense}
        >
          <h3>Record cash expense</h3>

          <label htmlFor="hmc-expense-category">
            Expense category
          </label>

          <select
            id="hmc-expense-category"
            value={category}
            onChange={(event) =>
              setCategory(
                event.target.value as ExpenseCategory
              )
            }
          >
            {CATEGORIES.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}
          </select>

          <label htmlFor="hmc-expense-description">
            What was purchased?
          </label>

          <input
            id="hmc-expense-description"
            value={description}
            maxLength={140}
            onChange={(event) =>
              setDescription(
                event.target.value
              )
            }
            placeholder="e.g. receipt book / batteries / medicine bags"
            required
          />

          <label htmlFor="hmc-expense-amount">
            Cash paid (LKR)
          </label>

          <input
            id="hmc-expense-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={expenseAmount}
            onChange={(event) =>
              setExpenseAmount(
                event.target.value
              )
            }
            required
          />

          <button type="submit">
            Record expense
          </button>

          <small>
            Recorded by: {assistant}.
            Expenses reduce expected drawer cash,
            not patient income.
          </small>
        </form>

        {/* CASH RECONCILIATION FORM */}

        <form
          className="hmc-finance-panel"
          onSubmit={saveCashCount}
        >
          <h3>End-of-day cash count</h3>

          <p>
            Physically count all cash, including
            the opening Rs. 3,000 float.
          </p>

          <label htmlFor="hmc-actual-cash">
            Actual counted cash (LKR)
          </label>

          <input
            id="hmc-actual-cash"
            type="number"
            min="0"
            step="0.01"
            value={actualCash}
            onChange={(event) =>
              setActualCash(
                event.target.value
              )
            }
            placeholder="Enter physical cash count"
            required
          />

          <button type="submit">
            Save cash count (demo)
          </button>

          {summary.latestCount ? (
            <div
              className="hmc-reconciliation"
              aria-live="polite"
            >
              <p>
                <strong>Last count:</strong>{' '}
                {formatLkr(
                  summary.latestCount.actualAmount
                )}
              </p>

              <p>
                <strong>Counted by:</strong>{' '}
                {summary.latestCount.countedBy}
              </p>

              <p>
                <strong>Expected:</strong>{' '}
                {formatLkr(summary.expected)}
              </p>

              <p>
                <strong>Difference:</strong>{' '}
                {formatLkr(
                  summary.variance ?? 0
                )}
              </p>

              <strong
                className={
                  summary.variance === 0
                    ? 'hmc-balanced'
                    : 'hmc-mismatch'
                }
              >
                {summary.variance === 0
                  ? 'Balanced'
                  : (summary.variance ?? 0) > 0
                    ? 'Cash excess'
                    : 'Cash shortage'}
              </strong>
            </div>
          ) : (
            <p>
              No physical cash count saved yet.
            </p>
          )}

          <small>
            Saving a count does not close or lock
            the business day. You can recount.
          </small>
        </form>
      </div>

      {/* EXPENSE RECORDS */}

      <h3>Today's recorded expenses</h3>

      {expenseRecords.length === 0 ? (
        <p>
          No demo expenses recorded today.
        </p>
      ) : (
        <div className="hmc-finance-scroll">
          <table className="hmc-finance-table">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Amount</th>
                <th>Recorded by</th>
                <th>Status / correction</th>
              </tr>
            </thead>

            <tbody>
              {[...expenseRecords]
                .reverse()
                .map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <strong>
                        {entry.category}
                      </strong>

                      <small>
                        {entry.description}
                      </small>
                    </td>

                    <td>
                      {formatLkr(entry.amount)}
                    </td>

                    <td>
                      {entry.recordedBy}
                    </td>

                    <td>
                      {reversedIds.has(
                        entry.id
                      ) ? (
                        'Reversed'
                      ) : (
                        <button
                          type="button"
                          className="hmc-finance-secondary"
                          onClick={() =>
                            reverseExpense(entry)
                          }
                        >
                          Record reversal
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CASH TRANSACTION HISTORY */}

      <h3>Today's cash ledger</h3>

      {activity.length === 0 ? (
        <p>
          No demo cash movements today.
        </p>
      ) : (
        <div className="hmc-finance-scroll">
          <table className="hmc-finance-table">
            <thead>
              <tr>
                <th>Recorded time</th>
                <th>Type / note</th>
                <th>Assistant</th>
                <th>Cash change</th>
              </tr>
            </thead>

            <tbody>
              {activity.map((item) => (
                <tr key={item.id}>
                  <td>
                    {new Date(
                      item.when
                    ).toLocaleString(
                      'en-GB',
                      {
                        timeZone:
                          'Asia/Colombo',
                      }
                    )}
                  </td>

                  <td>{item.what}</td>
                  <td>{item.by}</td>

                  <td>
                    {item.amount >= 0
                      ? '+'
                      : '−'}
                    {formatLkr(
                      Math.abs(item.amount)
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="hmc-finance-disclaimer">
        Fictional frontend demo only.
        This is not a secure, immutable or
        persistent accounting ledger.
        Changes disappear when the page reloads.
        Actual staff identity, approvals,
        cash handling, audit trails and
        end-of-day closing must be enforced
        by the production backend.
      </p>
    </section>
  );
}

