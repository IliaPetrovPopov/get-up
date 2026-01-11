import { useState, memo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shield, Zap, Crown, Trophy, Flame } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

// Memoized feature card to prevent re-renders
const FeatureCard = memo(({ icon: Icon, label, color, iconColor }: {
  icon: typeof Trophy;
  label: string;
  color: string;
  iconColor: string;
}) => (
  <div className="glass-card rounded-xl p-2 sm:p-3 text-center border border-white/5 hover:scale-105 hover:-translate-y-1 transition-transform duration-200">
    <div className={`w-8 sm:w-11 h-8 sm:h-11 mx-auto mb-1 sm:mb-2 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
      <Icon className={`w-4 sm:w-5 h-4 sm:h-5 ${iconColor}`} />
    </div>
    <div className="text-[9px] sm:text-xs text-gray-300 font-medium leading-tight">{label}</div>
  </div>
));

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [accessKey, setAccessKey] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(accessKey);

    if (result.success) {
      navigate('/profile-setup');
    } else {
      setError(t('auth.error'));
    }

    setIsLoading(false);
  }, [accessKey, login, navigate, t]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setAccessKey(e.target.value.toUpperCase());
  }, []);

  const features = [
    { icon: Trophy, label: t('features.weeklyBattles'), color: 'from-yellow-500/20 to-orange-500/20', iconColor: 'text-yellow-400' },
    { icon: Crown, label: t('features.monthlyKing'), color: 'from-purple-500/20 to-pink-500/20', iconColor: 'text-purple-400' },
    { icon: Flame, label: t('features.dailyQuests'), color: 'from-orange-500/20 to-red-500/20', iconColor: 'text-orange-400' },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden animate-fade-in">
      <div className="w-full max-w-sm sm:max-w-md relative z-10">
        {/* Logo and Title */}
        <div className="text-center mb-4 sm:mb-6">
          <div className="relative inline-flex items-center justify-center mb-3 sm:mb-5">
            <div className="absolute w-16 sm:w-24 h-16 sm:h-24 rounded-full border-2 border-hero-gold/30" />
            <div className="absolute w-14 sm:w-[5.25rem] h-14 sm:h-[5.25rem] rounded-full border border-hero-purple/40" />
            <div
              className="w-12 sm:w-20 h-12 sm:h-20 rounded-full flex items-center justify-center animate-pulse-gold"
              style={{
                background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.2) 0%, rgba(147, 51, 234, 0.2) 100%)',
              }}
            >
              <Crown className="w-6 sm:w-10 h-6 sm:h-10 text-hero-gold drop-shadow-lg" />
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black mb-1 sm:mb-2">
            <span className="hero-text-gradient">{t('app.title')}</span>
          </h1>

          <p className="text-sm sm:text-lg text-gray-300 font-medium">
            {t('app.subtitle')}
          </p>
        </div>

        {/* Login Card */}
        <div
          className="glass-card rounded-2xl p-4 sm:p-6 border border-hero-gold/10"
          style={{
            boxShadow: '0 15px 40px rgba(0, 0, 0, 0.5), 0 0 30px rgba(147, 51, 234, 0.1)',
          }}
        >
          <div className="text-center mb-4 sm:mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-white mb-1">
              {t('auth.title')}
            </h2>
            <p className="text-gray-400 text-xs sm:text-sm">{t('auth.subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="relative">
              <Shield className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-hero-gold z-10" />
              <input
                type="text"
                value={accessKey}
                onChange={handleInputChange}
                placeholder={isMobile ? t('auth.placeholderShort') : t('auth.placeholder')}
                className="hero-input text-center font-mono text-sm sm:text-base tracking-widest uppercase"
                style={{ paddingLeft: '3rem', paddingRight: '3rem' }}
                maxLength={20}
                autoFocus
              />
            </div>

            {error && (
              <div className="flex items-center justify-center gap-2 text-red-400 text-xs sm:text-sm bg-red-500/10 rounded-lg py-2 px-3 sm:px-4 border border-red-500/20">
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!accessKey || isLoading}
              className="hero-button w-full flex items-center justify-center gap-2 text-sm sm:text-base py-2.5 sm:py-3"
            >
              {isLoading ? (
                <div className="spinner w-4 sm:w-5 h-4 sm:h-5" />
              ) : (
                <>
                  <Zap className="w-4 sm:w-5 h-4 sm:h-5" />
                  <span>{t('auth.submit')}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Features */}
        <div className="mt-4 sm:mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {features.map((feature) => (
            <FeatureCard key={feature.label} {...feature} />
          ))}
        </div>

        {/* Bottom tagline */}
        <p className="text-center text-gray-500 text-xs sm:text-sm mt-4 sm:mt-5">
          {t('app.tagline')}
        </p>
      </div>
    </div>
  );
}

export default memo(Login);
