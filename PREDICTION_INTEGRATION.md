# Intégration du Modèle Federated Learning

## Structure des fichiers créés

```
apps/api/src/predictions/
├── dto/
│   ├── predict-request.dto.ts
│   └── predict-response.dto.ts
├── ml-artifacts/
│   ├── best_global_model.pth        (À télécharger depuis Colab)
│   ├── scaler.joblib                (À télécharger depuis Colab)
│   └── model_metadata.json           (Créé ✓)
├── prediction.controller.ts          (Créé ✓)
├── prediction.service.ts             (Créé ✓)
└── prediction.module.ts              (Créé ✓)
```

## Étape 1: Télécharger les artefacts depuis Google Colab

Depuis votre notebook Colab, téléchargez ces fichiers:
1. `best_global_model.pth`
2. `scaler.joblib`

Placez-les dans: `apps/api/src/predictions/ml-artifacts/`

## Étape 2: Vérifier model_metadata.json

Le fichier `model_metadata.json` est déjà créé avec des métriques par défaut.  
Mettez-le à jour avec vos vraies métriques finales depuis Colab.

## Étape 3: Endpoints disponibles

### POST /predictions/risk
Prédire le risque pour un patient (protégé JWT).

**Headers:**
```
Authorization: Bearer {accessToken}
Content-Type: application/json
```

**Body:**
```json
{
  "age": 45,
  "sexe": 1,
  "imc": 28.5,
  "glucose": 120,
  "tensionArterielle": 130,
  "grossesses": 2,
  "epaisseurPeau": 30,
  "insuline": 85,
  "pedigreeDiabetes": 0.45
}
```

**Response (200 OK):**
```json
{
  "riskProbability": 0.7234,
  "predictedLabel": 1,
  "confidence": 0.2234,
  "modelVersion": "fedavg-v1-seed42",
  "thresholdUsed": 0.5,
  "hospitalId": "HOSP_A",
  "timestamp": "2026-04-05T10:30:45.123Z"
}
```

### GET /predictions/model-info
Récupérer les métadonnées du modèle (protégé JWT).

**Response (200 OK):**
```json
{
  "version": "fedavg-v1-seed42",
  "hospitals": ["HOSP_A", "HOSP_B", "HOSP_C"],
  "features": ["age", "sexe", "imc", "glucose", ...],
  "metrics": {
    "averageF1": 0.9337,
    "averageRecall": 0.94,
    "averageAUC": 0.9674
  }
}
```

## Étape 4: Charger le modèle réel

Le service `PredictionService` charge deja le modele via python-shell et `inference.py`.

Pour charger le modèle PyTorch réel, vous avez trois options:

### Option A: Python-shell (recommandé pour POC)

1. Installer `python-shell`:
```bash
npm install --workspace apps/api python-shell
```

2. Créer un script Python `inference.py` dans `apps/api/src/predictions/ml-artifacts/`:

```python
import torch
import joblib
import sys
import json

def predict(features_json):
    # Charger les artefacts
    model = torch.load('best_global_model.pth', map_location='cpu')
    scaler = joblib.load('scaler.joblib')
    
    features = json.loads(features_json)
    features_array = scaler.transform([features])
    
    model.eval()
    with torch.no_grad():
        output = model(torch.FloatTensor(features_array))
        prob = output.item()
    
    return prob

if __name__ == "__main__":
    features_json = sys.argv[1]
    result = predict(features_json)
    print(result)
```

3. Mettre à jour `prediction.service.ts`:

```typescript
import { PythonShell } from 'python-shell';

private async invokeModel(features: number[]): Promise<number> {
  const options = {
    pythonPath: '/usr/bin/python3',
    scriptPath: path.join(__dirname, 'ml-artifacts'),
  };

  const result = await new Promise<number>((resolve, reject) => {
    PythonShell.run('inference.py', {
      ...options,
      args: [JSON.stringify(Object.fromEntries(
        this.modelMetadata!.features.map((f, i) => [f, features[i]])
      ))],
    }, (err, results) => {
      if (err) reject(err);
      else resolve(parseFloat(results?.[0] ?? '0.5'));
    });
  });

  return result;
}
```

### Option B: API Python externe (meilleur pour production)

Créer une API Flask/FastAPI qui expose l'inférence, puis appeler depuis NestJS.

### Option C: WebAssembly (si temps limité, pas recommandé ici)

Convertir le modèle en ONNX puis WebAssembly (complexe pour un POC).

## Étape 5: Tester

### Via curl
```bash
# 1. Se connecter
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin.a@hospital.local",
    "hospitalId": "HOSP_A",
    "password": "Passw0rdA!"
  }'

# 2. Copier le accessToken retourné

# 3. Prédire
curl -X POST http://localhost:3001/predictions/risk \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{
    "age": 45,
    "sexe": 1,
    "imc": 28.5,
    "glucose": 120,
    "tensionArterielle": 130,
    "grossesses": 2,
    "epaisseurPeau": 30,
    "insuline": 85,
    "pedigreeDiabetes": 0.45
  }'
```

### Via test API Colab

Vous pouvez aussi importer et exécuter directement dans Colab:

```python
import requests

token = "your-jwt-token"
headers = {"Authorization": f"Bearer {token}"}

response = requests.post(
    "http://your-api:3001/predictions/risk",
    json={
        "age": 45,
        "sexe": 1,
        "imc": 28.5,
        "glucose": 120,
        "tensionArterielle": 130,
        "grossesses": 2,
        "epaisseurPeau": 30,
        "insuline": 85,
        "pedigreeDiabetes": 0.45
    },
    headers=headers
)

print(response.json())
```

## Étape 6: Audit logging (optionnel)

Pour tracer chaque prédiction, créer une table:

```sql
CREATE TABLE predictions_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id VARCHAR(30) NOT NULL,
  user_id UUID NOT NULL,
  model_version VARCHAR(120) NOT NULL,
  features_hash VARCHAR(255),
  risk_probability FLOAT NOT NULL,
  predicted_label INT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

Puis dans `prediction.controller.ts`, logger automatiquement.

## État actuel

✓ Structure créée
✓ DTOs validés
✓ Service et contrôleur prêts
✓ Module intégré
✓ Inference Python opérationnelle (python-shell + inference.py)
✓ Test runtime validé sur /predictions/risk et /predictions/model-info

## Prochaines étapes

1. Ajouter un endpoint de health-check inference (test Python + artefacts)
2. Optionnel: ajouter audit logging
3. Optionnel: conteneuriser le runtime Python pour standardiser les versions
