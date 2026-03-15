import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintStatus } from '@/types';
import { StatusBadge, categoryIcons } from '@/components/StatusBadge';
import { MapPreview } from '@/components/MapPreview';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { Search } from 'lucide-react';

const categories = ['All', 'Road', 'Water', 'Electricity', 'Garbage', 'Street Light', 'Drainage', 'Others'];
const statuses: (ComplaintStatus | 'All')[] = ['All', 'Submitted', 'In Progress', 'Resolved', 'Rejected'];

const PublicMap = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState<string>('All');
  const [selected, setSelected] = useState<Complaint | null>(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase.from('complaints').select('*').eq('is_public', true).order('created_at', { ascending: false });
        if (category !== 'All') q = q.eq('category', category);
        if (status !== 'All') q = q.eq('status', status);
        const { data } = await q;
        setComplaints((data as Complaint[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [category, status]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-6xl mx-auto py-8 px-4">
        <h1 className="font-syne font-bold text-2xl md:text-3xl mb-6">Public Issue Map</h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          {statuses.map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${status === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${category === c ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
              {c !== 'All' ? `${categoryIcons[c]} ` : ''}{c}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {loading ? <LoadingSkeleton rows={5} /> : complaints.length === 0 ? (
              <div className="cb-card p-8 text-center"><p className="text-muted-foreground">No public issues found</p></div>
            ) : complaints.map(c => (
              <button key={c.id} onClick={() => setSelected(c)}
                className={`cb-card-hover p-4 flex items-center gap-4 w-full text-left ${selected?.id === c.id ? 'ring-2 ring-primary' : ''}`}>
                <span className="text-2xl">{categoryIcons[c.category || 'Others']}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.city} · {new Date(c.created_at!).toLocaleDateString()}</div>
                </div>
                <StatusBadge status={c.status as ComplaintStatus} />
              </button>
            ))}
          </div>

          <div className="cb-card p-4">
            {selected ? (
              <div>
                <h3 className="font-syne font-bold text-lg mb-2">{selected.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">{selected.description}</p>
                <MapPreview lat={selected.latitude || 0} lng={selected.longitude || 0} height={300} clickable />
                <Link to={`/complaints/${selected.id}`} className="block text-center text-sm text-primary font-semibold mt-4">View Details →</Link>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[300px] text-muted-foreground text-sm">
                Click a complaint to view its location
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicMap;
