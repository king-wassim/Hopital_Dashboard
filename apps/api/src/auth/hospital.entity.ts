import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'hospitals' })
export class HospitalEntity {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;
}
