# Sona

Application musicale perso (PWA) pour iPhone : recherche, favoris, playlists, file d’attente, minuterie.
La lecture passe par le **lecteur YouTube officiel** (garder l’app ouverte pendant l’écoute).

## Installer sur iPhone
1. Ouvre l’adresse de Sona dans **Safari**.
2. Bouton **Partager** → **Sur l’écran d’accueil**.
3. Dans Sona : **Plus → Réglages**, colle ta clé YouTube (guide dans l’app).

## Développement
```bash
npm install
npm run dev      # serveur local
npm run build    # version de production dans dist/
```

Chaque push sur `main` publie automatiquement l’app sur GitHub Pages (`.github/workflows/deploy.yml`).

## Données
Favoris et playlists sont stockés uniquement sur le téléphone (localStorage).
Pense à exporter une sauvegarde de temps en temps : **Plus → Sauvegarder, restaurer, transférer**.
