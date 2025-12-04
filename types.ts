export enum Brand {
  FIAT = 'Fiat',
  VW = 'Volkswagen',
  PEUGEOT = 'Peugeot',
}

export enum ClientStatus {
  NEW = 'Nuevo',
  CONTACTED = 'Contactado',
  INTERESTED = 'Interesado',
  NEGOTIATION = 'Negociación',
  CLOSED_WON = 'Venta Cerrada',
  CLOSED_LOST = 'Perdido',
}

export type UserRole = 'admin' | 'agent';

export interface User {
  id: string;
  name: string;
  username: string;
  password: string; // Stored locally, simple string for this demo
  role: UserRole;
  createdAt: number;
}

export interface Note {
  id: string;
  content: string;
  timestamp: number;
  isSystem?: boolean; // Flag to identify auto-generated notes
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  brand: Brand;
  modelInterest?: string;
  status: ClientStatus;
  nextCall?: number; // timestamp
  budget?: number; // Presupuesto estimado
  probability?: number; // 0-100%
  source?: string; // Facebook, Instagram, Salón, Referido
  notes: Note[];
  createdAt: number;
  
  // Multi-user fields
  agentId: string;   // ID of the user who owns this lead
  agentName?: string; // Display name for grids/exports
}

export interface DashboardStats {
  totalClients: number;
  callsToday: number;
  recentSales: number;
  byBrand: Record<Brand, number>;
}