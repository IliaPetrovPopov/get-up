import { memo, useState } from 'react';
import { Crown } from 'lucide-react';
import { cn, getPositionClass } from '@/lib/utils';

export interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isKing?: boolean;
  rank?: number;
  showRankBadge?: boolean;
  className?: string;
}

const sizeConfig = {
  sm: {
    container: 'w-8 h-8',
    text: 'text-sm',
    crown: 'w-4 h-4 -top-1.5',
    badge: 'w-5 h-5 text-[10px] -bottom-1 -right-1',
  },
  md: {
    container: 'w-10 h-10',
    text: 'text-lg',
    crown: 'w-4 h-4 -top-2',
    badge: 'w-6 h-6 text-xs -bottom-1 -right-1',
  },
  lg: {
    container: 'w-20 h-20 md:w-28 md:h-28',
    text: 'text-3xl md:text-4xl',
    crown: 'w-6 h-6 md:w-8 md:h-8 -top-2 md:-top-3',
    badge: 'w-8 h-8 text-sm -bottom-2 -right-2',
  },
  xl: {
    container: 'w-24 h-24 md:w-32 md:h-32',
    text: 'text-4xl md:text-5xl',
    crown: 'w-8 h-8 md:w-10 md:h-10 -top-3 md:-top-4',
    badge: 'w-8 h-8 md:w-10 md:h-10 text-sm md:text-base -bottom-2 -right-2',
  },
};

function Avatar({
  name,
  avatarUrl,
  size = 'md',
  isKing = false,
  rank,
  showRankBadge = false,
  className,
}: AvatarProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const config = sizeConfig[size];
  const initial = name?.charAt(0).toUpperCase() || '?';
  const hasValidImage = avatarUrl && !imageError;

  return (
    <div className={cn('relative inline-block', className)}>
      {/* Main avatar container */}
      <div
        className={cn(
          'relative rounded-full overflow-hidden',
          config.container
        )}
      >
        {/* Gradient fallback (always rendered behind) */}
        <div
          className={cn(
            'absolute inset-0 bg-gradient-to-br from-hero-gold to-hero-purple flex items-center justify-center font-bold text-white',
            config.text,
            hasValidImage && imageLoaded && 'opacity-0'
          )}
        >
          {initial}
        </div>

        {/* Actual image */}
        {hasValidImage && (
          <img
            src={avatarUrl}
            alt={`${name}'s avatar`}
            loading="lazy"
            className={cn(
              'absolute inset-0 w-full h-full object-cover transition-opacity duration-300',
              imageLoaded ? 'opacity-100' : 'opacity-0'
            )}
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
          />
        )}
      </div>

      {/* Crown for King */}
      {isKing && (
        <div className={cn('absolute left-1/2 -translate-x-1/2', config.crown)}>
          <Crown className="w-full h-full text-hero-gold drop-shadow-lg crown-float" />
        </div>
      )}

      {/* Rank badge */}
      {showRankBadge && rank && rank <= 3 && (
        <div
          className={cn(
            'absolute rounded-full flex items-center justify-center font-bold',
            config.badge,
            getPositionClass(rank)
          )}
        >
          #{rank}
        </div>
      )}
    </div>
  );
}

export default memo(Avatar);
