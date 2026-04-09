# Monorepo Hospital

Monorepo local avec frontend React et backend NestJS + PostgreSQL.

## Structure

- `apps/web` : frontend Vite + React
- `apps/api` : backend NestJS + PostgreSQL
- `packages/shared` : types et contrats partagés à venir

## Démarrage local

1. Installer les dépendances.
   `npm install`
2. Copier le fichier d'environnement.
   `Copy-Item .env.example .env.local`
3. Démarrer PostgreSQL avec la base `hospital`.
4. Lancer le monorepo.
   `npm run dev`

## Scripts utiles

- `npm run dev:web`
- `npm run dev:api`
- `npm run build`
- `npm run lint`
- `npm run typecheck`

## Login multi-hopital (Phase 1)

Le backend est configure en multi-tenant logique avec `hospitalId`.

- Hopitaux seeds: `HOSP_A`, `HOSP_B`, `HOSP_C`
- Comptes de test:
   - `admin.a@hospital.local` / `Passw0rdA!` / `HOSP_A`
   - `admin.b@hospital.local` / `Passw0rdB!` / `HOSP_B`
   - `admin.c@hospital.local` / `Passw0rdC!` / `HOSP_C`

Apres login, toutes les routes `patients` sont filtrees par le `hospitalId` du token JWT.

## Variables .env recommandees

API (`apps/api`):

- `PORT=3001`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USER=postgres`
- `DB_PASSWORD=0000`
- `DB_NAME=hospital`
- `JWT_SECRET=change-this-in-real-env`
- `JWT_EXPIRES_IN_SECONDS=43200`
- `PYTHON_PATH=c:/Users/wassi/Documents/PPPP/.venv/Scripts/python.exe` (Windows)

WEB (`apps/web`):

- `VITE_API_URL=http://localhost:3001`

## IA prediction (runtime)

- Le module IA est integre et expose:
   - `POST /predictions/risk`
   - `GET /predictions/model-info`
- Pour installer les dependances Python d inference:
   - `c:/Users/wassi/Documents/PPPP/.venv/Scripts/python.exe -m pip install -r apps/api/src/predictions/ml-artifacts/requirements.txt`
- Important: verifier que `PYTHON_PATH` pointe vers le meme environnement Python ou les packages sont installes.

## Donnees PostgreSQL ordonnees

Important: une table PostgreSQL n a pas d ordre garanti sans `ORDER BY`.
Pour afficher des donnees non melangees entre hopitaux, utilisez une requete triee:

```sql
SELECT "hospitalId", "idPatient", nom, prenom, age
FROM patients
ORDER BY "hospitalId" ASC, "idPatient" ASC;
```

Si vous etes connecte en tant qu un hopital specifique via l API, vous ne verrez que les lignes de cet hopital.

## Regle ID patient par hopital

- L ID patient doit etre unique dans un meme hopital.
- Exemple: si `D2JA` existe deja dans `HOSP_A`, un nouvel ajout de `D2JA` dans `HOSP_A` est refuse.
- Message retourne: `ID D2JA existe deja dans cet hopital (try again).`
- Le meme ID peut exister dans un autre hopital (ex: `HOSP_B`).
