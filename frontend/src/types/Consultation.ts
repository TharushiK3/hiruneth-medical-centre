
import type { StockUnit } from './Inventory';

export type ClinicQuantityUnit =
  | StockUnit
  | 'pack'
  | 'strip';

export type ClinicPrescriptionItem = {
  medicineId: string;

  // Actual inventory units to deduct
  quantity: number;

  // Doctor-entered quantity and selected unit
  enteredQuantity: number;
  enteredUnit: ClinicQuantityUnit;

  // For packs or strips
  unitsPerPack?: number;

  instructions: string;
};

export type OutsidePrescriptionItem = {
  id: string;
  name: string;

  // Optional: e.g. "1 bottle"
  quantity: string;

  // Combined dosage, frequency and duration
  instructions: string;
};

export type ConsultationSubmission = {
  patientId: string;
  dailyOrderNumber: number;

  medicalHistory: string;

  // Multiple diagnoses
  diagnoses: string[];

  // Compatibility with existing components
  diagnosis: string;

  doctorAdvice: string;

  clinicMedicines: ClinicPrescriptionItem[];
  outsideMedicines: OutsidePrescriptionItem[];

  // 0 means free / no charge
  finalPatientFee: number;
};
