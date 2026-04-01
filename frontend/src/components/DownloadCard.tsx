import { motion } from 'framer-motion';
import { CheckCircle, Download } from 'lucide-react';

interface DownloadCardProps {
  jobId: string;
  expiresAt: string;
}

export default function DownloadCard({ jobId, expiresAt }: DownloadCardProps) {
  const expiresIn = Math.max(
    0,
    Math.round((new Date(expiresAt).getTime() - Date.now()) / 60000)
  );

  const handleDownload = () => {
    window.location.href = `/api/download/${jobId}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
      >
        <CheckCircle
          size={64}
          className="mx-auto mb-4 text-[var(--color-accent)]"
        />
      </motion.div>

      <h2 className="mb-2 text-2xl font-bold text-[var(--color-text)]">
        Your MP4 is ready!
      </h2>

      <p className="mb-6 text-[var(--color-text-muted)]">
        Download will expire in {expiresIn} minutes
      </p>

      <button
        onClick={handleDownload}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--color-accent)] to-emerald-500 py-4 font-semibold text-white shadow-lg transition-all hover:shadow-xl"
      >
        <Download size={20} />
        Download MP4
      </button>

      <p className="mb-2 text-sm text-[var(--color-text-muted)]">
        Free tier • Includes watermark
      </p>

      <a
        href="/#pricing"
        className="text-sm text-[var(--color-primary)] hover:underline"
      >
        Remove watermark with Pro →
      </a>
    </motion.div>
  );
}
