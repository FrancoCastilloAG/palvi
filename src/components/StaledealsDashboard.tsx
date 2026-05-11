'use client'

import { useEffect, useState } from 'react'
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts'
import { MdTrendingUp, MdTrendingDown, MdWarning, MdCheckCircle } from 'react-icons/md'

export interface DayEntry {
  date: string
  value: number
}

interface StaledealsDashboardProps {
  currentCount: number
  previousCount: number
  totalDeals: number
  trend: 'increasing' | 'decreasing' | 'stable'
  days: DayEntry[]
}

export function StaledealsDashboard({
  currentCount,
  previousCount,
  totalDeals,
  trend,
  days,
}: StaledealsDashboardProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const percentageOfPipeline = totalDeals > 0 ? Math.round((currentCount / totalDeals) * 100) : 0
  const countChange = currentCount - previousCount
  const countChangeText = countChange > 0 ? `+${countChange}` : `${countChange}`

  // Status determination
  let status: 'critical' | 'alert' | 'normal'
  let statusBgColor: string
  let statusTextColor: string
  let statusLabel: string

  if (currentCount > 20 || percentageOfPipeline >= 20) {
    status = 'critical'
    statusBgColor = 'bg-red-100'
    statusTextColor = 'text-red-700'
    statusLabel = 'Crítico'
  } else if (currentCount >= 10) {
    status = 'alert'
    statusBgColor = 'bg-yellow-100'
    statusTextColor = 'text-yellow-700'
    statusLabel = 'Alerta'
  } else {
    status = 'normal'
    statusBgColor = 'bg-green-100'
    statusTextColor = 'text-green-700'
    statusLabel = 'Normal'
  }

  // Trend styling
  let trendColor: string
  let trendBgColor: string
  let TrendIcon
  let trendArrow: string

  if (trend === 'increasing') {
    trendColor = 'text-red-600'
    trendBgColor = 'bg-red-50'
    TrendIcon = MdTrendingUp
    trendArrow = '↑'
  } else if (trend === 'decreasing') {
    trendColor = 'text-green-600'
    trendBgColor = 'bg-green-50'
    TrendIcon = MdTrendingDown
    trendArrow = '↓'
  } else {
    trendColor = 'text-gray-500'
    trendBgColor = 'bg-gray-50'
    TrendIcon = null
    trendArrow = '='
  }

  const clean = days.filter((d) => d.value !== null)

  return (
    <div
      className={`
        col-span-2 bg-red-50 rounded-xl border border-red-200 shadow-md p-6
        flex flex-col gap-5 transition-all duration-300 ease-out
        ${mounted ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}
      `}
    >
      {/* Main KPI Section */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">
            Oportunidades Rezagadas
          </p>
          <p className="text-5xl font-black text-red-600 tabular-nums leading-tight">
            {currentCount}
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Deals sin cerrar &gt; 60 días{' '}
            <span className="font-semibold text-red-600">({percentageOfPipeline}% del pipeline)</span>
          </p>
        </div>

        {/* Trend Indicator */}
        <div
          className={`
            flex flex-col items-center justify-center rounded-lg p-3 min-w-fit
            ${trendBgColor}
          `}
        >
          {TrendIcon ? (
            <TrendIcon size={24} className={trendColor} />
          ) : (
            <span className={`text-2xl font-bold ${trendColor}`}>{trendArrow}</span>
          )}
          <p className={`text-xs font-bold mt-1 ${trendColor}`}>{countChangeText}</p>
          <p className="text-xs text-gray-600 mt-0.5 whitespace-nowrap">vs. período anterior</p>
        </div>
      </div>

      {/* Sparkline Chart */}
      {clean.length > 1 && (
        <div className="h-16 -mx-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={clean} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="red-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke="#dc2626"
                strokeWidth={2}
                fill="url(#red-gradient)"
                dot={false}
                isAnimationActive={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #4b5563',
                  borderRadius: '0.5rem',
                  padding: '0.5rem 0.75rem',
                }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const d = payload[0].payload
                  return (
                    <div className="text-white text-xs">
                      <p className="font-semibold">{d.value} deals</p>
                      <p className="text-gray-400">{d.date}</p>
                    </div>
                  )
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Status Indicator */}
      <div
        className={`
          flex items-center gap-3 rounded-lg px-4 py-3
          ${statusBgColor}
        `}
      >
        {status === 'critical' ? (
          <MdWarning size={20} className={statusTextColor} />
        ) : (
          <MdCheckCircle size={20} className={statusTextColor} />
        )}
        <div className="flex-1">
          <p className={`text-sm font-bold ${statusTextColor}`}>{statusLabel}</p>
          <p className="text-xs text-gray-600">
            {status === 'critical'
              ? 'Requiere atención inmediata'
              : status === 'alert'
                ? 'Monitorear de cerca'
                : 'Situación bajo control'}
          </p>
        </div>
        {status === 'critical' && (
          <div className="animate-pulse">
            <div className="w-3 h-3 bg-red-600 rounded-full"></div>
          </div>
        )}
      </div>
    </div>
  )
}
