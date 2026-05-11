'use client'

import { useState, useEffect, useMemo } from 'react'
import type { MetricsData, Dataset, DayEntry } from '../types/types'
import { TimeWindow } from '../types/analytics'
import { KpiCard } from '../components/KpiCard'
import { AlertBanner } from '../components/AlertBanner'
import { FunnelView } from '../components/FunnelVisualization'
import { MetricChart } from '../components/MetricChart'
import { WinRateChart } from '../components/WinRateChart'
import { TimeWindowSelector } from '../components/TimeWindowSelector'
import HealthScoreCard from '../components/HealthScoreCard'
import { InsightsPanel } from '../components/InsightsPanel'
import FunnelAnalysisCard from '../components/FunnelAnalysisCard'
import { CorrelationScatter } from '../components/CorrelationScatter'
import { MetricsComparison } from '../components/MetricsComparison'
import { StaledealsDashboard } from '../components/StaledealsDashboard'
import {
  computeAlerts,
  computeFunnel,
  getWindows,
  getSparklineData,
  periodAvg,
  periodSum,
  winRate,
  pctChange,
} from '../functions/analitycs'
import {
  generateInsights,
  commercialHealthScore,
  bottleneckAnalysis,
  correlationAnalysis,
  getTimeWindow,
} from '../functions/analytics-advanced'

export default function Home() {
  const [data, setData] = useState<MetricsData | null>(null)
  const [selectedDataset, setSelectedDataset] = useState<'A' | 'B' | 'C' | 'D'>('A')
  const [timeWindow, setTimeWindow] = useState<TimeWindow>(TimeWindow.THIRTY_DAYS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const response = await fetch('/metrics.json')
        if (!response.ok) throw new Error('Failed to load metrics')
        const metricsData: MetricsData = await response.json()
        setData(metricsData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading data')
      } finally {
        setLoading(false)
      }
    }

    loadMetrics()
  }, [])

  // MUST call useMemo BEFORE any early returns
  const calculations = useMemo(() => {
    if (!data) return null
    
    const dataset = data[selectedDataset]
    if (!dataset) return null

    const windowDays = timeWindow === TimeWindow.SEVEN_DAYS ? 7 : timeWindow === TimeWindow.NINETY_DAYS ? 90 : 30
    const windowStr = timeWindow === TimeWindow.SEVEN_DAYS ? '7d' : timeWindow === TimeWindow.NINETY_DAYS ? '90d' : '30d'
    const { current, previous } = getWindows(dataset, windowDays)
    const alerts = computeAlerts(dataset)
    const rawFunnelSteps = computeFunnel(current)
    
    // Transformar pasos del funnel para coincidir con la interfaz FunnelStage
    let cumulativeLoss = 0
    const funnelSteps = rawFunnelSteps.map((step, idx) => {
      const prevValue = idx > 0 ? rawFunnelSteps[idx - 1].value : step.value
      const loss = idx === 0 ? 0 : prevValue - step.value
      const lossPercent = idx === 0 ? 0 : prevValue > 0 ? (loss / prevValue) * 100 : 0
      cumulativeLoss += loss
      
      return {
        label: step.label,
        value: step.value,
        conversionRate: step.rate * 100,  // Convertir tasa a porcentaje
        loss,  // Pérdida absoluta
        lossPercent,  // Pérdida en porcentaje
        cumulativeLoss,  // Pérdida acumulada
      }
    })
    
    // Generate raw insights and transform them
    const rawInsights = generateInsights(dataset, windowStr)
    const insights = rawInsights.map((insight, idx) => ({
      id: `insight-${idx}`,
      type: insight.priority === 'critical' || insight.priority === 'high' ? 'alert' as const : 'trend' as const,
      severity: insight.priority === 'critical' ? 'critical' as const : insight.priority === 'high' ? 'warning' as const : 'info' as const,
      title: insight.title,
      description: insight.detail,
      action: insight.action,
      metric: insight.metric,
    }))

    const healthScore = commercialHealthScore(dataset, windowStr)
    // Transform healthScore to match expected format
    const transformedHealthScore = {
      overall: healthScore.score,
      components: [
        { name: 'Sales', value: healthScore.components.sales, weight: 25, status: healthScore.components.sales >= 70 ? 'healthy' as const : healthScore.components.sales >= 40 ? 'warning' as const : 'critical' as const },
        { name: 'Efficiency', value: healthScore.components.efficiency, weight: 25, status: healthScore.components.efficiency >= 70 ? 'healthy' as const : healthScore.components.efficiency >= 40 ? 'warning' as const : 'critical' as const },
        { name: 'Quality', value: healthScore.components.quality, weight: 25, status: healthScore.components.quality >= 70 ? 'healthy' as const : healthScore.components.quality >= 40 ? 'warning' as const : 'critical' as const },
        { name: 'Support', value: healthScore.components.support, weight: 25, status: healthScore.components.support >= 70 ? 'healthy' as const : healthScore.components.support >= 40 ? 'warning' as const : 'critical' as const },
      ],
      status: healthScore.score >= 70 ? 'healthy' as const : healthScore.score >= 40 ? 'warning' as const : 'critical' as const,
      lastUpdated: new Date(),
    }

    const bottlenecks = bottleneckAnalysis(dataset.days)
    // Transform bottlenecks from analytics-advanced format to types/analytics format
    const transformedBottlenecks = bottlenecks.map((bn, idx) => ({
      stage: bn.stage,
      nextStage: bottlenecks[idx + 1]?.stage || '',
      lossPercent: Math.abs(bn.change || 0),
      lossAbsolute: Math.round(periodSum(current, 'deals_created') * Math.abs(bn.change || 0)),
      recommendation: bn.insight,
    }))
    const correlations = correlationAnalysis(dataset)
    const wrCurr = winRate(current)
    const wrPrev = winRate(previous)

    const staleCurr = periodAvg(current, 'stale_deals') || 0
    const stalePrev = periodAvg(previous, 'stale_deals') || 0
    const totalDeals = periodSum(current, 'deals_created') + periodSum(current, 'deals_won')
    const staleTrend = pctChange(stalePrev, staleCurr) !== null && pctChange(stalePrev, staleCurr)! > 0 ? 'increasing' : pctChange(stalePrev, staleCurr) !== null && pctChange(stalePrev, staleCurr)! < 0 ? 'decreasing' : 'stable'

    // Preparar datasets de correlación
    const responseTimeData = dataset.days.map((day, idx) => ({
      id: `${selectedDataset}-response-${idx}`,
      date: day.date,
      metric1Value: day.metrics.avg_response_time_min || 0,
      metric2Value: (day.metrics.deals_won / Math.max(day.metrics.deals_created, 1)) * 100,
    }))

    const leadsDealsData = dataset.days.map((day, idx) => ({
      id: `${selectedDataset}-leads-deals-${idx}`,
      date: day.date,
      metric1Value: day.metrics.leads_created,
      metric2Value: day.metrics.deals_won,
    }))

    const ticketsWinRateData = dataset.days.map((day, idx) => ({
      id: `${selectedDataset}-tickets-wr-${idx}`,
      date: day.date,
      metric1Value: day.metrics.support_tickets_opened,
      metric2Value: (day.metrics.deals_won / Math.max(day.metrics.deals_created, 1)) * 100,
    }))

    const staleDealData = dataset.days.map((day, idx) => ({
      id: `${selectedDataset}-stale-${idx}`,
      date: day.date,
      metric1Value: day.metrics.stale_deals,
      metric2Value: day.metrics.deals_won,
    }))

    return {
      dataset,
      current,
      previous,
      alerts,
      funnelSteps,
      insights,
      healthScore: transformedHealthScore,
      bottlenecks: transformedBottlenecks,
      correlations,
      wrCurr: wrCurr || 0,
      wrPrev: wrPrev || 0,
      staleCurr: Math.round(staleCurr),
      stalePrev: Math.round(stalePrev),
      staleTrend: staleTrend as 'increasing' | 'decreasing' | 'stable',
      totalDeals,
      correlationDatasets: {
        responseTimeData,
        leadsDealsData,
        ticketsWinRateData,
        staleDealData,
      },
    }
  }, [data, selectedDataset, timeWindow])

  // NOW we can do early returns
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
          <p className="text-gray-600 font-medium">Cargando datos...</p>
        </div>
      </div>
    )
  }

  if (error || !data || !calculations) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 font-semibold text-lg">Error: {error || 'No data available'}</p>
        </div>
      </div>
    )
  }

  // Extract from calculations for easier use
  const { dataset, current, previous, alerts, funnelSteps, insights, healthScore, bottlenecks, correlations, wrCurr, wrPrev, staleCurr, stalePrev, staleTrend, totalDeals, correlationDatasets } = calculations

  // Critical KPIs
  const criticalKpis = [
    {
      label: 'Win Rate',
      metricKey: 'deals_won' as const,
      unit: '%',
      direction: 'higher_is_better' as const,
      value: Math.round(calculations.wrCurr * 100),
      prevValue: Math.round(calculations.wrPrev * 100),
    },
    {
      label: 'Deals Ganados',
      metricKey: 'deals_won' as const,
      unit: 'deals',
      direction: 'higher_is_better' as const,
      value: periodSum(calculations.current, 'deals_won'),
      prevValue: periodSum(calculations.previous, 'deals_won'),
    },
    {
      label: 'Response Time',
      metricKey: 'avg_response_time_min' as const,
      unit: 'min',
      direction: 'lower_is_better' as const,
      value: Math.round(periodAvg(calculations.current, 'avg_response_time_min') || 0),
      prevValue: Math.round(periodAvg(calculations.previous, 'avg_response_time_min') || 0),
    },
    {
      label: 'Stale Deals',
      metricKey: 'stale_deals' as const,
      unit: 'deals',
      direction: 'lower_is_better' as const,
      value: calculations.staleCurr,
      prevValue: calculations.stalePrev,
    },
  ]

  // Prepare metrics comparison data
  const comparisonMetrics = [
    {
      name: 'Win Rate',
      actual: calculations.wrCurr * 100,
      target: 35,
      unit: '%',
      direction: 'higher_is_better' as const,
    },
    {
      name: 'Response Time',
      actual: periodAvg(calculations.current, 'avg_response_time_min') || 0,
      target: 30,
      unit: 'min',
      direction: 'lower_is_better' as const,
    },
    {
      name: 'Deal Cycle',
      actual: periodAvg(calculations.current, 'avg_deal_cycle_days') || 0,
      target: 30,
      unit: 'days',
      direction: 'lower_is_better' as const,
    },
    {
      name: 'Support Resolution',
      actual: periodAvg(calculations.current, 'support_avg_resolution_hours') || 0,
      target: 24,
      unit: 'hours',
      direction: 'lower_is_better' as const,
    },
  ]

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* SECTION 1: DASHBOARD HEADER */}
        <section className="mb-8">
          <div className="mb-6">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard Informativo</h1>
            <p className="text-gray-600">Período: {dataset.metadata.start_date} al {dataset.metadata.end_date}</p>
          </div>

          {/* Dataset Selector */}
          <div className="flex gap-3 mb-6 flex-wrap">
            {(['A', 'B', 'C', 'D'] as const).map(letter => (
              <button
                key={letter}
                onClick={() => setSelectedDataset(letter)}
                className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  selectedDataset === letter
                    ? 'bg-indigo-600 text-white shadow-lg'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-indigo-300 hover:shadow-md'
                }`}
              >
                Dataset {letter}
              </button>
            ))}
          </div>

          {/* Time Window Selector */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <TimeWindowSelector
              current={timeWindow}
              onChange={(window) => setTimeWindow(window)}
            />
          </div>
        </section>

        {/* Alerts if any */}
        {calculations.alerts.length > 0 && (
          <section className="mb-8">
            <AlertBanner alerts={calculations.alerts} />
          </section>
        )}

        {/* SECTION 2: HEALTH SCORE & INSIGHTS */}
        <section className="mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-auto lg:h-96">
            {/* Health Score Card */}
            <div className="lg:col-span-1">
              <HealthScoreCard healthScore={calculations.healthScore} />
            </div>

            {/* Insights Panel */}
            <div className="lg:col-span-2">
              <div className="h-full">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Insights & Actions</h3>
                <InsightsPanel insights={calculations.insights} />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: CRITICAL KPIs */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Critical KPIs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {criticalKpis.map(kpi => {
              const sparkData = getSparklineData(dataset, kpi.metricKey)
              return (
                <KpiCard
                  key={kpi.metricKey}
                  label={kpi.label}
                  value={kpi.value}
                  prevValue={kpi.prevValue}
                  unit={kpi.unit}
                  direction={kpi.direction}
                  sparkData={sparkData}
                />
              )
            })}
          </div>
        </section>

        {/* SECTION 4: FUNNEL ANALYSIS */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Sales Funnel Analysis</h2>
          <div className="grid grid-cols-1 gap-6">
            <FunnelAnalysisCard
              stages={calculations.funnelSteps}
              bottleneck={calculations.bottlenecks[0]}
              previousBottleneck={calculations.bottlenecks[1]}
            />

            {/* Stale Deals Dashboard */}
            {calculations.staleCurr > 0 && (
              <div>
                <StaledealsDashboard
                  currentCount={calculations.staleCurr}
                  previousCount={calculations.stalePrev}
                  totalDeals={calculations.totalDeals}
                  trend={calculations.staleTrend}
                  days={dataset.days.map(d => ({
                    date: d.date,
                    value: d.metrics.stale_deals,
                  }))}
                />
              </div>
            )}
          </div>
        </section>

        {/* SECTION 5: CORRELATIONS */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Metric Correlations</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Response Time vs Win Rate */}
            {calculations.correlations[0] && (
              <CorrelationScatter
                data={correlationDatasets.responseTimeData}
                metric1="Response Time (min)"
                metric2="Win Rate (%)"
                correlation={calculations.correlations[0]}
                color="#ef4444"
              />
            )}

            {/* Leads vs Deals */}
            {calculations.correlations[1] && (
              <CorrelationScatter
                data={correlationDatasets.leadsDealsData}
                metric1="Leads Created"
                metric2="Deals Won"
                correlation={calculations.correlations[1]}
                color="#10b981"
              />
            )}

            {/* Support Tickets vs Win Rate */}
            {calculations.correlations[2] && (
              <CorrelationScatter
                data={correlationDatasets.ticketsWinRateData}
                metric1="Support Tickets"
                metric2="Win Rate (%)"
                correlation={calculations.correlations[2]}
                color="#f59e0b"
              />
            )}

            {/* Stale Deals vs Deals Won */}
            {calculations.correlations[3] && (
              <CorrelationScatter
                data={correlationDatasets.staleDealData}
                metric1="Stale Deals"
                metric2="Deals Won"
                correlation={calculations.correlations[3]}
                color="#8b5cf6"
              />
            )}
          </div>
        </section>

        {/* SECTION 6: METRICS COMPARISON */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Performance vs Targets</h2>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <MetricsComparison
              metrics={comparisonMetrics}
              timeWindow={timeWindow === TimeWindow.SEVEN_DAYS ? 'Last 7 days' : timeWindow === TimeWindow.NINETY_DAYS ? 'Last 90 days' : 'Last 30 days'}
            />
          </div>
        </section>

        {/* SECTION 7: ADDITIONAL CHARTS (Optional) */}
        <section className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Detailed Metrics</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MetricChart
              days={dataset.days}
              metricKey="traffic"
              label="Daily Traffic"
              unit="visits"
              color="#3b82f6"
              direction="higher_is_better"
              windowDays={7}
            />
            <MetricChart
              days={dataset.days}
              metricKey="deals_created"
              label="Deals Created"
              unit="deals"
              color="#8b5cf6"
              direction="higher_is_better"
              windowDays={7}
            />
            <MetricChart
              days={dataset.days}
              metricKey="avg_response_time_min"
              label="Response Time"
              unit="min"
              color="#ef4444"
              direction="lower_is_better"
              windowDays={7}
            />
            <MetricChart
              days={dataset.days}
              metricKey="support_tickets_opened"
              label="Support Tickets"
              unit="tickets"
              color="#f59e0b"
              direction="lower_is_better"
              windowDays={7}
            />
          </div>
        </section>
      </div>
    </main>
  )
}
