# MetroWeb

Lecteur **YouTube Music** en **PWA** (application web installable), inspiré de
[Metrolist](https://github.com/MetrolistGroup/Metrolist) dont il reprend la logique
InnerTube (client `WEB_REMIX`, filtres de recherche, radio, paroles LRCLIB…), réécrite en JavaScript.

> Projet indépendant et non officiel : il n'est ni affilié à Metrolist ni à YouTube/Google.
> Distribué sous licence **GPL-3.0**, comme Metrolist.

## Fonctionnalités

- Accueil YouTube Music avec catégories (Énergie, Détente…) et défilement infini
- Recherche avec suggestions, historique et filtres (titres, vidéos, albums, artistes, playlists)
- Pages artiste, album et playlist (jusqu'à ~1000 titres)
- Lecteur : file d'attente réorganisable, aléatoire, répétition, **radio automatique** en fin de file
- **Paroles synchronisées** (LRCLIB) avec repli sur les paroles YouTube Music
- Couleur d'accent tirée de la pochette, mode vidéo
- Commandes sur l'écran verrouillé / casque (Media Session)
- Bibliothèque locale : titres aimés, playlists, albums/artistes enregistrés, historique, export/import
- Installable sur l'écran d'accueil, démarrage hors ligne de l'interface, cible de partage Android

## Mise en ligne (≈ 10 minutes, gratuit)

### 1. Publier la PWA sur GitHub Pages

1. Poussez ce dépôt sur GitHub (branche `main`).
2. Dans le dépôt : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
3. Le workflow `.github/workflows/pages.yml` déploie le dossier `app/` à chaque push.
   L'app est alors disponible sur `https://<votre-pseudo>.github.io/<nom-du-dépôt>/`.

### 2. Déployer le proxy (obligatoire)

YouTube Music refuse les requêtes venant d'un autre site (CORS) : une page hébergée sur
GitHub Pages ne peut pas l'interroger directement. Le dossier `proxy/` contient un
mini-proxy qui ne relaie **que** les appels `music.youtube.com/youtubei/v1/*`.

**Sans installation (tableau de bord Cloudflare)** :
1. Créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com).
2. **Workers & Pages → Create → Create Worker**, nommez-le `metroweb-proxy`, puis **Deploy**.
3. **Edit code**, remplacez tout par le contenu de `proxy/worker.js`, puis **Deploy**.
4. Recommandé : **Settings → Variables** → ajoutez `ALLOWED_ORIGIN` = `https://<votre-pseudo>.github.io`
   (ainsi seul votre site peut utiliser le proxy).
5. Notez l'adresse : `https://metroweb-proxy.<votre-compte>.workers.dev`.

**En ligne de commande** : `cd proxy && npx wrangler deploy`.

### 3. Relier l'app au proxy

Au choix :
- dans l'app : **Réglages → Adresse du proxy → Enregistrer et tester** ;
- ou pour tous vos appareils : dans GitHub, **Settings → Secrets and variables → Actions → Variables**,
  créez `PROXY_URL` avec l'adresse du worker, puis relancez le workflow.

### 4. Créer le raccourci sur l'écran d'accueil

- **Android (Chrome)** : ouvrez l'adresse GitHub Pages → menu ⋮ → **Installer l'application**
  (ou « Ajouter à l'écran d'accueil »).
- **iPhone/iPad (Safari)** : bouton **Partager** → **Sur l'écran d'accueil**.
- **Ordinateur (Chrome/Edge)** : icône d'installation à droite de la barre d'adresse.

## Développement local

```bash
node proxy/dev-server.mjs
```

Puis ouvrez <http://localhost:8080> et mettez `http://localhost:8080` comme adresse de proxy dans les réglages.

## Limites connues

- **Lecture** : l'audio passe par le lecteur intégré officiel de YouTube (IFrame API). C'est la seule
  méthode fiable depuis une page statique, mais certains titres dont l'intégration est interdite par
  l'ayant droit sont sautés automatiquement.
- **Arrière-plan** : sur mobile, le navigateur peut mettre la lecture en pause quand l'écran est
  verrouillé ou l'app en arrière-plan (surtout sur iPhone). Metrolist natif n'a pas cette limite.
- **Pas de connexion à un compte Google** : la bibliothèque est stockée localement sur l'appareil
  (exportable depuis les réglages).

## Structure

```
app/                 PWA statique publiée sur GitHub Pages
  index.html         interface
  styles.css         thème sombre façon Material 3
  js/api.js          client InnerTube + analyse des réponses (portage de Metrolist)
  js/player.js       file d'attente, radio, Media Session, lecteur YouTube
  js/store.js        stockage local (bibliothèque, réglages)
  js/app.js          vues et navigation
  sw.js              service worker (cache hors ligne)
  manifest.webmanifest
proxy/worker.js      proxy CORS pour Cloudflare Workers
proxy/dev-server.mjs serveur local (app + proxy)
```
