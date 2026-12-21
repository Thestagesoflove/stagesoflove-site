// Turns a site's brand color into the editor's CSS variables, picking text
// that stays readable on top of it.

function luminance(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const channel = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function readableOn(hex) {
  const L = luminance(hex);
  const darkContrast = (L + 0.05) / (0.014 + 0.05); // against near-black ink
  const lightContrast = 1.05 / (L + 0.05); // against white
  return darkContrast >= lightContrast ? '#17171f' : '#ffffff';
}

export function brandVars(config) {
  const accent = config.brand.accent;
  return { '--cwd-accent': accent, '--cwd-accent-ink': readableOn(accent) };
}
