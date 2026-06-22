import { ComplaintStatus } from '@/types';
import { cn } from '@/lib/utils';

const statusStyles: Record<ComplaintStatus, string> = {
  'Submitted': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'In Progress': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'Resolved': 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  'Rejected': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

export const StatusBadge = ({ status }: { status: ComplaintStatus }) => (
  <span className={cn('px-3 py-1 rounded-full text-xs font-semibold', statusStyles[status] || 'bg-muted text-muted-foreground')}>
    {status}
  </span>
);

const priorityStyles: Record<string, string> = {
  'Low': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  'Medium': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'High': 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  'Critical': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

export const PriorityBadge = ({ priority }: { priority: string }) => (
  <span className={cn('px-3 py-1 rounded-full text-xs font-semibold', priorityStyles[priority] || 'bg-muted text-muted-foreground')}>
    {priority}
  </span>
);

export const categoryIcons: Record<string, string> = {
  'Road': '🚧',
  'Water': '💧',
  'Electricity': '⚡',
  'Garbage': '🗑️',
  'Street Light': '💡',
  'Drainage': '🌊',
  'Others': '❓',
};
