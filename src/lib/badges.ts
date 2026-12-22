import type { CarbonLogDoc, RecommendationDoc } from './types';

export interface BadgeDefinition {
  badgeKey: string;
  title: string;
  description: string;
  criteria: string;
  iconName: 'sprout' | 'calendar' | 'bike' | 'leaf' | 'target' | 'check' | 'compass' | 'sun';
  evaluate: (logs: CarbonLogDoc[], recs: RecommendationDoc[], dailyBudgetKg: number) => {
    earned: boolean;
    current: number;
    target: number;
  };
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    badgeKey: 'first_step',
    title: 'First Step',
    description: 'Recorded your very first carbon footprint entry.',
    criteria: 'Log 1 emission activity',
    iconName: 'sprout',
    evaluate: (logs) => ({
      earned: logs.length >= 1,
      current: Math.min(logs.length, 1),
      target: 1,
    }),
  },
  {
    badgeKey: 'three_day_tracker',
    title: 'Steady Logger',
    description: 'Built awareness by logging across three separate days.',
    criteria: 'Log entries on 3 distinct days',
    iconName: 'calendar',
    evaluate: (logs) => {
      const days = new Set(logs.map((l) => l.dateStr)).size;
      return { earned: days >= 3, current: Math.min(days, 3), target: 3 };
    },
  },
  {
    badgeKey: 'zero_emission_commute',
    title: 'Zero-Emission Commuter',
    description: 'Replaced a motorized trip with cycling or walking.',
    criteria: 'Log 1 bicycle or walking trip',
    iconName: 'bike',
    evaluate: (logs) => {
      const count = logs.filter((l) => l.activityKey === 'bike_walk').length;
      return { earned: count >= 1, current: Math.min(count, 1), target: 1 };
    },
  },
  {
    badgeKey: 'plant_forward',
    title: 'Plant-Forward',
    description: 'Prioritized lower-carbon meals across your food log.',
    criteria: 'Log 2 vegetarian or vegan meals',
    iconName: 'leaf',
    evaluate: (logs) => {
      const count = logs
        .filter((l) => l.activityKey === 'meal_vegan' || l.activityKey === 'meal_vegetarian')
        .reduce((sum, l) => sum + Math.max(1, Math.round(l.quantity)), 0);
      return { earned: count >= 2, current: Math.min(count, 2), target: 2 };
    },
  },
  {
    badgeKey: 'under_budget',
    title: 'Budget Keeper',
    description: 'Kept daily emissions below your personal target.',
    criteria: 'Stay under daily budget on 2 logged days',
    iconName: 'target',
    evaluate: (logs, _recs, dailyBudgetKg) => {
      const byDay = new Map<string, number>();
      for (const l of logs) {
        byDay.set(l.dateStr, (byDay.get(l.dateStr) || 0) + l.co2Kg);
      }
      let underDays = 0;
      byDay.forEach((total) => {
        if (total <= dailyBudgetKg) underDays += 1;
      });
      return { earned: underDays >= 2, current: Math.min(underDays, 2), target: 2 };
    },
  },
  {
    badgeKey: 'full_coverage',
    title: 'Whole-Life Tracker',
    description: 'Monitored transport, food, and household energy together.',
    criteria: 'Log entries in all 3 categories',
    iconName: 'compass',
    evaluate: (logs) => {
      const cats = new Set(logs.map((l) => l.category)).size;
      return { earned: cats >= 3, current: cats, target: 3 };
    },
  },
  {
    badgeKey: 'clean_energy',
    title: 'Clean Power Advocate',
    description: 'Tracked solar, wind, or renewable electricity consumption.',
    criteria: 'Log renewable electricity usage',
    iconName: 'sun',
    evaluate: (logs) => {
      const count = logs.filter((l) => l.activityKey === 'renewable_electricity').length;
      return { earned: count >= 1, current: Math.min(count, 1), target: 1 };
    },
  },
  {
    badgeKey: 'action_taker',
    title: 'Action Taker',
    description: 'Turned an AI sustainability insight into real action.',
    criteria: 'Complete 1 AI recommendation',
    iconName: 'check',
    evaluate: (_logs, recs) => {
      const count = recs.filter((r) => r.status === 'completed').length;
      return { earned: count >= 1, current: Math.min(count, 1), target: 1 };
    },
  },
];
