import { ArrowRight, Mail } from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';

export const FRANCHISE_EMAIL = 'info@swaadnow.com';
export const FRANCHISE_MAILTO = `mailto:${FRANCHISE_EMAIL}?subject=Franchise%20Enquiry`;

export default function Franchise() {
  return (
    <section
      id="franchise"
      aria-labelledby="franchise-title"
      className="relative overflow-hidden rounded-[2rem] bg-cream px-6 py-12 text-brand-green sm:px-12 sm:py-16"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/40 blur-3xl" />
      <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand-green/70">Franchise</p>
          <h2
            id="franchise-title"
            className="mt-3 text-4xl font-black leading-[0.95] tracking-tight sm:text-6xl"
          >
            Interested in Becoming a Franchise Partner?
          </h2>
          <p className="mt-5 flex items-center gap-2 text-lg font-semibold text-brand-green/80">
            <Mail className="h-5 w-5 shrink-0" aria-hidden />
            <a href={`mailto:${FRANCHISE_EMAIL}`} className="underline decoration-gold decoration-4 underline-offset-4">
              {FRANCHISE_EMAIL}
            </a>
          </p>
        </div>
        <a
          href={FRANCHISE_MAILTO}
          onClick={() => trackEvent('franchise_enquiry_click')}
          className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-brand-green px-8 py-4 text-lg font-bold text-cream shadow-[0_14px_30px_-10px_rgba(24,85,68,0.7)] transition hover:bg-brand-green-deep focus:outline-none focus-visible:ring-4 focus-visible:ring-gold"
        >
          Enquire Now
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
        </a>
      </div>
    </section>
  );
}
