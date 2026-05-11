import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import type { DayEntry } from '../types/types'

interface WinRateChartProps {
  days: DayEntry[]
  windowDays?: number
}

export function WinRateChart({ days, windowDays = 14 }: WinRateChartProps) {
  const data = days
    .map((_, i) => {
      if (i < windowDays - 1) return null
      const window = days.slice(i - windowDays + 1, i + 1)
      const won = window.reduce((a, d) => a + d.metrics.deals_won, 0)
      const lost = window.reduce((a, d) => a + d.metrics.deals_lost, 0)
      const total = won + lost
      if (total === 0) return null
      return {
        date: days[i].date.slice(5),
        winRate: Math.round((won / total) * 100),
      }
    })
    .filter(Boolean)

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">
        Win rate (rolling {windowDays}d)
      </p>
      <p className="text-xs text-gray-400 mb-3">Deals ganados / (ganados + perdidos)</p>
      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              interval={Math.floor(data.length / 5)}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              tickFormatter={v => `${v}%`}
              domain={[0, 100]}
            />
            <ReferenceLine y={50} stroke="#d1d5db" strokeDasharray="4 4" label={{ value: '50%', fontSize: 10, fill: '#d1d5db' }} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                return (
                  <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded shadow">
                    <p className="font-bold">{payload[0].value}% win rate</p>
                    <p className="text-gray-400">{payload[0].payload.date}</p>
                  </div>
                )
              }}
            />
            <Line
              type="monotone"
              dataKey="winRate"
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
