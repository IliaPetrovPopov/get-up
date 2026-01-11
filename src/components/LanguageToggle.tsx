import { memo } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function LanguageToggle() {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'bg' : 'en';
    i18n.changeLanguage(newLang);
    localStorage.setItem('language', newLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className="fixed top-3 right-2 sm:top-4 sm:right-4 z-50 p-2 sm:p-2.5 rounded-lg sm:rounded-xl glass-card border border-hero-gold/30 hover:border-hero-gold/60 transition-all duration-300 cursor-pointer flex items-center gap-1.5 sm:gap-2 hover:bg-hero-gold/10 hover:scale-105 active:scale-95"
    >
      <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-hero-gold" />
      <span className="text-xs sm:text-sm text-gray-300 font-bold">
        {i18n.language === 'en' ? 'BG' : 'EN'}
      </span>
    </button>
  );
}

export default memo(LanguageToggle);
