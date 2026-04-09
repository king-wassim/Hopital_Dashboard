import { Home, Users, Calendar, BarChart2, Settings, LogOut, Activity, Download } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export const menuItems = [
  { id: 'dashboard', icon: Home, label: 'Dashboard' },
  { id: 'patients', icon: Users, label: 'Patients' },
  { id: 'appointments', icon: Calendar, label: 'Appointments' },
  { id: 'analytics', icon: BarChart2, label: 'Analytics' },
  { id: 'settings', icon: Settings, label: 'Settings' },
];

interface SidebarProps {
  onLogout: () => void;
  currentView: string;
  onViewChange: (viewId: string) => void;
  onExport: () => void;
}

export default function Sidebar({ onLogout, currentView, onViewChange, onExport }: SidebarProps) {
  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-blue-50 p-2 rounded-lg">
          <Activity className="text-blue-600 w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 leading-tight">Hôpital Chouayakh</h2>
          <p className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">Clinical Portal</p>
        </div>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {menuItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: 4 }}
            onClick={() => onViewChange(item.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
              currentView === item.id 
                ? "bg-blue-50 text-blue-600 shadow-sm" 
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            )}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </motion.button>
        ))}
      </nav>

      <div className="p-4 space-y-2">
        <button 
          onClick={onExport}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all duration-200 shadow-lg shadow-blue-100"
        >
          <Download className="w-4 h-4" />
          Export Data
        </button>
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-gray-500 hover:bg-red-50 hover:text-red-600 rounded-xl text-sm font-medium transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </div>
  );
}