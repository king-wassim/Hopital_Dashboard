import { IsNumber, IsInt, Min, Max, IsEnum } from 'class-validator';

export class PredictRequestDto {
  @IsInt()
  @Min(0)
  @Max(130)
  age!: number;

  @IsEnum([0, 1])
  sexe!: 0 | 1;

  @IsNumber()
  imc!: number;

  @IsInt()
  glucose!: number;

  @IsInt()
  tensionArterielle!: number;

  @IsInt()
  @Min(0)
  grossesses!: number;

  @IsInt()
  epaisseurPeau!: number;

  @IsInt()
  insuline!: number;

  @IsNumber()
  pedigreeDiabetes!: number;
}
