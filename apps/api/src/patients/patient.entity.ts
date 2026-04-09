import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'patients' })
@Index(['hospitalId', 'idPatient'], { unique: true })
export class PatientEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 30, default: 'HOSP_A' })
  hospitalId!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  idPatient!: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  nom!: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  prenom!: string;

  @Column({ type: 'int', nullable: true })
  age!: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  sexe!: string;

  @Column({ type: 'float', nullable: true })
  imc!: number;

  @Column({ type: 'int', nullable: true })
  glucose!: number;

  @Column({ type: 'int', nullable: true })
  tensionArterielle!: number;

  @Column({ type: 'int', nullable: true })
  grossesses!: number;

  @Column({ type: 'int', nullable: true })
  epaisseurPeau!: number;

  @Column({ type: 'int', nullable: true })
  insuline!: number;

  @Column({ type: 'float', nullable: true })
  pedigreeDiabetes!: number;

  @Column({ type: 'int', nullable: true })
  risque!: number;
}
