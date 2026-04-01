import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Shield, Download, Wand2, Link2, Film } from 'lucide-react';
import UrlInput from '../components/UrlInput';
import { generateVideo } from '../api/client';

export default function Home() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (url: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await generateVideo(url);
      navigate(`/status/${response.jobId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create job');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Subtle animated gradient background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-blue-900/20 to-purple-900/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-cyan-900/10 to-blue-900/20 blur-3xl" />
      </div>

      <div className="mx-auto max-w-3xl px-6 py-16">
        {/* Navigation */}
        <nav className="mb-16 flex items-center">
          <span className="text-xl font-bold text-white">StitchGrab</span>
        </nav>

        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <span className="mb-4 inline-block rounded-full border border-[var(--color-border)] px-4 py-1 text-sm text-[var(--color-text-muted)]">
            Google Stitch → MP4
          </span>

          <h1 className="mb-4 text-4xl font-bold leading-tight text-white md:text-5xl">
            Convert Stitch prototypes into shareable videos
          </h1>

          <p className="text-lg text-[var(--color-text-muted)]">
            Paste your Google Stitch link. Get a polished MP4 walkthrough in seconds.
            No screen recording needed.
          </p>
        </motion.div>

        {/* URL Input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-12 flex justify-center"
        >
          <UrlInput onSubmit={handleSubmit} isLoading={isLoading} error={error} />
        </motion.div>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-16 flex flex-wrap justify-center gap-8 text-sm text-[var(--color-text-muted)]"
        >
          <div className="flex items-center gap-2">
            <Clock size={16} />
            <span>Ready in ~45 seconds</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield size={16} />
            <span>No data stored</span>
          </div>
          <div className="flex items-center gap-2">
            <Download size={16} />
            <span>Free to use</span>
          </div>
        </motion.div>

        {/* How it Works */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mb-16"
        >
          <h2 className="mb-8 text-center text-2xl font-bold text-white">
            How it works
          </h2>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Link2,
                title: 'Paste your Stitch URL',
                desc: 'Enter any publicly accessible Google Stitch prototype link',
              },
              {
                icon: Wand2,
                title: 'We render & record',
                desc: 'Our browser automatically walks through your prototype',
              },
              {
                icon: Film,
                title: 'Download your MP4',
                desc: 'Get a clean video ready for portfolios and presentations',
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.6 + i * 0.1 }}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary)]/10">
                  <step.icon size={24} className="text-[var(--color-primary)]" />
                </div>
                <h3 className="mb-2 font-semibold text-white">{step.title}</h3>
                <p className="text-sm text-[var(--color-text-muted)]">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="text-center text-sm text-[var(--color-text-muted)]">
          <p>StitchGrab © 2026</p>
        </footer>
      </div>
    </div>
  );
}
