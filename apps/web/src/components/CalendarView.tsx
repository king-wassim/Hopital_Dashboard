import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Appointment } from '../types';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface CalendarViewProps {
  appointments: Appointment[];
}

export default function CalendarView({ appointments }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const days = Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1);
  const padding = Array.from({ length: (firstDayOfMonth(year, month) + 6) % 7 }, (_, i) => i);

  const getAppointmentsForDay = (day: number) => {
    return appointments.filter(appt => {
      const apptDate = new Date(appt.time);
      return apptDate.getDate() === day &&
             apptDate.getMonth() === month &&
             apptDate.getFullYear() === year;
    });
  };

  const weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-white sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 capitalize">{monthName} {year}</h3>
            <p className="text-xs font-medium text-gray-400">Planning mensuel</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={prevMonth}
            className="p-2 hover:bg-gray-50 rounded-xl text-gray-400 hover:text-gray-900 transition-all border border-transparent hover:border-gray-100"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setCurrentDate(new Date())}
            className="px-4 py-2 text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
          >
            Aujourd'hui
          </button>
          <button 
            onClick={nextMonth}
            className="p-2 hover:bg-gray-50 rounded-xl text-gray-400 hover:text-gray-900 transition-all border border-transparent hover:border-gray-100"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-auto">
        <div className="grid grid-cols-7 gap-px bg-gray-100 rounded-2xl overflow-hidden border border-gray-100">
          {weekDays.map(day => (
            <div key={day} className="bg-gray-50 py-3 text-center">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{day}</span>
            </div>
          ))}
          {padding.map(i => (
            <div key={`pad-${i}`} className="bg-white h-24 md:h-32" />
          ))}
          {days.map(day => {
            const dayAppts = getAppointmentsForDay(day);
            const isToday = day === new Date().getDate() &&
                           month === new Date().getMonth() &&
                           year === new Date().getFullYear();

            return (
              <div key={day} className="bg-white h-24 md:h-32 p-2 group hover:bg-blue-50/30 transition-colors relative overflow-hidden">
                <div className="flex justify-between items-start mb-1">
                  <span className={cn(
                    "w-7 h-7 flex items-center justify-center text-xs font-bold rounded-lg transition-all",
                    isToday ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-gray-500 group-hover:text-blue-600"
                  )}>
                    {day}
                  </span>
                </div>
                <div className="space-y-1 overflow-y-auto max-h-[calc(100%-24px)] scrollbar-hide">
                  {dayAppts.map((appt) => (
                    <motion.div
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={appt.id}
                      className={cn(
                        "px-2 py-1 rounded-md text-[9px] font-bold truncate border flex items-center gap-1.5",
                        appt.type === 'Emergency' ? "bg-red-50 text-red-600 border-red-100" :
                        appt.type === 'Surgery' ? "bg-orange-50 text-orange-600 border-orange-100" :
                        appt.type === 'Consultation' ? "bg-purple-50 text-purple-600 border-purple-100" :
                        "bg-blue-50 text-blue-600 border-blue-100"
                      )}
                    >
                      <div className={cn(
                        "w-1 h-1 rounded-full shrink-0",
                        appt.type === 'Emergency' ? "bg-red-600" :
                        appt.type === 'Surgery' ? "bg-orange-600" :
                        appt.type === 'Consultation' ? "bg-purple-600" :
                        "bg-blue-600"
                      )} />
                      {appt.patientName.split(' ')[0]}
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 bg-gray-50/50 border-t border-gray-50 flex items-center gap-6 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-blue-600" />
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Checkup</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-purple-600" />
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Consultation</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-orange-600" />
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Surgery</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-red-600" />
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Emergency</span>
        </div>
      </div>
    </div>
  );
}