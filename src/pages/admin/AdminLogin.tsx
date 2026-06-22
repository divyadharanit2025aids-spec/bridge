import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Navbar } from '@/components/Navbar';
import { toast } from 'sonner';
import { Eye, EyeOff, Shield } from 'lucide-react';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single();
      if (profile?.role !== 'admin') {
        await supabase.auth.signOut();
        toast.error('Access denied. Admin accounts only.');
        setLoading(false);
        return;
      }
      navigate('/admin/dashboard');
      toast.success('Welcome, Admin!');
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="text-primary" size={24} />
          <h1 className="font-syne font-bold text-3xl">Admin Login</h1>
        </div>
        <p className="text-muted-foreground mb-8">Access the CIVIC BRIDGE admin panel</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Email</label>
            <input className="cb-input" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="relative">
            <label className="block text-sm font-semibold mb-1">Password</label>
            <input className="cb-input pr-10" type={showPw ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" className="absolute right-3 top-8 text-muted-foreground" onClick={() => setShowPw(!showPw)}>
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-bold text-lg disabled:opacity-50">
            {loading ? 'Logging in...' : 'Admin Login'}
          </button>
        </form>
        <p className="text-center text-sm text-muted-foreground mt-4">
          <Link to="/login" className="hover:text-primary">← Citizen Login</Link>
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;
