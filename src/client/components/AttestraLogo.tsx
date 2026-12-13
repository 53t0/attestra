export function AttestraLogo({
  size = 28,
  showWordmark = true,
  inverted = false,
}: {
  size?: number;
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Back document layer */}
        <rect
          x="7"
          y="3"
          width="19"
          height="22"
          rx="3"
          className={inverted ? "fill-teal-900" : "fill-slate-200 dark:fill-slate-700"}
        />
        {/* Front document layer */}
        <rect
          x="4"
          y="7"
          width="19"
          height="22"
          rx="3"
          className={inverted ? "fill-white" : "fill-slate-900 dark:fill-slate-100"}
        />
        {/* Precision attestation beam / check mark */}
        <path
          d="M9.5 18.2L12.6 21.2L18.8 14.2"
          stroke={inverted ? "#0F766E" : "#14B8A6"}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Verification seal dot */}
        <circle cx="24.5" cy="9.5" r="4" fill="#0F766E" />
        <circle cx="24.5" cy="9.5" r="1.6" fill="#FFFFFF" />
      </svg>
      {showWordmark && (
        <span
          className={`text-base font-semibold tracking-tight ${
            inverted ? "text-white" : "text-slate-900 dark:text-white"
          }`}
        >
          Attestra
        </span>
      )}
    </span>
  );
}
