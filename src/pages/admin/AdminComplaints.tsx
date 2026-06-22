import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from './AdminDashboard';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintStatus } from '@/types';
import { StatusBadge, categoryIcons } from '@/components/StatusBadge';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { Search, Eye } from 'lucide-react';

const AdminComplaints = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const perPage = 20;

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase.from('complaints').select('*').order('created_at', { ascending: false });
        if (status !== 'All') q = q.eq('status', status);
        if (search) q = q.or(`title.ilike.%${search}%,complaint_number.ilike.%${search}%,city.ilike.%${search}%`);
        q = q.range(page * perPage, (page + 1) * perPage - 1);
        const { data } = await q;
        setComplaints((data as Complaint[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [status, search, page]);

  const statuses = ['All', 'Submitted', 'In Progress', 'Resolved', 'Rejected'];

  return (
    <AdminLayout>
      <h1 className="font-syne font-bold text-2xl mb-6">All Complaints</h1>
      <div className="flex flex-wrap gap-2 mb-4">
        {statuses.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(0); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${status === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
            {s}
          </button>
        ))}
      </div>
      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
        <input className="cb-input pl-10" placeholder="Search..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
      </div>

      {loading ? <LoadingSkeleton rows={5} /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-3 px-2">#</th>
                <th className="py-3 px-2">Title</th>
                <th className="py-3 px-2 hidden md:table-cell">Category</th>
                <th className="py-3 px-2 hidden md:table-cell">City</th>
                <th className="py-3 px-2">Status</th>
                <th className="py-3 px-2">Date</th>
                <th className="py-3 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-2 font-mono text-xs">{c.complaint_number}</td>
                  <td className="py-3 px-2 font-semibold max-w-[200px] truncate">{c.title}</td>
                  <td className="py-3 px-2 hidden md:table-cell">{categoryIcons[c.category || '']} {c.category}</td>
                  <td className="py-3 px-2 hidden md:table-cell">{c.city}</td>
                  <td className="py-3 px-2"><StatusBadge status={c.status as ComplaintStatus} /></td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(c.created_at!).toLocaleDateString()}</td>
                  <td className="py-3 px-2">
                    <Link to={`/admin/complaints/${c.id}`} className="text-primary hover:underline"><Eye size={16} /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {complaints.length === perPage && (
        <div className="flex justify-center gap-4 mt-6">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-4 py-2 rounded-xl bg-muted text-sm font-semibold disabled:opacity-50">Previous</button>
          <button onClick={() => setPage(p => p + 1)} className="px-4 py-2 rounded-xl bg-muted text-sm font-semibold">Next</button>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminComplaints;
