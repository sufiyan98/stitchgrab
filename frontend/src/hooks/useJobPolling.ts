import { useEffect, useRef, useState, useCallback } from 'react';
import type { StatusResponse } from '../types';

export function useJobPolling(jobId: string) {
  const [job, setJob] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch(`/api/status/${jobId}`);
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Failed to fetch status');
        setIsLoading(false);
        return;
      }

      const data: StatusResponse = await response.json();
      setJob(data);
      setError(null);

      if (data.status === 'ready' || data.status === 'failed') {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchStatus();

    intervalRef.current = setInterval(fetchStatus, 2000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchStatus]);

  return { job, error, isLoading };
}
