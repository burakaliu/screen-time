import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Calendar, TrendingUp, Settings as SettingsIcon, Clock } from 'lucide-react';
import Today from './pages/Today';
import Weekly from './pages/Weekly';
import Settings from './pages/Settings';
import { cn } from './lib/utils';

const Navigation = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Today', icon: Calendar },
    { path: '/weekly', label: 'Weekly', icon: TrendingUp },
    { path: '/settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <nav className="w-64 bg-white border-r border-border h-screen flex flex-col shadow-sm">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-dark">FocusLog</h1>
        </div>
        <p className="text-xs text-muted mt-1">Browser Screen Time</p>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 p-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
            const Icon = item.icon;

            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all',
                    isActive
                      ? 'bg-primary text-white shadow-md'
                      : 'text-dark hover:bg-gray-100 hover:text-primary'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <div className="px-4 py-3 rounded-lg bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/10">
          <p className="text-xs text-muted font-medium">FocusLog v1.0.0</p>
          <p className="text-xs text-muted/70 mt-0.5">Track. Analyze. Focus.</p>
        </div>
      </div>
    </nav>
  );
};

const DashboardLayout = () => {
  return (
    <div className="flex h-screen bg-gradient-to-br from-light via-white to-light">
      <Navigation />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-8">
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/weekly" element={<Weekly />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const App = () => {
  return (
    <HashRouter>
      <DashboardLayout />
    </HashRouter>
  );
};

export default App;
