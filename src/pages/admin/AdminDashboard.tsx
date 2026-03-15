import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { supabase } from '@/integrations/supabase/client';
import { AdminStats, CategoryStat, DailyTrend } from '@/types';
import { StatCardSkeleton } from '@/components/LoadingScreen';
import { toast } from 'sonner';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Home, FileText, MessageSquare, Users, BarChart3, Settings, Sun, Moon, LogOut, Menu, X } from 'lucide-react';

const sidebarLinks = [
  { icon: Home, label: 'Dashboard', path: '/admin/dashboard' },
  { icon: FileText, label: 'Complaints', path: '/admin/complaints' },
  { icon: MessageSquare, label: 'Messages', path: '/admin/chat' },
  { icon: Users, label: 'Citizens', path: '/admin/users' },
];

export const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 cb-navbar flex flex-col transform transition-transform md:relative md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          <Link to="/admin/dashboard" className="font-syne font-bold text-lg">
            🌉 CIVIC <span className="text-accent">BRIDGE</span>
          </Link>
          <button className="md:hidden" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {sidebarLinks.map(l => (
            <Link key={l.path} to={l.path} onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${location.pathname === l.path ? 'bg-white/10 text-accent' : 'text-white/70 hover:text-white hover:bg-white/5'}`}>
              <l.icon size={18} /> {l.label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2">
          <button onClick={toggleTheme} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/70 hover:text-white w-full">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} Toggle Theme
          </button>
          <button onClick={() => { signOut(); navigate('/'); }} className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-400 hover:text-red-300 w-full">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <main className="flex-1 min-h-screen">
        <header className="cb-navbar h-14 flex items-center justify-between px-4 md:hidden">
          <button onClick={() => setSidebarOpen(true)}><Menu size={24} /></button>
          <span className="font-syne font-bold">Admin Panel</span>
          <div className="w-6" />
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
};

const CHART_COLORS = ['#1B4FD8', '#F97316', '#16A34A', '#DC2626', '#D97706', '#0891B2', '#8B5CF6'];

const AdminDashboard = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [catStats, setCatStats] = useState<CategoryStat[]>([]);
  const [trend, setTrend] = useState<DailyTrend[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [sRes, cRes, tRes] = await Promise.all([
          supabase.rpc('get_admin_stats'),
          supabase.rpc('get_category_stats'),
          supabase.rpc('get_daily_trend'),
        ]);
        setStats(sRes.data as unknown as AdminStats);
        setCatStats((cRes.data as unknown as CategoryStat[]) || []);
        setTrend((tRes.data as unknown as DailyTrend[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const statCards = stats ? [
    { label: 'Total', value: stats.total, color: 'text-primary' },
    { label: 'Submitted', value: stats.submitted, color: 'text-blue-500' },
    { label: 'In Progress', value: stats.in_progress, color: 'text-amber-500' },
    { label: 'Resolved', value: stats.resolved, color: 'text-green-500' },
    { label: 'Today\'s New', value: stats.today, color: 'text-purple-500' },
    { label: 'Avg Days', value: stats.avg_days ?? 'N/A', color: 'text-cyan-500' },
    { label: 'Unread Chats', value: stats.unread_chats, color: 'text-accent' },
    { label: 'Rejected', value: stats.rejected, color: 'text-destructive' },
  ] : [];

  const pieData = stats ? [
    { name: 'Submitted', value: stats.submitted },
    { name: 'In Progress', value: stats.in_progress },
    { name: 'Resolved', value: stats.resolved },
    { name: 'Rejected', value: stats.rejected },
  ].filter(d => d.value > 0) : [];

  return (
    <AdminLayout>
      <h1 className="font-syne font-bold text-2xl md:text-3xl mb-6">Admin Dashboard</h1>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 8 }).map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map(s => (
            <div key={s.label} className="cb-card p-4">
              <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
              <div className={`font-syne font-bold text-2xl ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="cb-card p-4">
          <h3 className="font-syne font-bold text-sm mb-4">Complaints by Category</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={catStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="cb-card p-4">
          <h3 className="font-syne font-bold text-sm mb-4">30-Day Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis stroke="hsl(var(--muted-foreground))" />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {pieData.length > 0 && (
        <div className="cb-card p-4 max-w-md">
          <h3 className="font-syne font-bold text-sm mb-4">Status Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboard;
