# GoTogether — Frontend React & TypeScript

Frontend complet de la plateforme de covoiturage multi-étapes **GoTogether**, connecté directement à l'API REST existante (Java / Spring Boot / PostgreSQL).

## Fonctionnalités

- **Landing page publique (`/`)** : Recherche multi-étapes avec inversion rapide départ/arrivée, trajets publiés, fonctionnement détaillé du covoiturage multi-étapes et FAQ.
- **Recherche multi-étapes (`/search`)** : Synchronisation URL (`from`, `to`, `date`, `seats`), filtres (prix, horaire, places), tri, skeletons et état vide.
- **Détails de trajet & réservation (`/trips/:id`)** : Timeline verticale des étapes, carte Leaflet / OpenStreetMap des villes marocaines, sélection dynamique départ → arrivée et réservation segmentée via `POST /api/reservations`.
- **Authentification (`/login`, `/register`)** : Connexion JWT Bearer, inscription Passager ou Conducteur (avec numéro de permis dynamique), gestion de session et protection des routes par rôle.
- **Espaces utilisateurs** :
  - **Conducteur (`/driver/*`)** : Vue d'ensemble KPI + Recharts, gestion des véhicules, gestion des trajets, assistant de publication multi-étapes en 4 étapes, réservations reçues (selon droits API), profil.
  - **Passager (`/passenger/*`)** : Prochain voyage, suivi et annulation des réservations (règle 24h), historique, profil.
  - **Administrateur (`/admin/dashboard`)** : Supervision paginée des utilisateurs, conducteurs, passagers, trajets et réservations.

## Stack technique

React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · shadcn/ui · React Router DOM · Axios · TanStack Query · React Hook Form · Zod · Lucide React · Sonner · Motion · Recharts · Leaflet / OpenStreetMap · Vitest · React Testing Library.

## Configuration et Lancement local

1. Installer les dépendances :
```bash
npm install
```

2. Configurer l'URL du backend Spring Boot dans `.env` :
```env
VITE_API_BASE_URL=http://localhost:8081/api
```

3. Lancer le serveur de développement Vite :
```bash
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

### Configuration CORS requise côté Spring Boot

Le backend Spring Boot doit autoriser l'origine du frontend (ex. `http://localhost:3000`) pour les méthodes `GET, POST, PUT, PATCH, DELETE, OPTIONS` et les en-têtes `Authorization, Content-Type, Accept`.

## Tests, Lint et Build

```bash
npm run lint
npm run test
npm run build
```

## Docker (Production avec Nginx)

```bash
docker build --build-arg VITE_API_BASE_URL=http://localhost:8081/api -t gotogether-frontend .
docker run -p 8081:80 gotogether-frontend
```

## Documentation complémentaire

- `docs/API_CONTRACT.md` : Contrat REST consommé par le frontend.
- `docs/ARCHITECTURE.md` : Architecture modulaire feature-based.
- `docs/BACKEND_GAPS.md` : Limitations identifiées entre le besoin frontend et le contrat backend actuel.
