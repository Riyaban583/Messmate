const accentStyles = {
  primary: "bg-primary-50 text-primary border-primary-100",
  secondary: "bg-secondary-50 text-secondary border-secondary-100",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  rose: "bg-rose-50 text-rose-600 border-rose-200",
};

export default function KpiCard({ label, value, subtitle, icon: Icon, accent = "primary" }) {
  const iconStyle = accentStyles[accent] || accentStyles.primary;

  return (
    <div className="card group hover:-translate-y-0.5 hover:border-primary/30 transition-all duration-200 bg-white">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted block truncate">
            {label}
          </span>
          <p className="text-numeric">{value}</p>
          {subtitle && (
            <p className="text-[11px] font-medium text-ink-secondary truncate">{subtitle}</p>
          )}
        </div>

        {Icon && (
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${iconStyle}`}>
            <Icon size={19} />
          </div>
        )}
      </div>
    </div>
  );
}
