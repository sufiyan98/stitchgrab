import { motion } from 'framer-motion';
import clsx from 'clsx';

interface ProgressBarProps {
  progress: number;
  status: string;
  stage?: string;
}

const statusColors: Record<string, string> = {
  queued: 'bg-gray-500',
  rendering: 'from-[var(--color-primary)] to-[var(--color-accent)]',
  recording: 'from-[var(--color-primary)] to-[var(--color-accent)]',
  encoding: 'bg-[var(--color-accent)]',
  ready: 'bg-green-500',
  failed: 'bg-[var(--color-error)]',
};

export default function ProgressBar({ progress, status, stage }: ProgressBarProps) {
  const colorClass = statusColors[status] || statusColors.queued;

  return (
    <div className="w-full">
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
      >
        <motion.div
          className={clsx('h-full rounded-full bg-gradient-to-r', colorClass)}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <div className="h-full w-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </motion.div>
      </div>

      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-[var(--color-text-muted)]">
          {stage || status}
        </span>
        <span className="font-medium text-[var(--color-text)]">
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  );
}
