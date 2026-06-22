
-- Create security definer function
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN LANGUAGE plpgsql
SECURITY DEFINER STABLE
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION is_admin() TO authenticated, anon;

-- Fix profiles policies
DROP POLICY IF EXISTS "p_select" ON profiles;
DROP POLICY IF EXISTS "p_insert" ON profiles;
DROP POLICY IF EXISTS "p_update" ON profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON profiles;

CREATE POLICY "profiles_read" ON profiles FOR SELECT USING (auth.uid() = id OR is_admin());
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Fix complaints policies
DROP POLICY IF EXISTS "c_select" ON complaints;
DROP POLICY IF EXISTS "c_insert" ON complaints;
DROP POLICY IF EXISTS "c_update" ON complaints;

CREATE POLICY "complaints_read" ON complaints FOR SELECT USING (submitted_by = auth.uid() OR is_public = true OR is_admin());
CREATE POLICY "complaints_insert" ON complaints FOR INSERT WITH CHECK (auth.uid() = submitted_by);
CREATE POLICY "complaints_update" ON complaints FOR UPDATE USING (is_admin());

-- Fix complaint_remarks policies
DROP POLICY IF EXISTS "cr_select" ON complaint_remarks;
DROP POLICY IF EXISTS "cr_insert" ON complaint_remarks;

CREATE POLICY "remarks_read" ON complaint_remarks FOR SELECT USING (EXISTS (SELECT 1 FROM complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR is_admin());
CREATE POLICY "remarks_write" ON complaint_remarks FOR INSERT WITH CHECK (is_admin());

-- Fix status_history policies
DROP POLICY IF EXISTS "sh_select" ON status_history;

CREATE POLICY "history_read" ON status_history FOR SELECT USING (EXISTS (SELECT 1 FROM complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR is_admin());
CREATE POLICY "history_insert" ON status_history FOR INSERT WITH CHECK (true);

-- Fix notifications policies
DROP POLICY IF EXISTS "n_select" ON notifications;
DROP POLICY IF EXISTS "n_insert" ON notifications;
DROP POLICY IF EXISTS "n_update" ON notifications;

CREATE POLICY "notif_read" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notif_insert" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "notif_update" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- Fix complaint_messages policies
DROP POLICY IF EXISTS "m_select" ON complaint_messages;
DROP POLICY IF EXISTS "m_insert" ON complaint_messages;

CREATE POLICY "messages_read" ON complaint_messages FOR SELECT USING (sender_id = auth.uid() OR EXISTS (SELECT 1 FROM complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR is_admin());
CREATE POLICY "messages_insert" ON complaint_messages FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND sender_id = auth.uid());

-- Fix complaint_updates policies
DROP POLICY IF EXISTS "cu_select" ON complaint_updates;
DROP POLICY IF EXISTS "cu_insert" ON complaint_updates;

CREATE POLICY "updates_read" ON complaint_updates FOR SELECT USING (EXISTS (SELECT 1 FROM complaints WHERE id = complaint_id AND submitted_by = auth.uid()) OR is_admin());
CREATE POLICY "updates_write" ON complaint_updates FOR INSERT WITH CHECK (is_admin());
