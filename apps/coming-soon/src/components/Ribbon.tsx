import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Hand } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Bow artwork: the supplied reference, keyed to a transparent PNG      */
/* ------------------------------------------------------------------ */

const BOW_SRC = '/ribbon-bow.png';
const BOW_W = 1672; // px, source artwork width
const BOW_H = 536; // px, source artwork height (bow + band, no text)

const BADGE = 112; // px, S logo disc (above the bow)
const ENTRANCE = { type: 'spring', stiffness: 120, damping: 18 } as const;
const UNTIE_EASE = [0.5, 0, 0.2, 1] as const;

type TailKey = 'left' | 'right';
// Pixels with alpha above this count as painted ribbon (the rest is transparent background).
const PAINTED_ALPHA = 40;

function useViewport() {
  const [size, setSize] = useState(() =>
    typeof window === 'undefined' ? { w: 390, h: 844 } : { w: window.innerWidth, h: window.innerHeight },
  );
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

/* ------------------------------------------------------------------ */
/* One half of the bow (left or right of the knot)                      */
/* ------------------------------------------------------------------ */

interface SideProps {
  side: TailKey;
  imgW: number;
  imgH: number;
  x: MotionValue<number>;
  opacity: MotionValue<number>;
}

function Side({ side, imgW, imgH, x, opacity }: SideProps) {
  const half = imgW / 2;
  const sideLeft = side === 'left' ? 0 : half;

  return (
    <motion.div className="absolute top-0 h-full" style={{ left: sideLeft, width: half, x, opacity }}>
      {/* Clipped copy of the artwork for this half; the 1px overlap hides the seam. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden" style={{ width: half + 1 }}>
        <img
          src={BOW_SRC}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-0 max-w-none select-none"
          style={{ width: imgW, height: imgH, left: side === 'left' ? 0 : -half }}
        />
      </div>

    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Bow + S logo + instruction                                          */
/* ------------------------------------------------------------------ */

interface RibbonProps {
  /** Fired once, when the bow is untied (drag past threshold or tap fallback). */
  onReveal: () => void;
}

export default function Ribbon({ onReveal }: RibbonProps) {
  const { w, h } = useViewport();
  const reduced = useReducedMotion();

  // The artwork is sized to the viewport. Phones get a larger artwork so the bow stays readable.
  // On short laptop screens the artwork is narrowed so the stack still fits; otherwise the band bleeds off both edges.
  const imgW = w < 640 ? w * 2.3 : h < 760 ? Math.min(w, h * 1.72) : w;
  const imgH = (imgW * BOW_H) / BOW_W;
  const untiedRef = useRef(false);
  const [locked, setLocked] = useState(false);

  // Alpha channel of the artwork, used to hit-test taps on the painted ribbon only.
  const alphaRef = useRef<{ data: Uint8ClampedArray; w: number; h: number } | null>(null);
  useEffect(() => {
    const img = new Image();
    img.src = BOW_SRC;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      alphaRef.current = { data, w: canvas.width, h: canvas.height };
    };
  }, []);

  // 0 = bow flung apart / off-screen, 1 = bow assembled. Drives entrance and untie.
  const assembled = useMotionValue(0);
  useEffect(() => {
    if (reduced) {
      assembled.set(1);
      return;
    }
    const c = animate(assembled, 1, ENTRANCE);
    return () => c.stop();
  }, [assembled, reduced]);

  const away = useTransform(assembled, (v) => 1 - v);
  const bowOpacity = useTransform(away, [0, 0.7, 1], [1, 0.75, 0]);
  const leftX = useTransform(away, (a) => -a * w * 0.9);
  const rightX = useTransform(away, (a) => a * w * 0.9);

  const badgeOpacity = useTransform(away, [0, 0.5, 1], [1, 0.6, 0]);
  const badgeScale = useTransform(away, [0, 1], [1, 0.9]);
  const textOpacity = useTransform(away, [0, 0.25], [1, 0]);

  const untie = () => {
    if (untiedRef.current) return;
    untiedRef.current = true;
    setLocked(true);
    onReveal();
    animate(assembled, 0, { duration: reduced ? 0.25 : 0.9, ease: UNTIE_EASE });
  };

  // A press on the painted ribbon or bow unties it. Presses on the empty background are ignored.
  const onBowPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (untiedRef.current || assembled.get() < 0.9) return;
    const art = alphaRef.current;
    if (!art) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = Math.floor(((e.clientX - r.left) / r.width) * art.w);
    const py = Math.floor(((e.clientY - r.top) / r.height) * art.h);
    if (px < 0 || py < 0 || px >= art.w || py >= art.h) return;
    if (art.data[(py * art.w + px) * 4 + 3] > PAINTED_ALPHA) untie();
  };

  const pulse = !reduced && !locked;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden">
      {/* Official S logo, sitting above the bow. */}
      <motion.div
        aria-hidden
        className="mb-2 flex items-center justify-center rounded-full bg-brand-green ring-[6px] ring-gold shadow-[0_22px_50px_-12px_rgba(0,0,0,0.55)]"
        style={{ width: BADGE, height: BADGE, opacity: badgeOpacity, scale: badgeScale }}
      >
        <img src="/swaadnow-logo.jpg" alt="Swaadnow S logo" draggable={false} className="h-full w-full rounded-full object-cover" />
      </motion.div>

      {/* Bow: reference artwork split into two halves, each with its own loose tail. */}
      <div
        className={`relative shrink-0 ${locked ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'}`}
        style={{ width: imgW, height: imgH, touchAction: 'manipulation' }}
        role="group"
        aria-label="Golden gift bow"
        onPointerDown={onBowPointerDown}
      >
        <Side
          side="left"
          imgW={imgW}
          imgH={imgH}
          x={leftX}
          opacity={bowOpacity}
        />
        <Side
          side="right"
          imgW={imgW}
          imgH={imgH}
          x={rightX}
          opacity={bowOpacity}
        />
      </div>

      {/* Instruction, animated hand and fallback button. */}
      <motion.div style={{ opacity: textOpacity }} className="mt-4 flex flex-col items-center gap-3 px-6 text-center">
        <div className="relative grid h-12 w-12 place-items-center text-cream">
          {pulse &&
            [0, 1].map((i) => (
              <motion.span
                key={i}
                aria-hidden
                className="absolute inset-0 rounded-full border border-gold/70"
                initial={{ scale: 0.6, opacity: 0.7 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }}
              />
            ))}
          <Hand className="relative h-6 w-6" aria-hidden />
        </div>

        <p className="flex flex-col items-center gap-1">
          <span className="text-2xl font-black uppercase tracking-tight text-cream sm:text-4xl">PULL THE RIBBON</span>
          <span className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-gold sm:text-sm">
            <span aria-hidden className="h-px w-8 bg-gold sm:w-12" />
            TO UNVEIL WHAT'S COMING
            <span aria-hidden className="h-px w-8 bg-gold sm:w-12" />
          </span>
          <span className="sr-only">PULL THE RIBBON — TO UNVEIL WHAT'S COMING</span>
        </p>

        <button
          type="button"
          onClick={untie}
          disabled={locked}
          className="pointer-events-auto mt-1 rounded-full border border-gold bg-gold/10 px-6 py-2.5 text-sm font-bold uppercase tracking-[0.2em] text-gold transition hover:bg-gold hover:text-brand-green focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 disabled:opacity-40"
          style={{ touchAction: 'manipulation' }}
        >
          Tap to reveal
        </button>
      </motion.div>
    </div>
  );
}
