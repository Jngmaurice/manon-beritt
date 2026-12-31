// Logo "Manon Theobald Beritt": Hufeisen (nach oben offen – bringt Glück)
// mit eingelassenem M-Monogramm, dazu die Wortmarke.

type MarkProps = { size?: number; className?: string; title?: string };

export const LOGO_SAND = "#b08a57";
export const LOGO_FOREST = "#2f5d50";

/** Nur das Zeichen, als reiner SVG-String (für Icons/Favicons). */
export function logoMarkSvg(opts: { shoe?: string; mono?: string; bg?: string; pad?: number } = {}) {
  const { shoe = LOGO_SAND, mono = LOGO_FOREST, bg, pad = 0 } = opts;
  const vb = `${-pad} ${-pad} ${64 + pad * 2} ${64 + pad * 2}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${
    bg ? `<rect x="${-pad}" y="${-pad}" width="${64 + pad * 2}" height="${64 + pad * 2}" rx="${(64 + pad * 2) * 0.22}" fill="${bg}"/>` : ""
  }${markInner(shoe, mono, bg ?? "none")}</svg>`;
}

function markInner(shoe: string, mono: string, hole: string) {
  // Nagellöcher: in Hintergrundfarbe, bei transparentem Hintergrund als Ausstanzung per Maske
  const holes = [
    [12, 20.5], [9.3, 29.7], [9.8, 39.3], [13, 47.4],
    [52, 20.5], [54.7, 29.7], [54.2, 39.3], [51, 47.4],
  ];
  const holeEls = holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.35" fill="${hole === "none" ? "#000" : hole}"/>`).join("");
  const shoePath =
    "M20.5 10.5 C 8 19, 5.5 38, 14.5 49.5 C 20 56.5, 27 58.5, 32 58.5 C 37 58.5, 44 56.5, 49.5 49.5 C 58.5 38, 56 19, 43.5 10.5";
  const shoe1 = `<path d="${shoePath}" fill="none" stroke="${shoe}" stroke-width="7.5" stroke-linecap="butt"/>`;
  const heels = `<rect x="15.6" y="7.2" width="8.6" height="4.6" rx="1.6" transform="rotate(-34 19.9 9.5)" fill="${shoe}"/><rect x="39.8" y="7.2" width="8.6" height="4.6" rx="1.6" transform="rotate(34 44.1 9.5)" fill="${shoe}"/>`;
  const m = `<path d="M22.5 42 V24.5 L32 36 L41.5 24.5 V42" fill="none" stroke="${mono}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M19.5 42 H25.5 M38.5 42 H44.5" stroke="${mono}" stroke-width="2.4" stroke-linecap="round"/>`;
  if (hole === "none") {
    return `<defs><mask id="mt-holes"><rect x="-10" y="-10" width="84" height="84" fill="#fff"/>${holeEls}</mask></defs><g mask="url(#mt-holes)">${shoe1}${heels}</g>${m}`;
  }
  return `${shoe1}${heels}${holeEls}${m}`;
}

export function LogoMark({ size = 40, className, title = "Manon Theobald Beritt" }: MarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: markInner("var(--color-sand)", "var(--color-forest)", "none") }}
    />
  );
}

export function Logo({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={compact ? 34 : 52} />
      <span className="flex flex-col leading-none">
        <span className={`font-display font-semibold tracking-tight text-ink ${compact ? "text-[1.15rem]" : "text-[1.7rem]"}`}>
          Manon Theobald
        </span>
        <span
          className={`mt-1 flex items-center gap-1.5 font-sans font-semibold uppercase text-sand ${
            compact ? "text-[0.62rem] tracking-[0.32em]" : "text-[0.8rem] tracking-[0.42em]"
          }`}
        >
          <span aria-hidden className="h-px w-3 bg-sand/70" />
          Beritt
          <span aria-hidden className="h-px w-3 bg-sand/70" />
        </span>
      </span>
    </span>
  );
}
