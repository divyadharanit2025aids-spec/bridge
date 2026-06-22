import { Database } from '@/integrations/supabase/types';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Complaint = Database['public']['Tables']['complaints']['Row'];
export type ComplaintMessage = Database['public']['Tables']['complaint_messages']['Row'];
export type ComplaintUpdate = Database['public']['Tables']['complaint_updates']['Row'];
export type ComplaintRemark = Database['public']['Tables']['complaint_remarks']['Row'];
export type StatusHistory = Database['public']['Tables']['status_history']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];

export type ComplaintStatus = 'Submitted' | 'In Progress' | 'Resolved' | 'Rejected';
export type ComplaintCategory = 'Road' | 'Water' | 'Electricity' | 'Garbage' | 'Street Light' | 'Drainage' | 'Others';
export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface AdminStats {
  total: number;
  submitted: number;
  in_progress: number;
  resolved: number;
  rejected: number;
  today: number;
  unread_chats: number;
  avg_days: number | null;
}

export interface CitizenStats {
  total: number;
  submitted: number;
  in_progress: number;
  resolved: number;
  rejected: number;
}

export interface CategoryStat {
  category: string;
  count: number;
}

export interface DailyTrend {
  date: string;
  count: number;
}
