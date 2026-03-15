import { Link } from 'react-router-dom';

export const Footer = () => (
  <footer className="bg-card border-t border-border py-12">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2 font-syne font-bold text-xl">
          <span className="text-2xl">🌉</span>
          <span>CIVIC</span>
          <span className="text-accent">BRIDGE</span>
        </div>
        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <Link to="/map" className="hover:text-foreground transition-colors">Public Issues</Link>
          <Link to="/login" className="hover:text-foreground transition-colors">Login</Link>
          <Link to="/register" className="hover:text-foreground transition-colors">Register</Link>
        </div>
        <p className="text-xs text-muted-foreground">© 2025 CIVIC BRIDGE. All rights reserved.</p>
      </div>
    </div>
  </footer>
);
