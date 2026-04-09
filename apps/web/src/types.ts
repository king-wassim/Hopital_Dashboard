import type { ReactNode } from 'react';

export interface Patient {
  id: string;
  idPatient: string;
  nom: string;
  prenom: string;
  age: number;
  sexe: 'Homme' | 'Femme' | 'Autre';
  imc: number;
  glucose: number;
  tensionArterielle: number;
  grossesses: number;
  epaisseurPeau: number;
  insuline: number;
  pedigreeDiabetes: number;
  risque: 0 | 1;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  time: string;
  type: 'Checkup' | 'Surgery' | 'Consultation' | 'Emergency';
  status: 'Confirmed' | 'Pending' | 'Cancelled';
}

export interface StatCardProps {
  title: string;
  value: string | number;
  change: string;
  trend: 'up' | 'down';
  icon: ReactNode;
}