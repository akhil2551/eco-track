import type { Timestamp } from 'firebase/firestore';
import type { EmissionCategory } from './emissions';

export interface UserProfileDoc {
  userId: string;
  displayName: string;
  email: string;
  photoURL?: string;
  monthlyBudgetKg: number;
  dailyBudgetKg: number;
  region: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface CarbonLogDoc {
  id: string;
  userId: string;
  category: EmissionCategory;
  activityKey: string;
  activityLabel: string;
  quantity: number;
  unit: string;
  factorUsed: number;
  co2Kg: number;
  dateStr: string;
  notes: string;
  source: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface RecommendationDoc {
  id: string;
  userId: string;
  title: string;
  summary: string;
  category: EmissionCategory | 'general';
  estimatedWeeklySavingsKg: number;
  difficulty: 'Easy' | 'Moderate' | 'Ambitious';
  status: 'active' | 'completed' | 'dismissed';
  actionSteps: string[];
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface BadgeDoc {
  id: string;
  userId: string;
  badgeKey: string;
  title: string;
  description: string;
  unlockedAt?: Timestamp | Date | null;
}

export type NavSection = 'overview' | 'log' | 'insights' | 'badges' | 'curriculum';
