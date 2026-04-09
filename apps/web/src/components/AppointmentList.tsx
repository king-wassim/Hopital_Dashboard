import { Appointment } from '../types';
import { Calendar, Clock, MoreHorizontal, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import React from 'react';

const typeStyles = {
  'Checkup': "bg-blue-50 text-blue-600",
  'Surgery': "bg-orange-50 text-orange-600",
  'Consultation': "bg-purple-50 text-purple-600",
  'Emergency': "bg-red-50 text-red-600",
};

const filters: Array<'All' | Appointment['type']> = ['All', 'Checkup', 'Consultation', 'Surgery', 'Emergency'];

const formatAppointmentDate = (value: string): { dayMonth: string; hour: string } => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { dayMonth: 'N/A', hour: value };
  }

  const dayMonth = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).replace('.', '').toUpperCase();

  const hour = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return { dayMonth, hour };
};

interface AppointmentListProps {
  appointments: Appointment[];
  onDelete?: (id: string) => void;
}

export default function AppointmentList({ appointments, onDelete }: AppointmentListProps) {
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [activeFilter, setActiveFilter] = React.useState<'All' | Appointment['type']>('All');

  const filteredAppointments =
    activeFilter === 'All'
      ? appointments
      : appointments.filter((appointment) => appointment.type === activeFilter);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-visible">
      <div className="p-6 border-b border-gray-50">
        <h3 className="text-lg font-bold text-gray-900 tracking-tight">Upcoming Appointments</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-colors',
                activeFilter === filter ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              )}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      <div className="p-6 space-y-4">
        {filteredAppointments.map((appointment, index) => {
          const display = formatAppointmentDate(appointment.time);
          return (
          <motion.div
            key={appointment.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center justify-between p-4 rounded-xl border border-gray-50 hover:border-blue-100 hover:bg-blue-50/10 transition-all duration-200 group cursor-pointer relative"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gray-50 flex flex-col items-center justify-center text-gray-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all duration-200">
                <Calendar className="w-4 h-4" />
                <span className="text-[10px] font-bold mt-1">{display.dayMonth}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">{appointment.patientName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-500">{display.hour}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn(
                "px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider",
                typeStyles[appointment.type]
              )}>
                {appointment.type}
              </span>
              <div className="relative">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === appointment.id ? null : appointment.id);
                  }}
                  className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                {openMenuId === appointment.id && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-20">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete?.(appointment.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full text-left px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        Supprimer
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
          );
        })}
        {filteredAppointments.length === 0 && (
          <p className="text-sm text-gray-500">Aucun rendez-vous pour ce filtre.</p>
        )}
      </div>
    </div>
  );
}