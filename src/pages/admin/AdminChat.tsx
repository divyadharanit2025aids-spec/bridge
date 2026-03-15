import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from './AdminDashboard';
import { supabase } from '@/integrations/supabase/client';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ChatItem {
  complaint_id: string;
  complaint_number: string;
  title: string;
  last_message: string;
  last_time: string;
  unread: number;
}

const AdminChat = () => {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data: msgs } = await supabase.from('complaint_messages').select('complaint_id, message, created_at, is_read, sender_role').order('created_at', { ascending: false });
        if (!msgs) { setLoading(false); return; }

        const grouped = new Map<string, { messages: typeof msgs }>();
        for (const m of msgs) {
          if (!m.complaint_id) continue;
          if (!grouped.has(m.complaint_id)) grouped.set(m.complaint_id, { messages: [] });
          grouped.get(m.complaint_id)!.messages.push(m);
        }

        const ids = Array.from(grouped.keys());
        if (ids.length === 0) { setLoading(false); return; }
        const { data: complaints } = await supabase.from('complaints').select('id, complaint_number, title').in('id', ids);

        const items: ChatItem[] = ids.map(id => {
          const group = grouped.get(id)!;
          const comp = complaints?.find(c => c.id === id);
          const unread = group.messages.filter(m => !m.is_read && m.sender_role === 'citizen').length;
          return {
            complaint_id: id,
            complaint_number: comp?.complaint_number || '',
            title: comp?.title || '',
            last_message: group.messages[0]?.message || '',
            last_time: group.messages[0]?.created_at || '',
            unread,
          };
        }).sort((a, b) => new Date(b.last_time).getTime() - new Date(a.last_time).getTime());

        setChats(items);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  return (
    <AdminLayout>
      <h1 className="font-syne font-bold text-2xl mb-6">Messages</h1>
      {loading ? <LoadingSkeleton rows={5} /> : chats.length === 0 ? (
        <div className="cb-card p-12 text-center">
          <MessageSquare className="mx-auto mb-4 text-muted-foreground" size={48} />
          <h3 className="font-syne font-bold text-lg mb-2">No messages yet</h3>
        </div>
      ) : (
        <div className="space-y-2">
          {chats.map(c => (
            <Link key={c.complaint_id} to={`/admin/complaints/${c.complaint_id}`}
              className="cb-card-hover p-4 flex items-center gap-4 block">
              <MessageSquare className="text-primary flex-shrink-0" size={20} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{c.title}</span>
                  <span className="text-xs text-muted-foreground font-mono">{c.complaint_number}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{c.last_message}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-[10px] text-muted-foreground">{c.last_time ? formatDistanceToNow(new Date(c.last_time), { addSuffix: true }) : ''}</div>
                {c.unread > 0 && (
                  <span className="inline-block mt-1 bg-accent text-accent-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">{c.unread}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminChat;
