import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Download, Plus, Trash2 } from 'lucide-react';
import {
  CATEGORY_META,
  formatShortDate,
  getRelativeDateISO,
  type EmissionCategory,
} from '../lib/emissions';
import type { BadgeDoc, CarbonLogDoc, NavSection, RecommendationDoc, UserProfileDoc } from '../lib/types';
import { CarbonGauge } from './CarbonGauge';

interface OverviewViewProps {
  profile: UserProfileDoc;
  logs: CarbonLogDoc[];
  recommendations: RecommendationDoc[];
  badges: BadgeDoc[];
  loading: boolean;
  onNavigate: (section: NavSection) => void;
  onDeleteLog: (id: string) => Promise<void>;
  onLoadSampleWeek: () => Promise<void>;
  loadingSample: boolean;
  onExportCsv: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  logs,
  recommendations,
  badges,
  loading,
  onNavigate,
  onDeleteLog,
  onLoadSampleWeek,
  loadingSample,
  onExportCsv,
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);

  const currentMonthPrefix = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const daysLeftInMonth = useMemo(() => {
    const now = new Date();
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Math.max(1, totalDays - now.getDate() + 1);
  }, []);

  const monthlyLogs = useMemo(
    () => logs.filter((l) => l.dateStr.startsWith(currentMonthPrefix)),
    [logs, currentMonthPrefix],
  );

  const monthlyTotalKg = useMemo(
    () => monthlyLogs.reduce((sum, l) => sum + l.co2Kg, 0),
    [monthlyLogs],
  );

  const categoryTotals = useMemo(() => {
    const totals: Record<EmissionCategory, number> = { transport: 0, food: 0, energy: 0 };
    for (const l of logs) {
      if (l.category in totals) {
        totals[l.category] += l.co2Kg;
      }
    }
    return totals;
  }, [logs]);

  const allTimeTotal = categoryTotals.transport + categoryTotals.food + categoryTotals.energy;

  const uniqueDaysCount = useMemo(() => new Set(logs.map((l) => l.dateStr)).size, [logs]);
  const dailyAvgKg = uniqueDaysCount > 0 ? allTimeTotal / uniqueDaysCount : 0;

  const topCategory = useMemo(() => {
    const entries = (Object.entries(categoryTotals) as [EmissionCategory, number][]).sort(
      (a, b) => b[1] - a[1],
    );
    return entries[0] && entries[0][1] > 0 ? entries[0] : null;
  }, [categoryTotals]);

  const trendData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const l of logs) {
      byDate.set(l.dateStr, (byDate.get(l.dateStr) || 0) + l.co2Kg);
    }
    const rows = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const dateStr = getRelativeDateISO(i);
      rows.push({
        dateStr,
        label: formatShortDate(dateStr),
        co2Kg: Math.round((byDate.get(dateStr) || 0) * 100) / 100,
      });
    }
    return rows;
  }, [logs, rangeDays]);

  const pieData = useMemo(
    () =>
      (['transport', 'food', 'energy'] as EmissionCategory[]).map((key) => ({
        key,
        name: CATEGORY_META[key].label,
        value: Math.round(categoryTotals[key] * 100) / 100,
        color: CATEGORY_META[key].color,
      })),
    [categoryTotals],
  );

  const activeRecs = recommendations.filter((r) => r.status === 'active').slice(0, 2);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-[#E2E6DF] rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 h-72 bg-white border border-[#E2E6DF] rounded-xl" />
          <div className="lg:col-span-8 h-72 bg-white border border-[#E2E6DF] rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Empty state onboarding banner */}
      {logs.length === 0 && (
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141A16]">
              Start tracking your carbon footprint
            </h2>
            <p className="mt-1 text-sm text-[#4E5851] max-w-2xl">
              Log your first daily activity across transport, food, or household energy—or load a realistic sample week to explore charts, budgets, AI recommendations, and badges right away.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoadSampleWeek}
              disabled={loadingSample}
              className="px-4 py-2 text-sm font-medium text-[#141A16] border border-[#E2E6DF] bg-[#F7F8F6] rounded-lg hover:bg-[#F0F2EE] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {loadingSample ? 'Loading sample...' : 'Load sample week'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Log first entry
            </button>
          </div>
        </div>
      )}

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E7871]">This month</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141A16] tabular-nums">
            {monthlyTotalKg.toFixed(1)} <span className="text-sm font-normal text-[#6E7871]">kg</span>
          </p>
          <p className="mt-1 text-xs text-[#6E7871] tabular-nums">
            of {profile.monthlyBudgetKg} kg CO₂e budget
          </p>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E7871]">Daily average</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141A16] tabular-nums">
            {dailyAvgKg.toFixed(1)} <span className="text-sm font-normal text-[#6E7871]">kg</span>
          </p>
          <p className="mt-1 text-xs text-[#6E7871] tabular-nums">
            Target {profile.dailyBudgetKg} kg · {uniqueDaysCount} logged day{uniqueDaysCount === 1 ? '' : 's'}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E7871]">Top category</p>
          <p className="mt-2 font-display text-xl font-semibold text-[#141A16] truncate">
            {topCategory ? CATEGORY_META[topCategory[0]].label : 'No entries yet'}
          </p>
          <p className="mt-1 text-xs text-[#6E7871] font-mono tabular-nums">
            {topCategory && allTimeTotal > 0
              ? `${Math.round((topCategory[1] / allTimeTotal) * 100)}% of logged emissions`
              : 'Log activity to analyze'}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <p className="text-xs font-medium text-[#6E7871]">Badges unlocked</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#141A16] tabular-nums">
            {badges.length} <span className="text-sm font-normal text-[#6E7871]">/ 8</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('badges')}
            className="mt-1 text-xs font-medium text-[#165A40] hover:underline cursor-pointer"
          >
            View milestones
          </button>
        </div>
      </div>

      {/* Main Row: Budget Gauge + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 bg-white border border-[#E2E6DF] rounded-xl p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#141A16]">
              Monthly carbon budget
            </h2>
            <p className="text-xs text-[#6E7871] mt-0.5">
              {daysLeftInMonth} day{daysLeftInMonth === 1 ? '' : 's'} remaining in current cycle
            </p>
          </div>
          <CarbonGauge
            currentKg={monthlyTotalKg}
            budgetKg={profile.monthlyBudgetKg}
            daysLeftInMonth={daysLeftInMonth}
          />
        </div>

        <div className="lg:col-span-8 bg-white border border-[#E2E6DF] rounded-xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#141A16]">
                Daily emission trend
              </h2>
              <p className="text-xs text-[#6E7871] mt-0.5">
                Daily kg CO₂e compared with your {profile.dailyBudgetKg} kg target
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F0F2EE] rounded-lg self-start">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRangeDays(d)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    rangeDays === d
                      ? 'bg-white text-[#141A16] shadow-xs'
                      : 'text-[#4E5851] hover:text-[#141A16]'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[220px] w-full">
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="co2Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#165A40" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#165A40" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE6" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6E7871', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E6DF' }}
                  minTickGap={16}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6E7871', fontFamily: 'IBM Plex Mono, monospace' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E6DF',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono, monospace',
                  }}
                  formatter={(value: unknown) => [`${Number(value).toFixed(2)} kg CO₂e`, 'Emissions']}
                />
                <ReferenceLine
                  y={profile.dailyBudgetKg}
                  stroke="#B97A1B"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Target',
                    position: 'insideTopRight',
                    fill: '#B97A1B',
                    fontSize: 10,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="co2Kg"
                  stroke="#165A40"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#co2Grad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Row: Category Breakdown + AI Recommendations Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-[#E2E6DF] rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#141A16]">
            Breakdown by category
          </h2>
          <p className="text-xs text-[#6E7871] mt-0.5">
            Share of total logged CO₂e across all three sectors
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-44 w-full">
              {allTimeTotal > 0 ? (
                <ResponsiveContainer width="100%" height={176}>
                  <PieChart>
                    <Pie
                      data={pieData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {pieData
                        .filter((d) => d.value > 0)
                        .map((entry) => (
                          <Cell key={entry.key} fill={entry.color} stroke="none" />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E6DF',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                      formatter={(value: unknown) => [`${Number(value).toFixed(2)} kg`, 'CO₂e']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center rounded-full border-8 border-[#F0F2EE] w-36 mx-auto">
                  <span className="text-xs text-[#6E7871]">No data</span>
                </div>
              )}
            </div>

            <div className="space-y-3.5">
              {pieData.map((d) => {
                const pct = allTimeTotal > 0 ? Math.round((d.value / allTimeTotal) * 100) : 0;
                return (
                  <div key={d.key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#141A16]">{d.name}</span>
                      <span className="font-mono text-[#4E5851] tabular-nums">{d.value.toFixed(1)} kg</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#F0F2EE] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: d.color }}
                      />
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6E7871] tabular-nums">{pct}% of total</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E6DF] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#141A16]">
                  Recommended next actions
                </h2>
                <p className="text-xs text-[#6E7871] mt-0.5">
                  Personalized reductions generated from your emission logs
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#165A40] hover:underline whitespace-nowrap cursor-pointer"
              >
                Open AI insights
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeRecs.length > 0 ? (
              <div className="divide-y divide-[#E2E6DF]">
                {activeRecs.map((rec) => (
                  <div key={rec.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-sm font-semibold text-[#141A16]">{rec.title}</h3>
                      <span className="font-mono text-xs font-medium text-[#16805A] tabular-nums shrink-0">
                        -{rec.estimatedWeeklySavingsKg.toFixed(1)} kg/wk
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4E5851] leading-relaxed">{rec.summary}</p>
                    <p className="mt-1.5 text-[11px] text-[#6E7871]">
                      {rec.category === 'general' ? 'Lifestyle' : CATEGORY_META[rec.category].label} · {rec.difficulty}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-[#E2E6DF] rounded-lg bg-[#F7F8F6]/60">
                <p className="text-sm text-[#4E5851]">No active AI recommendations saved yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('insights')}
                  className="mt-3 px-4 py-1.5 text-xs font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] transition-colors cursor-pointer"
                >
                  Generate insights
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Logs Table */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6DF] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#141A16]">
              Recent activity log
            </h2>
            <p className="text-xs text-[#6E7871] mt-0.5">
              Showing latest {Math.min(logs.length, 6)} of {logs.length} recorded entries
            </p>
          </div>
          <div className="flex items-center gap-2">
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141A16] border border-[#E2E6DF] rounded-lg hover:bg-[#F0F2EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="px-3 py-1.5 text-xs font-medium text-[#165A40] hover:bg-[#E9F2EE] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              View all
            </button>
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#6E7871]">
            Your logged emissions will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2E6DF] bg-[#F7F8F6] text-left text-xs font-medium text-[#6E7871]">
                  <th className="py-2.5 px-6">Date</th>
                  <th className="py-2.5 px-4">Activity</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Quantity</th>
                  <th className="py-2.5 px-6 text-right">CO₂e (kg)</th>
                  <th className="py-2.5 px-4 text-right w-12" aria-label="Actions" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DF]">
                {logs.slice(0, 6).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F7F8F6]/70 transition-colors">
                    <td className="py-2.5 px-6 font-mono text-xs text-[#4E5851] whitespace-nowrap tabular-nums">
                      {log.dateStr}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#141A16]">
                      <div>{log.activityLabel}</div>
                      {log.notes && <div className="text-xs font-normal text-[#6E7871] truncate max-w-xs">{log.notes}</div>}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#4E5851] whitespace-nowrap">
                      {CATEGORY_META[log.category].label}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#4E5851] whitespace-nowrap tabular-nums">
                      {log.quantity} {log.unit}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono text-xs font-semibold text-[#141A16] whitespace-nowrap tabular-nums">
                      {log.co2Kg.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        title="Delete entry"
                        aria-label={`Delete ${log.activityLabel}`}
                        className="p-1.5 text-[#6E7871] hover:text-[#B9382C] transition-colors cursor-pointer rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
