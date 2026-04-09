import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PredictionService } from './prediction.service';
import { PredictionController } from './prediction.controller';

@Module({
  imports: [AuthModule],
  providers: [PredictionService],
  controllers: [PredictionController],
})
export class PredictionModule {}
