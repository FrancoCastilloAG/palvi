'use client'

import { useMemo } from 'react'
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts'
import { MdCheckCircle, MdWarning, MdCancel } from 'react-icons/md'

interface Metric {
  name: string
  actual: number
  target: number
  unit: string
  status?: 'green' | 'yellow' | 'red'
  direction?: 'higher_is_better' | 'lower_is_better'
  sparkData?: { date: string; value: number | null }[]
}

interface MetricsComparisonProps {
  metrics?: Metric[]
  timeWindow?: string
}

const defaultMetrics: Metric[] = [
  {
    name: 'Win Rate',
    actual: 32,
    target: 35,
    unit: '%',
    direction: 'higher_is_better',
  },
  {
    name: 'Response Time',
    actual: 35,
    target: 30,
    unit: 'min',
    direction: 'lower_is_better',
  },
  {
    name: 'Lead-to-Deal Conversion',
    actual: 9.2,
    target: 10,
    unit: '%',
    direction: 'higher_is_better',
  },
  {
    name: 'Support Resolution Time',
    actual: 28,
    target: 24,
    unit: 'hours',
    direction: 'lower_is_better',
  },
]

function getStatusAndColor(actual: number, target: number, direction: 'higher_is_better' | 'lower_is_better' = 'higher_is_better') {
  let percentage: number
  let status: 'green' | 'yellow' | 'red'

  if (direction === 'higher_is_better') {
    percentage = (actual / target) * 100
    if (percentage >= 100) {
      status = 'green'
    } else if (percentage >= 80) {
      status = 'yellow'
    } else {
      status = 'red'
    }
  } else {
    // lower_is_better
    percentage = (target / actual) * 100
    if (percentage >= 100) {
      status = 'green'
    } else if (percentage >= 80) {
      status = 'yellow'
    } else {
      status = 'red'
    }
  }

  const colorMap = {
    green: 'bg-emerald-500',
    yellow: 'bg-amber-500',
    red: 'bg-red-500',
  }

  return { status, color: colorMap[status] }
}

function getStatusIcon(status: 'green' | 'yellow' | 'red') {
  switch (status) {
    case 'green':
      return <MdCheckCircle className="w-5 h-5 text-emerald-600" />
    case 'yellow':
      return <MdWarning className="w-5 h-5 text-amber-500" />
    case 'red':
      return <MdCancel className="w-5 h-5 text-red-600" />
  }
}

function formatDifference(actual: number, target: number, unit: string, direction: 'higher_is_better' | 'lower_is_better') {
  const diff = actual - target
  const isPositive = direction === 'higher_is_better' ? diff > 0 : diff < 0

  let displayValue: string
  if (unit === '%') {
    displayValue = `${diff > 0 ? '+' : ''}${diff.toFixed(1)}${unit}`
  } else if (unit === 'min') {
    displayValue = `${diff > 0 ? '+' : ''}${diff.toFixed(0)} min`
  } else if (unit === 'hours') {
    displayValue = `${diff > 0 ? '+' : ''}${diff.toFixed(1)} h`
  } else {
    displayValue = `${diff > 0 ? '+' : ''}${diff.toFixed(1)} ${unit}`
  }

  const textColor = isPositive ? 'text-emerald-600' : 'text-red-600'

  return { displayValue, textColor }
}

export function MetricsComparison({ metrics = defaultMetrics, timeWindow = 'Last 30 days' }: MetricsComparisonProps) {
  const enrichedMetrics = useMemo(
    () =>
      metrics.map(m => {
        const direction = m.direction || 'higher_is_better'
        const { status, color } = getStatusAndColor(m.actual, m.target, direction)
        return { ...m, status, color, direction }
      }),
    [metrics]
  )

  return (
    <div className="w-full max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-gray-900">Metrics vs Targets</h2>
        <p className="text-sm text-gray-500">{timeWindow}</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {enrichedMetrics.map((metric, idx) => (
          <div key={idx} className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
            {/* Metric Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                {getStatusIcon(metric.status!)}
                <div>
                  <p className="text-sm font-semibold text-gray-900">{metric.name}</p>
                  <p className="text-xs text-gray-500">{metric.unit}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900">{metric.actual.toFixed(1)}</p>
                <p className="text-xs text-gray-500">Target: {metric.target.toFixed(1)}</p>
              </div>
            </div>

            {/* Bar Chart Comparison */}
            <div className="mb-4">
              {/* Bars Container */}
              <div className="space-y-2">
                {/* Actual Bar */}
                <div className="flex items-center gap-2">
                  <div className="w-16 text-xs font-medium text-gray-600 text-right">Actual</div>
                  <div className="flex-1 h-8 bg-gray-100 rounded-md overflow-hidden">
                    <div
                      className={`h-full ${metric.color} transition-all`}
                      style={{ width: `${Math.min((metric.actual / metric.target) * 100, 100)}%` }}
                    />
                  </div>
                  <div className="w-12 text-xs font-semibold text-gray-900 text-right">{metric.actual.toFixed(1)}</div>
                </div>

                {/* Target Bar (outline) */}
                <div className="flex items-center gap-2">
                  <div className="w-16 text-xs font-medium text-gray-600 text-right">Target</div>
                  <div className="flex-1 h-8 border-2 border-gray-300 rounded-md bg-gray-50" />
                  <div className="w-12 text-xs font-semibold text-gray-600 text-right">{metric.target.toFixed(1)}</div>
                </div>
              </div>
            </div>

            {/* Difference Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-500">Difference:</span>
              </div>
              <span className={`text-sm font-semibold ${formatDifference(metric.actual, metric.target, metric.unit, metric.direction!).textColor}`}>
                {formatDifference(metric.actual, metric.target, metric.unit, metric.direction!).displayValue}
              </span>
            </div>

            {/* Sparkline Chart (if data provided) */}
            {metric.sparkData && metric.sparkData.length > 2 && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">7-day trend</p>
                <div className="h-12">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metric.sparkData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id={`grad-spark-${idx}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={metric.color} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={metric.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke={metric.color}
                        strokeWidth={1.5}
                        fill={`url(#grad-spark-${idx})`}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111827',
                          border: 'none',
                          borderRadius: '0.375rem',
                          padding: '0.5rem',
                        }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null
                          const d = payload[0].payload
                          return (
                            <div className="text-xs text-white">
                              <p className="font-semibold">{d.value ? d.value.toFixed(1) : '—'}</p>
                              <p className="text-gray-400">{d.date}</p>
                            </div>
                          )
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
