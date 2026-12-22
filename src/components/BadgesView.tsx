import React, { useState } from 'react';
import { Bike, CalendarCheck, CheckCircle2, Compass, Leaf, Sprout, Sun, Target } from 'lucide-react';
import { BADGE_DEFINITIONS } from '../lib/badges';
import { BLUEPRINT_LIMITS } from '../lib/emissions';
import type { BadgeDoc, CarbonLogDoc, RecommendationDoc, UserProfileDoc } from '../lib/types';

interface BadgesViewProps {
  profile: UserProfileDoc;
  logs: CarbonLogDoc[];
  recommendations: RecommendationDoc[];
  badges: BadgeDoc[];
  onSaveBudget: (monthlyBudgetKg: number, dailyBudgetKg: number, region: string) => Promise<void>;
}

function renderBadgeIcon(iconName: string, earned: boolean) {
  const cls = `w-5 h-5 ${earned ? 'text-[#165A40]' : 'text-[#8C948E]'}`;
  switch (iconName) {
    case 'sprout':
      return <Sprout className={cls} />;
    case 'calendar':
      return <CalendarCheck className={cls} />;
    case 'bike':
      return <Bike className={cls} />;
    case 'leaf':
      return <Leaf className={cls} />;
    case 'target':
      return <Target className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'sun':
      return <Sun className={cls} />;
    default:
      return <CheckCircle2 className={cls} />;
  }
}

export const BadgesView: React.FC<BadgesViewProps> = ({
  profile,
  logs,
  recommendations,
  badges,
  onSaveBudget,
}) => {
  const [monthlyBudget, setMonthlyBudget] = useState(String(profile.monthlyBudgetKg));
  const [dailyBudget, setDailyBudget] = useState(String(profile.dailyBudgetKg));
  const [region, setRegion] = useState(profile.region);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const unlockedMap = new Map(badges.map((b) => [b.badgeKey, b]));

  const handleBudgetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    setSaveErr(null);
    const m = Math.round(Number(monthlyBudget));
    const d = Math.round(Number(dailyBudget) * 10) / 10;
    if (m < BLUEPRINT_LIMITS.MONTHLY_BUDGET_MIN || m > BLUEPRINT_LIMITS.MONTHLY_BUDGET_MAX) {
      setSaveErr(`Monthly budget must be between ${BLUEPRINT_LIMITS.MONTHLY_BUDGET_MIN} and ${BLUEPRINT_LIMITS.MONTHLY_BUDGET_MAX} kg.`);
      return;
    }
    if (d < BLUEPRINT_LIMITS.DAILY_BUDGET_MIN || d > BLUEPRINT_LIMITS.DAILY_BUDGET_MAX) {
      setSaveErr(`Daily budget must be between ${BLUEPRINT_LIMITS.DAILY_BUDGET_MIN} and ${BLUEPRINT_LIMITS.DAILY_BUDGET_MAX} kg.`);
      return;
    }
    const cleanRegion = region.trim().slice(0, BLUEPRINT_LIMITS.REGION_MAX) || 'Global Average';
    setSaving(true);
    try {
      await onSaveBudget(m, d, cleanRegion);
      setSaveMsg('Carbon budget preferences saved.');
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : 'Unable to save budget settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Achievement Badges Grid */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-[#E2E6DF]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141A16]">
              Achievement badges
            </h2>
            <p className="text-xs text-[#6E7871] mt-0.5">
              Earned automatically as you log habits, stay within budget, and complete AI action steps
            </p>
          </div>
          <span className="font-mono text-sm font-semibold text-[#141A16] tabular-nums">
            {badges.length} of {BADGE_DEFINITIONS.length} unlocked
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BADGE_DEFINITIONS.map((def) => {
            const evalRes = def.evaluate(logs, recommendations, profile.dailyBudgetKg);
            const persisted = unlockedMap.get(def.badgeKey);
            const isEarned = Boolean(persisted) || evalRes.earned;
            const pct = Math.round((evalRes.current / Math.max(1, evalRes.target)) * 100);

            return (
              <div
                key={def.badgeKey}
                className={`rounded-lg border p-4 flex flex-col justify-between transition-colors ${
                  isEarned
                    ? 'bg-[#F7FAF8] border-[#BBD4C7]'
                    : 'bg-[#F7F8F6]/60 border-[#E2E6DF]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isEarned ? 'bg-[#E3F1EA]' : 'bg-[#ECEFEA]'
                      }`}
                    >
                      {renderBadgeIcon(def.iconName, isEarned)}
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        isEarned ? 'text-[#165A40]' : 'text-[#6E7871]'
                      }`}
                    >
                      {isEarned ? 'Unlocked' : `${evalRes.current}/${evalRes.target}`}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-sm font-semibold text-[#141A16]">
                    {def.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#4E5851] leading-relaxed">
                    {def.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E6DF]/80">
                  <div className="h-1.5 w-full bg-[#E5E9E2] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${isEarned ? 100 : pct}%`,
                        backgroundColor: isEarned ? '#165A40' : '#9AA39C',
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6E7871]">{def.criteria}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalized Carbon Budget Form */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#141A16]">
          Personal carbon budget
        </h2>
        <p className="mt-1 text-xs text-[#6E7871]">
          Adjust your targets based on lifestyle goals. Average global personal footprint is roughly 350–400 kg CO₂e/month; ambitious low-carbon targets sit near 160–220 kg/month.
        </p>

        <form onSubmit={handleBudgetSubmit} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="budget-monthly" className="block text-xs font-medium text-[#4E5851] mb-1.5">
              Monthly budget (kg CO₂e)
            </label>
            <input
              id="budget-monthly"
              type="number"
              min={BLUEPRINT_LIMITS.MONTHLY_BUDGET_MIN}
              max={BLUEPRINT_LIMITS.MONTHLY_BUDGET_MAX}
              value={monthlyBudget}
              onChange={(e) => {
                setMonthlyBudget(e.target.value);
                const val = Number(e.target.value);
                if (Number.isFinite(val) && val > 0) {
                  setDailyBudget(String(Math.max(1, Math.round((val / 30) * 10) / 10)));
                }
              }}
              className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#E2E6DF] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
            />
          </div>

          <div>
            <label htmlFor="budget-daily" className="block text-xs font-medium text-[#4E5851] mb-1.5">
              Daily target (kg CO₂e)
            </label>
            <input
              id="budget-daily"
              type="number"
              step="0.5"
              min={BLUEPRINT_LIMITS.DAILY_BUDGET_MIN}
              max={BLUEPRINT_LIMITS.DAILY_BUDGET_MAX}
              value={dailyBudget}
              onChange={(e) => setDailyBudget(e.target.value)}
              className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#E2E6DF] rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
            />
          </div>

          <div>
            <label htmlFor="budget-region" className="block text-xs font-medium text-[#4E5851] mb-1.5">
              Region context
            </label>
            <input
              id="budget-region"
              type="text"
              maxLength={BLUEPRINT_LIMITS.REGION_MAX}
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="e.g., United States, India, EU"
              className="w-full h-10 px-3 text-sm bg-white border border-[#E2E6DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {saving ? 'Saving...' : 'Save budget'}
            </button>
            {saveMsg && <span className="text-xs text-[#165A40] font-medium">{saveMsg}</span>}
            {saveErr && <span className="text-xs text-[#B9382C]">{saveErr}</span>}
          </div>
        </form>
      </section>
    </div>
  );
};
