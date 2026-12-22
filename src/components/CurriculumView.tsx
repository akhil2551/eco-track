import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { ACTIVITY_FACTORS, CATEGORY_META } from '../lib/emissions';
import type { NavSection } from '../lib/types';

interface CurriculumViewProps {
  onNavigate: (section: NavSection) => void;
}

const OBJECTIVES = [
  {
    number: '01',
    title: 'Analyse Sustainability Requirements & Design Architecture',
    summary:
      'Defined modular client, REST API, Firestore persistence, and AI recommendation layers with strict owner-scoped data boundaries.',
    skills: 'Generative AI · AI Solution Design · Problem Solving',
    implementation: 'System diagram below + firebase-blueprint.json schema',
    actionLabel: 'View Overview',
    target: 'overview' as NavSection,
  },
  {
    number: '02',
    title: 'Develop Carbon Tracking & Emission Calculation Modules',
    summary:
      'Built a calibrated calculation module covering 23 daily activities across transport, food consumption, and household energy.',
    skills: 'Emission Modeling · TypeScript · Quantitative Analysis',
    implementation: 'Live calculator + quick presets + CSV export',
    actionLabel: 'Open Logger',
    target: 'log' as NavSection,
  },
  {
    number: '03',
    title: 'Implement Backend Services & Integrate AI and Cloud APIs',
    summary:
      'Express REST endpoints (/api/emissions/calculate, /api/ai/recommendations, /api/ai/coach) paired with Firebase Firestore persistence and Carbon Interface API compatibility.',
    skills: 'Prompt Engineering · Generative AI · REST API Design',
    implementation: 'Server-side Gemini Interactions API + Firestore sync',
    actionLabel: 'Open AI Insights',
    target: 'insights' as NavSection,
  },
  {
    number: '04',
    title: 'Design & Develop an Interactive Sustainability Dashboard',
    summary:
      'Responsive React and Tailwind CSS workspace with a semicircular budget gauge, multi-range trend chart, category donut, recommendation cards, and milestone tracking.',
    skills: 'React · Tailwind CSS · Data Visualization',
    implementation: 'Overview dashboard + Badges & Budget console',
    actionLabel: 'View Badges',
    target: 'badges' as NavSection,
  },
  {
    number: '05',
    title: 'Evaluate, Test & Deploy a Full-Stack AI Application',
    summary:
      'Enforced ESLint security-rule verification, Dirty Dozen payload specs, TypeScript validation, structured Firestore error boundaries, and production build checks.',
    skills: 'Security Rules · AI Governance · Verification',
    implementation: 'firestore.rules + security_spec.md + ErrorBoundary',
    actionLabel: 'Open Overview',
    target: 'overview' as NavSection,
  },
];

export const CurriculumView: React.FC<CurriculumViewProps> = ({ onNavigate }) => {
  const [factorSearch, setFactorSearch] = useState('');

  const filteredFactors = ACTIVITY_FACTORS.filter((f) => {
    const q = factorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      f.label.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q) ||
      f.source.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Architecture Diagram */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#141A16]">
          Application architecture
        </h2>
        <p className="text-xs text-[#6E7871] mt-0.5">
          End-to-end data flow connecting React dashboard, Express services, AI recommendations, and Firebase Firestore
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          <div className="rounded-lg bg-[#F7F8F6] border border-[#E2E6DF] p-4">
            <p className="text-[11px] font-mono text-[#6E7871]">Client Layer</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-[#141A16]">
              React + Tailwind
            </h3>
            <p className="mt-1.5 text-xs text-[#4E5851] leading-relaxed">
              Budget gauge, trend charts, habit logger, badge engine, and error boundary.
            </p>
          </div>
          <div className="rounded-lg bg-[#F7F8F6] border border-[#E2E6DF] p-4">
            <p className="text-[11px] font-mono text-[#6E7871]">API Layer</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-[#141A16]">
              Express REST Server
            </h3>
            <p className="mt-1.5 text-xs text-[#4E5851] leading-relaxed">
              /api/emissions/calculate, /api/ai/recommendations, /api/ai/coach with Zod validation.
            </p>
          </div>
          <div className="rounded-lg bg-[#F7F8F6] border border-[#E2E6DF] p-4">
            <p className="text-[11px] font-mono text-[#6E7871]">Intelligence &amp; Factors</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-[#141A16]">
              Gemini + EPA/DEFRA
            </h3>
            <p className="mt-1.5 text-xs text-[#4E5851] leading-relaxed">
              Structured JSON insights via Interactions API and optional Carbon Interface API lookup.
            </p>
          </div>
          <div className="rounded-lg bg-[#F7F8F6] border border-[#E2E6DF] p-4">
            <p className="text-[11px] font-mono text-[#6E7871]">Persistence &amp; Auth</p>
            <h3 className="mt-1 font-display text-sm font-semibold text-[#141A16]">
              Firebase Firestore
            </h3>
            <p className="mt-1.5 text-xs text-[#4E5851] leading-relaxed">
              Google Sign-In with owner-isolated subcollections and audited security rules.
            </p>
          </div>
        </div>
      </section>

      {/* 5 Curriculum Objectives */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E6DF]">
          <h2 className="font-display text-lg font-semibold text-[#141A16]">
            Course curriculum progress
          </h2>
          <p className="text-xs text-[#6E7871] mt-0.5">
            All 5 EcoTrack project objectives implemented and navigable directly from this checklist
          </p>
        </div>

        <div className="divide-y divide-[#E2E6DF]">
          {OBJECTIVES.map((obj) => (
            <div
              key={obj.number}
              className="px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F7F8F6]/60 transition-colors"
            >
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2 text-xs text-[#165A40] font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Objective {obj.number}</span>
                  <span className="text-[#6E7871]" aria-hidden="true">·</span>
                  <span className="text-[#6E7871] font-normal">{obj.implementation}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-[#141A16]">
                  {obj.title}
                </h3>
                <p className="text-xs text-[#4E5851] leading-relaxed">{obj.summary}</p>
                <p className="text-[11px] text-[#6E7871] pt-0.5">Skills: {obj.skills}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(obj.target)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141A16] border border-[#E2E6DF] bg-white rounded-lg hover:bg-[#F0F2EE] transition-colors shrink-0 cursor-pointer whitespace-nowrap self-start md:self-center"
              >
                {obj.actionLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Emission Factor Reference Table */}
      <section className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E6DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#141A16]">
              Emission factor reference library
            </h2>
            <p className="text-xs text-[#6E7871] mt-0.5">
              {ACTIVITY_FACTORS.length} standard coefficients in kg CO₂e per unit
            </p>
          </div>
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6E7871] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={factorSearch}
              onChange={(e) => setFactorSearch(e.target.value)}
              placeholder="Filter activity or source"
              className="w-full h-9 pl-8 pr-3 text-xs bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2E6DF] bg-[#F7F8F6] text-left text-xs font-medium text-[#6E7871]">
                <th className="py-2.5 px-6">Activity</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4 text-right">Factor (kg CO₂e)</th>
                <th className="py-2.5 px-4">Unit</th>
                <th className="py-2.5 px-6">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6DF]">
              {filteredFactors.map((f) => (
                <tr key={f.key} className="hover:bg-[#F7F8F6]/70">
                  <td className="py-2 px-6 font-medium text-[#141A16]">{f.label}</td>
                  <td className="py-2 px-4 text-xs text-[#4E5851] whitespace-nowrap">
                    {CATEGORY_META[f.category].label}
                  </td>
                  <td className="py-2 px-4 text-right font-mono text-xs text-[#141A16] tabular-nums">
                    {f.factorKgPerUnit.toFixed(3)}
                  </td>
                  <td className="py-2 px-4 font-mono text-xs text-[#6E7871]">{f.unit}</td>
                  <td className="py-2 px-6 text-xs text-[#6E7871] whitespace-nowrap">{f.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
