/**
 * Google Analytics 4 (gtag.js). Loaded once at startup when VITE_GA_MEASUREMENT_ID is set.
 * Page views are sent exactly once, here; automatic page views are disabled so they
 * cannot be counted twice.
 */

const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialised = false;

export function initAnalytics(): void {
  if (!MEASUREMENT_ID || initialised || typeof window === 'undefined') return;
  initialised = true;

  window.dataLayer = window.dataLayer || [];
  // gtag.js expects the raw `arguments` object in the dataLayer.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', MEASUREMENT_ID, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);

  trackPageView();
}

export function trackPageView(): void {
  trackEvent('page_view', {
    page_title: document.title,
    page_location: window.location.href,
    page_path: window.location.pathname,
  });
}

export function trackEvent(name: string, params?: Record<string, unknown>): void {
  if (!initialised || !window.gtag) return;
  window.gtag('event', name, params ?? {});
}
