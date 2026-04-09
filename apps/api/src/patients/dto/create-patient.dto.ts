import { IsInt, IsNumber, IsString, Max, Min } from 'class-validator';

export class CreatePatientDto {
  @IsString()
  idPatient!: string;

  @IsString()
  nom!: string;

  @IsString()
  prenom!: string;

  @IsInt()
  @Min(0)
  @Max(130)
  age!: number;

  @IsString()
  sexe!: string;

  @IsNumber()
  imc!: number;

  @IsInt()
  glucose!: number;

  @IsInt()
  tensionArterielle!: number;

  @IsInt()
  grossesses!: number;

  @IsInt()
  epaisseurPeau!: number;

  @IsInt()
  insuline!: number;

  @IsNumber()
  pedigreeDiabetes!: number;

  @IsInt()
  @Min(0)
  @Max(1)
  risque!: number;
}
