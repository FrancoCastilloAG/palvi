import { fmt } from '../functions/analitycs'

interface FunnelStep {
  label: string
  value: number
  rate: number
  unit: string
}

interface FunnelViewProps {
  steps: FunnelStep[]
}

const FUNNEL_COLORS = [
  { bg: 'bg-indigo-600', text: 'text-white', bar: 'bg-indigo-100' },
  { bg: 'bg-indigo-500', text: 'text-white', bar: 'bg-indigo-100' },
  { bg: 'bg-violet-500', text: 'text-white', bar: 'bg-violet-100' },
  { bg: 'bg-violet-600', text: 'text-white', bar: 'bg-violet-100' },
  { bg: 'bg-emerald-600', text: 'text-white', bar: 'bg-emerald-100' },
]

export function FunnelView({ steps }: FunnelViewProps) {
  const maxVal = steps[0]?.value ?? 1

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-4">Embudo (últimos 30 días)</p>
      <div className="space-y-2">
        {steps.map((step, i) => {
          const widthPct = maxVal > 0 ? (step.value / maxVal) * 100 : 0
          const col = FUNNEL_COLORS[i] ?? FUNNEL_COLORS[0]
          const convLabel = i === 0
            ? null
            : `${(step.rate * 100).toFixed(1)}% de ${steps[i - 1].label.toLowerCase()}`

          return (
            <div key={step.label}>
              {convLabel && (
                <p className="text-xs text-gray-400 text-right mb-0.5 pr-1">{convLabel}</p>
              )}
              <div className="flex items-center gap-3">
                <span className="w-20 text-xs text-gray-500 text-right shrink-0">{step.label}</span>
                <div className={`relative flex-1 rounded-full h-7 ${col.bar}`}>
                  <div
                    className={`absolute left-0 top-0 h-7 rounded-full ${col.bg} flex items-center justify-end pr-2 transition-all duration-500`}
                    style={{ width: `${Math.max(widthPct, 2)}%` }}
                  >
                    <span className={`text-xs font-bold ${col.text} whitespace-nowrap`}>
                      {fmt(step.value, step.unit)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
