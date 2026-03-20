
-- New RPC: get_status_stats
CREATE OR REPLACE FUNCTION public.get_status_stats()
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN (SELECT json_agg(row_to_json(t)) FROM (SELECT status, COUNT(*)::INT AS count FROM public.complaints GROUP BY status) t);
END;
$$;

-- New RPC: get_public_stats
CREATE OR REPLACE FUNCTION public.get_public_stats()
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN (SELECT json_build_object(
    'total_reported', (SELECT COUNT(*) FROM public.complaints),
    'resolved_this_month', (SELECT COUNT(*) FROM public.complaints WHERE status = 'Resolved' AND resolved_at >= DATE_TRUNC('month', NOW())),
    'cities_active', (SELECT COUNT(DISTINCT city) FROM public.complaints WHERE city != ''),
    'avg_resolution_days', (SELECT ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 86400)::NUMERIC, 1) FROM public.complaints WHERE status = 'Resolved' AND resolved_at IS NOT NULL)
  ));
END;
$$;

-- New RPC: mark_all_notifications_read
CREATE OR REPLACE FUNCTION public.mark_all_notifications_read(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  UPDATE public.notifications SET is_read = true WHERE user_id = p_user_id AND is_read = false;
END;
$$;

-- New RPC: get_admin_chat_list
CREATE OR REPLACE FUNCTION public.get_admin_chat_list()
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  RETURN (SELECT json_agg(row_to_json(t)) FROM (
    SELECT c.id AS complaint_id, c.complaint_number, c.title, p.full_name AS citizen_name, p.id AS citizen_id,
      m.message AS last_message, m.created_at AS last_message_at,
      COUNT(m2.id) AS unread_count
    FROM public.complaints c
    JOIN public.profiles p ON p.id = c.submitted_by
    JOIN public.complaint_messages m ON m.id = (SELECT id FROM public.complaint_messages WHERE complaint_id = c.id ORDER BY created_at DESC LIMIT 1)
    LEFT JOIN public.complaint_messages m2 ON m2.complaint_id = c.id AND m2.is_read = false AND m2.sender_role = 'citizen'
    GROUP BY c.id, c.complaint_number, c.title, p.full_name, p.id, m.message, m.created_at
    ORDER BY m.created_at DESC
  ) t);
END;
$$;

-- New trigger function: notify admin on new complaint
CREATE OR REPLACE FUNCTION public.fn_notify_new_complaint()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE admin_id UUID; cit_name TEXT;
BEGIN
  SELECT full_name INTO cit_name FROM public.profiles WHERE id = NEW.submitted_by;
  FOR admin_id IN SELECT id FROM public.profiles WHERE role = 'admin' LOOP
    INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
    VALUES (admin_id, NEW.id, 'New Complaint Submitted', 'New complaint from ' || cit_name || ': ' || NEW.title, 'new_complaint');
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_new_complaint ON public.complaints;
CREATE TRIGGER trg_notify_new_complaint AFTER INSERT ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.fn_notify_new_complaint();

-- Add missing policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'complaints' AND policyname = 'complaints_delete') THEN
    CREATE POLICY "complaints_delete" ON public.complaints FOR DELETE USING (public.is_admin());
  END IF;
END $$;

-- Grant execute
GRANT EXECUTE ON FUNCTION public.get_status_stats() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_public_stats() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_chat_list() TO authenticated;
