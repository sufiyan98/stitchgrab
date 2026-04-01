import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import ProgressBar from '../components/ProgressBar';
import DownloadCard from '../components/DownloadCard';
import type { StatusResponse } from '../types';

export default function Status() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchStatus = async () => {
    if (!jobId) return;

    try {
      const response = await fetch(`/api/status/${jobId}`);
      if (!response.ok) {
        const data = await response.json();
        if (response.status === 404) {
          setError('Job not found');
        } else {
          setError(data.error || 'Failed to fetch status');
        }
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
  };

  useEffect(() => {
    fetchStatus();

    intervalRef.current = setInterval(fetchStatus, 2000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [jobId]);

  if (isLoading && !job) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--color-primary)] border-t-transparent" />
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-6">
        <div className="max-w-md text-center">
          <AlertCircle size={64} className="mx-auto mb-4 text-[var(--color-error)]" />
          <h1 className="mb-2 text-2xl font-bold text-white">Error</h1>
          <p className="mb-6 text-[var(--color-text-muted)]">{error}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[var(--color-primary)] hover:underline"
          >
            <ArrowLeft size={16} />
            Try Again
          </Link>
        </div>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-white"
        >
          <ArrowLeft size={16} />
          New conversion
        </Link>

        {job.status === 'ready' && job.expiresAt ? (
          <DownloadCard jobId={job.jobId} expiresAt={job.expiresAt} />
        ) : job.status === 'failed' ? (
          <div className="rounded-2xl border border-[var(--color-error)]/30 bg-[var(--color-surface)] p-8 text-center">
            <AlertCircle size={64} className="mx-auto mb-4 text-[var(--color-error)]" />
            <h2 className="mb-2 text-2xl font-bold text-white">Generation failed</h2>
            <p className="mb-6 text-[var(--color-text-muted)]">{job.error || 'An error occurred'}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-[var(--color-primary)] hover:underline"
            >
              <ArrowLeft size={16} />
              Try Again
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
            <div className="mb-6 flex justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="h-16 w-16 rounded-full border-4 border-[var(--color-primary)] border-t-transparent"
              />
            </div>

            <div className="mb-6 text-center" aria-live="polite">
              <div className="mb-2 flex items-center justify-center gap-2">
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="h-2 w-2 rounded-full bg-[var(--color-primary)]"
                />
                <span className="text-xl font-semibold capitalize text-white">
                  {job.stage || job.status}
                </span>
              </div>
            </div>

            <ProgressBar
              progress={job.progress}
              status={job.status}
              stage={job.stage}
            />

            <p className="mt-4 text-center text-sm text-[var(--color-text-muted)]">
              Do not close this page
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
