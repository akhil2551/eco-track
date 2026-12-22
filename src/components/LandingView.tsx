import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Leaf, ShieldCheck, Sparkles, TrendingDown } from 'lucide-react';
import {
  ACTIVITY_FACTORS,
  CATEGORY_META,
  calculateEmission,
  getActivitiesByCategory,
  type EmissionCategory,
} from '../lib/emissions';

interface LandingViewProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
}

const HERO_IMAGE = '/src/assets/images/ecotrack_hero_banner_1797932653438.jpg';

export const LandingView: React.FC<LandingViewProps> = ({ onSignIn, signingIn, authError }) => {
  const [cat, setCat] = useState<EmissionCategory>('transport');
  const [activityKey, setActivityKey] = useState<string>('car_petrol');
  const [qty, setQty] = useState<string>('18');
  const [heroError, setHeroError] = useState(false);

  const activities = useMemo(() => getActivitiesByCategory(cat), [cat]);

  const handleCategoryChange = (next: EmissionCategory) => {
    setCat(next);
    const first = getActivitiesByCategory(next)[0];
    if (first) {
      setActivityKey(first.key);
      setQty(String(first.defaultQuantity));
    }
  };

  const preview = useMemo(() => {
    const numeric = Number(qty);
    if (!Number.isFinite(numeric) || numeric <= 0) return null;
    try {
      return calculateEmission(activityKey, numeric);
    } catch {
      return null;
    }
  }, [activityKey, qty]);

  const currentFactor = ACTIVITY_FACTORS.find((a) => a.key === activityKey);

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#141A16]">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8 border-b border-[#E2E6DF]">
        <a href="#top" className="font-display text-xl font-semibold tracking-tight text-[#141A16] whitespace-nowrap shrink-0">
          EcoTrack
        </a>
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4E5851]">
          <a href="#calculator" className="hover:text-[#141A16] transition-colors whitespace-nowrap shrink-0">
            Calculator
          </a>
          <a href="#objectives" className="hover:text-[#141A16] transition-colors whitespace-nowrap shrink-0">
            Curriculum
          </a>
          <a href="#methodology" className="hover:text-[#141A16] transition-colors whitespace-nowrap shrink-0">
            Methodology
          </a>
        </nav>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign in with Google'}
        </button>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-6 md:px-10 py-10 md:py-14 space-y-16">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs text-[#6E7871] tracking-wide">
                Personal Sustainability Platform · 5-Module Capstone
              </p>
              <h1 className="mt-4 font-display text-4xl md:text-5xl font-semibold tracking-tight text-[#141A16] leading-[1.08] [text-wrap:balance]">
                Measure daily emissions and build lower-carbon habits
              </h1>
              <p className="mt-5 text-base text-[#4E5851] leading-relaxed max-w-xl">
                Track transportation, food consumption, and household energy against a personal carbon budget. Get tailored AI recommendations, monitor historical trends, and earn milestones as your footprint shrinks.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {signingIn ? 'Connecting Google account...' : 'Open your dashboard'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#calculator"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#141A16] border border-[#E2E6DF] bg-white rounded-lg hover:bg-[#F0F2EE] transition-colors whitespace-nowrap"
                >
                  Try emission calculator
                </a>
              </div>
              {authError && (
                <p className="mt-4 text-sm text-[#B9382C]" role="alert">
                  {authError}
                </p>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-[#E2E6DF] grid grid-cols-3 gap-6 text-sm">
              <div>
                <p className="font-mono text-lg font-semibold text-[#141A16] tabular-nums">23</p>
                <p className="text-xs text-[#6E7871] mt-0.5">Activity factors</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#141A16] tabular-nums">3</p>
                <p className="text-xs text-[#6E7871] mt-0.5">Emission domains</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#141A16] tabular-nums">8</p>
                <p className="text-xs text-[#6E7871] mt-0.5">Achievement badges</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#E2E6DF] bg-[#E5EAE3] min-h-[320px] lg:min-h-[420px]">
            {!heroError ? (
              <img
                src={HERO_IMAGE}
                alt="Minimalist timber and glass eco pavilion nestled in evergreen hills"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#E4EBE6] to-[#D4DFD7]">
                <Leaf className="w-10 h-10 text-[#165A40]" />
                <p className="mt-3 font-display text-lg font-medium text-[#141A16]">
                  Calm, measurable climate tracking
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/70 via-black/30 to-transparent text-white">
              <p className="text-xs text-white/80">
                EPA eGRID 2024 · UK DEFRA GHG · Poore &amp; Nemecek Lifecycle Factors
              </p>
              <p className="mt-1 font-display text-lg font-medium">
                Backed by transparent, verifiable emission math
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Quick Calculator Sandbox */}
        <section id="calculator" className="bg-white border border-[#E2E6DF] rounded-xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E6DF]">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#141A16]">
                Instant emission calculator
              </h2>
              <p className="mt-1 text-sm text-[#4E5851]">
                Preview how daily habits convert to kg CO₂e before signing in to save logs and trends.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F0F2EE] rounded-lg self-start">
              {(['transport', 'food', 'energy'] as EmissionCategory[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleCategoryChange(c)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    cat === c
                      ? 'bg-white text-[#141A16] shadow-xs'
                      : 'text-[#4E5851] hover:text-[#141A16]'
                  }`}
                >
                  {CATEGORY_META[c].label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="preview-activity" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                  Activity
                </label>
                <select
                  id="preview-activity"
                  value={activityKey}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setActivityKey(nextKey);
                    const f = ACTIVITY_FACTORS.find((a) => a.key === nextKey);
                    if (f) setQty(String(f.defaultQuantity));
                  }}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
                >
                  {activities.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.label} ({a.factorKgPerUnit} kg/{a.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="preview-qty" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                  Quantity ({currentFactor?.unit ?? 'units'})
                </label>
                <input
                  id="preview-qty"
                  type="number"
                  min="0.1"
                  max="100000"
                  step="any"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
                />
              </div>
              {currentFactor && (
                <div className="sm:col-span-2 pt-2 text-xs text-[#6E7871] flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{currentFactor.description}</span>
                  <span aria-hidden="true">·</span>
                  <span>Source: {currentFactor.source}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-[#F7F8F6] rounded-lg p-5 border border-[#E2E6DF]">
              {preview ? (
                <>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-xs font-medium text-[#4E5851]">Estimated footprint</span>
                    <span className="font-mono text-xs text-[#6E7871] tabular-nums">
                      {preview.quantity} {preview.unit} × {preview.factorUsed}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-semibold text-[#141A16] tabular-nums tracking-tight">
                      {preview.co2Kg.toFixed(2)}
                    </span>
                    <span className="text-sm text-[#4E5851]">kg CO₂e</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-[#E2E6DF] grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <p className="font-mono font-medium text-[#141A16] tabular-nums">
                        {preview.equivalents.gasCarKm} km
                      </p>
                      <p className="text-[#6E7871] mt-0.5">petrol car eq.</p>
                    </div>
                    <div>
                      <p className="font-mono font-medium text-[#141A16] tabular-nums">
                        {preview.equivalents.smartphoneCharges}
                      </p>
                      <p className="text-[#6E7871] mt-0.5">phone charges</p>
                    </div>
                    <div>
                      <p className="font-mono font-medium text-[#141A16] tabular-nums">
                        {preview.equivalents.treeDaysToAbsorb} d
                      </p>
                      <p className="text-[#6E7871] mt-0.5">1 tree absorbs</p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#6E7871]">Enter a quantity above 0 to calculate emissions.</p>
              )}
            </div>
          </div>
        </section>

        {/* Curriculum Modules */}
        <section id="objectives">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#141A16]">
                Five curriculum milestones, built end to end
              </h2>
              <p className="mt-1 text-sm text-[#4E5851]">
                Every module from the EcoTrack course blueprint maps directly to working software inside this app.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E6DF] rounded-xl p-6">
              <Calculator className="w-5 h-5 text-[#165A40]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#141A16]">
                01. Architecture &amp; Calculation
              </h3>
              <p className="mt-2 text-sm text-[#4E5851] leading-relaxed">
                Modular frontend, Express REST API, Firestore schema, and EPA/DEFRA emission coefficients for transport, food, and energy.
              </p>
            </div>
            <div className="bg-white border border-[#E2E6DF] rounded-xl p-6">
              <Sparkles className="w-5 h-5 text-[#165A40]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#141A16]">
                02. AI &amp; Cloud Services
              </h3>
              <p className="mt-2 text-sm text-[#4E5851] leading-relaxed">
                Server-side Gemini recommendations tailored to your actual logs, optional Carbon Interface API integration, and real-time Firestore sync.
              </p>
            </div>
            <div className="bg-white border border-[#E2E6DF] rounded-xl p-6">
              <TrendingDown className="w-5 h-5 text-[#165A40]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#141A16]">
                03. Dashboard &amp; Habits
              </h3>
              <p className="mt-2 text-sm text-[#4E5851] leading-relaxed">
                Monthly carbon budget gauge, multi-range trend charts, category shares, interactive logging, and 8 unlockable achievement badges.
              </p>
            </div>
          </div>
        </section>

        {/* Methodology footer strip */}
        <section id="methodology" className="pt-8 border-t border-[#E2E6DF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6E7871]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#165A40]" />
            <span>Private owner-scoped Firestore storage with hardened security rules</span>
          </div>
          <span>EcoTrack · Personal Carbon Footprint Monitor</span>
        </section>
      </main>
    </div>
  );
};
