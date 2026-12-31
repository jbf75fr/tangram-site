# tangram-site

Site vitrine de tangram.cx, publié sur https://tangram.cx. L'application est sur https://app.tangram.cx (dépôt `tangram-cx`).

## Organisation

| Dossier | Contenu |
|---|---|
| `maquette/` | Pages de la maquette Claude Design (source du contenu et du design) et photos d'origine |
| `outils/construire.py` | Fabrique le site publié à partir de la maquette |
| `ressources/` | Police Figtree, icônes, image d'aperçu pour les réseaux sociaux, script du site (`js/site.js`), images des signatures mail (`signature/`, servies à la racine : `tangram.cx/signature-carre.png`, `logo-signature.png`, `signature-linkedin.png` et `signature-rendez-vous.png`, à ne jamais renommer ni supprimer, les mails déjà envoyés les chargent) |
| `public/` | Site publié (fabriqué, ne pas modifier à la main) |
| `api/contact.js` | Envoi du formulaire (essai, devis ou question) par e-mail (Brevo) ; l'objet du mail dit la demande |
| `vercel.json` | Adresses propres, redirections vers l'application, en-têtes de sécurité |
| `.claude/skills/unslop/` | Skill pour Claude Code qui repère dans une page ce qui fait « fait par une IA » (dégradés violets, lueurs, émojis, espacements irréguliers, textes trop vendeurs) et le corrige passe par passe ; s'utilise avec `/unslop` ; jamais publié sur le site (Vercel ne sert que `public/`) |

## Changer un texte (sans Claude)

1. Sur GitHub, ouvrir le dossier `maquette/`, puis la page à corriger (voir le tableau ci-dessous).
2. Cliquer sur le crayon (« Edit this file ») en haut à droite du fichier.
3. Retrouver la phrase avec Ctrl+F (Cmd+F sur Mac), la corriger, sans toucher aux balises qui l'entourent (`<p ...>`, `</p>`...).
4. Cliquer sur « Commit changes... », laisser « Commit directly to the main branch », puis « Commit changes ».
5. Le site se refabrique tout seul (onglet « Actions », environ une minute), puis Vercel le met en ligne.

Si la fabrication échoue (croix rouge dans « Actions », e-mail de GitHub), le site en ligne ne change pas : le message d'erreur dit pourquoi (par exemple un tiret long ou un point médian interdit).

| Page du site | Fichier |
|---|---|
| Accueil | `maquette/V2.dc.html` |
| Fonctionnalités | `maquette/Solution.dc.html` |
| Enquêtes RH | `maquette/EnquetesRH.dc.html` |
| Offres (ancienne page Tarifs, `/tarifs` redirige vers `/offres`) | `maquette/Offres.dc.html` |
| Sécurité | `maquette/Securite.dc.html` |
| Mentions légales | `maquette/MentionsLegales.dc.html` |
| CGV, CGU, accord de traitement des données | `maquette/CGV.dc.html`, `CGU.dc.html`, `TraitementDonnees.dc.html` (à faire relire par un juriste ; à mettre à jour à chaque nouveau prestataire) |
| Politique de confidentialité | `maquette/Confidentialite.dc.html` (à tenir à jour à chaque nouveau traitement de données de l'application ou du site) |
| Secteurs | `maquette/SecteurPublic.dc.html`, `Banque`, `Assurance`, `Tourisme`, `Distribution`, `Transport`, `Telecoms`, `Energie`, `Logement`, `Enseignement`, `Instituts` |
| Page introuvable (404) | `maquette/Introuvable.dc.html` |

Les titres et descriptions qui apparaissent dans Google sont dans `outils/construire.py` (listes `PAGES` et `SECTEURS`), modifiables de la même façon.

Ne jamais modifier `public/` : il est refabriqué à chaque changement, la modification serait perdue.

Pour les changements plus importants (mise en page, nouvelle section), passer par la maquette Claude Design puis demander à Claude de mettre le site à jour.

Design (piste « Lumière », 10/12/2026) : les pages de `maquette/` sont dessinées pour un ordinateur. La version téléphone est calculée par `construire.py` (fonction `adapter_etroit`) : sous 900 px de large, une colonne, marges de 16 px, titres réduits. Un visuel qui ne se range pas bien tout seul reçoit une classe dans la maquette et ses règles dans le bloc `<style>` de sa page (exemple : `constat-pile` sur l'accueil). Une case étalée sur plusieurs colonnes (`grid-column: span N`) repasse à `auto` sur téléphone, sinon elle recrée une seconde colonne et la grille déborde de l'écran (bandeau sombre de l'accueil, 20/12/2026). En-tête des petits téléphones : logo, bouton et espaces réduits ; sous 340 px, « Essayer gratuitement » est caché (il reste dans le menu). Styles communs (en-tête, menus Secteurs et téléphone) : `ressources/commun.css`. Sur ordinateur (900 px et plus), tout le site est affiché à 90 % (`html{zoom:.9}` dans `ressources/commun.css`, 10/12/2026, comme le zoom du navigateur à 90 %, jugé plus lisible) ; la version téléphone ne change pas, et les planches de la maquette Claude Design portent le même `zoom: 0.9` sur leur racine. Passage d'un bloc à l'autre (10/12/2026) : chaque section a un fond en dégradé qui rejoint la couleur de ses voisines sur 200 px en haut et en bas, et ses halos sont posés dans un calque masqué en fondu (`mask-image`) pour ne plus être coupés net ; plus de filet entre les sections ni au-dessus du pied de page. Style verre (14/12/2026) : en-tête en barre de verre dépoli qui flotte au-dessus de la page (`.entete-ligne`), la première section passant dessous (`#contenu>section:first-child`) ; cartes, coches et ombres en verre écrites dans la maquette. En-tête : « Se connecter » (contour) et « Essayer gratuitement » (jaune, `entete-jaune`, vers `V2.dc.html#essai`) sur les 23 pages ; sous 1024 px, logo, « Essayer gratuitement » (`entete-contact-mob`) et bouton du menu ; « Nous contacter » est dans le pied de page. Attention : le flou (`backdrop-filter`) de la barre sert de cadre aux éléments fixes qu'elle contient, il est donc retiré quand le menu du téléphone est ouvert. Retouches du 16/12/2026 : plus de sur-titre au-dessus des titres (le grand titre de chaque page est le `h1`), aucun mot en italique dans un titre, sections espacées de 130 px en haut et en bas ; le mot fort du titre de l'accueil (« Agissez ») est surligné en jaune de la marque (dégradé `#ffe45c` sur le bas du mot), au plus une fois par page ; un seul bouton d'appel par section ; menus de l'en-tête en 16 px, encre, la page ouverte en violet gras, sans soulignement (`.nav-principale` dans `ressources/commun.css`). Page Fonctionnalités (`Solution.dc.html`) : en tête, le parcours en cinq étapes (son trait pointillé, classe `parcours-trait`, est caché sur téléphone), puis les fonctionnalités, la courbe avec la carte d'action, la citation, l'assistant (classes `assist-grille`, `assist-fenetre`, `assist-panneau`, empilés sur téléphone) et « Et aussi ». La section 05 (alertes) montre un téléphone qui reçoit deux notifications, avec la carte « Vos seuils » posée devant (classes `alerte-scene`, `alerte-tel`, `alerte-seuils`, empilées sur téléphone). Passe « unslop » de l'accueil (19/12/2026) : titres en 600, plus de majuscules espacées, constat sans vignettes, bandeau sombre en encre unie, « Pour qui » en une grande carte (classe `pourqui-grande`) et trois petites, verre retiré des cartes, boutons du haut empilés sur téléphone (classe `heros-actions`) ; les deux classes ont leurs règles dans le `<style>` de `V2.dc.html`. Même passe sur Fonctionnalités (19/12/2026) : titres en 600, plus de numéros 01 à 10 au-dessus des titres (les étapes 01 à 05 du parcours gardent les leurs), verre retiré des cartes, téléphone des alertes sur fond lavande clair, losange jaune à la place des coches, outils compatibles en logos et assistants en texte, une phrase redondante en moins dans la section du tableau de bord. Les règles générales (titres en 600, plus de majuscules espacées, échelle de tailles, verre retiré des cartes, losange à la place des coches) sont appliquées à toutes les autres pages le même jour. Choix tranchés le même jour : un seul libellé d'action dans les pages (« Essayer gratuitement », « Prendre rendez-vous » gardé seulement pour le lien vers l'agenda), boutons des pages à 52 px de haut (`min-height` avec `box-sizing: border-box`), titres de section à 48 px et blocs d'appel de fin de page à 40 px. Refonte du 24/12/2026 : Accueil, Fonctionnalités, Offres et Accompagnement redessinées sans cartes blanches, pastilles ni mot surligné (elle remplace, pour ces quatre pages, les descriptions ci-dessus) ; leurs contenus sont dans des blocs `.r`, dont les styles sont à la fin du `<style>` de chaque page et répétés sur les quatre ; plus aucun prix affiché, CGV comprises. Sécurité, Enquêtes RH et secteurs gardent leur ancien dessin. Détail : `docs/site-vitrine.md` du dépôt `tangram-cx`.

## Mettre à jour le site

1. Copier les pages modifiées de la maquette dans `maquette/` (et les nouvelles photos dans `maquette/img/`).
2. Lancer `python3 outils/construire.py` (il faut Python 3 et Pillow).
3. Vérifier, puis proposer une pull request. Le merge sur `main` met le site en ligne.

Automatisme : à chaque modification de `maquette/`, `outils/` ou `ressources/` sur `main`, l'action GitHub `Fabriquer le site` (`.github/workflows/construire.yml`) relance `construire.py` et enregistre `public/`. Vercel ne déploie que les commits qui changent `public/`, `api/` ou `vercel.json` (`ignoreCommand`), donc un seul déploiement par modification.

Les pages de la maquette Claude Design s'appellent `DA-lumiere` (accueil, devenue `V2`), `DA-lumiere-fonctionnalites` (devenue `Solution`), `Lum-404` (devenue `Introuvable`) et `Lum-<page>` pour les autres. Leur en-tête et leur formulaire de la maquette Claude Design sont des images : sur le site, ils sont remplacés par l'en-tête et le formulaire fonctionnels de `maquette/`. En recopiant une page depuis Claude Design, reporter seulement le contenu de `<main>` et garder l'en-tête, le pied et le formulaire de `maquette/`. Le pied de page (phrase sous le logo, colonnes Produit, Secteurs et Entreprise) est le même partout : ses règles pour le téléphone sont les classes `.pied-*` de `ressources/commun.css`.

Pages Sécurité, Enquêtes RH et secteurs (31/12/2026) : même gabarit et même bloc `<style>` d'une page à l'autre (Secteur public y ajoute les règles de sa frise). Un changement de style se reporte dans les treize fichiers.

Une nouvelle page de la maquette doit être déclarée dans `PAGES` ou `SECTEURS` de `outils/construire.py`, avec son adresse, son titre et sa description.

Pied de page sur téléphone : ses liens font 44 px de haut pour se toucher au doigt (règles dans `ressources/commun.css`, partie « Pied de page en colonnes ») ; l'espace entre eux vient de cette hauteur, pas d'un écart.

Styles d'une page : `construire.py` ne reprend que le premier bloc `<style>` du `<helmet>` de chaque page de la maquette. Tout nouveau style va dans ce bloc, jamais dans un second `<style>`, sinon il disparaît du site publié.

## Référencement (SEO et IA)

Fabriqué automatiquement pour chaque page : titre, description, adresse canonique, aperçu pour les réseaux sociaux, données structurées (organisation, logiciel et essai gratuit, questions fréquentes, fil d'Ariane), `sitemap.xml`, `robots.txt` (ouvert à tous, y compris aux assistants IA) et `llms.txt` (résumé du produit pour les assistants IA).

## Variables d'environnement (projet Vercel du site)

- `BREVO_CLE_API` : clé d'API Brevo.
- `CONTACT_DESTINATAIRE` (facultatif, par défaut `contact@tangram.cx`).
- `CONTACT_EXPEDITEUR` (facultatif, par défaut `ne-pas-repondre@tangram.cx`, adresse à valider dans Brevo).

## Formulaire

Le même formulaire est recopié dans trois pages de la maquette (`V2`, `Solution`, `Accompagnement`) : une retouche se fait dans les trois. Ses styles sont dans `ressources/commun.css` (`.demande`, `.champ`), son comportement dans `ressources/js/site.js` (fonction `formulaire`). Trois onglets : essai gratuit, devis, question. `data-pour` dit pour quelles demandes un texte ou un champ s'affiche. L'adresse ouvre le bon onglet : `#essai`, `#devis-ponctuel`, `#devis-continu`, `#question`. Changer d'onglet ne déplace pas la page : la fonction `reserver` donne au texte et au formulaire la hauteur de la plus longue des trois demandes, et le champ de message prend la place libre. Le texte d'une erreur est sur le champ (`data-erreur`). Sans script, il reste une demande d'essai.

## Mouvement

- **Pièces du logo** (accueil, « Avec tangram.cx, vous décidez en toute confiance. ») : éparpillées, elles s'assemblent une seule fois, en moins d'une seconde, à leur arrivée à l'écran. Fonction `assembler` de `ressources/js/site.js`, dessin `.assemble` dans `maquette/V2.dc.html`. Sans script, ou si l'appareil demande moins d'animations, le logo est déjà assemblé.
- **Réactions** (fin de `ressources/commun.css`, toutes les pages) : boutons jaunes et liens au survol, boutons à l'appui, menu Secteurs et questions de la page Offres à l'ouverture. 0,22 s au plus.

## Vidéo d'introduction (`video/`)

Vidéo de 57 s fabriquée en code avec Remotion (dossier `video/`, indépendant du site). Elle s'ouvre sur « Et si vos priorités venaient de vos clients ? », suit un commentaire jusqu'au CRM puis dans tangram.cx (hébergement dans l'Union européenne), le décortique, montre le parcours d'achat en montagnes russes (la carte jaune du commentaire suivi se replie en pièce de tangram, la frise s'ouvre de face autour d'elle et la caméra la suit en reculant jusqu'au tableau de bord ; la pièce plonge dans les sous-étapes de la Livraison, puis saute du bout de la courbe et atterrit à côté du titre du plan d'action), le chiffre d'affaires en jeu (dans la voix, dans l'indicateur des clients à risque, au-dessus de la Livraison et sur les priorités de la fin), le plan d'action et sa mesure, le partage aux équipes accompagnées par les experts, et finit sur le jeu du tangram (des cartes de commentaires forment une à une les pièces du logo) et l'essai gratuit. La vidéo suit la piste « Lumière » du site (11/12/2026) : fond `#fbfaff`, halos violets et jaunes flous qui dérivent derrière les scènes (`Halos` dans `video/src/Introduction.tsx`), cartes blanches à filet clair et ombre douce, couleurs de `C` dans `video/src/commun.tsx` reprises de la maquette ; plus de scène sur fond nuit (le commentaire analysé est dans une grande carte blanche). Le logo de la vidéo est le logo aux coins arrondis de l'application (`PIECES_LOGO` dans `video/src/commun.tsx`, tracé `d` repris de `components/Logo.tsx`). Toute la voix vient d'une seule prise, pour garder exactement la même voix d'une scène à l'autre. Voix off ElevenLabs (texte, temps et précautions de prononciation dans `video/voix/texte.txt`), musique et bruitages ElevenLabs dans `video/public/`. Les temps de chaque animation suivent la voix : modifier la voix oblige à recaler les scènes (`video/src/scenes/`).

Sur le site, la vidéo est en haut de l'accueil (`maquette/V2.dc.html`, titre caché « tangram.cx en moins d'une minute »), sans lecture automatique. Avant la lecture, on voit l'image d'attente (`affiche.jpg`) et le bouton « Voir la vidéo » (`data-lire`) ; au clic, le bouton disparaît et le lecteur du navigateur prend la suite (commandes et sous-titres). Sans script, le bouton est un simple lien vers le fichier. L'image d'attente est la scène à 22,8 s, sans sous-titre incrusté, avec 40 px de fond ajoutés à gauche ; la refaire si cette scène change (la durée « 57 s » du bouton aussi). Les scènes 1 à 5 de `video/src/` sont écrites en temps « sans l'accueil » et décalées de `DECALAGE` (3 s) dans `Introduction.tsx`. À la fin, des cartes de commentaires forment une à une les pièces du logo ; sur « l'ensemble dessine vos priorités », le logo s'écarte et ses trois grandes pièces reçoivent les priorités numérotées (Délai de livraison, Suivi du colis, Expédition, chacune avec son chiffre d'affaires en jeu) avant de se refermer ; puis la voix invite à l'essai gratuit (« Vos clients vous parlent : essayez tangram gratuitement et passez à l'action. »). La voix dit « tangram », l'écran et les sous-titres « tangram.cx ». Les fichiers servis sont dans `maquette/video/` (`introduction.mp4` compressée, `affiche.jpg`, `sous-titres.vtt`), copiés dans `public/video/` par `outils/construire.py` (qui ajoute à leur adresse une empreinte `?v=` tirée de leur contenu : les navigateurs gardent la vidéo 24 h, une nouvelle version change donc d'adresse et s'affiche tout de suite) ; le comportement est dans `ressources/js/site.js` (fonction `video`). Après une nouvelle version de la vidéo : recompresser (`ffmpeg -i sortie/introduction.mp4 -c:v libx264 -crf 26 -vf scale=1600:-2 -c:a aac -b:a 128k -af loudnorm=I=-16:TP=-1.5 -movflags +faststart introduction.mp4`), remplacer le fichier dans `maquette/video/` et dans la maquette Claude Design, mettre à jour `sous-titres.vtt` si la voix change.

Fabriquer la vidéo : `cd video && npm install`, puis `npx remotion render src/index.tsx Introduction sortie/introduction.mp4 --browser-executable=<chemin de Chromium>`. Version LinkedIn (verticale 4:5, 1080 × 1350, même voix et même durée) : composition `LinkedIn` (`video/src/LinkedIn.tsx`), qui fournit le format vertical par le contexte `Format` de `commun.tsx` ; chaque scène lit `useFormat().v` et recompose sa mise en page (CRM au-dessus de tangram.cx, étiquettes sous le commentaire, indicateurs sur deux rangées, partage sous le plan d'action, priorités en liste sous le logo), la caméra centre son point un peu plus haut pour laisser la place aux phrases incrustées ; fin sans bouton à cliquer (« Essai gratuit sur tangram.cx »). Une retouche du vertical se vérifie aussi en horizontal (même code). Le dossier `sortie/` n'est pas versionné.
