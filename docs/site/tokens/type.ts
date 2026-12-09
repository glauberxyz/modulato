import { typography } from 'modulato'

/**
 * The site's type system, as data — rendered into `--type-*` custom
 * properties and inlined into every SSR response. Pages wear these styles
 * through the mixins in styles/typography.scss and never declare a font
 * property themselves, so Tweak (dev) can retypeset the whole site from here.
 *
 * Two faces from the Adobe Fonts kit in modulato.config.ts — Franklin Gothic
 * URW (400 and 900 only) and Adobe Garamond Pro (400) — plus the system mono
 * for code.
 */
export default typography({
  fonts: {
    sans: "'franklin-gothic-urw', sans-serif",
    serif: "'adobe-garamond-pro', serif",
    mono: "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, monospace",
  },

  fluid: { from: 390, to: 1440 },

  scale: {
    xs: 12,
    sm: 13,
    copy: 14,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 40,
    display: { min: 44, max: 88 },
  },

  styles: {
    // The homepage hero.
    title: { font: 'sans', size: '3xl', leading: 1, tracking: -0.03, weight: 900 },
    tagline: { font: 'serif', size: 'xl', leading: 1.1, tracking: -0.02, weight: 400 },
    copy: { font: 'sans', size: 'copy', leading: 1.3, weight: 400 },

    // The landing page's section headlines.
    display: {
      font: 'sans',
      size: 'display',
      leading: 0.95,
      tracking: -0.04,
      weight: 900,
      wrap: 'balance',
    },

    // Docs.
    heading: {
      font: 'sans',
      size: '3xl',
      leading: 1,
      tracking: -0.03,
      weight: 900,
      wrap: 'balance',
      phone: { size: '2xl' },
    },
    subheading: { font: 'sans', size: 'lg', leading: 1.15, tracking: -0.015, weight: 900 },
    lede: { font: 'serif', size: 'xl', leading: 1.2, tracking: -0.015, weight: 400, wrap: 'pretty' },
    body: { font: 'sans', size: 'base', leading: 1.55, weight: 400, wrap: 'pretty' },
    small: { font: 'sans', size: 'sm', leading: 1.4, weight: 400 },
    label: { font: 'sans', size: 'xs', leading: 1.2, tracking: 0.07, weight: 400, case: 'uppercase' },
    code: { font: 'mono', size: 'sm', leading: 1.6, weight: 400 },
  },
})
