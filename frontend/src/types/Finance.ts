
export const OPENING_FLOAT_LKR = 3000;

export const DEMO_ASSISTANTS = [
  'Assistant 1',
  'Assistant 2',
] as const;

export type DemoAssistant =
  (typeof DEMO_ASSISTANTS)[number];

export type CashPayment = {
  submissionId: string;
  clinicDate: string;
  amount: number;
  confirmedAt: string;
  confirmedBy: DemoAssistant;
};

export type ExpenseCategory =
  | 'Clinic supplies'
  | 'Stationery'
  | 'Medicine bags'
  | 'Cleaning'
  | 'Other';

export type ExpenseEntry = {
  id: string;
  kind: 'expense';
  clinicDate: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  recordedBy: DemoAssistant;
  createdAt: string;
};

export type ExpenseReversal = {
  id: string;
  kind: 'expense_reversal';
  clinicDate: string;
  amount: number;
  originalExpenseId: string;
  reason: string;
  recordedBy: DemoAssistant;
  createdAt: string;
};

export type ExpenseEvent =
  | ExpenseEntry
  | ExpenseReversal;

export type CashCount = {
  id: string;
  clinicDate: string;
  actualAmount: number;
  countedBy: DemoAssistant;
  countedAt: string;
};

export type ExpenseInput = {
  category: ExpenseCategory;
  description: string;
  amount: number;
};

export function roundLkr(
  amount: number
): number {
  return Math.round(amount * 100) / 100;
}

export function validMoney(
  value: number,
  allowZero = false
): boolean {
  return (
    Number.isFinite(value) &&
    Number.isSafeInteger(Math.round(value * 100)) &&
    (allowZero ? value >= 0 : value > 0) &&
    Math.abs(roundLkr(value) - value) <
      0.000001
  );
}

export function summarizeDay(
  date: string,
  payments: CashPayment[],
  expenseEvents: ExpenseEvent[],
  counts: CashCount[]
) {
  const dailyPayments = payments.filter(
    (item) => item.clinicDate === date
  );

  const dailyExpenses = expenseEvents.filter(
    (item) => item.clinicDate === date
  );

  const income = roundLkr(
    dailyPayments.reduce(
      (sum, item) => sum + item.amount,
      0
    )
  );

  const spent = roundLkr(
    dailyExpenses.reduce(
      (sum, item) =>
        sum +
        (item.kind === 'expense'
          ? item.amount
          : -item.amount),
      0
    )
  );

  const expected = roundLkr(
    OPENING_FLOAT_LKR + income - spent
  );

  const latestCount =
    counts
      .filter(
        (item) => item.clinicDate === date
      )
      .at(-1) ?? null;

  const variance = latestCount
    ? roundLkr(
        latestCount.actualAmount - expected
      )
    : null;

  return {
    income,
    spent,
    expected,
    latestCount,
    variance,
  };
}
