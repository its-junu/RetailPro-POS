import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  BookOpen, 
  StickyNote, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { id: 'pos', label: 'POS Terminal', icon: ShoppingCart, path: '/pos' },
  { id: 'inventory', label: 'Inventory', icon: Package, path: '/inventory' },
  { id: 'ledger', label: 'Ledger', icon: BookOpen, path: '/ledger' },
  { id: 'employees', label: 'Employees', icon: Users, path: '/employees' },
  { id: 'notes', label: 'Notes', icon: StickyNote, path: '/notes' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredNav = navItems.filter(item => user?.moduleAccess.includes(item.id));

  return (
    <div className="flex h-screen bg-bg-main selection:bg-brand selection:text-white">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isCollapsed ? 80 : 220 }}
        className="bg-bg-main border-r border-border flex flex-col z-10"
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-brand rounded-md flex items-center justify-center text-white font-bold italic shrink-0">
            A
          </div>
          {!isCollapsed && <span className="font-bold text-lg tracking-tight text-text-main">RetailPro.</span>}
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {filteredNav.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group relative text-sm font-medium",
                isActive ? "bg-bg-active text-text-main" : "text-text-muted hover:bg-bg-active hover:text-text-main"
              )}
            >
              <item.icon size={18} className="shrink-0" />
              {!isCollapsed && <span>{item.label}</span>}
              {isCollapsed && (
                <div className="absolute left-16 bg-bg-active border border-border text-text-main px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border mt-auto">
          <div className={cn("flex items-center gap-3 px-3 py-2 rounded-lg", isCollapsed && "justify-center")}>
            <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center font-bold text-xs uppercase text-white shrink-0">
              {user?.name?.[0]}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold truncate text-text-main">{user?.name}</p>
                <p className="text-[10px] text-text-dim uppercase tracking-wider">{user?.role}</p>
              </div>
            )}
          </div>
          <button 
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 mt-2 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-500/5 transition-all",
              isCollapsed && "justify-center"
            )}
          >
            <LogOut size={16} />
            {!isCollapsed && <span className="text-xs font-medium">Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col relative">
        <header className="h-16 border-b border-border flex items-center justify-between px-8 bg-bg-main/80 backdrop-blur-md transition-all duration-300">
          <div className="flex items-center gap-6">
            <div className="text-sm font-semibold text-text-muted hidden sm:block">
              Retail Branch <span className="text-text-main">#102 · Downtown</span>
            </div>
            <button 
              onClick={toggleTheme}
              className="p-2 text-text-muted hover:text-text-main hover:bg-bg-active rounded-full transition-all relative overflow-hidden group"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <motion.div
                initial={false}
                animate={{ rotate: theme === 'dark' ? 0 : 180, scale: theme === 'dark' ? 0 : 1 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <Moon size={18} />
              </motion.div>
              <motion.div
                initial={false}
                animate={{ rotate: theme === 'dark' ? -180 : 0, scale: theme === 'dark' ? 1 : 0 }}
                className="flex items-center justify-center pointer-events-none"
              >
                <Sun size={18} />
              </motion.div>
            </button>
            <div className="relative group hidden md:block">
              <input 
                type="text" 
                placeholder="Search..." 
                className="bg-bg-card border border-border rounded-md px-3 py-1.5 text-xs text-text-dim w-64 focus:outline-none focus:border-brand transition-colors"
              />
            </div>
            <button 
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1.5 text-text-muted hover:text-white hover:bg-bg-active rounded-md transition-colors"
            >
              {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8 bg-bg-main">
          <AnimatePresence mode="wait">
             <motion.div
               key={window.location.pathname}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.2 }}
             >
               {children}
             </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
