import React, { useState, useEffect } from 'react';
import { User, UserRole, Client } from '../types';
import * as StorageService from '../services/storageService';
import { Trash2, UserPlus, Shield, User as UserIcon, Save, Briefcase, Search, ArrowRightLeft, Users } from 'lucide-react';
import { STATUS_COLORS, BRAND_BG_COLORS } from '../constants';

const AdminPanel: React.FC = () => {
  // Users State
  const [users, setUsers] = useState<User[]>([]);
  const [newUser, setNewUser] = useState<{name: string, username: string, password: string, role: UserRole}>({
    name: '', username: '', password: '', role: 'agent'
  });

  // Clients State
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState('all');

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setUsers(StorageService.getUsers());
    setClients(StorageService.getClients());
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name || !newUser.username || !newUser.password) return;

    const user: User = {
      id: crypto.randomUUID(),
      name: newUser.name,
      username: newUser.username,
      password: newUser.password,
      role: newUser.role,
      createdAt: Date.now()
    };

    const updated = StorageService.saveUser(user);
    setUsers(updated);
    setNewUser({ name: '', username: '', password: '', role: 'agent' });
  };

  const handleDeleteUser = (id: string) => {
    if (window.confirm('¿Seguro que deseas eliminar este usuario? Sus clientes seguirán existiendo pero asignados a este ID.')) {
        const updated = StorageService.deleteUser(id);
        setUsers(updated);
    }
  };

  const handleReassign = (clientId: string, newAgentId: string) => {
    if (!newAgentId) return;
    const updatedClients = StorageService.assignClientToAgent(clientId, newAgentId);
    setClients(updatedClients);
  };

  // Filter clients for the list
  const filteredClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(clientSearch.toLowerCase()) || c.phone.includes(clientSearch);
    const matchesAgent = agentFilter === 'all' || c.agentId === agentFilter;
    return matchesSearch && matchesAgent;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Panel de Administración</h1>
        <p className="text-slate-500">Gestión centralizada de recursos y personal.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* === LEFT COLUMN: User Management === */}
        <div className="space-y-8">
            {/* Create User Form */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <UserPlus className="text-blue-600" size={20}/> Crear Usuario
                </h2>
                <form onSubmit={handleCreateUser} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre Completo</label>
                        <input 
                            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            value={newUser.name}
                            onChange={e => setNewUser({...newUser, name: e.target.value})}
                            placeholder="Ej: Juan Vendedor"
                            required
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-1">Usuario</label>
                            <input 
                                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                value={newUser.username}
                                onChange={e => setNewUser({...newUser, username: e.target.value})}
                                placeholder="juan.v"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-1">Contraseña</label>
                            <input 
                                type="text"
                                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                value={newUser.password}
                                onChange={e => setNewUser({...newUser, password: e.target.value})}
                                placeholder="123456"
                                required
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Rol</label>
                        <select 
                            className="w-full border border-slate-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            value={newUser.role}
                            onChange={e => setNewUser({...newUser, role: e.target.value as UserRole})}
                        >
                            <option value="agent">Agente (Vendedor)</option>
                            <option value="admin">Administrador</option>
                        </select>
                    </div>
                    <button 
                        type="submit" 
                        className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 transition-colors flex justify-center items-center gap-2 shadow-sm"
                    >
                        <Save size={16} /> Crear Usuario
                    </button>
                </form>
            </div>

            {/* User List */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
                <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Shield className="text-indigo-600" size={20}/> Usuarios del Sistema
                </h2>
                <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3 custom-scrollbar pr-2">
                    {users.map(user => (
                        <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-full ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-600' : 'bg-blue-100 text-blue-600'}`}>
                                    {user.role === 'admin' ? <Shield size={16} /> : <UserIcon size={16} />}
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-slate-800">{user.name}</h4>
                                    <p className="text-xs text-slate-500">@{user.username} • <span className="capitalize">{user.role}</span></p>
                                </div>
                            </div>
                            {user.username !== 'admin' && (
                                <button 
                                    onClick={() => handleDeleteUser(user.id)}
                                    className="text-slate-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-50"
                                    title="Eliminar usuario"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>

        {/* === RIGHT COLUMN: Client Reassignment === */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col h-[600px] lg:h-auto">
             <div className="mb-4">
                <h2 className="text-lg font-bold text-slate-800 mb-1 flex items-center gap-2">
                    <Briefcase className="text-emerald-600" size={20}/> Gestión de Cartera
                </h2>
                <p className="text-xs text-slate-500">Reasigna clientes entre vendedores.</p>
             </div>

             {/* Filters */}
             <div className="flex gap-2 mb-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                        type="text" 
                        placeholder="Buscar cliente..." 
                        value={clientSearch}
                        onChange={(e) => setClientSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <select 
                    value={agentFilter}
                    onChange={(e) => setAgentFilter(e.target.value)}
                    className="border border-slate-200 rounded-lg px-2 py-2 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[150px]"
                >
                    <option value="all">Todos los agentes</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
             </div>

             {/* Client Table */}
             <div className="flex-1 overflow-y-auto custom-scrollbar border border-slate-100 rounded-lg">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 sticky top-0 z-10">
                        <tr>
                            <th className="p-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Cliente</th>
                            <th className="p-3 text-xs font-semibold text-slate-500 uppercase tracking-wider hidden sm:table-cell">Estado</th>
                            <th className="p-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Vendedor Actual</th>
                            <th className="p-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredClients.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="p-8 text-center text-slate-400 text-sm">No se encontraron clientes.</td>
                            </tr>
                        ) : (
                            filteredClients.map(client => (
                                <tr key={client.id} className="hover:bg-slate-50 transition-colors group">
                                    <td className="p-3">
                                        <div className="font-medium text-slate-800 text-sm">{client.name}</div>
                                        <div className={`text-[10px] inline-block px-1 rounded mt-1 ${BRAND_BG_COLORS[client.brand]}`}>{client.brand}</div>
                                    </td>
                                    <td className="p-3 hidden sm:table-cell">
                                        <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${STATUS_COLORS[client.status]}`}>{client.status}</span>
                                    </td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                            <UserIcon size={14} className="text-slate-400" />
                                            <span className="truncate max-w-[100px]">{client.agentName || 'Sin asignar'}</span>
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <div className="relative group/select">
                                            <select 
                                                className="appearance-none w-full bg-white border border-slate-200 text-slate-700 text-xs rounded pl-2 pr-6 py-1.5 focus:outline-none focus:border-blue-500 cursor-pointer hover:border-blue-300 transition-colors"
                                                value=""
                                                onChange={(e) => handleReassign(client.id, e.target.value)}
                                            >
                                                <option value="" disabled>Mover a...</option>
                                                {users.filter(u => u.id !== client.agentId).map(u => (
                                                    <option key={u.id} value={u.id}>{u.name}</option>
                                                ))}
                                            </select>
                                            <ArrowRightLeft size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
             </div>
             <div className="mt-3 text-xs text-slate-400 text-right">
                Total: {filteredClients.length} clientes listados
             </div>
        </div>

      </div>
    </div>
  );
};

export default AdminPanel;