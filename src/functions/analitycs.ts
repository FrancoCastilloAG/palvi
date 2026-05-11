import type { Dataset, DayEntry, MetricMeta } from '../types/types'

export interface PeriodStats {
  avg: number
  sum: number
  count: number
}

/** Average of non-null values for a metric over a set of days */
export function periodAvg(days: DayEntry[], key: keyof DayEntry['metrics']): number | null {
  const vals = days.map(d => d.metrics[key]).filter((v): v is number => v !== null && v !== undefined)
  if (vals.length === 0) return null
  return vals.reduce((a, b) => a + b, 0) / vals.length
}

export function periodSum(days: DayEntry[], key: keyof DayEntry['metrics']): number {
  return days
    .map(d => d.metrics[key])
    .filter((v): v is number => v !== null && v !== undefined)
    .reduce((a, b) => a + b, 0)
}

/** Win rate over a set of days */
export function winRate(days: DayEntry[]): number | null {
  const won = periodSum(days, 'deals_won')
  const lost = periodSum(days, 'deals_lost')
  const total = won + lost
  return total === 0 ? null : won / total
}

/** Percentage change from a to b, null if a is 0 or null */
export function pctChange(a: number | null, b: number | null): number | null {
  if (a === null || b === null || a === 0) return null
  return (b - a) / a
}

/** Returns last N days and the preceding N days (for comparison) */
export function getWindows(dataset: Dataset, n = 30) {
  const days = dataset.days
  const current = days.slice(-n)
  const previous = days.slice(-(n * 2), -n)
  return { current, previous }
}

export interface Alert {
  id: string
  severity: 'critical' | 'warning' | 'positive'
  title: string
  detail: string
  metric: string
}

/** Generate prioritized alerts for a dataset */
export function computeAlerts(dataset: Dataset): Alert[] {
  const { current, previous } = getWindows(dataset, 30)
  const alerts: Alert[] = []

  // --- Response time ---
  const rtCurr = periodAvg(current, 'avg_response_time_min')
  const rtPrev = periodAvg(previous, 'avg_response_time_min')
  const rtChg = pctChange(rtPrev, rtCurr)
  if (rtCurr !== null && rtChg !== null) {
    if (rtChg > 0.15) {
      alerts.push({
        id: 'response_time_up',
        severity: rtChg > 0.25 ? 'critical' : 'warning',
        title: `Tiempo de respuesta ${Math.round(rtChg * 100)}% más lento`,
        detail: `Subió de ${rtPrev?.toFixed(0)}min a ${rtCurr.toFixed(0)}min en los últimos 30 días. Leads en B2B pierden interés rápido.`,
        metric: 'avg_response_time_min',
      })
    } else if (rtChg < -0.1) {
      alerts.push({
        id: 'response_time_down',
        severity: 'positive',
        title: `Tiempo de respuesta mejoró ${Math.abs(Math.round(rtChg * 100))}%`,
        detail: `Bajó a ${rtCurr.toFixed(0)}min promedio — el equipo responde más rápido a leads.`,
        metric: 'avg_response_time_min',
      })
    }
  }

  // --- Stale deals ---
  const staleCurr = periodAvg(current, 'stale_deals')
  const stalePrev = periodAvg(previous, 'stale_deals')
  const staleChg = pctChange(stalePrev, staleCurr)
  if (staleCurr !== null && staleChg !== null) {
    if (staleChg > 0.2) {
      alerts.push({
        id: 'stale_deals_up',
        severity: staleChg > 0.4 ? 'critical' : 'warning',
        title: `Deals estancados creciendo +${Math.round(staleChg * 100)}%`,
        detail: `Hay ~${Math.round(staleCurr)} deals sin cerrar hace más de 60 días. El pipeline se está congelando.`,
        metric: 'stale_deals',
      })
    } else if (staleChg < -0.1) {
      alerts.push({
        id: 'stale_deals_down',
        severity: 'positive',
        title: `Deals estancados bajaron ${Math.abs(Math.round(staleChg * 100))}%`,
        detail: `El equipo está limpiando el pipeline — de ~${Math.round(stalePrev!)} a ~${Math.round(staleCurr)} deals estancados.`,
        metric: 'stale_deals',
      })
    }
  }

  // --- Win rate ---
  const wrCurr = winRate(current)
  const wrPrev = winRate(previous)
  const wrChg = pctChange(wrPrev, wrCurr)
  if (wrCurr !== null && wrChg !== null) {
    if (wrChg > 0.15) {
      alerts.push({
        id: 'win_rate_up',
        severity: 'positive',
        title: `Win rate mejoró +${Math.round(wrChg * 100)}%`,
        detail: `Subió de ${Math.round(wrPrev! * 100)}% a ${Math.round(wrCurr * 100)}%. El equipo está cerrando mejor.`,
        metric: 'win_rate',
      })
    } else if (wrChg < -0.15) {
      alerts.push({
        id: 'win_rate_down',
        severity: 'critical',
        title: `Win rate cayó ${Math.abs(Math.round(wrChg * 100))}%`,
        detail: `Bajó de ${Math.round(wrPrev! * 100)}% a ${Math.round(wrCurr * 100)}%. Revisar calidad de leads o pitch.`,
        metric: 'win_rate',
      })
    }
  }

  // --- Support tickets ---
  const tickCurr = periodAvg(current, 'support_tickets_opened')
  const tickPrev = periodAvg(previous, 'support_tickets_opened')
  const tickChg = pctChange(tickPrev, tickCurr)
  if (tickCurr !== null && tickChg !== null && tickChg > 0.5) {
    alerts.push({
      id: 'support_tickets_up',
      severity: tickChg > 1.0 ? 'critical' : 'warning',
      title: `Tickets de soporte +${Math.round(tickChg * 100)}%`,
      detail: `Promedio diario de ~${tickCurr.toFixed(0)} tickets vs ~${tickPrev?.toFixed(0)} antes. Puede indicar un problema de producto o onboarding.`,
      metric: 'support_tickets_opened',
    })
  }

  // --- Deal cycle ---
  const dcCurr = periodAvg(current, 'avg_deal_cycle_days')
  const dcPrev = periodAvg(previous, 'avg_deal_cycle_days')
  const dcChg = pctChange(dcPrev, dcCurr)
  if (dcCurr !== null && dcChg !== null) {
    if (dcChg > 0.2) {
      alerts.push({
        id: 'deal_cycle_up',
        severity: 'warning',
        title: `Ciclo de venta más largo +${Math.round(dcChg * 100)}%`,
        detail: `Los deals tardan ~${dcCurr.toFixed(0)} días vs ~${dcPrev?.toFixed(0)} días antes. Revisar etapas del pipeline.`,
        metric: 'avg_deal_cycle_days',
      })
    } else if (dcChg < -0.1) {
      alerts.push({
        id: 'deal_cycle_down',
        severity: 'positive',
        title: `Ciclo de venta más corto (${Math.abs(Math.round(dcChg * 100))}% menos)`,
        detail: `Los deals cierran en ~${dcCurr.toFixed(0)} días — el proceso es más eficiente.`,
        metric: 'avg_deal_cycle_days',
      })
    }
  }

  // Sort: critical first, then warning, then positive
  const order = { critical: 0, warning: 1, positive: 2 }
  alerts.sort((a, b) => order[a.severity] - order[b.severity])

  return alerts.slice(0, 4)
}

/** Compute funnel conversion rates for a period */
export function computeFunnel(days: DayEntry[]) {
  const traffic = periodSum(days, 'traffic')
  const leads = periodSum(days, 'leads_created')
  const qualified = periodSum(days, 'leads_qualified')
  const deals = periodSum(days, 'deals_created')
  const won = periodSum(days, 'deals_won')

  return [
    { label: 'Visitas', value: traffic, rate: 1, unit: 'visits' },
    { label: 'Leads', value: leads, rate: traffic > 0 ? leads / traffic : 0, unit: 'leads' },
    { label: 'Calificados', value: qualified, rate: leads > 0 ? qualified / leads : 0, unit: 'leads' },
    { label: 'Deals', value: deals, rate: qualified > 0 ? deals / qualified : 0, unit: 'deals' },
    { label: 'Ganados', value: won, rate: deals > 0 ? won / deals : 0, unit: 'deals' },
  ]
}

/** Get sparkline data for a metric — last 60 days, weekly averages */
export function getSparklineData(dataset: Dataset, key: keyof DayEntry['metrics']): { date: string; value: number | null }[] {
  return dataset.days.slice(-60).map(d => ({
    date: d.date,
    value: d.metrics[key] as number | null,
  }))
}

/** Get metadata for a metric key */
export function getMetaMeta(dataset: Dataset, key: string): MetricMeta | undefined {
  return dataset.metadata.metrics.find(m => m.key === key)
}

/** Format a number compactly */
export function fmt(n: number | null, unit?: string): string {
  if (n === null || n === undefined) return '—'
  if (unit === 'visits' || unit === 'leads' || unit === 'deals' || unit === 'tickets') {
    return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : Math.round(n).toString()
  }
  if (unit === 'min') return `${n.toFixed(0)} min`
  if (unit === 'hours') return `${n.toFixed(1)} h`
  if (unit === 'days') return `${n.toFixed(1)} d`
  return n.toFixed(1)
}