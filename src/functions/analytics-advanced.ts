import type { Dataset, DayEntry } from '../types/types'
import { periodAvg, periodSum, winRate, pctChange, getWindows } from './analitycs'

/** Represents a bottleneck in the funnel with conversion metrics */
export interface Bottleneck {
  stage: string
  conversionRate: number | null
  previousRate: number | null
  change: number | null
  severity: 'critical' | 'warning' | 'low'
  insight: string
}

/** Correlation between two metrics */
export interface Correlation {
  metric1: string
  metric2: string
  coefficient: number // -1 to 1
  strength: 'strong' | 'moderate' | 'weak' | 'none'
}

/** Trend data for a metric over periods */
export interface Trend {
  period: number
  value: number | null
  change: number | null
}

/** Business insight with priority and explanation */
export interface Insight {
  title: string
  detail: string
  priority: 'critical' | 'high' | 'medium'
  metric: string
  action: string
}

/** Overall business health score */
export interface HealthScore {
  score: number // 0-100
  trend: 'improving' | 'stable' | 'declining'
  components: {
    sales: number
    efficiency: number
    quality: number
    support: number
  }
}

export type TimeWindow = '7d' | '14d' | '30d' | '90d' | 'all'

/** Detects biggest conversion drops in the funnel by comparing current vs previous period */
export function bottleneckAnalysis(days: DayEntry[]): Bottleneck[] {
  if (days.length === 0) return []

  // Split into current and previous half for comparison
  const mid = Math.floor(days.length / 2)
  const current = days.slice(mid)
  const previous = days.slice(0, mid)

  // Calculate funnel stages
  const calculateFunnel = (period: DayEntry[]) => {
    const traffic = periodSum(period, 'traffic')
    const leads = periodSum(period, 'leads_created')
    const qualified = periodSum(period, 'leads_qualified')
    const deals = periodSum(period, 'deals_created')
    const won = periodSum(period, 'deals_won')

    return {
      traffic,
      leads: leads > 0 ? leads / traffic : null,
      qualified: qualified > 0 ? qualified / leads : null,
      deals: deals > 0 ? deals / qualified : null,
      won: won > 0 ? won / deals : null,
    }
  }

  const currFunnel = calculateFunnel(current)
  const prevFunnel = calculateFunnel(previous)

  const bottlenecks: Bottleneck[] = []

  // Analyze each stage
  const stages = [
    { key: 'leads', label: 'Visitas → Leads', threshold: 0.1 },
    { key: 'qualified', label: 'Leads → Calificados', threshold: 0.15 },
    { key: 'deals', label: 'Calificados → Deals', threshold: 0.15 },
    { key: 'won', label: 'Deals → Ganados', threshold: 0.2 },
  ]

  for (const stage of stages) {
    const curr = currFunnel[stage.key as keyof typeof currFunnel] as number | null
    const prev = prevFunnel[stage.key as keyof typeof prevFunnel] as number | null

    if (curr === null || prev === null) continue

    const change = pctChange(prev, curr)
    if (change === null) continue

    // Flag bottlenecks where conversion dropped significantly
    if (change < -stage.threshold) {
      const severity: 'critical' | 'warning' | 'low' =
        change < -0.3 ? 'critical' : change < -0.15 ? 'warning' : 'low'

      bottlenecks.push({
        stage: stage.label,
        conversionRate: curr,
        previousRate: prev,
        change,
        severity,
        insight: `Conversión cayó ${Math.abs(Math.round(change * 100))}% en esta etapa`,
      })
    }
  }

  // Sort by severity and impact
  bottlenecks.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, low: 2 }
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[a.severity] - severityOrder[b.severity]
    }
    return (b.change ?? 0) - (a.change ?? 0)
  })

  return bottlenecks.slice(0, 3) // Return top 3 bottlenecks
}

/** Analyzes correlations between key business metrics */
export function correlationAnalysis(dataset: Dataset): Correlation[] {
  const days = dataset.days
  if (days.length < 2) return []

  // Helper: Calculate Pearson correlation coefficient
  const calculateCorrelation = (
    metric1Values: (number | null)[],
    metric2Values: (number | null)[]
  ): number | null => {
    const pairs = metric1Values
      .map((v1, i) => (v1 !== null && metric2Values[i] !== null ? [v1, metric2Values[i]!] : null))
      .filter((p): p is [number, number] => p !== null)

    if (pairs.length < 2) return null

    const mean1 = pairs.reduce((a, p) => a + p[0], 0) / pairs.length
    const mean2 = pairs.reduce((a, p) => a + p[1], 0) / pairs.length

    const cov = pairs.reduce((a, p) => a + (p[0] - mean1) * (p[1] - mean2), 0) / pairs.length
    const std1 = Math.sqrt(pairs.reduce((a, p) => a + (p[0] - mean1) ** 2, 0) / pairs.length)
    const std2 = Math.sqrt(pairs.reduce((a, p) => a + (p[1] - mean2) ** 2, 0) / pairs.length)

    if (std1 === 0 || std2 === 0) return null
    return cov / (std1 * std2)
  }

  const correlations: Correlation[] = []

  // Key metric pairs to analyze
  const pairs = [
    { m1: 'avg_response_time_min', m2: 'deals_won', label1: 'Response Time', label2: 'Deals Won' },
    {
      m1: 'avg_response_time_min',
      m2: 'deals_lost',
      label1: 'Response Time',
      label2: 'Deals Lost',
    },
    { m1: 'leads_created', m2: 'deals_won', label1: 'Leads', label2: 'Deals Won' },
    { m1: 'avg_deal_cycle_days', m2: 'deals_won', label1: 'Deal Cycle', label2: 'Deals Won' },
    {
      m1: 'support_tickets_opened',
      m2: 'deals_lost',
      label1: 'Support Tickets',
      label2: 'Deals Lost',
    },
  ]

  for (const pair of pairs) {
    const m1Values = days.map(d => d.metrics[pair.m1 as keyof typeof d.metrics] as number | null)
    const m2Values = days.map(d => d.metrics[pair.m2 as keyof typeof d.metrics] as number | null)

    const coef = calculateCorrelation(m1Values, m2Values)
    if (coef === null) continue

    const strength =
      Math.abs(coef) > 0.7
        ? 'strong'
        : Math.abs(coef) > 0.4
          ? 'moderate'
          : Math.abs(coef) > 0.2
            ? 'weak'
            : 'none'

    correlations.push({
      metric1: pair.label1,
      metric2: pair.label2,
      coefficient: Math.round(coef * 100) / 100,
      strength,
    })
  }

  // Sort by strength
  correlations.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient))

  return correlations
}

/** Analyzes trend for a specific metric over N periods */
export function trendAnalysis(
  days: DayEntry[],
  metric: string,
  periods: number
): object {
  if (days.length === 0) return { trend: [], analysis: null }

  const periodSize = Math.ceil(days.length / periods)
  if (periodSize < 1) return { trend: [], analysis: null }

  const trend: Trend[] = []

  for (let i = 0; i < periods; i++) {
    const start = i * periodSize
    const end = Math.min((i + 1) * periodSize, days.length)
    const periodDays = days.slice(start, end)

    if (periodDays.length === 0) break

    const value = periodAvg(periodDays, metric as keyof DayEntry['metrics'])
    const prevValue = i === 0 ? null : trend[trend.length - 1]?.value ?? null

    trend.push({
      period: i + 1,
      value,
      change: prevValue !== null && value !== null ? pctChange(prevValue, value) : null,
    })
  }

  // Analyze overall trend direction
  const nonNullTrends = trend.filter(t => t.value !== null)
  const firstHalf = nonNullTrends.slice(0, Math.ceil(nonNullTrends.length / 2))
  const secondHalf = nonNullTrends.slice(Math.ceil(nonNullTrends.length / 2))

  const firstAvg = firstHalf.length > 0 ? firstHalf.reduce((a, t) => a + (t.value ?? 0), 0) / firstHalf.length : null
  const secondAvg = secondHalf.length > 0 ? secondHalf.reduce((a, t) => a + (t.value ?? 0), 0) / secondHalf.length : null

  const direction =
    firstAvg !== null && secondAvg !== null
      ? pctChange(firstAvg, secondAvg)
      : null

  return {
    trend,
    direction,
    analysis: {
      improving: direction !== null && direction > 0.05,
      declining: direction !== null && direction < -0.05,
      stable: direction !== null && Math.abs(direction) <= 0.05,
    },
  }
}

/** Generates 5-6 prioritized business insights based on dataset analysis */
export function generateInsights(dataset: Dataset, timeWindow: string): Insight[] {
  const { current, previous } = getWindows(dataset, timeWindow === '7d' ? 7 : 30)
  if (current.length === 0) return []

  const insights: Insight[] = []

  // --- Response time impact ---
  const rtCurr = periodAvg(current, 'avg_response_time_min')
  const rtPrev = periodAvg(previous, 'avg_response_time_min')
  const rtChg = pctChange(rtPrev, rtCurr)

  if (rtCurr !== null && rtChg !== null && rtChg > 0.2) {
    insights.push({
      title: 'Response time is slowing down',
      detail: `Increased by ${Math.round(rtChg * 100)}% (${rtCurr?.toFixed(0)}min avg). Fast response = higher conversion.`,
      priority: rtChg > 0.35 ? 'critical' : 'high',
      metric: 'avg_response_time_min',
      action: 'Train team to respond within first 30min; implement auto-routing',
    })
  }

  // --- Win rate analysis ---
  const wrCurr = winRate(current)
  const wrPrev = winRate(previous)
  const wrChg = pctChange(wrPrev, wrCurr)

  if (wrCurr !== null && wrChg !== null && wrChg < -0.15) {
    insights.push({
      title: 'Win rate dropping',
      detail: `Fell from ${Math.round(wrPrev! * 100)}% to ${Math.round(wrCurr * 100)}%. Leads are qualified but not converting.`,
      priority: 'critical',
      metric: 'win_rate',
      action: 'Review pitch deck; A/B test messaging; check for competitive pressure',
    })
  }

  // --- Stale deals ---
  const staleCurr = periodAvg(current, 'stale_deals')
  const stalePrev = periodAvg(previous, 'stale_deals')
  const staleChg = pctChange(stalePrev, staleCurr)

  if (staleCurr !== null && staleChg !== null && staleChg > 0.3) {
    insights.push({
      title: 'Pipeline accumulating stale deals',
      detail: `Stale deals up ${Math.round(staleChg * 100)}% (~${Math.round(staleCurr)} deals). Pipeline is freezing.`,
      priority: 'high',
      metric: 'stale_deals',
      action: 'Weekly deal reviews; automate nurture campaigns; consider discounts for closure',
    })
  }

  // --- Support tickets spike ---
  const tickCurr = periodAvg(current, 'support_tickets_opened')
  const tickPrev = periodAvg(previous, 'support_tickets_opened')
  const tickChg = pctChange(tickPrev, tickCurr)

  if (tickCurr !== null && tickChg !== null && tickChg > 0.4) {
    insights.push({
      title: 'Support volume surge detected',
      detail: `Tickets up ${Math.round(tickChg * 100)}% (~${tickCurr?.toFixed(0)}/day). Could indicate product issue or onboarding gap.`,
      priority: tickChg > 0.8 ? 'critical' : 'high',
      metric: 'support_tickets_opened',
      action: 'Analyze ticket categories; improve onboarding; escalate to product team',
    })
  }

  // --- Deal cycle optimization ---
  const dcCurr = periodAvg(current, 'avg_deal_cycle_days')
  const dcPrev = periodAvg(previous, 'avg_deal_cycle_days')
  const dcChg = pctChange(dcPrev, dcCurr)

  if (dcCurr !== null && dcChg !== null && dcChg > 0.25) {
    insights.push({
      title: 'Sales cycle elongating',
      detail: `Deal cycle now ${dcCurr?.toFixed(0)} days (was ${dcPrev?.toFixed(0)}). Longer cycles = higher churn risk.`,
      priority: 'high',
      metric: 'avg_deal_cycle_days',
      action: 'Identify bottleneck stage (discovery/proposal/negotiation); parallel path complex deals',
    })
  }

  // --- Positive: Response time improvement ---
  if (rtCurr !== null && rtChg !== null && rtChg < -0.15) {
    insights.push({
      title: 'Response time improved',
      detail: `Down ${Math.abs(Math.round(rtChg * 100))}% to ${rtCurr?.toFixed(0)}min. Faster response often correlates with higher close rates.`,
      priority: 'medium',
      metric: 'avg_response_time_min',
      action: 'Maintain momentum; track if this improves win rate next period',
    })
  }

  // Sort by priority
  const priorityOrder = { critical: 0, high: 1, medium: 2 }
  insights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])

  return insights.slice(0, 6)
}

/** Calculates overall business health score (0-100) based on key metrics */
export function commercialHealthScore(dataset: Dataset, timeWindow: string): HealthScore {
  const { current, previous } = getWindows(dataset, timeWindow === '7d' ? 7 : 30)

  if (current.length === 0) {
    return {
      score: 0,
      trend: 'stable',
      components: { sales: 0, efficiency: 0, quality: 0, support: 0 },
    }
  }

  // Calculate component scores (0-100)

  // Sales: Win rate + lead volume
  const wrCurr = winRate(current) ?? 0
  const leads = periodSum(current, 'leads_created')
  const maxLeads = 500 // baseline
  const salesScore = Math.min(100, (wrCurr * 60) + (Math.min(leads, maxLeads) / maxLeads) * 40)

  // Efficiency: Response time + deal cycle
  const rtCurr = periodAvg(current, 'avg_response_time_min') ?? 120
  const dcCurr = periodAvg(current, 'avg_deal_cycle_days') ?? 30
  const rtScore = Math.max(0, 100 - (rtCurr / 120) * 100)
  const dcScore = Math.max(0, 100 - (dcCurr / 60) * 100)
  const efficiencyScore = (rtScore + dcScore) / 2

  // Quality: Deal conversion + support issues
  const deals = periodSum(current, 'deals_created')
  const won = periodSum(current, 'deals_won')
  const convRate = deals > 0 ? won / deals : 0
  const tickets = periodAvg(current, 'support_tickets_opened') ?? 0
  const qualityScore = (convRate * 60) + Math.max(0, 40 - tickets * 5)

  // Support: Resolution time + ticket volume
  const resTime = periodAvg(current, 'support_avg_resolution_hours') ?? 24
  const supportScore = Math.max(0, (Math.min(100, (24 / resTime) * 100) * 0.7) + (Math.min(100, 100 - tickets * 5) * 0.3))

  const components = {
    sales: Math.round(Math.max(0, Math.min(100, salesScore))),
    efficiency: Math.round(Math.max(0, Math.min(100, efficiencyScore))),
    quality: Math.round(Math.max(0, Math.min(100, qualityScore))),
    support: Math.round(Math.max(0, Math.min(100, supportScore))),
  }

  const overallScore = Math.round((components.sales + components.efficiency + components.quality + components.support) / 4)

  // Determine trend
  const wrPrev = winRate(previous) ?? 0
  const rtPrev = periodAvg(previous, 'avg_response_time_min') ?? 120
  const prevScore = (wrPrev * 25) + (Math.max(0, 100 - (rtPrev / 120) * 100) * 25) + 50

  const trend = overallScore > prevScore + 5 ? 'improving' : overallScore < prevScore - 5 ? 'declining' : 'stable'

  return { score: overallScore, trend, components }
}

/** Gets days for a specified time window */
export function getTimeWindow(dataset: Dataset, window: TimeWindow): DayEntry[] {
  const days = dataset.days
  if (days.length === 0) return []

  const windowDays: { [key in TimeWindow]: number } = { '7d': 7, '14d': 14, '30d': 30, '90d': 90, all: days.length }

  return days.slice(-windowDays[window])
}

/** Detects metric divergences (e.g., leads up but deals down) between periods */
export function detectDivergences(current: DayEntry[], previous: DayEntry[]): Insight[] {
  if (current.length === 0 || previous.length === 0) return []

  const insights: Insight[] = []

  // Helper: Check if metrics move in opposite directions
  const checkDivergence = (
    metric1Key: keyof DayEntry['metrics'],
    metric2Key: keyof DayEntry['metrics'],
    label1: string,
    label2: string,
    direction: 'opposite' | 'same'
  ) => {
    const m1Curr = periodAvg(current, metric1Key)
    const m1Prev = periodAvg(previous, metric1Key)
    const m2Curr = periodAvg(current, metric2Key)
    const m2Prev = periodAvg(previous, metric2Key)

    if (m1Curr === null || m1Prev === null || m2Curr === null || m2Prev === null) return null

    const chg1 = pctChange(m1Prev, m1Curr)
    const chg2 = pctChange(m2Prev, m2Curr)

    if (chg1 === null || chg2 === null) return null

    const isOppositeDivergence = (chg1 > 0.1 && chg2 < -0.1) || (chg1 < -0.1 && chg2 > 0.1)
    const isSameDivergence = (chg1 > 0.2 && chg2 > 0.2) || (chg1 < -0.2 && chg2 < -0.2)

    if (direction === 'opposite' && isOppositeDivergence) {
      return { chg1, chg2, m1Curr, m2Curr, m1Prev, m2Prev }
    }
    if (direction === 'same' && isSameDivergence) {
      return { chg1, chg2, m1Curr, m2Curr, m1Prev, m2Prev }
    }
    return null
  }

  // Leads up but deals down = concern
  const leadsDealsDivergence = checkDivergence(
    'leads_created',
    'deals_created',
    'Leads',
    'Deals',
    'opposite'
  )
  if (leadsDealsDivergence) {
    insights.push({
      title: 'Leads increasing but deals declining',
      detail: `Leads +${Math.round(leadsDealsDivergence.chg1 * 100)}% but deals ${Math.round(leadsDealsDivergence.chg2 * 100)}%. Quality issue or qualification problem.`,
      priority: 'high',
      metric: 'leads_created',
      action: 'Review lead qualification criteria; audit lost deals; strengthen sales training',
    })
  }

  // Response time and deals both declining = critical
  const rtDealsDivergence = checkDivergence(
    'avg_response_time_min',
    'deals_won',
    'Response Time',
    'Deals Won',
    'opposite'
  )
  if (rtDealsDivergence && rtDealsDivergence.chg1 > 0.15 && rtDealsDivergence.chg2 < -0.15) {
    insights.push({
      title: 'Response time slow + wins declining',
      detail: `Response time +${Math.round(rtDealsDivergence.chg1 * 100)}% AND wins ${Math.round(rtDealsDivergence.chg2 * 100)}%. Likely cause-effect.`,
      priority: 'critical',
      metric: 'avg_response_time_min',
      action: 'Immediate: Add team capacity; auto-routing; shift to async first responses',
    })
  }

  // Support tickets and deals won both declining = product problem
  const ticketsWinsDivergence = checkDivergence(
    'support_tickets_opened',
    'deals_won',
    'Support Tickets',
    'Deals Won',
    'same'
  )
  if (ticketsWinsDivergence && ticketsWinsDivergence.chg1 > 0.3 && ticketsWinsDivergence.chg2 < -0.2) {
    insights.push({
      title: 'Support surge + lower close rates',
      detail: `Support +${Math.round(ticketsWinsDivergence.chg1 * 100)}% AND wins down. May indicate product quality degradation.`,
      priority: 'critical',
      metric: 'support_tickets_opened',
      action: 'Escalate to product team; review latest changes; communicate status to customers',
    })
  }

  return insights
}

/** Calculates moving average for chart smoothing */
export function avgMovingAverage(
  days: DayEntry[],
  metric: string,
  windowSize: number
): number[] {
  if (days.length === 0 || windowSize < 1) return []

  const values = days.map(d => d.metrics[metric as keyof DayEntry['metrics']] as number | null)

  const movingAverages: number[] = []

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - windowSize + 1)
    const window = values.slice(start, i + 1).filter((v): v is number => v !== null)

    if (window.length === 0) {
      movingAverages.push(0)
    } else {
      const avg = window.reduce((a, b) => a + b, 0) / window.length
      movingAverages.push(Math.round(avg * 100) / 100)
    }
  }

  return movingAverages
}
