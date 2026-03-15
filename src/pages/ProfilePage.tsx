import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { User, Camera, LogOut, Trash2, Loader2 } from 'lucide-react';

const ProfilePage = () => {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    phone: profile?.phone || '',
    city: profile?.city || '',
    state: profile?.state || '',
    address: profile?.address || '',
  });

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('profiles').update(form).eq('id', user.id);
      if (error) throw error;
      await refreshProfile();
      toast.success('Profile updated!');
    } catch (err: any) { toast.error(err.message || 'Update failed'); }
    finally { setLoading(false); }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    try {
      const path = `${user.id}/avatar.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
      await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id);
      await refreshProfile();
      toast.success('Avatar updated!');
    } catch (err: any) { toast.error(err.message || 'Upload failed'); }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-2xl mx-auto py-8 px-4">
        <h1 className="font-syne font-bold text-2xl md:text-3xl mb-8">Profile</h1>

        {/* Avatar */}
        <div className="flex items-center gap-6 mb-8">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="text-muted-foreground" size={32} />
              )}
            </div>
            <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground p-1.5 rounded-full cursor-pointer">
              <Camera size={14} />
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>
          <div>
            <div className="font-syne font-bold text-lg">{profile?.full_name}</div>
            <div className="text-sm text-muted-foreground">{user?.email}</div>
            <div className="text-xs text-muted-foreground mt-1">Member since {new Date(profile?.created_at || '').toLocaleDateString()}</div>
          </div>
        </div>

        {/* Form */}
        <div className="space-y-4 mb-8">
          <div>
            <label className="block text-sm font-semibold mb-1">Full Name</label>
            <input className="cb-input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Phone</label>
            <input className="cb-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-semibold mb-1">City</label><input className="cb-input" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} /></div>
            <div><label className="block text-sm font-semibold mb-1">State</label><input className="cb-input" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} /></div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Address</label>
            <input className="cb-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
          </div>
          <button onClick={handleSave} disabled={loading} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold hover:opacity-90 transition-opacity disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Logout */}
        <div className="cb-card p-4">
          <button onClick={signOut} className="flex items-center gap-2 text-destructive font-semibold text-sm">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
