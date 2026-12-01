
import type { ConsultationSubmission } from './Consultation';

/**
 * Existing submitted consultation used in
 * the read-only patient history preview.
 *
 * Frontend demo only. Not permanent storage.
 */
export type ConsultationHistoryRecord =
  ConsultationSubmission & {
    submissionId: string;
    clinicDate: string;
  };
