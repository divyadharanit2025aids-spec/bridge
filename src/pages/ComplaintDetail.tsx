import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { MapPreview } from '@/components/MapPreview';
import { StatusBadge, PriorityBadge, categoryIcons } from '@/components/StatusBadge';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintMessage, ComplaintUpdate, StatusHistory, ComplaintRemark, ComplaintStatus } from '@/types';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { toast } from 'sonner';
import { ArrowLeft, ThumbsUp, Send, Clock, Shield } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const ComplaintDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [messages, setMessages] = useState<ComplaintMessage[]>([]);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [remarks, setRemarks] = useState<ComplaintRemark[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [upvoted, setUpvoted] = useState(false);
  const [upvoteCount, setUpvoteCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    const fetchAll = async () => {
      try {
        const [cRes, mRes, uRes, hRes, rRes] = await Promise.all([
          supabase.from('complaints').select('*').eq('id', id).single(),
          supabase.from('complaint_messages').select('*').eq('complaint_id', id).order('created_at'),
          supabase.from('complaint_updates').select('*').eq('complaint_id', id).order('created_at', { ascending: false }),
          supabase.from('status_history').select('*').eq('complaint_id', id).order('created_at'),
          supabase.from('complaint_remarks').select('*').eq('complaint_id', id).order('created_at'),
        ]);
        const c = cRes.data as Complaint;
        setComplaint(c);
        setMessages((mRes.data as ComplaintMessage[]) || []);
        setUpdates((uRes.data as ComplaintUpdate[]) || []);
        setHistory((hRes.data as StatusHistory[]) || []);
        setRemarks((rRes.data as ComplaintRemark[]) || []);
        setUpvoteCount(c?.upvotes || 0);
        setUpvoted(user ? (c?.upvoted_by || []).includes(user.id) : false);

        // Mark messages as read
        if (user && mRes.data) {
          await supabase.from('complaint_messages').update({ is_read: true })
            .eq('complaint_id', id).neq('sender_id', user.id).eq('is_read', false);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchAll();

    // Realtime
    const channel = supabase.channel(`complaint-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'complaint_messages', filter: `complaint_id=eq.${id}` },
        (payload) => setMessages(prev => [...prev, payload.new as ComplaintMessage]))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'complaint_updates', filter: `complaint_id=eq.${id}` },
        (payload) => setUpdates(prev => [payload.new as ComplaintUpdate, ...prev]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'complaints', filter: `id=eq.${id}` },
        (payload) => setComplaint(payload.new as Complaint))
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleUpvote = async () => {
    if (!user || !id) { toast.error('Please login to upvote'); return; }
    try {
      const { data } = await supabase.rpc('toggle_upvote', { p_complaint_id: id, p_user_id: user.id });
      const result = data as unknown as { upvoted: boolean; count: number };
      setUpvoted(result.upvoted);
      setUpvoteCount(result.count);
      toast.success(result.upvoted ? 'Upvoted!' : 'Upvote removed');
    } catch { toast.error('Failed to upvote'); }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user || !id) return;
    setSending(true);
    try {
      const { error } = await supabase.from('complaint_messages').insert({
        complaint_id: id, sender_id: user.id,
        sender_role: profile?.role === 'admin' ? 'admin' : 'citizen',
        message: newMessage.trim(),
      });
      if (error) throw error;
      setNewMessage('');
    } catch { toast.error('Failed to send message'); }
    finally { setSending(false); }
  };

  if (loading) return <div className="min-h-screen bg-background"><Navbar /><div className="max-w-4xl mx-auto py-8 px-4"><LoadingSkeleton rows={5} /></div></div>;
  if (!complaint) return <div className="min-h-screen bg-background"><Navbar /><div className="max-w-4xl mx-auto py-8 px-4 text-center"><h2 className="font-syne font-bold text-xl">Complaint not found</h2></div></div>;

  const updateTypeIcons: Record<string, string> = {
    'status_change': '📋', 'field_visit': '🚗', 'work_started': '🔨',
    'work_completed': '✅', 'inspection': '🔎', 'info_request': 'ℹ️', 'general': '🔍',
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-4xl mx-auto py-8 px-4">
        <Link to="/my-complaints" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft size={16} /> Back to complaints
        </Link>

        {/* Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <StatusBadge status={complaint.status as ComplaintStatus} />
              <span className="text-xs text-muted-foreground font-mono">{complaint.complaint_number}</span>
            </div>
            <h1 className="font-syne font-bold text-2xl md:text-3xl">{complaint.title}</h1>
          </div>
          <button onClick={handleUpvote} className={`flex items-center gap-2 px-4 py-2 rounded-xl border-2 transition-all ${upvoted ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}>
            <ThumbsUp size={16} /> {upvoteCount}
          </button>
        </div>

        {/* Photos */}
        {complaint.photo_urls && complaint.photo_urls.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-4 mb-6">
            {complaint.photo_urls.map((url, i) => (
              <img key={i} src={url} alt="" className="w-48 h-32 object-cover rounded-xl flex-shrink-0" />
            ))}
          </div>
        )}

        {/* Info Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="cb-card p-3"><div className="text-xs text-muted-foreground">Category</div><div className="font-semibold text-sm">{categoryIcons[complaint.category || '']} {complaint.category}</div></div>
          <div className="cb-card p-3"><div className="text-xs text-muted-foreground">Priority</div><PriorityBadge priority={complaint.priority || 'Medium'} /></div>
          <div className="cb-card p-3"><div className="text-xs text-muted-foreground">City</div><div className="font-semibold text-sm">{complaint.city || 'N/A'}</div></div>
          <div className="cb-card p-3"><div className="text-xs text-muted-foreground">Submitted</div><div className="font-semibold text-sm">{new Date(complaint.created_at!).toLocaleDateString()}</div></div>
        </div>

        {/* Description */}
        {complaint.description && (
          <div className="cb-card p-4 mb-6">
            <h3 className="font-semibold text-sm mb-2">Description</h3>
            <p className="text-sm text-muted-foreground">{complaint.description}</p>
          </div>
        )}

        {/* Map */}
        <div className="mb-6">
          <MapPreview lat={complaint.latitude || 0} lng={complaint.longitude || 0} height={180} clickable />
        </div>

        {/* Status Timeline */}
        {history.length > 0 && (
          <div className="cb-card p-4 mb-6">
            <h3 className="font-syne font-bold text-sm mb-4">Status Timeline</h3>
            <div className="space-y-4">
              {history.map((h, i) => (
                <div key={h.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    {i < history.length - 1 && <div className="w-0.5 flex-1 bg-border" />}
                  </div>
                  <div className="pb-4">
                    <div className="text-sm font-semibold">{h.old_status || 'Created'} → {h.new_status}</div>
                    <div className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(h.created_at!), { addSuffix: true })}</div>
                    {h.note && <p className="text-xs text-muted-foreground mt-1">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Official Updates */}
        {updates.length > 0 && (
          <div className="cb-card p-4 mb-6">
            <h3 className="font-syne font-bold text-sm mb-4">Official Updates</h3>
            <div className="space-y-4">
              {updates.map(u => (
                <div key={u.id} className="flex gap-3 p-3 bg-muted/50 rounded-xl">
                  <span className="text-xl">{updateTypeIcons[u.update_type || 'general']}</span>
                  <div>
                    <div className="text-sm font-semibold">{u.update_title}</div>
                    {u.update_body && <p className="text-xs text-muted-foreground mt-1">{u.update_body}</p>}
                    <div className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(u.created_at!), { addSuffix: true })}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Remarks */}
        {remarks.length > 0 && (
          <div className="cb-card p-4 mb-6">
            <h3 className="font-syne font-bold text-sm mb-4">Admin Remarks</h3>
            {remarks.map(r => (
              <div key={r.id} className="p-3 bg-muted/50 rounded-xl mb-2">
                <p className="text-sm">{r.remark_text}</p>
                <div className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(r.created_at!), { addSuffix: true })}</div>
              </div>
            ))}
          </div>
        )}

        {/* Chat */}
        <div className="cb-card p-4">
          <h3 className="font-syne font-bold text-sm mb-4 flex items-center gap-2">💬 Chat with Authority</h3>
          <div className="max-h-[400px] overflow-y-auto space-y-3 mb-4">
            {messages.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No messages yet. Start the conversation!</p>}
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.sender_role === 'system' ? 'justify-center' : m.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                {m.sender_role === 'system' ? (
                  <p className="text-xs text-muted-foreground italic">{m.message}</p>
                ) : (
                  <div className={`max-w-[75%] p-3 rounded-2xl ${m.sender_id === user?.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {m.sender_role === 'admin' && <div className="flex items-center gap-1 mb-1"><Shield size={12} /><span className="text-xs font-semibold">Admin</span></div>}
                    <p className="text-sm">{m.message}</p>
                    <div className={`text-[10px] mt-1 ${m.sender_id === user?.id ? 'opacity-70' : 'text-muted-foreground'}`}>
                      {formatDistanceToNow(new Date(m.created_at!), { addSuffix: true })}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {complaint.status !== 'Rejected' && user && (
            <div className="flex gap-2">
              <textarea value={newMessage} onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                className="cb-input flex-1 min-h-[44px] max-h-[100px] resize-none" placeholder="Type a message..." />
              <button onClick={handleSendMessage} disabled={sending || !newMessage.trim()} className="bg-primary text-primary-foreground p-3 rounded-xl disabled:opacity-50">
                <Send size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetail;
