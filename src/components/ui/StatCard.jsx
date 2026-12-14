export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accentClass = 'bg-violet-100 text-violet-600',
}) {
  return (
    <div className="rounded-2xl bg-white border border-violet-100/90 p-5 shadow-sm hover:shadow-md hover:border-violet-200 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs font-medium text-slate-500 mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${accentClass}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  )
}
