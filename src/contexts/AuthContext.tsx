import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';
import { ACCESS_KEYS } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (accessKey: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (name: string, avatarUrl?: string) => Promise<{ success: boolean; error?: string }>;
  uploadAvatar: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedKey = localStorage.getItem('heroKey');
    if (savedKey) {
      fetchUser(savedKey);
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchUser = async (accessKey: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('access_key', accessKey)
        .single();

      if (error) throw error;
      setUser(data);
    } catch (error) {
      console.error('Error fetching user:', error);
      localStorage.removeItem('heroKey');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (accessKey: string): Promise<{ success: boolean; error?: string }> => {
    const normalizedKey = accessKey.toUpperCase().trim();

    if (!ACCESS_KEYS.includes(normalizedKey)) {
      return { success: false, error: 'Invalid hero key' };
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('access_key', normalizedKey)
        .single();

      if (error) throw error;

      localStorage.setItem('heroKey', normalizedKey);
      setUser(data);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Failed to authenticate' };
    }
  };

  const logout = () => {
    localStorage.removeItem('heroKey');
    setUser(null);
  };

  const uploadAvatar = async (file: File): Promise<{ success: boolean; url?: string; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      // Generate unique filename with user ID
      const fileExt = file.name.split('.').pop() || 'jpg';
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      return { success: true, url: publicUrl };
    } catch (error) {
      console.error('Avatar upload error:', error);
      return { success: false, error: 'Failed to upload avatar' };
    }
  };

  const updateProfile = async (name: string, avatarUrl?: string): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not authenticated' };

    try {
      const updateData: { name: string; avatar_url?: string; updated_at: string } = {
        name,
        updated_at: new Date().toISOString()
      };

      if (avatarUrl !== undefined) {
        updateData.avatar_url = avatarUrl;
      }

      const { data, error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;
      setUser(data);
      return { success: true };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, error: 'Failed to update profile' };
    }
  };

  const refreshUser = async () => {
    const savedKey = localStorage.getItem('heroKey');
    if (savedKey) {
      await fetchUser(savedKey);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        updateProfile,
        uploadAvatar,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
