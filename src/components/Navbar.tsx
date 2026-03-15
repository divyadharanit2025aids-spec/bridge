import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { Sun, Moon, Bell, Menu, X, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const Navbar = () => {
  const { user, profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      try {
        const { count } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false);
        setUnreadCount(count || 0);
      } catch {}
    };
    fetchUnread();
    const channel = supabase
      .channel('navbar-notifs')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        setUnreadCount(prev => prev + 1);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className="cb-navbar sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-syne font-bold text-xl">
            <span className="text-2xl">🌉</span>
            <span>CIVIC</span>
            <span className="text-accent">BRIDGE</span>
          </Link>

          <div className="hidden md:flex items-center gap-4">
            {user && profile ? (
              <>
                <Link to={profile.role === 'admin' ? '/admin/dashboard' : '/dashboard'} className="text-sm font-medium hover:text-accent transition-colors">
                  Dashboard
                </Link>
                {profile.role !== 'admin' && (
                  <>
                    <Link to="/report" className="text-sm font-medium hover:text-accent transition-colors">Report Issue</Link>
                    <Link to="/my-complaints" className="text-sm font-medium hover:text-accent transition-colors">My Complaints</Link>
                    <Link to="/map" className="text-sm font-medium hover:text-accent transition-colors">Public Map</Link>
                  </>
                )}
                <Link to="/notifications" className="relative">
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-accent text-accent-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button onClick={handleSignOut} className="p-2 rounded-lg hover:bg-white/10 transition-colors" title="Logout">
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <Link to="/login" className="text-sm font-medium hover:text-accent transition-colors">Login</Link>
                <Link to="/register" className="bg-accent text-accent-foreground px-4 py-2 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity">
                  Register
                </Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-white/10 px-4 py-4 space-y-3">
          {user && profile ? (
            <>
              <Link to={profile.role === 'admin' ? '/admin/dashboard' : '/dashboard'} className="block text-sm py-2" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              {profile.role !== 'admin' && (
                <>
                  <Link to="/report" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>Report Issue</Link>
                  <Link to="/my-complaints" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>My Complaints</Link>
                  <Link to="/map" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>Public Map</Link>
                </>
              )}
              <Link to="/notifications" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>
                Notifications {unreadCount > 0 && `(${unreadCount})`}
              </Link>
              <div className="flex items-center gap-4 pt-2">
                <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10">
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button onClick={() => { handleSignOut(); setMenuOpen(false); }} className="text-sm text-red-400">Logout</button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>Login</Link>
              <Link to="/register" className="block text-sm py-2 text-accent font-semibold" onClick={() => setMenuOpen(false)}>Register</Link>
              <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-white/10">
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  );
};
