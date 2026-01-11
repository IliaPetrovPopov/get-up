import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Trophy,
  Target,
  User,
  Vote,
  LogOut,
  Crown,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

// Memoized nav item
const NavItem = memo(({ to, icon: Icon, label, isMobile = false }: {
  to: string;
  icon: typeof Trophy;
  label: string;
  isMobile?: boolean;
}) => (
  <NavLink
    key={to}
    to={to}
    className={({ isActive }) =>
      cn(
        'flex items-center gap-2 rounded-lg transition-all duration-200 cursor-pointer',
        isMobile
          ? cn(
              'flex-col gap-1 p-2',
              isActive ? 'text-hero-gold' : 'text-gray-400 hover:text-white'
            )
          : cn(
              'px-4 py-2',
              isActive
                ? 'bg-hero-gold/20 text-hero-gold shadow-lg shadow-hero-gold/10'
                : 'text-gray-300 hover:bg-white/5 hover:text-white'
            )
      )
    }
  >
    <Icon className={isMobile ? 'w-6 h-6' : 'w-5 h-5'} />
    <span className={isMobile ? 'text-xs font-medium' : 'font-medium'}>{label}</span>
  </NavLink>
));

// Language toggle button
const LanguageButton = memo(({ compact = false }: { compact?: boolean }) => {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'bg' : 'en';
    i18n.changeLanguage(newLang);
    localStorage.setItem('language', newLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className={cn(
        'flex items-center gap-2 rounded-xl border border-hero-gold/30 hover:border-hero-gold/60 transition-all duration-300 cursor-pointer hover:bg-hero-gold/10',
        compact ? 'p-2' : 'px-3 py-2'
      )}
    >
      <Globe className={cn('text-hero-gold', compact ? 'w-4 h-4' : 'w-5 h-5')} />
      <span className={cn('text-gray-300 font-bold', compact ? 'text-xs' : 'text-sm')}>
        {i18n.language === 'en' ? 'BG' : 'EN'}
      </span>
    </button>
  );
});

function Navbar() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { to: '/achievements', icon: Target, label: t('nav.achievements') },
    { to: '/leaderboard', icon: Trophy, label: t('nav.leaderboard') },
    { to: '/voting', icon: Vote, label: t('nav.voting') },
    { to: '/profile', icon: User, label: t('nav.profile') },
  ];

  return (
    <>
      {/* Desktop Navbar */}
      <nav className="hidden md:block fixed top-0 left-0 right-0 z-40">
        <div className="glass-card border-b border-hero-gold/20 backdrop-blur-xl">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="flex items-center justify-between h-16">
              {/* Logo */}
              <NavLink to="/dashboard" className="flex items-center gap-3 cursor-pointer group">
                <div className="relative">
                  <Crown className="w-8 h-8 text-hero-gold group-hover:scale-110 transition-transform" />
                  <Sparkles className="absolute -top-1 -right-1 w-3 h-3 text-hero-gold animate-pulse" />
                </div>
                <span className="text-2xl font-black hero-text-gradient tracking-tight">
                  {t('app.title')}
                </span>
              </NavLink>

              {/* Nav Links */}
              <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1">
                {navItems.map((item) => (
                  <NavItem key={item.to} {...item} />
                ))}
              </div>

              {/* Right side */}
              <div className="flex items-center gap-4">
                {/* Language Toggle */}
                <LanguageButton />

                {/* User info */}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                  {user?.is_king && (
                    <Crown className="w-5 h-5 text-hero-gold crown-float" />
                  )}
                  <span className="text-gray-300 font-medium">{user?.name}</span>
                </div>

                {/* Logout */}
                <button
                  onClick={logout}
                  className="p-2.5 rounded-xl hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all cursor-pointer border border-transparent hover:border-red-500/30"
                  title={t('auth.logout')}
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40">
        <div className="glass-card border-t border-hero-gold/30 backdrop-blur-xl">
          <div className="flex items-center justify-around py-2 px-2 safe-area-pb">
            {navItems.map((item) => (
              <NavItem key={item.to} {...item} isMobile />
            ))}
          </div>
        </div>
      </nav>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40">
        <div className="glass-card border-b border-hero-gold/30 backdrop-blur-xl">
          <div className="flex items-center justify-between px-4 h-14 safe-area-pt">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Crown className="w-6 h-6 text-hero-gold" />
              </div>
              <span className="text-lg font-black hero-text-gradient">
                {t('app.title')}
              </span>
            </div>

            {/* Center - Language Toggle */}
            <LanguageButton compact />

            {/* Right side - User & Logout */}
            <div className="flex items-center gap-2">
              {user?.is_king && (
                <Crown className="w-4 h-4 text-hero-gold" />
              )}
              <button
                onClick={logout}
                className="p-2 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                title={t('auth.logout')}
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(Navbar);
