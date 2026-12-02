import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import Countdown from './Countdown.tsx';
import Franchise from './Franchise.tsx';

interface LandingProps {
  onReplay: () => void;
}

const MARQUEE = ['Swaadnow', 'Coming Soon', 'Something Delicious', 'Stay Tuned'];

const rise = (delay: number) => ({
  initial: { y: 40, opacity: 0 },
  animate: { y: 0, opacity: 1 },
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/** The revealed screen: teaser artwork, oversized type, countdown, franchise enquiry. */
export default function Landing({ onReplay }: LandingProps) {
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      className="relative min-h-dvh overflow-x-hidden bg-brand-green"
    >
      {/* Vibrant ambient glow. */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          className="absolute -left-24 top-1/4 h-[28rem] w-[28rem] rounded-full bg-gold/25 blur-[120px]"
          animate={{ x: [0, 60, 0], y: [0, -40, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -right-24 bottom-0 h-[26rem] w-[26rem] rounded-full bg-cream/10 blur-[120px]"
          animate={{ x: [0, -50, 0], y: [0, 30, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 pt-5 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-3">
          <img src="/swaadnow-logo.jpg" alt="" className="h-10 w-10 rounded-full ring-2 ring-gold sm:h-12 sm:w-12" />
          <span className="text-lg font-extrabold tracking-tight sm:text-xl">Swaadnow</span>
        </div>
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex items-center gap-2 rounded-full border border-cream/30 bg-cream/5 px-4 py-2 text-sm font-bold text-cream backdrop-blur transition hover:border-gold hover:text-gold focus:outline-none focus-visible:ring-4 focus-visible:ring-gold sm:px-5 sm:py-2.5"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Replay
        </button>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:pt-16">
        <div>
          <motion.p
            {...rise(0.1)}
            className="text-sm font-extrabold uppercase tracking-[0.3em] text-gold sm:text-base"
          >
            Something delicious is brewing
          </motion.p>
          <motion.h1
            {...rise(0.25)}
            className="mt-4 text-[clamp(4.5rem,10vw,8.5rem)] font-black uppercase leading-[0.84] tracking-[-0.04em] text-cream"
          >
            Swaad
            <br />
            <span className="text-gold">now</span>
          </motion.h1>
          <motion.p
            {...rise(0.4)}
            className="mt-4 text-[clamp(2rem,6vw,4.5rem)] font-black uppercase leading-none tracking-tight text-cream/90"
          >
            Coming <span className="text-gold">Soon</span>
          </motion.p>

          <motion.div {...rise(0.6)} className="mt-10">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.25em] text-cream/70">
              Launching 5 December 2026 · 12:00 AM IST
            </p>
            <Countdown />
          </motion.div>
        </div>

        <motion.div
          initial={{ scale: 0.85, rotate: -4, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[34rem]"
        >
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative"
          >
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gold/30 blur-2xl" aria-hidden />
            <img
              src="/coming-soon-teaser.png"
              alt="Swaadnow Coming Soon teaser"
              className="relative w-full rounded-[2rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-cream/20"
            />
          </motion.div>
        </motion.div>
      </section>

      <div className="relative z-10 overflow-hidden border-y border-cream/15 bg-brand-green-deep/70 py-4">
        <motion.div
          className="flex w-max gap-10 whitespace-nowrap text-2xl font-black uppercase tracking-tight sm:text-4xl"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        >
          {[...MARQUEE, ...MARQUEE].map((word, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className={i % 2 ? 'text-cream/60' : 'text-gold'}>{word}</span>
              <span className="text-cream/40" aria-hidden>
                ●
              </span>
            </span>
          ))}
        </motion.div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
        <motion.div
          initial={{ y: 60, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <Franchise />
        </motion.div>
        <footer className="mt-10 text-center text-sm font-semibold text-cream/60">
          © 2026 Swaadnow. All rights reserved.
        </footer>
      </div>
    </motion.main>
  );
}
