import React from 'react';
import { Patient } from '../types';
import { MoreVertical, Trash2, User } from 'lucide-react';
import { motion } from 'motion/react';

interface PatientTableProps {
  patients: Patient[];
  onViewAll?: () => void;
  onDelete?: (id: string) => void;
  onViewDetails?: (id: string) => void;
}

export default function PatientTable({ patients, onViewAll, onDelete, onViewDetails }: PatientTableProps) {
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-gray-50 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 tracking-tight">Patients CSV</h3>
        <button 
          onClick={onViewAll}
          className="text-sm font-semibold text-blue-600 hover:text-blue-700 transition-all duration-200"
        >
          View All
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/50">
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">ID</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nom</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Prénom</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Sexe</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Age</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">IMC</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Glucose</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Risque</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {patients.map((patient, index) => (
              <motion.tr
                key={patient.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="hover:bg-gray-50/50 transition-all duration-200 group cursor-pointer"
              >
                <td className="px-6 py-4 text-sm font-semibold text-gray-900">{patient.idPatient}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.nom}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.prenom}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.sexe}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.age}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.imc}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{patient.glucose}</td>
                <td className="px-6 py-4">
                  <span className={patient.risque === 1 ? 'px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-100' : 'px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-600 border border-green-100'}>
                    {patient.risque === 1 ? 'Élevé' : 'Faible'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right relative">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === patient.id ? null : patient.id);
                    }}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  {openMenuId === patient.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-20">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewDetails?.(patient.id);
                            setOpenMenuId(null);
                          }}
                          className="w-full text-left px-4 py-2 text-sm font-bold text-blue-600 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                        >
                          <User className="w-4 h-4" />
                          Voir les détails
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete?.(patient.id);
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
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}