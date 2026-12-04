# Musée 2046, les réussites de l'Humanité

Nuit de l'Info 2026. Vous écrivez n'importe quoi dans le prompt d'une IA obscure, vous partez en 2046 et vous visitez, en défilant, un musée suspendu dans l'espace : six salles, une frise de vingt ans de vraies réussites, un tunnel vers vos souvenirs du futur.

## Lancer

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # version de production (Vercel ou tout hébergeur Node)
```

La version de production installe un service worker (mode hors ligne) : avant de revenir à `npm run dev` sur le même port, videz les données du site (DevTools → Application → Clear site data), sinon le navigateur sert l'ancienne version en cache.

## Comment c'est construit

- **Next.js 16**. Plus d'export statique : la route `src/app/api/chat/route.ts` tourne côté serveur pour garder secrète la clé Groq (`GROQ_API_KEY` dans `.env`, à recopier dans les variables d'environnement de l'hébergeur).
- **Lune**, la guide (`src/components/Guide.tsx`) : un shader WebGL (`src/chat/orb.ts`) et un chat branché sur `openai/gpt-oss-20b` via Groq, réponses en streaming.
- **three.js** : un seul nuage de 26 000 particules qui se transforme en chaque œuvre (ADN, sursaut radio, trou noir, miroir de James-Webb, engrenages, Terre, texte), un champ d'étoiles infini qui s'étire en traînées avec la vitesse, un tunnel temporel, bloom et aberration chromatique.
- **Les textes sont du vrai HTML placé dans le monde 3D** (même calcul que le `CSS3DRenderer` de three.js) : la caméra vole à travers eux. Ils restent nets, sélectionnables et lisibles par les lecteurs d'écran.
- **Lenis + GSAP** : Lenis lisse le défilement natif, GSAP pilote une seule boucle d'animation pour le défilement, la caméra, les lettres et le rendu, sans aucune désynchronisation.
- Le défilement est une timeline : `src/engine/path.ts` décrit chaque arrêt (position de caméra, focale, roulis, forme du nuage, année).
- Un coup de molette ou de doigt va au plus jusqu'à la salle suivante, sans la dépasser ; le suivant repart aussitôt (`src/engine/swipe.ts`).
- **Souvenirs à réparer** (`src/components/Repair.tsx`) : dans les salles 1 à 4, la sculpture arrive éclatée et le cartel a disparu. Le visiteur refait la découverte par une petite énigme tirée de la vraie science (apparier l'ARN guide et trouver le signal GG de Cas9, redresser la courbe dispersée du sursaut radio, choisir les quatre télescopes les plus éloignés qui voient M87, tendre les cinq couches du pare-soleil de James-Webb) et la sculpture se recolle grain par grain.
- **Le ciel des visiteurs** (`src/components/Sky.tsx`, `src/app/api/stars/route.ts`) : à la fin, le visiteur écrit une réussite qu'il espère pour 2046. Lune la modère et en écrit le cartel, les particules forment son titre, et elle devient une étoile partagée par tous. Une étoile pâlit si personne ne clique « Je m'en souviens ».

### Le ciel partagé (Supabase)

Sans configuration, le ciel vit en mémoire du serveur : il marche en local mais se vide au redémarrage, et n'est pas partagé sur Vercel. Pour le partager :

1. Créez un projet Supabase et exécutez `supabase/stars.sql` dans son éditeur SQL.
2. Ajoutez `SUPABASE_URL` et `SUPABASE_SECRET_KEY` (clé secrète, jamais la clé publique côté client) dans `.env` et chez l'hébergeur.
3. Pour retirer une étoile, cochez `hidden` dans l'éditeur de table.

| Fichier | Rôle |
|---|---|
| `src/content/visit.ts` | Tous les textes des salles, la frise, les sources |
| `src/components/Museum.tsx` | Le HTML : plaques, interface, plan de la visite |
| `src/engine/path.ts` | La chorégraphie de la caméra |
| `src/engine/shapes.ts` | Les formes que prend le nuage de particules |
| `src/engine/scene.ts` | La scène three.js et ses shaders |
| `src/engine/start.ts` | La boucle : défilement, caméra, plaques 3D, interface |

## Hors ligne et réseau faible (défi Getlink)

Le musée reste utile quand le réseau disparaît, et le dit clairement.

- **Service worker** (`public/sw.js`, production seulement) : à la première visite en ligne, il garde les pages `/` et `/en`, les scripts (y compris le moteur 3D chargé à la demande), les polices et les enregistrements du narrateur déjà écoutés. Les visites suivantes s'ouvrent depuis le cache et se mettent à jour en arrière-plan.
- **Trois états réseau** (`src/net.ts`) : `navigator.onLine` ne suffit pas, le musée interroge le serveur toutes les 10 s. Pas de réponse : **hors ligne** ; réponse lente : **réseau faible**. Un bandeau (`src/components/Offline.tsx`, FR/EN, `role="status"`) explique ce qui marche encore, puis annonce le retour en ligne.
- **Lune hors ligne** (`src/chat/offline.ts`) : sans réseau, elle répond avec les textes du musée déjà sur l'appareil (une année, une salle, ou les mots de la question), avec ses boutons « Y aller », et le signale. Son statut passe à « hors ligne, archives seulement » et la dictée est désactivée.
- **Le ciel des visiteurs** : le dernier ciel vu reste affiché hors ligne ; un souhait écrit sans réseau est gardé sur l'appareil, puis envoyé et allumé dès le retour du réseau.

**Lien avec le défi Getlink.** La carte 2022 de la frise (ElecLink, l'électricité qui traverse le tunnel sous la Manche) ouvre [le compagnon de traversée](https://getlink-eurotunnel-eight.vercel.app) ([dépôt](https://github.com/bedy180/Getlink-Eurotunnel)), qui renvoie au musée à l'arrivée.

## Accessibilité

- **Son** : activé d'office (le navigateur peut le retenir jusqu'au premier clic, toucher ou appui sur une touche) ; deux boutons en haut coupent la musique (synthétisée dans `src/audio/music.ts`) et la lecture à voix haute (`src/audio/narrator.ts`).
- **Voix** : un narrateur ElevenLabs, enregistré une fois pour toutes dans `public/voice/fr/` (`npm run voice`, avec `ELEVENLABS_API_KEY` dans `.env` ; le site n'a pas besoin de la clé). Les textes à dire sont dans `src/audio/lines.fr.json` : après avoir modifié un texte du musée, copiez-y la ligne signalée dans la console, puis relancez `npm run voice`. Une ligne sans enregistrement reste muette (les voix du navigateur sonnent trop robotiques).
- **English** : `/en`, et le bouton EN/FR en haut change de langue sur place, sans recharger ni quitter la salle. Textes dans `src/content/visit.ts` et en tête de chaque composant ; le narrateur anglais s'enregistre avec `npm run voice -- --lang=en` (lignes dans `src/audio/lines.en.json`, à régénérer avec `scripts/list-lines.js` après un changement de texte).
- **Mode calme** (bouton en haut à droite, activé d'office si le système demande moins d'animations) : le même musée en page de lecture classique, la 3D se contente de suivre doucement.
- Sans JavaScript ou sans WebGL, la page s'affiche directement en mode calme.
- Navigation au clavier, plan de la visite en boîte de dialogue native, contrastes vérifiés, `lang="fr"`.


## Licence

Code sous licence MIT. Polices Big Shoulders et Newsreader sous licence SIL OFL, auto-hébergées. Aucune image externe : tout le décor est généré par le code. Tout ce qui est daté après 2026 est une fiction, signalée comme telle sur la page ; les faits réels sont sourcés dans le site.
