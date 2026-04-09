import { Patient, Appointment } from './types';

export const patients: Patient[] = [
  {
    id: 'PAT_0001',
    idPatient: 'PAT_0001',
    nom: 'Schneider',
    prenom: 'Roger',
    age: 71,
    sexe: 'Homme',
    imc: 29.4,
    glucose: 145,
    tensionArterielle: 64,
    grossesses: 0,
    epaisseurPeau: 26,
    insuline: 189,
    pedigreeDiabetes: 0.742,
    risque: 1,
  },
  {
    id: 'PAT_0002',
    idPatient: 'PAT_0002',
    nom: 'Nguyen',
    prenom: 'Stephen',
    age: 34,
    sexe: 'Homme',
    imc: 43.8,
    glucose: 99,
    tensionArterielle: 74,
    grossesses: 0,
    epaisseurPeau: 16,
    insuline: 171,
    pedigreeDiabetes: 0.382,
    risque: 0,
  },
  {
    id: 'PAT_0003',
    idPatient: 'PAT_0003',
    nom: 'Pelletier',
    prenom: 'Martine',
    age: 80,
    sexe: 'Femme',
    imc: 37.1,
    glucose: 175,
    tensionArterielle: 66,
    grossesses: 7,
    epaisseurPeau: 20,
    insuline: 170,
    pedigreeDiabetes: 0.666,
    risque: 1,
  },
  {
    id: 'PAT_0004',
    idPatient: 'PAT_0004',
    nom: 'Moreau',
    prenom: 'André',
    age: 62,
    sexe: 'Homme',
    imc: 24.2,
    glucose: 88,
    tensionArterielle: 80,
    grossesses: 0,
    epaisseurPeau: 10,
    insuline: 130,
    pedigreeDiabetes: 0.087,
    risque: 0,
  },
];

export const appointments: Appointment[] = [
  {
    id: 'A001',
    patientId: 'P001',
    patientName: 'Jean Dupont',
    time: '09:00 AM',
    type: 'Consultation',
    status: 'Confirmed',
  },
  {
    id: 'A002',
    patientId: 'P002',
    patientName: 'Marie Leroy',
    time: '10:30 AM',
    type: 'Checkup',
    status: 'Pending',
  },
  {
    id: 'A003',
    patientId: 'P003',
    patientName: 'Luc Martin',
    time: '11:45 AM',
    type: 'Emergency',
    status: 'Confirmed',
  },
  {
    id: 'A004',
    patientId: 'P004',
    patientName: 'Sophie Bernard',
    time: '02:00 PM',
    type: 'Consultation',
    status: 'Confirmed',
  },
];

export const patientGrowthData = [
  { month: 'Jan', patients: 120 },
  { month: 'Feb', patients: 150 },
  { month: 'Mar', patients: 180 },
  { month: 'Apr', patients: 210 },
  { month: 'May', patients: 250 },
  { month: 'Jun', patients: 300 },
];

export const ageDistributionData = [
  { name: '0-18', value: 15 },
  { name: '19-35', value: 25 },
  { name: '36-50', value: 30 },
  { name: '51-70', value: 20 },
  { name: '70+', value: 10 },
];

export const heartRateData = [
  { name: '1', value: 72 },
  { name: '2', value: 75 },
  { name: '3', value: 70 },
  { name: '4', value: 78 },
  { name: '5', value: 74 },
  { name: '6', value: 72 },
  { name: '7', value: 76 },
];

export const glucoseData = [
  { name: '1', value: 95 },
  { name: '2', value: 110 },
  { name: '3', value: 105 },
  { name: '4', value: 120 },
  { name: '5', value: 98 },
  { name: '6', value: 102 },
  { name: '7', value: 115 },
];

export const bmiData = [
  { name: 'Jan', value: 24.5 },
  { name: 'Feb', value: 24.8 },
  { name: 'Mar', value: 24.2 },
  { name: 'Apr', value: 24.6 },
  { name: 'May', value: 24.4 },
  { name: 'Jun', value: 24.5 },
];