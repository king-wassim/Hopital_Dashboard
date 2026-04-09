# Exemple: Ajouter python-shell et charger le modèle réel

## Étape 1: Installer python-shell

```bash
npm install --workspace apps/api python-shell
```

## Étape 2: Ajouter la dépendance npm

Dans `apps/api/package.json`, vérifier:
```json
{
  "dependencies": {
    "python-shell": "^5.0.0"
  }
}
```

## Étape 3: Mettre à jour prediction.service.ts

Remplacer la méthode `invokeModel()` dans prediction.service.ts:

```typescript
import { PythonShell } from 'python-shell';

// ... dans la classe PredictionService

private async invokeModel(features: number[]): Promise<number> {
  if (!this.modelMetadata) {
    throw new BadRequestException('Model metadata not loaded');
  }

  try {
    // Créer le dictionnaire de features avec les noms corrects
    const featuresDict = Object.fromEntries(
      this.modelMetadata.features.map((name, idx) => [name, features[idx]])
    );

    const artifactsDir = path.join(__dirname, 'ml-artifacts');
    
    // Appeler le script Python
    const result = await new Promise<number>((resolve, reject) => {
      const pyshell = new PythonShell('inference.py', {
        pythonPath: process.env.PYTHON_PATH || 'python3',
        scriptPath: artifactsDir,
        args: [JSON.stringify(featuresDict)],
        timeout: 5000, // Timeout 5 secondes
      });

      let output = '';
      pyshell.on('message', (msg) => {
        output = msg;
      });

      pyshell.on('error', (err) => {
        this.logger.error(`Python inference error: ${err}`);
        reject(err);
      });

      pyshell.end((err) => {
        if (err) {
          reject(err);
        } else {
          const prob = parseFloat(output.trim());
          if (isNaN(prob)) {
            reject(new Error(`Invalid model output: ${output}`));
          } else {
            resolve(prob);
          }
        }
      });
    });

    return result;
  } catch (error) {
    this.logger.error(`Model inference failed: ${error instanceof Error ? error.message : String(error)}`);
    // Fallback: retourner 0.5 (neutre) si l'inférence échoue
    throw new BadRequestException('Model inference failed');
  }
}
```

## Étape 4: Variables d'environnement

Recommande (persistant) dans `.env.local`:
```
PYTHON_PATH=c:/Users/wassi/Documents/PPPP/.venv/Scripts/python.exe
```

## Étape 5: Vérifier que les fichiers existent

```bash
ls -la apps/api/src/predictions/ml-artifacts/
```

Doit afficher:
- inference.py ✓
- best_global_model.pth (à télécharger de Colab)
- scaler.joblib (à télécharger de Colab)
- model_metadata.json ✓

## Attention

- inference.py reconstruit maintenant l architecture depuis les poids sauvegardes (state_dict) pour eviter les mismatchs.
- L'ordre des features DOIT matcher `model_metadata.json`
- Le scaler doit normaliser exactement comme en training
- Installer les dependances Python via:
  `c:/Users/wassi/Documents/PPPP/.venv/Scripts/python.exe -m pip install -r apps/api/src/predictions/ml-artifacts/requirements.txt`
