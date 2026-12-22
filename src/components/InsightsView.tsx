import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Leaf, Send, Sparkles, Trash2, X } from 'lucide-react';
import { CATEGORY_META, type EmissionCategory } from '../lib/emissions';
import type { CarbonLogDoc, RecommendationDoc, UserProfileDoc } from '../lib/types';

interface InsightsViewProps {
  profile: UserProfileDoc;
  logs: CarbonLogDoc[];
  recommendations: RecommendationDoc[];
  onSaveRecommendations: (
    items: Array<{
      title: string;
      summary: string;
      category: EmissionCategory | 'general';
      estimatedWeeklySavingsKg: number;
      difficulty: 'Easy' | 'Moderate' | 'Ambitious';
      actionSteps: string[];
    }>,
  ) => Promise<void>;
  onUpdateStatus: (recId: string, status: 'completed' | 'dismissed') => Promise<void>;
  onDeleteRecommendation: (recId: string) => Promise<void>;
}

const INSIGHTS_IMAGE = '/src/assets/images/ecotrack_sustainability_still_1797932653152.jpg';

export const InsightsView: React.FC<InsightsViewProps> = ({
  profile,
  logs,
  recommendations,
  onSaveRecommendations,
  onUpdateStatus,
  onDeleteRecommendation,
}) => {
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'dismissed'>('active');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);

  const summaryStats = useMemo(() => {
    const totals = { monthKg: 0, transportKg: 0, foodKg: 0, energyKg: 0, logCount: logs.length };
    const byActivity = new Map<string, { label: string; category: EmissionCategory; co2Kg: number }>();
    for (const l of logs) {
      totals.monthKg += l.co2Kg;
      if (l.category === 'transport') totals.transportKg += l.co2Kg;
      if (l.category === 'food') totals.foodKg += l.co2Kg;
      if (l.category === 'energy') totals.energyKg += l.co2Kg;
      const existing = byActivity.get(l.activityKey);
      if (existing) {
        existing.co2Kg += l.co2Kg;
      } else {
        byActivity.set(l.activityKey, {
          label: l.activityLabel,
          category: l.category,
          co2Kg: l.co2Kg,
        });
      }
    }
    const topActivities = Array.from(byActivity.values())
      .sort((a, b) => b.co2Kg - a.co2Kg)
      .slice(0, 6);
    return { totals, topActivities };
  }, [logs]);

  const filteredRecs = recommendations.filter((r) => r.status === statusFilter);
  const totalSavedPotential = recommendations
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + r.estimatedWeeklySavingsKg, 0);

  const handleGenerate = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const resp = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthlyBudgetKg: profile.monthlyBudgetKg,
          dailyBudgetKg: profile.dailyBudgetKg,
          region: profile.region,
          totals: summaryStats.totals,
          topActivities: summaryStats.topActivities,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not generate sustainability recommendations.');
      }
      if (!Array.isArray(data?.recommendations) || data.recommendations.length === 0) {
        throw new Error('The AI service returned no recommendations. Please try again.');
      }
      await onSaveRecommendations(data.recommendations);
      setStatusFilter('active');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to reach AI recommendation service.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    setAsking(true);
    setCoachError(null);

    const contextSummary = [
      `Monthly budget: ${profile.monthlyBudgetKg} kg CO2e (Daily: ${profile.dailyBudgetKg} kg).`,
      `Logged totals: ${summaryStats.totals.monthKg.toFixed(1)} kg across ${summaryStats.totals.logCount} entries.`,
      `Transport: ${summaryStats.totals.transportKg.toFixed(1)} kg, Food: ${summaryStats.totals.foodKg.toFixed(1)} kg, Energy: ${summaryStats.totals.energyKg.toFixed(1)} kg.`,
      summaryStats.topActivities.length > 0
        ? `Top activities: ${summaryStats.topActivities.map((a) => `${a.label} (${a.co2Kg.toFixed(1)} kg)`).join(', ')}.`
        : 'No logs recorded yet.',
    ].join(' ');

    try {
      const resp = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, contextSummary }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Unable to get an answer right now.');
      }
      setQaHistory((prev) => [{ q: trimmed, a: String(data.answer) }, ...prev]);
      setQuestion('');
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Unable to reach AI coach.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header split card */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 md:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#6E7871]">
              Personalized by Gemini · Grounded in {logs.length} logged entr{logs.length === 1 ? 'y' : 'ies'}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#141A16]">
              AI sustainability recommendations
            </h2>
            <p className="mt-2 text-sm text-[#4E5851] max-w-xl leading-relaxed">
              Analyze your transportation, food, and household energy mix to receive three concrete reduction steps tailored to your personal carbon budget.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Analyzing your footprint...' : 'Generate insights'}
            </button>
            <span className="text-xs text-[#6E7871] tabular-nums">
              Completed plan savings:{' '}
              <span className="font-mono font-semibold text-[#16805A]">
                {totalSavedPotential.toFixed(1)} kg CO₂e/wk
              </span>
            </span>
          </div>
          {genError && (
            <p className="mt-3 text-xs text-[#B9382C]" role="alert">
              {genError}
            </p>
          )}
        </div>

        <div className="lg:col-span-4 min-h-[180px] bg-[#E8ECE6] relative">
          {!imgError ? (
            <img
              src={INSIGHTS_IMAGE}
              alt="Minimalist solar cell sample, botanical branch, and sketchbook on limestone"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#E9F2EE]">
              <Leaf className="w-8 h-8 text-[#165A40]" />
            </div>
          )}
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#EAECE8] rounded-lg">
            {(['active', 'completed', 'dismissed'] as const).map((st) => {
              const count = recommendations.filter((r) => r.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap capitalize ${
                    statusFilter === st
                      ? 'bg-white text-[#141A16] shadow-xs'
                      : 'text-[#4E5851] hover:text-[#141A16]'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filteredRecs.length === 0 ? (
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-10 text-center">
            <p className="text-sm text-[#4E5851]">
              {statusFilter === 'active'
                ? 'No active recommendations yet. Click "Generate insights" above to analyze your current footprint.'
                : `No ${statusFilter} recommendations yet.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRecs.map((rec) => {
              const isExpanded = expandedId === rec.id;
              return (
                <article
                  key={rec.id}
                  className="bg-white border border-[#E2E6DF] rounded-xl p-6 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-[#6E7871]">
                        {rec.category === 'general' ? 'General Habit' : CATEGORY_META[rec.category].label}
                        <span aria-hidden="true"> · </span>
                        <span>{rec.difficulty}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono font-medium text-[#16805A] tabular-nums">
                          Saves ~{rec.estimatedWeeklySavingsKg.toFixed(1)} kg CO₂e/week
                        </span>
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#141A16]">
                        {rec.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#4E5851] leading-relaxed max-w-3xl">
                        {rec.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rec.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(rec.id, 'completed')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Mark done
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(rec.id, 'dismissed')}
                            aria-label="Dismiss recommendation"
                            className="p-1.5 text-[#6E7871] border border-[#E2E6DF] rounded-lg hover:bg-[#F0F2EE] transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteRecommendation(rec.id)}
                        aria-label="Delete recommendation"
                        className="p-1.5 text-[#6E7871] hover:text-[#B9382C] rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#165A40] hover:underline cursor-pointer"
                  >
                    {isExpanded ? 'Hide action steps' : `Show ${rec.actionSteps.length} action steps`}
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {isExpanded && (
                    <ol className="mt-3 pt-3 border-t border-[#E2E6DF] space-y-2 text-sm text-[#4E5851] list-decimal list-inside">
                      {rec.actionSteps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Sustainability Coach Q&A */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl p-6">
        <h3 className="font-display text-lg font-semibold text-[#141A16]">
          Ask the sustainability coach
        </h3>
        <p className="mt-1 text-xs text-[#6E7871]">
          Get quick, grounded answers referencing your current logged emissions and budget.
        </p>

        <form onSubmit={handleAskCoach} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder="e.g., How much CO₂ do I save switching 2 beef meals to lentil bowls?"
            className="flex-1 h-10 px-3 text-sm bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg text-[#141A16] placeholder:text-[#98A19A] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
          />
          <button
            type="submit"
            disabled={asking || question.trim().length < 2}
            className="inline-flex items-center justify-center gap-1.5 px-4 h-10 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {asking ? 'Thinking...' : 'Ask'}
          </button>
        </form>

        {coachError && (
          <p className="mt-3 text-xs text-[#B9382C]" role="alert">
            {coachError}
          </p>
        )}

        {qaHistory.length > 0 && (
          <div className="mt-5 divide-y divide-[#E2E6DF] border-t border-[#E2E6DF]">
            {qaHistory.map((item, i) => (
              <div key={i} className="py-4">
                <p className="text-xs font-medium text-[#141A16]">{item.q}</p>
                <p className="mt-1.5 text-sm text-[#4E5851] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
