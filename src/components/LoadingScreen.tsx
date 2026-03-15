import { Loader2 } from 'lucide-react';

export const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center">
      <Loader2 className="animate-spin mx-auto mb-4 text-primary" size={40} />
      <p className="text-muted-foreground font-outfit">Loading...</p>
    </div>
  </div>
);

export const LoadingSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-4">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="cb-card p-4 animate-pulse">
        <div className="h-4 bg-muted rounded w-3/4 mb-3" />
        <div className="h-3 bg-muted rounded w-1/2 mb-2" />
        <div className="h-3 bg-muted rounded w-1/3" />
      </div>
    ))}
  </div>
);

export const StatCardSkeleton = () => (
  <div className="cb-card p-6 animate-pulse">
    <div className="h-3 bg-muted rounded w-1/2 mb-3" />
    <div className="h-8 bg-muted rounded w-1/3" />
  </div>
);
