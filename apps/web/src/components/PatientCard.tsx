import React from 'react';
import { Patient } from '../types';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { MoreVertical, Trash2 } from 'lucide-react';

interface PatientCardProps {
  patient: Patient;
  onDelete?: (id: string) => void;
  onViewDetails?: (id: string) => void;
}

const PatientCard: React.FC<PatientCardProps> = ({ patient, onDelete, onViewDetails }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const initials = `${patient.prenom} ${patient.nom}`.trim().split(' ').map(n => n[0]).join('');

  const handleOpenDetails = () => {
    onViewDetails?.(patient.id);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      onClick={handleOpenDetails}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleOpenDetails();
        }
      }}
      role="button"
      tabIndex={0}
      className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 relative overflow-visible group hover:shadow-xl hover:shadow-blue-100/40 transition-all duration-300"
    >
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-50/0 via-blue-50/0 to-blue-100/0 group-hover:from-blue-50/40 group-hover:to-blue-100/30 transition-all duration-300" />
      <div className="flex justify-between items-start mb-6">
        <div className={cn(
          "w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold shadow-sm",
          patient.risque === 1 ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"
        )}>
          {initials}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-col items-end gap-1">
            <span className={cn(
              "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
              patient.risque === 1 ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
            )}>
              {patient.risque === 1 ? 'Risque élevé' : 'Faible risque'}
            </span>
            <span className={cn(
              "text-[10px] font-bold uppercase tracking-widest",
              patient.risque === 1 ? 'text-red-600' : 'text-emerald-600'
            )}>
              {patient.risque === 1 ? 'À risque' : 'Stable'}
            </span>
          </div>
          <div className="relative">
            <button 
              onClick={(event) => {
                event.stopPropagation();
                setIsMenuOpen(!isMenuOpen);
              }}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-all"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            {isMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={(event) => {
                  event.stopPropagation();
                  setIsMenuOpen(false);
                }} />
                <div
                  className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-20"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button 
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete?.(patient.id);
                      setIsMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Supprimer le patient
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{patient.prenom} {patient.nom}</h3>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{patient.idPatient}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 py-4 border-t border-gray-50 mb-4">
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Âge / Sexe</p>
          <p className="text-sm font-bold text-gray-700">{patient.age} ans, {patient.sexe}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Pedigree</p>
          <p className="text-sm font-bold text-gray-700">{patient.pedigreeDiabetes}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-[10px] font-bold">BMI</div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase">BMI</p>
            <p className="text-sm font-bold text-gray-900">{patient.imc}</p>
          </div>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center text-red-500 text-[10px] font-bold">GLU</div>
          <div>
            <p className="text-[10px] font-bold text-gray-400 uppercase">Glucose</p>
            <p className="text-sm font-bold text-gray-900">{patient.glucose} mg/dL</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default PatientCard;