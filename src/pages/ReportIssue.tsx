import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/Navbar';
import { MapPreview } from '@/components/MapPreview';
import { categoryIcons } from '@/components/StatusBadge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { MapPin, Upload, X, Camera, Loader2, CheckCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FormData {
  title: string; category: string; description: string; priority: string;
  address: string; ward: string; city: string; state: string; pincode: string;
  latitude: number; longitude: number;
}

const ReportIssue = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [locating, setLocating] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [complaintNumber, setComplaintNumber] = useState('');
  const [addressResults, setAddressResults] = useState<any[]>([]);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      title: '', category: 'Others', description: '', priority: 'Medium',
      address: '', ward: '', city: '', state: '', pincode: '',
      latitude: 0, longitude: 0,
    },
  });

  const categories = ['Road', 'Water', 'Electricity', 'Garbage', 'Street Light', 'Drainage', 'Others'];
  const priorities = ['Low', 'Medium', 'High', 'Critical'];

  const handleGetLocation = () => {
    if (!navigator.geolocation) { toast.error('GPS not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setValue('latitude', latitude);
        setValue('longitude', longitude);
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const d = await r.json();
          const a = d.address || {};
          setValue('address', [a.road, a.house_number].filter(Boolean).join(' '));
          setValue('city', a.city || a.town || a.village || '');
          setValue('state', a.state || '');
          setValue('pincode', a.postcode || '');
          setValue('ward', a.suburb || a.neighbourhood || '');
          toast.success('Location detected!');
        } catch { toast.error('Could not get address'); }
        setLocating(false);
      },
      () => { toast.error('Location denied'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const searchAddress = async (query: string) => {
    if (query.length < 3) { setAddressResults([]); return; }
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=5&addressdetails=1`);
      const data = await r.json();
      setAddressResults(data);
    } catch { }
  };

  const selectAddress = (result: any) => {
    setValue('latitude', parseFloat(result.lat));
    setValue('longitude', parseFloat(result.lon));
    const a = result.address || {};
    setValue('address', result.display_name?.split(',')[0] || '');
    setValue('city', a.city || a.town || a.village || '');
    setValue('state', a.state || '');
    setValue('pincode', a.postcode || '');
    setValue('ward', a.suburb || a.neighbourhood || '');
    setAddressResults([]);
    toast.success('Address selected!');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (photos.length + files.length > 5) { toast.error('Max 5 photos'); return; }
    for (const f of files) {
      if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} exceeds 5MB`); return; }
    }
    setPhotos(prev => [...prev, ...files]);
  };

  const removePhoto = (index: number) => setPhotos(prev => prev.filter((_, i) => i !== index));

  const uploadPhotos = async (): Promise<string[]> => {
    if (photos.length === 0) return [];
    setUploading(true);
    const urls: string[] = [];
    try {
      for (const photo of photos) {
        const ext = photo.name.split('.').pop();
        const path = `${user!.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from('complaint-photos').upload(path, photo);
        if (error) throw error;
        const { data: { publicUrl } } = supabase.storage.from('complaint-photos').getPublicUrl(path);
        urls.push(publicUrl);
      }
    } catch (e: any) {
      toast.error('Photo upload failed');
    }
    setUploading(false);
    return urls;
  };

  const onSubmit = async (data: FormData) => {
    if (!user) { toast.error('Please login first'); return; }
    setSubmitting(true);
    try {
      const urls = await uploadPhotos();
      const { data: complaint, error } = await supabase.from('complaints').insert({
        title: data.title, category: data.category, description: data.description,
        priority: data.priority, address: data.address, ward: data.ward,
        city: data.city, state: data.state, pincode: data.pincode,
        latitude: data.latitude, longitude: data.longitude,
        submitted_by: user.id, photo_urls: urls,
      }).select().single();
      if (error) throw error;
      setComplaintNumber(complaint.complaint_number || '');
      setSubmitted(true);
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      toast.success('Complaint submitted successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-md mx-auto py-20 px-4 text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="text-green-600 dark:text-green-400" size={40} />
          </div>
          <h1 className="font-syne font-bold text-3xl mb-2">Submitted!</h1>
          <p className="text-muted-foreground mb-2">Your complaint has been registered</p>
          <p className="font-mono text-lg font-bold text-primary mb-8">{complaintNumber}</p>
          <div className="flex gap-4 justify-center">
            <button onClick={() => navigate('/my-complaints')} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold">View My Complaints</button>
            <button onClick={() => { setSubmitted(false); setStep(1); setPhotos([]); }} className="border border-border px-6 py-3 rounded-xl font-bold">Report Another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-2xl mx-auto py-8 px-4">
        {/* Progress */}
        <div className="flex gap-1 mb-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-2 flex-1 rounded-full transition-colors ${step >= i ? 'bg-primary' : 'bg-muted'}`} />
          ))}
        </div>
        <h1 className="font-syne font-bold text-2xl md:text-3xl mb-8">Report an Issue</h1>

        <form onSubmit={handleSubmit(onSubmit)}>
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <label className="block text-sm font-semibold mb-2">Issue Title *</label>
                <input {...register('title', { required: true, maxLength: 100 })} className="cb-input" placeholder="e.g. Large pothole on Main St" />
                {errors.title && <p className="text-destructive text-xs mt-1">Title is required (max 100 chars)</p>}
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Category</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {categories.map(cat => (
                    <button type="button" key={cat} onClick={() => setValue('category', cat)}
                      className={`p-4 rounded-xl border-2 transition-all text-center ${watch('category') === cat ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/30'}`}>
                      <div className="text-2xl mb-1">{categoryIcons[cat]}</div>
                      <span className="text-xs font-bold">{cat}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Description</label>
                <textarea {...register('description', { maxLength: 500 })} className="cb-input min-h-[100px] resize-none" placeholder="Describe the issue in detail..." />
                <div className="text-xs text-muted-foreground text-right">{(watch('description') || '').length}/500</div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Priority</label>
                <div className="flex gap-3 flex-wrap">
                  {priorities.map(p => (
                    <button type="button" key={p} onClick={() => setValue('priority', p)}
                      className={`px-4 py-2 rounded-xl border-2 text-sm font-semibold transition-all ${watch('priority') === p ? 'border-primary bg-primary/10' : 'border-border'}`}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <button type="button" onClick={handleGetLocation} disabled={locating}
                className="w-full cb-card-hover p-4 flex items-center gap-3 text-left">
                {locating ? <Loader2 className="animate-spin text-primary" size={20} /> : <MapPin className="text-primary" size={20} />}
                <div>
                  <div className="font-semibold text-sm">{locating ? 'Detecting location...' : '📍 Use My Location'}</div>
                  <div className="text-xs text-muted-foreground">Auto-detect address using GPS</div>
                </div>
              </button>
              <div className="relative">
                <label className="block text-sm font-semibold mb-2">Search Address</label>
                <input className="cb-input" placeholder="Search for an address..." onChange={e => searchAddress(e.target.value)} />
                {addressResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 cb-card border border-border shadow-lg max-h-48 overflow-y-auto">
                    {addressResults.map((r, i) => (
                      <button key={i} type="button" onClick={() => selectAddress(r)} className="w-full text-left p-3 hover:bg-muted/50 text-sm border-b border-border last:border-0">
                        {r.display_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-semibold mb-1">Address</label><input {...register('address')} className="cb-input" /></div>
                <div><label className="block text-xs font-semibold mb-1">Ward</label><input {...register('ward')} className="cb-input" /></div>
                <div><label className="block text-xs font-semibold mb-1">City</label><input {...register('city')} className="cb-input" /></div>
                <div><label className="block text-xs font-semibold mb-1">State</label><input {...register('state')} className="cb-input" /></div>
                <div><label className="block text-xs font-semibold mb-1">Pincode</label><input {...register('pincode')} className="cb-input" /></div>
              </div>
              <MapPreview lat={watch('latitude')} lng={watch('longitude')} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <label className="block text-sm font-semibold mb-2">Photos (Optional, max 5)</label>
              <div className="cb-card border-2 border-dashed border-border p-8 text-center">
                <input type="file" accept="image/jpeg,image/png" multiple onChange={handlePhotoUpload} className="hidden" id="photo-upload" />
                <label htmlFor="photo-upload" className="cursor-pointer">
                  <Camera className="mx-auto mb-2 text-muted-foreground" size={32} />
                  <p className="text-sm text-muted-foreground">Click to upload or drag & drop</p>
                  <p className="text-xs text-muted-foreground mt-1">JPG/PNG, max 5MB each</p>
                </label>
              </div>
              {photos.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                  {photos.map((p, i) => (
                    <div key={i} className="relative rounded-xl overflow-hidden">
                      <img src={URL.createObjectURL(p)} alt="" className="w-full h-24 object-cover" />
                      <button type="button" onClick={() => removePhoto(i)} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 animate-fade-in">
              <h2 className="font-syne font-bold text-xl mb-4">Review & Submit</h2>
              <div className="cb-card p-4 space-y-3">
                <div className="flex justify-between"><span className="text-sm text-muted-foreground">Title</span><span className="text-sm font-semibold">{watch('title')}</span></div>
                <div className="flex justify-between"><span className="text-sm text-muted-foreground">Category</span><span className="text-sm">{categoryIcons[watch('category')]} {watch('category')}</span></div>
                <div className="flex justify-between"><span className="text-sm text-muted-foreground">Priority</span><span className="text-sm">{watch('priority')}</span></div>
                {watch('description') && <div><span className="text-sm text-muted-foreground">Description</span><p className="text-sm mt-1">{watch('description')}</p></div>}
                {watch('address') && <div className="flex justify-between"><span className="text-sm text-muted-foreground">Address</span><span className="text-sm">{watch('address')}, {watch('city')}</span></div>}
                {photos.length > 0 && <div className="flex justify-between"><span className="text-sm text-muted-foreground">Photos</span><span className="text-sm">{photos.length} photo(s)</span></div>}
              </div>
              <MapPreview lat={watch('latitude')} lng={watch('longitude')} height={150} />
            </div>
          )}

          <div className="mt-8 flex justify-between">
            {step > 1 && <button type="button" onClick={() => setStep(s => s - 1)} className="px-6 py-3 font-bold text-muted-foreground hover:text-foreground transition-colors">Back</button>}
            <button type="button" onClick={() => {
              if (step === 1 && !watch('title')) { toast.error('Title is required'); return; }
              if (step < 4) setStep(s => s + 1);
              else handleSubmit(onSubmit)();
            }}
              disabled={submitting || uploading}
              className="ml-auto bg-accent text-accent-foreground px-8 py-3 rounded-xl font-bold hover:scale-105 transition-transform disabled:opacity-50">
              {step === 4 ? (submitting ? 'Submitting...' : 'Submit Report') : 'Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportIssue;
