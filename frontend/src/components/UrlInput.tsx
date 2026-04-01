import { useState, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clipboard, Sparkles, X, Loader2 } from 'lucide-react';
import clsx from 'clsx';

interface UrlInputProps {
  onSubmit: (url: string) => Promise<void>;
  isLoading: boolean;
  error?: string | null;
}

export default function UrlInput({ onSubmit, isLoading, error }: UrlInputProps) {
  const [url, setUrl] = useState('');
  const [focused, setFocused] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!url.trim()) {
      setLocalError('Please enter a URL');
      return;
    }

    if (!url.startsWith('https://stitch.withgoogle.com/')) {
      setLocalError('Please enter a valid Stitch prototype URL');
      return;
    }

    try {
      await onSubmit(url);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const displayError = localError || error;

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative"
      >
        <div
          className={clsx(
            'relative flex items-center rounded-xl border transition-all duration-200',
            focused && !displayError && 'border-[var(--color-primary)] shadow-lg shadow-[var(--color-primary)]/20',
            !focused && !displayError && 'border-[var(--color-border)]',
            displayError && 'border-[var(--color-error)]'
          )}
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <div className="pl-4 text-[var(--color-text-muted)]">
            <Clipboard size={20} />
          </div>

          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setLocalError(null);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="https://stitch.withgoogle.com/your-prototype"
            disabled={isLoading}
            className="flex-1 bg-transparent px-4 py-4 text-[var(--color-text)] placeholder-[var(--color-text-muted)] outline-none"
          />

          {url && !isLoading && (
            <button
              type="button"
              onClick={() => setUrl('')}
              className="mr-2 p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <AnimatePresence>
          {displayError && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 text-sm text-[var(--color-error)]"
            >
              {displayError}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.button
        type="submit"
        disabled={!url.trim() || isLoading}
        whileHover={{ scale: isLoading ? 1 : 1.02 }}
        whileTap={{ scale: isLoading ? 1 : 0.98 }}
        className={clsx(
          'mt-4 w-full rounded-xl py-4 font-semibold flex items-center justify-center gap-2 transition-all duration-200',
          url.trim() && !isLoading
            ? 'bg-gradient-to-r from-[var(--color-primary)] to-blue-600 text-white shadow-lg shadow-[var(--color-primary)]/30'
            : 'bg-[var(--color-border)] text-[var(--color-text-muted)] cursor-not-allowed'
        )}
      >
        {isLoading ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            Validating...
          </>
        ) : (
          <>
            <Sparkles size={20} />
            Generate MP4
          </>
        )}
      </motion.button>
    </form>
  );
}
