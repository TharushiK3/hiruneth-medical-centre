
import { useMemo, useState } from 'react';
import type { Patient } from '../types/Patient';

export type ReceptionCheckIn = {
  patientId: string;
  orderNumber: number;
};

type Props = {
  patients: Patient[];
  todayCheckIns: ReceptionCheckIn[];
  consultedPatientIds: string[];
  skippedPatientIds: string[];
  onCheckIn: (patientId: string) => void;
};

export default function AssistantReception({
  patients,
  todayCheckIns,
  consultedPatientIds,
  skippedPatientIds,
  onCheckIn,
}: Props) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const search = query.trim().toLowerCase();

    if (!search) return [];

    return patients.filter(
      (patient) =>
        patient.fullName
          .toLowerCase()
          .includes(search) ||
        patient.id
          .toLowerCase()
          .includes(search) ||
        (patient.phone ?? '')
          .toLowerCase()
          .includes(search)
    ).slice(0, 10);
  }, [patients, query]);

  const orderedCheckIns = [
    ...todayCheckIns,
  ].sort(
    (a, b) => a.orderNumber - b.orderNumber
  );

  return (
    <section
      className="hmc-reception"
      aria-labelledby="hmc-reception-title"
    >
      <h2 id="hmc-reception-title">
        Reception & Today's Queue
      </h2>

      <p>
        Search for an existing fictional patient
        and check them in. Only the doctor can
        register a new patient in this prototype.
      </p>

      <label htmlFor="hmc-reception-search">
        Find patient by name, ID or phone
      </label>

      <input
        id="hmc-reception-search"
        type="search"
        value={query}
        onChange={(event) =>
          setQuery(event.target.value)
        }
        placeholder="Search fictional patient"
      />

      {query.trim() && (
        <div className="hmc-reception-results">
          {results.length === 0 ? (
            <p>
              No matching patient.
              Ask the doctor to register
              a new patient.
            </p>
          ) : (
            results.map((patient) => {
              const existing = todayCheckIns.find(
                (item) =>
                  item.patientId === patient.id
              );

              return (
                <div
                  className="hmc-reception-result"
                  key={patient.id}
                >
                  <div>
                    <strong>
                      {patient.fullName}
                    </strong>

                    <small>
                      {patient.id}
                      {patient.phone
                        ? ` · ${patient.phone}`
                        : ''}
                    </small>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(existing)}
                    onClick={() =>
                      onCheckIn(patient.id)
                    }
                  >
                    {existing
                      ? `Checked in · #${String(
                          existing.orderNumber
                        ).padStart(3, '0')}`
                      : 'Check In'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      <h3>
        Today's Queue ({orderedCheckIns.length})
      </h3>

      {orderedCheckIns.length === 0 ? (
        <p>No patients checked in yet.</p>
      ) : (
        <div className="hmc-reception-scroll">
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Patient</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {orderedCheckIns.map((checkIn) => {
                const patient = patients.find(
                  (item) =>
                    item.id === checkIn.patientId
                );

                const status =
                  consultedPatientIds.includes(
                    checkIn.patientId
                  )
                    ? 'Consultation recorded'
                    : skippedPatientIds.includes(
                        checkIn.patientId
                      )
                      ? 'Passed without consultation'
                      : 'Waiting';

                return (
                  <tr key={checkIn.patientId}>
                    <td>
                      #{String(
                        checkIn.orderNumber
                      ).padStart(3, '0')}
                    </td>

                    <td>
                      {patient?.fullName ??
                        checkIn.patientId}
                    </td>

                    <td>{status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="hmc-reception-note">
        Queue status is temporary demo data.
        Clinical diagnoses and doctor notes
        are not displayed here.
      </p>
    </section>
  );
}
