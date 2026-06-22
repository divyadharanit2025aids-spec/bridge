import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { Notification } from '@/types';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { toast } from 'sonner';
import { Bell, CheckCheck, MessageSquare, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const tabs = ['All', 'Status Updates', 'Messages', 'Updates'];

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
        if (tab === 'Status Updates') q = q.in('type', ['status_update', 'complaint_confirmed', 'resolved', 'complaint_rejected']);
        if (tab === 'Messages') q = q.eq('type', 'chat_message');
        const { data } = await q;
        setNotifications((data as Notification[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetch();

    const channel = supabase.channel('notifs-page')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => setNotifications(prev => [payload.new as Notification, ...prev]))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, tab]);

  const markAllRead = async () => {
    if (!user) return;
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      toast.success('All marked as read');
    } catch { toast.error('Failed'); }
  };

  const typeIcon = (type: string | null) => {
    switch (type) {
      case 'chat_message': return <MessageSquare size={16} className="text-primary" />;
      case 'resolved': return <CheckCheck size={16} className="text-green-500" />;
      case 'complaint_rejected': return <AlertCircle size={16} className="text-destructive" />;
      default: return <Bell size={16} className="text-primary" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-syne font-bold text-2xl md:text-3xl">Notifications</h1>
          <button onClick={markAllRead} className="text-sm text-primary font-semibold hover:underline">Mark All as Read</button>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
              {t}
            </button>
          ))}
        </div>

        {loading ? <LoadingSkeleton rows={5} /> : notifications.length === 0 ? (
          <div className="cb-card p-12 text-center">
            <Bell className="mx-auto mb-4 text-muted-foreground" size={48} />
            <h3 className="font-syne font-bold text-lg mb-2">No notifications</h3>
            <p className="text-muted-foreground text-sm">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => (
              <Link key={n.id} to={n.complaint_id ? `/complaints/${n.complaint_id}` : '#'}
                className={`cb-card p-4 flex items-start gap-3 block transition-all ${!n.is_read ? 'border-l-4 border-l-primary bg-primary/5' : ''}`}>
                <div className="mt-0.5">{typeIcon(n.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold">{n.title}</div>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                  <div className="text-[10px] text-muted-foreground mt-1">{formatDistanceToNow(new Date(n.created_at!), { addSuffix: true })}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
