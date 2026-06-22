import { useEffect, useState } from 'react';
import { AdminLayout } from './AdminDashboard';
import { supabase } from '@/integrations/supabase/client';
import { Profile } from '@/types';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { Search, Users } from 'lucide-react';

const AdminUsers = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase.from('profiles').select('*').eq('role', 'citizen').order('created_at', { ascending: false });
        if (search) q = q.or(`full_name.ilike.%${search}%,city.ilike.%${search}%`);
        const { data } = await q;
        setUsers((data as Profile[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, [search]);

  return (
    <AdminLayout>
      <h1 className="font-syne font-bold text-2xl mb-6">Citizens</h1>
      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 text-muted-foreground" size={18} />
        <input className="cb-input pl-10" placeholder="Search by name or city..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? <LoadingSkeleton rows={5} /> : users.length === 0 ? (
        <div className="cb-card p-12 text-center">
          <Users className="mx-auto mb-4 text-muted-foreground" size={48} />
          <h3 className="font-syne font-bold text-lg">No citizens found</h3>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-3 px-2">Name</th>
                <th className="py-3 px-2 hidden md:table-cell">Phone</th>
                <th className="py-3 px-2 hidden md:table-cell">City</th>
                <th className="py-3 px-2">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-border hover:bg-muted/30">
                  <td className="py-3 px-2 font-semibold">{u.full_name || 'N/A'}</td>
                  <td className="py-3 px-2 hidden md:table-cell">{u.phone || '-'}</td>
                  <td className="py-3 px-2 hidden md:table-cell">{u.city || '-'}</td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{new Date(u.created_at!).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminUsers;
