
-- Fix search_path on all functions
ALTER FUNCTION public.generate_complaint_number() SET search_path = public;
ALTER FUNCTION public.fn_update_timestamp() SET search_path = public;
ALTER FUNCTION public.fn_log_status() SET search_path = public;
ALTER FUNCTION public.fn_notify_status() SET search_path = public;
ALTER FUNCTION public.fn_notify_chat() SET search_path = public;
ALTER FUNCTION public.get_admin_stats() SET search_path = public;
ALTER FUNCTION public.get_category_stats() SET search_path = public;
ALTER FUNCTION public.get_daily_trend() SET search_path = public;
ALTER FUNCTION public.toggle_upvote(UUID, UUID) SET search_path = public;
ALTER FUNCTION public.get_citizen_stats(UUID) SET search_path = public;

-- Fix permissive notifications insert policy
DROP POLICY "n_insert" ON public.notifications;
CREATE POLICY "n_insert" ON public.notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
