import React, { useState } from 'react';
import { Client, Brand, ClientStatus, Note, UserRole } from '../types';
import { BRAND_BG_COLORS, STATUS_COLORS } from '../constants';
import { Search, Filter, Plus, Phone, Calendar, MessageCircle, Bot, X, Users, LayoutGrid, List, Download, BrainCircuit, PhoneOff, Clock, FileText, Sparkles, User as UserIcon, RefreshCw } from 'lucide-react';
import { generateSalesScript, analyzeClientPotential, handleObjection, calculateWinProbability } from '../services/geminiService';

interface ClientListProps {
  clients: Client[];
  onAddClient: (client: Client) => void;
  onUpdateClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  userRole?: UserRole;
}

const ClientList: React.FC<ClientListProps> = ({ clients, onAddClient, onUpdateClient, onDeleteClient, userRole }) => {
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [filterBrand, setFilterBrand] = useState<Brand | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Modal State
  const [formData, setFormData] = useState<Partial<Client>>({});
  const [newNote, setNewNote] = useState('');
  const [activeTab, setActiveTab] = useState<0 | 1>(0);

  // AI State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProbLoading, setAiProbLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<'script' | 'analysis' | 'objection' | null>(null);
  const [objectionInput, setObjectionInput] = useState('');

  const filteredClients = clients.filter(client => {
    const matchesBrand = filterBrand === 'All' || client.brand === filterBrand;
    const matchesSearch = client.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          client.phone.includes(searchTerm) ||
                          client.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesBrand && matchesSearch;
  });

  const handleOpenModal = (client?: Client) => {
    setActiveTab(0);
    if (client) {
      setEditingClient(client);
      setFormData(client);
    } else {
      setEditingClient(null);
      setFormData({
        status: ClientStatus.NEW,
        brand: Brand.FIAT,
        probability: 20,
        notes: []
      });
    }
    setAiResponse(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setNewNote('');
    setAiResponse(null);
    setAiMode(null);
    setObjectionInput('');
  };

  const handleSave = () => {
    if (!formData.name || !formData.phone || !formData.brand) {
      alert("Por favor complete nombre, teléfono y marca.");
      return;
    }

    let currentNotes = formData.notes || [];

    if (editingClient && editingClient.status !== formData.status) {
        const statusNote: Note = {
            id: crypto.randomUUID(),
            content: `🔄 Cambio de estado: ${editingClient.status} ➡️ ${formData.status}`,
            timestamp: Date.now(),
            isSystem: true
        };
        currentNotes = [statusNote, ...currentNotes];
    }

    const clientToSave: Client = {
      id: editingClient ? editingClient.id : crypto.randomUUID(),
      name: formData.name!,
      phone: formData.phone!,
      email: formData.email || '',
      brand: formData.brand as Brand,
      modelInterest: formData.modelInterest || '',
      status: formData.status as ClientStatus,
      nextCall: formData.nextCall,
      budget: formData.budget || 0,
      probability: formData.probability || 0,
      source: formData.source || '',
      notes: currentNotes,
      createdAt: editingClient ? editingClient.createdAt : Date.now(),
      // Preserve agent info
      agentId: editingClient?.agentId || formData.agentId || '',
      agentName: editingClient?.agentName || formData.agentName || ''
    };

    if (editingClient) {
      onUpdateClient(clientToSave);
    } else {
      onAddClient(clientToSave);
    }
    handleCloseModal();
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    const note: Note = {
      id: crypto.randomUUID(),
      content: newNote,
      timestamp: Date.now(),
      isSystem: false
    };
    setFormData(prev => ({ ...prev, notes: [note, ...(prev.notes || [])] }));
    setNewNote('');
  };

  const handleNoAnswer = (client: Client, e: React.MouseEvent) => {
    e.stopPropagation();
    const note: Note = {
        id: crypto.randomUUID(),
        content: '📞 Intento de llamada: No contestó',
        timestamp: Date.now(),
        isSystem: true
    };
    const updatedClient = {
        ...client,
        notes: [note, ...client.notes]
    };
    onUpdateClient(updatedClient);
  };

  const exportToCSV = () => {
    const headers = ["ID", "Nombre", "Teléfono", "Email", "Marca", "Modelo", "Estado", "Presupuesto", "Probabilidad", "Notas", "Agente"];
    const rows = filteredClients.map(c => [
        c.id, 
        c.name.replace(/,/g, ''), 
        c.phone, 
        c.email, 
        c.brand, 
        c.modelInterest?.replace(/,/g, ' '), 
        c.status, 
        c.budget, 
        c.probability + '%',
        `"${(c.notes || []).map(n => n.content.replace(/"/g, "'")).join('; ')}"`,
        c.agentName || 'N/A'
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," + 
        [headers.join(','), ...rows.map(e => e.join(','))].join("\n");
        
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `autoplan_clientes_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAIAction = async (mode: 'script' | 'analysis' | 'objection') => {
    setAiLoading(true);
    setAiMode(mode);
    setAiResponse(null);
    
    const tempClient = { ...formData, notes: formData.notes || [], brand: formData.brand as Brand } as Client;

    let result = "";
    if (mode === 'script') {
      result = await generateSalesScript(tempClient);
    } else if (mode === 'analysis') {
      result = await analyzeClientPotential(tempClient);
    } else if (mode === 'objection') {
       if(!objectionInput) { setAiLoading(false); return; }
       result = await handleObjection(objectionInput, formData.brand as string);
    }
    setAiResponse(result);
    setAiLoading(false);
  };

  const handleAutoProbability = async () => {
      setAiProbLoading(true);
      const tempClient = { ...formData, notes: formData.notes || [], brand: formData.brand as Brand } as Client;
      const result = await calculateWinProbability(tempClient);
      
      setFormData(prev => ({ ...prev, probability: result.score }));
      
      // Add a ephemeral system note about the AI calculation
      if (result.reason) {
          const note: Note = {
              id: crypto.randomUUID(),
              content: `🤖 IA Calc: ${result.score}% - ${result.reason}`,
              timestamp: Date.now(),
              isSystem: true
          };
          setFormData(prev => ({ ...prev, notes: [note, ...(prev.notes || [])] }));
      }
      setAiProbLoading(false);
  };

  const KanbanBoard = () => {
      const columns = Object.values(ClientStatus);
      return (
          <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-220px)] snap-x snap-mandatory px-1 md:px-0">
              {columns.map(status => {
                  const columnClients = filteredClients.filter(c => c.status === status);
                  return (
                      <div key={status} className="min-w-[280px] w-[85vw] md:w-80 bg-slate-100 rounded-xl flex flex-col max-h-full snap-center shrink-0">
                          <div className={`p-3 font-semibold text-sm flex justify-between items-center border-b border-slate-200 bg-white rounded-t-xl sticky top-0 z-10`}>
                              <span className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${status === ClientStatus.CLOSED_WON ? 'bg-emerald-500' : 'bg-blue-500'}`}></span>
                                {status}
                              </span>
                              <span className="bg-slate-100 px-2 py-0.5 rounded-full text-xs text-slate-500">{columnClients.length}</span>
                          </div>
                          <div className="p-3 overflow-y-auto space-y-3 custom-scrollbar flex-1">
                              {columnClients.map(client => (
                                  <div 
                                    key={client.id} 
                                    onClick={() => handleOpenModal(client)}
                                    className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all active:scale-95 md:hover:scale-[1.02] group"
                                  >
                                      <div className="flex justify-between items-start mb-2">
                                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${BRAND_BG_COLORS[client.brand]}`}>{client.brand}</span>
                                          {userRole === 'admin' && (
                                              <span className="text-[10px] text-slate-400 bg-slate-50 px-1 rounded border border-slate-100">{client.agentName?.substring(0,8)}</span>
                                          )}
                                      </div>
                                      <h4 className="font-semibold text-slate-800 text-sm mb-1">{client.name}</h4>
                                      <p className="text-xs text-slate-500 truncate">{client.modelInterest || 'Sin modelo'}</p>
                                      {client.nextCall && (
                                          <div className={`mt-2 text-xs flex items-center gap-1 ${client.nextCall < Date.now() ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                                              <Calendar size={10} />
                                              {new Date(client.nextCall).toLocaleDateString()}
                                          </div>
                                      )}
                                  </div>
                              ))}
                          </div>
                      </div>
                  )
              })}
          </div>
      )
  };

  return (
    <div className="space-y-4 md:space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cartera de Clientes</h1>
          <p className="text-slate-500 text-sm md:text-base">Gestión de Pipeline y Contactos</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
            <button 
            onClick={exportToCSV}
            className="flex-1 sm:flex-none flex justify-center items-center gap-2 bg-white text-slate-600 border border-slate-200 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
            >
            <Download size={18} />
            <span className="inline">Exportar</span>
            </button>
            <button 
            onClick={() => handleOpenModal()}
            className="flex-1 sm:flex-none flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors shadow-sm text-sm font-medium"
            >
            <Plus size={18} />
            <span>Nuevo</span>
            </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:gap-4 justify-between bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row flex-1 gap-3 md:gap-4">
             <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                    type="text" 
                    placeholder="Buscar cliente..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
            </div>
            <div className="flex items-center gap-2">
                <Filter size={18} className="text-slate-400 shrink-0" />
                <select 
                    value={filterBrand} 
                    onChange={(e) => setFilterBrand(e.target.value as Brand | 'All')}
                    className="w-full sm:w-auto bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="All">Todas las Marcas</option>
                    {Object.values(Brand).map(b => <option key={b} value={b}>{b}</option>)}
                </select>
            </div>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-lg self-start md:self-auto w-full md:w-auto">
            <button onClick={() => setViewMode('list')} className={`flex-1 md:flex-none p-2 rounded-md transition-all flex justify-center ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}><List size={18} /></button>
            <button onClick={() => setViewMode('kanban')} className={`flex-1 md:flex-none p-2 rounded-md transition-all flex justify-center ${viewMode === 'kanban' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}><LayoutGrid size={18} /></button>
        </div>
      </div>

      {viewMode === 'kanban' ? <KanbanBoard /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-20">
            {filteredClients.map(client => (
              <div key={client.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col group relative">
                <div className={`h-1.5 w-full rounded-t-xl ${STATUS_COLORS[client.status].replace('text', 'bg').replace('100', '500').split(' ')[0]}`}></div>
                
                <div className="p-4 md:p-5 flex-1">
                  <div className="flex justify-between items-start mb-3">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded border ${BRAND_BG_COLORS[client.brand]}`}>
                      {client.brand}
                    </span>
                    <div className="flex items-center gap-2">
                        {client.probability && (
                            <div className="flex items-center gap-1 text-xs font-semibold text-slate-600" title="Probabilidad de cierre">
                                <BrainCircuit size={14} className="text-purple-500"/>
                                {client.probability}%
                            </div>
                        )}
                        {userRole === 'admin' && (
                            <div className="flex items-center gap-1 text-xs text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">
                                <UserIcon size={12}/> {client.agentName?.split(' ')[0]}
                            </div>
                        )}
                    </div>
                  </div>
                  
                  <h3 className="text-lg font-bold text-slate-900 mb-1">{client.name}</h3>
                  <p className="text-sm text-slate-500 mb-4 font-medium">{client.modelInterest || 'Interés no especificado'}</p>
                  
                  <div className="space-y-2 text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div className="flex items-center gap-2 truncate">
                      <Phone size={14} className="text-slate-400 shrink-0" />
                      <span className="truncate">{client.phone}</span>
                    </div>
                    {client.budget && client.budget > 0 && (
                        <div className="flex items-center gap-2">
                            <span className="text-slate-400 text-xs">$</span>
                            <span>Presupuesto: {client.budget.toLocaleString()}</span>
                        </div>
                    )}
                    {client.nextCall && (
                      <div className={`flex items-center gap-2 ${client.nextCall < Date.now() ? 'text-red-600 font-bold' : ''}`}>
                        <Calendar size={14} className={client.nextCall < Date.now() ? 'text-red-500' : 'text-slate-400'} />
                        <span>
                          {new Date(client.nextCall).toLocaleDateString()} {new Date(client.nextCall).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 p-3 flex gap-2">
                   <button onClick={(e) => handleNoAnswer(client, e)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Registrar: No contestó">
                        <PhoneOff size={18} />
                   </button>
                   <button onClick={() => handleOpenModal(client)} className="flex-1 text-sm font-medium text-slate-600 hover:text-blue-600 py-1.5 hover:bg-slate-50 rounded transition-colors">
                    Gestionar
                  </button>
                  <a href={`https://wa.me/${client.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="flex-1 flex justify-center items-center gap-2 text-sm font-medium text-emerald-600 hover:text-white hover:bg-emerald-500 py-1.5 rounded transition-colors border border-emerald-100">
                    <MessageCircle size={16} /> WhatsApp
                  </a>
                </div>
              </div>
            ))}
            {filteredClients.length === 0 && (
              <div className="col-span-full py-20 text-center text-slate-400 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                <Users className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <p>No se encontraron clientes.</p>
              </div>
            )}
          </div>
      )}

      {/* Responsive Full-Screen Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm transition-opacity" onClick={handleCloseModal}></div>
          <div className="relative bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-5xl md:rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row animate-in slide-in-from-bottom-5 duration-300">
            {/* Mobile Tab Switcher */}
            <div className="md:hidden flex border-b border-slate-200">
                <button onClick={() => setActiveTab(0)} className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeTab === 0 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50' : 'text-slate-500'}`}><FileText size={16} /> Datos</button>
                <button onClick={() => setActiveTab(1)} className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeTab === 1 ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500'}`}><Sparkles size={16} /> IA & Notas</button>
                <button onClick={handleCloseModal} className="px-4 text-slate-400 border-l border-slate-100"><X/></button>
            </div>
            {/* Desktop Header */}
            <div className="hidden md:flex p-6 border-b border-slate-200 bg-white items-center justify-between absolute top-0 left-0 right-0 z-20 md:w-auto md:static">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">{editingClient ? 'Ficha de Cliente' : 'Nuevo Prospecto'}</h2>
                  <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600"><X/></button>
            </div>
            
            {/* Left: Form */}
            <div className={`flex-1 flex flex-col bg-slate-50/50 overflow-hidden ${activeTab === 0 ? 'block' : 'hidden md:flex'}`}>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-4 md:space-y-6 pb-20 md:pb-6">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Datos Personales</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Nombre Completo *</label>
                            <input className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ej: Juan Pérez" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Teléfono *</label>
                            <input type="tel" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="Ej: 11 5555 6666" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Email</label>
                            <input type="email" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Origen Dato</label>
                            <select className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" value={formData.source || ''} onChange={e => setFormData({...formData, source: e.target.value})}>
                                <option value="">Seleccionar...</option>
                                <option value="Facebook">Facebook Ads</option>
                                <option value="Instagram">Instagram</option>
                                <option value="Google">Google Search</option>
                                <option value="Referido">Referido</option>
                                <option value="Salon">Salón</option>
                            </select>
                        </div>
                    </div>
                </div>
                {/* Sales Info */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Datos de Venta</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Marca *</label>
                            <select className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value as Brand})}>
                                {Object.values(Brand).map(b => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>
                         <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Modelo Interés</label>
                            <input className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={formData.modelInterest || ''} onChange={e => setFormData({...formData, modelInterest: e.target.value})} />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Estado Pipeline</label>
                            <select className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium bg-white" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as ClientStatus})}>
                                {Object.values(ClientStatus).map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-600">Presupuesto Est.</label>
                            <input type="number" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={formData.budget || ''} onChange={e => setFormData({...formData, budget: Number(e.target.value)})} placeholder="$" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                          <label>Probabilidad de Cierre</label>
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-800">{formData.probability || 0}%</span>
                        </div>
                        <div className="flex items-center gap-3">
                           <input type="range" min="0" max="100" step="10" className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600" value={formData.probability || 0} onChange={e => setFormData({...formData, probability: Number(e.target.value)})} />
                           <button 
                              onClick={handleAutoProbability} 
                              disabled={aiProbLoading}
                              title="Calcular probabilidad con IA"
                              className="p-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors"
                           >
                             {aiProbLoading ? <RefreshCw size={16} className="animate-spin" /> : <Sparkles size={16} />}
                           </button>
                        </div>
                    </div>
                </div>
                {/* Scheduling */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                     <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Seguimiento</h3>
                     <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 flex items-center gap-2"><Calendar size={14}/> Próxima Llamada</label>
                        <input type="datetime-local" className="w-full border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" value={formData.nextCall ? new Date(formData.nextCall - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16) : ''} onChange={e => { const date = new Date(e.target.value); setFormData({...formData, nextCall: date.getTime()}); }} />
                     </div>
                </div>
              </div>
              <div className="p-4 border-t border-slate-200 flex justify-between md:justify-end gap-3 bg-white md:static absolute bottom-0 left-0 right-0 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] md:shadow-none">
                {editingClient && (
                  <button onClick={() => {if(window.confirm('¿Eliminar?')) {onDeleteClient(editingClient.id); handleCloseModal();}}} className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg md:mr-auto text-sm font-medium">Eliminar</button>
                )}
                <div className="flex gap-2">
                    <button onClick={handleCloseModal} className="hidden md:block px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium text-sm">Cancelar</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-lg shadow-blue-500/30 text-sm flex-1 md:flex-none">Guardar</button>
                </div>
              </div>
            </div>

            {/* Right: Notes & AI */}
            <div className={`w-full md:w-96 bg-white border-l border-slate-200 flex flex-col h-full shadow-inner z-20 ${activeTab === 1 ? 'block h-[calc(100%-50px)]' : 'hidden md:flex'}`}>
               <div className="p-4 bg-slate-900 text-white shadow-md shrink-0">
                 <div className="flex items-center gap-2 mb-3 font-bold tracking-tight"><Bot size={18} className="text-indigo-400" /> AutoPlan AI</div>
                 <div className="grid grid-cols-2 gap-2">
                   <button onClick={() => handleAIAction('script')} disabled={aiLoading} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] py-2 px-2 rounded-lg text-center transition-colors font-medium truncate">Guión Venta</button>
                   <button onClick={() => handleAIAction('analysis')} disabled={aiLoading} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] py-2 px-2 rounded-lg text-center transition-colors font-medium truncate">Analizar Perfil</button>
                 </div>
                 <div className="mt-2"><button onClick={() => setAiMode(aiMode === 'objection' ? null : 'objection')} className={`w-full text-[11px] py-2 px-2 rounded-lg text-center transition-colors font-medium border ${aiMode === 'objection' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'}`}>Rebatir Objeción</button></div>
               </div>
               
               {/* Notes Container - Ensuring full scrolling capability */}
               <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 custom-scrollbar pb-20 md:pb-4 h-full">
                 {aiLoading && <div className="p-4 bg-white rounded-xl border border-indigo-100 shadow-sm animate-pulse"><p className="text-xs text-indigo-500 font-medium">Analizando datos del cliente...</p></div>}
                 {aiMode === 'objection' && !aiResponse && !aiLoading && (<div className="bg-white p-3 rounded-xl border border-indigo-200 shadow-sm"><p className="text-xs font-bold text-indigo-700 mb-2">¿Qué dijo el cliente?</p><textarea className="w-full text-sm p-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" rows={2} placeholder='Ej: "Es muy cara la cuota..."' value={objectionInput} onChange={e => setObjectionInput(e.target.value)} /><button onClick={() => handleAIAction('objection')} className="mt-2 w-full bg-indigo-600 text-white text-xs py-1.5 rounded hover:bg-indigo-700">Consultar a Gemini</button></div>)}
                 {aiResponse && (<div className="bg-white rounded-xl border border-indigo-200 shadow-md p-4 relative group animate-in fade-in slide-in-from-bottom-2"><div className="flex items-center gap-2 mb-2 pb-2 border-b border-indigo-50"><Bot size={14} className="text-indigo-600"/><span className="text-xs font-bold text-indigo-800 uppercase tracking-wide">{aiMode === 'script' ? 'Sugerencia de Venta' : aiMode === 'analysis' ? 'Análisis Estratégico' : 'Respuesta a Objeción'}</span></div><div className="max-h-64 overflow-y-auto custom-scrollbar pr-2"><p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{aiResponse}</p></div><button onClick={() => {setAiResponse(null); setAiMode(null)}} className="absolute top-2 right-2 text-slate-300 hover:text-slate-500"><X size={14} /></button></div>)}
                 
                 <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mt-6 mb-2 px-1"><span>Notas ({formData.notes?.length || 0})</span></div>
                 <div className="space-y-3">
                   {formData.notes?.map(note => (
                     <div key={note.id} className={`p-3 rounded-lg border text-sm relative group ${note.isSystem ? 'bg-slate-50 border-slate-100 text-slate-500 italic flex items-center gap-2' : 'bg-white border-slate-200 shadow-sm text-slate-700'}`}>
                       {note.isSystem && <div className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></div>}
                       <div className="flex-1 overflow-hidden">
                           {/* Add explicit max height and scroll for individual long notes */}
                           <p className="mb-1 leading-relaxed whitespace-pre-wrap break-words max-h-[300px] overflow-y-auto custom-scrollbar">{note.content}</p>
                           <p className="text-[10px] text-slate-400 text-right">{new Date(note.timestamp).toLocaleDateString()} {new Date(note.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                       </div>
                     </div>
                   ))}
                   {(!formData.notes || formData.notes.length === 0) && <div className="text-center py-6 text-slate-400 border border-dashed border-slate-300 rounded-lg"><p className="text-sm">No hay notas.</p></div>}
                 </div>
               </div>
               <div className="p-3 md:p-4 bg-white border-t border-slate-200 shrink-0"><div className="relative"><textarea className="w-full border border-slate-300 rounded-lg p-3 pr-10 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none shadow-inner bg-slate-50" rows={2} placeholder="Escribe una nota interna..." value={newNote} onChange={e => setNewNote(e.target.value)} onKeyDown={e => {if (e.key === 'Enter' && !e.shiftKey) {e.preventDefault(); addNote();}}} /><button onClick={addNote} className="absolute right-2 bottom-3 p-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors shadow-sm"><Plus size={16} /></button></div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientList;