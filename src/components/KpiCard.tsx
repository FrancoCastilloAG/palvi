import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts'
import { MdTrendingUp, MdTrendingDown } from 'react-icons/md'
import { fmt, pctChange } from '../functions/analitycs'

interface KpiCardProps {
  label: string
  value: number | null
  prevValue: number | null
  unit: string
  direction: 'higher_is_better' | 'lower_is_better'
  sparkData: { date: string; value: number | null }[]
  description?: string
}

export function KpiCard({ label, value, prevValue, unit, direction, sparkData, description }: KpiCardProps) {
  const chg = pctChange(prevValue, value)

  let trendColor = 'text-gray-400'
  let TrendIcon = null
  let areaColor = '#6b7280'

  if (chg !== null && Math.abs(chg) > 0.02) {
    const isUp = chg > 0
    const isGood = direction === 'higher_is_better' ? isUp : !isUp
    if (isGood) {
      trendColor = 'text-emerald-600'
      areaColor = '#10b981'
      TrendIcon = MdTrendingUp
    } else {
      trendColor = 'text-red-500'
      areaColor = '#ef4444'
      TrendIcon = MdTrendingDown
    }
  }

  const clean = sparkData.filter(d => d.value !== null)

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2 hover:shadow-md transition-shadow">
      <p className="text-xs text-gray-400 font-medium truncate" title={description}>{label}</p>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-bold text-gray-900 tabular-nums">{fmt(value, unit)}</p>
        {chg !== null && Math.abs(chg) > 0.02 && TrendIcon && (
          <div className={`flex items-center gap-0.5 text-xs font-semibold ${trendColor}`}>
            <TrendIcon size={16} />
            <span>{chg > 0 ? '+' : ''}{Math.round(chg * 100)}%</span>
          </div>
        )}
      </div>

      {clean.length > 2 && (
        <div className="h-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={clean} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`grad-${label}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={areaColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={areaColor}
                strokeWidth={1.5}
                fill={`url(#grad-${label})`}
                dot={false}
                isAnimationActive={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0].payload
                  return (
                    <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded shadow">
                      <p>{fmt(d.value, unit)}</p>
                      <p className="text-gray-400">{d.date}</p>
                    </div>
                  )
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="text-xs text-gray-400">
        vs período anterior: {prevValue !== null ? fmt(prevValue, unit) : '—'}
      </p>
    </div>
  )
}
