import { Brand, ClientStatus } from './types';

export const BRAND_COLORS: Record<Brand, string> = {
  [Brand.FIAT]: 'bg-red-600 text-white',
  [Brand.VW]: 'bg-blue-600 text-white',
  [Brand.PEUGEOT]: 'bg-indigo-600 text-white',
};

export const BRAND_BG_COLORS: Record<Brand, string> = {
  [Brand.FIAT]: 'bg-red-50 text-red-700 border-red-200',
  [Brand.VW]: 'bg-blue-50 text-blue-700 border-blue-200',
  [Brand.PEUGEOT]: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export const STATUS_COLORS: Record<ClientStatus, string> = {
  [ClientStatus.NEW]: 'bg-emerald-100 text-emerald-800',
  [ClientStatus.CONTACTED]: 'bg-sky-100 text-sky-800',
  [ClientStatus.INTERESTED]: 'bg-amber-100 text-amber-800',
  [ClientStatus.NEGOTIATION]: 'bg-purple-100 text-purple-800',
  [ClientStatus.CLOSED_WON]: 'bg-green-600 text-white',
  [ClientStatus.CLOSED_LOST]: 'bg-slate-200 text-slate-600',
};

export const INITIAL_CLIENTS_KEY = 'autoplan_crm_clients';