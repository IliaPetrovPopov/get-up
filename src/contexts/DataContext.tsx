import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';
import { getCurrentWeekRange, getCurrentMonthRange } from '@/lib/utils';
import type {
  Achievement,
  UserAchievement,
  LeaderboardEntry,
  DailyStats,
  PrizeSuggestion,
} from '@/types';
import { MAX_DAILY_ACHIEVEMENTS } from '@/types';
import { format } from 'date-fns';

interface DataContextType {
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  weeklyLeaderboard: LeaderboardEntry[];
  monthlyLeaderboard: LeaderboardEntry[];
  dailyStats: DailyStats | null;
  prizeSuggestions: PrizeSuggestion[];
  pendingCustomAchievements: Achievement[];
  isLoading: boolean;
  error: string | null;
  completeAchievement: (achievementId: string, points: number) => Promise<{ success: boolean; error?: string }>;
  submitCustomAchievement: (data: {
    name_en: string;
    name_bg: string;
    category: string;
    difficulty: string;
    points: number;
  }) => Promise<{ success: boolean; error?: string }>;
  voteOnCustomAchievement: (achievementId: string, approved: boolean) => Promise<{ success: boolean; error?: string }>;
  submitPrizeSuggestion: (suggestionEn: string, suggestionBg: string) => Promise<{ success: boolean; error?: string }>;
  voteForPrize: (suggestionId: string) => Promise<{ success: boolean; error?: string }>;
  refreshData: () => Promise<void>;
  getTodayCompletedIds: () => string[];
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [monthlyLeaderboard, setMonthlyLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null);
  const [prizeSuggestions, setPrizeSuggestions] = useState<PrizeSuggestion[]>([]);
  const [pendingCustomAchievements, setPendingCustomAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Refs to prevent duplicate fetches
  const isFetchingRef = useRef(false);
  const lastFetchRef = useRef<number>(0);
  const FETCH_DEBOUNCE = 1000; // 1 second debounce

  const fetchAchievements = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('achievements')
        .select('*')
        .eq('is_approved', true)
        .order('category')
        .order('difficulty');

      if (error) throw error;
      setAchievements(data || []);
    } catch (err) {
      console.error('Error fetching achievements:', err);
      setError('Failed to load achievements');
    }
  }, []);

  const fetchPendingCustomAchievements = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('achievements')
        .select('*')
        .eq('is_custom', true)
        .eq('is_approved', false);

      if (error) throw error;
      setPendingCustomAchievements(data || []);
    } catch (err) {
      console.error('Error fetching pending achievements:', err);
    }
  }, []);

  const fetchUserAchievements = useCallback(async () => {
    if (!user) return;

    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('user_achievements')
        .select(`
          *,
          achievement:achievements(*)
        `)
        .eq('user_id', user.id)
        .gte('completed_at', `${today}T00:00:00`)
        .lte('completed_at', `${today}T23:59:59`)
        .order('completed_at', { ascending: false });

      if (error) throw error;
      setUserAchievements(data || []);

      const completedCount = data?.length || 0;
      const pointsEarned = data?.reduce((sum, ua) => sum + ua.points_earned, 0) || 0;

      setDailyStats({
        date: today,
        achievements_completed: completedCount,
        points_earned: pointsEarned,
        remaining_slots: MAX_DAILY_ACHIEVEMENTS - completedCount,
      });
    } catch (err) {
      console.error('Error fetching user achievements:', err);
    }
  }, [user]);

  const fetchWeeklyLeaderboard = useCallback(async () => {
    const { start, end } = getCurrentWeekRange();

    try {
      const [usersResult, scoresResult, countsResult] = await Promise.all([
        supabase.from('users').select('*').not('name', 'is', null),
        supabase.from('weekly_scores').select('*').eq('week_start', start),
        supabase
          .from('user_achievements')
          .select('user_id')
          .gte('completed_at', `${start}T00:00:00`)
          .lte('completed_at', `${end}T23:59:59`),
      ]);

      if (usersResult.error) throw usersResult.error;
      if (scoresResult.error) throw scoresResult.error;
      if (countsResult.error) throw countsResult.error;

      const countsByUser: Record<string, number> = {};
      countsResult.data?.forEach((a) => {
        countsByUser[a.user_id] = (countsByUser[a.user_id] || 0) + 1;
      });

      const leaderboard: LeaderboardEntry[] = (usersResult.data || []).map((u) => {
        const score = scoresResult.data?.find((s) => s.user_id === u.id);
        return {
          user_id: u.id,
          name: u.name,
          avatar_url: u.avatar_url,
          hero_title: u.hero_title,
          total_points: score?.total_points || 0,
          rank: 0,
          is_king: u.is_king,
          achievements_count: countsByUser[u.id] || 0,
        };
      });

      leaderboard.sort((a, b) => b.total_points - a.total_points);
      leaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      setWeeklyLeaderboard(leaderboard);
    } catch (err) {
      console.error('Error fetching weekly leaderboard:', err);
    }
  }, []);

  const fetchMonthlyLeaderboard = useCallback(async () => {
    const { start, end } = getCurrentMonthRange();

    try {
      const [usersResult, achievementsResult, weeklyResult] = await Promise.all([
        supabase.from('users').select('*').not('name', 'is', null),
        supabase
          .from('user_achievements')
          .select('user_id, points_earned')
          .gte('completed_at', `${start}T00:00:00`)
          .lte('completed_at', `${end}T23:59:59`),
        supabase
          .from('weekly_scores')
          .select('user_id, bonus_points')
          .gte('week_start', start)
          .lte('week_end', end),
      ]);

      if (usersResult.error) throw usersResult.error;
      if (achievementsResult.error) throw achievementsResult.error;
      if (weeklyResult.error) throw weeklyResult.error;

      const pointsByUser: Record<string, number> = {};
      const bonusByUser: Record<string, number> = {};
      const countsByUser: Record<string, number> = {};

      achievementsResult.data?.forEach((a) => {
        pointsByUser[a.user_id] = (pointsByUser[a.user_id] || 0) + a.points_earned;
        countsByUser[a.user_id] = (countsByUser[a.user_id] || 0) + 1;
      });

      weeklyResult.data?.forEach((s) => {
        bonusByUser[s.user_id] = (bonusByUser[s.user_id] || 0) + s.bonus_points;
      });

      const leaderboard: LeaderboardEntry[] = (usersResult.data || []).map((u) => ({
        user_id: u.id,
        name: u.name,
        avatar_url: u.avatar_url,
        hero_title: u.hero_title,
        total_points: (pointsByUser[u.id] || 0) + (bonusByUser[u.id] || 0),
        rank: 0,
        is_king: u.is_king,
        achievements_count: countsByUser[u.id] || 0,
      }));

      leaderboard.sort((a, b) => b.total_points - a.total_points);
      leaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      setMonthlyLeaderboard(leaderboard);
    } catch (err) {
      console.error('Error fetching monthly leaderboard:', err);
    }
  }, []);

  const fetchPrizeSuggestions = useCallback(async () => {
    const { month, year } = getCurrentMonthRange();

    try {
      const [suggestionsResult, votesResult] = await Promise.all([
        supabase
          .from('prize_suggestions')
          .select(`*, user:users(name, avatar_url)`)
          .eq('month', month)
          .eq('year', year),
        supabase.from('prize_votes').select('suggestion_id'),
      ]);

      if (suggestionsResult.error) throw suggestionsResult.error;
      if (votesResult.error) throw votesResult.error;

      const voteCountMap: Record<string, number> = {};
      votesResult.data?.forEach((v) => {
        voteCountMap[v.suggestion_id] = (voteCountMap[v.suggestion_id] || 0) + 1;
      });

      const suggestionsWithVotes = (suggestionsResult.data || []).map((s) => ({
        ...s,
        vote_count: voteCountMap[s.id] || 0,
      }));

      suggestionsWithVotes.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
      setPrizeSuggestions(suggestionsWithVotes);
    } catch (err) {
      console.error('Error fetching prize suggestions:', err);
    }
  }, []);

  const refreshData = useCallback(async () => {
    // Debounce: prevent rapid successive calls
    const now = Date.now();
    if (now - lastFetchRef.current < FETCH_DEBOUNCE) {
      return;
    }

    // Prevent concurrent fetches
    if (isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;
    lastFetchRef.current = now;
    setIsLoading(true);
    setError(null);

    try {
      await Promise.all([
        fetchAchievements(),
        fetchPendingCustomAchievements(),
        fetchUserAchievements(),
        fetchWeeklyLeaderboard(),
        fetchMonthlyLeaderboard(),
        fetchPrizeSuggestions(),
      ]);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [
    fetchAchievements,
    fetchPendingCustomAchievements,
    fetchUserAchievements,
    fetchWeeklyLeaderboard,
    fetchMonthlyLeaderboard,
    fetchPrizeSuggestions,
  ]);

  useEffect(() => {
    if (user?.name) {
      refreshData();
    } else {
      setIsLoading(false);
    }
  }, [user?.id, user?.name]); // Only depend on user.id and user.name, not the whole refreshData

  const completeAchievement = useCallback(async (
    achievementId: string,
    points: number
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    if (dailyStats && dailyStats.remaining_slots <= 0) {
      return { success: false, error: 'Daily limit reached' };
    }

    try {
      const today = new Date();
      const { error } = await supabase.from('user_achievements').insert({
        user_id: user.id,
        achievement_id: achievementId,
        points_earned: points,
        completed_at: today.toISOString(),
        completed_date: today.toISOString().split('T')[0],
      });

      if (error) throw error;

      // Only fetch what changed
      await Promise.all([
        fetchUserAchievements(),
        fetchWeeklyLeaderboard(),
        fetchMonthlyLeaderboard(),
      ]);

      return { success: true };
    } catch (err: any) {
      console.error('Error completing achievement:', err);
      if (err.message?.includes('Daily achievement limit')) {
        return { success: false, error: 'Daily limit reached' };
      }
      if (err.code === '23505') {
        return { success: false, error: 'Already completed today' };
      }
      return { success: false, error: 'Failed to complete achievement' };
    }
  }, [user, dailyStats, fetchUserAchievements, fetchWeeklyLeaderboard, fetchMonthlyLeaderboard]);

  const submitCustomAchievement = useCallback(async (data: {
    name_en: string;
    name_bg: string;
    category: string;
    difficulty: string;
    points: number;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      const { error } = await supabase.from('achievements').insert({
        ...data,
        is_custom: true,
        is_approved: false,
        created_by: user.id,
      });

      if (error) throw error;

      await fetchPendingCustomAchievements();
      return { success: true };
    } catch (err) {
      console.error('Error submitting custom achievement:', err);
      return { success: false, error: 'Failed to submit achievement' };
    }
  }, [user, fetchPendingCustomAchievements]);

  const voteOnCustomAchievement = useCallback(async (
    achievementId: string,
    approved: boolean
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      const { error } = await supabase.from('custom_achievement_votes').insert({
        achievement_id: achievementId,
        user_id: user.id,
        approved,
      });

      if (error) throw error;

      await Promise.all([
        fetchPendingCustomAchievements(),
        fetchAchievements(),
      ]);
      return { success: true };
    } catch (err: any) {
      console.error('Error voting on achievement:', err);
      if (err.code === '23505') {
        return { success: false, error: 'Already voted' };
      }
      return { success: false, error: 'Failed to vote' };
    }
  }, [user, fetchPendingCustomAchievements, fetchAchievements]);

  const submitPrizeSuggestion = useCallback(async (
    suggestionEn: string,
    suggestionBg: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    const { month, year } = getCurrentMonthRange();

    try {
      const { error } = await supabase.from('prize_suggestions').insert({
        month,
        year,
        user_id: user.id,
        suggestion_en: suggestionEn,
        suggestion_bg: suggestionBg,
      });

      if (error) throw error;

      await fetchPrizeSuggestions();
      return { success: true };
    } catch (err) {
      console.error('Error submitting prize suggestion:', err);
      return { success: false, error: 'Failed to submit suggestion' };
    }
  }, [user, fetchPrizeSuggestions]);

  const voteForPrize = useCallback(async (
    suggestionId: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      const { error } = await supabase.from('prize_votes').insert({
        suggestion_id: suggestionId,
        user_id: user.id,
      });

      if (error) throw error;

      await fetchPrizeSuggestions();
      return { success: true };
    } catch (err: any) {
      console.error('Error voting for prize:', err);
      if (err.code === '23505') {
        return { success: false, error: 'Already voted' };
      }
      return { success: false, error: 'Failed to vote' };
    }
  }, [user, fetchPrizeSuggestions]);

  const getTodayCompletedIds = useCallback((): string[] => {
    return userAchievements.map((ua) => ua.achievement_id);
  }, [userAchievements]);

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    achievements,
    userAchievements,
    weeklyLeaderboard,
    monthlyLeaderboard,
    dailyStats,
    prizeSuggestions,
    pendingCustomAchievements,
    isLoading,
    error,
    completeAchievement,
    submitCustomAchievement,
    voteOnCustomAchievement,
    submitPrizeSuggestion,
    voteForPrize,
    refreshData,
    getTodayCompletedIds,
  }), [
    achievements,
    userAchievements,
    weeklyLeaderboard,
    monthlyLeaderboard,
    dailyStats,
    prizeSuggestions,
    pendingCustomAchievements,
    isLoading,
    error,
    completeAchievement,
    submitCustomAchievement,
    voteOnCustomAchievement,
    submitPrizeSuggestion,
    voteForPrize,
    refreshData,
    getTodayCompletedIds,
  ]);

  return (
    <DataContext.Provider value={contextValue}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
