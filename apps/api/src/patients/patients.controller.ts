import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AccessTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientEntity } from './patient.entity';
import { PatientsService } from './patients.service';

@Controller('patients')
@UseGuards(JwtAuthGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  findAll(@CurrentUser() user: AccessTokenPayload): Promise<PatientEntity[]> {
    return this.patientsService.findAll(user.hospitalId);
  }

  @Post()
  create(@CurrentUser() user: AccessTokenPayload, @Body() dto: CreatePatientDto): Promise<PatientEntity> {
    return this.patientsService.create(user.hospitalId, dto);
  }

  @Post('import-csv')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  importCsv(
    @CurrentUser() user: AccessTokenPayload,
    @UploadedFile() file?: { buffer?: Buffer },
  ): Promise<{ imported: number; updated: number; total: number }> {
    if (!file?.buffer) {
      throw new BadRequestException('CSV file is required');
    }

    return this.patientsService.importCsv(user.hospitalId, file.buffer);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePatientDto,
  ): Promise<PatientEntity> {
    return this.patientsService.update(user.hospitalId, id, dto);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AccessTokenPayload,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<{ ok: true }> {
    await this.patientsService.remove(user.hospitalId, id);
    return { ok: true };
  }
}
