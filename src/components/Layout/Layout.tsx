import { memo } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import LanguageToggle from '../LanguageToggle';
import { useAuth } from '@/contexts/AuthContext';

function Layout() {
  const { user, isAuthenticated } = useAuth();
  const showNavbar = isAuthenticated && user?.name;

  return (
    <div className="min-h-screen relative">
      {/* Stars background */}
      <div className="stars-bg" />

      {/* Language toggle - only visible on login/setup pages (not in navbar) */}
      {!showNavbar && <LanguageToggle />}

      {/* Main content */}
      <div className="relative z-10">
        {showNavbar && <Navbar />}

        <main className={`animate-fade-in ${showNavbar ? 'pt-20 pb-24 md:pb-8' : ''}`}>
          <div className="container mx-auto px-4 max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default memo(Layout);
