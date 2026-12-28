export type FontCategory =
  | 'All'
  | 'Sans'
  | 'Display'
  | 'Serif'
  | 'Handwriting'
  | 'Retro & Mono';

export interface FontOption {
  name: string;
  category: Exclude<FontCategory, 'All'>;
  fallback: string;
  badge?: string;
}

/**
 * 54 curated InShot- & Canva-inspired Google Fonts loaded in index.html.
 * Every font renders natively in CSS (Studio canvas DOM) and HTML5 Canvas 2D
 * (2x PNG export + Video Maker WebM export).
 */
export const FONT_OPTIONS: FontOption[] = [
  // Modern Sans-Serif (12)
  { name: 'DM Sans', category: 'Sans', fallback: 'sans-serif', badge: 'Default' },
  { name: 'Poppins', category: 'Sans', fallback: 'sans-serif', badge: 'Popular' },
  { name: 'Outfit', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Inter', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Montserrat', category: 'Sans', fallback: 'sans-serif', badge: 'InShot' },
  { name: 'Raleway', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Plus Jakarta Sans', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Nunito', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Rubik', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Quicksand', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Space Grotesk', category: 'Sans', fallback: 'sans-serif' },
  { name: 'Work Sans', category: 'Sans', fallback: 'sans-serif' },

  // Bold Display & Poster / Reel Titles (13)
  { name: 'Bebas Neue', category: 'Display', fallback: 'sans-serif', badge: 'Reels' },
  { name: 'Anton', category: 'Display', fallback: 'sans-serif', badge: 'Bold' },
  { name: 'Oswald', category: 'Display', fallback: 'sans-serif' },
  { name: 'Archivo Black', category: 'Display', fallback: 'sans-serif' },
  { name: 'Syne', category: 'Display', fallback: 'sans-serif' },
  { name: 'Bangers', category: 'Display', fallback: 'cursive', badge: 'Comic' },
  { name: 'Righteous', category: 'Display', fallback: 'sans-serif' },
  { name: 'Black Ops One', category: 'Display', fallback: 'sans-serif' },
  { name: 'Russo One', category: 'Display', fallback: 'sans-serif' },
  { name: 'Teko', category: 'Display', fallback: 'sans-serif' },
  { name: 'Fredoka', category: 'Display', fallback: 'sans-serif' },
  { name: 'Staatliches', category: 'Display', fallback: 'sans-serif' },
  { name: 'Chakra Petch', category: 'Display', fallback: 'sans-serif' },

  // Elegant Serif (10)
  { name: 'Playfair Display', category: 'Serif', fallback: 'serif', badge: 'Luxury' },
  { name: 'Lora', category: 'Serif', fallback: 'serif' },
  { name: 'Merriweather', category: 'Serif', fallback: 'serif' },
  { name: 'Cormorant Garamond', category: 'Serif', fallback: 'serif', badge: 'Editorial' },
  { name: 'Cinzel', category: 'Serif', fallback: 'serif' },
  { name: 'Abril Fatface', category: 'Serif', fallback: 'serif', badge: 'Vogue' },
  { name: 'Libre Baskerville', category: 'Serif', fallback: 'serif' },
  { name: 'Bodoni Moda', category: 'Serif', fallback: 'serif' },
  { name: 'DM Serif Display', category: 'Serif', fallback: 'serif' },
  { name: 'Fraunces', category: 'Serif', fallback: 'serif' },

  // Handwriting, Script & Signature (12)
  { name: 'Pacifico', category: 'Handwriting', fallback: 'cursive', badge: 'InShot' },
  { name: 'Lobster', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Dancing Script', category: 'Handwriting', fallback: 'cursive', badge: 'Aesthetic' },
  { name: 'Great Vibes', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Caveat', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Satisfy', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Sacramento', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Kaushan Script', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Permanent Marker', category: 'Handwriting', fallback: 'cursive', badge: 'Marker' },
  { name: 'Shadows Into Light', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Indie Flower', category: 'Handwriting', fallback: 'cursive' },
  { name: 'Amatic SC', category: 'Handwriting', fallback: 'cursive' },

  // Retro, Aesthetic & Monospace (7)
  { name: 'Press Start 2P', category: 'Retro & Mono', fallback: 'monospace', badge: 'Pixel' },
  { name: 'Special Elite', category: 'Retro & Mono', fallback: 'monospace', badge: 'Typewriter' },
  { name: 'VT323', category: 'Retro & Mono', fallback: 'monospace' },
  { name: 'Orbitron', category: 'Retro & Mono', fallback: 'sans-serif', badge: 'Sci-Fi' },
  { name: 'Monoton', category: 'Retro & Mono', fallback: 'cursive', badge: 'Neon' },
  { name: 'JetBrains Mono', category: 'Retro & Mono', fallback: 'monospace' },
  { name: 'Space Mono', category: 'Retro & Mono', fallback: 'monospace' },
];

export const FONT_CATEGORIES: FontCategory[] = [
  'All',
  'Sans',
  'Display',
  'Serif',
  'Handwriting',
  'Retro & Mono',
];

export const FONT_SIZE_PRESETS = [
  12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 72, 80, 96, 120,
] as const;

export function getFontCssFamily(fontName: string): string {
  const match = FONT_OPTIONS.find((f) => f.name === fontName);
  const fallback = match?.fallback ?? 'sans-serif';
  return `"${fontName}", ${fallback}`;
}

/**
 * Ensures a Google Font face is loaded before rendering on Canvas 2D exports.
 */
export async function ensureFontLoaded(fontName: string): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await document.fonts.load(`700 40px "${fontName}"`);
  } catch {
    // Graceful fallback if offline or font blocked
  }
}
