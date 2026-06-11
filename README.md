# Enquête Santé Cameroun

Application web de collecte de données médicales avec tableau de bord statistique.

## Structure

```
sante/
├── server.js              # API Express + PostgreSQL
├── package.json
├── railway.toml
├── .gitignore
└── public/
    ├── index.html         # Formulaire public
    └── dashboard.html     # Tableau de bord admin
```

## Déploiement sur Railway

### 1. Initialiser Git et pousser sur GitHub

```bash
cd sante
git init
git add .
git commit -m "init: enquête santé"
```

Créez un repo GitHub puis :
```bash
git remote add origin https://github.com/VOTRE_USER/sante.git
git push -u origin main
```

### 2. Créer le projet Railway

1. Allez sur [railway.app](https://railway.app)
2. **New Project** → **Deploy from GitHub repo** → sélectionnez `sante`

### 3. Ajouter PostgreSQL

Dans votre projet Railway :
1. Cliquez **+ New** → **Database** → **PostgreSQL**
2. Railway crée automatiquement la variable `DATABASE_URL`
3. Le serveur la détecte et crée la table `enquetes` au démarrage

### 4. Générer le domaine public

Settings → Networking → **Generate Domain**

## URLs

| Page | URL |
|------|-----|
| Formulaire public | `https://votre-app.railway.app/` |
| Tableau de bord | `https://votre-app.railway.app/dashboard.html` |
| Export CSV | `https://votre-app.railway.app/api/export` |

## API

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/enquetes` | Soumettre une réponse |
| GET | `/api/stats` | Statistiques pour le dashboard |
| GET | `/api/export` | Export CSV de toutes les réponses |
