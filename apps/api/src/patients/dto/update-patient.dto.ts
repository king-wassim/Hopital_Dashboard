import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdatePatientDto {
  @IsOptional()
  @IsString()
  idPatient?: string;

  @IsOptional()
  @IsString()
  nom?: string;

  @IsOptional()
  @IsString()
  prenom?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(130)
  age?: number;

  @IsOptional()
  @IsString()
  sexe?: string;

  @IsOptional()
  @IsNumber()
  imc?: number;

  @IsOptional()
  @IsInt()
  glucose?: number;

  @IsOptional()
  @IsInt()
  tensionArterielle?: number;

  @IsOptional()
  @IsInt()
  grossesses?: number;

  @IsOptional()
  @IsInt()
  epaisseurPeau?: number;

  @IsOptional()
  @IsInt()
  insuline?: number;

  @IsOptional()
  @IsNumber()
  pedigreeDiabetes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1)
  risque?: number;
}