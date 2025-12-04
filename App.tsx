import React, { useEffect, useState } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ClientList from './components/ClientList';
import CalendarView from './components/CalendarView';
import Settings from './components/Settings';
import AdminPanel from './components/AdminPanel';
import Login from './components/Login';
import { Client, User } from './types';
import * as StorageService from './services/storageService';
import { Bell } from 'lucide-react';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [alert, setAlert] = useState<{message: string, client: Client} | null>(null);

  // Check for active session on load
  useEffect(() => {
    const session = StorageService.getCurrentUserSession();
    if (session) {
      setUser(session);
    }
  }, []);

  // Load data when user is active
  useEffect(() => {
    if (user) {
      const loaded = StorageService.getClients();
      setClients(loaded);
    }
  }, [user]);

  // Alert System Logic
  useEffect(() => {
    if (!user) return;
    
    const checkAlerts = () => {
      const now = Date.now();
      
      // Filter clients relevant to user
      const userClients = clients.filter(c => 
          user.role === 'admin' || c.agentId === user.id
      );

      const upcoming = userClients.find(c => 
        c.nextCall && 
        c.nextCall > now && 
        c.nextCall < now + 15 * 60 * 1000
      );
      
      if (upcoming) {
        setAlert({
          message: `Llamada programada en breve con ${upcoming.name}`,
          client: upcoming
        });
        setTimeout(() => setAlert(null), 10000);
      }
    };

    const interval = setInterval(checkAlerts, 60000);
    return () => clearInterval(interval);
  }, [clients, user]);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    StorageService.setCurrentUserSession(null);
    setUser(null);
  };

  const handleAddClient = (client: Client) => {
    // Force agentId to current user if not set
    if (user) {
        client.agentId = user.id;
        client.agentName = user.name;
    }
    const updated = StorageService.saveClient(client);
    setClients(updated);
  };

  const handleUpdateClient = (client: Client) => {
    const updated = StorageService.saveClient(client);
    setClients(updated);
  };

  const handleDeleteClient = (id: string) => {
    const updated = StorageService.deleteClient(id);
    setClients(updated);
  };

  const handleDataImport = (newClients: Client[]) => {
    setClients(newClients);
  };

  // Filter clients for view based on Role
  const visibleClients = user?.role === 'admin' 
      ? clients 
      : clients.filter(c => c.agentId === user?.id);

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <Layout user={user} onLogout={handleLogout}>
        {/* Global Toast Alert */}
        {alert && (
            <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-4 animate-bounce">
                <Bell className="text-yellow-400" />
                <div>
                    <h4 className="font-bold">Recordatorio</h4>
                    <p className="text-sm text-slate-300">{alert.message}</p>
                </div>
                <button onClick={() => setAlert(null)} className="ml-2 text-slate-400 hover:text-white">✕</button>
            </div>
        )}

        <Routes>
          <Route 
            path="/" 
            element={
              <Dashboard 
                clients={visibleClients} 
                onClientClick={(c) => {
                   window.location.hash = '#/clients'; 
                }}
              />
            } 
          />
          <Route 
            path="/clients" 
            element={
              <ClientList 
                clients={visibleClients} 
                onAddClient={handleAddClient}
                onUpdateClient={handleUpdateClient}
                onDeleteClient={handleDeleteClient}
                userRole={user.role}
              />
            } 
          />
          <Route 
            path="/calendar" 
            element={
              <CalendarView clients={visibleClients} />
            } 
          />
          <Route 
            path="/settings" 
            element={
              <Settings onDataUpdate={handleDataImport} />
            } 
          />
          {user.role === 'admin' && (
              <Route path="/admin" element={<AdminPanel />} />
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;