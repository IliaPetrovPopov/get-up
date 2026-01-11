import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { startOfWeek, endOfWeek, format, startOfMonth, endOfMonth } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCurrentWeekRange() {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 }); // Monday
  const end = endOfWeek(now, { weekStartsOn: 1 }); // Sunday
  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
    startDate: start,
    endDate: end,
  };
}

export function getCurrentMonthRange() {
  const now = new Date();
  const start = startOfMonth(now);
  const end = endOfMonth(now);
  return {
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
    startDate: start,
    endDate: end,
  };
}

export function formatDate(date: string | Date, formatStr: string = 'MMM dd, yyyy') {
  return format(new Date(date), formatStr);
}

export function getPositionClass(rank: number): string {
  switch (rank) {
    case 1:
      return 'position-gold';
    case 2:
      return 'position-silver';
    case 3:
      return 'position-bronze';
    default:
      return 'bg-hero-cosmic-light';
  }
}

export function getDifficultyClass(difficulty: string): string {
  switch (difficulty) {
    case 'easy':
      return 'achievement-easy';
    case 'medium':
      return 'achievement-medium';
    case 'hard':
      return 'achievement-hard';
    default:
      return '';
  }
}

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'easy':
      return 'text-hero-green';
    case 'medium':
      return 'text-yellow-500';
    case 'hard':
      return 'text-hero-red';
    default:
      return 'text-gray-400';
  }
}

export function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    health: 'bg-green-600/30 text-green-400',
    mental: 'bg-purple-600/30 text-purple-400',
    productivity: 'bg-blue-600/30 text-blue-400',
    learning: 'bg-cyan-600/30 text-cyan-400',
    social: 'bg-pink-600/30 text-pink-400',
    digital: 'bg-indigo-600/30 text-indigo-400',
    fitness: 'bg-red-600/30 text-red-400',
    financial: 'bg-emerald-600/30 text-emerald-400',
    challenge: 'bg-orange-600/30 text-orange-400',
    creative: 'bg-fuchsia-600/30 text-fuchsia-400',
  };
  return colors[category] || 'bg-gray-600/30 text-gray-400';
}

export function generateAvatarUrl(name: string): string {
  const encodedName = encodeURIComponent(name);
  return `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodedName}&backgroundColor=1e1b4b`;
}

export function isVotingPeriod(): boolean {
  const now = new Date();
  const dayOfMonth = now.getDate();
  // Voting period: first 5 days of the month
  return dayOfMonth <= 5;
}

export function getWeekNumber(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
  return Math.ceil((days + startOfYear.getDay() + 1) / 7);
}
