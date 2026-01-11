import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Zap,
  Target,
  Trophy,
  CheckCircle2,
  Crown,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { cn, getPositionClass, getDifficultyColor } from '@/lib/utils';
import { MAX_DAILY_ACHIEVEMENTS } from '@/types';

// Motivation GIF component
const MotivationCard = memo(() => (
    <div className="glass-card rounded-xl overflow-hidden border border-hero-purple/30 hover:border-hero-purple/50 transition-colors">
      <div className="p-3 md:p-4 bg-gradient-to-r from-hero-purple/20 to-hero-gold/20">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-400" />
          <span className="font-bold text-white text-sm md:text-base">Stay Motivated!</span>
        </div>
      </div>
      <div className="relative aspect-video bg-hero-cosmic-dark">
        <img
          src="https://media1.tenor.com/m/XeLDs3zstMkAAAAd/aethelthryth-mad-aethelthryth.gif"
          alt="Motivation GIF"
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-hero-cosmic-dark/50 to-transparent pointer-events-none" />
      </div>
    </div>
));

// Memoized stat card component
const StatCard = memo(({ icon: Icon, label, value, suffix, bgColor, iconColor }: {
  icon: typeof Trophy;
  label: string;
  value: number | string;
  suffix?: string;
  bgColor: string;
  iconColor: string;
}) => (
  <div className="glass-card rounded-xl p-4">
    <div className="flex items-center gap-3 mb-2">
      <div className={`p-2 rounded-lg ${bgColor}`}>
        <Icon className={`w-5 h-5 ${iconColor}`} />
      </div>
      <span className="text-gray-400 text-sm">{label}</span>
    </div>
    <div className="text-3xl font-bold text-white">
      {value}
      {suffix && <span className="text-lg text-gray-500">{suffix}</span>}
    </div>
  </div>
));

// Memoized leaderboard entry
const LeaderboardEntry = memo(({ entry, isCurrentUser }: {
  entry: { user_id: string; name: string; is_king?: boolean; rank: number; total_points: number };
  isCurrentUser: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        'flex items-center gap-3 p-3 rounded-lg',
        isCurrentUser ? 'bg-hero-gold/10 border border-hero-gold/30' : 'bg-white/5'
      )}
    >
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm',
          getPositionClass(entry.rank)
        )}
      >
        {entry.rank}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-white">{entry.name}</span>
          {entry.is_king && <Crown className="w-4 h-4 text-hero-gold" />}
        </div>
      </div>
      <div className="text-right">
        <div className="font-bold text-hero-gold">{entry.total_points}</div>
        <div className="text-xs text-gray-500">{t('common.points')}</div>
      </div>
    </div>
  );
});

// Memoized activity item
const ActivityItem = memo(({ ua, language }: {
  ua: { id: string; points_earned: number; achievement?: { name_bg?: string; name_en?: string; difficulty?: string } };
  language: string;
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
      <div className="p-2 rounded-lg bg-hero-green/20">
        <CheckCircle2 className="w-4 h-4 text-hero-green" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-white truncate">
          {language === 'bg' ? ua.achievement?.name_bg : ua.achievement?.name_en}
        </p>
        <p className={cn('text-xs', getDifficultyColor(ua.achievement?.difficulty || ''))}>
          {t(`difficulty.${ua.achievement?.difficulty}`)}
        </p>
      </div>
      <div className="flex items-center gap-1 text-hero-gold font-bold">
        +{ua.points_earned}
        <Zap className="w-3 h-3" />
      </div>
    </div>
  );
});

function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { dailyStats, userAchievements, weeklyLeaderboard, isLoading } = useData();

  const userRank = useMemo(() =>
    weeklyLeaderboard.find((e) => e.user_id === user?.id)?.rank || 0,
    [weeklyLeaderboard, user?.id]
  );

  const progressWidth = useMemo(() =>
    ((dailyStats?.achievements_completed || 0) / MAX_DAILY_ACHIEVEMENTS) * 100,
    [dailyStats?.achievements_completed]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            {t('dashboard.welcome')}, <span className="hero-text-gradient">{user?.name}</span>!
          </h1>
          {user?.is_king && (
            <div className="flex items-center gap-2 mt-2 text-hero-gold">
              <Crown className="w-5 h-5 crown-float" />
              <span className="font-semibold">{t('profile.kingTitle')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={CheckCircle2}
          label={t('dashboard.achievementsToday')}
          value={dailyStats?.achievements_completed || 0}
          suffix={`/${MAX_DAILY_ACHIEVEMENTS}`}
          bgColor="bg-hero-green/20"
          iconColor="text-hero-green"
        />
        <StatCard
          icon={Zap}
          label={t('dashboard.pointsToday')}
          value={dailyStats?.points_earned || 0}
          bgColor="bg-hero-gold/20"
          iconColor="text-hero-gold"
        />
        <StatCard
          icon={Target}
          label={t('dashboard.remaining')}
          value={dailyStats?.remaining_slots ?? MAX_DAILY_ACHIEVEMENTS}
          bgColor="bg-hero-purple/20"
          iconColor="text-hero-purple-light"
        />
        <StatCard
          icon={Trophy}
          label={t('profile.currentRank')}
          value={`#${userRank || '-'}`}
          bgColor="bg-hero-blue/20"
          iconColor="text-hero-blue-light"
        />
      </div>

      {/* Daily Progress Bar */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{t('dashboard.todayProgress')}</h2>
          <Link
            to="/achievements"
            className="flex items-center gap-1 text-hero-gold hover:text-hero-gold-light transition-colors"
          >
            <span>{t('dashboard.quickAdd')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="progress-bar mb-2">
          <div
            className="progress-fill transition-all duration-700 ease-out"
            style={{ width: `${progressWidth}%` }}
          />
        </div>

        <div className="flex justify-between text-sm text-gray-400">
          <span>
            {dailyStats?.achievements_completed || 0} {t('achievements.completed').toLowerCase()}
          </span>
          <span>
            {dailyStats?.remaining_slots ?? MAX_DAILY_ACHIEVEMENTS} {t('dashboard.remaining').toLowerCase()}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Weekly Leaderboard Preview */}
        <div className="glass-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">{t('dashboard.weeklyOverview')}</h2>
            <Link
              to="/leaderboard"
              className="text-hero-gold hover:text-hero-gold-light transition-colors"
            >
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

          <div className="space-y-3">
            {weeklyLeaderboard.slice(0, 5).map((entry) => (
              <LeaderboardEntry
                key={entry.user_id}
                entry={entry}
                isCurrentUser={entry.user_id === user?.id}
              />
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass-card rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-4">{t('dashboard.recentActivity')}</h2>

          <div className="space-y-3">
            {userAchievements.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t('dashboard.noAchievements')}</p>
                <Link
                  to="/achievements"
                  className="inline-block mt-3 text-hero-gold hover:underline"
                >
                  {t('dashboard.startJourney')}
                </Link>
              </div>
            ) : (
              userAchievements.slice(0, 5).map((ua) => (
                <ActivityItem key={ua.id} ua={ua} language={i18n.language} />
              ))
            )}
          </div>
        </div>

        {/* Motivation GIF - Hidden on mobile, visible on larger screens */}
        <div className="hidden lg:block">
          <MotivationCard />
        </div>
      </div>

      {/* Motivation GIF for mobile - Full width */}
      <div className="lg:hidden">
        <MotivationCard />
      </div>
    </div>
  );
}

export default memo(Dashboard);
