import { Controller, Post, Body, UseGuards, Get, Logger } from '@nestjs/common';
import { PredictionService } from './prediction.service';
import { PredictRequestDto } from './dto/predict-request.dto';
import { PredictResponseDto } from './dto/predict-response.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AccessTokenPayload } from '../auth/auth.types';

@Controller('predictions')
@UseGuards(JwtAuthGuard)
export class PredictionController {
  private readonly logger = new Logger(PredictionController.name);

  constructor(private readonly predictionService: PredictionService) {}

  @Post('risk')
  async predictRisk(
    @Body() dto: PredictRequestDto,
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<PredictResponseDto> {
    this.logger.log(`Prédiction demandée par ${user.email} (${user.hospitalId})`);

    const features: Record<string, number> = {
      age: dto.age,
      sexe: dto.sexe,
      imc: dto.imc,
      glucose: dto.glucose,
      tensionArterielle: dto.tensionArterielle,
      grossesses: dto.grossesses,
      epaisseurPeau: dto.epaisseurPeau,
      insuline: dto.insuline,
      pedigreeDiabetes: dto.pedigreeDiabetes,
    };

    const result = await this.predictionService.predict(features, user.hospitalId);

    this.logger.log(
      `Prédiction: ${user.hospitalId} | Risk=${result.predictedLabel} | Prob=${result.riskProbability.toFixed(4)}`,
    );

    return result;
  }

  @Get('model-info')
  getModelInfo(): {
    version: string;
    hospitals: string[];
    features: string[];
    metrics: Record<string, any>;
  } {
    const metadata = this.predictionService.getModelMetadata();
    return {
      version: metadata.modelVersion,
      hospitals: metadata.hospitals,
      features: metadata.features,
      metrics: metadata.globalMetrics,
    };
  }
}
