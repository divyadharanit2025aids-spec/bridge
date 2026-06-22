
CREATE OR REPLACE FUNCTION public.fn_notify_new_complaint()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE admin_id UUID; cit_name TEXT;
BEGIN
  IF NEW.submitted_by IS NULL THEN RETURN NEW; END IF;
  SELECT full_name INTO cit_name FROM public.profiles WHERE id = NEW.submitted_by;
  FOR admin_id IN SELECT id FROM public.profiles WHERE role = 'admin' LOOP
    INSERT INTO public.notifications (user_id, complaint_id, title, message, type)
    VALUES (admin_id, NEW.id, 'New Complaint Submitted', 'New complaint from ' || COALESCE(cit_name, 'Unknown') || ': ' || NEW.title, 'new_complaint');
  END LOOP;
  RETURN NEW;
END;
$$;
