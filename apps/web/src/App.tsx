/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, FormEvent } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StatCard from './components/StatCard';
import PatientTable from './components/PatientTable';
import AppointmentList from './components/AppointmentList';
import DashboardCharts from './components/DashboardCharts';
import LoginPage from './components/LoginPage';
import CalendarView from './components/CalendarView';
import { Users, Calendar, Activity, Heart, X, LogOut, Search, Filter, ChevronLeft, ChevronRight, Upload, Bell, Trash2, User, Phone, Stethoscope } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { patients as initialPatients, appointments as initialAppointments } from './mockData';
import { Patient } from './types';
import PatientCard from './components/PatientCard';
import { cn } from './lib/utils';

const PROFILE_SETTINGS_KEY = 'hospital.profile.settings';
const NOTIFICATION_SETTINGS_KEY = 'hospital.notification.settings';
const APPOINTMENTS_KEY = 'hospital.appointments';

type ProfileSettings = {
  firstName: string;
  lastName: string;
  email: string;
};

type NotificationSettings = {
  emailNotifications: boolean;
  smsAlerts: boolean;
  appointmentReminders: boolean;
};

const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  firstName: 'Robert',
  lastName: 'Smith',
  email: 'dr.smith@healthdash.com',
};

const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  emailNotifications: true,
  smsAlerts: true,
  appointmentReminders: true,
};

const loadFromLocalStorage = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw) as T;
  } catch {
    window.localStorage.removeItem(key);
    return fallback;
  }
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const API_BASE_URL_FALLBACK = API_BASE_URL.replace('://localhost', '://127.0.0.1');
const API_ENDPOINT_HINT = (() => {
  try {
    return new URL(API_BASE_URL).host;
  } catch {
    return API_BASE_URL;
  }
})();

const withAuthToken = (init: RequestInit | undefined, token?: string): RequestInit => {
  if (!token) {
    return init ?? {};
  }

  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);

  return {
    ...(init ?? {}),
    headers,
  };
};

const apiFetch = async (path: string, init?: RequestInit, token?: string): Promise<Response> => {
  const safePath = path.startsWith('/') ? path : `/${path}`;
  const requestInit = withAuthToken(init, token);

  try {
    return await fetch(`${API_BASE_URL}${safePath}`, requestInit);
  } catch (error) {
    if (API_BASE_URL_FALLBACK !== API_BASE_URL) {
      return fetch(`${API_BASE_URL_FALLBACK}${safePath}`, requestInit);
    }

    throw error;
  }
};

const getPatientLabel = (patient: Patient) => `${patient.prenom} ${patient.nom}`.trim();
const getRiskLabel = (patient: Patient) => (patient.risque === 1 ? 'Élevé' : 'Faible');
const getRiskTone = (patient: Patient) => (patient.risque === 1 ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100');

const toPatient = (item: any): Patient => ({
  id: String(item.id ?? ''),
  idPatient: String(item.idPatient ?? item.id ?? ''),
  nom: String(item.nom ?? ''),
  prenom: String(item.prenom ?? ''),
  age: Number(item.age ?? 0),
  sexe: (item.sexe ?? 'Autre') as Patient['sexe'],
  imc: Number(item.imc ?? 0),
  glucose: Number(item.glucose ?? 0),
  tensionArterielle: Number(item.tensionArterielle ?? 0),
  grossesses: Number(item.grossesses ?? 0),
  epaisseurPeau: Number(item.epaisseurPeau ?? 0),
  insuline: Number(item.insuline ?? 0),
  pedigreeDiabetes: Number(item.pedigreeDiabetes ?? 0),
  risque: Number(item.risque ?? 0) as 0 | 1,
});

export default function App() {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [appointments, setAppointments] = useState(() =>
    loadFromLocalStorage<typeof initialAppointments>(APPOINTMENTS_KEY, initialAppointments),
  );
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isNewPatientModalOpen, setIsNewPatientModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [isNewAppointmentModalOpen, setIsNewAppointmentModalOpen] = useState(false);
  const [isDeletePatientModalOpen, setIsDeletePatientModalOpen] = useState(false);
  const [isDeleteAppointmentModalOpen, setIsDeleteAppointmentModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, name: string } | null>(null);
  const [profileSettings, setProfileSettings] = useState<ProfileSettings>(() =>
    loadFromLocalStorage<ProfileSettings>(PROFILE_SETTINGS_KEY, DEFAULT_PROFILE_SETTINGS),
  );
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() =>
    loadFromLocalStorage<NotificationSettings>(NOTIFICATION_SETTINGS_KEY, DEFAULT_NOTIFICATION_SETTINGS),
  );
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.localStorage.setItem(PROFILE_SETTINGS_KEY, JSON.stringify(profileSettings));
  }, [profileSettings]);

  useEffect(() => {
    window.localStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  useEffect(() => {
    window.localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    if (!isAuthenticated || !authToken) {
      return;
    }

    const loadPatients = async () => {
      try {
        const response = await apiFetch('/patients', undefined, authToken);
        if (!response.ok) {
          throw new Error(`Impossible de charger les patients: ${response.status}`);
        }

        const data = (await response.json()) as unknown[];
        if (Array.isArray(data)) {
          setPatients(data.map(toPatient));
        }
      } catch (error) {
        console.error('Chargement des patients depuis l API indisponible, fallback local.', error);
      }
    };

    void loadPatients();
  }, [isAuthenticated, authToken]);

  useEffect(() => {
    if (!feedbackMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFeedbackMessage(null);
    }, 3500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [feedbackMessage]);

  useEffect(() => {
    if (!selectedPatientId) {
      return;
    }

    const stillExists = patients.some((patient) => patient.id === selectedPatientId);
    if (!stillExists) {
      setSelectedPatientId(null);
    }
  }, [patients, selectedPatientId]);

  const [newApptPatientQuery, setNewApptPatientQuery] = useState('');
  const [newApptDate, setNewApptDate] = useState('');
  const [newApptTime, setNewApptTime] = useState('');
  const [newApptType, setNewApptType] = useState<'Checkup' | 'Surgery' | 'Consultation' | 'Emergency'>('Checkup');

  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('Tous');
  const [ageFilter, setAgeFilter] = useState('Tous');
  const [patientsPage, setPatientsPage] = useState(1);

  const PATIENTS_PER_PAGE = 9;

  const resetFilters = () => {
    setSearchQuery('');
    setGenderFilter('Tous');
    setAgeFilter('Tous');
  };

  useEffect(() => {
    if (newApptPatientQuery || patients.length === 0) {
      return;
    }

    setNewApptPatientQuery(getPatientLabel(patients[0]));
  }, [patients, newApptPatientQuery]);

  const filteredPatients = patients.filter(p => {
    const searchValue = searchQuery.toLowerCase();
    const matchesSearch = getPatientLabel(p).toLowerCase().includes(searchValue) ||
                          p.idPatient.toLowerCase().includes(searchValue);

    const matchesGender = genderFilter === 'Tous' ||
                          p.sexe === genderFilter;

    let matchesAge = true;
    if (ageFilter !== 'Tous') {
      const age = p.age;
      if (ageFilter === '0-18') matchesAge = age <= 18;
      else if (ageFilter === '19-35') matchesAge = age >= 19 && age <= 35;
      else if (ageFilter === '36-50') matchesAge = age >= 36 && age <= 50;
      else if (ageFilter === '51-70') matchesAge = age >= 51 && age <= 70;
      else if (ageFilter === '70+') matchesAge = age > 70;
    }

    return matchesSearch && matchesGender && matchesAge;
  });

  useEffect(() => {
    setPatientsPage(1);
  }, [searchQuery, genderFilter, ageFilter]);

  const totalPatientsPages = Math.max(1, Math.ceil(filteredPatients.length / PATIENTS_PER_PAGE));
  const safePatientsPage = Math.min(patientsPage, totalPatientsPages);
  const paginatedPatients = filteredPatients.slice(
    (safePatientsPage - 1) * PATIENTS_PER_PAGE,
    safePatientsPage * PATIENTS_PER_PAGE,
  );
  const pageStart = filteredPatients.length === 0 ? 0 : (safePatientsPage - 1) * PATIENTS_PER_PAGE + 1;
  const pageEnd = Math.min(safePatientsPage * PATIENTS_PER_PAGE, filteredPatients.length);
  const paginationItems: Array<number | 'ellipsis'> = (() => {
    if (totalPatientsPages <= 7) {
      return Array.from({ length: totalPatientsPages }, (_, index) => index + 1);
    }

    const items: Array<number | 'ellipsis'> = [1];
    const windowStart = Math.max(2, safePatientsPage - 1);
    const windowEnd = Math.min(totalPatientsPages - 1, safePatientsPage + 1);

    if (windowStart > 2) {
      items.push('ellipsis');
    }

    for (let page = windowStart; page <= windowEnd; page += 1) {
      items.push(page);
    }

    if (windowEnd < totalPatientsPages - 1) {
      items.push('ellipsis');
    }

    items.push(totalPatientsPages);
    return items;
  })();

  useEffect(() => {
    setPatientsPage((prev) => Math.min(prev, totalPatientsPages));
  }, [totalPatientsPages]);

  const handleAddPatient = async (newPatient: Omit<Patient, 'id'>) => {
    if (!authToken) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    const response = await apiFetch('/patients', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(newPatient),
    }, authToken);

    if (!response.ok) {
      let message = 'Echec de creation du patient';
      try {
        const errorPayload = (await response.json()) as { message?: string | string[] };
        if (Array.isArray(errorPayload.message)) {
          message = errorPayload.message.join(', ');
        } else if (errorPayload.message) {
          message = errorPayload.message;
        }
      } catch {
        const raw = await response.text();
        if (raw) {
          message = raw;
        }
      }

      throw new Error(message);
    }

    const created = toPatient(await response.json());
    setPatients((prev) => [created, ...prev]);
    setFeedbackMessage({ type: 'success', text: 'Patient enregistre dans la base de donnees.' });
    setIsNewPatientModalOpen(false);
  };

  const handleAddAppointment = (e: FormEvent) => {
    e.preventDefault();
    const rawPatientInput = newApptPatientQuery.trim();
    const normalizedQuery = rawPatientInput.toLowerCase();
    if (!normalizedQuery) {
      setFeedbackMessage({ type: 'error', text: 'Veuillez saisir un patient.' });
      return;
    }

    const selectedPatient =
      patients.find((p) => p.id.toLowerCase() === normalizedQuery) ??
      patients.find((p) => p.idPatient.toLowerCase() === normalizedQuery) ??
      patients.find((p) => getPatientLabel(p).toLowerCase() === normalizedQuery) ??
      patients.find((p) =>
        getPatientLabel(p).toLowerCase().includes(normalizedQuery) || p.idPatient.toLowerCase().includes(normalizedQuery),
      );

    const appointmentDate = new Date(`${newApptDate}T${newApptTime}`);
    if (Number.isNaN(appointmentDate.getTime())) {
      setFeedbackMessage({ type: 'error', text: 'Date ou heure du rendez-vous invalide.' });
      return;
    }

    const newAppointment = {
      id: `APT_${String(appointments.length + 1).padStart(4, '0')}`,
      patientId: selectedPatient?.id ?? `MANUAL_${Date.now()}`,
      patientName: selectedPatient ? getPatientLabel(selectedPatient) : rawPatientInput,
      time: appointmentDate.toISOString(),
      type: newApptType,
      status: 'Confirmed' as const,
    };

    setAppointments((prev) =>
      [...prev, newAppointment].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime()),
    );
    setIsNewAppointmentModalOpen(false);
    setNewApptPatientQuery('');
    setNewApptDate('');
    setNewApptTime('');
  };

  const confirmDeletePatient = (id: string) => {
    const patient = patients.find(p => p.id === id);
    if (patient) {
      setItemToDelete({ id: patient.id, name: getPatientLabel(patient) });
      setIsDeletePatientModalOpen(true);
    }
  };

  const handleDeletePatient = async () => {
    if (!itemToDelete) {
      return;
    }

    if (!authToken) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    const response = await apiFetch(`/patients/${itemToDelete.id}`, {
      method: 'DELETE',
    }, authToken);

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || 'Echec de suppression du patient');
    }

    setPatients((prev) => prev.filter((p) => p.id !== itemToDelete.id));
    setIsDeletePatientModalOpen(false);
    setFeedbackMessage({ type: 'success', text: 'Patient supprime de la base de donnees.' });
    setItemToDelete(null);
  };

  const confirmDeleteAppointment = (id: string) => {
    const appt = appointments.find(a => a.id === id);
    if (appt) {
      setItemToDelete({ id: appt.id, name: `Rendez-vous de ${appt.patientName}` });
      setIsDeleteAppointmentModalOpen(true);
    }
  };

  const handleDeleteAppointment = () => {
    if (itemToDelete) {
      setAppointments(appointments.filter(a => a.id !== itemToDelete.id));
      setIsDeleteAppointmentModalOpen(false);
      setItemToDelete(null);
    }
  };

  const selectedPatient = selectedPatientId ? patients.find((patient) => patient.id === selectedPatientId) ?? null : null;

  const openPatientDetails = (id: string) => {
    setSelectedPatientId(id);
  };

  const saveSettings = () => {
    setFeedbackMessage({ type: 'success', text: 'Parametres sauvegardes avec succes.' });
  };

  const exportData = () => {
    const headers = ['ID_Patient', 'Nom', 'Prenom', 'Age', 'Sexe', 'IMC', 'Glucose', 'Tension_arterielle', 'Grossesses', 'Epaisseur_peau', 'Insuline', 'Pedigree_Diabetes', 'Risque'];
    const csvContent = [
      headers.join(','),
      ...patients.map(p => [
        p.idPatient,
        `"${p.nom}"`,
        `"${p.prenom}"`,
        p.age,
        p.sexe,
        p.imc,
        p.glucose,
        p.tensionArterielle,
        p.grossesses,
        p.epaisseurPeau,
        p.insuline,
        p.pedigreeDiabetes,
        p.risque
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `patients_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCsv = async (file: File) => {
    if (!authToken) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await apiFetch('/patients/import-csv', {
      method: 'POST',
      body: formData,
    }, authToken);

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || 'Echec import CSV');
    }

    const result = (await response.json()) as { imported: number; updated: number; total: number };

    const refresh = await apiFetch('/patients', undefined, authToken);
    if (refresh.ok) {
      const data = (await refresh.json()) as unknown[];
      if (Array.isArray(data)) {
        setPatients(data.map(toPatient));
      }
    }

    setFeedbackMessage({
      type: 'success',
      text: `Import CSV termine: ${result.imported} ajoutes, ${result.updated} mis a jour.`,
    });
  };

  const handleLogin = async (payload: { email: string; hospitalId: string; password: string }) => {
    const response = await apiFetch('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let message = 'Authentification refusée';
      try {
        const errorPayload = (await response.json()) as { message?: string | string[] };
        if (Array.isArray(errorPayload.message)) {
          message = errorPayload.message.join(', ');
        } else if (errorPayload.message) {
          message = errorPayload.message;
        }
      } catch {
        const raw = await response.text();
        if (raw) {
          message = raw;
        }
      }

      throw new Error(message);
    }

    const data = (await response.json()) as {
      accessToken: string;
      user: {
        email: string;
        hospitalId: string;
        role: string;
      };
    };

    setAuthToken(data.accessToken);
    setIsAuthenticated(true);
    setCurrentView('dashboard');
  };

  if (!isAuthenticated) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="space-y-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              <StatCard
                title="Total Patients"
                value={patients.length.toLocaleString()}
                change="+12.5%"
                trend="up"
                icon={<Users className="w-6 h-6" />}
              />
              <StatCard
                title="High Risk"
                value={patients.filter(p => p.risque === 1).length}
                change="+8.2%"
                trend="up"
                icon={<Calendar className="w-6 h-6" />}
              />
              <StatCard
                title="Avg. IMC"
                value={(patients.reduce((sum, patient) => sum + patient.imc, 0) / Math.max(patients.length, 1)).toFixed(1)}
                change="-2.4%"
                trend="down"
                icon={<Heart className="w-6 h-6" />}
              />
              <StatCard
                title="Avg. Glucose"
                value={(patients.reduce((sum, patient) => sum + patient.glucose, 0) / Math.max(patients.length, 1)).toFixed(0)}
                change="+4.1%"
                trend="up"
                icon={<Activity className="w-6 h-6" />}
              />
            </div>

            <DashboardCharts />

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
              <div className="xl:col-span-2">
                <PatientTable
                  patients={patients.slice(0, 6)}
                  onViewAll={() => setCurrentView('patients')}
                  onDelete={confirmDeletePatient}
                  onViewDetails={openPatientDetails}
                />
              </div>
              <div className="xl:col-span-1">
                <AppointmentList
                  appointments={appointments}
                  onDelete={confirmDeleteAppointment}
                />
              </div>
            </div>
          </div>
        );
      case 'patients':
        return (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{filteredPatients.length.toLocaleString()} Patients Affichés</h2>
                <p className="text-gray-500 mt-1">Gestion et suivi en temps réel du répertoire clinique.</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => csvInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all duration-200"
                >
                  <Upload className="w-4 h-4" />
                  Importer CSV
                </button>
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) {
                      return;
                    }

                    try {
                      await handleImportCsv(file);
                    } catch (error) {
                      console.error('Import CSV echoue', error);
                      const detail = error instanceof Error ? error.message : '';
                      const fallbackMessage = `Impossible d importer le CSV. Verifiez le format et que l API tourne sur ${API_ENDPOINT_HINT}.`;
                      const fullMessage = detail ? `${fallbackMessage}\n\nDetail: ${detail}` : fallbackMessage;
                      setFeedbackMessage({ type: 'error', text: detail ? `Import CSV impossible: ${detail}` : 'Import CSV impossible.' });
                      alert(fullMessage);
                    } finally {
                      e.currentTarget.value = '';
                    }
                  }}
                />
                <button
                  onClick={() => setIsNewPatientModalOpen(true)}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 rounded-xl text-sm font-bold text-white hover:bg-blue-700 transition-all duration-200 shadow-lg shadow-blue-100"
                >
                  <Users className="w-4 h-4" />
                  Add Patient
                </button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row items-center gap-4">
              <div className="flex-1 w-full relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-600 transition-colors" />
                <input
                  type="text"
                  placeholder="Rechercher par nom, ID ou pathologie..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-50 border-none rounded-2xl py-4 pl-12 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
              <div className="flex items-center gap-3 w-full lg:w-auto">
                <div className="bg-gray-50 rounded-2xl px-4 py-3 flex items-center gap-2 min-w-[140px]">
                  <span className="text-xs font-bold text-gray-400 uppercase">Sexe:</span>
                  <select
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value)}
                    className="bg-transparent text-sm font-bold text-gray-700 outline-none cursor-pointer"
                  >
                    <option>Tous</option>
                    <option>Homme</option>
                    <option>Femme</option>
                  </select>
                </div>
                <div className="bg-gray-50 rounded-2xl px-4 py-3 flex items-center gap-2 min-w-[140px]">
                  <span className="text-xs font-bold text-gray-400 uppercase">Âge:</span>
                  <select
                    value={ageFilter}
                    onChange={(e) => setAgeFilter(e.target.value)}
                    className="bg-transparent text-sm font-bold text-gray-700 outline-none cursor-pointer"
                  >
                    <option>Tous</option>
                    <option>0-18</option>
                    <option>19-35</option>
                    <option>36-50</option>
                    <option>51-70</option>
                    <option>70+</option>
                  </select>
                </div>
                <button
                  onClick={resetFilters}
                  className="p-4 bg-gray-50 text-gray-500 rounded-2xl hover:bg-gray-100 transition-all"
                  title="Réinitialiser les filtres"
                >
                  <Filter className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {paginatedPatients.map(patient => (
                <PatientCard
                  key={patient.id}
                  patient={patient}
                  onDelete={confirmDeletePatient}
                  onViewDetails={openPatientDetails}
                />
              ))}
            </div>

            <div className="flex flex-col gap-4 pt-8 border-t border-gray-100 md:flex-row md:items-center md:justify-between">
              <p className="text-sm font-medium text-gray-500">Affichage de {pageStart} - {pageEnd} sur {filteredPatients.length} patients</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setPatientsPage((prev) => Math.max(prev - 1, 1))}
                  disabled={safePatientsPage === 1}
                  className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all disabled:opacity-40 disabled:hover:text-gray-400 disabled:hover:bg-transparent"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                {paginationItems.map((item, index) => (
                  item === 'ellipsis' ? (
                    <span key={`ellipsis-${index}`} className="w-10 text-center text-sm font-bold text-gray-300">...</span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => setPatientsPage(item)}
                      className={cn(
                        "w-10 h-10 rounded-lg text-sm font-bold transition-all",
                        item === safePatientsPage ? "bg-blue-600 text-white shadow-lg shadow-blue-100" : "text-gray-500 hover:bg-gray-100"
                      )}
                    >
                      {item}
                    </button>
                  )
                ))}
                <button
                  onClick={() => setPatientsPage((prev) => Math.min(prev + 1, totalPatientsPages))}
                  disabled={safePatientsPage === totalPatientsPages}
                  className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all disabled:opacity-40 disabled:hover:text-gray-400 disabled:hover:bg-transparent"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        );
      case 'appointments':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Appointments Schedule</h2>
              <button
                onClick={() => setIsNewAppointmentModalOpen(true)}
                className="px-4 py-2 bg-blue-600 rounded-xl text-sm font-semibold text-white hover:bg-blue-700 transition-all duration-200"
              >
                + New Appointment
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <CalendarView appointments={appointments} />
              </div>
              <div>
                <AppointmentList
                  appointments={appointments}
                  onDelete={confirmDeleteAppointment}
                />
              </div>
            </div>
          </div>
        );
      case 'analytics':
        return (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900">Health Analytics</h2>
            <DashboardCharts />
          </div>
        );
      case 'settings':
        return (
          <div className="max-w-2xl space-y-8">
            <h2 className="text-2xl font-bold text-gray-900">System Settings</h2>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-50 flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-gray-900">Profile Information</h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">First Name</label>
                    <input
                      value={profileSettings.firstName}
                      onChange={(e) => setProfileSettings((prev) => ({ ...prev, firstName: e.target.value }))}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Last Name</label>
                    <input
                      value={profileSettings.lastName}
                      onChange={(e) => setProfileSettings((prev) => ({ ...prev, lastName: e.target.value }))}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email Address</label>
                  <input
                    value={profileSettings.email}
                    onChange={(e) => setProfileSettings((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none"
                  />
                </div>
                <button
                  onClick={saveSettings}
                  className="px-4 py-2 bg-blue-600 rounded-xl text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                >
                  Save Profile
                </button>
              </div>
            </div>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-50 flex items-center gap-3">
                <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-gray-900">Notifications</h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Email Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotificationSettings((prev) => ({ ...prev, emailNotifications: !prev.emailNotifications }))}
                    className={cn(
                      'w-10 h-5 rounded-full relative transition-colors',
                      notificationSettings.emailNotifications ? 'bg-blue-600' : 'bg-gray-300',
                    )}
                  >
                    <div
                      className={cn(
                        'absolute top-1 w-3 h-3 bg-white rounded-full transition-all',
                        notificationSettings.emailNotifications ? 'right-1' : 'left-1',
                      )}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">SMS Alerts</span>
                  <button
                    type="button"
                    onClick={() => setNotificationSettings((prev) => ({ ...prev, smsAlerts: !prev.smsAlerts }))}
                    className={cn(
                      'w-10 h-5 rounded-full relative transition-colors',
                      notificationSettings.smsAlerts ? 'bg-blue-600' : 'bg-gray-300',
                    )}
                  >
                    <div
                      className={cn(
                        'absolute top-1 w-3 h-3 bg-white rounded-full transition-all',
                        notificationSettings.smsAlerts ? 'right-1' : 'left-1',
                      )}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Appointment Reminders</span>
                  <button
                    type="button"
                    onClick={() => setNotificationSettings((prev) => ({ ...prev, appointmentReminders: !prev.appointmentReminders }))}
                    className={cn(
                      'w-10 h-5 rounded-full relative transition-colors',
                      notificationSettings.appointmentReminders ? 'bg-blue-600' : 'bg-gray-300',
                    )}
                  >
                    <div
                      className={cn(
                        'absolute top-1 w-3 h-3 bg-white rounded-full transition-all',
                        notificationSettings.appointmentReminders ? 'right-1' : 'left-1',
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50/50 font-sans">
      <Sidebar
        onLogout={() => setIsLogoutModalOpen(true)}
        currentView={currentView}
        onViewChange={setCurrentView}
        onExport={exportData}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onNotificationsClick={() => setIsNotificationsOpen(true)}
          onHelpClick={() => setIsHelpOpen(true)}
        />

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <AnimatePresence>
            {feedbackMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={cn(
                  'fixed right-6 top-6 z-[70] rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg',
                  feedbackMessage.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-700',
                )}
              >
                {feedbackMessage.text}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h1 className="text-3xl font-bold text-gray-900 tracking-tight capitalize">{currentView === 'dashboard' ? 'Overview' : currentView}</h1>
              <p className="text-gray-500 mt-1">Welcome back, Dr. Martin. Here's what's happening today.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={exportData}
                className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all duration-200"
              >
                Export Data
              </button>
              <button
                onClick={() => setIsNewPatientModalOpen(true)}
                className="px-4 py-2 bg-blue-600 rounded-xl text-sm font-semibold text-white hover:bg-blue-700 shadow-sm shadow-blue-200 transition-all duration-200"
              >
                + New Patient
              </button>
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {isNotificationsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNotificationsOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-sm overflow-hidden"
            >
              <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900">Notifications</h3>
                <button onClick={() => setIsNotificationsOpen(false)} className="p-2 hover:bg-gray-50 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-8 h-8" />
                </div>
                <p className="text-gray-900 font-bold">Aucune nouvelle notification</p>
                <p className="text-sm text-gray-500 mt-1">Vous êtes à jour !</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedPatient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPatientId(null)}
              className="absolute inset-0 bg-gray-900/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 22 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-3xl overflow-hidden"
            >
              <div className="px-8 py-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-white flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-blue-600">Fiche patient</p>
                  <h3 className="text-3xl font-black tracking-tight text-gray-900 mt-1">{selectedPatient.prenom} {selectedPatient.nom}</h3>
                  <p className="text-sm text-gray-500 mt-1">ID: {selectedPatient.idPatient} - {selectedPatient.age} ans - {selectedPatient.sexe}</p>
                </div>
                <button
                  onClick={() => setSelectedPatientId(null)}
                  className="p-2 hover:bg-white rounded-xl transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-5">
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-gray-500 mb-4">Indicateurs métaboliques</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">IMC</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.imc}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Glucose</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.glucose} mg/dL</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Tension artérielle</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.tensionArterielle}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-5">
                  <p className="text-xs font-black uppercase tracking-[0.14em] text-gray-500 mb-4">Profil clinique</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Grossesses</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.grossesses}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Epaisseur peau</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.epaisseurPeau}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Insuline</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.insuline}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Pedigree diabète</span>
                      <span className="text-base font-bold text-gray-900">{selectedPatient.pedigreeDiabetes}</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 rounded-2xl border border-gray-100 bg-white p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.14em] text-gray-500 mb-1">Niveau de risque estimé</p>
                    <p className="text-sm text-gray-500">Calculé par le modèle IA selon les facteurs cliniques saisis.</p>
                  </div>
                  <span className={cn(
                    'px-4 py-2 rounded-xl text-sm font-extrabold uppercase tracking-wider border',
                    selectedPatient.risque === 1 ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100',
                  )}>
                    {selectedPatient.risque === 1 ? 'Risque élevé' : 'Faible risque'}
                  </span>
                </div>
              </div>

              <div className="px-8 py-4 border-t border-gray-100 bg-gray-50/70 flex justify-end">
                <button
                  onClick={() => setSelectedPatientId(null)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isHelpOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHelpOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md overflow-hidden"
            >
              <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900">Centre d'aide</h3>
                <button onClick={() => setIsHelpOpen(false)} className="p-2 hover:bg-gray-50 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="p-4 bg-blue-50 rounded-2xl">
                  <h4 className="font-bold text-blue-900 mb-1">Besoin d'assistance ?</h4>
                  <p className="text-sm text-blue-700">Notre équipe de support est disponible 24/7 pour vous aider avec le portail clinique.</p>
                </div>
                <div className="space-y-2">
                  <button className="w-full text-left p-4 hover:bg-gray-50 rounded-2xl transition-colors border border-gray-100 flex items-center justify-between group">
                    <span className="text-sm font-bold text-gray-700">Guide d'utilisation</span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                  </button>
                  <button className="w-full text-left p-4 hover:bg-gray-50 rounded-2xl transition-colors border border-gray-100 flex items-center justify-between group">
                    <span className="text-sm font-bold text-gray-700">Contacter le support technique</span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isNewAppointmentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNewAppointmentModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-900">Nouveau Rendez-vous</h3>
                <button onClick={() => setIsNewAppointmentModalOpen(false)} className="p-2 hover:bg-gray-50 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <form className="p-6 space-y-6" onSubmit={handleAddAppointment}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Patient</label>
                    <input
                      type="text"
                      list="patient-options"
                      value={newApptPatientQuery}
                      onChange={(e) => setNewApptPatientQuery(e.target.value)}
                      placeholder="Écrire nom ou ID patient"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                    <datalist id="patient-options">
                      {patients.map((p) => (
                        <option key={p.id} value={getPatientLabel(p)}>
                          {p.idPatient}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Type de Consultation</label>
                    <select
                      value={newApptType}
                      onChange={(e) => setNewApptType(e.target.value as any)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    >
                      <option value="Checkup">Checkup</option>
                      <option value="Consultation">Consultation</option>
                      <option value="Surgery">Surgery</option>
                      <option value="Emergency">Emergency</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Date</label>
                    <input
                      type="date"
                      required
                      value={newApptDate}
                      onChange={(e) => setNewApptDate(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Heure</label>
                    <input
                      type="time"
                      required
                      value={newApptTime}
                      onChange={(e) => setNewApptTime(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all duration-200 shadow-lg shadow-blue-100"
                >
                  Confirmer le rendez-vous
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDeletePatientModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeletePatientModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-sm overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Supprimer le patient ?</h3>
                <p className="text-gray-500 text-sm mb-8">
                  Êtes-vous sûr de vouloir supprimer <span className="font-bold text-gray-900">{itemToDelete?.name}</span> ? Cette action est irréversible.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsDeletePatientModalOpen(false)}
                    className="flex-1 py-3 bg-gray-50 text-gray-700 rounded-xl font-bold hover:bg-gray-100 transition-all"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await handleDeletePatient();
                      } catch (error) {
                        console.error('Suppression patient echouee', error);
                        setFeedbackMessage({ type: 'error', text: 'La suppression en base a echoue.' });
                        alert('Impossible de supprimer le patient dans la base. Verifiez que l API tourne bien sur le port 3001.');
                      }
                    }}
                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDeleteAppointmentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteAppointmentModalOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-sm overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Supprimer le rendez-vous ?</h3>
                <p className="text-gray-500 text-sm mb-8">
                  Êtes-vous sûr de vouloir supprimer ce rendez-vous ? Cette action est irréversible.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsDeleteAppointmentModalOpen(false)}
                    className="flex-1 py-3 bg-gray-50 text-gray-700 rounded-xl font-bold hover:bg-gray-100 transition-all"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleDeleteAppointment}
                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isNewPatientModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNewPatientModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-4xl overflow-hidden max-h-[92vh]"
            >
              <div className="px-8 py-6 border-b border-gray-100 flex items-start justify-between bg-gradient-to-r from-white to-slate-50">
                <div>
                  <h2 className="text-4xl font-black tracking-tight text-gray-900">Nouveau Patient</h2>
                  <p className="text-sm text-gray-500 mt-1">Hôpital Chouayakh - Unité de Soins</p>
                </div>
                <button
                  onClick={() => setIsNewPatientModalOpen(false)}
                  className="p-2 hover:bg-gray-50 rounded-xl transition-all duration-200"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  try {
                    const age = parseInt(formData.get('age') as string, 10);
                    const sexe = formData.get('sexe') as Patient['sexe'];
                    const imc = parseFloat(formData.get('imc') as string);
                    const glucose = parseInt(formData.get('glucose') as string, 10);
                    const tensionArterielle = parseInt(formData.get('tensionArterielle') as string, 10);
                    const grossesses = parseInt(formData.get('grossesses') as string, 10);
                    const epaisseurPeau = parseInt(formData.get('epaisseurPeau') as string, 10);
                    const insuline = parseInt(formData.get('insuline') as string, 10);
                    const pedigreeDiabetes = parseFloat(formData.get('pedigreeDiabetes') as string);

                    const predictionResponse = await apiFetch('/predictions/risk', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({
                        age,
                        sexe: sexe === 'Femme' ? 0 : 1,
                        imc,
                        glucose,
                        tensionArterielle,
                        grossesses,
                        epaisseurPeau,
                        insuline,
                        pedigreeDiabetes,
                      }),
                    }, authToken ?? undefined);

                    if (!predictionResponse.ok) {
                      const detail = await predictionResponse.text();
                      throw new Error(detail || 'Impossible de predire le risque IA.');
                    }

                    const prediction = (await predictionResponse.json()) as { predictedLabel: 0 | 1 };

                    await handleAddPatient({
                      idPatient: formData.get('idPatient') as string,
                      nom: formData.get('nom') as string,
                      prenom: formData.get('prenom') as string,
                      age,
                      sexe,
                      imc,
                      glucose,
                      tensionArterielle,
                      grossesses,
                      epaisseurPeau,
                      insuline,
                      pedigreeDiabetes,
                      risque: prediction.predictedLabel,
                    });
                  } catch (error) {
                    console.error('Ajout patient echoue', error);
                    const detail = error instanceof Error ? error.message : 'Impossible d enregistrer le patient dans la base.';
                    setFeedbackMessage({ type: 'error', text: detail });
                    alert(detail);
                  }
                }}
                className="max-h-[calc(92vh-120px)] overflow-y-auto"
              >
                <div className="p-6 md:p-8 space-y-8">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                        <User className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-extrabold tracking-[0.14em] text-slate-500 uppercase">Informations personnelles</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">ID Patient</label>
                        <input name="idPatient" required placeholder="Ex: PAT_1004" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nom</label>
                        <input name="nom" required placeholder="Ex: Ben Salem" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Prénom</label>
                        <input name="prenom" required placeholder="Ex: Ahmed" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Age</label>
                        <input name="age" type="number" min={0} max={130} required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Sexe</label>
                        <select name="sexe" defaultValue="Homme" className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none">
                          <option value="Homme">Homme</option>
                          <option value="Femme">Femme</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                        <Phone className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-extrabold tracking-[0.14em] text-slate-500 uppercase">Coordonnées de contact</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Unité</label>
                        <input value="Hôpital Chouayakh - Service Diabétologie" readOnly className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-500" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-extrabold tracking-[0.14em] text-slate-500 uppercase">Informations cliniques</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">IMC</label>
                        <input name="imc" type="number" step="0.1" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Glucose</label>
                        <input name="glucose" type="number" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Tension artérielle</label>
                        <input name="tensionArterielle" type="number" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Grossesses</label>
                        <input name="grossesses" type="number" min={0} required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Epaisseur peau</label>
                        <input name="epaisseurPeau" type="number" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Insuline</label>
                        <input name="insuline" type="number" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Pedigree diabetes</label>
                        <input name="pedigreeDiabetes" type="number" step="0.001" required className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none" />
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">Le champ Risque est supprimé: la valeur est prédite automatiquement par le modèle IA.</p>
                  </div>
                </div>
                <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur px-6 md:px-8 py-4 border-t border-gray-100 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsNewPatientModalOpen(false)}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 shadow-sm shadow-blue-200 transition-all duration-200"
                  >
                    Ajouter le Patient
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isLogoutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsLogoutModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-sm p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <LogOut className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Confirm Logout</h2>
              <p className="text-gray-500 mb-8">Are you sure you want to logout? You will need to sign in again to access your dashboard.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setIsLogoutModalOpen(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setIsLogoutModalOpen(false);
                    setIsAuthenticated(false);
                    setAuthToken(null);
                    setPatients([]);
                  }}
                  className="flex-1 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all duration-200"
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}