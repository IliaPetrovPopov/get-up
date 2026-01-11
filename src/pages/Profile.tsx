import { memo, useMemo, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Crown,
  Zap,
  Target,
  Trophy,
  Calendar,
  TrendingUp,
  Award,
  Pencil,
  Camera,
  X,
  Check,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useData } from '@/contexts/DataContext';
import { cn } from '@/lib/utils';
import { processImage, validateImageFile } from '@/lib/imageUtils';
import Avatar from '@/components/Avatar';

// Memoized stat card
const StatCard = memo(({ stat }: {
  stat: { label: string; value: number | string; icon: typeof Trophy; color: string; bgColor: string };
}) => (
  <div className="glass-card rounded-xl p-3 md:p-4 text-center">
    <div className={cn('inline-flex p-2 md:p-3 rounded-xl mb-2 md:mb-3', stat.bgColor)}>
      <stat.icon className={cn('w-5 h-5 md:w-6 md:h-6', stat.color)} />
    </div>
    <div className={cn('text-xl md:text-3xl font-bold', stat.color)}>{stat.value}</div>
    <div className="text-xs md:text-sm text-gray-400 mt-1">{stat.label}</div>
  </div>
));

function Profile() {
  const { t } = useTranslation();
  const { user, updateProfile, uploadAvatar } = useAuth();
  const { weeklyLeaderboard, monthlyLeaderboard, dailyStats, isLoading } = useData();

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingAvatarUrl, setPendingAvatarUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const weeklyEntry = useMemo(() =>
    weeklyLeaderboard.find((e) => e.user_id === user?.id),
    [weeklyLeaderboard, user?.id]
  );
  const monthlyEntry = useMemo(() =>
    monthlyLeaderboard.find((e) => e.user_id === user?.id),
    [monthlyLeaderboard, user?.id]
  );

  const stats = useMemo(() => [
    {
      label: t('profile.totalPoints'),
      value: monthlyEntry?.total_points || 0,
      icon: Zap,
      color: 'text-hero-gold',
      bgColor: 'bg-hero-gold/20',
    },
    {
      label: t('profile.weeklyPoints'),
      value: weeklyEntry?.total_points || 0,
      icon: Calendar,
      color: 'text-hero-blue-light',
      bgColor: 'bg-hero-blue/20',
    },
    {
      label: t('profile.achievementsCompleted'),
      value: monthlyEntry?.achievements_count || 0,
      icon: Target,
      color: 'text-hero-green',
      bgColor: 'bg-hero-green/20',
    },
    {
      label: t('profile.currentRank'),
      value: `#${weeklyEntry?.rank || '-'}`,
      icon: Trophy,
      color: 'text-hero-purple-light',
      bgColor: 'bg-hero-purple/20',
    },
  ], [t, monthlyEntry, weeklyEntry]);

  const progressWidth = useMemo(() =>
    ((dailyStats?.achievements_completed || 0) / 20) * 100,
    [dailyStats?.achievements_completed]
  );

  const pointsToNextRank = useMemo(() => {
    if (!weeklyEntry?.rank || weeklyEntry.rank <= 1) return null;
    const higherRankEntry = weeklyLeaderboard[weeklyEntry.rank - 2];
    if (!higherRankEntry) return null;
    return {
      points: (higherRankEntry.total_points || 0) - (weeklyEntry.total_points || 0),
      progress: Math.min(100, ((weeklyEntry.total_points || 0) / (higherRankEntry.total_points || 1)) * 100),
    };
  }, [weeklyEntry, weeklyLeaderboard]);

  const handleStartEdit = useCallback(() => {
    setEditName(user?.name || '');
    setPreviewUrl(null);
    setPendingAvatarUrl(null);
    setIsEditing(true);
  }, [user?.name]);

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditName(user?.name || '');
    setPreviewUrl(null);
    setPendingAvatarUrl(null);
  }, [user?.name]);

  const handleAvatarClick = useCallback(() => {
    if (isEditing) {
      fileInputRef.current?.click();
    }
  }, [isEditing]);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    // Show preview immediately
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    setIsUploading(true);
    try {
      const processedFile = await processImage(file);
      const result = await uploadAvatar(processedFile);

      if (result.success && result.url) {
        setPendingAvatarUrl(result.url);
      } else {
        alert(t('profile.uploadError'));
        setPreviewUrl(null);
      }
    } catch {
      alert(t('profile.uploadError'));
      setPreviewUrl(null);
    } finally {
      setIsUploading(false);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [uploadAvatar, t]);

  const handleSave = useCallback(async () => {
    if (!editName.trim()) return;

    setIsSaving(true);
    try {
      const result = await updateProfile(editName.trim(), pendingAvatarUrl || undefined);
      if (result.success) {
        setIsEditing(false);
        setPreviewUrl(null);
        setPendingAvatarUrl(null);
      } else {
        alert(t('profile.updateError'));
      }
    } catch {
      alert(t('profile.updateError'));
    } finally {
      setIsSaving(false);
    }
  }, [editName, pendingAvatarUrl, updateProfile, t]);

  // Current avatar URL to display
  const displayAvatarUrl = previewUrl || user?.avatar_url;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 py-4 max-w-4xl mx-auto animate-fade-in">
      {/* Profile Header */}
      <div className="glass-card rounded-2xl p-4 md:p-8 text-center relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-1/4 w-24 md:w-32 h-24 md:h-32 bg-hero-gold rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-24 md:w-32 h-24 md:h-32 bg-hero-purple rounded-full blur-3xl" />
        </div>

        {/* Edit button */}
        {!isEditing && (
          <button
            onClick={handleStartEdit}
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            title={t('profile.edit')}
          >
            <Pencil className="w-4 h-4 md:w-5 md:h-5 text-gray-300" />
          </button>
        )}

        <div className="relative">
          {/* Avatar */}
          <div className="relative inline-block">
            <div
              className={cn(
                'relative cursor-pointer transition-all',
                isEditing && 'ring-4 ring-hero-gold/50 rounded-full'
              )}
              onClick={handleAvatarClick}
            >
              <Avatar
                name={user?.name || ''}
                avatarUrl={displayAvatarUrl}
                size="xl"
                isKing={user?.is_king}
                rank={weeklyEntry?.rank}
                showRankBadge={!isEditing && !!weeklyEntry?.rank && weeklyEntry.rank <= 3}
              />

              {/* Edit overlay */}
              {isEditing && !isUploading && (
                <div className="avatar-edit-overlay">
                  <Camera className="w-8 h-8 text-white" />
                </div>
              )}

              {/* Uploading spinner */}
              {isUploading && (
                <div className="avatar-uploading">
                  <div className="spinner w-8 h-8" />
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Name and Title */}
          <div className="mt-4 md:mt-6">
            {isEditing ? (
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="hero-input text-center text-xl md:text-2xl font-bold max-w-xs mx-auto"
                placeholder={t('profile.setup.namePlaceholder')}
                autoFocus
              />
            ) : (
              <h1 className="text-2xl md:text-4xl font-bold text-white mb-2">{user?.name}</h1>
            )}

            {!isEditing && (
              <div className="flex items-center justify-center gap-2 text-gray-400">
                <Award className="w-4 h-4 md:w-5 md:h-5" />
                <span className="text-base md:text-lg">{user?.hero_title || 'Rising Hero'}</span>
              </div>
            )}

            {user?.is_king && !isEditing && (
              <div className="mt-3 md:mt-4 inline-flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-hero-gold/20 border border-hero-gold/50">
                <Crown className="w-4 h-4 md:w-5 md:h-5 text-hero-gold" />
                <span className="font-bold text-hero-gold text-sm md:text-base">{t('profile.kingTitle')}</span>
              </div>
            )}

            {/* Save/Cancel buttons */}
            {isEditing && (
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  <span>{t('profile.cancel')}</span>
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving || !editName.trim()}
                  className="hero-button flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="spinner w-4 h-4" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{t('profile.save')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </div>

      {/* Rankings Comparison */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Weekly Ranking */}
        <div className="glass-card rounded-xl p-4 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-3 md:mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 md:w-5 md:h-5 text-hero-blue-light" />
            {t('leaderboard.weekly')}
          </h2>

          <div className="space-y-3 md:space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.rank')}</span>
              <span className="text-xl md:text-2xl font-bold text-white">
                #{weeklyEntry?.rank || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.points')}</span>
              <span className="text-xl md:text-2xl font-bold hero-text-gradient">
                {weeklyEntry?.total_points || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.achievements')}</span>
              <span className="text-xl md:text-2xl font-bold text-white">
                {weeklyEntry?.achievements_count || 0}
              </span>
            </div>

            {/* Progress to next rank */}
            {pointsToNextRank && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-gray-400">{t('leaderboard.pointsToRank')} #{(weeklyEntry?.rank || 0) - 1}</span>
                  <span className="text-hero-gold">{pointsToNextRank.points} pts</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill transition-all duration-500"
                    style={{ width: `${pointsToNextRank.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Ranking */}
        <div className="glass-card rounded-xl p-4 md:p-6">
          <h2 className="text-lg md:text-xl font-bold text-white mb-3 md:mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-hero-purple-light" />
            {t('leaderboard.monthly')}
          </h2>

          <div className="space-y-3 md:space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.rank')}</span>
              <span className="text-xl md:text-2xl font-bold text-white">
                #{monthlyEntry?.rank || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.points')}</span>
              <span className="text-xl md:text-2xl font-bold hero-text-gradient">
                {monthlyEntry?.total_points || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400 text-sm md:text-base">{t('leaderboard.achievements')}</span>
              <span className="text-xl md:text-2xl font-bold text-white">
                {monthlyEntry?.achievements_count || 0}
              </span>
            </div>

            {/* King status */}
            {monthlyEntry?.rank === 1 && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center gap-2 text-hero-gold">
                  <Crown className="w-5 h-5" />
                  <span className="font-medium">{t('leaderboard.leadingPack')}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Today's Summary */}
      <div className="glass-card rounded-xl p-4 md:p-6">
        <h2 className="text-lg md:text-xl font-bold text-white mb-3 md:mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 md:w-5 md:h-5 text-hero-green" />
          {t('dashboard.todayProgress')}
        </h2>

        <div className="grid grid-cols-3 gap-2 md:gap-4 text-center">
          <div>
            <div className="text-xl md:text-3xl font-bold text-white">
              {dailyStats?.achievements_completed || 0}
            </div>
            <div className="text-xs md:text-sm text-gray-400">{t('achievements.completed')}</div>
          </div>
          <div>
            <div className="text-xl md:text-3xl font-bold hero-text-gradient">
              {dailyStats?.points_earned || 0}
            </div>
            <div className="text-xs md:text-sm text-gray-400">{t('dashboard.pointsToday')}</div>
          </div>
          <div>
            <div className="text-xl md:text-3xl font-bold text-white">
              {dailyStats?.remaining_slots ?? 20}
            </div>
            <div className="text-xs md:text-sm text-gray-400">{t('dashboard.remaining')}</div>
          </div>
        </div>

        <div className="mt-4">
          <div className="progress-bar">
            <div
              className="progress-fill transition-all duration-700 ease-out"
              style={{ width: `${progressWidth}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(Profile);
