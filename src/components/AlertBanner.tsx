import { MdWarningAmber, MdTrendingUp, MdInfoOutline } from 'react-icons/md'
import type { Alert } from '../functions/analitycs'

interface AlertBannerProps {
  alerts: Alert[]
}

const severityConfig = {
  critical: {
    bg: 'bg-red-50 border-red-200',
    icon: 'text-red-500',
    title: 'text-red-800',
    detail: 'text-red-700',
    IconComponent: MdWarningAmber,
  },
  warning: {
    bg: 'bg-amber-50 border-amber-200',
    icon: 'text-amber-500',
    title: 'text-amber-800',
    detail: 'text-amber-700',
    IconComponent: MdInfoOutline,
  },
  positive: {
    bg: 'bg-emerald-50 border-emerald-200',
    icon: 'text-emerald-500',
    title: 'text-emerald-800',
    detail: 'text-emerald-700',
    IconComponent: MdTrendingUp,
  },
}

export function AlertBanner({ alerts }: AlertBannerProps) {
  if (alerts.length === 0) return null

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400">Señales del período</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {alerts.map(alert => {
          const cfg = severityConfig[alert.severity]
          const Icon = cfg.IconComponent
          return (
            <div key={alert.id} className={`flex gap-3 rounded-lg border p-3 ${cfg.bg}`}>
              <Icon size={20} className={`${cfg.icon} mt-0.5 shrink-0`} />
              <div>
                <p className={`text-sm font-semibold ${cfg.title}`}>{alert.title}</p>
                <p className={`text-xs mt-0.5 ${cfg.detail}`}>{alert.detail}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
