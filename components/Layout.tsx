import React, { ReactNode } from 'react';
import { Car, LayoutDashboard, Users, CalendarDays, Menu, X, Settings as SettingsIcon, LogOut, Shield } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { User } from '../types';

interface LayoutProps {
  children: ReactNode;
  user?: User;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/clients', icon: Users, label: 'Clientes & Pipeline' },
    { to: '/calendar', icon: CalendarDays, label: 'Agenda' },
    { to: '/settings', icon: SettingsIcon, label: 'Configuración' },
  ];

  if (user?.role === 'admin') {
      navItems.push({ to: '/admin', icon: Shield, label: 'Admin Panel' });
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans text-slate-900">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 shadow-2xl flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
               <Car className="text-white w-6 h-6" />
            </div>
            <div>
                <h1 className="font-bold text-lg leading-tight tracking-tight">AutoPlan <span className="text-blue-400">Pro</span></h1>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">CRM Management</p>
            </div>
          </div>
          <button onClick={toggleSidebar} className="lg:hidden text-slate-400 hover:text-white transition-colors p-1">
            <X size={24} />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
            <p className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Menú Principal</p>
            <nav className="space-y-1">
            {navItems.map((item) => (
                <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50 translate-x-1' 
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:translate-x-1'
                    }`
                }
                >
                {({ isActive }) => (
                  <>
                    <item.icon size={20} className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'} />
                    <span className="font-medium">{item.label}</span>
                  </>
                )}
                </NavLink>
            ))}
            </nav>
        </div>

        <div className="p-6 border-t border-slate-800 bg-slate-950 mt-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md ${user?.role === 'admin' ? 'bg-indigo-600' : 'bg-gradient-to-tr from-blue-500 to-purple-500'}`}>
                    {user?.name.substring(0,2).toUpperCase() || 'AG'}
                </div>
                <div className="overflow-hidden">
                    <p className="text-sm font-medium text-white truncate w-24">{user?.name || 'Invitado'}</p>
                    <p className="text-xs text-slate-400 capitalize">{user?.role || 'Agente'}</p>
                </div>
            </div>
            <button 
                onClick={onLogout}
                title="Cerrar Sesión"
                className="text-slate-500 hover:text-red-400 transition-colors p-1"
            >
                <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50/50 relative">
        {/* Header Mobile */}
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between lg:hidden shadow-sm z-20 sticky top-0">
          <button onClick={toggleSidebar} className="text-slate-600 hover:text-slate-900 p-2 -ml-2 rounded-lg hover:bg-slate-100">
            <Menu size={24} />
          </button>
          <span className="font-bold text-slate-800 flex items-center gap-2">
            <Car size={18} className="text-blue-600"/> AutoPlan Pro
          </span>
          <div className="w-8"></div> {/* Spacer for centering */}
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto scroll-smooth">
            <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto w-full">
                {children}
            </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;