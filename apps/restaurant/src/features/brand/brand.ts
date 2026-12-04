/**
 * Swaadone brand for the restaurant app. Every screen reads the name and logo from here.
 *
 * The restaurant app has its own copy of the official logo (apps/restaurant/assets/brand/),
 * separate from the customer app's asset. The native icon and splash in app.json use the
 * same file.
 */
import logo from '../../../assets/brand/swaadnow-logo.png';

export const brand = {
  name: 'Swaadone',
  appName: 'Swaadone Partner',
  logo,
  /** Width ÷ height of the logo artwork. */
  logoAspectRatio: 1,
} as const;
