# js-apiserver

API REST de gestion de personnages de la mythologie grecque, réalisée avec Node.js et Express (modules ECMAScript). L'application expose des données JSON et des images binaires. Elle ne contient pas de moteur de rendu HTML.

## Fonctionnalités

- Liste, consultation, création, remplacement, modification partielle et suppression de personnages.
- Relations de parenté, fratrie, amour, haine et divinité tutélaire, représentées par des identifiants.
- Téléversement, consultation, remplacement et suppression des images (PNG, JPEG et WebP).
- Vérification de la somme des statistiques d'une équipe et simulation de combats entre deux serveurs.
- Persistance dans un fichier JSON et un répertoire d'images ; identifiants UUID v4.
- Réutilisation des modèles, services, repositories et de la politique de cache du paquet NPM privé.

## Installation

Prérequis : Git, Node.js, npm et, de préférence, nvm pour sélectionner la version de Node.js.

```bash
git clone git@git.ig-edu.univ-paris13.fr:e12110037/js-apiserver.git
cd js-apiserver
nvm install
nvm use
```

Le projet consomme le paquet privé `@e12110037/js-npmpackage`, hébergé dans la Package Registry du GitLab universitaire (projet 604). Le fichier `.npmrc` versionné configure le scope et lit le jeton depuis l'environnement.

Pour une installation locale, créer un fichier `.env` à la racine (ou définir directement la variable d'environnement avec un jeton de lecture autorisé) :

```dotenv
REGISTRY_CONSUMER_NPM_TOKEN="REMPLACER_PAR_LE_JETON_DE_LECTURE"
```

Puis, dans le terminal utilisé pour installer le projet :

```bash
set -a
. ./.env
set +a
npm ci
```

Ne pas versionner le fichier `.env` ni un jeton. En CI GitLab, la variable protégée et masquée `REGISTRY_CONSUMER_NPM_TOKEN` doit être disponible sur la branche exécutée.

## Démarrage

Depuis la racine du dépôt :

```bash
export JS_DATA_DIR_PATH="$PWD/data"
PORT=8080 npm start
```

`JS_DATA_DIR_PATH` doit désigner un chemin absolu accessible en lecture et en écriture. Le serveur crée le répertoire, le fichier `characters.json` et le sous-répertoire `pictures/` s'ils n'existent pas. Le port par défaut est 3000 ; les exemples utilisent 8080, également attendu par les clients Vue et Electron par défaut.

Le dépôt contient des données de démonstration et des images dans `data/`. Pour générer une équipe de départ dans un stockage distinct et vide :

```bash
export JS_DATA_DIR_PATH="$(mktemp -d)"
PORT=8080 npm run start:seeds
```

Le jeu de départ comporte 20 personnages, dont 10 humains et 10 divinités, pour un total de 4800 points. Le seeding et la présence d'images sont deux opérations distinctes.

Redémarrage automatique lors d'une modification du code serveur :

```bash
PORT=8080 npm run start:watch
```

## Routes HTTP

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/info` | Version et nom de l'équipe |
| GET | `/characters` | Liste des personnages |
| GET | `/characters/:sub` | Personnage identifié par son UUID |
| POST | `/characters` | Création (201) |
| PUT | `/characters/:sub` | Remplacement complet |
| PATCH | `/characters/:sub` | Modification partielle |
| DELETE | `/characters/:sub` | Suppression (204) |
| GET | `/pictures/:picture_id` | Données binaires et type MIME de l'image |
| POST | `/check_rules` | Somme des statistiques, au format `{"sum": ...}` |
| POST | `/fight` | Résultat et détail du combat entre deux équipes |

Les routes de modification acceptent du JSON ou un formulaire multipart pour transmettre le fichier `picture`. Les statistiques sont `strength`, `beauty`, `politics` et `vitality`. Les relations utilisent `parent_subs`, `sibling_subs`, `love_subs`, `hate_subs` et `tutelary_deity_subs`. Les URL d'images locales sont sérialisées sous forme d'URL absolues dans les réponses de l'API.

## Exemples de requêtes

```bash
curl -i http://localhost:8080/info
curl -s http://localhost:8080/characters
curl -s -X POST http://localhost:8080/check_rules
```

Création d'un personnage (à effectuer de préférence sur des données de test) :

```bash
curl -X POST http://localhost:8080/characters \
  -H 'Content-Type: application/json' \
  -d '{"name":"Personnage de test","is_deity":false,"strength":40,"beauty":45,"politics":30,"vitality":55}'
```

Pour modifier une image, remplacer `SUB` et le chemin du fichier par les valeurs réelles :

```bash
curl -X PATCH http://localhost:8080/characters/SUB \
  -F 'picture=@/chemin/vers/image.webp;type=image/webp'
```

Pour une bataille, les deux URL doivent correspondre à des API accessibles depuis le serveur exécutant le combat, disposant des routes `/info` et `/characters`. Par exemple, lancer deux instances sur les ports 8080 et 8081 avec deux répertoires de données distincts, puis :

```bash
curl -X POST http://localhost:8080/fight \
  -H 'Content-Type: application/json' \
  -d '{"team_1_base_url":"http://localhost:8080","team_2_base_url":"http://localhost:8081"}'
```

Le combat vérifie les règles de composition des équipes. Pour deux équipes conformes, neuf personnages distincts sont tirés au sort par équipe. Une statistique commune est choisie par duel. Le score est le pourcentage de cette statistique divisé par la durée de récupération des personnages du serveur, en millisecondes. Les résultats détaillent les calculs, les victoires et les éventuelles disqualifications.

## Images et maintenance

Avec le serveur démarré :

```bash
npm run seed:pictures -- /chemin/vers/images http://localhost:8080
```

Le script associe les fichiers aux noms des personnages et ignore ceux qui possèdent déjà une image.

```bash
npm run check:pictures
```

Ce script détecte les images locales orphelines et manquantes pour le stockage désigné par `JS_DATA_DIR_PATH`. L'option `--quarantine` déplace les images orphelines dans un dossier de quarantaine ; ne l'utiliser qu'après vérification du rapport.

## Tests

```bash
npm run test:ci
```

La suite utilise `node:test` et couvre notamment les routes et leurs erreurs HTTP, les images, la persistance, les écritures concurrentes, les règles d'équipe, les combats et les en-têtes HTTP. Le pipeline GitLab installe les dépendances avec `npm ci` et exécute le même script.

## Structure

- `src/main.js` : démarrage, initialisation du stockage et port.
- `src/app.js` : application Express, routes, middlewares et erreurs JSON.
- `src/routes/` : contrôleurs HTTP.
- `data/` : jeu de données et images de démonstration.
- `scripts/` : import et vérification des images.
- `tests/` et `test-utils/` : tests et utilitaires de test.
- `js-npmpackage` : logique métier et persistance mutualisées.

Les clients `js-webapp` et `js-desktop` consomment cette API. Le serveur `js-webserver` réutilise la même logique métier, mais rend des pages HTML.

## Auteur

Lyes DJEMAA — Master 2 P2S, Université Sorbonne Paris Nord.

TP de développement JavaScript avancé ubiquitaire — équipe **Les uniques LYuuss**.
