import { Injectable, OnModuleInit, Logger, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PythonShell } from 'python-shell';

export interface ModelMetadata {
  modelVersion: string;
  features: string[];
  decisionThreshold: number;
  metrics: Record<string, any>;
  globalMetrics: Record<string, number>;
  hospitals: string[];
}

interface ModelArtifacts {
  artifactsDir: string;
  modelPath: string;
  scalerPath: string;
  metadataPath: string;
}

const CANONICAL_FEATURE_KEYS = [
  'age',
  'sexe',
  'imc',
  'glucose',
  'tensionArterielle',
  'grossesses',
  'epaisseurPeau',
  'insuline',
  'pedigreeDiabetes',
] as const;

@Injectable()
export class PredictionService implements OnModuleInit {
  private readonly logger = new Logger(PredictionService.name);
  private modelMetadata: ModelMetadata | null = null;
  private artifacts: ModelArtifacts | null = null;

  async onModuleInit(): Promise<void> {
    try {
      const baseDir = this.resolveArtifactsDirectory();
      this.artifacts = {
        artifactsDir: baseDir,
        modelPath: path.join(baseDir, 'best_global_model.pth'),
        scalerPath: path.join(baseDir, 'scaler.joblib'),
        metadataPath: path.join(baseDir, 'model_metadata.json'),
      };

      for (const filePath of [this.artifacts.modelPath, this.artifacts.scalerPath, this.artifacts.metadataPath]) {
        if (!fs.existsSync(filePath)) {
          throw new Error(`Artefact introuvable: ${filePath}`);
        }
      }

      // Charger metadata
      const metadataRaw = fs.readFileSync(this.artifacts.metadataPath, 'utf-8');
      this.modelMetadata = JSON.parse(metadataRaw) as ModelMetadata;

      this.logger.log(`✓ Modèle FL chargé: version ${this.modelMetadata.modelVersion}`);
      this.logger.log(`  Features: ${this.modelMetadata.features.join(', ')}`);
      this.logger.log(`  Seuil décision: ${this.modelMetadata.decisionThreshold}`);
    } catch (error) {
      this.logger.error(`✗ Erreur chargement modèle: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  getModelMetadata(): ModelMetadata {
    if (!this.modelMetadata) {
      throw new BadRequestException('Model metadata not loaded');
    }
    return this.modelMetadata;
  }

  async predict(
    features: Record<string, number>,
    hospitalId: string,
  ): Promise<{
    riskProbability: number;
    predictedLabel: 0 | 1;
    confidence: number;
    modelVersion: string;
    thresholdUsed: number;
    hospitalId: string;
    timestamp: string;
  }> {
    if (!this.modelMetadata) {
      throw new BadRequestException('Model not initialized');
    }

    const normalizedFeatures = Object.fromEntries(
      Object.entries(features).map(([key, value]) => [this.normalizeKey(key), value]),
    ) as Record<string, number>;

    // Valider l'ordre des features
    const metadata = this.modelMetadata;
    const orderedFeatures = metadata.features.map((feat) => {
      const value = normalizedFeatures[this.normalizeKey(feat)];
      if (value === undefined) {
        throw new BadRequestException(`Missing feature: ${feat}`);
      }
      return value;
    });

    // Appeler le modèle d'inférence
    const riskProbability = await this.invokeModel(orderedFeatures, metadata.features);

    const threshold = metadata.decisionThreshold;
    const predictedLabel = riskProbability >= threshold ? (1 as const) : (0 as const);
    const confidence = Math.abs(riskProbability - threshold);

    return {
      riskProbability,
      predictedLabel,
      confidence,
      modelVersion: metadata.modelVersion,
      thresholdUsed: threshold,
      hospitalId,
      timestamp: new Date().toISOString(),
    };
  }

  private normalizeKey(key: string): string {
    return key.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private resolveArtifactsDirectory(): string {
    const candidates = [
      path.join(__dirname, 'ml-artifacts'),
      path.resolve(process.cwd(), 'apps', 'api', 'src', 'predictions', 'ml-artifacts'),
      path.resolve(process.cwd(), 'dist', 'predictions', 'ml-artifacts'),
      path.resolve(process.cwd(), 'apps', 'api', 'dist', 'predictions', 'ml-artifacts'),
    ];

    for (const candidate of candidates) {
      const metadataPath = path.join(candidate, 'model_metadata.json');
      const modelPath = path.join(candidate, 'best_global_model.pth');
      const scalerPath = path.join(candidate, 'scaler.joblib');

      if (fs.existsSync(metadataPath) && fs.existsSync(modelPath) && fs.existsSync(scalerPath)) {
        return candidate;
      }
    }

    throw new Error(`Impossible de localiser le dossier ml-artifacts. Chemins testés: ${candidates.join(', ')}`);
  }

  private async invokeModel(features: number[], modelFeatureNames: string[]): Promise<number> {
    if (!this.artifacts) {
      throw new BadRequestException('Model artifacts not initialized');
    }

    const featurePayload: Record<string, number> = {};
    for (let i = 0; i < features.length; i += 1) {
      const originalName = modelFeatureNames[i] ?? CANONICAL_FEATURE_KEYS[i] ?? `f${i}`;
      const normalizedName = this.normalizeKey(originalName);
      const canonicalName = CANONICAL_FEATURE_KEYS[i];
      const value = features[i];

      featurePayload[originalName] = value;
      featurePayload[normalizedName] = value;
      if (canonicalName) {
        featurePayload[canonicalName] = value;
      }
    }

    const pythonPath = process.env.PYTHON_PATH || 'python';
    const options = {
      pythonPath,
      scriptPath: this.artifacts.artifactsDir,
      args: [JSON.stringify(featurePayload)],
      mode: 'text' as const,
      pythonOptions: ['-u'],
    };

    const scriptOutput = await PythonShell.run('inference.py', options);

    const lastLine = scriptOutput.map((line) => line.trim()).filter(Boolean).at(-1);
    if (!lastLine) {
      throw new BadRequestException('Model inference returned empty output');
    }

    const probability = Number.parseFloat(lastLine);
    if (!Number.isFinite(probability)) {
      throw new BadRequestException(`Invalid model output: ${lastLine}`);
    }

    return Math.min(1, Math.max(0, probability));
  }
}
