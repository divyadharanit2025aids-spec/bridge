
-- TABLE: profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  role TEXT DEFAULT 'citizen' CHECK (role IN ('citizen','admin')),
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  address TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  is_blocked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: complaints
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_number TEXT UNIQUE DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  description TEXT DEFAULT '',
  category TEXT DEFAULT 'Others' CHECK (category IN ('Road','Water','Electricity','Garbage','Street Light','Drainage','Others')),
  status TEXT DEFAULT 'Submitted' CHECK (status IN ('Submitted','In Progress','Resolved','Rejected')),
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low','Medium','High','Critical')),
  photo_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
  address TEXT DEFAULT '',
  ward TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  latitude FLOAT8 DEFAULT 0,
  longitude FLOAT8 DEFAULT 0,
  submitted_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_to UUID REFERENCES public.profiles(id),
  upvotes INT4 DEFAULT 0,
  upvoted_by UUID[] DEFAULT ARRAY[]::UUID[],
  is_public BOOLEAN DEFAULT true,
  rejection_reason TEXT DEFAULT '',
  expected_resolution_date DATE,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: complaint_remarks
CREATE TABLE IF NOT EXISTS public.complaint_remarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  added_by UUID REFERENCES public.profiles(id),
  remark_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: status_history
CREATE TABLE IF NOT EXISTS public.status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  old_status TEXT DEFAULT '',
  new_status TEXT NOT NULL DEFAULT '',
  changed_by UUID REFERENCES public.profiles(id),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  type TEXT DEFAULT 'general',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: complaint_messages
CREATE TABLE IF NOT EXISTS public.complaint_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.profiles(id),
  sender_role TEXT DEFAULT 'citizen' CHECK (sender_role IN ('citizen','admin','system')),
  message TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- TABLE: complaint_updates
CREATE TABLE IF NOT EXISTS public.complaint_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  posted_by UUID REFERENCES public.profiles(id),
  update_title TEXT NOT NULL DEFAULT '',
  update_body TEXT DEFAULT '',
  update_type TEXT DEFAULT 'general' CHECK (update_type IN ('status_change','field_visit','work_started','work_completed','inspection','info_request','general')),
  attachment_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_remarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_updates ENABLE ROW LEVEL SECURITY;

-- profiles policies
CREATE POLICY "p_select" ON public.profiles FOR SELECT USING (auth.uid() = id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "p_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "p_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- complaints policies
CREATE POLICY "c_select" ON public.complaints FOR SELECT USING (submitted_by = auth.uid() OR is_public = true OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "c_insert" ON public.complaints FOR INSERT WITH CHECK (auth.uid() = submitted_by);
CREATE POLICY "c_update" ON public.complaints FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- notifications policies
CREATE POLICY "n_select" ON public.notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "n_insert" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "n_update" ON public.notifications FOR UPDATE USING (user_id = auth.uid());

-- complaint_messages policies
CREATE POLICY "m_select" ON public.complaint_messages FOR SELECT USING (sender_id = auth.uid() OR EXISTS (SELECT 1 FROM public.complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "m_insert" ON public.complaint_messages FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND sender_id = auth.uid());

-- complaint_updates policies
CREATE POLICY "cu_select" ON public.complaint_updates FOR SELECT USING (EXISTS (SELECT 1 FROM public.complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "cu_insert" ON public.complaint_updates FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- status_history policies
CREATE POLICY "sh_select" ON public.status_history FOR SELECT USING (EXISTS (SELECT 1 FROM public.complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- complaint_remarks policies
CREATE POLICY "cr_select" ON public.complaint_remarks FOR SELECT USING (EXISTS (SELECT 1 FROM public.complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "cr_insert" ON public.complaint_remarks FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- TRIGGERS

-- Auto-generate complaint number
CREATE OR REPLACE FUNCTION public.generate_complaint_number() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE yr TEXT; seq INT;
BEGIN
  yr := TO_CHAR(NOW(), 'YYYY');
  SELECT COUNT(*) + 1 INTO seq FROM public.complaints WHERE EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  NEW.complaint_number := 'CMP-' || yr || '-' || LPAD(seq::TEXT, 5, '0');
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_complaint_number BEFORE INSERT ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.generate_complaint_number();

-- Auto update timestamps
CREATE OR REPLACE FUNCTION public.fn_update_timestamp() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := NOW(); RETURN NEW; END;
$$;
CREATE TRIGGER trg_complaints_ts BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.fn_update_timestamp();
CREATE TRIGGER trg_profiles_ts BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.fn_update_timestamp();

-- Auto log status history
CREATE OR REPLACE FUNCTION public.fn_log_status() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.status_history (complaint_id, old_status, new_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
    IF NEW.status = 'Resolved' THEN
      NEW.resolved_at := NOW();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_log_status BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.fn_log_status();

-- Auto notify citizen on status change
CREATE OR REPLACE FUNCTION public.fn_notify_status() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE t TEXT; m TEXT; tp TEXT;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    CASE NEW.status
      WHEN 'In Progress' THEN t := 'Complaint Confirmed'; m := 'Complaint ' || NEW.complaint_number || ' is now In Progress.'; tp := 'complaint_confirmed';
      WHEN 'Resolved' THEN t := 'Complaint Resolved!'; m := 'Complaint ' || NEW.complaint_number || ' has been resolved!'; tp := 'resolved';
      WHEN 'Rejected' THEN t := 'Complaint Rejected'; m := 'Complaint ' || NEW.complaint_number || ' was rejected. Reason: ' || COALESCE(NEW.rejection_reason, 'N/A'); tp := 'complaint_rejected';
      ELSE t := 'Status Updated'; m := 'Complaint ' || NEW.complaint_number || ' status: ' || NEW.status; tp := 'status_update';
    END CASE;
    INSERT INTO public.notifications (user_id, complaint_id, title, message, type) VALUES (NEW.submitted_by, NEW.id, t, m, tp);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_notify_status AFTER UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.fn_notify_status();

-- Auto notify on new chat message
CREATE OR REPLACE FUNCTION public.fn_notify_chat() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE comp RECORD; recip UUID; sname TEXT;
BEGIN
  SELECT c.submitted_by, p.full_name INTO comp FROM public.complaints c JOIN public.profiles p ON p.id = NEW.sender_id WHERE c.id = NEW.complaint_id;
  sname := comp.full_name;
  IF NEW.sender_role = 'citizen' THEN
    SELECT id INTO recip FROM public.profiles WHERE role = 'admin' LIMIT 1;
  ELSE
    recip := comp.submitted_by;
  END IF;
  IF recip IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, complaint_id, title, message, type) VALUES (recip, NEW.complaint_id, 'New message from ' || sname, LEFT(NEW.message, 80), 'chat_message');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_notify_chat AFTER INSERT ON public.complaint_messages FOR EACH ROW EXECUTE FUNCTION public.fn_notify_chat();

-- Auto create profile on signup
CREATE OR REPLACE FUNCTION public.fn_create_profile() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.raw_user_meta_data->>'role', 'citizen')) ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_create_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.fn_create_profile();

-- RPC FUNCTIONS
CREATE OR REPLACE FUNCTION public.get_admin_stats() RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN (SELECT json_build_object(
    'total', (SELECT COUNT(*) FROM public.complaints),
    'submitted', (SELECT COUNT(*) FROM public.complaints WHERE status = 'Submitted'),
    'in_progress', (SELECT COUNT(*) FROM public.complaints WHERE status = 'In Progress'),
    'resolved', (SELECT COUNT(*) FROM public.complaints WHERE status = 'Resolved'),
    'rejected', (SELECT COUNT(*) FROM public.complaints WHERE status = 'Rejected'),
    'today', (SELECT COUNT(*) FROM public.complaints WHERE created_at >= CURRENT_DATE),
    'unread_chats', (SELECT COUNT(*) FROM public.complaint_messages WHERE is_read = false AND sender_role = 'citizen'),
    'avg_days', (SELECT ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 86400)::NUMERIC, 1) FROM public.complaints WHERE status = 'Resolved' AND resolved_at IS NOT NULL)
  ));
END;
$$;

CREATE OR REPLACE FUNCTION public.get_category_stats() RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN (SELECT json_agg(row_to_json(t)) FROM (SELECT category, COUNT(*)::INT as count FROM public.complaints GROUP BY category ORDER BY count DESC) t);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_daily_trend() RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN (SELECT json_agg(row_to_json(t)) FROM (SELECT TO_CHAR(d, 'Mon DD') as date, COUNT(c.id)::INT as count FROM generate_series(NOW() - INTERVAL '29 days', NOW(), '1 day'::interval) d LEFT JOIN public.complaints c ON DATE(c.created_at) = DATE(d) GROUP BY d ORDER BY d) t);
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_upvote(p_complaint_id UUID, p_user_id UUID) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE already BOOLEAN;
BEGIN
  SELECT p_user_id = ANY(upvoted_by) INTO already FROM public.complaints WHERE id = p_complaint_id;
  IF already THEN
    UPDATE public.complaints SET upvoted_by = array_remove(upvoted_by, p_user_id), upvotes = GREATEST(upvotes - 1, 0) WHERE id = p_complaint_id;
  ELSE
    UPDATE public.complaints SET upvoted_by = array_append(upvoted_by, p_user_id), upvotes = upvotes + 1 WHERE id = p_complaint_id;
  END IF;
  RETURN (SELECT json_build_object('upvoted', NOT already, 'count', upvotes) FROM public.complaints WHERE id = p_complaint_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_citizen_stats(p_user_id UUID) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN (SELECT json_build_object(
    'total', COUNT(*),
    'submitted', COUNT(*) FILTER (WHERE status = 'Submitted'),
    'in_progress', COUNT(*) FILTER (WHERE status = 'In Progress'),
    'resolved', COUNT(*) FILTER (WHERE status = 'Resolved'),
    'rejected', COUNT(*) FILTER (WHERE status = 'Rejected'))
  FROM public.complaints WHERE submitted_by = p_user_id);
END;
$$;

-- Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('complaint-photos', 'complaint-photos', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('update-attachments', 'update-attachments', true) ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Public read complaint photos" ON storage.objects FOR SELECT USING (bucket_id = 'complaint-photos');
CREATE POLICY "Auth upload complaint photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'complaint-photos' AND auth.uid() IS NOT NULL);
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Auth upload avatars" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid() IS NOT NULL);
CREATE POLICY "Auth update avatars" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid() IS NOT NULL);
CREATE POLICY "Public read update attachments" ON storage.objects FOR SELECT USING (bucket_id = 'update-attachments');
CREATE POLICY "Auth upload update attachments" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'update-attachments' AND auth.uid() IS NOT NULL);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE complaints, notifications, complaint_messages, complaint_updates;
