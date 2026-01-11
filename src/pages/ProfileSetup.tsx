import { useState, memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Sparkles, ArrowRight, Crown, Star } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

function ProfileSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError(t('profile.setup.nameRequired'));
      return;
    }

    setError('');
    setIsLoading(true);

    const result = await updateProfile(name.trim());

    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error || 'Failed to update profile');
    }

    setIsLoading(false);
  }, [name, updateProfile, navigate, t]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden animate-fade-in">
      <div className="w-full max-w-sm sm:max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          {/* Logo */}
          <div className="relative inline-flex items-center justify-center mb-4 sm:mb-6">
            {/* Outer ring */}
            <div className="absolute w-20 sm:w-28 h-20 sm:h-28 rounded-full border-2 border-hero-gold/30" />
            {/* Inner ring */}
            <div className="absolute w-[4.5rem] sm:w-24 h-[4.5rem] sm:h-24 rounded-full border border-hero-purple/40" />
            {/* Main circle */}
            <div
              className="w-16 sm:w-20 h-16 sm:h-20 rounded-full flex items-center justify-center animate-pulse-gold"
              style={{
                background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.3) 0%, rgba(255, 215, 0, 0.2) 100%)',
                boxShadow: '0 0 40px rgba(147, 51, 234, 0.4), inset 0 0 30px rgba(255, 215, 0, 0.1)',
              }}
            >
              <Sparkles className="w-8 sm:w-10 h-8 sm:h-10 text-hero-gold drop-shadow-lg" />
            </div>

            {/* Floating stars */}
            <div className="absolute -top-2 -right-2">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            </div>
            <div className="absolute -bottom-1 -left-3">
              <Star className="w-3 h-3 text-purple-400 fill-purple-400" />
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 sm:mb-3">
            <span className="hero-text-gradient">{t('profile.setup.title')}</span>
          </h1>
          <p className="text-gray-400 text-sm sm:text-base px-4">
            {t('profile.setup.subtitle')}
          </p>
        </div>

        {/* Setup Card */}
        <div
          className="glass-card rounded-2xl p-5 sm:p-8 border border-hero-gold/10"
          style={{
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5), 0 0 40px rgba(147, 51, 234, 0.15)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            <div className="relative group">
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-hero-purple/20 via-hero-gold/20 to-hero-purple/20 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 blur-xl" />
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-hero-gold pointer-events-none z-10" />
                <input
                  type="text"
                  value={name}
                  onChange={handleInputChange}
                  placeholder={t('profile.setup.namePlaceholder')}
                  className="hero-input text-base sm:text-lg"
                  style={{ paddingLeft: '3.5rem', paddingRight: '1rem' }}
                  maxLength={50}
                  autoFocus
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center justify-center gap-2 text-red-400 text-sm bg-red-500/10 rounded-lg py-2 px-4 border border-red-500/20 animate-fade-in">
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!name.trim() || isLoading}
              className="hero-button w-full flex items-center justify-center gap-2 sm:gap-3 text-base sm:text-lg py-3 sm:py-4 cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform"
            >
              {isLoading ? (
                <div className="spinner w-5 sm:w-6 h-5 sm:h-6" />
              ) : (
                <>
                  <span>{t('profile.setup.submit')}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Bottom info cards */}
        <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="glass-card rounded-xl p-3 sm:p-4 text-center border border-white/5 hover:scale-[1.03] hover:-translate-y-0.5 transition-transform">
            <div className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-2 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
              <Crown className="w-5 sm:w-6 h-5 sm:h-6 text-purple-400" />
            </div>
            <div className="text-xs sm:text-sm text-gray-300 font-medium">{t('features.monthlyKing')}</div>
          </div>
          <div className="glass-card rounded-xl p-3 sm:p-4 text-center border border-white/5 hover:scale-[1.03] hover:-translate-y-0.5 transition-transform">
            <div className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-2 rounded-lg bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
              <Sparkles className="w-5 sm:w-6 h-5 sm:h-6 text-yellow-400" />
            </div>
            <div className="text-xs sm:text-sm text-gray-300 font-medium">{t('features.dailyQuests')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(ProfileSetup);
