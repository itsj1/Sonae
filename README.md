# MetroWeb

Lecteur **YouTube Music** en **PWA** (application web installable), inspiré de
[Metrolist](https://github.com/MetrolistGroup/Metrolist) dont il reprend la logique
InnerTube (client `WEB_REMIX`, filtres de recherche, radio, paroles LRCLIB…), réécrite en JavaScript.

> Projet indépendant et non officiel : il n'est ni affilié à Metrolist ni à YouTube/Google.
> Distribué sous licence **GPL-3.0**, comme Metrolist.

## Fonctionnalités

- Quatre onglets : **Favoris** (page d’ouverture, classés A–Z avec index alphabétique), **Playlists**, **Recherche** (avec la découverte YouTube Music : catégories et défilement infini) et **Plus** (sauvegarde, réglages, thème)
- Thème noir avec couleur d’accent au choix (orange par défaut, ou couleur de la pochette)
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
mini-proxy qui relaie les appels `music.youtube.com/youtubei/v1/*` et fournit l'audio des titres (`/audio/<id>`).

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

## App iPhone (IPA, à installer avec AltStore)

Le dossier `ios/` contient une petite app native qui affiche l'interface Sonae et confie la lecture
au lecteur audio de l'iPhone : **la musique continue écran verrouillé**, avec les commandes sur l'écran
de verrouillage. L'iPhone contacte YouTube Music lui-même : aucun proxy n'est nécessaire.

- À chaque modification de `ios/`, le workflow « Construire l'app iPhone (IPA) » compile l'app sur un Mac
  de GitHub et publie `Sonae.ipa` dans la version
  [sonae-ios](https://github.com/itsj1/Sonae/releases/tag/sonae-ios) (relançable depuis l'onglet Actions).
- Installation : ouvrez sur l'iPhone
  <https://github.com/itsj1/Sonae/releases/download/sonae-ios/Sonae.ipa>, puis Partager → AltStore
  (ou, dans AltStore, « My Apps » → « + » et choisissez le fichier).
- Avec un identifiant Apple gratuit, l'app expire au bout de 7 jours : AltStore la renouvelle
  automatiquement quand AltServer tourne sur votre ordinateur sur le même Wi-Fi.
- L'interface est chargée depuis GitHub Pages : les modifications du dossier `app/` arrivent dans l'app
  sans réinstaller l'IPA.

## Développement local

```bash
node proxy/dev-server.mjs
```

Puis ouvrez <http://localhost:8080> et mettez `http://localhost:8080` comme adresse de proxy dans les réglages.

## Limites connues

- **Lecture** : l'audio direct est désactivé par défaut, car YouTube refuse les serveurs de Cloudflare
  (« confirmez que vous n'êtes pas un robot »). Lorsqu'il est activé, le son est lu en « audio direct » : le proxy demande à YouTube Music le
  lien audio (client visionOS, comme Metrolist) et transmet le son (AAC). C'est ce qui permet
  l'écoute écran verrouillé, y compris sur iPhone. Si un titre ne passe pas ainsi, l'app bascule
  automatiquement sur le lecteur intégré officiel de YouTube, qui, lui, s'arrête écran verrouillé.
- **Fragilité de l'audio direct** : YouTube peut bloquer les serveurs de Cloudflare ou modifier le client
  visionOS à tout moment. Pour diagnostiquer, ouvrez `https://<votre-worker>/audio/<id-video>?info=1`.
- **Après une mise à jour de `proxy/worker.js`**, recopiez son contenu dans votre Worker Cloudflare
  (Edit code → coller → Deploy) : GitHub ne met à jour que l'app, pas le proxy.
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
