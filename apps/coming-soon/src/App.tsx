import { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Ribbon from './components/Ribbon.tsx';
import Landing from './components/Landing.tsx';
import { trackEvent } from './lib/analytics.ts';

export default function App() {
  // `revealed` flips only when the ribbon crosses its drag threshold.
  const [revealed, setRevealed] = useState(false);
  // Bumped on replay so the ribbon remounts and re-enters from rest.
  const [runId, setRunId] = useState(0);

  const handleReveal = useCallback(() => {
    trackEvent('ribbon_reveal');
    setRevealed(true);
  }, []);

  const handleReplay = useCallback(() => {
    setRevealed(false);
    setRunId((n) => n + 1);
  }, []);

  return (
    <div className="relative min-h-dvh bg-brand-green">
      <AnimatePresence mode="wait">
        {revealed ? (
          <Landing key="landing" onReplay={handleReplay} />
        ) : (
          <motion.div
            key={`curtain-${runId}`}
            className="fixed inset-0 z-20 bg-brand-green"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.4 } }}
            exit={{ opacity: 0, transition: { duration: 0.35, delay: 0.5 } }}
          >
            <Ribbon onReveal={handleReveal} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
