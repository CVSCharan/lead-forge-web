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
  const titleClass = size === "lg" ? "text-lg" : "text-sm";

  return (
    <div className="flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconClass} shrink-0 rounded-xl shadow-md`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="lf-obsidian" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="lf-prism" x1="14" y1="16" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
          <linearGradient id="lf-apex" x1="36" y1="10" x2="52" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#lf-obsidian)" />
        <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.5" />
        {/* Forged geometric funnel / anvil prism */}
        <path
          d="M15 20L32 14L49 20L36.5 34.5V48L27.5 52V34.5L15 20Z"
          fill="url(#lf-prism)"
          fillOpacity="0.92"
        />
        {/* Crisp inner facet highlight */}
        <path d="M32 14L49 20L36.5 34.5L32 28V14Z" fill="#FFFFFF" fillOpacity="0.18" />
        {/* Precision spark / target star at top-right */}
        <path
          d="M46 11L47.8 15.2L52 17L47.8 18.8L46 23L44.2 18.8L40 17L44.2 15.2L46 11Z"
          fill="url(#lf-apex)"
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
