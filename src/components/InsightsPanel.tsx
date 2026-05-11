'use client'

import { useState, useEffect } from 'react'
import { MdTrendingUp, MdWarning, MdInfoOutline, MdCheckCircle } from 'react-icons/md'
import type { Insight } from '../types/analytics'

interface InsightsPanelProps {
  insights: Insight[]
  onActionClick?: (insight: Insight) => void
}

const SEVERITY_ORDER = { critical: 0, warning: 1, positive: 2, info: 3 }
const SEVERITY_COLORS = {
  critical: 'border-l-red-600 bg-red-50',
  warning: 'border-l-yellow-500 bg-yellow-50',
  positive: 'border-l-green-600 bg-green-50',
  info: 'border-l-blue-500 bg-blue-50',
}

const ICON_COMPONENTS = {
  trend: MdTrendingUp,
  divergence: MdWarning,
  correlation: MdCheckCircle,
  alert: MdInfoOutline,
}

const ICON_COLORS = {
  trend: 'text-green-600',
  divergence: 'text-yellow-500',
  correlation: 'text-blue-500',
  alert: 'text-red-600',
}

export function InsightsPanel({ insights, onActionClick }: InsightsPanelProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const sorted = [...insights]
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .slice(0, 6)

  if (sorted.length === 0) {
    return (
      <div
        className={`rounded-lg border border-gray-200 bg-white p-8 text-center transition-opacity duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}
      >
        <p className="text-sm text-gray-500">
          No insights at this time — business metrics look healthy
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-1">
      {sorted.map((insight, idx) => {
        const Icon = ICON_COMPONENTS[insight.type]
        const iconColor = ICON_COLORS[insight.type]
        const colorClass = SEVERITY_COLORS[insight.severity]

        return (
          <div
            key={insight.id}
            className={`border-l-4 rounded-lg border-gray-100 bg-white p-4 shadow-sm transition-all duration-500 ${colorClass}`}
            style={{
              animation: mounted ? `fadeIn 0.5s ease-out ${idx * 0.1}s forwards` : 'none',
              opacity: mounted ? 1 : 0,
            }}
          >
            <div className="flex gap-3">
              <div className={`flex-shrink-0 ${iconColor}`}>
                <Icon size={20} className="mt-0.5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 text-sm">{insight.title}</h3>
                <p className="text-gray-600 text-sm mt-1 leading-relaxed">
                  {insight.description}
                </p>
                {insight.action && (
                  <button
                    onClick={() => onActionClick?.(insight)}
                    className="mt-2 inline-flex text-xs font-medium px-3 py-1.5 rounded-md bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    {insight.action}
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      })}

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
