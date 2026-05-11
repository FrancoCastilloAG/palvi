import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Line,
} from 'recharts'
import type { Correlation } from '../types/analytics'

interface DataPoint {
  id?: string
  date: string
  metric1Value: number
  metric2Value: number
  index: number
}

interface CorrelationScatterProps {
  data: Array<{ id?: string; date: string; metric1Value: number; metric2Value: number }>
  metric1: string
  metric2: string
  correlation: Correlation
  color?: string
}

/**
 * Calculate linear regression coefficients for trend line
 */
function calculateLinearRegression(points: DataPoint[]) {
  const n = points.length
  if (n < 2) return null

  const sumX = points.reduce((sum, p) => sum + p.metric1Value, 0)
  const sumY = points.reduce((sum, p) => sum + p.metric2Value, 0)
  const sumXY = points.reduce((sum, p) => sum + p.metric1Value * p.metric2Value, 0)
  const sumX2 = points.reduce((sum, p) => sum + p.metric1Value * p.metric1Value, 0)

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n

  return { slope, intercept }
}

/**
 * Calculate R² value from correlation coefficient
 */
function calculateR2(coefficient: number): number {
  return Math.pow(coefficient, 2)
}

/**
 * Determine color based on correlation strength and sign
 */
function getCorrelationColor(coefficient: number, defaultColor?: string): string {
  if (defaultColor) return defaultColor

  const absCoeff = Math.abs(coefficient)

  // Strong correlation
  if (absCoeff > 0.6) {
    return coefficient > 0 ? '#10b981' : '#ef4444' // Green for positive, Red for negative
  }

  // Moderate correlation
  if (absCoeff > 0.3) {
    return coefficient > 0 ? '#f59e0b' : '#ef4444' // Orange/Yellow for positive, Red for negative
  }

  // Weak correlation
  return '#9ca3af' // Gray
}

/**
 * Get correlation strength label
 */
function getStrengthLabel(strength: string): string {
  switch (strength) {
    case 'strong':
      return 'Fuerte'
    case 'moderate':
      return 'Moderada'
    case 'weak':
      return 'Débil'
    case 'none':
      return 'Sin correlación'
    default:
      return 'Desconocida'
  }
}

/**
 * Get trend direction arrow
 */
function getTrendArrow(coefficient: number): string {
  return coefficient > 0 ? '↑' : coefficient < 0 ? '↓' : '→'
}

export function CorrelationScatter({
  data,
  metric1,
  metric2,
  correlation,
  color: defaultColor,
}: CorrelationScatterProps) {
  // Preparar puntos de datos con índices para gradiente de fecha
  const points: DataPoint[] = data.map((d, i) => ({
    id: d.id || `point-${i}`,
    date: d.date,
    metric1Value: d.metric1Value,
    metric2Value: d.metric2Value,
    index: i,
  }))

  // Calculate trend line
  const regression = calculateLinearRegression(points)
  const r2 = calculateR2(correlation.coefficient)

  // Generate trend line points for visualization
  const trendLinePoints = regression
    ? [
        {
          metric1Value: Math.min(...points.map(p => p.metric1Value)),
          metric2Value:
            regression.slope * Math.min(...points.map(p => p.metric1Value)) +
            regression.intercept,
        },
        {
          metric1Value: Math.max(...points.map(p => p.metric1Value)),
          metric2Value:
            regression.slope * Math.max(...points.map(p => p.metric1Value)) +
            regression.intercept,
        },
      ]
    : []

  // Determine color
  const chartColor = getCorrelationColor(correlation.coefficient, defaultColor)

  // Calculate color gradient for points (older = darker, newer = lighter)
  const getPointColor = (index: number): string => {
    const ratio = index / Math.max(points.length - 1, 1)

    if (chartColor === '#10b981') {
      // Green gradient
      const r = Math.round(16 + (220 - 16) * ratio)
      const g = Math.round(185 + (70 - 185) * ratio)
      const b = Math.round(129 + (60 - 129) * ratio)
      return `rgb(${r}, ${g}, ${b})`
    } else if (chartColor === '#ef4444') {
      // Red gradient
      const r = Math.round(239 + (16 - 239) * ratio)
      const g = Math.round(68 + (65 - 68) * ratio)
      const b = Math.round(68 + (65 - 68) * ratio)
      return `rgb(${r}, ${g}, ${b})`
    } else if (chartColor === '#f59e0b') {
      // Orange/Yellow gradient
      const r = Math.round(245 + (16 - 245) * ratio)
      const g = Math.round(158 + (65 - 158) * ratio)
      const b = Math.round(11 + (60 - 11) * ratio)
      return `rgb(${r}, ${g}, ${b})`
    }

    // Gray gradient
    const shade = Math.round(156 + (100 - 156) * ratio)
    return `rgb(${shade}, ${shade}, ${shade})`
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{metric1} vs {metric2}</h3>
          <p className="text-sm text-gray-500 mt-1">
            {getStrengthLabel(correlation.strength)} correlation
          </p>
        </div>

        {/* Stats Box */}
        <div className="bg-gray-50 rounded-lg p-3 text-right">
          <div className="space-y-1">
            <div className="flex items-center justify-end gap-2">
              <span className="text-2xl font-bold" style={{ color: chartColor }}>
                {correlation.coefficient.toFixed(2)}
              </span>
              <span className="text-xl" style={{ color: chartColor }}>
                {getTrendArrow(correlation.coefficient)}
              </span>
            </div>
            <p className="text-xs text-gray-600">
              R² = {r2.toFixed(3)}
            </p>
            <p className="text-xs text-gray-500">
              {getStrengthLabel(correlation.strength)}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />

            <XAxis
              dataKey="metric1Value"
              name={metric1}
              type="number"
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              label={{ value: metric1, position: 'insideBottomRight', offset: -10 }}
            />

            <YAxis
              dataKey="metric2Value"
              name={metric2}
              type="number"
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              label={{ value: metric2, angle: -90, position: 'insideLeft' }}
            />

            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const d = payload[0].payload
                return (
                  <div className="bg-gray-900 text-white text-xs px-3 py-2 rounded shadow-lg">
                    <p className="font-semibold">{d.date}</p>
                    <p className="text-gray-300">
                      {metric1}: {d.metric1Value.toFixed(2)}
                    </p>
                    <p className="text-gray-300">
                      {metric2}: {d.metric2Value.toFixed(2)}
                    </p>
                  </div>
                )
              }}
            />

            {/* Puntos de datos con gradiente de color */}
            <Scatter name="Data Points" data={points}>
              {points.map((point) => (
                <Scatter
                  key={point.id}
                  dataKey="metric2Value"
                  data={[point]}
                  fill={getPointColor(point.index)}
                  fillOpacity={0.7}
                />
              ))}
            </Scatter>

            {/* Trend line */}
            {trendLinePoints.length === 2 && (
              <Line
                type="monotone"
                dataKey="metric2Value"
                data={trendLinePoints}
                stroke={chartColor}
                strokeWidth={2}
                strokeDasharray="5 5"
                strokeOpacity={0.6}
                dot={false}
                isAnimationActive={false}
                name="Trend Line"
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Footer stats */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100">
        <div className="text-center">
          <p className="text-xs text-gray-500">Sample Size</p>
          <p className="text-sm font-semibold text-gray-900">
            {correlation.sampleSize || points.length}
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500">Confidence</p>
          <p className="text-sm font-semibold text-gray-900">
            {correlation.confidence ? `${(correlation.confidence * 100).toFixed(0)}%` : '—'}
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-500">Trend</p>
          <p className="text-sm font-semibold text-gray-900 capitalize">
            {correlation.trend || 'stable'}
          </p>
        </div>
      </div>
    </div>
  )
}
