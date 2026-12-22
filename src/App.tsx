import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  PlusCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { ActivityLogView, type SaveLogInput } from './components/ActivityLogView';
import { BadgesView } from './components/BadgesView';
import { CurriculumView } from './components/CurriculumView';
import { InsightsView } from './components/InsightsView';
import { LandingView } from './components/LandingView';
import { OverviewView } from './components/OverviewView';
import { BADGE_DEFINITIONS } from './lib/badges';
import {
  BLUEPRINT_LIMITS,
  buildSampleWeekEntries,
  calculateEmission,
  getRelativeDateISO,
  type EmissionCategory,
} from './lib/emissions';
import {
  OperationType,
  auth,
  db,
  getFriendlyFirestoreMessage,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './lib/firebase';
import type {
  BadgeDoc,
  CarbonLogDoc,
  NavSection,
  RecommendationDoc,
  UserProfileDoc,
} from './lib/types';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'log', label: 'Log Activity', icon: <PlusCircle className="w-4 h-4" /> },
  { id: 'insights', label: 'AI Insights', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'badges', label: 'Badges & Budget', icon: <Award className="w-4 h-4" /> },
  { id: 'curriculum', label: 'Curriculum', icon: <BookOpen className="w-4 h-4" /> },
];

const PAGE_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview',
    subtitle: 'Carbon budget, trends, and recent sustainability activity',
  },
  log: {
    title: 'Log Activity',
    subtitle: 'Record transport, food, and household energy emissions',
  },
  insights: {
    title: 'AI Insights',
    subtitle: 'Tailored reduction plans powered by your emission history',
  },
  badges: {
    title: 'Badges & Budget',
    subtitle: 'Track sustainability milestones and personal CO₂e targets',
  },
  curriculum: {
    title: 'Curriculum',
    subtitle: 'Course objectives, architecture diagram, and emission factors',
  },
};

function safeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  const needsPrefix = /^[=+\-@\t\r]/.test(escaped);
  return `"${needsPrefix ? `'${escaped}` : escaped}"`;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [logs, setLogs] = useState<CarbonLogDoc[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationDoc[]>([]);
  const [badges, setBadges] = useState<BadgeDoc[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadingSample, setLoadingSample] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unlockingRef = useRef<Set<string>>(new Set());

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setLogs([]);
        setRecommendations([]);
        setBadges([]);
        setDataLoading(false);
        unlockingRef.current.clear();
      }
    });
    return unsubscribe;
  }, []);

  // Load or initialize profile + attach bounded real-time listeners once authenticated
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let cancelled = false;
    setDataLoading(true);
    setAppError(null);

    const ensureProfile = async () => {
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(profileRef);
        if (cancelled) return;
        if (snap.exists()) {
          setProfile(snap.data() as UserProfileDoc);
        } else {
          const cleanName = (user.displayName || user.email?.split('@')[0] || 'EcoTrack Learner').slice(
            0,
            BLUEPRINT_LIMITS.DISPLAY_NAME_MAX,
          );
          const cleanEmail = (user.email || '').slice(0, BLUEPRINT_LIMITS.EMAIL_MAX);
          const baseProfile: Record<string, unknown> = {
            userId: uid,
            displayName: cleanName,
            email: cleanEmail,
            monthlyBudgetKg: 240,
            dailyBudgetKg: 8,
            region: 'Global Average',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (user.photoURL && user.photoURL.length <= BLUEPRINT_LIMITS.PHOTO_URL_MAX) {
            baseProfile.photoURL = user.photoURL;
          }
          await setDoc(profileRef, baseProfile);
          if (!cancelled) {
            setProfile({
              userId: uid,
              displayName: cleanName,
              email: cleanEmail,
              photoURL: typeof baseProfile.photoURL === 'string' ? baseProfile.photoURL : undefined,
              monthlyBudgetKg: 240,
              dailyBudgetKg: 8,
              region: 'Global Average',
            });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setAppError(getFriendlyFirestoreMessage(err));
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
          } catch {
            // logged cleanly
          }
        }
      }
    };

    void ensureProfile();

    const logsPath = `users/${uid}/logs`;
    const logsQuery = query(collection(db, logsPath), where('userId', '==', uid), limit(150));
    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        const items: CarbonLogDoc[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CarbonLogDoc, 'id'>) }))
          .sort((a, b) => (a.dateStr < b.dateStr ? 1 : a.dateStr > b.dateStr ? -1 : 0));
        setLogs(items);
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        setAppError(getFriendlyFirestoreMessage(err));
        try {
          handleFirestoreError(err, OperationType.LIST, logsPath);
        } catch {
          // logged cleanly
        }
      },
    );

    const recsPath = `users/${uid}/recommendations`;
    const recsQuery = query(collection(db, recsPath), where('userId', '==', uid), limit(40));
    const unsubRecs = onSnapshot(
      recsQuery,
      (snap) => {
        const items: RecommendationDoc[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<RecommendationDoc, 'id'>) }))
          .sort((a, b) => (a.id < b.id ? 1 : -1));
        setRecommendations(items);
      },
      (err) => {
        setAppError(getFriendlyFirestoreMessage(err));
        try {
          handleFirestoreError(err, OperationType.LIST, recsPath);
        } catch {
          // logged cleanly
        }
      },
    );

    const badgesPath = `users/${uid}/badges`;
    const badgesQuery = query(collection(db, badgesPath), where('userId', '==', uid), limit(20));
    const unsubBadges = onSnapshot(
      badgesQuery,
      (snap) => {
        const items: BadgeDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BadgeDoc, 'id'>),
        }));
        setBadges(items);
      },
      (err) => {
        setAppError(getFriendlyFirestoreMessage(err));
        try {
          handleFirestoreError(err, OperationType.LIST, badgesPath);
        } catch {
          // logged cleanly
        }
      },
    );

    return () => {
      cancelled = true;
      unsubLogs();
      unsubRecs();
      unsubBadges();
    };
  }, [authReady, uid, user]);

  // Evaluate and persist newly unlocked badges (guarded to avoid duplicate writes)
  useEffect(() => {
    if (!uid || !profile || dataLoading || logs.length === 0 && recommendations.length === 0) return;
    const existingKeys = new Set(badges.map((b) => b.badgeKey));

    for (const def of BADGE_DEFINITIONS) {
      if (existingKeys.has(def.badgeKey) || unlockingRef.current.has(def.badgeKey)) continue;
      const result = def.evaluate(logs, recommendations, profile.dailyBudgetKg);
      if (result.earned) {
        unlockingRef.current.add(def.badgeKey);
        const badgeRef = doc(db, `users/${uid}/badges`, def.badgeKey);
        void setDoc(badgeRef, {
          userId: uid,
          badgeKey: def.badgeKey,
          title: def.title.slice(0, BLUEPRINT_LIMITS.BADGE_TITLE_MAX),
          description: def.description.slice(0, BLUEPRINT_LIMITS.BADGE_DESC_MAX),
          unlockedAt: serverTimestamp(),
        }).catch((err) => {
          unlockingRef.current.delete(def.badgeKey);
          try {
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}/badges/${def.badgeKey}`);
          } catch {
            // logged cleanly
          }
        });
      }
    }
  }, [uid, profile, dataLoading, logs, recommendations, badges]);

  const handleSignIn = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(getFriendlyFirestoreMessage(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setActiveSection('overview');
  }, []);

  const handleSaveLog = useCallback(
    async (payload: SaveLogInput, editId?: string) => {
      if (!uid) throw new Error('Please sign in first.');
      const docId = editId || makeDocId('log');
      const path = `users/${uid}/logs/${docId}`;
      try {
        if (editId) {
          await updateDoc(doc(db, path), {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, path), {
            userId: uid,
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [uid],
  );

  const handleDeleteLog = useCallback(
    async (id: string) => {
      if (!uid) return;
      const path = `users/${uid}/logs/${id}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid],
  );

  const handleLoadSampleWeek = useCallback(async () => {
    if (!uid) return;
    setLoadingSample(true);
    setAppError(null);
    try {
      const batch = writeBatch(db);
      const entries = buildSampleWeekEntries();
      entries.forEach((entry, idx) => {
        const calc = calculateEmission(entry.activityKey, entry.quantity);
        const docId = `sample_${Date.now()}_${idx}`;
        batch.set(doc(db, `users/${uid}/logs`, docId), {
          userId: uid,
          category: calc.category,
          activityKey: calc.activityKey,
          activityLabel: calc.activityLabel.slice(0, BLUEPRINT_LIMITS.ACTIVITY_LABEL_MAX),
          quantity: calc.quantity,
          unit: calc.unit,
          factorUsed: calc.factorUsed,
          co2Kg: calc.co2Kg,
          dateStr: getRelativeDateISO(entry.daysAgo),
          notes: entry.notes.slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
          source: calc.source.slice(0, BLUEPRINT_LIMITS.SOURCE_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      setAppError(getFriendlyFirestoreMessage(err));
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/logs`);
      } catch {
        // logged cleanly
      }
    } finally {
      setLoadingSample(false);
    }
  }, [uid]);

  const handleSaveRecommendations = useCallback(
    async (
      items: Array<{
        title: string;
        summary: string;
        category: EmissionCategory | 'general';
        estimatedWeeklySavingsKg: number;
        difficulty: 'Easy' | 'Moderate' | 'Ambitious';
        actionSteps: string[];
      }>,
    ) => {
      if (!uid) return;
      try {
        const batch = writeBatch(db);
        items.slice(0, 4).forEach((item, idx) => {
          const recId = `rec_${Date.now()}_${idx}`;
          const steps = item.actionSteps
            .slice(0, BLUEPRINT_LIMITS.REC_STEPS_MAX)
            .map((s) => s.slice(0, BLUEPRINT_LIMITS.REC_STEP_MAX));
          batch.set(doc(db, `users/${uid}/recommendations`, recId), {
            userId: uid,
            title: item.title.slice(0, BLUEPRINT_LIMITS.REC_TITLE_MAX),
            summary: item.summary.slice(0, BLUEPRINT_LIMITS.REC_SUMMARY_MAX),
            category: item.category,
            estimatedWeeklySavingsKg: Math.max(0, Math.min(5000, item.estimatedWeeklySavingsKg)),
            difficulty: item.difficulty,
            status: 'active',
            actionSteps: steps.length > 0 ? steps : ['Start with one lower-carbon swap this week.'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}/recommendations`);
      }
    },
    [uid],
  );

  const handleUpdateRecStatus = useCallback(
    async (recId: string, status: 'completed' | 'dismissed') => {
      if (!uid) return;
      const path = `users/${uid}/recommendations/${recId}`;
      try {
        await updateDoc(doc(db, path), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid],
  );

  const handleDeleteRec = useCallback(
    async (recId: string) => {
      if (!uid) return;
      const path = `users/${uid}/recommendations/${recId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid],
  );

  const handleSaveBudget = useCallback(
    async (monthlyBudgetKg: number, dailyBudgetKg: number, region: string) => {
      if (!uid) return;
      const path = `users/${uid}`;
      try {
        await updateDoc(doc(db, path), {
          monthlyBudgetKg,
          dailyBudgetKg,
          region,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev ? { ...prev, monthlyBudgetKg, dailyBudgetKg, region } : prev,
        );
      } catch (err) {
        setAppError(getFriendlyFirestoreMessage(err));
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid],
  );

  const handleExportCsv = useCallback(() => {
    const header = ['Date', 'Category', 'Activity', 'Quantity', 'Unit', 'Factor_kg_per_unit', 'CO2e_kg', 'Source', 'Notes'];
    const rows = logs.map((l) =>
      [l.dateStr, l.category, l.activityLabel, l.quantity, l.unit, l.factorUsed, l.co2Kg, l.source, l.notes]
        .map(safeCsvCell)
        .join(','),
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecotrack-emissions-${getRelativeDateISO(0)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [logs]);

  const navigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8F6] flex items-center justify-center">
        <p className="text-sm text-[#6E7871]">Loading EcoTrack...</p>
      </div>
    );
  }

  if (!user) {
    return <LandingView onSignIn={handleSignIn} signingIn={signingIn} authError={authError} />;
  }

  const activeProfile: UserProfileDoc = profile || {
    userId: user.uid,
    displayName: user.displayName || 'EcoTrack Learner',
    email: user.email || '',
    monthlyBudgetKg: 240,
    dailyBudgetKg: 8,
    region: 'Global Average',
  };

  const pageMeta = PAGE_TITLES[activeSection];

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div>
        <div className="flex items-center justify-between mb-8 px-2">
          <span className="font-display text-xl font-semibold tracking-tight text-[#141A16]">
            EcoTrack
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-[#4E5851] hover:text-[#141A16] rounded-md cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E9F2EE] text-[#165A40]'
                    : 'text-[#4E5851] hover:bg-[#F0F2EE] hover:text-[#141A16]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-5 border-t border-[#E2E6DF]">
        <div className="flex items-center gap-3 px-2">
          {activeProfile.photoURL ? (
            <img
              src={activeProfile.photoURL}
              alt={activeProfile.displayName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-[#E2E6DF] shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#E9F2EE] text-[#165A40] flex items-center justify-center text-xs font-semibold shrink-0">
              {activeProfile.displayName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#141A16] truncate">
              {activeProfile.displayName}
            </p>
            <p className="text-[11px] text-[#6E7871] truncate font-mono tabular-nums">
              {activeProfile.monthlyBudgetKg} kg/mo goal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-4 w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#4E5851] hover:text-[#141A16] hover:bg-[#F0F2EE] rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#141A16] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-white border-r border-[#E2E6DF] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-[#E2E6DF] z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#F7F8F6]/95 backdrop-blur-sm border-b border-[#E2E6DF] px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#4E5851] hover:text-[#141A16] rounded-md cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-semibold text-[#141A16] truncate leading-tight">
                {pageMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-[#6E7871] truncate">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('log')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log emission
          </button>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {appError && (
            <div
              className="mb-6 bg-white border border-[#E6C3BE] rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-xs text-[#B9382C]"
              role="alert"
            >
              <span>{appError}</span>
              <button
                type="button"
                onClick={() => setAppError(null)}
                aria-label="Dismiss error"
                className="p-1 hover:bg-[#F9EDEB] rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              profile={activeProfile}
              logs={logs}
              recommendations={recommendations}
              badges={badges}
              loading={dataLoading}
              onNavigate={navigate}
              onDeleteLog={handleDeleteLog}
              onLoadSampleWeek={handleLoadSampleWeek}
              loadingSample={loadingSample}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeSection === 'log' && (
            <ActivityLogView
              logs={logs}
              onSaveLog={handleSaveLog}
              onDeleteLog={handleDeleteLog}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeSection === 'insights' && (
            <InsightsView
              profile={activeProfile}
              logs={logs}
              recommendations={recommendations}
              onSaveRecommendations={handleSaveRecommendations}
              onUpdateStatus={handleUpdateRecStatus}
              onDeleteRecommendation={handleDeleteRec}
            />
          )}

          {activeSection === 'badges' && (
            <BadgesView
              profile={activeProfile}
              logs={logs}
              recommendations={recommendations}
              badges={badges}
              onSaveBudget={handleSaveBudget}
            />
          )}

          {activeSection === 'curriculum' && <CurriculumView onNavigate={navigate} />}
        </main>
      </div>
    </div>
  );
}
