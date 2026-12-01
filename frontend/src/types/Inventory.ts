
export type StockUnit =
  | 'tablet'
  | 'capsule'
  | 'bottle'
  | 'sachet'
  | 'vial'
  | 'tube'
  | 'drop'
  | 'mL'
  | 'piece';

export type Medicine = {
  id: string;
  name: string;
  stockUnit: StockUnit;
  lowStockThreshold: number;
  active: boolean;
};

export type StockBatch = {
  id: string;
  medicineId: string;
  batchNumber: string;
  expiryDate: string;
  receivedQuantity: number;
  remainingQuantity: number;
};

export type StockMovement = {
  id: string;
  medicineId: string;
  batchId: string;
  type: 'receipt' | 'dispense';
  quantity: number;
  clinicDate: string;
  createdAt: string;
  submissionId?: string;
};

export type DispensingRecord = {
  submissionId: string;
  medicineId: string;
  quantity: number;
  confirmedAt: string;
};

export type InventoryState = {
  medicines: Medicine[];
  batches: StockBatch[];
  movements: StockMovement[];
  handovers: DispensingRecord[];
};

export type StockAllocation = {
  batchId: string;
  quantity: number;
};
