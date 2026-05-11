'use client';

import React, { useState, useMemo } from 'react';
import { FunnelStage, Bottleneck } from '@/types/analytics';
import { fmt } from '@/functions/analitycs';
import { MdWarning, MdKeyboardArrowDown, MdCheckCircle } from 'react-icons/md';

interface FunnelAnalysisCardProps {
  stages: FunnelStage[];
  bottleneck?: Bottleneck;
  previousBottleneck?: Bottleneck;
}

const FunnelAnalysisCard: React.FC<FunnelAnalysisCardProps> = ({
  stages,
  bottleneck,
  previousBottleneck,
}) => {
  const [isHovering, setIsHovering] = useState<string | null>(null);

  // Get recommendation based on bottleneck
  const getRecommendation = (bn: Bottleneck | undefined): string => {
    if (!bn) return 'Funnel flowing smoothly — no major bottlenecks detected.';
    
    const recommendations: { [key: string]: string } = {
      'Leads': 'Increase traffic sources or improve landing page conversion.',
      'Leads Calificados': 'Strengthen lead qualification process; review criteria.',
      'Deals': 'Improve deal creation rate; check for qualification gaps.',
      'Deals Ganados': 'Enhance closing process; consider discounts or contract reviews.',
    };
    
    return recommendations[bn.stage] || bn.recommendation || 'Review this conversion stage.';
  };

  // Color palette
  const getStageColors = (index: number, isBottleneck: boolean) => {
    if (isBottleneck) {
      return {
        bg: 'bg-red-50',
        border: 'border-red-200',
        label: 'text-red-700',
        value: 'text-red-900',
        accent: 'bg-red-100',
      };
    }

    const colors = [
      { bg: 'bg-slate-50', border: 'border-slate-200', label: 'text-slate-700', value: 'text-slate-900', accent: 'bg-slate-100' },
      { bg: 'bg-blue-50', border: 'border-blue-200', label: 'text-blue-700', value: 'text-blue-900', accent: 'bg-blue-100' },
      { bg: 'bg-violet-50', border: 'border-violet-200', label: 'text-violet-700', value: 'text-violet-900', accent: 'bg-violet-100' },
      { bg: 'bg-indigo-50', border: 'border-indigo-200', label: 'text-indigo-700', value: 'text-indigo-900', accent: 'bg-indigo-100' },
      { bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'text-emerald-700', value: 'text-emerald-900', accent: 'bg-emerald-100' },
    ];

    return colors[index % colors.length];
  };

  const isBottleneckStage = (stageName: string): boolean => {
    return bottleneck?.stage === stageName || bottleneck?.nextStage === stageName;
  };

  // Calculate cumulative drop for each stage
  const stagesWithMetrics = useMemo(() => {
    return stages.map((stage, index) => {
      const isBottleneck = isBottleneckStage(stage.label);
      const colors = getStageColors(index, isBottleneck);
      const nextStage = stages[index + 1];
      
      return {
        ...stage,
        isBottleneck,
        colors,
        nextStage,
      };
    });
  }, [stages, bottleneck]);

  return (
    <div className="w-full">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-900">Sales Funnel Analysis</h3>
            {bottleneck && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-100">
                <MdWarning className="w-4 h-4 text-red-600" />
                <span className="text-xs font-medium text-red-700">Bottleneck Detected</span>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500">Vertical conversion flow with loss analysis</p>
        </div>

        {/* Funnel Stages - Vertical Flow */}
        <div className="space-y-2 mb-6">
          {stagesWithMetrics.map((stage, index) => {
            const isHovered = isHovering === stage.label;
            const widthPct = index === 0 ? 100 : (stage.value / stagesWithMetrics[0].value) * 100;

            return (
              <div
                key={stage.label}
                className="transition-all duration-300"
                onMouseEnter={() => setIsHovering(stage.label)}
                onMouseLeave={() => setIsHovering(null)}
              >
                {/* Stage Container */}
                <div
                  className={`rounded-lg border-2 p-4 transition-all duration-200 ${
                    stage.isBottleneck
                      ? 'border-red-300 bg-red-50 ring-2 ring-red-200'
                      : isHovered
                        ? `${stage.colors.border} bg-white shadow-md`
                        : `${stage.colors.border} ${stage.colors.bg}`
                  }`}
                >
                  {/* Stage Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {stage.isBottleneck ? (
                        <MdWarning className="w-5 h-5 text-red-600 flex-shrink-0" />
                      ) : (
                        <MdCheckCircle className="w-5 h-5 text-gray-300 flex-shrink-0" />
                      )}
                      <div>
                        <p className={`text-sm font-semibold ${stage.colors.label}`}>
                          {stage.label}
                        </p>
                        {index > 0 && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            {stage.conversionRate !== null
                              ? `${stage.conversionRate.toFixed(1)}% conversión`
                              : 'Sin datos'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottleneck Recommendation */}
                    {stage.isBottleneck && (
                      <div className="text-right">
                        <p className="text-xs font-medium text-red-600 bg-white px-2 py-1 rounded">
                          ⚠ {stage.lossPercent !== null ? `−${stage.lossPercent.toFixed(1)}%` : 'Crítico'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Stage Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-3">
                    {/* Absolute Value */}
                    <div className={`p-2 rounded-lg ${stage.colors.accent}`}>
                      <p className="text-xs text-gray-600 mb-0.5">Count</p>
                      <p className={`text-lg font-bold ${stage.colors.value}`}>
                        {fmt(stage.value, 'deals')}
                      </p>
                    </div>

                    {/* Conversion Rate */}
                    <div className={`p-2 rounded-lg ${stage.colors.accent}`}>
                      <p className="text-xs text-gray-600 mb-0.5">Conversión</p>
                      <p className={`text-lg font-bold ${stage.colors.value}`}>
                        {stage.conversionRate !== null
                          ? `${stage.conversionRate.toFixed(1)}%`
                          : '—'}
                      </p>
                    </div>

                    {/* Absolute Loss */}
                    {stage.loss > 0 && (
                      <div className="p-2 rounded-lg bg-orange-100">
                        <p className="text-xs text-gray-600 mb-0.5">Pérdida</p>
                        <p className="text-lg font-bold text-orange-700">
                          −{fmt(stage.loss, 'deals')}
                        </p>
                      </div>
                    )}

                    {/* Loss Percentage */}
                    {stage.lossPercent !== null && stage.lossPercent > 0 && (
                      <div className="p-2 rounded-lg bg-orange-100">
                        <p className="text-xs text-gray-600 mb-0.5">% Pérdida</p>
                        <p className="text-lg font-bold text-orange-700">
                          −{stage.lossPercent.toFixed(1)}%
                        </p>
                      </div>
                    )}

                    {/* Cumulative Loss */}
                    {stage.cumulativeLoss > 0 && (
                      <div className="p-2 rounded-lg bg-amber-100">
                        <p className="text-xs text-gray-600 mb-0.5">Total Loss</p>
                        <p className="text-lg font-bold text-amber-700">
                          −{fmt(stage.cumulativeLoss, 'deals')}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Visual Flow Bar */}
                  <div className="mb-2 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        stage.isBottleneck ? 'bg-red-500' : stage.colors.accent
                      }`}
                      style={{ width: `${Math.max(widthPct, 3)}%` }}
                    />
                  </div>

                  {/* Flow to Next Stage */}
                  {index < stagesWithMetrics.length - 1 && (
                    <div className="flex justify-center py-1">
                      <MdKeyboardArrowDown className="w-5 h-5 text-gray-400 animate-bounce" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottleneck Section */}
        {bottleneck && (
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 mb-4">
            <div className="flex items-start gap-3">
              <MdWarning className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-orange-900 mb-1">Key Insight</p>
                <p className="text-sm text-orange-800 mb-2">
                  Mayor caída: <span className="font-medium">{bottleneck.stage}</span>
                  {bottleneck.nextStage && ` → ${bottleneck.nextStage}`}
                  {bottleneck.lossPercent !== null && (
                    <span className="ml-2 font-medium">
                      (−{bottleneck.lossPercent.toFixed(1)}%)
                    </span>
                  )}
                </p>
                <p className="text-sm text-orange-700">
                  <strong>Recommendation:</strong> {getRecommendation(bottleneck)}
                </p>

                {/* Comparison with Previous */}
                {previousBottleneck && previousBottleneck.stage !== bottleneck.stage && (
                  <p className="text-xs text-orange-600 mt-2">
                    ℹ️ Previous bottleneck was at: <span className="font-medium">{previousBottleneck.stage}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Health Status */}
        <div className="rounded-lg bg-gray-50 p-3 border border-gray-200">
          <p className="text-xs font-semibold text-gray-600 mb-2">FUNNEL HEALTH</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Traffic</p>
              <p className="font-semibold text-gray-900">
                {fmt(stagesWithMetrics[0]?.value ?? 0, 'visits')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">End Conversion</p>
              <p className="font-semibold text-gray-900">
                {stagesWithMetrics.length > 1 && stagesWithMetrics[0].value > 0
                  ? `${((stagesWithMetrics[stagesWithMetrics.length - 1].value / stagesWithMetrics[0].value) * 100).toFixed(2)}%`
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Loss</p>
              <p className="font-semibold text-orange-700">
                {fmt(
                  stagesWithMetrics[0]?.value && stagesWithMetrics[stagesWithMetrics.length - 1]?.value
                    ? stagesWithMetrics[0].value - stagesWithMetrics[stagesWithMetrics.length - 1].value
                    : 0,
                  'visits'
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Status</p>
              <p className={`font-semibold ${bottleneck ? 'text-red-700' : 'text-green-700'}`}>
                {bottleneck ? 'Warning' : 'Healthy'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FunnelAnalysisCard;
