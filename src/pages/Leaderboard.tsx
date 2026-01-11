import { useState, useEffect, memo, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Trophy,
  Crown,
  Medal,
  Zap,
  Target,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { cn, getPositionClass, getCurrentWeekRange } from '@/lib/utils';
import Avatar from '@/components/Avatar';
import { differenceInDays, differenceInHours } from 'date-fns';
import { WEEKLY_BONUS_POINTS } from '@/types';

type Tab = 'weekly' | 'monthly';

// Memoized podium place component
const PodiumPlace = memo(({ entry, position, t }: {
  entry: { name: string; total_points: number } | undefined;
  position: 1 | 2 | 3;
  t: (key: string) => string;
}) => {
  if (!entry) return null;

  const configs = {
    1: {
      icon: Crown,
      iconSize: 'w-10 h-10',
      circleSize: 'w-20 h-20 md:w-24 md:h-24',
      cardSize: 'w-32 md:w-40',
      barHeight: 'h-32',
      barColor: 'from-hero-gold/20 to-hero-gold/40',
      pointsClass: 'text-3xl font-bold hero-text-gradient',
      positionClass: 'position-gold',
      extraClass: '-mt-8',
      cardBorder: 'border-2 border-hero-gold/50',
      showFloatingCrown: true,
    },
    2: {
      icon: Medal,
      iconSize: 'w-8 h-8',
      circleSize: 'w-16 h-16 md:w-20 md:h-20',
      cardSize: 'w-28 md:w-36',
      barHeight: 'h-24',
      barColor: 'from-gray-600/30 to-gray-400/30',
      pointsClass: 'text-2xl font-bold text-gray-300',
      positionClass: 'position-silver',
      extraClass: '',
      cardBorder: '',
      showFloatingCrown: false,
    },
    3: {
      icon: Medal,
      iconSize: 'w-8 h-8',
      circleSize: 'w-16 h-16 md:w-20 md:h-20',
      cardSize: 'w-28 md:w-36',
      barHeight: 'h-16',
      barColor: 'from-orange-900/30 to-orange-700/30',
      pointsClass: 'text-2xl font-bold text-orange-300',
      positionClass: 'position-bronze',
      extraClass: '',
      cardBorder: '',
      showFloatingCrown: false,
    },
  };

  const config = configs[position];
  const Icon = config.icon;

  return (
    <div className={`text-center ${config.extraClass}`}>
      {config.showFloatingCrown && (
        <div className="text-4xl mb-2">
          <Crown className="w-12 h-12 text-hero-gold mx-auto crown-float" />
        </div>
      )}
      <div className={`glass-card rounded-xl ${position === 1 ? 'p-6' : 'p-4'} ${config.cardSize} ${config.cardBorder}`}>
        <div className={`${config.circleSize} rounded-full ${config.positionClass} flex items-center justify-center mx-auto mb-3`}>
          <Icon className={`${config.iconSize} ${position === 1 ? 'text-hero-cosmic-dark' : position === 2 ? 'text-hero-cosmic-dark' : 'text-white'}`} />
        </div>
        <p className="font-bold text-white truncate">{entry.name}</p>
        <p className={config.pointsClass}>{entry.total_points}</p>
        <p className="text-xs text-gray-500">{t('common.points')}</p>
      </div>
      <div className={`${config.barHeight} bg-gradient-to-t ${config.barColor} rounded-t-none rounded-b-xl mt-2`} />
    </div>
  );
});

// Memoized leaderboard row
const LeaderboardRow = memo(({ entry, isCurrentUser, getPositionIcon }: {
  entry: { user_id: string; name: string; avatar_url?: string | null; hero_title?: string; is_king?: boolean; rank: number; total_points: number; achievements_count: number };
  isCurrentUser: boolean;
  getPositionIcon: (rank: number) => React.ReactNode;
}) => (
  <div
    className={cn(
      'grid grid-cols-12 gap-4 p-4 items-center transition-colors',
      isCurrentUser
        ? 'bg-hero-gold/10 border-l-4 border-hero-gold'
        : 'hover:bg-white/5'
    )}
  >
    {/* Rank */}
    <div className="col-span-2 md:col-span-1 flex justify-center">
      <div
        className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center',
          getPositionClass(entry.rank)
        )}
      >
        {getPositionIcon(entry.rank)}
      </div>
    </div>

    {/* Hero */}
    <div className="col-span-6 md:col-span-5">
      <div className="flex items-center gap-3">
        <Avatar
          name={entry.name}
          avatarUrl={entry.avatar_url}
          size="md"
          isKing={entry.is_king}
        />
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white">{entry.name}</span>
            {entry.is_king && (
              <Crown className="w-4 h-4 text-hero-gold" />
            )}
          </div>
          <span className="text-xs text-gray-500">{entry.hero_title}</span>
        </div>
      </div>
    </div>

    {/* Achievements (Desktop) */}
    <div className="hidden md:flex col-span-2 justify-center">
      <div className="flex items-center gap-1 text-gray-300">
        <Target className="w-4 h-4" />
        <span>{entry.achievements_count}</span>
      </div>
    </div>

    {/* Points */}
    <div className="col-span-4 md:col-span-2 text-center">
      <div className="font-bold text-hero-gold text-lg flex items-center justify-center gap-1">
        {entry.total_points}
        <Zap className="w-4 h-4" />
      </div>
    </div>

    {/* Trend (Desktop) */}
    <div className="hidden md:flex col-span-2 justify-center">
      {entry.rank <= 3 && (
        <span className="text-hero-green text-sm font-medium flex items-center gap-1">
          +{entry.rank === 1 ? WEEKLY_BONUS_POINTS.first : entry.rank === 2 ? WEEKLY_BONUS_POINTS.second : WEEKLY_BONUS_POINTS.third}
          <TrendingUp className="w-4 h-4" />
        </span>
      )}
    </div>
  </div>
));

function Leaderboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { weeklyLeaderboard, monthlyLeaderboard, isLoading } = useData();
  const [activeTab, setActiveTab] = useState<Tab>('weekly');
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0 });

  const leaderboard = activeTab === 'weekly' ? weeklyLeaderboard : monthlyLeaderboard;

  useEffect(() => {
    const calculateTimeLeft = () => {
      const { endDate } = getCurrentWeekRange();
      const now = new Date();
      const days = differenceInDays(endDate, now);
      const hours = differenceInHours(endDate, now) % 24;
      setTimeLeft({ days, hours });
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 60000);
    return () => clearInterval(interval);
  }, []);

  const getPositionIcon = useCallback((rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6" />;
      case 2:
        return <Medal className="w-6 h-6" />;
      case 3:
        return <Medal className="w-6 h-6" />;
      default:
        return <span className="text-lg font-bold">{rank}</span>;
    }
  }, []);

  const topThree = useMemo(() => leaderboard.slice(0, 3), [leaderboard]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-2xl md:text-4xl font-bold text-white mb-2">
          <Trophy className="inline-block w-7 h-7 md:w-10 md:h-10 text-hero-gold mr-2 md:mr-3 -mt-1" />
          {t('leaderboard.title')}
        </h1>

        {/* Time remaining */}
        <div className="flex items-center justify-center gap-2 text-gray-400 mt-3 md:mt-4 text-sm md:text-base">
          <Clock className="w-4 h-4 md:w-5 md:h-5" />
          <span>{t('leaderboard.weekEnds')}: </span>
          <span className="text-hero-gold font-bold">
            {timeLeft.days} {t('leaderboard.days')}, {timeLeft.hours} {t('leaderboard.hours')}
          </span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex justify-center gap-2">
        <button
          onClick={() => setActiveTab('weekly')}
          className={cn(
            'px-4 py-2 md:px-6 md:py-3 rounded-lg md:rounded-xl font-bold transition-all cursor-pointer text-sm md:text-base',
            activeTab === 'weekly'
              ? 'bg-hero-gold text-hero-cosmic-dark'
              : 'bg-white/10 text-gray-300 hover:bg-white/20'
          )}
        >
          {t('leaderboard.weekly')}
        </button>
        <button
          onClick={() => setActiveTab('monthly')}
          className={cn(
            'px-4 py-2 md:px-6 md:py-3 rounded-lg md:rounded-xl font-bold transition-all cursor-pointer text-sm md:text-base',
            activeTab === 'monthly'
              ? 'bg-hero-gold text-hero-cosmic-dark'
              : 'bg-white/10 text-gray-300 hover:bg-white/20'
          )}
        >
          {t('leaderboard.monthly')}
        </button>
      </div>

      {/* Bonus Points Info */}
      <div className="glass-card rounded-xl p-3 md:p-4 flex flex-wrap justify-center gap-3 md:gap-8">
        <div className="flex items-center gap-1.5 md:gap-2">
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full position-gold flex items-center justify-center">
            <Crown className="w-3 h-3 md:w-4 md:h-4 text-hero-cosmic-dark" />
          </div>
          <span className="text-gray-300 text-xs md:text-base">{t('leaderboard.firstPlace')}</span>
        </div>
        <div className="flex items-center gap-1.5 md:gap-2">
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full position-silver flex items-center justify-center">
            <span className="text-hero-cosmic-dark font-bold text-xs md:text-base">2</span>
          </div>
          <span className="text-gray-300 text-xs md:text-base">{t('leaderboard.secondPlace')}</span>
        </div>
        <div className="flex items-center gap-1.5 md:gap-2">
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full position-bronze flex items-center justify-center">
            <span className="text-white font-bold text-xs md:text-base">3</span>
          </div>
          <span className="text-gray-300 text-xs md:text-base">{t('leaderboard.thirdPlace')}</span>
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length >= 3 && (
        <div className="flex items-end justify-center gap-4 mb-8 pt-8">
          <PodiumPlace entry={topThree[1]} position={2} t={t} />
          <PodiumPlace entry={topThree[0]} position={1} t={t} />
          <PodiumPlace entry={topThree[2]} position={3} t={t} />
        </div>
      )}

      {/* Full Leaderboard Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-white/5 text-gray-400 font-medium text-sm">
          <div className="col-span-1 text-center">{t('leaderboard.rank')}</div>
          <div className="col-span-5">{t('leaderboard.hero')}</div>
          <div className="col-span-2 text-center">{t('leaderboard.achievements')}</div>
          <div className="col-span-2 text-center">{t('leaderboard.points')}</div>
          <div className="col-span-2 text-center">
            <TrendingUp className="w-4 h-4 inline" />
          </div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-white/5">
          {leaderboard.map((entry) => (
            <LeaderboardRow
              key={entry.user_id}
              entry={entry}
              isCurrentUser={entry.user_id === user?.id}
              getPositionIcon={getPositionIcon}
            />
          ))}

          {leaderboard.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              <Trophy className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>{t('dashboard.noHeroes')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(Leaderboard);
