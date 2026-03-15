import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { categoryIcons, StatusBadge } from '@/components/StatusBadge';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Complaint, ComplaintStatus } from '@/types';
import { ArrowRight, Shield, FileText, Bell, Users, Clock, CheckCircle } from 'lucide-react';

const Landing = () => {
  const [stats, setStats] = useState({ total: 0, resolved: 0, cities: 0, avgDays: 0 });
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { count: total } = await supabase.from('complaints').select('*', { count: 'exact', head: true });
        const { count: resolved } = await supabase.from('complaints').select('*', { count: 'exact', head: true }).eq('status', 'Resolved');
        const { data: cities } = await supabase.from('complaints').select('city');
        const uniqueCities = new Set(cities?.map(c => c.city).filter(Boolean)).size;
        const { data: recent } = await supabase.from('complaints').select('*').eq('is_public', true).order('created_at', { ascending: false }).limit(5);
        setStats({ total: total || 0, resolved: resolved || 0, cities: uniqueCities, avgDays: 3.2 });
        setRecentComplaints((recent as Complaint[]) || []);
      } catch (e) { console.error(e); }
    };
    fetchData();
  }, []);

  const categories = ['Road', 'Water', 'Electricity', 'Garbage', 'Street Light', 'Drainage', 'Others'];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero */}
      <section className="cb-gradient-hero text-primary-foreground py-20 md:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-syne font-extrabold text-4xl md:text-6xl lg:text-7xl mb-4 tracking-tight">
            CIVIC <span className="text-accent">BRIDGE</span>
          </h1>
          <p className="text-lg md:text-xl opacity-90 mb-8 max-w-2xl mx-auto font-outfit">
            Your City, Your Voice. Report issues in seconds and track resolutions in real-time.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/report" className="inline-flex items-center gap-2 bg-accent text-accent-foreground px-8 py-4 rounded-xl font-bold text-lg hover:scale-105 transition-transform shadow-lg">
              🚨 Report an Issue <ArrowRight size={20} />
            </Link>
            <Link to="/my-complaints" className="inline-flex items-center gap-2 border-2 border-primary-foreground/30 px-8 py-4 rounded-xl font-bold text-lg hover:bg-primary-foreground/10 transition-colors">
              🔍 Track My Complaint
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-4 -mt-8 relative z-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Issues', value: stats.total, icon: FileText },
              { label: 'Resolved', value: stats.resolved, icon: CheckCircle },
              { label: 'Cities Active', value: stats.cities, icon: Users },
              { label: 'Avg Resolution', value: `${stats.avgDays}d`, icon: Clock },
            ].map(s => (
              <div key={s.label} className="cb-card p-4 text-center">
                <s.icon className="mx-auto mb-2 text-primary" size={24} />
                <div className="font-syne font-bold text-2xl">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-syne font-bold text-3xl text-center mb-12">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Users, title: 'Register', desc: 'Create your free account in seconds' },
              { icon: FileText, title: 'Report', desc: 'Submit an issue with photos & location' },
              { icon: Bell, title: 'Track & Get Updates', desc: 'Real-time notifications on progress' },
            ].map((step, i) => (
              <div key={step.title} className="cb-card p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <step.icon className="text-primary" size={24} />
                </div>
                <div className="text-xs font-bold text-accent mb-2">STEP {i + 1}</div>
                <h3 className="font-syne font-bold text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 bg-card">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="font-syne font-bold text-3xl text-center mb-12">Issue Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {categories.map(cat => (
              <div key={cat} className="cb-card-hover p-4 text-center cursor-pointer">
                <div className="text-3xl mb-2">{categoryIcons[cat]}</div>
                <div className="text-xs font-bold">{cat}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Issues */}
      {recentComplaints.length > 0 && (
        <section className="py-16">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="font-syne font-bold text-3xl text-center mb-12">Recent Public Issues</h2>
            <div className="space-y-4">
              {recentComplaints.map(c => (
                <Link key={c.id} to={`/complaints/${c.id}`} className="cb-card-hover p-4 flex items-center gap-4 block">
                  <span className="text-2xl">{categoryIcons[c.category || 'Others']}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{c.title}</div>
                    <div className="text-xs text-muted-foreground">{c.city} · {new Date(c.created_at!).toLocaleDateString()}</div>
                  </div>
                  <StatusBadge status={c.status as ComplaintStatus} />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};

export default Landing;
