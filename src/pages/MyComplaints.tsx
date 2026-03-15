import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintStatus } from '@/types';
import { StatusBadge, categoryIcons } from '@/components/StatusBadge';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { Search, FileText } from 'lucide-react';

const statusTabs: (ComplaintStatus | 'All')[] = ['All', 'Submitted', 'In Progress', 'Resolved', 'Rejected'];

const MyComplaints = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const perPage = 10;

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase.from('complaints').select('*').eq('submitted_by', user.id).order('created_at', { ascending: false });
        if (filter !== 'All') q = q.eq('status', filter);
        if (search) q = q.or(`title.ilike.%${search}%,complaint_number.ilike.%${search}%`);
        q = q.range(page * perPage, (page + 1) * perPage - 1);
        const { data } = await q;
        setComplaints((data as Complaint[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [user, filter, search, page]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-5xl mx-auto py-8 px-4">
        <h1 className="font-syne font-bold text-2xl md:text-3xl mb-6">My Complaints</h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          {statusTabs.map(s => (
            <button key={s} onClick={() => { setFilter(s); setPage(0); }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${filter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
              {s}
            </button>
          ))}
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
          <input className="cb-input pl-10" placeholder="Search by title or complaint number..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
        </div>

        {loading ? <LoadingSkeleton rows={5} /> : complaints.length === 0 ? (
          <div className="cb-card p-12 text-center">
            <FileText className="mx-auto mb-4 text-muted-foreground" size={48} />
            <h3 className="font-syne font-bold text-lg mb-2">No complaints found</h3>
            <p className="text-muted-foreground text-sm">
              {filter !== 'All' ? 'Try changing the filter' : 'You haven\'t submitted any complaints yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {complaints.map(c => (
              <Link key={c.id} to={`/complaints/${c.id}`} className="cb-card-hover p-4 flex items-center gap-4 block">
                <span className="text-2xl">{categoryIcons[c.category || 'Others']}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.complaint_number} · {c.city} · {new Date(c.created_at!).toLocaleDateString()}</div>
                </div>
                <StatusBadge status={c.status as ComplaintStatus} />
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {complaints.length === perPage && (
          <div className="flex justify-center gap-4 mt-6">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-4 py-2 rounded-xl bg-muted text-sm font-semibold disabled:opacity-50">Previous</button>
            <button onClick={() => setPage(p => p + 1)} className="px-4 py-2 rounded-xl bg-muted text-sm font-semibold">Next</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyComplaints;
