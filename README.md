# Sonae

**Sonae** est un lecteur **YouTube Music** pour iPhone (et pour le navigateur), au design sombre
inspiré de l'ancienne app Musi. Il fonctionne de deux façons :

- **App iPhone** (fichier `Sonae.ipa`, installée avec Sideloadly ou AltStore) : la musique
  **continue écran verrouillé**, avec les commandes sur l'écran de verrouillage et dans le Centre de contrôle.
- **Application web** (PWA) publiée sur GitHub Pages : <https://itsj1.github.io/Sonae/>, à ajouter
  à l'écran d'accueil comme un raccourci.

Sonae est inspiré de [Metrolist](https://github.com/MetrolistGroup/Metrolist), un client YouTube Music
pour Android écrit en Kotlin. Sa façon de dialoguer avec YouTube Music (l'API interne « InnerTube »)
a été réécrite en JavaScript pour l'interface, et en Swift pour la lecture sur iPhone.

> Projet personnel, indépendant et non officiel : il n'est affilié ni à Metrolist, ni à YouTube/Google.
> Distribué sous licence **GPL-3.0**, comme Metrolist.

---

## Sommaire

1. [L'objectif de départ](#lobjectif-de-départ)
2. [Ce qui a été essayé, et ce qui n'a pas marché](#ce-qui-a-été-essayé-et-ce-qui-na-pas-marché)
3. [La solution retenue](#la-solution-retenue)
4. [Fonctionnalités](#fonctionnalités)
5. [Installer l'app sur iPhone](#installer-lapp-sur-iphone)
6. [Utiliser la version web](#utiliser-la-version-web)
7. [Mises à jour](#mises-à-jour)
8. [Vos données](#vos-données)
9. [Limites connues](#limites-connues)
10. [Pour les développeurs](#pour-les-développeurs)

---

## L'objectif de départ

L'idée était simple : partir du code de Metrolist pour obtenir **une application web installable (PWA)**,
hébergée gratuitement sur GitHub et accessible depuis un **raccourci sur l'écran d'accueil**, sans passer
par l'App Store.

Metrolist est une app Android native : son code ne peut pas tourner tel quel dans un navigateur. La logique
utile (recherche, pages artiste/album/playlist, radio, paroles…) a donc été réécrite en JavaScript.

## Ce qui a été essayé, et ce qui n'a pas marché

### 1. La PWA avec le lecteur YouTube intégré — marche, mais s'arrête écran verrouillé

Une page web ne peut pas interroger YouTube Music directement (le navigateur bloque les requêtes vers un
autre site). Un petit **relais Cloudflare** (`proxy/worker.js`, gratuit) a été mis en place pour la
recherche et les pages. Le son, lui, était joué par **le lecteur officiel de YouTube intégré à la page**.

Résultat : tout fonctionne écran allumé, mais **sur iPhone, Safari met ce lecteur en pause dès que l'écran
se verrouille**. C'est voulu par Apple et YouTube (l'écoute en arrière-plan est réservée à YouTube Premium),
et aucune page web ne peut l'empêcher.

Deux parades ont été ajoutées, sans vraiment régler le problème :
- une **relance automatique** juste après le verrouillage (inefficace sur iPhone) ;
- une option **« Garder l'écran allumé pendant la lecture »** (fiable, mais l'écran reste allumé).

### 2. L'« audio direct » par Cloudflare — bloqué par YouTube

Pour lire écran verrouillé, il faut un lecteur audio classique, et donc le lien direct du fichier audio.
Le relais Cloudflare a été modifié pour le demander à YouTube Music, comme le fait Metrolist (en se
présentant comme l'app YouTube de l'Apple Vision Pro), puis pour transmettre le son à la page.

Résultat : **YouTube refuse les serveurs de Cloudflare** et répond « Sign in to confirm you're not a bot »
(« connectez-vous pour confirmer que vous n'êtes pas un robot »). YouTube reconnaît les adresses des
hébergeurs et exige une connexion à un compte.

Nous n'avons **pas** cherché à contourner cette vérification : c'est une protection anti-robots de YouTube,
et la contourner n'est ni fiable ni acceptable. L'audio direct a donc été **désactivé par défaut**
(il reste une option expérimentale dans les réglages de la version web).

### 3. AltStore — échec de connexion sous Windows

Pour installer l'app iPhone (voir plus bas), AltStore a d'abord été essayé : la connexion au compte Apple
échouait sous Windows. **Sideloadly** a fonctionné du premier coup et est désormais la méthode conseillée.

## La solution retenue

Une **petite app iPhone native** (dossier `ios/`), compilée automatiquement par GitHub :

- elle affiche l'interface web de Sonae (chargée depuis GitHub Pages) ;
- elle confie la lecture au **lecteur audio de l'iPhone** (AVPlayer), autorisé à jouer en arrière-plan ;
- c'est **l'iPhone lui-même**, depuis votre propre connexion, qui demande le son à YouTube Music :
  pas de serveur intermédiaire, donc pas de blocage « robot », et plus besoin du relais Cloudflare.

```
┌──────────────── iPhone ────────────────┐
│  App Sonae                              │
│  ┌──────────────┐   messages   ┌──────┐ │      YouTube Music
│  │ Interface    │ ───────────▶ │ Lec- │ │ ───▶ (recherche, pages,
│  │ web (Pages)  │ ◀─────────── │ teur │ │       flux audio)
│  └──────────────┘   événements │ natif│ │
│                                └──────┘ │
└─────────────────────────────────────────┘
```

L'interface étant chargée depuis GitHub Pages, **chaque amélioration du design arrive dans l'app sans
réinstallation**. Seules les modifications du dossier `ios/` demandent une nouvelle IPA.

## Fonctionnalités

**Navigation (4 onglets)**
- **Favoris** — page d'ouverture : titres aimés classés de A à Z, index alphabétique à droite
  (avec bulle de lettre), recherche dans les favoris en tirant la liste vers le bas, lecture aléatoire.
- **Playlists** — vos playlists (pochettes en mosaïque), albums/artistes/playlists enregistrés,
  « Ajoutés récemment » et « Écoutés récemment ».
- **Recherche** — suggestions, historique, filtres (titres, vidéos, albums, artistes, playlists),
  catégories et suggestions YouTube Music en défilement infini.
- **Plus** — sauvegarde et transfert, réglages, thème, historique, à propos.

**Lecture**
- Mini-lecteur (précédent, lecture/pause, suivant) et écran de lecture animé (ouverture, fermeture,
  fermeture en glissant vers le bas).
- Fond de l'écran de lecture teinté par la couleur de la pochette.
- Barre de progression et **barre de volume reliée au volume de l'iPhone** (app iPhone) : les boutons latéraux la font bouger, et elle règle le volume du téléphone.
- **Lecture aléatoire par défaut** : toucher un titre le lance puis mélange la suite (désactivable dans Réglages ; le bouton ▶ « Lire » garde l'ordre).
- File d'attente réorganisable, **aléatoire** (désactiver rétablit l'ordre d'origine),
  **répéter le titre**, **radio automatique** quand la file se termine.
- **Paroles synchronisées** (LRCLIB), avec repli sur les paroles de YouTube Music.
- Écran de verrouillage et Centre de contrôle synchronisés avec le titre réellement joué.

**Gestes et personnalisation**
- **Glisser un titre vers la gauche** pour l'ajouter (ou le retirer) des favoris, sans passer par le menu ⋮.
- Thème noir avec 8 couleurs d'accent, ou couleur « dynamique » tirée de la pochette.
- Choix de l'animation des boutons Aléatoire/Répéter (Rebond par défaut, Rotation, Onde, Point lumineux).
- Langue et pays des contenus choisis dans une liste (roulette sur iPhone).

## Installer l'app sur iPhone

L'app est compilée par GitHub à chaque modification du dossier `ios/` et publiée ici :
**<https://github.com/itsj1/Sonae/releases/download/sonae-ios/Sonae.ipa>**

### Avec Sideloadly (Windows ou Mac, conseillé)

1. Installez **iTunes** et **iCloud** depuis le **site d'Apple** (pas les versions du Microsoft Store),
   puis connectez-vous une fois à iCloud.
2. Installez **Sideloadly** depuis [sideloadly.io](https://sideloadly.io) et branchez l'iPhone
   (déverrouillé, « Se fier à cet ordinateur »).
3. Téléchargez `Sonae.ipa` sur l'ordinateur et glissez-le dans Sideloadly.
4. Saisissez votre identifiant Apple, puis **Start** (un code à 6 chiffres peut être demandé).
5. Sur l'iPhone : **Réglages → Général → VPN et gestion de l'appareil** → votre identifiant →
   **Faire confiance**. Sur iOS 16 et plus, activez aussi **Réglages → Confidentialité et sécurité →
   Mode développeur**.

### Avec AltStore

Ouvrez le lien de l'IPA sur l'iPhone, puis **Partager → AltStore** (ou, dans AltStore, **My Apps → +**).
AltServer doit tourner sur l'ordinateur, sur le même Wi-Fi.

### Le renouvellement tous les 7 jours

Avec un identifiant Apple gratuit, Apple limite les apps installées ainsi à **7 jours**. Pour renouveler,
refaites l'installation avec le même fichier et le même identifiant (Sideloadly), ou laissez AltStore le
faire automatiquement. **Vos favoris et playlists sont conservés** : ils ne sont perdus que si vous
supprimez l'app. Le compte gratuit est aussi limité à 3 apps installées de cette façon.

## Utiliser la version web

Ouvrez **<https://itsj1.github.io/Sonae/>**, puis ajoutez-la à l'écran d'accueil :
- **iPhone (Safari)** : Partager → **Sur l'écran d'accueil** ;
- **Android (Chrome)** : menu ⋮ → **Installer l'application** ;
- **Ordinateur (Chrome/Edge)** : icône d'installation dans la barre d'adresse.

La version web a besoin du **relais Cloudflare** pour parler à YouTube Music
(l'app iPhone, elle, n'en a pas besoin) :

1. Créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com).
2. **Workers & Pages → Create → Create Worker**, nommez-le par exemple `sonae-proxy`, puis **Deploy**.
3. **Edit code**, remplacez tout par le contenu de `proxy/worker.js`, puis **Deploy**.
4. **Settings → Variables and Secrets** → ajoutez `ALLOWED_ORIGIN` = `https://itsj1.github.io`
   (seul votre site pourra utiliser le relais).
5. Donnez l'adresse du Worker à l'app, au choix :
   - dans l'app : **Plus → Réglages → Adresse du proxy → Enregistrer et tester** ;
   - pour tous vos appareils : dans GitHub, **Settings → Secrets and variables → Actions → Variables**,
     créez `PROXY_URL`, puis relancez le workflow « Déployer sur GitHub Pages ».

Rappel : dans Safari sur iPhone, la musique s'arrête quand l'écran se verrouille (voir plus haut).

## Mises à jour

- **Interface** : chaque modification du dossier `app/` est publiée sur GitHub Pages. Chaque version porte
  un numéro ; à l'ouverture, l'app vérifie s'il en existe une plus récente et se recharge seule, jamais
  pendant la lecture. Si besoin, fermez complètement l'app puis rouvrez-la.
- **App iPhone** : une modification du dossier `ios/` produit une nouvelle `Sonae.ipa`, à réinstaller
  comme pour un renouvellement.
- **Relais Cloudflare** : GitHub ne met pas à jour votre Worker. Après une modification de
  `proxy/worker.js`, recopiez-le dans Cloudflare (Edit code → coller → Deploy).

## Vos données

- Il n'y a **pas de connexion à un compte Google** : favoris, playlists, éléments enregistrés et historique
  sont stockés **sur l'appareil**.
- **Plus → Sauvegarde et transfert** permet d'exporter et d'importer ces données. Dans l'app iPhone,
  l'export ouvre la feuille de partage d'iOS (Enregistrer dans Fichiers, AirDrop, Messages…). L'import **ajoute** les
  titres à ceux déjà présents, sans rien effacer ni créer de doublons.
- L'app iPhone et la version Safari ont chacune leurs propres données.
- Les sauvegardes de Musi (code de sauvegarde) ne sont pas lisibles : Musi ne propose aucun moyen public de
  les récupérer. Une liste de titres peut en revanche être convertie en fichier d'import.

## Limites connues

- **Dépendance à YouTube** : Sonae utilise l'API interne de YouTube Music, comme Metrolist. Pour lire le son,
  l'app iPhone se présente comme l'app YouTube de l'Apple Vision Pro ; YouTube peut changer cela à tout
  moment. Si un titre ne passe pas, l'app affiche un message et passe au suivant.
- **Version web sur iPhone** : arrêt de la musique écran verrouillé (seule l'app iPhone l'évite).
- **Audio direct par Cloudflare** : bloqué par YouTube (voir plus haut), désactivé par défaut.
- **« Sign in to confirm you're not a bot »** : YouTube limite parfois la lecture directe. Sonae ne contourne
  pas cette vérification : elle cesse ses demandes (5 minutes, puis jusqu'à 30 si le refus se répète, ou jusqu'au changement de réseau) et passe par le lecteur officiel de
  YouTube (écran allumé), puis revient à la lecture normale.
- **Volume** : la barre est reliée au volume de l'iPhone grâce à un curseur système invisible (seul moyen
  qu'offre iOS) ; la bulle de volume d'iOS ne s'affiche donc pas pendant que Sonae est ouverte.

## Pour les développeurs

### Lancer en local

```bash
node proxy/dev-server.mjs
```

Puis ouvrez <http://localhost:8080> et indiquez `http://localhost:8080` comme adresse de proxy
dans les réglages. Le serveur sert l'interface et joue le rôle du relais.

### Structure

```
app/                     interface (PWA), publiée sur GitHub Pages
  index.html             structure de la page
  styles.css             thème sombre, animations
  config.js              adresse du relais (remplie par le workflow via PROXY_URL)
  js/api.js              client InnerTube + lecture des réponses (portage de Metrolist)
  js/player.js           file d'attente, radio, lecteurs (YouTube intégré, audio direct, natif iPhone)
  js/store.js            stockage local (bibliothèque, réglages, session)
  js/app.js              vues, navigation, gestes
  sw.js                  service worker (démarrage hors ligne)
  manifest.webmanifest   nom, icônes, raccourcis
ios/                     app iPhone native
  project.yml            projet Xcode (généré par XcodeGen)
  Sonae/WebViewController.swift   affiche l'interface, pont JavaScript ↔ iPhone
  Sonae/NativePlayer.swift        lecteur audio (arrière-plan, écran de verrouillage)
  Sonae/InnerTube.swift           appels à YouTube Music depuis l'iPhone
proxy/
  worker.js              relais pour Cloudflare Workers (version web uniquement)
  dev-server.mjs         serveur local (interface + relais)
.github/workflows/
  pages.yml              publie app/ sur GitHub Pages (avec numéro de version)
  ios.yml                compile l'app iPhone et publie Sonae.ipa (version « sonae-ios »)
```

### Pont entre l'interface et l'app iPhone

Dans l'app iPhone, l'interface envoie des commandes avec
`window.webkit.messageHandlers.sonae.postMessage({ cmd, … })` (`load`, `updateQueue`, `play`, `pause`,
`seek`, `next`, `prev`, `repeat`, `volume`, `sysVolumeGet`, `sysVolumeSet`, `innertube`) et reçoit les événements du lecteur via
`window.__sonaeEvent({ type, … })` (`state`, `time`, `track`, `error`, `queueEnd`). Le lecteur natif fait
foi sur le titre réellement joué ; l'interface se réaligne sur lui.

## Licence et crédits

- Licence **GPL-3.0** (voir `LICENSE`).
- Logique YouTube Music reprise de [Metrolist](https://github.com/MetrolistGroup/Metrolist) (GPL-3.0).
- Paroles synchronisées : [LRCLIB](https://lrclib.net).
- Design inspiré des codes de l'ancienne app Musi (sans reprendre son nom ni son logo).
