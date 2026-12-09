export function BrandLogo({
  size = "md",
  showSubtitle = false,
  iconOnly = false,
}: {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  iconOnly?: boolean;
}) {
  const iconClass = size === "lg" ? "size-11" : size === "sm" ? "size-7" : "size-9";
  const titleClass = size === "lg" ? "text-lg" : size === "sm" ? "text-sm" : "text-sm";

  return (
    <div className="flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconClass} shrink-0 rounded-xl shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="lf-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id="lf-logo-spark" x1="20" y1="12" x2="44" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#lf-logo-bg)" />
        <path
          d="M34.5 13C34.5 13 43 20.5 43 29.5C43 35.85 38.07 41 32 41C25.93 41 21 35.85 21 29.5C21 25.2 23.15 21.3 26.2 18.8C26.2 22.1 28.4 24.2 30.8 24.2C30.8 19.6 32.6 15.6 34.5 13Z"
          fill="url(#lf-logo-spark)"
        />
        <path
          d="M18 45H46C47.1 45 48 45.9 48 47C48 48.1 47.1 49 46 49H18C16.9 49 16 48.1 16 47C16 45.9 16.9 45 18 45Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
      </svg>
      {!iconOnly && (
        <div className="leading-tight min-w-0">
          <div className={`${titleClass} font-bold tracking-tight truncate`} style={{ fontFamily: "var(--font-display)" }}>
            Lead Forge
          </div>
          {showSubtitle && <div className="text-[11px] text-muted-foreground truncate">Lead Engine</div>}
        </div>
      )}
    </div>
  );
}
