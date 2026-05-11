'use client';

import React, { useState, useMemo } from 'react';
import { HealthScore } from '@/types/analytics';
import {
  MdCheck,
  MdWarning,
  MdClose,
  MdTrendingUp,
  MdTrendingDown,
} from 'react-icons/md';

interface HealthScoreCardProps {
  healthScore: HealthScore;
  previousScore?: number;
}

const HealthScoreCard: React.FC<HealthScoreCardProps> = ({
  healthScore,
  previousScore = healthScore.overall,
}) => {
  const [isHovering, setIsHovering] = useState(false);

  // Determine color based on score
  const getColorClasses = (score: number): string => {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getBgColorClasses = (score: number): string => {
    if (score >= 70) return 'bg-green-100';
    if (score >= 40) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getGaugeColorClasses = (score: number): string => {
    if (score >= 70) return 'from-green-500 to-green-600';
    if (score >= 40) return 'from-yellow-500 to-yellow-600';
    return 'from-red-500 to-red-600';
  };

  const getStatusLabel = (score: number): string => {
    if (score >= 70) return 'Healthy';
    if (score >= 40) return 'Warning';
    return 'Critical';
  };

  const getStatusIcon = (score: number) => {
    if (score >= 70) return <MdCheck className="w-5 h-5 text-green-600" />;
    if (score >= 40) return <MdWarning className="w-5 h-5 text-yellow-600" />;
    return <MdClose className="w-5 h-5 text-red-600" />;
  };

  const getStatusCircleColor = (score: number): string => {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  // Calculate trend
  const trendChange = healthScore.overall - previousScore;
  const isTrendingUp = trendChange > 0;
  const isTrendingDown = trendChange < 0;
  const trendPercentage = Math.abs(trendChange);

  // Get top 4 components or pad with empty ones
  const displayComponents = useMemo(() => {
    const comps = healthScore.components.slice(0, 4);
    while (comps.length < 4) {
      comps.push({
        name: 'N/A',
        value: 0,
        weight: 0,
        status: 'critical',
      });
    }
    return comps;
  }, [healthScore.components]);

  // Custom gauge SVG
  const GaugeIndicator = ({ score }: { score: number }) => {
    const percentage = Math.min(Math.max(score, 0), 100);
    const angle = (percentage / 100) * 180 - 90;
    const radians = (angle * Math.PI) / 180;
    const radius = 45;
    const cx = 50;
    const cy = 50;
    const x = cx + radius * Math.cos(radians);
    const y = cy + radius * Math.sin(radians);

    return (
      <svg viewBox="0 0 100 100" className="w-24 h-24">
        {/* Background arc */}
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          stroke="#e5e7eb"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        {/* Progress arc - gradient based on score */}
        <defs>
          <linearGradient
            id="gaugeGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop
              offset="0%"
              stopColor={
                score >= 70
                  ? '#22c55e'
                  : score >= 40
                    ? '#eab308'
                    : '#ef4444'
              }
            />
            <stop
              offset="100%"
              stopColor={
                score >= 70
                  ? '#16a34a'
                  : score >= 40
                    ? '#ca8a04'
                    : '#dc2626'
              }
            />
          </linearGradient>
        </defs>
        <path
          d={`M 10 50 A 40 40 0 ${percentage > 50 ? 1 : 0} 1 ${90 * (percentage / 100) + 10 * (1 - percentage / 100)} ${50 + 40 * Math.sin((percentage / 100) * Math.PI)}`}
          stroke="url(#gaugeGradient)"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        {/* Center circle */}
        <circle cx="50" cy="50" r="6" fill="currentColor" />
      </svg>
    );
  };

  return (
    <div
      className={`relative w-full max-w-xs mx-auto transition-all duration-300 ease-out ${
        isHovering ? 'scale-105 shadow-lg' : 'shadow-md'
      }`}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Card */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        {/* Header with status */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">
            Revenue Engine Health
          </h3>
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100">
            {getStatusIcon(healthScore.overall)}
            <span className="text-xs font-medium text-gray-700">
              {getStatusLabel(healthScore.overall)}
            </span>
          </div>
        </div>

        {/* Main Gauge and Score */}
        <div className="flex flex-col items-center justify-center mb-6">
          <div className={`relative mb-3 ${getColorClasses(healthScore.overall)}`}>
            <GaugeIndicator score={healthScore.overall} />
          </div>

          {/* Overall Score */}
          <div className="text-center">
            <div
              className={`text-4xl font-bold ${getColorClasses(healthScore.overall)}`}
            >
              {healthScore.overall}
            </div>
            <div className="text-xs text-gray-500 mt-1">out of 100</div>
          </div>

          {/* Trend Indicator */}
          {previousScore !== healthScore.overall && (
            <div className="mt-3 flex items-center gap-1">
              {isTrendingUp ? (
                <MdTrendingUp className="w-4 h-4 text-green-600" />
              ) : isTrendingDown ? (
                <MdTrendingDown className="w-4 h-4 text-red-600" />
              ) : null}
              <span
                className={`text-xs font-semibold ${
                  isTrendingUp
                    ? 'text-green-600'
                    : isTrendingDown
                      ? 'text-red-600'
                      : 'text-gray-500'
                }`}
              >
                {isTrendingUp ? '+' : isTrendingDown ? '−' : ''}
                {trendPercentage.toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Component Scores Grid */}
        <div className="grid grid-cols-2 gap-3">
          {displayComponents.map((component, idx) => (
            <div
              key={idx}
              className={`rounded-lg p-3 transition-colors ${getBgColorClasses(component.value)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="text-xs font-semibold text-gray-800 leading-tight">
                  {component.name}
                </h4>
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${getStatusCircleColor(component.value)}`}
                />
              </div>
              <div className="flex items-baseline gap-1">
                <span className={`text-lg font-bold ${getColorClasses(component.value)}`}>
                  {component.value}
                </span>
                <span className="text-xs text-gray-600">pts</span>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Info */}
        <div className="mt-4 pt-3 border-t border-gray-200">
          <div className="text-xs text-gray-500">
            {healthScore.lastUpdated
              ? `Last updated: ${new Date(healthScore.lastUpdated).toLocaleDateString()}`
              : 'Latest metrics'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HealthScoreCard;
