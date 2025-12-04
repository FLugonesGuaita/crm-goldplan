import React, { useState } from 'react';
import { Client, Brand } from '../types';
import { ChevronLeft, ChevronRight, Phone, Clock } from 'lucide-react';
import { BRAND_BG_COLORS } from '../constants';

interface CalendarViewProps {
  clients: Client[];
}

const CalendarView: React.FC<CalendarViewProps> = ({ clients }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getDayClients = (day: number) => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const end = new Date(currentDate.getFullYear(), currentDate.getMonth(), day + 1);
    
    return clients.filter(c => 
        c.nextCall && c.nextCall >= start.getTime() && c.nextCall < end.getTime()
    ).sort((a, b) => (a.nextCall || 0) - (b.nextCall || 0));
  };

  const renderDays = () => {
    const days = [];
    // Padding for empty start days
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="h-24 md:h-32 bg-slate-50 border-r border-b border-slate-100"></div>);
    }
    
    // Actual days
    for (let day = 1; day <= daysInMonth; day++) {
      const dayClients = getDayClients(day);
      const isToday = 
        day === new Date().getDate() && 
        currentDate.getMonth() === new Date().getMonth() &&
        currentDate.getFullYear() === new Date().getFullYear();

      days.push(
        <div key={day} className={`h-24 md:h-32 border-r border-b border-slate-200 p-1 md:p-2 overflow-y-auto custom-scrollbar hover:bg-slate-50 transition-colors ${isToday ? 'bg-blue-50/30' : 'bg-white'}`}>
          <div className="flex justify-between items-center mb-1">
            <span className={`text-xs md:text-sm font-semibold h-6 w-6 md:h-7 md:w-7 flex items-center justify-center rounded-full ${isToday ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>
              {day}
            </span>
            {dayClients.length > 0 && <span className="text-[10px] md:text-xs text-slate-400 hidden sm:inline">{dayClients.length} calls</span>}
            {dayClients.length > 0 && <span className="text-[10px] text-slate-400 sm:hidden bg-slate-100 rounded-full w-5 h-5 flex items-center justify-center">{dayClients.length}</span>}
          </div>
          
          <div className="space-y-1">
            {dayClients.map(client => (
              <div key={client.id} className={`text-[10px] md:text-xs p-1 md:p-1.5 rounded border border-l-2 md:border-l-4 cursor-pointer hover:brightness-95 transition-all shadow-sm ${BRAND_BG_COLORS[client.brand]}`}>
                <div className="font-bold truncate">{client.name}</div>
                <div className="flex items-center gap-1 opacity-80">
                    <Clock size={8} className="md:w-3 md:h-3" />
                    <span className="truncate">
                        {new Date(client.nextCall!).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return days;
  };

  const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  return (
    <div className="space-y-6 h-full flex flex-col">
       <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda Comercial</h1>
          <p className="text-slate-500">Visualiza y planifica tus contactos mensuales.</p>
       </div>

       <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {/* Calendar Header */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
             <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-4">
                <div className="flex items-center gap-2">
                    <button onClick={prevMonth} className="p-1.5 hover:bg-slate-200 rounded-full transition-colors"><ChevronLeft size={20} className="text-slate-600"/></button>
                    <h2 className="text-lg font-bold text-slate-800 capitalize min-w-[150px] text-center">
                        {currentDate.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}
                    </h2>
                    <button onClick={nextMonth} className="p-1.5 hover:bg-slate-200 rounded-full transition-colors"><ChevronRight size={20} className="text-slate-600"/></button>
                </div>
             </div>
             <button 
                onClick={() => setCurrentDate(new Date())}
                className="text-sm font-medium text-blue-600 hover:text-blue-800 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50 transition-colors w-full sm:w-auto"
             >
                 Volver a Hoy
             </button>
          </div>

          {/* Wrapper for horizontal scroll on mobile */}
          <div className="flex-1 overflow-auto bg-slate-100">
             <div className="min-w-[800px] h-full flex flex-col bg-white">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                    {weekDays.map(day => (
                        <div key={day} className="py-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 flex-1">
                    {renderDays()}
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};

export default CalendarView;