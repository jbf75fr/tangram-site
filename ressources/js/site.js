// Site tangram.cx : animations au defilement, comparateur de la page
// Fonctionnalites, envoi du formulaire de demande d'essai et video de l'accueil.
// Fichier ecrit a la main a partir de la maquette (outils/construire.py ne le modifie pas).
(function () {
'use strict';
var etat = {};
function animations() {
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

const racine = document.getElementById('racine');
if (!racine) return;
racine.classList.add('anim-pret');
const scenes = Array.from(racine.querySelectorAll('.an-monte,.an-pop,.an-glisse,.an-barre,.an-trace,.ap-piece,.v2-piece,.il,.cb,.frise-defile,.v2-tri,.v2-ill,.v2-mod,.st,.ph'));
scenes.forEach((el) => el.setAttribute('data-scene', ''));
const toutMontrer = () => scenes.forEach((el) => el.setAttribute('data-vu', ''));
if (!('IntersectionObserver' in window) || !racine.getAnimations) { toutMontrer(); return; }
// Animations discretes et rapides : chaque illustration se joue d'un coup, en 0,3 seconde
// au plus, quand son haut est remonte de 12 % de la hauteur de l'ecran au-dessus du bas.
// Ce qui est deja visible a l'ouverture de la page est montre construit, sans animation.
const DUREE_MAX = 300;
// Une illustration et tout ce qu'elle contient se jouent ensemble.
// En remontant, quand l'illustration repasse sous le bas de l'ecran, elle se rejoue a l'envers.
const animsDe = (scene) => scene.getAnimations({ subtree: true }).filter((a) => a.effect && a.effect.getComputedTiming().endTime !== Infinity);
const jouer = (scene, sens, instantane) => {
if (!scene.hasAttribute('data-vu')) [scene, ...scene.querySelectorAll('[data-scene]')].forEach((el) => el.setAttribute('data-vu', ''));
const anims = animsDe(scene);
if (instantane) { anims.forEach((a) => a.finish()); return; }
const fin = anims.reduce((m, a) => Math.max(m, a.effect.getComputedTiming().endTime), 0);
const vitesse = Math.max(1, fin / DUREE_MAX);
anims.forEach((a) => { a.playbackRate = sens * vitesse; a.play(); });
};
const affichees = new WeakSet();
let premier = true;
etat.observateur = new IntersectionObserver((entrees) => {
entrees.forEach((e) => {
const scene = e.target;
if (e.isIntersecting) {
if (affichees.has(scene)) return;
affichees.add(scene);
jouer(scene, 1, premier && e.boundingClientRect.top < window.innerHeight);
} else if (affichees.has(scene) && e.rootBounds && e.boundingClientRect.top >= e.rootBounds.bottom) {
affichees.delete(scene);
jouer(scene, -1, false);
}
});
premier = false;
}, { rootMargin: '0px 0px -12% 0px' });
scenes.filter((s) => !s.parentElement.closest('[data-scene]')).forEach((scene) => etat.observateur.observe(scene));
}

function comparateur() {
document.querySelectorAll('input[data-cmp]').forEach(function (curseur) {
var bloc = curseur.parentElement;
var clip = bloc.querySelector('[data-cmp-clip]');
var ligne = bloc.querySelector('[data-cmp-ligne]');
var maj = function () {
var pos = Number(curseur.value);
if (clip) clip.style.clipPath = 'inset(0 ' + (100 - pos) + '% 0 0)';
if (ligne) ligne.style.left = pos + '%';
};
curseur.addEventListener('input', maj);
maj();
});
}

// Formulaire de demande. L'adresse choisit l'onglet : #essai, #devis-ponctuel, #devis-continu ou #question.
// Sans script, il reste une demande d'essai, contrôlée par le navigateur.
function formulaire() {
var form = document.querySelector('form[data-contact]');
if (!form) return;
var debut = Date.now(), enCours = false, tente = false;
var section = form.closest('section');
var suite = section.querySelector('[data-envoye]');
var message = form.querySelector('[data-contact-message]');
var champs = Array.from(form.querySelectorAll('[data-erreur]'));
form.noValidate = true;
form.querySelector('.demande-choix').hidden = false;

var montrer = function (demande) {
section.querySelectorAll('[data-pour]').forEach(function (el) {
var montre = el.dataset.pour.split(' ').indexOf(demande) >= 0;
el.hidden = !montre;
var champ = el.querySelector('input, select');
if (champ) champ.disabled = !montre;
});
};
var choisir = function (demande) {
form.querySelector('[data-demande="' + demande + '"]').checked = true;
montrer(demande);
form.elements.message.required = demande === 'question';
if (tente) champs.forEach(controler);
};
var controler = function (champ) {
var valeur = champ.value.trim(), texte = '';
if (!valeur && champ.required) texte = champ.dataset.erreur;
else if (valeur && champ.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeur)) texte = champ.dataset.erreurFormat;
var id = 'erreur-' + champ.name, note = document.getElementById(id);
if (!texte) {
if (note) note.remove();
champ.removeAttribute('aria-invalid'); champ.removeAttribute('aria-describedby');
return true;
}
if (!note) { note = document.createElement('span'); note.id = id; note.className = 'champ-erreur'; champ.closest('.champ').after(note); }
note.textContent = texte;
champ.setAttribute('aria-invalid', 'true'); champ.setAttribute('aria-describedby', id);
return false;
};
var selonAdresse = function () {
var ancre = location.hash.slice(1);
if (['essai', 'devis-ponctuel', 'devis-continu', 'question'].indexOf(ancre) < 0) return;
if (form.hidden) { suite.hidden = true; form.hidden = false; form.elements.message.value = ''; message.textContent = ''; tente = false; }
choisir(ancre.split('-')[0]);
if (ancre.indexOf('devis') === 0) form.elements.formule.selectedIndex = ancre === 'devis-continu' ? 1 : 0;
};
form.querySelectorAll('[data-demande]').forEach(function (r) {
r.addEventListener('change', function () { choisir(r.dataset.demande); });
});
champs.forEach(function (champ) {
// Petit délai : un message qui apparaît pendant l'appui sur le bouton le déplacerait sous le doigt.
champ.addEventListener('blur', function () { setTimeout(function () { if (tente || champ.value.trim()) controler(champ); }, 200); });
champ.addEventListener('input', function () { if (champ.hasAttribute('aria-invalid')) controler(champ); });
});
// La page ne bouge pas quand on change d'onglet : le texte et le formulaire gardent la
// hauteur de la plus longue des trois demandes (le champ de message prend la place libre).
var blocs = [form, form.closest('.demande').previousElementSibling];
var reserver = function () {
if (form.hidden) return;
var hauteurs = [0, 0];
blocs.forEach(function (b) { b.style.minHeight = ''; });
['essai', 'devis', 'question'].forEach(function (demande) {
montrer(demande);
blocs.forEach(function (b, i) { hauteurs[i] = Math.max(hauteurs[i], parseFloat(getComputedStyle(b).height) || 0); });
});
montrer(form.querySelector('[data-demande]:checked').dataset.demande);
blocs.forEach(function (b, i) { b.style.minHeight = Math.ceil(hauteurs[i]) + 'px'; });
};
var largeur = window.innerWidth;
window.addEventListener('resize', function () { if (window.innerWidth !== largeur) { largeur = window.innerWidth; reserver(); } });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserver);
window.addEventListener('hashchange', selonAdresse);
// Même ancre cliquée deux fois : le navigateur ne signale pas de changement d'adresse.
document.addEventListener('click', function (e) { if (e.target.closest('a[href*="#"]')) setTimeout(selonAdresse, 0); });
choisir('essai');
selonAdresse();
reserver();

form.addEventListener('submit', function (e) {
e.preventDefault();
if (enCours) return;
tente = true;
var faux = champs.filter(function (c) { return !controler(c); });
if (faux.length) { message.textContent = ''; faux[0].focus(); return; }
var donnees = {};
new FormData(form).forEach(function (v, k) { donnees[k] = String(v); });
donnees.duree = String(Date.now() - debut);
enCours = true;
message.style.color = '#1e1033';
message.textContent = 'Envoi en cours...';
fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(donnees) })
.then(function (r) {
if (!r.ok) throw new Error('envoi');
form.hidden = true;
suite.hidden = false;
suite.querySelector('h3').focus();
})
.catch(function () {
message.style.color = '#b42318';
message.textContent = "L'envoi n'a pas abouti. Écrivez-nous à contact@tangram.cx ou prenez rendez-vous.";
})
.finally(function () { enCours = false; });
});
}

// Vidéo de l'accueil : « Voir la vidéo » lance la lecture sur place et affiche les
// commandes du navigateur. Sans script, le lien ouvre le fichier de la vidéo.
function video() {
var lien = document.querySelector('[data-lire]');
var v = lien && lien.parentElement.querySelector('video');
if (!v) return;
lien.setAttribute('role', 'button');
lien.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); lien.click(); } });
lien.addEventListener('click', function (e) {
e.preventDefault();
lien.hidden = true;
v.controls = true;
v.focus();
var p = v.play();
if (p && p.catch) p.catch(function () {});
});
}

// Menus de l'en-tête (Secteurs, téléphone) : se ferment après un choix, un clic ailleurs ou la touche Échap.
function menus() {
var ouverts = function () { return document.querySelectorAll('.menu-sect[open], .menu-mob[open]'); };
var fermer = function (sauf) { ouverts().forEach(function (d) { if (d !== sauf) d.open = false; }); };
document.addEventListener('click', function (e) {
var menu = e.target.closest('.menu-sect, .menu-mob');
if (!menu || e.target.closest('a')) fermer(menu && !e.target.closest('a') ? menu : null);
});
document.addEventListener('keydown', function (e) {
if (e.key !== 'Escape') return;
var d = document.querySelector('.menu-sect[open], .menu-mob[open]');
if (d) { d.open = false; d.querySelector('summary').focus(); }
});
}

// Accueil : les pièces du logo, éparpillées, s'assemblent une seule fois quand elles arrivent à l'écran.
// Sans script, ou si l'appareil demande moins d'animations, le logo est déjà assemblé.
function assembler() {
var logo = document.querySelector('.assemble');
if (!logo || !logo.animate || !('IntersectionObserver' in window)) return;
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
if (logo.getBoundingClientRect().top < window.innerHeight) return;
// Pour chaque pièce : son centre dans le logo (x, y), puis son écart de départ (x, y, rotation).
var pieces = { A: [16, 5.33, -3, -9, -28], B: [5.33, 16, -6, 2, 24], C: [26.67, 26.67, 5, 7, -34], D: [29.33, 12, 4, -9, 40], E: [16, 21.33, -4, 9, -48], F: [24, 16, 7, -1, 30], G: [12, 28, -6, 10, -22] };
var anims = Array.from(logo.querySelectorAll('[data-p]')).map(function (el, i) {
var p = pieces[el.dataset.p];
var pose = function (x, y, angle, taille) { return { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + angle + 'deg) scale(' + taille + ') translate(' + -p[0] + 'px,' + -p[1] + 'px)' }; };
var a = el.animate([pose(p[0] + p[2], p[1] + p[3], p[4], .82), pose(p[0], p[1], 0, 1)], { duration: 700, delay: 150 + i * 35, easing: 'cubic-bezier(.3,.9,.25,1)', fill: 'backwards' });
a.pause();
return a;
});
var vue = new IntersectionObserver(function (entrees) {
if (!entrees[0].isIntersecting) return;
vue.disconnect();
anims.forEach(function (a) { a.play(); });
}, { rootMargin: '0px 0px -15% 0px', threshold: 1 });
vue.observe(logo);
window.addEventListener('beforeprint', function () { anims.forEach(function (a) { a.finish(); }); });
}

function demarrer() { animations(); assembler(); comparateur(); formulaire(); video(); menus(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
