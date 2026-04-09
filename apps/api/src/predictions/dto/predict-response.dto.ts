export class PredictResponseDto {
  riskProbability!: number;

  predictedLabel!: 0 | 1;

  confidence!: number;

  modelVersion!: string;

  thresholdUsed!: number;

  hospitalId!: string;

  timestamp!: string;
}
