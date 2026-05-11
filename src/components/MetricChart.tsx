import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import type { DayEntry } from '../types/types'

interface MetricChartProps {
  days: DayEntry[]
  metricKey: keyof DayEntry['metrics']
  label: string
  unit: string
  color: string
  direction: 'higher_is_better' | 'lower_is_better'
  windowDays?: number
}

export function MetricChart({ days, metricKey, label, unit, color, windowDays = 7 }: MetricChartProps) {
  const data = days
    .map((_, i) => {
      if (i < windowDays - 1) return null
      const window = days.slice(i - windowDays + 1, i + 1)
      const vals = window
        .map(d => d.metrics[metricKey])
        .filter((v): v is number => v !== null && v !== undefined)
      if (vals.length === 0) return null
      return {
        date: days[i].date.slice(5),
        value: +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2),
      }
    })
    .filter(Boolean)

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">{label}</p>
      <p className="text-xs text-gray-400 mb-3">Media móvil {windowDays} días</p>
      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-chart-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              interval={Math.floor(data.length / 5)}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              tickFormatter={v => unit === 'min' ? `${v}m` : unit === 'hours' ? `${v}h` : unit === 'days' ? `${v}d` : String(v)}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const val = payload[0].value
                const fmt = unit === 'min' ? `${val} min` : unit === 'hours' ? `${val} h` : unit === 'days' ? `${val} d` : String(val)
                return (
                  <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded shadow">
                    <p className="font-bold">{fmt}</p>
                    <p className="text-gray-400">{payload[0].payload.date}</p>
                  </div>
                )
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#grad-chart-${metricKey})`}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
