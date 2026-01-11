import { useState, useMemo, memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Filter,
  CheckCircle2,
  Zap,
  Plus,
  X,
  Vote,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { useData } from '@/contexts/DataContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn, getDifficultyClass, getDifficultyColor, getCategoryColor } from '@/lib/utils';
import type { Difficulty, AchievementCategory } from '@/types';

const CATEGORIES: AchievementCategory[] = [
  'health',
  'mental',
  'productivity',
  'learning',
  'social',
  'digital',
  'fitness',
  'financial',
  'challenge',
  'creative',
];

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

// Memoized achievement card
const AchievementCard = memo(({
  achievement,
  isCompleted,
  isCompleting,
  canComplete,
  language,
  onComplete,
}: {
  achievement: { id: string; name_en: string; name_bg: string; difficulty: Difficulty; points: number };
  isCompleted: boolean;
  isCompleting: boolean;
  canComplete: boolean;
  language: string;
  onComplete: (id: string, points: number) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'glass-card glass-card-hover rounded-xl p-4',
        getDifficultyClass(achievement.difficulty),
        isCompleted && 'opacity-60'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-white">
            {language === 'bg' ? achievement.name_bg : achievement.name_en}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className={cn('text-sm font-medium', getDifficultyColor(achievement.difficulty))}>
              {t(`difficulty.${achievement.difficulty}`)}
            </span>
            <span className="text-hero-gold font-bold flex items-center gap-1">
              +{achievement.points}
              <Zap className="w-3 h-3" />
            </span>
          </div>
        </div>

        <button
          onClick={() => onComplete(achievement.id, achievement.points)}
          disabled={isCompleted || !canComplete || isCompleting}
          className={cn(
            'p-2 rounded-lg transition-all',
            isCompleted
              ? 'bg-hero-green/20 text-hero-green cursor-not-allowed'
              : canComplete
              ? 'bg-hero-gold/20 text-hero-gold hover:bg-hero-gold/30 cursor-pointer'
              : 'bg-gray-500/20 text-gray-500 cursor-not-allowed'
          )}
        >
          {isCompleting ? (
            <div className="w-5 h-5 border-2 border-hero-gold border-t-transparent rounded-full animate-spin" />
          ) : isCompleted ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <Plus className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
});

// Memoized pending achievement item
const PendingAchievementItem = memo(({
  achievement,
  userId,
  language,
  onVote,
}: {
  achievement: { id: string; name_en: string; name_bg: string; difficulty: Difficulty; category: AchievementCategory; points: number; created_by?: string };
  userId?: string;
  language: string;
  onVote: (id: string, approve: boolean) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex items-center justify-between p-3 rounded-lg bg-white/5',
        getDifficultyClass(achievement.difficulty)
      )}
    >
      <div>
        <p className="font-medium text-white">
          {language === 'bg' ? achievement.name_bg : achievement.name_en}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span className={cn('category-badge', getCategoryColor(achievement.category))}>
            {t(`achievements.categories.${achievement.category}`)}
          </span>
          <span className={cn('text-xs', getDifficultyColor(achievement.difficulty))}>
            {achievement.points} {t('achievements.points')}
          </span>
        </div>
      </div>
      {achievement.created_by !== userId && (
        <div className="flex gap-2">
          <button
            onClick={() => onVote(achievement.id, true)}
            className="p-2 rounded-lg bg-hero-green/20 hover:bg-hero-green/30 text-hero-green transition-colors cursor-pointer"
          >
            <ThumbsUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => onVote(achievement.id, false)}
            className="p-2 rounded-lg bg-hero-red/20 hover:bg-hero-red/30 text-hero-red transition-colors cursor-pointer"
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
});

function Achievements() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const {
    achievements,
    dailyStats,
    completeAchievement,
    getTodayCompletedIds,
    pendingCustomAchievements,
    submitCustomAchievement,
    voteOnCustomAchievement,
  } = useData();

  const [search, setSearch] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<AchievementCategory | 'all'>('all');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showPending, setShowPending] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);

  // Custom achievement form state
  const [customForm, setCustomForm] = useState({
    name_en: '',
    name_bg: '',
    category: 'health' as AchievementCategory,
    difficulty: 'easy' as Difficulty,
  });

  const todayCompletedIds = getTodayCompletedIds();
  const canComplete = (dailyStats?.remaining_slots ?? 20) > 0;

  const filteredAchievements = useMemo(() => {
    return achievements.filter((a) => {
      const matchesSearch =
        a.name_en.toLowerCase().includes(search.toLowerCase()) ||
        a.name_bg.toLowerCase().includes(search.toLowerCase());
      const matchesDifficulty =
        selectedDifficulty === 'all' || a.difficulty === selectedDifficulty;
      const matchesCategory =
        selectedCategory === 'all' || a.category === selectedCategory;
      return matchesSearch && matchesDifficulty && matchesCategory;
    });
  }, [achievements, search, selectedDifficulty, selectedCategory]);

  const groupedAchievements = useMemo(() => {
    const groups: Record<string, typeof filteredAchievements> = {};
    filteredAchievements.forEach((a) => {
      if (!groups[a.category]) {
        groups[a.category] = [];
      }
      groups[a.category].push(a);
    });
    return groups;
  }, [filteredAchievements]);

  const handleComplete = useCallback(async (achievementId: string, points: number) => {
    setCompletingId(achievementId);
    await completeAchievement(achievementId, points);
    setCompletingId(null);
  }, [completeAchievement]);

  const handleVote = useCallback((id: string, approve: boolean) => {
    voteOnCustomAchievement(id, approve);
  }, [voteOnCustomAchievement]);

  const handleSubmitCustom = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const points = customForm.difficulty === 'easy' ? 1 : customForm.difficulty === 'medium' ? 2 : 3;
    await submitCustomAchievement({
      ...customForm,
      points,
    });
    setCustomForm({
      name_en: '',
      name_bg: '',
      category: 'health',
      difficulty: 'easy',
    });
    setShowCustomForm(false);
  }, [customForm, submitCustomAchievement]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  }, []);

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('achievements.title')}</h1>
          <p className="text-gray-400 mt-1">
            {dailyStats?.remaining_slots ?? 20} {t('dashboard.remaining').toLowerCase()}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowPending(!showPending)}
            className={cn(
              'hero-button-secondary flex items-center gap-2 text-sm cursor-pointer',
              showPending && 'bg-hero-gold/20'
            )}
          >
            <Vote className="w-4 h-4" />
            {t('achievements.custom.pending')} ({pendingCustomAchievements.length})
          </button>
          <button
            onClick={() => setShowCustomForm(true)}
            className="hero-button flex items-center gap-2 text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('achievements.custom.title')}
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="glass-card rounded-xl p-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 z-10" />
          <input
            type="text"
            value={search}
            onChange={handleSearchChange}
            placeholder={t('achievements.search')}
            className="hero-input"
            style={{ paddingLeft: '3rem' }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          {/* Difficulty Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <div className="flex gap-1">
              <button
                onClick={() => setSelectedDifficulty('all')}
                className={cn(
                  'px-3 py-1 rounded-full text-sm font-medium transition-all cursor-pointer',
                  selectedDifficulty === 'all'
                    ? 'bg-hero-gold text-hero-cosmic-dark'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                )}
              >
                {t('achievements.filter.all')}
              </button>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDifficulty(d)}
                  className={cn(
                    'px-3 py-1 rounded-full text-sm font-medium transition-all cursor-pointer',
                    selectedDifficulty === d
                      ? d === 'easy'
                        ? 'bg-hero-green text-white'
                        : d === 'medium'
                        ? 'bg-yellow-500 text-white'
                        : 'bg-hero-red text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  )}
                >
                  {t(`achievements.filter.${d}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as AchievementCategory | 'all')}
            className="hero-select text-sm"
          >
            <option value="all">{t('achievements.categories.all')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`achievements.categories.${c}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pending Custom Achievements */}
      {showPending && pendingCustomAchievements.length > 0 && (
        <div className="glass-card rounded-xl p-4 border border-hero-purple/30 animate-fade-in">
          <h3 className="text-lg font-bold text-white mb-4">
            {t('achievements.custom.pending')}
          </h3>
          <div className="space-y-3">
            {pendingCustomAchievements.map((a) => (
              <PendingAchievementItem
                key={a.id}
                achievement={a}
                userId={user?.id}
                language={i18n.language}
                onVote={handleVote}
              />
            ))}
          </div>
        </div>
      )}

      {/* Achievements List */}
      <div className="space-y-6">
        {Object.entries(groupedAchievements).map(([category, categoryAchievements]) => (
          <div key={category} className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <span className={cn('category-badge', getCategoryColor(category))}>
                {t(`achievements.categories.${category}`)}
              </span>
              <span className="text-gray-500 text-sm font-normal">
                ({categoryAchievements.length})
              </span>
            </h2>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {categoryAchievements.map((achievement) => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                  isCompleted={todayCompletedIds.includes(achievement.id)}
                  isCompleting={completingId === achievement.id}
                  canComplete={canComplete}
                  language={i18n.language}
                  onComplete={handleComplete}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Custom Achievement Modal */}
      {showCustomForm && (
        <div
          className="modal-overlay animate-fade-in"
          onClick={() => setShowCustomForm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-card rounded-2xl p-6 w-full max-w-md mx-4 animate-scale-in"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {t('achievements.custom.title')}
              </h2>
              <button
                onClick={() => setShowCustomForm(false)}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmitCustom} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  {t('achievements.custom.nameEn')}
                </label>
                <input
                  type="text"
                  value={customForm.name_en}
                  onChange={(e) =>
                    setCustomForm({ ...customForm, name_en: e.target.value })
                  }
                  className="hero-input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  {t('achievements.custom.nameBg')}
                </label>
                <input
                  type="text"
                  value={customForm.name_bg}
                  onChange={(e) =>
                    setCustomForm({ ...customForm, name_bg: e.target.value })
                  }
                  className="hero-input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  {t('achievements.custom.category')}
                </label>
                <select
                  value={customForm.category}
                  onChange={(e) =>
                    setCustomForm({
                      ...customForm,
                      category: e.target.value as AchievementCategory,
                    })
                  }
                  className="hero-select w-full"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t(`achievements.categories.${c}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  {t('achievements.custom.difficulty')}
                </label>
                <div className="flex gap-2">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setCustomForm({ ...customForm, difficulty: d })
                      }
                      className={cn(
                        'flex-1 py-2 rounded-lg font-medium transition-all cursor-pointer',
                        customForm.difficulty === d
                          ? d === 'easy'
                            ? 'bg-hero-green text-white'
                            : d === 'medium'
                            ? 'bg-yellow-500 text-white'
                            : 'bg-hero-red text-white'
                          : 'bg-white/10 text-gray-300 hover:bg-white/20'
                      )}
                    >
                      {t(`difficulty.${d}`)} ({d === 'easy' ? 1 : d === 'medium' ? 2 : 3}pt)
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="hero-button w-full flex items-center justify-center gap-2 cursor-pointer"
              >
                <Vote className="w-4 h-4" />
                {t('achievements.custom.submit')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(Achievements);
