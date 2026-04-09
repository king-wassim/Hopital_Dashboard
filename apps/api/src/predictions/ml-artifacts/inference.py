import torch
import joblib
import sys
import json
import os

def load_artifacts(base_dir):
    """Charger les artefacts ML (modèle, scaler)."""
    model_path = os.path.join(base_dir, 'best_global_model.pth')
    scaler_path = os.path.join(base_dir, 'scaler.joblib')
    
    model_state = torch.load(model_path, map_location='cpu')
    scaler = joblib.load(scaler_path)
    
    return model_state, scaler

def build_model(model_state):
    """Construire le modèle à partir du state dict."""
    # Supporter les checkpoints avec préfixe "net." ou sans préfixe.
    if any(k.startswith('net.') for k in model_state.keys()):
        normalized_state = {
            (k[4:] if k.startswith('net.') else k): v
            for k, v in model_state.items()
        }
    else:
        normalized_state = model_state

    # Déduire les dimensions depuis les poids réellement sérialisés.
    input_dim = normalized_state['0.weight'].shape[1]
    hidden1_dim = normalized_state['0.weight'].shape[0]
    hidden2_dim = normalized_state['4.weight'].shape[0]

    # Architecture alignée avec les index de couches présents dans le state_dict:
    # 0=Linear, 1=BatchNorm1d, 2=ReLU, 3=Dropout, 4=Linear, 5=ReLU, 6=Linear, 7=Sigmoid
    model = torch.nn.Sequential(
        torch.nn.Linear(input_dim, hidden1_dim),
        torch.nn.BatchNorm1d(hidden1_dim),
        torch.nn.ReLU(),
        torch.nn.Dropout(p=0.0),
        torch.nn.Linear(hidden1_dim, hidden2_dim),
        torch.nn.ReLU(),
        torch.nn.Linear(hidden2_dim, 1),
        torch.nn.Sigmoid(),
    )

    model.load_state_dict(normalized_state)
    model.eval()
    return model

def predict(features_array, model, scaler):
    """Prédire le risque pour un patient."""
    # Normaliser les features
    features_scaled = scaler.transform([features_array])
    
    # Inférence
    with torch.no_grad():
        input_tensor = torch.FloatTensor(features_scaled)
        output = model(input_tensor)
        risk_probability = output.item()
    
    return risk_probability

if __name__ == "__main__":
    # Récupérer les arguments
    if len(sys.argv) < 2:
        print("Usage: python inference.py '<json_features>'")
        sys.exit(1)
    
    features_json = sys.argv[1]
    base_dir = os.path.dirname(__file__)
    
    try:
        # Parser les features
        features_dict = json.loads(features_json)
        features_array = [
            features_dict.get('age', 0),
            features_dict.get('sexe', 0),
            features_dict.get('imc', 0),
            features_dict.get('glucose', 0),
            features_dict.get('tensionArterielle', 0),
            features_dict.get('grossesses', 0),
            features_dict.get('epaisseurPeau', 0),
            features_dict.get('insuline', 0),
            features_dict.get('pedigreeDiabetes', 0),
        ]
        
        # Charger les artefacts
        model_state, scaler = load_artifacts(base_dir)
        model = build_model(model_state)
        
        # Prédire
        risk_prob = predict(features_array, model, scaler)
        
        # Retourner le résultat
        print(f"{risk_prob:.6f}")
        
    except Exception as e:
        print(f"ERROR: {str(e)}", file=sys.stderr)
        sys.exit(1)
