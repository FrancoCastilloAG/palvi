/**
 * Analytics Types for Dashboard Enhancements
 * Provides comprehensive type definitions for analytics, metrics, and dashboard components
 */

/**
 * Time window options for analytics data aggregation
 */
export enum TimeWindow {
  SEVEN_DAYS = '7d',
  THIRTY_DAYS = '30d',
  NINETY_DAYS = '90d',
  ONE_YEAR = '365d',
  CUSTOM = 'custom',
}

/**
 * Insight severity levels for dashboard notifications
 */
export type InsightSeverity = 'critical' | 'warning' | 'positive' | 'info';

/**
 * Insight types for categorization
 */
export type InsightType = 'trend' | 'divergence' | 'correlation' | 'alert';

/**
 * Actionable insight with severity and metric context
 */
export interface Insight {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  description: string;
  action?: string;
  metric?: string;
  timestamp?: Date;
}

/**
 * Funnel stage data with conversion metrics
 */
export interface FunnelStage {
  label: string;
  value: number;
  conversionRate: number;
  loss: number;
  lossPercent: number;
  cumulativeLoss: number;
}

/**
 * Bottleneck analysis between funnel stages
 */
export interface Bottleneck {
  stage: string;
  nextStage: string;
  lossPercent: number;
  lossAbsolute: number;
  recommendation: string;
}

/**
 * Health status indicator
 */
export type HealthStatus = 'healthy' | 'warning' | 'critical';

/**
 * Individual component contributing to health score
 */
export interface HealthScoreComponent {
  name: string;
  value: number; // 0-100
  weight: number;
  status: HealthStatus;
}

/**
 * Overall system health score with component breakdown
 */
export interface HealthScore {
  overall: number; // 0-100
  components: HealthScoreComponent[];
  status: HealthStatus;
  lastUpdated?: Date;
}

/**
 * Indicador de fuerza de correlación
 */
export type CorrelationStrength = 'weak' | 'moderate' | 'strong' | 'none';

/**
 * Correlation between two metrics
 */
export interface Correlation {
  metric1: string;
  metric2: string;
  coefficient: number; // 0-1
  strength: CorrelationStrength;
  trend?: 'increasing' | 'decreasing' | 'stable';
  sampleSize?: number;
  confidence?: number; // 0-1, statistical confidence
}

/**
 * Analytics query parameters
 */
export interface AnalyticsQueryParams {
  timeWindow: TimeWindow;
  startDate?: Date;
  endDate?: Date;
  dimensions?: string[];
  metrics?: string[];
}

/**
 * Dashboard state combining multiple analytics components
 */
export interface DashboardMetrics {
  health: HealthScore;
  funnel: FunnelStage[];
  bottlenecks: Bottleneck[];
  insights: Insight[];
  correlations: Correlation[];
  lastUpdated: Date;
}
