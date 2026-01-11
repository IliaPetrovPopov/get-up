export type Difficulty = 'easy' | 'medium' | 'hard';

export type AchievementCategory =
  | 'health'
  | 'mental'
  | 'productivity'
  | 'learning'
  | 'social'
  | 'digital'
  | 'fitness'
  | 'financial'
  | 'challenge'
  | 'creative';

export interface Achievement {
  id: string;
  name_en: string;
  name_bg: string;
  category: AchievementCategory;
  difficulty: Difficulty;
  points: number;
  is_custom: boolean;
  is_approved: boolean;
  created_by?: string;
  created_at: string;
}

export interface User {
  id: string;
  access_key: string;
  name: string;
  avatar_url?: string;
  hero_title?: string;
  is_king: boolean;
  created_at: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  completed_at: string;
  points_earned: number;
  achievement?: Achievement;
}

export interface WeeklyScore {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  total_points: number;
  rank?: number;
  bonus_points: number;
  user?: User;
}

export interface MonthlyRanking {
  id: string;
  user_id: string;
  month: number;
  year: number;
  total_points: number;
  weekly_bonus_points: number;
  rank: number;
  is_king: boolean;
  user?: User;
}

export interface CustomAchievementVote {
  id: string;
  achievement_id: string;
  user_id: string;
  approved: boolean;
  created_at: string;
}

export interface PrizeSuggestion {
  id: string;
  month: number;
  year: number;
  user_id: string;
  suggestion_en: string;
  suggestion_bg: string;
  created_at: string;
  user?: User;
  vote_count?: number;
}

export interface PrizeVote {
  id: string;
  suggestion_id: string;
  user_id: string;
  created_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  name: string;
  avatar_url?: string;
  hero_title?: string;
  total_points: number;
  rank: number;
  is_king: boolean;
  achievements_count: number;
}

export interface DailyStats {
  date: string;
  achievements_completed: number;
  points_earned: number;
  remaining_slots: number;
}

export const DIFFICULTY_POINTS: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export const WEEKLY_BONUS_POINTS = {
  first: 15,
  second: 10,
  third: 5,
};

export const MAX_DAILY_ACHIEVEMENTS = 20;
export const TOTAL_USERS = 7;

export const ACCESS_KEYS = [
  'HERO-ALPHA-7X9K',
  'HERO-BRAVE-3M2P',
  'HERO-COSMIC-8Q4R',
  'HERO-DELTA-5N6T',
  'HERO-EAGLE-2W8Y',
  'HERO-FORCE-9J3V',
  'HERO-GLORY-4L1Z',
];
