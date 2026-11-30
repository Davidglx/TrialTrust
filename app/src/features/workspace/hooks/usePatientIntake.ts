import { useEffect, useRef, useState } from 'react';
import type { AgentClient } from '../../../types/agent-api';
import type { PatientInput, PatientProvenance, PatientRecord } from '../../../types/api-patient';
export function usePatientIntake(client: AgentClient) {
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [client],
  );
  async function save(
    input: PatientInput | { file: File; provenance: PatientProvenance },
  ): Promise<PatientRecord | null> {
    if (active.current) return null;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    try {
      const result =
        'file' in input
          ? await client.patients.upload(input.file, input.provenance, controller.signal)
          : await client.patients.create(input, controller.signal);
      if (controller.signal.aborted) return null;
      setPatient(result);
      return result;
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error ? failure.message : 'The patient record could not be saved.',
        );
      return null;
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  function clear() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setPatient(null);
    setError('');
  }
  return { patient, setPatient, busy, error, save, clear };
}
