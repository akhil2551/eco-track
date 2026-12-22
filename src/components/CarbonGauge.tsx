import React from 'react';

interface CarbonGaugeProps {
  currentKg: number;
  budgetKg: number;
  daysLeftInMonth: number;
}

export const CarbonGauge: React.FC<CarbonGaugeProps> = ({
  currentKg,
  budgetKg,
  daysLeftInMonth,
}) => {
  const safeBudget = Math.max(1, budgetKg);
  const ratio = currentKg / safeBudget;
  const clamped = Math.min(1, Math.max(0, ratio));
  const percentUsed = Math.round(ratio * 100);
  const remainingKg = Math.max(0, safeBudget - currentKg);
  const overKg = Math.max(0, currentKg - safeBudget);
  const dailyAllowance = daysLeftInMonth > 0 ? remainingKg / daysLeftInMonth : 0;

  let strokeColor = '#16805A';
  let statusLabel = 'On track';
  let statusHint = `${remainingKg.toFixed(1)} kg CO₂e remaining this month`;

  if (ratio >= 1) {
    strokeColor = '#B9382C';
    statusLabel = 'Over budget';
    statusHint = `${overKg.toFixed(1)} kg CO₂e above your monthly target`;
  } else if (ratio >= 0.78) {
    strokeColor = '#B97A1B';
    statusLabel = 'Approaching limit';
    statusHint = `${remainingKg.toFixed(1)} kg CO₂e left · Pace carefully`;
  }

  // Semicircle geometry: center (130, 126), radius 96
  const cx = 130;
  const cy = 124;
  const r = 94;
  const arcLength = Math.PI * r;
  const dashOffset = arcLength * (1 - clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[280px] aspect-[260/152]">
        <svg viewBox="0 0 260 148" className="w-full h-full overflow-visible" role="img" aria-label={`Monthly carbon budget usage: ${percentUsed}%`}>
          {/* Background track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="#E8ECE6"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Progress arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1), stroke 250ms ease' }}
          />
          {/* Scale labels */}
          <text x="32" y="143" fontSize="10" fill="#6E7871" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
            0
          </text>
          <text x="228" y="143" fontSize="10" fill="#6E7871" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
            {safeBudget} kg
          </text>
        </svg>

        {/* Center readout */}
        <div className="absolute inset-x-0 bottom-[18px] flex flex-col items-center text-center pointer-events-none">
          <span className="font-mono text-3xl font-semibold text-[#141A16] tabular-nums tracking-tight leading-none">
            {currentKg.toFixed(1)}
          </span>
          <span className="mt-1 text-xs text-[#6E7871] tabular-nums">
            kg CO₂e · {percentUsed}% of budget
          </span>
        </div>
      </div>

      <div className="mt-3 w-full pt-4 border-t border-[#E2E6DF] flex items-center justify-between gap-4 text-xs">
        <div>
          <span className="font-medium" style={{ color: strokeColor }}>
            {statusLabel}
          </span>
          <p className="text-[#6E7871] mt-0.5">{statusHint}</p>
        </div>
        <div className="text-right shrink-0">
          <span className="font-mono font-medium text-[#141A16] tabular-nums block">
            {dailyAllowance.toFixed(1)} kg
          </span>
          <span className="text-[#6E7871]">daily allowance</span>
        </div>
      </div>
    </div>
  );
};
