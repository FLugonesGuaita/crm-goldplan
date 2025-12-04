import React, { useState, useEffect } from 'react';
import { Key, Save, Download, Upload, AlertTriangle, FileJson, CheckCircle } from 'lucide-react';
import * as StorageService from '../services/storageService';
import { Client } from '../types';

interface SettingsProps {
  onDataUpdate: (clients: Client[]) => void;
}

const Settings: React.FC<SettingsProps> = ({ onDataUpdate }) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [importStatus, setImportStatus] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    setApiKey(StorageService.getApiKey());
  }, []);

  const handleSaveKey = () => {
    StorageService.saveApiKey(apiKey);
    setImportStatus({ msg: 'API Key guardada correctamente.', type: 'success' });
    setTimeout(() => setImportStatus(null), 3000);
  };

  const handleBackup = () => {
    const jsonString = StorageService.exportData();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `autoplan_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      try {
        const newClients = StorageService.importData(content, true); // True = Merge
        onDataUpdate(newClients);
        setImportStatus({ msg: `Importación exitosa. ${newClients.length} clientes procesados.`, type: 'success' });
      } catch (error: any) {
        setImportStatus({ msg: error.message || 'Error al importar archivo.', type: 'error' });
      }
    };
    reader.readAsText(file);
    // Reset input
    event.target.value = '';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 md:space-y-8 animate-fade-in pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Configuración</h1>
        <p className="text-slate-500">Administra tus llaves de acceso y copias de seguridad.</p>
      </div>

      {importStatus && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${importStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {importStatus.type === 'success' ? <CheckCircle size={20}/> : <AlertTriangle size={20}/>}
          <span className="text-sm">{importStatus.msg}</span>
        </div>
      )}

      {/* API Key Section */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
            <Key size={24} />
          </div>
          <div>
             <h2 className="text-lg font-bold text-slate-900">Google Gemini API Key</h2>
             <p className="text-sm text-slate-500">Necesaria para las funciones de Inteligencia Artificial.</p>
          </div>
        </div>

        <div className="space-y-3 max-w-xl">
           <label className="text-xs font-semibold text-slate-700 uppercase">Tu Clave (API Key)</label>
           <div className="flex gap-2">
             <input 
               type={showKey ? "text" : "password"}
               value={apiKey}
               onChange={(e) => setApiKey(e.target.value)}
               className="flex-1 border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none font-mono text-sm"
               placeholder="Pegar key aquí (comienza con AIza...)"
             />
             <button 
                onClick={() => setShowKey(!showKey)}
                className="px-3 py-2 text-slate-500 hover:text-slate-700 text-sm font-medium"
             >
               {showKey ? 'Ocultar' : 'Mostrar'}
             </button>
           </div>
           <p className="text-xs text-slate-400 leading-relaxed">
             La clave se guarda localmente en tu navegador. Nunca se comparte con terceros.
             <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline ml-1">
               Obtener Key gratis
             </a>
           </p>
           <button 
             onClick={handleSaveKey}
             className="w-full sm:w-auto flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium"
           >
             <Save size={18} /> Guardar Configuración
           </button>
        </div>
      </div>

      {/* Data Management Section */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
            <Save size={24} />
          </div>
          <div>
             <h2 className="text-lg font-bold text-slate-900">Gestión de Datos</h2>
             <p className="text-sm text-slate-500">Importa y exporta tu base de datos completa.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
           {/* Export */}
           <div className="border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors bg-slate-50/50 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                 <FileJson className="text-slate-500" />
                 <h3 className="font-bold text-slate-800">Copia de Seguridad</h3>
              </div>
              <p className="text-sm text-slate-500 mb-4 flex-1">Descarga un archivo JSON con todos tus clientes, notas y configuraciones para resguardar tu trabajo.</p>
              <button 
                onClick={handleBackup}
                className="w-full flex justify-center items-center gap-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-lg transition-colors text-sm font-medium shadow-sm"
              >
                <Download size={18} /> Descargar Backup
              </button>
           </div>

           {/* Import */}
           <div className="border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors bg-slate-50/50 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                 <Upload className="text-slate-500" />
                 <h3 className="font-bold text-slate-800">Restaurar / Importar</h3>
              </div>
              <p className="text-sm text-slate-500 mb-4 flex-1">Sube un archivo de backup (.json) o un archivo de Excel exportado (.csv) para restaurar tus clientes.</p>
              <label className="w-full flex justify-center items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors text-sm font-medium shadow-sm cursor-pointer">
                <Upload size={18} /> Seleccionar Archivo
                <input type="file" accept=".json,.csv" onChange={handleFileImport} className="hidden" />
              </label>
           </div>
        </div>
      </div>
      
      <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 text-amber-800 text-sm flex items-start gap-3">
          <AlertTriangle className="shrink-0 mt-0.5" size={18} />
          <p>
            <strong>Nota importante:</strong> Esta aplicación funciona 100% en tu navegador. Si borras la caché o cambias de computadora, necesitarás usar la función "Restaurar" con tu archivo de Backup para recuperar tus datos.
          </p>
      </div>

    </div>
  );
};

export default Settings;