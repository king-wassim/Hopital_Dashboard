import { ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { parse } from 'csv-parse/sync';
import { Repository } from 'typeorm';
import { CreatePatientDto } from './dto/create-patient.dto';
import { PatientEntity } from './patient.entity';
import { UpdatePatientDto } from './dto/update-patient.dto';

const HEADER_ALIASES: Record<string, string[]> = {
  idPatient: ['id_patient', 'idpatient', 'id patient', 'patient_id'],
  nom: ['nom', 'name'],
  prenom: ['prenom', 'prénom', 'first_name', 'firstname'],
  age: ['age'],
  sexe: ['sexe', 'sex', 'genre', 'gender'],
  imc: ['imc', 'bmi'],
  glucose: ['glucose'],
  tensionArterielle: ['tension_arterielle', 'tension arterielle', 'blood_pressure', 'blood pressure'],
  grossesses: ['grossesses', 'pregnancies'],
  epaisseurPeau: ['epaisseur_peau', 'epaisseur peau', 'skin_thickness', 'skin thickness'],
  insuline: ['insuline', 'insulin'],
  pedigreeDiabetes: ['pedigree_diabetes', 'pedigree diabetes', 'diabetespedigreefunction', 'diabetes pedigree function'],
  risque: ['risque', 'risk', 'outcome'],
};

const normalizeHeader = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();

const detectDelimiter = (content: string): ',' | ';' => {
  const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semicolonCount = (firstLine.match(/;/g) ?? []).length;
  return semicolonCount > commaCount ? ';' : ',';
};

const toNumber = (value: string | undefined, fallback = 0): number => {
  if (!value) {
    return fallback;
  }

  const normalized = value.trim().replace(/\s+/g, '').replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getRowValue = (row: Record<string, string>, aliases: string[]): string => {
  for (const alias of aliases) {
    const key = normalizeHeader(alias);
    const value = row[key];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return '';
};

@Injectable()
export class PatientsService implements OnModuleInit {
  constructor(
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    const legacyColumns = [
      'name',
      'gender',
      'status',
      'riskLevel',
      'isActive',
      'lastVisit',
      'nextAppointment',
      'diagnosis',
      'vitals',
    ];

    for (const columnName of legacyColumns) {
      await this.patientRepository.query(`ALTER TABLE "patients" DROP COLUMN IF EXISTS "${columnName}"`);
    }
  }

  async findAll(hospitalId: string): Promise<PatientEntity[]> {
    return this.patientRepository.find({ where: { hospitalId }, order: { idPatient: 'ASC' } });
  }

  async create(hospitalId: string, dto: CreatePatientDto): Promise<PatientEntity> {
    const normalizedIdPatient = dto.idPatient.trim();
    const existing = await this.patientRepository.findOne({
      where: {
        hospitalId,
        idPatient: normalizedIdPatient,
      },
    });

    if (existing) {
      throw new ConflictException(`ID ${normalizedIdPatient} existe deja dans cet hopital (try again).`);
    }

    const patient = this.patientRepository.create({
      hospitalId,
      idPatient: normalizedIdPatient,
      nom: dto.nom.trim(),
      prenom: dto.prenom.trim(),
      age: dto.age,
      sexe: dto.sexe.trim(),
      imc: dto.imc,
      glucose: dto.glucose,
      tensionArterielle: dto.tensionArterielle,
      grossesses: dto.grossesses,
      epaisseurPeau: dto.epaisseurPeau,
      insuline: dto.insuline,
      pedigreeDiabetes: dto.pedigreeDiabetes,
      risque: dto.risque,
    });

    return this.patientRepository.save(patient);
  }

  async importCsv(hospitalId: string, buffer: Buffer): Promise<{ imported: number; updated: number; total: number }> {
    const content = buffer.toString('utf-8').replace(/^\uFEFF/, '');
    const delimiter = detectDelimiter(content);

    const rows = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      delimiter,
      bom: true,
      relax_column_count: true,
      cast: (value) => String(value ?? '').trim(),
      group_columns_by_name: false,
      on_record: (record: Record<string, string>) => {
        const normalized: Record<string, string> = {};
        for (const [key, value] of Object.entries(record)) {
          normalized[normalizeHeader(key)] = String(value ?? '').trim();
        }
        return normalized;
      },
    }) as Array<Record<string, string>>;

    let imported = 0;
    let updated = 0;

    for (const row of rows) {
      const idPatient = getRowValue(row, HEADER_ALIASES.idPatient).trim();
      if (!idPatient) {
        continue;
      }

      const nom = getRowValue(row, HEADER_ALIASES.nom);
      const prenom = getRowValue(row, HEADER_ALIASES.prenom);
      const sexe = getRowValue(row, HEADER_ALIASES.sexe) || 'Autre';
      const risque = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.risque), 0));
      const glucose = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.glucose), 0));
      const imc = toNumber(getRowValue(row, HEADER_ALIASES.imc), 0);
      const tensionArterielle = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.tensionArterielle), 0));
      const epaisseurPeau = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.epaisseurPeau), 0));
      const insuline = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.insuline), 0));
      const pedigreeDiabetes = toNumber(getRowValue(row, HEADER_ALIASES.pedigreeDiabetes), 0);
      const grossesses = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.grossesses), 0));
      const age = Math.trunc(toNumber(getRowValue(row, HEADER_ALIASES.age), 0));

      const mappedData: Partial<PatientEntity> = {
        hospitalId,
        idPatient,
        nom,
        prenom,
        sexe,
        imc,
        glucose,
        tensionArterielle,
        grossesses,
        epaisseurPeau,
        insuline,
        pedigreeDiabetes,
        risque,
        age,
      };

      const existing = await this.patientRepository.findOne({ where: { idPatient, hospitalId } });
      if (existing) {
        this.patientRepository.merge(existing, mappedData);
        await this.patientRepository.save(existing);
        updated += 1;
      } else {
        const created = this.patientRepository.create(mappedData);
        await this.patientRepository.save(created);
        imported += 1;
      }
    }

    return {
      imported,
      updated,
      total: rows.length,
    };
  }

  async update(hospitalId: string, id: string, dto: UpdatePatientDto): Promise<PatientEntity> {
    const existing = await this.patientRepository.findOne({ where: { id, hospitalId } });
    if (!existing) {
      throw new NotFoundException('Patient not found');
    }

    const nextIdPatient = dto.idPatient?.trim();
    if (nextIdPatient && nextIdPatient !== existing.idPatient) {
      const duplicatedId = await this.patientRepository.findOne({
        where: {
          hospitalId,
          idPatient: nextIdPatient,
        },
      });

      if (duplicatedId) {
        throw new ConflictException(`ID ${nextIdPatient} existe deja dans cet hopital (try again).`);
      }
    }

    const payload: Partial<PatientEntity> = {};
    if (dto.idPatient?.trim()) {
      payload.idPatient = dto.idPatient.trim();
    }
    if (dto.nom?.trim()) {
      payload.nom = dto.nom.trim();
    }
    if (dto.prenom?.trim()) {
      payload.prenom = dto.prenom.trim();
    }
    if (typeof dto.age === 'number') {
      payload.age = dto.age;
    }
    if (dto.sexe?.trim()) {
      payload.sexe = dto.sexe.trim();
    }
    if (typeof dto.imc === 'number') {
      payload.imc = dto.imc;
    }
    if (typeof dto.glucose === 'number') {
      payload.glucose = dto.glucose;
    }
    if (typeof dto.tensionArterielle === 'number') {
      payload.tensionArterielle = dto.tensionArterielle;
    }
    if (typeof dto.grossesses === 'number') {
      payload.grossesses = dto.grossesses;
    }
    if (typeof dto.epaisseurPeau === 'number') {
      payload.epaisseurPeau = dto.epaisseurPeau;
    }
    if (typeof dto.insuline === 'number') {
      payload.insuline = dto.insuline;
    }
    if (typeof dto.pedigreeDiabetes === 'number') {
      payload.pedigreeDiabetes = dto.pedigreeDiabetes;
    }
    if (typeof dto.risque === 'number') {
      payload.risque = dto.risque;
    }

    const updated = this.patientRepository.merge(existing, payload);

    return this.patientRepository.save(updated);
  }

  async remove(hospitalId: string, id: string): Promise<void> {
    const result = await this.patientRepository.delete({ id, hospitalId });
    if (!result.affected) {
      throw new NotFoundException('Patient not found');
    }
  }
}
