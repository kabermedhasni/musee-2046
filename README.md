# Musée 2046, les réussites de l'Humanité

Nuit de l'Info 2026. Vous écrivez n'importe quoi dans le prompt d'une IA obscure, vous partez en 2046 et vous visitez, en défilant, un musée suspendu dans l'espace : six salles, une frise de vingt ans de vraies réussites, un tunnel vers vos souvenirs du futur.

## Lancer

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # version de production (Vercel ou tout hébergeur Node)
```

## Comment c'est construit

- **Next.js 16**. Plus d'export statique : la route `src/app/api/chat/route.ts` tourne côté serveur pour garder secrète la clé Groq (`GROQ_API_KEY` dans `.env`, à recopier dans les variables d'environnement de l'hébergeur).
- **Lune**, la guide (`src/components/Guide.tsx`) : un shader WebGL (`src/chat/orb.ts`) et un chat branché sur `openai/gpt-oss-20b` via Groq, réponses en streaming.
- **three.js** : un seul nuage de 26 000 particules qui se transforme en chaque œuvre (ADN, sursaut radio, trou noir, miroir de James-Webb, engrenages, Terre, texte), un champ d'étoiles infini qui s'étire en traînées avec la vitesse, un tunnel temporel, bloom et aberration chromatique.
- **Les textes sont du vrai HTML placé dans le monde 3D** (même calcul que le `CSS3DRenderer` de three.js) : la caméra vole à travers eux. Ils restent nets, sélectionnables et lisibles par les lecteurs d'écran.
- **Lenis + GSAP** : Lenis lisse le défilement natif, GSAP pilote une seule boucle d'animation pour le défilement, la caméra, les lettres et le rendu, sans aucune désynchronisation.
- Le défilement est une timeline : `src/engine/path.ts` décrit chaque arrêt (position de caméra, focale, roulis, forme du nuage, année).

| Fichier | Rôle |
|---|---|
| `src/content/visit.ts` | Tous les textes des salles, la frise, les sources |
| `src/components/Museum.tsx` | Le HTML : plaques, interface, plan de la visite |
| `src/engine/path.ts` | La chorégraphie de la caméra |
| `src/engine/shapes.ts` | Les formes que prend le nuage de particules |
| `src/engine/scene.ts` | La scène three.js et ses shaders |
| `src/engine/start.ts` | La boucle : défilement, caméra, plaques 3D, interface |

## Accessibilité

- **Mode calme** (bouton en haut à droite, activé d'office si le système demande moins d'animations) : le même musée en page de lecture classique, la 3D se contente de suivre doucement.
- Sans JavaScript ou sans WebGL, la page s'affiche directement en mode calme.
- Navigation au clavier, plan de la visite en boîte de dialogue native, contrastes vérifiés, `lang="fr"`.

## Licence

Code sous licence MIT. Polices Big Shoulders et Newsreader sous licence SIL OFL, auto-hébergées. Aucune image externe : tout le décor est généré par le code. Tout ce qui est daté après 2026 est une fiction, signalée comme telle sur la page ; les faits réels sont sourcés dans le site.
