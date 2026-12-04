import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getRemaining, type Remaining } from '../lib/countdown.ts';

const UNITS: Array<{ key: keyof Omit<Remaining, 'isLive'>; label: string }> = [
  { key: 'days', label: 'Days' },
  { key: 'hours', label: 'Hours' },
  { key: 'minutes', label: 'Minutes' },
  { key: 'seconds', label: 'Seconds' },
];

export default function Countdown() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = getRemaining(now);

  if (remaining.isLive) {
    return (
      <motion.p
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
        className="text-gold text-5xl font-black uppercase tracking-tight sm:text-7xl"
      >
        WE ARE LIVE!
      </motion.p>
    );
  }

  return (
    <div role="timer" aria-label="Time until launch" className="grid grid-cols-4 gap-2 sm:gap-4">
      {UNITS.map(({ key, label }) => (
        <div
          key={key}
          className="flex flex-col items-center rounded-2xl border border-cream/15 bg-brand-green-deep/60 px-2 py-4 backdrop-blur sm:px-5 sm:py-6"
        >
          <motion.span
            key={remaining[key]}
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="text-gold tabular-nums text-4xl font-black leading-none sm:text-6xl lg:text-7xl"
          >
            {String(remaining[key]).padStart(2, '0')}
          </motion.span>
          <span className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cream/70 sm:text-xs">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
