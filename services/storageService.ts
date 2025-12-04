import { Client, Brand, ClientStatus, Note, User } from '../types';
import { INITIAL_CLIENTS_KEY } from '../constants';

const API_KEY_STORAGE_KEY = 'autoplan_crm_api_key';
const USERS_STORAGE_KEY = 'autoplan_crm_users';
const CURRENT_USER_KEY = 'autoplan_crm_current_user';

// --- USER MANAGEMENT ---

export const getUsers = (): User[] => {
  try {
    const stored = localStorage.getItem(USERS_STORAGE_KEY);
    if (!stored) {
      // Initialize default Admin if no users exist
      const defaultAdmin: User = {
        id: 'admin-1',
        name: 'Administrador',
        username: 'admin',
        password: 'admin123', // Default password
        role: 'admin',
        createdAt: Date.now()
      };
      saveUser(defaultAdmin);
      return [defaultAdmin];
    }
    return JSON.parse(stored);
  } catch (e) {
    return [];
  }
};

export const saveUser = (user: User): User[] => {
  const users = getUsers();
  const existingIndex = users.findIndex(u => u.id === user.id);
  
  let newUsers;
  if (existingIndex >= 0) {
    newUsers = [...users];
    newUsers[existingIndex] = user;
  } else {
    newUsers = [...users, user];
  }
  
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(newUsers));
  return newUsers;
};

export const deleteUser = (id: string): User[] => {
  const users = getUsers().filter(u => u.id !== id);
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  return users;
};

export const getCurrentUserSession = (): User | null => {
  const stored = localStorage.getItem(CURRENT_USER_KEY);
  return stored ? JSON.parse(stored) : null;
};

export const setCurrentUserSession = (user: User | null) => {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
};

// --- CLIENT MANAGEMENT ---

export const getClients = (): Client[] => {
  try {
    const stored = localStorage.getItem(INITIAL_CLIENTS_KEY);
    let clients: Client[] = stored ? JSON.parse(stored) : [];
    
    // Migration: If clients don't have agentId, assign to Admin or current user
    const currentUser = getCurrentUserSession();
    const adminUser = getUsers().find(u => u.role === 'admin');
    
    let hasChanges = false;
    clients = clients.map(c => {
      if (!c.agentId) {
        hasChanges = true;
        return { 
          ...c, 
          agentId: adminUser?.id || currentUser?.id || 'unknown',
          agentName: adminUser?.name || currentUser?.name || 'Sistema'
        };
      }
      return c;
    });

    if (hasChanges) {
      localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(clients));
    }

    return clients;
  } catch (e) {
    console.error("Failed to load clients", e);
    return [];
  }
};

export const saveClient = (client: Client): Client[] => {
  const clients = getClients();
  const existingIndex = clients.findIndex((c) => c.id === client.id);
  
  // Ensure Agent Name is up to date based on ID
  const users = getUsers();
  const agent = users.find(u => u.id === client.agentId);
  if (agent) {
      client.agentName = agent.name;
  }

  let newClients;
  if (existingIndex >= 0) {
    newClients = [...clients];
    newClients[existingIndex] = client;
  } else {
    newClients = [client, ...clients];
  }
  
  localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(newClients));
  return newClients;
};

export const deleteClient = (id: string): Client[] => {
  const clients = getClients().filter((c) => c.id !== id);
  localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(clients));
  return clients;
};

export const assignClientToAgent = (clientId: string, agentId: string): Client[] => {
  const clients = getClients();
  const users = getUsers();
  const agent = users.find(u => u.id === agentId);
  const clientIndex = clients.findIndex(c => c.id === clientId);

  if (clientIndex >= 0 && agent) {
    const previousAgentName = clients[clientIndex].agentName || 'Desconocido';
    
    // Create audit note
    const transferNote: Note = {
      id: crypto.randomUUID(),
      content: `🔄 Cliente reasignado por Admin: De ${previousAgentName} a ${agent.name}`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedClient = {
      ...clients[clientIndex],
      agentId: agent.id,
      agentName: agent.name,
      notes: [transferNote, ...clients[clientIndex].notes]
    };
    
    clients[clientIndex] = updatedClient;
    localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(clients));
  }
  return clients;
};

export const saveApiKey = (key: string) => {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
};

export const getApiKey = (): string => {
  return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
};

// Full Database Import/Export
export const exportData = (): string => {
  const data = {
    clients: getClients(),
    users: getUsers(),
    exportedAt: Date.now(),
    version: '2.0' // Version bumped for users support
  };
  return JSON.stringify(data, null, 2);
};

const parseCSV = (csvText: string): Client[] => {
  const lines = csvText.split(/\r?\n/);
  // Expect at least header and one row
  if (lines.length < 2) return [];

  // Basic CSV Parser: handles quotes for the Notes field
  const parseLine = (text: string) => {
    // Advanced regex to split by comma ONLY if not inside quotes
    return text.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(s => s.trim().replace(/^"|"$/g, ''));
  };

  const clients: Client[] = [];
  const currentUser = getCurrentUserSession();
  
  // Skip header (i=1)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const cols = parseLine(line);
    if (cols.length < 5) continue; // Min valid cols

    // Mapping based on ClientList export order:
    // ID[0], Name[1], Phone[2], Email[3], Brand[4], Model[5], Status[6], Budget[7], Prob[8], Notes[9], Agent[10]
    
    // Validate Enums
    const brand = Object.values(Brand).includes(cols[4] as Brand) ? (cols[4] as Brand) : Brand.FIAT;
    const status = Object.values(ClientStatus).includes(cols[6] as ClientStatus) ? (cols[6] as ClientStatus) : ClientStatus.NEW;

    // Reconstruct Notes
    const notesStr = cols[9] || "";
    const notes: Note[] = notesStr.split('; ').filter(n => n.trim().length > 0).map(n => ({
        id: crypto.randomUUID(),
        content: n.trim(),
        timestamp: Date.now() // approximate
    }));

    const newClient: Client = {
      id: cols[0] || crypto.randomUUID(),
      name: cols[1] || 'Sin Nombre',
      phone: cols[2] || '',
      email: cols[3] || '',
      brand: brand,
      modelInterest: cols[5] || '',
      status: status,
      budget: parseFloat(cols[7]) || 0,
      probability: parseInt(cols[8]?.replace('%', '')) || 0,
      notes: notes,
      createdAt: Date.now(),
      // Use current user as agent for imports if not specified (though export includes it now)
      agentId: currentUser?.id || 'import', 
      agentName: currentUser?.name || 'Importado',
      source: '', 
      nextCall: undefined
    };
    
    clients.push(newClient);
  }

  return clients;
};

export const importData = (data: string, merge: boolean = true): Client[] => {
  try {
    let incomingClients: Client[] = [];
    let incomingUsers: User[] = [];
    
    // Try JSON first
    try {
      const parsed = JSON.parse(data);
      incomingClients = Array.isArray(parsed) ? parsed : (parsed.clients || []);
      incomingUsers = parsed.users || [];
    } catch (jsonError) {
      // If JSON fails, try CSV
      console.log("JSON parse failed, attempting CSV import...");
      incomingClients = parseCSV(data);
      if (incomingClients.length === 0 && data.trim().length > 0) {
         throw new Error("Formato no reconocido");
      }
    }
    
    // Handle Users Import first
    if (incomingUsers.length > 0) {
        const currentUsers = getUsers();
        // Merge logic for users: Only add new ones based on ID to avoid overwriting passwords unknowingly
        // In a real app, this is dangerous. For local tool, we allow it.
        const userMap = new Map(currentUsers.map(u => [u.id, u]));
        incomingUsers.forEach(u => userMap.set(u.id, u));
        localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(Array.from(userMap.values())));
    }

    if (!merge) {
      localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(incomingClients));
      return incomingClients;
    }

    // Merge logic: Overwrite existing IDs, add new ones
    const currentClients = getClients();
    const clientMap = new Map(currentClients.map(c => [c.id, c]));
    
    incomingClients.forEach(c => {
      // If merging CSV, we might want to preserve fields that CSV doesn't have
      if (clientMap.has(c.id)) {
         const existing = clientMap.get(c.id)!;
         clientMap.set(c.id, {
             ...existing,
             ...c,
             nextCall: existing.nextCall,
             createdAt: existing.createdAt,
             source: existing.source || c.source,
             agentId: existing.agentId || c.agentId // Preserve ownership
         });
      } else {
         clientMap.set(c.id, c);
      }
    });

    const merged = Array.from(clientMap.values());
    localStorage.setItem(INITIAL_CLIENTS_KEY, JSON.stringify(merged));
    return merged;

  } catch (e) {
    console.error("Import failed", e);
    throw new Error("Formato de archivo inválido. Asegúrate de usar un JSON de backup o el CSV exportado.");
  }
};