/**
 * Crisp custom icon badges for every Device, Operating System, Browser, and Referrer
 * tracked by the WarpURL analytics pipeline.
 */
export default function TelemetryBadgeIcon({ name = "", category = "default" }) {
  const key = String(name).trim().toLowerCase();

  const renderGlyph = () => {
    // ── Devices ───────────────────────────────────────────────
    if (key.includes("desktop") || category === "desktop") {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="2.5" y="4" width="19" height="12.5" rx="2.2" fill="#EFF4F8" stroke="#1E3A5F" strokeWidth="1.7" />
          <path d="M5 7H14" stroke="#D95D39" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8.5 20H15.5M12 16.5V20" stroke="#1E3A5F" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    }
    if (key.includes("mobile") || key.includes("phone")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.6" fill="#FDF1ED" stroke="#D95D39" strokeWidth="1.7" />
          <path d="M10.2 5.5H13.8" stroke="#D95D39" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="18" r="1.1" fill="#1C1917" />
        </svg>
      );
    }
    if (key.includes("tablet") || key.includes("ipad")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="4" y="3" width="16" height="18" rx="2.4" fill="#EEF6F1" stroke="#2D6A4F" strokeWidth="1.7" />
          <path d="M7.5 7.5H14.5" stroke="#2D6A4F" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="12" cy="17.8" r="1" fill="#1C1917" />
        </svg>
      );
    }

    // ── Operating Systems ─────────────────────────────────────
    if (key === "ios" || key.includes("iphone")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="5" y="3" width="14" height="18" rx="3.2" fill="#FFFFFF" stroke="#1C1917" strokeWidth="1.6" />
          <path
            d="M13.6 9.3C14.1 8.7 14.4 7.9 14.3 7.1C13.6 7.2 12.8 7.6 12.3 8.2C11.9 8.7 11.6 9.5 11.7 10.3C12.5 10.3 13.2 9.9 13.6 9.3Z"
            fill="#D95D39"
          />
          <path
            d="M15.2 12.8C15.2 11.6 16.1 10.9 16.2 10.9C15.6 10.1 14.7 10 14.4 10C13.7 9.9 13 10.4 12.6 10.4C12.2 10.4 11.6 10 11 10C10.2 10 9.4 10.5 9 11.2C8.1 12.7 8.8 14.9 9.6 16.1C10 16.7 10.5 17.3 11.2 17.3C11.8 17.3 12 16.9 12.8 16.9C13.5 16.9 13.7 17.3 14.4 17.3C15.1 17.3 15.5 16.7 15.9 16.1C16.4 15.4 16.6 14.7 16.6 14.7C16.6 14.7 15.2 14.2 15.2 12.8Z"
            fill="#1C1917"
          />
        </svg>
      );
    }
    if (key.includes("mac") || key.includes("os x")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="3" y="3.5" width="18" height="17" rx="4" fill="#EFF4F8" stroke="#1E3A5F" strokeWidth="1.6" />
          <path d="M12 3.5C11 7.5 11 13.5 12.6 20.5" stroke="#1E3A5F" strokeWidth="1.5" />
          <path d="M8.5 9.2V11.2M15.5 9.2V11.2" stroke="#1C1917" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8.5 15C10.5 16.5 13.5 16.5 15.5 15" stroke="#D95D39" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
    if (key.includes("windows")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <path d="M3.5 5.4L11 4.2V11.3H3.5V5.4Z" fill="#1E3A5F" />
          <path d="M12.3 4L20.5 2.8V11.3H12.3V4Z" fill="#2E5B94" />
          <path d="M3.5 12.6H11V19.7L3.5 18.5V12.6Z" fill="#D95D39" />
          <path d="M12.3 12.6H20.5V21.2L12.3 19.9V12.6Z" fill="#1E3A5F" />
        </svg>
      );
    }
    if (key.includes("android")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <path d="M7.5 7.5L5.8 4.8M16.5 7.5L18.2 4.8" stroke="#2D6A4F" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M5 13.5C5 9.6 8.1 7 12 7C15.9 7 19 9.6 19 13.5V15H5V13.5Z" fill="#EEF6F1" stroke="#2D6A4F" strokeWidth="1.6" />
          <circle cx="9.2" cy="11.2" r="1.1" fill="#1C1917" />
          <circle cx="14.8" cy="11.2" r="1.1" fill="#1C1917" />
          <path d="M7.5 15V19M16.5 15V19" stroke="#2D6A4F" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
    if (key.includes("linux") || key.includes("ubuntu")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="3" y="4" width="18" height="16" rx="3.2" fill="#1C1917" />
          <path d="M7.5 9.5L10.5 12L7.5 14.5" stroke="#D95D39" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.2 14.5H16.5" stroke="#FBF9F5" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }

    // ── Browsers ──────────────────────────────────────────────
    if (key.includes("chrome")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <circle cx="12" cy="12" r="9" fill="#FFFFFF" stroke="#DDD6CA" strokeWidth="1.2" />
          <path d="M12 3A9 9 0 0 1 20.1 8H12V3Z" fill="#D95D39" />
          <path d="M4.3 7.5A9 9 0 0 0 11.4 21L8.5 14.5L4.3 7.5Z" fill="#2D6A4F" />
          <path d="M20.1 8A9 9 0 0 1 11.4 21L14.8 14L20.1 8Z" fill="#D97706" opacity="0.9" />
          <circle cx="12" cy="12" r="4" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="2.7" fill="#1E3A5F" />
        </svg>
      );
    }
    if (key.includes("safari")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <circle cx="12" cy="12" r="9" fill="#EFF4F8" stroke="#1E3A5F" strokeWidth="1.6" />
          <path d="M15.8 8.2L13.3 13.3L8.2 15.8L10.7 10.7L15.8 8.2Z" fill="#D95D39" stroke="#1C1917" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1" fill="#FFFFFF" />
        </svg>
      );
    }
    if (key.includes("firefox")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <circle cx="12" cy="12" r="8.8" fill="#FDF1ED" stroke="#D95D39" strokeWidth="1.7" />
          <path
            d="M16.8 8.6C15.5 6.8 12.8 6.4 11 7.6C9 9 8.7 11.8 10.1 13.7C11.4 15.5 14 15.8 15.8 14.4C17.2 13.3 17.7 11 16.8 8.6Z"
            fill="#D95D39"
          />
          <circle cx="13.2" cy="11.5" r="2.6" fill="#1E3A5F" />
        </svg>
      );
    }
    if (key.includes("edge")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <path
            d="M20 12.2C20 7.6 16.4 4 11.8 4C7.2 4 3.8 7.5 3.8 12C3.8 16.5 7.3 20 12 20C14.7 20 17.1 18.8 18.5 16.8H12.2C9.8 16.8 8.2 15.1 8.2 12.8C8.2 10.6 9.9 9 12.2 9C14.1 9 15.6 10.2 15.9 12H20V12.2Z"
            fill="#1E3A5F"
          />
          <circle cx="15.2" cy="15.5" r="2.2" fill="#2D6A4F" />
        </svg>
      );
    }

    // ── Referrers ─────────────────────────────────────────────
    if (key.includes("direct")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <circle cx="12" cy="12" r="8.5" fill="#FDF1ED" stroke="#D95D39" strokeWidth="1.6" />
          <path d="M9 15L15 9M15 9H10.5M15 9V13.5" stroke="#D95D39" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (key.includes("github")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12C2.5 16.2 5.22 19.76 9 21.02C9.47 21.1 9.65 20.82 9.65 20.57C9.65 20.34 9.64 19.6 9.64 18.8C7 19.37 6.44 17.68 6.44 17.68C6 16.58 5.38 16.28 5.38 16.28C4.52 15.69 5.45 15.7 5.45 15.7C6.4 15.77 6.91 16.68 6.91 16.68C7.76 18.13 9.13 17.71 9.68 17.47C9.76 16.86 10.01 16.44 10.28 16.2C8.17 15.96 5.95 15.14 5.95 11.49C5.95 10.45 6.32 9.6 6.93 8.93C6.83 8.69 6.5 7.72 7.02 6.4C7.02 6.4 7.82 6.14 9.64 7.38C10.4 7.17 11.2 7.06 12 7.06C12.8 7.06 13.6 7.17 14.36 7.38C16.18 6.14 16.98 6.4 16.98 6.4C17.5 7.72 17.17 8.69 17.07 8.93C17.68 9.6 18.05 10.45 18.05 11.49C18.05 15.15 15.82 15.96 13.71 16.19C14.05 16.49 14.35 17.06 14.35 17.95C14.35 19.22 14.34 20.24 14.34 20.57C14.34 20.82 14.51 21.11 15 21.02C18.78 19.76 21.5 16.2 21.5 12C21.5 6.75 17.25 2.5 12 2.5Z"
            fill="#1C1917"
          />
        </svg>
      );
    }
    if (key.includes("linkedin")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#1E3A5F" />
          <path d="M8 10.5V16.5M8 7.8V8.1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 16.5V10.5M12 12.2C12.5 11.1 13.5 10.5 14.6 10.5C16 10.5 16.5 11.5 16.5 13.2V16.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (key.includes("google")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <circle cx="12" cy="12" r="8.5" fill="#FFFFFF" stroke="#DDD6CA" strokeWidth="1.2" />
          <path d="M18.8 12.2C18.8 11.7 18.8 11.3 18.7 10.9H12V13.7H15.9C15.7 14.6 15.2 15.4 14.4 15.9V17.7H16.8C18.1 16.4 18.8 14.5 18.8 12.2Z" fill="#1E3A5F" />
          <path d="M12 19C13.9 19 15.5 18.4 16.8 17.7L14.4 15.9C13.7 16.3 12.9 16.6 12 16.6C10.1 16.6 8.5 15.3 8 13.6H5.5V15.5C6.8 17.7 9.2 19 12 19Z" fill="#2D6A4F" />
          <path d="M8 13.6C7.8 13.1 7.7 12.6 7.7 12C7.7 11.4 7.8 10.9 8 10.4V8.5H5.5C5 9.6 4.7 10.7 4.7 12C4.7 13.3 5 14.4 5.5 15.5L8 13.6Z" fill="#D97706" />
          <path d="M12 7.4C13.1 7.4 14 7.8 14.7 8.5L16.8 6.4C15.5 5.2 13.9 4.6 12 4.6C9.2 4.6 6.8 5.9 5.5 8.5L8 10.4C8.5 8.7 10.1 7.4 12 7.4Z" fill="#D95D39" />
        </svg>
      );
    }
    if (key.includes("twitter") || key === "x" || key.includes("/ x")) {
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="4.5" fill="#1C1917" />
          <path d="M7.5 7.5L16.5 16.5M16.5 7.5L7.5 16.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    }

    // ── Generic Crisp Globe / Unknown Fallback ────────────────
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
        <circle cx="12" cy="12" r="8.2" fill="#F4F0E8" stroke="#78716C" strokeWidth="1.5" />
        <ellipse cx="12" cy="12" rx="3.8" ry="8.2" stroke="#78716C" strokeWidth="1.3" />
        <path d="M4.2 12H19.8" stroke="#78716C" strokeWidth="1.3" />
      </svg>
    );
  };

  return (
    <span className="w-7 h-7 rounded-lg bg-paper-50 border border-paper-200 flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(28,25,23,0.03)]">
      {renderGlyph()}
    </span>
  );
}
