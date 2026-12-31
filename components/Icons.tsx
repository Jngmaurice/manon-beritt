// Schlichte Strich-Icons (24px), damit keine Icon-Bibliothek nötig ist.
type P = { className?: string };
const base = "h-6 w-6";
const S = ({ d, className }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className ?? base} aria-hidden>
    <path d={d} />
  </svg>
);
export const IconCalendar = (p: P) => <S {...p} d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />;
export const IconList = (p: P) => <S {...p} d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />;
export const IconHorse = (p: P) => <S {...p} d="M6 21v-5.5c0-2 1-3.5 2.5-4.5L7 8l2-1 2 2.5 3-4.5c2.5.5 4.5 2.5 5 5.5l-1.5 1.5-2-1-1 2.5V21M10 4.5 9 3" />;
export const IconSettings = (p: P) => <S {...p} d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />;
export const IconLeft = (p: P) => <S {...p} d="m15 18-6-6 6-6" />;
export const IconRight = (p: P) => <S {...p} d="m9 18 6-6-6-6" />;
export const IconPlus = (p: P) => <S {...p} d="M12 5v14M5 12h14" />;
export const IconClose = (p: P) => <S {...p} d="M18 6 6 18M6 6l12 12" />;
export const IconPin = (p: P) => <S {...p} d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10ZM12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />;
export const IconCheck = (p: P) => <S {...p} d="M20 6 9 17l-5-5" />;
export const IconGrip = (p: P) => <S {...p} d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />;
export const IconRepeat = (p: P) => <S {...p} d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4" />;
export const IconSun = (p: P) => <S {...p} d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />;
export const IconClock = (p: P) => <S {...p} d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2" />;
