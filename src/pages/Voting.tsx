import { useState, memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Vote,
  Crown,
  Gift,
  Calendar,
  CheckCircle2,
  Send,
  Trophy,
  Sparkles,
  Star,
  Zap,
  Target,
  Flame,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { isVotingPeriod, getCurrentMonthRange } from '@/lib/utils';
import { cn } from '@/lib/utils';

// Epic King Showcase Component
const KingShowcase = memo(({ king, t }: {
  king: { name: string; total_points: number; achievements_count: number; is_king?: boolean } | null;
  t: (key: string) => string;
}) => {
  if (!king) {
    return (
      <div className="relative overflow-hidden rounded-2xl">
        {/* Empty throne state */}
        <div className="glass-card border-2 border-dashed border-hero-gold/30 rounded-2xl p-8 md:p-12 text-center">
          <div className="relative inline-block mb-6">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-hero-cosmic-light/50 flex items-center justify-center">
              <Crown className="w-12 h-12 md:w-16 md:h-16 text-gray-600" />
            </div>
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-gray-400 mb-2">
            {t('voting.noKingYet')}
          </h3>
          <p className="text-gray-500 text-sm md:text-base">
            {t('voting.subtitle')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-hero-gold/20 via-hero-purple/10 to-hero-gold/20 rounded-2xl" />

      {/* Decorative elements - contained within bounds */}
      <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
        {/* Floating sparkles */}
        <div className="absolute top-8 left-[10%] animate-float">
          <Star className="w-4 h-4 md:w-5 md:h-5 text-hero-gold/60 fill-hero-gold/40" />
        </div>
        <div className="absolute top-12 right-[15%] animate-float-slow">
          <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-hero-gold/50" />
        </div>
        <div className="absolute bottom-16 left-[15%] animate-float" style={{ animationDelay: '1s' }}>
          <Star className="w-3 h-3 md:w-4 md:h-4 text-yellow-400/50 fill-yellow-400/30" />
        </div>
        <div className="absolute bottom-12 right-[20%] animate-float-slow" style={{ animationDelay: '0.5s' }}>
          <Star className="w-3 h-3 md:w-4 md:h-4 text-hero-purple-light/50 fill-hero-purple-light/30" />
        </div>

        {/* Radial glow behind crown */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] md:w-[350px] md:h-[350px] rounded-full bg-hero-gold/10 blur-3xl" />
      </div>

      {/* Main content */}
      <div className="relative glass-card border-2 border-hero-gold/40 rounded-2xl p-6 md:p-8">
        {/* Title */}
        <div className="text-center mb-4 md:mb-6">
          <div className="inline-flex items-center gap-2 mb-2">
            <Crown className="w-5 h-5 md:w-6 md:h-6 text-hero-gold" />
            <h2 className="text-lg md:text-xl font-bold text-hero-gold">
              {t('voting.currentKing')}
            </h2>
            <Crown className="w-5 h-5 md:w-6 md:h-6 text-hero-gold" />
          </div>
          <div className="h-0.5 w-24 md:w-32 mx-auto bg-gradient-to-r from-transparent via-hero-gold/50 to-transparent" />
        </div>

        {/* King Avatar and Name */}
        <div className="flex flex-col items-center mb-6 md:mb-8">
          {/* Avatar with animated rings */}
          <div className="relative mb-6 md:mb-8">
            {/* Container for rings to prevent overflow */}
            <div className="absolute inset-[-16px] md:inset-[-20px] flex items-center justify-center">
              {/* Outer rotating ring */}
              <div className="absolute w-[calc(100%)] h-[calc(100%)] rounded-full border-2 border-dashed border-hero-gold/30 animate-spin-slow" />
              {/* Middle pulsing ring */}
              <div className="absolute w-[calc(100%-12px)] h-[calc(100%-12px)] md:w-[calc(100%-16px)] md:h-[calc(100%-16px)] rounded-full border border-hero-gold/50 animate-pulse" />
            </div>
            {/* Avatar */}
            <div className="relative w-20 h-20 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-hero-gold via-yellow-500 to-hero-gold flex items-center justify-center shadow-2xl shadow-hero-gold/40">
              <span className="text-3xl md:text-4xl font-black text-hero-cosmic-dark">
                {king.name?.charAt(0).toUpperCase()}
              </span>
              {/* Crown on avatar */}
              <div className="absolute -top-2 md:-top-3 left-1/2 -translate-x-1/2">
                <Crown className="w-6 h-6 md:w-8 md:h-8 text-hero-gold drop-shadow-lg crown-float" />
              </div>
            </div>
          </div>

          {/* King Name with glow */}
          <h3 className="text-xl md:text-3xl font-black text-white mb-2 text-center px-4">
            <span className="hero-text-gradient drop-shadow-lg">{king.name}</span>
          </h3>

          {/* Title badge */}
          <div className="inline-flex items-center gap-1.5 md:gap-2 px-3 py-1 md:px-4 md:py-1.5 rounded-full bg-hero-gold/20 border border-hero-gold/40">
            <Flame className="w-3.5 h-3.5 md:w-4 md:h-4 text-orange-400" />
            <span className="text-xs md:text-sm font-bold text-hero-gold">{t('profile.kingTitle')}</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 md:gap-4 max-w-sm mx-auto">
          {/* Points Card */}
          <div className="relative group">
            <div className="absolute inset-0 bg-hero-gold/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative glass-card rounded-xl p-2.5 md:p-4 text-center border border-hero-gold/20 hover:border-hero-gold/40 transition-colors">
              <div className="inline-flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-hero-gold/20 mb-1.5 md:mb-2">
                <Zap className="w-4 h-4 md:w-5 md:h-5 text-hero-gold" />
              </div>
              <div className="text-xl md:text-2xl font-black hero-text-gradient">
                {king.total_points}
              </div>
              <div className="text-[10px] md:text-xs text-gray-400 font-medium">
                {t('common.points')}
              </div>
            </div>
          </div>

          {/* Achievements Card */}
          <div className="relative group">
            <div className="absolute inset-0 bg-hero-purple/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative glass-card rounded-xl p-2.5 md:p-4 text-center border border-hero-purple/20 hover:border-hero-purple/40 transition-colors">
              <div className="inline-flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-hero-purple/20 mb-1.5 md:mb-2">
                <Target className="w-4 h-4 md:w-5 md:h-5 text-hero-purple-light" />
              </div>
              <div className="text-xl md:text-2xl font-black text-hero-purple-light">
                {king.achievements_count}
              </div>
              <div className="text-[10px] md:text-xs text-gray-400 font-medium">
                {t('leaderboard.achievements')}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom decorative line */}
        <div className="mt-4 md:mt-6 flex items-center justify-center gap-2">
          <div className="h-px w-10 md:w-16 bg-gradient-to-r from-transparent to-hero-gold/50" />
          <Trophy className="w-3.5 h-3.5 md:w-4 md:h-4 text-hero-gold/50" />
          <div className="h-px w-10 md:w-16 bg-gradient-to-l from-transparent to-hero-gold/50" />
        </div>
      </div>
    </div>
  );
});

// Memoized suggestion item
const SuggestionItem = memo(({
  suggestion,
  index,
  language,
  inVotingPeriod,
  isKing,
  votedId,
  onVote,
  t,
}: {
  suggestion: { id: string; suggestion_en: string; suggestion_bg: string; vote_count?: number };
  index: number;
  language: string;
  inVotingPeriod: boolean;
  isKing: boolean;
  votedId: string | null;
  onVote: (id: string) => void;
  t: (key: string) => string;
}) => (
  <div
    className={cn(
      'flex items-center justify-between p-4 rounded-xl transition-all hover:scale-[1.01]',
      index === 0 && (suggestion.vote_count || 0) > 0
        ? 'bg-hero-gold/20 border border-hero-gold/30'
        : 'bg-white/5 hover:bg-white/10'
    )}
  >
    <div className="flex items-center gap-4">
      <div
        className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center font-bold',
          index === 0 && (suggestion.vote_count || 0) > 0
            ? 'position-gold'
            : 'bg-hero-cosmic-light'
        )}
      >
        {index + 1}
      </div>
      <div>
        <p className="font-medium text-white">
          {language === 'bg' ? suggestion.suggestion_bg : suggestion.suggestion_en}
        </p>
        <p className="text-sm text-gray-400">
          {t('achievements.custom.votes')}: {suggestion.vote_count || 0}
        </p>
      </div>
    </div>

    {inVotingPeriod && !isKing && (
      <button
        onClick={() => onVote(suggestion.id)}
        disabled={votedId === suggestion.id}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg transition-all',
          votedId === suggestion.id
            ? 'bg-hero-green/20 text-hero-green cursor-not-allowed'
            : 'hero-button-secondary cursor-pointer'
        )}
      >
        {votedId === suggestion.id ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            {t('voting.winners.voted')}
          </>
        ) : (
          <>
            <Vote className="w-4 h-4" />
            {t('voting.winners.vote')}
          </>
        )}
      </button>
    )}
  </div>
));

function Voting() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { prizeSuggestions, monthlyLeaderboard, submitPrizeSuggestion, voteForPrize } = useData();

  const [suggestionEn, setSuggestionEn] = useState('');
  const [suggestionBg, setSuggestionBg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [votedSuggestionId, setVotedSuggestionId] = useState<string | null>(null);

  const inVotingPeriod = isVotingPeriod();
  const { month, year } = getCurrentMonthRange();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthNamesBg = [
    'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
    'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
  ];

  // Find the current king (first place in monthly leaderboard)
  const currentKing = monthlyLeaderboard[0];
  const isKing = user?.id === currentKing?.user_id || user?.is_king;

  const handleSubmitSuggestion = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestionEn.trim() || !suggestionBg.trim()) return;

    setIsSubmitting(true);
    await submitPrizeSuggestion(suggestionEn.trim(), suggestionBg.trim());
    setSuggestionEn('');
    setSuggestionBg('');
    setIsSubmitting(false);
  }, [suggestionEn, suggestionBg, submitPrizeSuggestion]);

  const handleVote = useCallback(async (suggestionId: string) => {
    const result = await voteForPrize(suggestionId);
    if (result.success) {
      setVotedSuggestionId(suggestionId);
    }
  }, [voteForPrize]);

  return (
    <div className="space-y-6 py-4 animate-fade-in">
      {/* Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full bg-hero-purple/30 mb-4">
          <Vote className="w-8 h-8 md:w-10 md:h-10 text-hero-gold" />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{t('voting.title')}</h1>
        <p className="text-gray-400 text-sm md:text-base">{t('voting.subtitle')}</p>
      </div>

      {/* Current Month Info */}
      <div className="glass-card rounded-xl p-4 md:p-6 text-center">
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-6">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 md:w-6 md:h-6 text-hero-gold" />
            <span className="text-lg md:text-xl font-bold text-white">
              {i18n.language === 'bg' ? monthNamesBg[month - 1] : monthNames[month - 1]} {year}
            </span>
          </div>

          <div className="h-px w-full md:h-8 md:w-px bg-white/20" />

          <div className="flex items-center gap-3">
            {inVotingPeriod ? (
              <>
                <div className="w-3 h-3 rounded-full bg-hero-green animate-pulse" />
                <span className="text-hero-green font-medium text-sm md:text-base">
                  {t('voting.period')}: {t('voting.periodDesc')}
                </span>
              </>
            ) : (
              <>
                <div className="w-3 h-3 rounded-full bg-gray-500" />
                <span className="text-gray-400 text-sm md:text-base">
                  {t('voting.period')}: {t('voting.periodDesc')}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Epic King Showcase */}
      <KingShowcase king={currentKing} t={t} />

      {/* Prize Suggestion Form (King Only) */}
      <div className="glass-card rounded-xl p-4 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Gift className="w-5 h-5 md:w-6 md:h-6 text-hero-purple-light" />
          {t('voting.suggest.title')}
        </h2>

        {isKing && inVotingPeriod ? (
          <form onSubmit={handleSubmitSuggestion} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">English</label>
              <input
                type="text"
                value={suggestionEn}
                onChange={(e) => setSuggestionEn(e.target.value)}
                placeholder={t('voting.suggest.placeholder')}
                className="hero-input"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Български</label>
              <input
                type="text"
                value={suggestionBg}
                onChange={(e) => setSuggestionBg(e.target.value)}
                placeholder="Въведи предложение за награда"
                className="hero-input"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !suggestionEn.trim() || !suggestionBg.trim()}
              className="hero-button flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <div className="spinner w-5 h-5" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {t('voting.suggest.submit')}
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="text-center py-6 md:py-8 text-gray-400">
            <Crown className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm md:text-base">
              {!isKing ? t('voting.kingOnly') : !inVotingPeriod ? t('voting.periodDesc') : ''}
            </p>
          </div>
        )}
      </div>

      {/* Prize Suggestions List */}
      <div className="glass-card rounded-xl p-4 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Vote className="w-5 h-5 md:w-6 md:h-6 text-hero-gold" />
          {t('voting.winners.title')}
        </h2>

        {prizeSuggestions.length === 0 ? (
          <div className="text-center py-6 md:py-8 text-gray-400">
            <Gift className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm md:text-base">{t('voting.winners.noSuggestions')}</p>
          </div>
        ) : (
          <div className="space-y-3 md:space-y-4">
            {prizeSuggestions.map((suggestion, index) => (
              <SuggestionItem
                key={suggestion.id}
                suggestion={suggestion}
                index={index}
                language={i18n.language}
                inVotingPeriod={inVotingPeriod}
                isKing={isKing || false}
                votedId={votedSuggestionId}
                onVote={handleVote}
                t={t}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(Voting);
