import React, { useMemo } from 'react';
import { Client, ClientStatus, Brand } from '../types';
import { Users, PhoneCall, Trophy, AlertCircle, TrendingUp, Target, Calendar, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DashboardProps {
  clients: Client[];
  onClientClick: (client: Client) => void;
}

const StatCard: React.FC<{ 
    title: string; 
    value: number | string; 
    subtitle?: string;
    icon: React.ElementType; 
    color: 'blue' | 'indigo' | 'emerald' | 'red' | 'amber' | 'purple';
}> = ({ title, value, subtitle, icon: Icon, color }) => {
    
    const colors = {
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
        emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        red: 'bg-red-50 text-red-600 border-red-100',
        amber: 'bg-amber-50 text-amber-600 border-amber-100',
        purple: 'bg-purple-50 text-purple-600 border-purple-100',
    };

    return (
        <div className={`bg-white p-5 rounded-2xl shadow-sm border hover:shadow-md transition-shadow ${colors[color].split(' ')[2]}`}>
            <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${colors[color].split(' ').slice(0, 2).join(' ')}`}>
                    <Icon size={22} />
                </div>
                {subtitle && <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 text-slate-600">{subtitle}</span>}
            </div>
            <div>
                <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
                <h3 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">{value}</h3>
            </div>
        </div>
    );
};

const Dashboard: React.FC<DashboardProps> = ({ clients, onClientClick }) => {
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const callsToday = clients.filter(c => 
      c.nextCall && c.nextCall >= today.getTime() && c.nextCall < tomorrow.getTime()
    ).length;

    const overdueCalls = clients.filter(c => 
      c.nextCall && c.nextCall < Date.now() && c.status !== ClientStatus.CLOSED_WON && c.status !== ClientStatus.CLOSED_LOST
    ).length;

    const sales = clients.filter(c => c.status === ClientStatus.CLOSED_WON).length;
    
    // Calculate Pipeline Value (Estimated)
    const pipelineValue = clients.reduce((acc, client) => {
        if (client.status !== ClientStatus.CLOSED_LOST && client.status !== ClientStatus.CLOSED_WON) {
            return acc + (client.budget || 0);
        }
        return acc;
    }, 0);

    // Funnel Counts
    const funnel = {
        [ClientStatus.NEW]: clients.filter(c => c.status === ClientStatus.NEW).length,
        [ClientStatus.CONTACTED]: clients.filter(c => c.status === ClientStatus.CONTACTED).length,
        [ClientStatus.INTERESTED]: clients.filter(c => c.status === ClientStatus.INTERESTED).length,
        [ClientStatus.NEGOTIATION]: clients.filter(c => c.status === ClientStatus.NEGOTIATION).length,
        [ClientStatus.CLOSED_WON]: sales
    };

    return {
      total: clients.length,
      callsToday,
      overdueCalls,
      sales,
      pipelineValue,
      funnel
    };
  }, [clients]);

  // Upcoming calls (next 24 hours)
  const upcomingCalls = useMemo(() => {
    const now = Date.now();
    const oneDay = now + 24 * 60 * 60 * 1000;
    return clients
      .filter(c => c.nextCall && c.nextCall > now && c.nextCall < oneDay)
      .sort((a, b) => (a.nextCall || 0) - (b.nextCall || 0));
  }, [clients]);

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Panel Ejecutivo</h1>
            <p className="text-slate-500 mt-1 text-sm md:text-base">Resumen en tiempo real de tu gestión de Autoahorro.</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm self-start md:self-auto">
            <Calendar size={16} />
            <span className="capitalize">{new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard title="Total Clientes" value={stats.total} icon={Users} color="blue" />
        <StatCard title="Llamadas Hoy" value={stats.callsToday} subtitle={stats.overdueCalls > 0 ? `${stats.overdueCalls} atrasadas` : 'Al día'} icon={PhoneCall} color={stats.overdueCalls > 0 ? 'red' : 'indigo'} />
        <StatCard title="Pipeline Estimado" value={`$${stats.pipelineValue.toLocaleString()}`} icon={DollarSign} color="amber" />
        <StatCard title="Ventas Cerradas" value={stats.sales} icon={Trophy} color="emerald" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Sales Funnel */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-5 md:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="text-blue-600" size={20}/> Embudo de Ventas
                </h2>
            </div>
            
            <div className="flex-1 flex flex-col justify-center space-y-4">
                {/* Funnel Items */}
                <FunnelBar label="Nuevos Leads" count={stats.funnel[ClientStatus.NEW]} total={stats.total} color="bg-slate-300" />
                <FunnelBar label="Contactados" count={stats.funnel[ClientStatus.CONTACTED]} total={stats.total} color="bg-blue-300" />
                <FunnelBar label="Interesados" count={stats.funnel[ClientStatus.INTERESTED]} total={stats.total} color="bg-indigo-400" />
                <FunnelBar label="En Negociación" count={stats.funnel[ClientStatus.NEGOTIATION]} total={stats.total} color="bg-purple-500" />
                <FunnelBar label="Ventas Cerradas" count={stats.funnel[ClientStatus.CLOSED_WON]} total={stats.total} color="bg-emerald-500" />
            </div>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
            {/* Target Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl shadow-xl p-6 relative overflow-hidden">
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                        <Target className="text-emerald-400" />
                        <h3 className="font-bold text-lg">Objetivo Mensual</h3>
                    </div>
                    <div className="flex items-end gap-2 mb-2">
                        <span className="text-4xl font-bold">{stats.sales}</span>
                        <span className="text-slate-400 mb-1">/ 10 ventas</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-3 mb-4">
                        <div 
                        className="bg-emerald-500 h-3 rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.5)]" 
                        style={{ width: `${Math.min(100, (stats.sales / 10) * 100)}%` }}
                        ></div>
                    </div>
                    <p className="text-sm text-slate-300">
                        {stats.sales >= 10 ? '¡Objetivo cumplido! 🚀' : `Faltan ${10 - stats.sales} ventas para el objetivo.`}
                    </p>
                </div>
                {/* Decoration */}
                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-20"></div>
            </div>

            {/* Upcoming Calls Mini List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 md:p-6">
                 <h2 className="text-lg font-bold text-slate-900 mb-4">Agenda Express</h2>
                 <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {upcomingCalls.length === 0 ? (
                        <p className="text-slate-400 text-sm text-center py-4">Sin llamadas próximas.</p>
                    ) : (
                        upcomingCalls.map(client => (
                            <div 
                            key={client.id}
                            onClick={() => onClientClick(client)}
                            className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all cursor-pointer group"
                            >
                                <div className="flex justify-between items-start">
                                    <h4 className="font-semibold text-slate-800 text-sm group-hover:text-blue-700 truncate max-w-[150px]">{client.name}</h4>
                                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                                        {new Date(client.nextCall!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                    <span className="font-medium">{client.brand}</span> • {client.status}
                                </p>
                            </div>
                        ))
                    )}
                 </div>
                 <Link to="/calendar" className="block w-full text-center text-sm font-medium text-blue-600 mt-4 hover:underline">
                    Ver agenda completa
                 </Link>
            </div>
        </div>
      </div>
    </div>
  );
};

const FunnelBar = ({ label, count, total, color }: { label: string, count: number, total: number, color: string }) => {
    // Determine height based on count relative to total, but maintain visibility
    // On mobile, text alignment can be tricky.
    
    return (
        <div className="relative h-12 flex items-center mb-1 group">
            <div className="w-24 md:w-32 text-xs md:text-sm font-medium text-slate-600 shrink-0 truncate pr-2">{label}</div>
            <div className="flex-1 h-8 md:h-10 bg-slate-50 rounded-r-lg relative overflow-hidden">
                <div 
                    className={`h-full ${color} rounded-r-lg flex items-center px-3 md:px-4 transition-all duration-1000 ease-out shadow-sm group-hover:brightness-95`}
                    style={{ width: `${Math.max(10, (count / (total || 1)) * 100)}%` }} // Ensure at least 10% width for visibility
                >
                    <span className="text-white font-bold text-xs md:text-sm drop-shadow-md">{count}</span>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;