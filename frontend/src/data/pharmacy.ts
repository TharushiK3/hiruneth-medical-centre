
import type {
  Medicine,
  StockBatch,
  StockAllocation,
  StockUnit,
} from '../types/Inventory';

import type {
  ClinicPrescriptionItem,
  ClinicQuantityUnit,
} from '../types/Consultation';

// Fictional demonstration inventory

export const INITIAL_MEDICINES: Medicine[] = [
  {
    id: 'MED-A',
    name: 'Demo Medicine A',
    stockUnit: 'tablet',
    lowStockThreshold: 12,
    active: true,
  },
  {
    id: 'MED-B',
    name: 'Demo Medicine B',
    stockUnit: 'tablet',
    lowStockThreshold: 8,
    active: true,
  },
  {
    id: 'MED-C',
    name: 'Demo Medicine C',
    stockUnit: 'bottle',
    lowStockThreshold: 5,
    active: true,
  },
];

export const INITIAL_BATCHES: StockBatch[] = [
  {
    id: 'B-A-01',
    medicineId: 'MED-A',
    batchNumber: 'DEMO-A1',
    expiryDate: '2027-12-31',
    receivedQuantity: 30,
    remainingQuantity: 30,
  },
  {
    id: 'B-A-02',
    medicineId: 'MED-A',
    batchNumber: 'DEMO-A2',
    expiryDate: '2028-06-30',
    receivedQuantity: 20,
    remainingQuantity: 20,
  },
  {
    id: 'B-B-01',
    medicineId: 'MED-B',
    batchNumber: 'DEMO-B1',
    expiryDate: '2027-05-31',
    receivedQuantity: 10,
    remainingQuantity: 10,
  },
  {
    id: 'B-C-01',
    medicineId: 'MED-C',
    batchNumber: 'DEMO-C-EXPIRED',
    expiryDate: '2026-01-31',
    receivedQuantity: 7,
    remainingQuantity: 7,
  },
];

export function getClinicDate(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function isUsableBatch(
  batch: StockBatch,
  date: string
): boolean {
  return (
    batch.expiryDate >= date &&
    batch.remainingQuantity > 0
  );
}

export function usableQuantity(
  medicineId: string,
  batches: StockBatch[],
  date: string
): number {
  return batches
    .filter(
      (batch) =>
        batch.medicineId === medicineId &&
        isUsableBatch(batch, date)
    )
    .reduce(
      (sum, batch) => sum + batch.remainingQuantity,
      0
    );
}

export function planDispensing(
  medicineId: string,
  quantity: number,
  batches: StockBatch[],
  date: string
): StockAllocation[] | null {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity <= 0
  ) {
    return null;
  }

  if (
    usableQuantity(medicineId, batches, date) <
    quantity
  ) {
    return null;
  }

  const candidates = batches
    .filter(
      (batch) =>
        batch.medicineId === medicineId &&
        isUsableBatch(batch, date)
    )
    .sort((a, b) =>
      a.expiryDate.localeCompare(b.expiryDate)
    );

  let remaining = quantity;
  const result: StockAllocation[] = [];

  for (const batch of candidates) {
    if (remaining === 0) break;

    const taken = Math.min(
      batch.remainingQuantity,
      remaining
    );

    result.push({
      batchId: batch.id,
      quantity: taken,
    });

    remaining -= taken;
  }

  return remaining === 0 ? result : null;
}

export function isValidIsoDate(
  value: string
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const timestamp = Date.parse(
    `${value}T00:00:00Z`
  );

  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp)
      .toISOString()
      .slice(0, 10) === value
  );
}

// Available stock counting units

export const STOCK_UNITS: Array<{
  value: StockUnit;
  label: string;
}> = [
  { value: 'tablet', label: 'Tablet(s)' },
  { value: 'capsule', label: 'Capsule(s)' },
  { value: 'bottle', label: 'Bottle(s)' },
  { value: 'sachet', label: 'Sachet(s)' },
  { value: 'vial', label: 'Vial(s)' },
  { value: 'tube', label: 'Tube(s)' },
  { value: 'drop', label: 'Drop(s)' },
  { value: 'mL', label: 'mL' },
  { value: 'piece', label: 'Piece(s)' },
];

// Doctor's quantity dropdown options

export function quantityOptions(
  stockUnit: StockUnit
): Array<{
  value: ClinicQuantityUnit;
  label: string;
}> {
  const base = STOCK_UNITS.find(
    (item) => item.value === stockUnit
  );

  const containers =
    stockUnit === 'mL' || stockUnit === 'drop'
      ? []
      : [
          {
            value: 'pack' as const,
            label: 'Pack(s)',
          },
          ...(
            stockUnit === 'tablet' ||
            stockUnit === 'capsule'
              ? [
                  {
                    value: 'strip' as const,
                    label: 'Strip(s)',
                  },
                ]
              : []
          ),
        ];

  return [
    {
      value: stockUnit,
      label: base?.label ?? stockUnit,
    },
    ...containers,
  ];
}

// Convert entered quantity to counted stock units

export function toStockUnits(
  stockUnit: StockUnit,
  enteredUnit: ClinicQuantityUnit,
  enteredQuantity: number,
  unitsPerPack?: number
): number | null {
  if (
    !Number.isSafeInteger(enteredQuantity) ||
    enteredQuantity <= 0
  ) {
    return null;
  }

  if (enteredUnit === stockUnit) {
    return enteredQuantity;
  }

  if (
    (enteredUnit === 'pack' ||
      enteredUnit === 'strip') &&
    stockUnit !== 'mL' &&
    stockUnit !== 'drop' &&
    Number.isSafeInteger(unitsPerPack) &&
    (unitsPerPack ?? 0) > 0
  ) {
    const stockQty =
      enteredQuantity * (unitsPerPack ?? 0);

    return Number.isSafeInteger(stockQty)
      ? stockQty
      : null;
  }

  return null;
}

export function quantityLabel(
  item: ClinicPrescriptionItem,
  stockUnit: StockUnit
): string {
  const number = item.enteredQuantity;

  if (
    item.enteredUnit === 'pack' ||
    item.enteredUnit === 'strip'
  ) {
    return (
      `${number} ${item.enteredUnit}` +
      `${number === 1 ? '' : 's'} of ` +
      `${item.unitsPerPack ?? '?'} ` +
      `${stockUnit}` +
      `${(item.unitsPerPack ?? 0) === 1 ? '' : 's'}`
    );
  }

  return (
    `${number} ` +
    (
      stockUnit === 'mL'
        ? 'mL'
        : `${stockUnit}${number === 1 ? '' : 's'}`
    )
  );
}
