"""Fabrique le site publié (dossier public/) à partir de la maquette (dossier maquette/).

Usage : python3 outils/construire.py

À relancer après chaque mise à jour de la maquette. Le script :
- reprend le contenu de chaque page de la maquette (styles et corps) ;
- remplace les liens de la maquette par les adresses du site (/fonctionnalites, /secteurs/banque...) ;
- ajoute ce qui sert au référencement : titre, description, adresse canonique, aperçu pour
  les réseaux sociaux, données structurées, plan du site, robots.txt et llms.txt ;
- sert la police Figtree depuis le site (aucun appel à Google Fonts) ;
- convertit les photos en WebP.
"""
import datetime
import html
import json
import re
import shutil
from pathlib import Path

from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
MAQUETTE = RACINE / 'maquette'
SORTIE = RACINE / 'public'
RESSOURCES = RACINE / 'ressources'
SITE = 'https://tangram.cx'
APP = 'https://app.tangram.cx'
AUJOURDHUI = datetime.date.today().isoformat()
# Empreinte du script commun, ajoutée à son adresse : un navigateur qui garde l'ancienne
# version en cache la recharge dès qu'elle change.
import hashlib
VERSION_JS = hashlib.sha256((RESSOURCES / 'js' / 'site.js').read_bytes()).hexdigest()[:10]

# Page de la maquette -> (adresse, titre, description, fil d'Ariane)
PAGES = {
    'V2': ('/', "tangram.cx | Analyse d'enquêtes et d'avis clients",
           "tangram.cx analyse les commentaires de vos enquêtes, avis et réclamations et chiffre ce que chaque sujet "
           "vous coûte, en satisfaction et en chiffre d'affaires. Essai gratuit.", None),
    'Solution': ('/fonctionnalites', "Fonctionnalités | tangram.cx",
                 "Classement par thème, tonalité et émotion, leviers d'amélioration, chiffre d'affaires "
                 "à risque, alertes et plan d'action : les fonctionnalités de tangram.cx.", 'Fonctionnalités'),
    'EnquetesRH': ('/enquetes-rh', "Enquêtes RH, eNPS et baromètres sociaux | tangram.cx",
                   "Baromètres sociaux, eNPS, expérience collaborateur : toutes les réponses ouvertes de vos salariés "
                   "analysées, du recrutement au départ.", 'Enquêtes RH'),
    'Accompagnement': ('/accompagnement', "Accompagnement : une équipe à vos côtés | tangram.cx",
                       "Linguistes et experts de l'expérience vous accompagnent, de la mise en place à vos décisions, par e-mail, "
                       "téléphone, visioconférence ou dans vos locaux. Compris dans l'abonnement.", 'Accompagnement'),
    'Tarifs': ('/tarifs', "Tarifs | tangram.cx",
               "Essai gratuit jusqu'à 500 commentaires, puis analyse ponctuelle sur devis, ou suivi en continu à partir de "
               "2 900 € HT par an selon votre volume. Tout est compris.", 'Tarifs'),
    'Securite': ('/securite', "Sécurité | tangram.cx",
                 "Hébergement dans l'Union européenne, données personnelles masquées avant analyse, organisations "
                 "cloisonnées, sauvegardes chiffrées et vérifiées chaque nuit.", 'Sécurité'),
    'Confidentialite': ('/confidentialite', "Politique de confidentialité | tangram.cx",
                        "Données traitées par le site et l'application tangram.cx, prestataires, lieux d'hébergement, "
                        "durées de conservation et exercice de vos droits.", 'Politique de confidentialité'),
    'CGV': ('/cgv', "Conditions générales de vente | tangram.cx",
            "Conditions de souscription de l'abonnement tangram.cx par les professionnels : commande, prix, facturation, "
            "durée, résiliation, données et responsabilité.", 'Conditions générales de vente'),
    'CGU': ('/cgu', "Conditions générales d'utilisation | tangram.cx",
            "Règles d'utilisation du site tangram.cx et de l'application : accès, engagements des utilisateurs, résultats "
            "produits par l'IA, sécurité.", "Conditions générales d'utilisation"),
    'TraitementDonnees': ('/traitement-des-donnees', "Accord de traitement des données (RGPD) | tangram.cx",
                          "Accord de sous-traitance au sens de l'article 28 du RGPD : description du traitement, mesures de "
                          "sécurité, sous-traitants, violation de données, fin du contrat.", 'Accord de traitement des données'),
    'MentionsLegales': ('/mentions-legales', "Mentions légales | tangram.cx",
                        "Éditeur, hébergement, propriété intellectuelle, crédits photos et données personnelles du site "
                        "tangram.cx.", 'Mentions légales'),
}
SECTEURS = {
    'SecteurPublic': ('secteur-public', 'Secteur public', "Expérience usager dans le secteur public", "Enquêtes usagers, avis sur les démarches, réclamations : les points de blocage, l'étape concernée et les publics touchés, démarche par démarche."),
    'Banque': ('banque', 'Banque', "Satisfaction et fidélité des clients en banque", "Conseiller, frais, application, crédit : ce qui pèse dans les commentaires de vos clients, agence par agence, et qui envisage de partir."),
    'Assurance': ('assurance', 'Assurance', "Satisfaction des assurés, du sinistre à l'indemnisation", "Déclaration, gestion du sinistre, indemnisation : l'analyse des commentaires de vos assurés montre où l'attente se transforme en défiance."),
    'Tourisme': ('tourisme-hotellerie', 'Tourisme et hôtellerie', "Avis des voyageurs en tourisme et hôtellerie", "Avis en ligne et questionnaires de séjour lus dans toutes les langues, établissement par établissement, de la réservation au départ."),
    'Distribution': ('distribution', 'Distribution', "Expérience client en magasin et en ligne", "En magasin comme en ligne, de la commande au retour : tous les commentaires de vos clients analysés dans un même parcours."),
    'Transport': ('transport-mobilite', 'Transport et mobilité', "Satisfaction des voyageurs en transport", "Ponctualité, information, confort : les commentaires de vos voyageurs analysés ligne par ligne, gare par gare."),
    'Telecoms': ('telecoms', 'Télécoms', "Satisfaction et résiliation des abonnés télécoms", "Réseau, facture, service client : ce qui pousse vos abonnés à résilier, sujet par sujet, à partir de leurs commentaires."),
    'Energie': ('energie', 'Énergie', "Satisfaction des clients en énergie", "Électricité, gaz, eau : ce qui pèse sur la confiance de vos clients, de la facture au service client, à partir de leurs commentaires."),
    'Logement': ('logement-social', 'Logement social', "Satisfaction des locataires en logement social", "Propreté, interventions, voisinage : la voix de vos locataires analysée résidence par résidence."),
    'Instituts': ('instituts-etudes', "Instituts d'études", "Analyse des questions ouvertes pour instituts d'études", "Plan de codes importé ou construit par l'IA, codification multiple, tonalité et score net par code : vos questions ouvertes analysées vague après vague."),
    'Enseignement': ('enseignement', 'Enseignement', "Expérience étudiante dans l'enseignement", "Inscription, cours, accompagnement, diplôme : les commentaires de vos étudiants analysés pour que chaque formation sache quoi améliorer."),
}


def texte(fragment):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', fragment))).strip()



for nom, (slug, libelle, sujet, description) in SECTEURS.items():
    PAGES[nom] = (f'/secteurs/{slug}', f'{sujet} | tangram.cx', description, libelle)


def adresse(nom):
    return PAGES[nom][0]


def fichier_sortie(chemin):
    return SORTIE / ('index.html' if chemin == '/' else chemin.strip('/') + '.html')


def remplacer_liens(corps):
    def lien(m):
        nom, ancre = m.group(1), m.group(2) or ''
        if nom not in PAGES:
            raise SystemExit(f'Lien vers une page inconnue : {nom}.dc.html')
        return f'href="{adresse(nom)}{ancre}"'
    corps = re.sub(r'href="([A-Za-z0-9]+)\.dc\.html(#[\w-]+)?"', lien, corps)
    corps = re.sub(r'src="img/([\w-]+)\.jpg"', r'src="/img/\1.webp"', corps)
    return corps


def comparateur(corps):
    """Le curseur avant/après de la page Fonctionnalités, sans le moteur de la maquette."""
    corps = corps.replace('clip-path: inset(0 {{reste}}% 0 0);"', 'clip-path: inset(0 50% 0 0);" data-cmp-clip=""')
    corps = re.sub(r'(<div aria-hidden="true" style="[^"]*?)left: \{\{pos\}\}%;([^"]*")',
                   r'\1left: 50%;\2 data-cmp-ligne=""', corps)
    corps = corps.replace('value="{{pos}}" onChange="{{onSlide}}"', 'value="50" data-cmp=""')
    return corps


def video(corps):
    """Vidéo de l'accueil : le lecteur de la maquette devient du HTML simple, piloté par site.js."""
    if 'ref="{{poserVideo}}"' not in corps:
        return corps
    debut = corps.index('<section id="video"')
    fin = corps.index('</section>', debut)
    bloc = corps[debut:fin]
    # Empreinte de chaque fichier dans son adresse (?v=) : les navigateurs gardent la vidéo 24 h
    # (vercel.json), une nouvelle version doit donc changer d'adresse pour être chargée tout de suite.
    def v(nom):
        return hashlib.md5((MAQUETTE / 'video' / nom).read_bytes()).hexdigest()[:8]
    remplacements = [
        ('ref="{{poserVideo}}" src="video/introduction.mp4" poster="video/affiche.jpg" playsInline="{{ true }}"',
         f'data-video="" src="/video/introduction.mp4?v={v("introduction.mp4")}" poster="/video/affiche.jpg?v={v("affiche.jpg")}" muted playsinline'),
        (' onEnded="{{finVideo}}" onPlay="{{surLecture}}" onPause="{{surPause}}"', ''),
        ('src="video/sous-titres.vtt"', f'src="/video/sous-titres.vtt?v={v("sous-titres.vtt")}"'),
        ('aria-label="{{libelleZone}}" onClick="{{cliquerVideo}}"', 'aria-label="Lire la vidéo avec le son" data-video-zone=""'),
        ('onClick="{{basculerSon}}" aria-label="{{libelleSon}}"', 'data-video-son="" aria-label="Activer le son"'),
        ('onClick="{{basculerSousTitres}}" aria-label="Sous-titres complets" aria-pressed="{{sousTitres}}"',
         'data-video-st="" aria-label="Sous-titres complets" aria-pressed="false"'),
        ('onClick="{{revoir}}"', 'data-video-revoir=""'),
    ]
    for avant, apres in remplacements:
        if avant not in bloc:
            raise SystemExit('Vidéo : élément de la maquette introuvable : ' + avant)
        bloc = bloc.replace(avant, apres)
    # Chaque bloc conditionnel devient un élément repéré par site.js, caché ou non au départ.
    conditions = {'montrerLecture': ('lecture', False), 'montrerAstuce': ('astuce', True),
                  'son': ('icone-son', True), 'pasSon': ('icone-muet', False), 'fini': ('fin', True)}
    for nom, (repere, cache) in conditions.items():
        motif = re.compile(r'<sc-if value="\{\{' + nom + r'\}\}"[^>]*>\s*<(\w+)')
        if not motif.search(bloc):
            raise SystemExit('Vidéo : condition de la maquette introuvable : ' + nom)
        bloc = motif.sub(lambda m: f'<{m.group(1)} data-video-{repere}=""' + (' hidden' if cache else ''), bloc, count=1)
    bloc = re.sub(r'\s*</sc-if>', '', bloc)
    return corps[:debut] + bloc + corps[fin:]


def formulaire(corps):
    """Formulaire de demande d'essai : envoi vers /api/contact."""
    if '<form ' not in corps:
        return corps
    corps = corps.replace('<form ', '<form action="/api/contact" method="post" data-contact="" ', 1)
    for champ in ('name="nom"', 'name="email"', 'name="organisation"'):
        corps = corps.replace(f'<input type="text" {champ}', f'<input type="text" {champ} required', 1)
        corps = corps.replace(f'<input type="email" {champ}', f'<input type="email" {champ} required', 1)
    # Champ piège invisible : un robot le remplit, une personne ne le voit pas.
    piege = ('<label aria-hidden="true" style="position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden;">'
             'Ne pas remplir<input type="text" name="site_web" tabindex="-1" autocomplete="off"></label>')
    i = corps.index('<label ', corps.index('<form '))
    corps = corps[:i] + piege + corps[i:]
    corps = corps.replace('</form>', '<p data-contact-message="" role="status" aria-live="polite" '
                          'style="grid-column: 1 / -1; margin: 0; font-weight: 600;"></p>\n</form>', 1)
    return corps


def photo_principale(corps):
    """Première photo de la page : chargée tout de suite (c'est souvent le plus grand élément visible)."""
    m = re.search(r'<img [^>]*>', corps)
    if not m:
        return corps
    img = m.group(0)
    neuf = img.replace(' loading="lazy"', '')
    neuf = neuf.replace('<img ', '<img fetchpriority="high" ', 1)
    return corps.replace(img, neuf, 1)


def json_ld(objets):
    return ''.join('<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False, separators=(',', ':'))
                   .replace('</', '<\\/') + '</script>\n' for o in objets)


ORGANISATION = {
    '@type': 'Organization', '@id': SITE + '/#organisation', 'name': 'tangram.cx', 'url': SITE + '/',
    'logo': SITE + '/icon-512.png', 'email': 'contact@tangram.cx',
    'description': "Logiciel français d'analyse par IA des commentaires libres d'enquêtes de satisfaction (questions ouvertes), d'avis et de réclamations.",
    'areaServed': 'FR', 'knowsLanguage': 'fr',
    'sameAs': ['https://www.linkedin.com/company/tangram-cx/'],
    'contactPoint': {'@type': 'ContactPoint', 'contactType': 'sales', 'email': 'contact@tangram.cx', 'availableLanguage': ['fr', 'en']},
}
LOGICIEL = {
    '@type': 'SoftwareApplication', '@id': SITE + '/#logiciel', 'name': 'tangram.cx', 'url': SITE + '/',
    'applicationCategory': 'BusinessApplication', 'operatingSystem': 'Web',
    'description': "Analyse par IA des commentaires d'enquêtes de satisfaction, d'avis en ligne et de réclamations : "
                   "classement par thème, tonalité et émotion, croisements, personas, risque de départ, leviers d'amélioration, chiffre d'affaires à risque, plan d'action et alertes.",
    'inLanguage': 'fr', 'publisher': {'@id': SITE + '/#organisation'},
    'featureList': ["Réception automatique des exports de vos outils d'enquête et de votre CRM, ou dépôt de fichier",
                    'Classement des commentaires par thème, sous-thème, tonalité et émotion',
                    'Score net par sujet et suivi dans le temps',
                    'Croisement des sujets avec vos données (région, canal, profil)',
                    'Personas et repérage des clients sur le départ',
                    "Leviers d'amélioration et chiffre d'affaires à risque par sujet",
                    'Repérage et regroupement des suggestions des clients',
                    "Idées d'actions et plan d'action mesurable",
                    'Alertes par e-mail selon vos propres seuils',
                    'Données personnelles masquées avant analyse, hébergement dans l\'Union européenne'],
    'offers': [
        {'@type': 'Offer', 'name': 'Essai gratuit', 'price': '0', 'priceCurrency': 'EUR',
         'description': "Jusqu'à 500 commentaires, après un premier échange."},
        {'@type': 'Offer', 'name': 'Abonnement annuel', 'price': '2900', 'priceCurrency': 'EUR',
         'priceSpecification': {'@type': 'UnitPriceSpecification', 'price': '2900', 'priceCurrency': 'EUR',
                                'unitCode': 'ANN', 'valueAddedTaxIncluded': False},
         'description': 'À partir de 2 900 € HT par an, selon le volume de commentaires.'},
        {'@type': 'Offer', 'name': 'Abonnement mensuel', 'price': '270', 'priceCurrency': 'EUR',
         'priceSpecification': {'@type': 'UnitPriceSpecification', 'price': '270', 'priceCurrency': 'EUR',
                                'unitCode': 'MON', 'valueAddedTaxIncluded': False},
         'description': 'À partir de 270 € HT par mois, sans engagement.'},
    ],
}


def faq(corps):
    """Questions fréquentes visibles sur la page (dt/dd ou h3/p), reprises en données structurées."""
    if 'Questions fréquentes' not in corps:
        return None
    bloc = corps[corps.index('Questions fréquentes'):]
    bloc = bloc[:bloc.index('</section>')]
    paires = re.findall(r'<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>', bloc, re.S)
    if not paires:
        paires = re.findall(r'<dt[^>]*>(.*?)</dt>\s*<dd[^>]*>(.*?)</dd>', bloc, re.S)
    if not paires:
        paires = re.findall(r'<h3[^>]*>(.*?)</h3>\s*<p[^>]*>(.*?)</p>', bloc, re.S)
    if not paires:
        raise SystemExit('Questions fréquentes trouvées mais illisibles : adapter faq() dans construire.py')
    return {'@context': 'https://schema.org', '@type': 'FAQPage',
            'mainEntity': [{'@type': 'Question', 'name': texte(q),
                            'acceptedAnswer': {'@type': 'Answer', 'text': texte(r)}} for q, r in paires]}


def ariane(nom):
    chemin, _, _, libelle = PAGES[nom]
    elements = [{'@type': 'ListItem', 'position': 1, 'name': 'Accueil', 'item': SITE + '/'}]
    if nom in SECTEURS:
        elements.append({'@type': 'ListItem', 'position': 2, 'name': 'Secteurs', 'item': SITE + '/#pour-qui'})
    elements.append({'@type': 'ListItem', 'position': len(elements) + 1, 'name': libelle, 'item': SITE + chemin})
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': elements}


def donnees_structurees(nom, corps):
    objets = []
    if nom == 'V2':
        objets.append({'@context': 'https://schema.org', '@graph': [
            ORGANISATION, {'@type': 'WebSite', '@id': SITE + '/#site', 'name': 'tangram.cx', 'url': SITE + '/',
                           'inLanguage': 'fr', 'publisher': {'@id': SITE + '/#organisation'}}, LOGICIEL]})
    else:
        objets.append(ariane(nom))
    if nom in ('Solution', 'Tarifs'):
        objets.append(dict({'@context': 'https://schema.org'}, **LOGICIEL))
    q = faq(corps)
    if q:
        objets.append(q)
    return json_ld(objets)


POLICE = ("@font-face{font-family:'Figtree';font-style:normal;font-weight:300 900;font-display:swap;"
          "src:url('/fonts/figtree.woff2') format('woff2');"
          "unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,"
          "U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n")


# Styles communs à toutes les pages : en-tête (menus Secteurs et téléphone), pied de page, focus clavier.
COMMUN = (RESSOURCES / 'commun.css').read_text(encoding='utf-8')

# Adaptation au téléphone. La maquette est dessinée pour un ordinateur, en styles écrits sur chaque élément :
# ces règles en déduisent la version étroite (une colonne, marges et titres réduits), écrite en classes
# appliquées sous 900 px de large. Les cas particuliers d'une page vont dans son bloc <style>.
LARGE = 900
POLICE_ETROITE = {76: 40, 72: 40, 68: 38, 64: 38, 60: 36, 56: 34, 52: 32, 48: 30, 44: 28, 40: 28, 36: 26, 32: 24, 30: 24}


def declarations(style):
    d = {}
    for morceau in style.split(';'):
        if ':' in morceau:
            k, v = morceau.split(':', 1)
            d[k.strip()] = v.strip()
    return d


def style_etroit(s):
    def piste(t):  # garde les grilles « icône + texte »
        pistes = re.findall(r'repeat\([^)]*\)|\S+', t)
        fixes = [int(x[:-2]) for x in pistes if re.fullmatch(r'\d+px', x)]
        souples = [x for x in pistes if re.fullmatch(r'[\d.]*fr|auto|min-content|max-content', x)]
        if fixes and len(fixes) + len(souples) == len(pistes) and souples and sum(fixes) <= 200:
            return t
        return '1fr'
    s = re.sub(r'grid-template-columns: ([^;]+)', lambda m: 'grid-template-columns: ' + piste(m.group(1)), s)

    def marge(m):
        v = m.group(1).split()
        px = [int(x[:-2]) if x.endswith('px') else (0 if x == '0' else x) for x in v]
        px = {1: px * 4, 2: px * 2, 3: px + px[1:2], 4: px}[len(px)]
        if not all(isinstance(x, int) for x in px):
            return m.group(0)
        h = lambda x: 16 if x >= 40 else min(x, 24)
        vv = lambda x: 64 if x >= 100 else (40 if x >= 72 else x)
        return f'padding: {vv(px[0])}px {h(px[1])}px {vv(px[2])}px {h(px[3])}px'
    s = re.sub(r'(?<![-\w])padding: ([^;]+)', marge, s)
    s = re.sub(r'padding-(top|bottom): (\d+)px', lambda m: f'padding-{m.group(1)}: {64 if int(m.group(2)) >= 100 else (40 if int(m.group(2)) >= 72 else m.group(2))}px', s)
    s = re.sub(r'margin: (\d+)px auto 0', lambda m: f'margin: {min(int(m.group(1)), 40)}px auto 0', s)
    s = re.sub(r'font-size: (\d+)px', lambda m: f'font-size: {POLICE_ETROITE.get(int(m.group(1)), int(m.group(1)))}px', s)
    if re.search(r'justify-content: space-between', s) and 'flex-wrap' not in s:
        s = s.replace('display: flex;', 'display: flex; flex-wrap: wrap;')
    s = s.replace('justify-content: flex-end', 'justify-content: flex-start')
    s = re.sub(r'(?<![-\w])gap: (\d+)px( (\d+)px)?', lambda m: f'gap: {min(int(m.group(1)), 28)}px' + (f' {min(int(m.group(3)), 28)}px' if m.group(2) else ''), s)
    s = re.sub(r'grid-column: span \d+', 'grid-column: auto', s)  # une case étalée recréerait une 2e colonne
    s = s.replace('position: sticky;', 'position: static;')
    if re.match(r'position: absolute; top: \d+px; left: \d+px; right: \d+px; height: 2px;', s):
        s += '; display: none'  # filet horizontal qui relie des étapes : les étapes passent en colonne
    s = re.sub(r'height: (\d+)px; object-fit', lambda m: f'height: {min(int(m.group(1)), 240)}px; object-fit', s)
    s = re.sub(r'(?<![-\w])width: (\d+)px', lambda m: 'width: 100%' if int(m.group(1)) > 340 else m.group(0), s)
    s = re.sub(r'border-radius: (2[4-9]|3\d)px', 'border-radius: 22px', s)
    return s


def adapter_etroit(corps):
    regles = {}

    def balise(m):
        tag = m.group(0)
        st = re.search(r' style="([^"]*)"', tag)
        if not st:
            return tag
        avant = declarations(st.group(1))
        apres = declarations(style_etroit(st.group(1)))
        change = {k: v for k, v in apres.items() if avant.get(k) != v}
        change.update({k: 'none' if k.startswith('max-') else 'auto' for k in avant if k not in apres})
        if not change:
            return tag
        css = ';'.join(f'{k}:{v} !important' for k, v in change.items())
        nom = 'e' + hashlib.md5(css.encode()).hexdigest()[:6]
        regles[nom] = css
        if ' class="' in tag:
            return tag.replace(' class="', f' class="{nom} ', 1)
        return tag.replace(' style="', f' class="{nom}" style="', 1)
    corps = re.sub(r'<[a-zA-Z][^>]*\sstyle="[^"]*"[^>]*>', balise, corps)
    css = ''.join(f'.{k}{{{v}}}' for k, v in sorted(regles.items()))
    return corps, f'@media (max-width: {LARGE - 1}px){{{css}}}'


def styles(helmet):
    m = re.search(r'<style>(.*?)</style>', helmet, re.S)
    reste = re.sub(r'<style>.*?</style>', '', helmet, flags=re.S)
    reste = re.sub(r'<link [^>]*fonts\.(googleapis|gstatic)\.com[^>]*>', '', reste)
    if reste.strip():
        raise SystemExit('Élément inattendu dans <helmet> : ' + reste.strip()[:200])
    return POLICE + COMMUN + m.group(1).strip()


def tete(nom, titre, description, chemin, css, ld, indexer=True):
    url = SITE + ('/' if chemin == '/' else chemin)
    t, d = (html.escape(x).replace('&#x27;', "'") for x in (titre, description))
    robots = '' if indexer else '<meta name="robots" content="noindex">\n'
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title>
<meta name="description" content="{d}">
{robots}<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="tangram.cx">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/partage.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="tangram.cx : vos clients vous parlent, agissez au bon endroit.">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1e1033">
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
<link rel="preload" href="/fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<style>
{css}
</style>
{ld}<script src="/js/site.js?v={VERSION_JS}" defer></script>
</head>
<body>
'''


def lire_page(nom):
    source = (MAQUETTE / f'{nom}.dc.html').read_text(encoding='utf-8')
    helmet = source[source.index('<helmet>') + 8:source.index('</helmet>')]
    corps = source[source.index('</helmet>') + 9:source.index('</x-dc>')].strip()
    corps = corps.replace('ref="{{poserRacine}}"', 'id="racine"')
    corps = comparateur(corps)
    corps = video(corps)
    corps = re.sub(r'(src|poster)="video/([\w.-]+)"', lambda m: f'{m.group(1)}="/video/{m.group(2)}?v=' +
                   hashlib.md5((MAQUETTE / 'video' / m.group(2)).read_bytes()).hexdigest()[:8] + '"', corps)
    if '{{' in corps:
        raise SystemExit(f'{nom} : valeur de la maquette non remplacée : ' + re.search(r'.{60}\{\{.{60}', corps).group(0))
    if 'claudeusercontent' in corps:
        raise SystemExit(f'{nom} : lien vers l\'éditeur de la maquette')
    corps, etroit = adapter_etroit(corps)
    # Styles propres à la page après les règles automatiques : ils peuvent les corriger.
    return etroit + '\n' + styles(helmet), remplacer_liens(corps)


def verifier(nom, page):
    for interdit in ('—', '·'):
        if interdit in texte(page):
            raise SystemExit(f'{nom} : caractère interdit {interdit!r}')
    if '.dc.html' in page or 'href="img/' in page or 'src="img/' in page:
        raise SystemExit(f'{nom} : lien de la maquette non converti')
    for lien in re.findall(r'href="([^"#]*)', page):
        if lien and not lien.startswith(('/', 'https://', 'mailto:')):
            raise SystemExit(f'{nom} : lien inattendu {lien}')
    if page.count('<h1') != 1:
        raise SystemExit(f'{nom} : il faut exactement un titre <h1>')
    for img in re.findall(r'<img [^>]*>', page):
        if 'alt="' not in img:
            raise SystemExit(f'{nom} : image sans texte alternatif')


def page_introuvable():
    """Page 404 : maquette/Introuvable.dc.html, non indexée et absente du plan du site."""
    css, corps = lire_page('Introuvable')
    page = tete('404', "Page introuvable | tangram.cx", "Cette page n'existe pas ou a changé d'adresse.", '/404', css, '',
                indexer=False) + corps + '\n</body>\n</html>\n'
    verifier('Introuvable', page)
    return page


def plan_du_site():
    lignes = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for nom, (chemin, *_rest) in PAGES.items():
        priorite = '1.0' if chemin == '/' else ('0.3' if nom in ('MentionsLegales', 'Confidentialite', 'CGV', 'CGU', 'TraitementDonnees') else '0.8')
        lignes.append(f'<url><loc>{SITE}{"/" if chemin == "/" else chemin}</loc><lastmod>{AUJOURDHUI}</lastmod>'
                      f'<priority>{priorite}</priority></url>')
    lignes.append('</urlset>')
    return '\n'.join(lignes) + '\n'


ROBOTS = f'''# tangram.cx : tout le site peut être lu et cité, par les moteurs de recherche comme par les assistants IA.
User-agent: *
Allow: /
Disallow: /api/

Sitemap: {SITE}/sitemap.xml
'''


def llms(descriptions):
    lignes = ['# tangram.cx', '',
              "> tangram.cx est un logiciel français qui analyse par IA les commentaires libres des enquêtes de satisfaction (questions ouvertes), "
              "des avis en ligne et des réclamations. Il classe chaque commentaire par thème, tonalité et émotion, calcule "
              "des indicateurs suivis dans le temps et aide à décider des actions à mener.", '',
              "Points clés :",
              "- Les chiffres affichés sont calculés, jamais rédigés par l'IA : l'IA classe, le calcul compte.",
              "- Les réponses arrivent par l'export automatique des outils d'enquête et du CRM, ou par simple dépôt de fichier.",
              "- Fonctionnalités : classement par thème, sous-thème, tonalité et émotion ; score net par sujet ; croisements "
              "avec les données de l'enquête ; personas ; repérage des clients sur le départ ; leviers d'amélioration (points de note à gagner sujet par sujet) et chiffre d'affaires à risque ; suggestions des clients repérées et "
              "regroupées par famille ; idées d'actions et plan d'action ; alertes par e-mail.",
              "- Données hébergées dans l'Union européenne, données personnelles masquées avant analyse, organisations cloisonnées.",
              "- Essai gratuit jusqu'à 500 commentaires ; analyse ponctuelle sur devis (une saison, une campagne, un baromètre) ; suivi en continu par abonnement à partir de 2 900 € HT par an ou 270 € HT par mois, selon le volume.",
              "- Accompagnement par des linguistes et des experts de l'expérience, compris dans l'abonnement : par e-mail, téléphone, visioconférence ou sur place.",
              "- Usages : expérience client, expérience usager (secteur public), enquêtes RH et eNPS, codification des questions ouvertes pour les instituts d'études.",
              "- Contact : contact@tangram.cx", '',
              '## Pages principales', '']
    principales = ['V2', 'Solution', 'Accompagnement', 'Tarifs', 'Securite', 'EnquetesRH']
    for nom in principales:
        chemin, titre, *_ = PAGES[nom]
        lignes.append(f'- [{titre.split(" | ")[0]}]({SITE}{chemin if chemin != "/" else "/"}): {descriptions[nom]}')
    lignes += ['', '## Secteurs', '']
    for nom in SECTEURS:
        chemin, _, _, libelle = PAGES[nom]
        lignes.append(f'- [{libelle}]({SITE}{chemin}): {descriptions[nom]}')
    lignes += ['', '## Autres', '', f'- [Mentions légales]({SITE}/mentions-legales)',
               f'- [Politique de confidentialité]({SITE}/confidentialite)',
               f'- [Conditions générales de vente]({SITE}/cgv)', f'- [Conditions générales d\'utilisation]({SITE}/cgu)',
               f'- [Accord de traitement des données]({SITE}/traitement-des-donnees)']
    return '\n'.join(lignes) + '\n'


def photos():
    (SORTIE / 'img').mkdir(parents=True, exist_ok=True)
    for jpg in sorted((MAQUETTE / 'img').glob('*.jpg')):
        with Image.open(jpg) as im:
            im = im.convert('RGB')
            if im.width > 1600:
                im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
            im.save(SORTIE / 'img' / (jpg.stem + '.webp'), 'WEBP', quality=78, method=6)


def principal():
    if SORTIE.exists():
        shutil.rmtree(SORTIE)
    SORTIE.mkdir()
    descriptions = {}
    for nom, (chemin, titre, description, _) in PAGES.items():
        css, corps = lire_page(nom)
        corps = formulaire(photo_principale(corps))
        descriptions[nom] = description
        page = tete(nom, titre, description, chemin, css, donnees_structurees(nom, corps)) + corps + '\n</body>\n</html>\n'
        verifier(nom, page)
        f = fichier_sortie(chemin)
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(page, encoding='utf-8')
    (SORTIE / '404.html').write_text(page_introuvable(), encoding='utf-8')
    (SORTIE / 'sitemap.xml').write_text(plan_du_site(), encoding='utf-8')
    (SORTIE / 'robots.txt').write_text(ROBOTS, encoding='utf-8')
    (SORTIE / 'llms.txt').write_text(llms(descriptions), encoding='utf-8')
    shutil.copytree(RESSOURCES / 'fonts', SORTIE / 'fonts')
    shutil.copytree(RESSOURCES / 'js', SORTIE / 'js')
    # Vidéo de l'accueil, fabriquée dans video/ (Remotion) puis déposée dans la maquette.
    shutil.copytree(MAQUETTE / 'video', SORTIE / 'video')
    for icone in (RESSOURCES / 'icones').iterdir():
        shutil.copy(icone, SORTIE / icone.name)
    shutil.copy(RESSOURCES / 'partage.png', SORTIE / 'partage.png')
    # Images des signatures mail : adresses écrites dans les mails déjà envoyés, ne jamais les renommer ni les supprimer.
    for image in (RESSOURCES / 'signature').iterdir():
        shutil.copy(image, SORTIE / image.name)
    photos()
    print(f'{len(PAGES)} pages fabriquées dans {SORTIE}')


if __name__ == '__main__':
    principal()
