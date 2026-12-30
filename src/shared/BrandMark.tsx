/**
 * The "stacked frames" brand mark — same artwork as media/brand-mark.svg and
 * site/src/components/BrandMark.astro. Brand colors are fixed, not themed: the
 * system-blue squircle carries two offset white frames in both light and dark UI.
 */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      <defs>
        <linearGradient id="of-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0A84FF" />
          <stop offset="1" stop-color="#0066CC" />
        </linearGradient>
      </defs>
      <path
        d="M40 4 L88 4 C114 4 124 14 124 40 L124 88 C124 114 114 124 88 124 L40 124 C14 124 4 114 4 88 L4 40 C4 14 14 4 40 4 Z"
        fill="url(#of-blue)"
      />
      <path
        d="M40 6 L88 6 C112 6 122 16 122 40 L122 88 C122 112 112 122 88 122 L40 122 C16 122 6 112 6 88 L6 40 C6 16 16 6 40 6 Z"
        fill="none"
        stroke="#FFFFFF"
        stroke-width="1.5"
        opacity="0.28"
      />
      <rect
        x="38"
        y="26"
        width="64"
        height="64"
        rx="17"
        fill="none"
        stroke="#FFFFFF"
        stroke-width="9.5"
        opacity="0.52"
      />
      <rect
        x="26"
        y="38"
        width="64"
        height="64"
        rx="17"
        fill="#FFFFFF"
        fill-opacity="0.14"
        stroke="#FFFFFF"
        stroke-width="9.5"
      />
    </svg>
  );
}
