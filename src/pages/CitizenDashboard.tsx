import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, CitizenStats, ComplaintStatus } from '@/types';
import { StatusBadge, categoryIcons } from '@/components/StatusBadge';
import { StatCardSkeleton, LoadingSkeleton } from '@/components/LoadingScreen';
import { FileText, Clock, CheckCircle, AlertCircle, Plus } from 'lucide-react';

const CitizenDashboard = () => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<CitizenStats | null>(null);
  const [recent, setRecent] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      try {
        const { data: statsData } = await supabase.rpc('get_citizen_stats', { p_user_id: user.id });
        setStats(statsData as unknown as CitizenStats);
        const { data } = await supabase.from('complaints').select('*').eq('submitted_by', user.id).order('created_at', { ascending: false }).limit(5);
        setRecent((data as Complaint[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [user]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-6xl mx-auto py-8 px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-syne font-bold text-2xl md:text-3xl">{greeting()}, {profile?.full_name || 'Citizen'}</h1>
            <p className="text-muted-foreground text-sm">Here's your dashboard overview</p>
          </div>
          <Link to="/report" className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-6 py-3 rounded-xl font-bold hover:scale-105 transition-transform">
            <Plus size={18} /> Report Issue
          </Link>
        </div>

        {/* Stats */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total', value: stats?.total || 0, icon: FileText, color: 'text-primary' },
              { label: 'Submitted', value: stats?.submitted || 0, icon: AlertCircle, color: 'text-blue-500' },
              { label: 'In Progress', value: stats?.in_progress || 0, icon: Clock, color: 'text-amber-500' },
              { label: 'Resolved', value: stats?.resolved || 0, icon: CheckCircle, color: 'text-green-500' },
            ].map(s => (
              <div key={s.label} className="cb-card p-5">
                <s.icon className={`mb-2 ${s.color}`} size={22} />
                <div className="font-syne font-bold text-2xl">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Recent */}
        <h2 className="font-syne font-bold text-xl mb-4">Recent Complaints</h2>
        {loading ? <LoadingSkeleton rows={3} /> : recent.length === 0 ? (
          <div className="cb-card p-12 text-center">
            <FileText className="mx-auto mb-4 text-muted-foreground" size={48} />
            <h3 className="font-syne font-bold text-lg mb-2">No complaints yet</h3>
            <p className="text-muted-foreground text-sm mb-4">Start by reporting your first civic issue</p>
            <Link to="/report" className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-6 py-3 rounded-xl font-bold">
              <Plus size={16} /> Report Issue
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map(c => (
              <Link key={c.id} to={`/complaints/${c.id}`} className="cb-card-hover p-4 flex items-center gap-4 block">
                <span className="text-2xl">{categoryIcons[c.category || 'Others']}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.complaint_number} · {c.city}</div>
                </div>
                <StatusBadge status={c.status as ComplaintStatus} />
              </Link>
            ))}
            <Link to="/my-complaints" className="block text-center text-sm text-primary font-semibold py-2">View All Complaints →</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default CitizenDashboard;
