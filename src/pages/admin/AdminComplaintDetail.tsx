import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { AdminLayout } from './AdminDashboard';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintMessage, ComplaintUpdate, StatusHistory, ComplaintStatus } from '@/types';
import { StatusBadge, PriorityBadge, categoryIcons } from '@/components/StatusBadge';
import { MapPreview } from '@/components/MapPreview';
import { LoadingSkeleton } from '@/components/LoadingScreen';
import { toast } from 'sonner';
import { Send, CheckCircle, XCircle, Shield, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const AdminComplaintDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [messages, setMessages] = useState<ComplaintMessage[]>([]);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Modals
  const [showConfirm, setShowConfirm] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showResolve, setShowResolve] = useState(false);
  const [actionNote, setActionNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Update form
  const [updateType, setUpdateType] = useState('general');
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateBody, setUpdateBody] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    const fetchAll = async () => {
      try {
        const [cRes, mRes, uRes, hRes] = await Promise.all([
          supabase.from('complaints').select('*').eq('id', id).single(),
          supabase.from('complaint_messages').select('*').eq('complaint_id', id).order('created_at'),
          supabase.from('complaint_updates').select('*').eq('complaint_id', id).order('created_at', { ascending: false }),
          supabase.from('status_history').select('*').eq('complaint_id', id).order('created_at'),
        ]);
        setComplaint(cRes.data as Complaint);
        setMessages((mRes.data as ComplaintMessage[]) || []);
        setUpdates((uRes.data as ComplaintUpdate[]) || []);
        setHistory((hRes.data as StatusHistory[]) || []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchAll();

    const channel = supabase.channel(`admin-complaint-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'complaint_messages', filter: `complaint_id=eq.${id}` },
        (payload) => setMessages(prev => [...prev, payload.new as ComplaintMessage]))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'complaint_updates', filter: `complaint_id=eq.${id}` },
        (payload) => setUpdates(prev => [payload.new as ComplaintUpdate, ...prev]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'complaints', filter: `id=eq.${id}` },
        (payload) => setComplaint(payload.new as Complaint))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleConfirm = async () => {
    if (!id || !user) return;
    setActionLoading(true);
    try {
      await supabase.from('complaints').update({ status: 'In Progress', assigned_to: user.id }).eq('id', id);
      await supabase.from('complaint_updates').insert({ complaint_id: id, posted_by: user.id, update_title: 'Complaint Confirmed', update_body: actionNote, update_type: 'status_change' });
      await supabase.from('complaint_messages').insert({ complaint_id: id, sender_id: user.id, sender_role: 'system', message: 'Complaint has been confirmed and is now In Progress.' });
      setShowConfirm(false); setActionNote('');
      toast.success('Complaint confirmed!');
    } catch { toast.error('Failed'); }
    finally { setActionLoading(false); }
  };

  const handleReject = async () => {
    if (!id || !user || !rejectionReason) return;
    setActionLoading(true);
    try {
      await supabase.from('complaints').update({ status: 'Rejected', rejection_reason: rejectionReason }).eq('id', id);
      await supabase.from('complaint_updates').insert({ complaint_id: id, posted_by: user.id, update_title: 'Complaint Rejected', update_body: rejectionReason, update_type: 'status_change' });
      setShowReject(false); setRejectionReason('');
      toast.success('Complaint rejected');
    } catch { toast.error('Failed'); }
    finally { setActionLoading(false); }
  };

  const handleResolve = async () => {
    if (!id || !user) return;
    setActionLoading(true);
    try {
      await supabase.from('complaints').update({ status: 'Resolved' }).eq('id', id);
      await supabase.from('complaint_updates').insert({ complaint_id: id, posted_by: user.id, update_title: 'Complaint Resolved', update_body: actionNote, update_type: 'work_completed' });
      setShowResolve(false); setActionNote('');
      toast.success('Marked as resolved!');
    } catch { toast.error('Failed'); }
    finally { setActionLoading(false); }
  };

  const postUpdate = async () => {
    if (!id || !user || !updateTitle) return;
    setPostingUpdate(true);
    try {
      await supabase.from('complaint_updates').insert({ complaint_id: id, posted_by: user.id, update_title: updateTitle, update_body: updateBody, update_type: updateType });
      setUpdateTitle(''); setUpdateBody('');
      toast.success('Update posted!');
    } catch { toast.error('Failed'); }
    finally { setPostingUpdate(false); }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !id) return;
    setSending(true);
    try {
      await supabase.from('complaint_messages').insert({ complaint_id: id, sender_id: user.id, sender_role: 'admin', message: newMessage.trim() });
      setNewMessage('');
    } catch { toast.error('Failed'); }
    finally { setSending(false); }
  };

  if (loading) return <AdminLayout><LoadingSkeleton rows={5} /></AdminLayout>;
  if (!complaint) return <AdminLayout><p>Complaint not found</p></AdminLayout>;

  const updateTypes = [
    { value: 'general', label: '🔍 General Update' },
    { value: 'field_visit', label: '🚗 Field Visit' },
    { value: 'work_started', label: '🔨 Work Started' },
    { value: 'work_completed', label: '✅ Work Completed' },
    { value: 'inspection', label: '🔎 Inspection' },
    { value: 'info_request', label: 'ℹ️ Info Request' },
  ];

  return (
    <AdminLayout>
      <Link to="/admin/complaints" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft size={16} /> Back
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Panel 1: Info */}
        <div className="space-y-4">
          <div className="cb-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <StatusBadge status={complaint.status as ComplaintStatus} />
              <span className="text-xs font-mono text-muted-foreground">{complaint.complaint_number}</span>
            </div>
            <h2 className="font-syne font-bold text-xl mb-2">{complaint.title}</h2>
            <p className="text-sm text-muted-foreground mb-4">{complaint.description}</p>

            <div className="grid grid-cols-2 gap-2 text-xs mb-4">
              <div className="bg-muted/50 p-2 rounded-lg"><span className="text-muted-foreground">Category:</span> {categoryIcons[complaint.category || '']} {complaint.category}</div>
              <div className="bg-muted/50 p-2 rounded-lg"><span className="text-muted-foreground">Priority:</span> {complaint.priority}</div>
              <div className="bg-muted/50 p-2 rounded-lg"><span className="text-muted-foreground">City:</span> {complaint.city}</div>
              <div className="bg-muted/50 p-2 rounded-lg"><span className="text-muted-foreground">Date:</span> {new Date(complaint.created_at!).toLocaleDateString()}</div>
            </div>

            {complaint.photo_urls && complaint.photo_urls.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
                {complaint.photo_urls.map((url, i) => <img key={i} src={url} alt="" className="w-24 h-16 object-cover rounded-lg flex-shrink-0" />)}
              </div>
            )}

            <MapPreview lat={complaint.latitude || 0} lng={complaint.longitude || 0} height={150} clickable />
          </div>

          {/* Action Buttons */}
          <div className="cb-card p-4 space-y-3">
            {complaint.status === 'Submitted' && (
              <div className="flex gap-2">
                <button onClick={() => setShowConfirm(true)} className="flex-1 bg-cb-success text-primary-foreground py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> Confirm
                </button>
                <button onClick={() => setShowReject(true)} className="flex-1 bg-destructive text-destructive-foreground py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                  <XCircle size={16} /> Reject
                </button>
              </div>
            )}
            {complaint.status === 'In Progress' && (
              <button onClick={() => setShowResolve(true)} className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle size={16} /> Mark Resolved
              </button>
            )}

            {/* Status History */}
            {history.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold text-xs mb-2">Status History</h4>
                {history.map(h => (
                  <div key={h.id} className="text-xs py-1 border-b border-border last:border-0">
                    <span className="font-semibold">{h.old_status || 'Created'} → {h.new_status}</span>
                    <span className="text-muted-foreground ml-2">{formatDistanceToNow(new Date(h.created_at!), { addSuffix: true })}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Panel 2: Updates */}
        <div className="space-y-4">
          <div className="cb-card p-4">
            <h3 className="font-syne font-bold text-sm mb-4">Post Update</h3>
            <select value={updateType} onChange={e => setUpdateType(e.target.value)} className="cb-input mb-3 text-sm">
              {updateTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <input value={updateTitle} onChange={e => setUpdateTitle(e.target.value)} className="cb-input mb-3 text-sm" placeholder="Update title" maxLength={80} />
            <textarea value={updateBody} onChange={e => setUpdateBody(e.target.value)} className="cb-input mb-3 text-sm min-h-[80px] resize-none" placeholder="Details..." maxLength={500} />
            <button onClick={postUpdate} disabled={postingUpdate || !updateTitle} className="w-full bg-primary text-primary-foreground py-2 rounded-xl font-bold text-sm disabled:opacity-50">
              {postingUpdate ? 'Posting...' : 'Post Update'}
            </button>
          </div>

          <div className="cb-card p-4">
            <h3 className="font-syne font-bold text-sm mb-4">Updates Timeline</h3>
            {updates.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No updates yet</p> : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {updates.map(u => (
                  <div key={u.id} className="p-3 bg-muted/50 rounded-xl">
                    <div className="text-sm font-semibold">{u.update_title}</div>
                    {u.update_body && <p className="text-xs text-muted-foreground mt-1">{u.update_body}</p>}
                    <div className="text-[10px] text-muted-foreground mt-1">{formatDistanceToNow(new Date(u.created_at!), { addSuffix: true })}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Panel 3: Chat */}
        <div className="cb-card p-4 flex flex-col">
          <h3 className="font-syne font-bold text-sm mb-4 flex items-center gap-2">💬 Chat</h3>
          <div className="flex-1 max-h-[500px] overflow-y-auto space-y-3 mb-4">
            {messages.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No messages yet</p>}
            {messages.map(m => (
              <div key={m.id} className={`flex ${m.sender_role === 'system' ? 'justify-center' : m.sender_role === 'admin' ? 'justify-end' : 'justify-start'}`}>
                {m.sender_role === 'system' ? (
                  <p className="text-xs text-muted-foreground italic">{m.message}</p>
                ) : (
                  <div className={`max-w-[85%] p-3 rounded-2xl ${m.sender_role === 'admin' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    {m.sender_role === 'admin' && <div className="flex items-center gap-1 mb-1"><Shield size={10} /><span className="text-[10px] font-semibold">Admin</span></div>}
                    <p className="text-sm">{m.message}</p>
                    <div className={`text-[10px] mt-1 ${m.sender_role === 'admin' ? 'opacity-70' : 'text-muted-foreground'}`}>
                      {formatDistanceToNow(new Date(m.created_at!), { addSuffix: true })}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="flex gap-2">
            <textarea value={newMessage} onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              className="cb-input flex-1 min-h-[44px] max-h-[80px] resize-none text-sm" placeholder="Type a message..." />
            <button onClick={sendMessage} disabled={sending || !newMessage.trim()} className="bg-primary text-primary-foreground p-3 rounded-xl disabled:opacity-50">
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowConfirm(false)}>
          <div className="bg-card rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="font-syne font-bold text-lg mb-4">Confirm Complaint</h3>
            <textarea value={actionNote} onChange={e => setActionNote(e.target.value)} className="cb-input mb-4 min-h-[80px] resize-none" placeholder="Confirmation note (optional)..." />
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-2.5 rounded-xl border border-border font-semibold">Cancel</button>
              <button onClick={handleConfirm} disabled={actionLoading} className="flex-1 bg-cb-success text-primary-foreground py-2.5 rounded-xl font-bold disabled:opacity-50">
                {actionLoading ? 'Confirming...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showReject && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowReject(false)}>
          <div className="bg-card rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="font-syne font-bold text-lg mb-4">Reject Complaint</h3>
            <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} className="cb-input mb-4 min-h-[80px] resize-none" placeholder="Rejection reason (required)..." />
            <div className="flex gap-3">
              <button onClick={() => setShowReject(false)} className="flex-1 py-2.5 rounded-xl border border-border font-semibold">Cancel</button>
              <button onClick={handleReject} disabled={actionLoading || !rejectionReason} className="flex-1 bg-destructive text-destructive-foreground py-2.5 rounded-xl font-bold disabled:opacity-50">
                {actionLoading ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Modal */}
      {showResolve && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowResolve(false)}>
          <div className="bg-card rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="font-syne font-bold text-lg mb-4">Mark as Resolved</h3>
            <textarea value={actionNote} onChange={e => setActionNote(e.target.value)} className="cb-input mb-4 min-h-[80px] resize-none" placeholder="Resolution summary..." />
            <div className="flex gap-3">
              <button onClick={() => setShowResolve(false)} className="flex-1 py-2.5 rounded-xl border border-border font-semibold">Cancel</button>
              <button onClick={handleResolve} disabled={actionLoading} className="flex-1 bg-primary text-primary-foreground py-2.5 rounded-xl font-bold disabled:opacity-50">
                {actionLoading ? 'Resolving...' : 'Resolve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminComplaintDetail;
