import logo from '../../../assets/brand/swaadnow-logo.png';

/**
 * Customer-facing brand. Every screen reads the name and logo from here. The logo is the
 * official Option B artwork (logo/swaad now logo 111111.jpg.jpeg), kept as a 2401 px PNG:
 *   apps/customer/assets/brand/swaadnow-logo.png  (square artwork, any resolution)
 * The native icon and splash (app.json) point at the same file; the Android adaptive
 * icon uses a padded foreground, swaadnow-adaptive-foreground.png, next to it.
 */
export const brand = {
  name: 'Swaadone',
  logo,
  /** Width ÷ height of the logo artwork. Logos are always drawn at this ratio. */
  logoAspectRatio: 1,
} as const;
