import type { MedallionSymbol } from '@/app/lib/feastAlmanac';

export default function AlmanacMedallion({
  symbol,
  color,
  ruleColor,
  bgColor,
  size = 42,
}: {
  symbol: MedallionSymbol;
  color: string;
  ruleColor: string;
  bgColor: string;
  size?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: bgColor,
        border: `1.5px solid ${ruleColor}`,
        color,
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {symbol === 'chi-rho' && (
          <>
            <path d="M12 3v18" />
            <path d="M12 4h2.5a3.2 3.2 0 0 1 0 6.4H12" />
            <path d="M7 9l10 10" />
            <path d="M17 9L7 19" />
          </>
        )}
        {symbol === 'cross' && (
          <>
            <path d="M12 3v18" />
            <path d="M6 9h12" />
            <circle cx="12" cy="9" r="3.2" />
            <path d="M10.5 3h3M10.5 21h3M6 7.5v3M18 7.5v3" />
          </>
        )}
        {symbol === 'rose' && (
          <>
            <circle cx="12" cy="11" r="3" />
            <path d="M12 5.5c2 0 3.5 1.3 3.5 2.8 1.7.2 2.8 1.4 2.5 3.1-.2 1.4-1.4 2.4-2.8 2.4-.5 1.5-1.7 2.4-3.2 2.4s-2.7-.9-3.2-2.4c-1.4 0-2.6-1-2.8-2.4-.3-1.7.8-2.9 2.5-3.1C8.5 6.8 10 5.5 12 5.5z" />
            <path d="M12 16.2V21" />
          </>
        )}
        {symbol === 'dove' && (
          <>
            <path d="M4 15c3.5 0 5.5-2.5 8-5.5 1.8-2.2 4.2-3 7-2.2-.8 2-2.2 3.3-4.2 3.8 1.3 1.2 1.7 3 1.2 4.9-2.2-.2-3.7-1.1-4.8-2.3C9.6 15.6 7.2 17 4 17z" />
            <path d="M9 11L6.5 6.5c2.2.2 4.2 1.2 5.5 2.7" />
          </>
        )}
        {symbol === 'lily' && (
          <>
            <path d="M12 20V8" />
            <path d="M12 8c-2.8-3.8-5.8-2.8-6.5-.5 1.4 1.6 4 2.2 6.5 1.5" />
            <path d="M12 8c2.8-3.8 5.8-2.8 6.5-.5-1.4 1.6-4 2.2-6.5 1.5" />
            <path d="M12 9c-1.8-2.6-1.8-5.2 0-6.5 1.8 1.3 1.8 3.9 0 6.5z" />
            <path d="M8 15c2 .2 3.2 1 4 2.5.8-1.5 2-2.3 4-2.5" />
          </>
        )}
        {symbol === 'crown' && (
          <>
            <path d="M4 17l1.5-8 4 3.5L12 6l2.5 6.5 4-3.5L20 17H4z" />
            <path d="M5 19.5h14" />
            <circle cx="12" cy="4.2" r=".9" fill="currentColor" stroke="none" />
          </>
        )}
        {symbol === 'star' && (
          <>
            <path d="M12 2.5l1.9 6.6L20.5 11l-6.6 1.9L12 21.5l-1.9-8.6L3.5 11l6.6-1.9L12 2.5z" />
            <path d="M7.5 6.5l9 9M16.5 6.5l-9 9" strokeWidth="1" opacity="0.5" />
          </>
        )}
        {symbol === 'anchor' && (
          <>
            <circle cx="12" cy="5.5" r="2" />
            <path d="M12 7.5V20" />
            <path d="M8.5 11h7" />
            <path d="M5.5 14.5c0 3.3 2.9 5.5 6.5 5.5s6.5-2.2 6.5-5.5" />
          </>
        )}
        {symbol === 'chalice' && (
          <>
            <path d="M7 4h10v3.5a5 5 0 0 1-10 0V4z" />
            <path d="M12 12.5V19" />
            <path d="M8 19.5h8" />
            <circle cx="12" cy="2.5" r="1.2" opacity="0.7" />
          </>
        )}
      </svg>
    </span>
  );
}
