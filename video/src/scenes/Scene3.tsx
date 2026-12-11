import React from "react";
import { AbsoluteFill } from "remotion";
import { C, Camera, Carte, Cle, Logo, POLICE, camera, entre, fmt, hasard, ressort, secousse, signe, Wagon, useFormat } from "../commun";

// Scène 3 (21 à 30 s) : des milliers de retours deviennent des indicateurs, puis la frise du parcours d'achat,
// parcourue par une pièce de tangram qui plonge dans les sous-étapes de la Livraison.

// Format courant, fixé à chaque image par Scene3 et PieceTransit (raccourci : variable de module
// plutôt qu'un contexte, parce que les calculs de trajet et de caméra sont des fonctions simples).
let V = false;
// Milieu de l'écran (en vertical, remonté pour laisser la place aux phrases incrustées).
const CX = () => (V ? 540 : 960);
const CY = () => (V ? 565 : 540);
// En vertical, la même largeur de page tient dans 1080 pixels : zooms multipliés par KZ.
const KZ = () => (V ? 0.6 : 1);
// Textes de la frise agrandis en vertical (étapes, puis sous-étapes vues de plus loin).
const KT = () => (V ? 1.6 : 1);
const KS = () => (V ? 1.7 : 1);

// ---------- Mur de commentaires ----------
const COLONNES = 41;
const LIGNES = 35;
const L = 120;
const H = 70;
const PAS_X = 136;
const PAS_Y = 86;

const Mur: React.FC<{ t: number }> = ({ t }) => {
  if (t > 22.1) return null;
  const cles: Cle[] = [
    [20.3, 960, 540, 3.2 * KZ()],
    [20.8, 960, 540, 3.0 * KZ()],
    [21.6, 960, 540, 0.55],
  ];
  const range = entre(t, MORPHOSE[0] - 0.15, MORPHOSE[0] + 0.3, 0, 1, (n) => n * n * n);
  const tuiles = [];
  for (let r = 0; r < LIGNES; r++) {
    for (let c = 0; c < COLONNES; c++) {
      const i = r * COLONNES + c;
      const x = 960 + (c - (COLONNES - 1) / 2) * PAS_X;
      const y = 540 + (r - (LIGNES - 1) / 2) * PAS_Y;
      const centre = r === (LIGNES - 1) / 2 && c === (COLONNES - 1) / 2;
      const ton = hasard(i);
      const d = Math.hypot(c - (COLONNES - 1) / 2, r - (LIGNES - 1) / 2) / 25;
      const u = centre ? 0 : Math.min(1, Math.max(0, range * 1.6 - d * 0.6));
      tuiles.push(
        <div
          key={i}
          style={{
            position: "absolute",
            left: x + (960 - x) * u - L / 2,
            top: y + (540 - y) * u - H / 2,
            width: L,
            height: H,
            borderRadius: 14,
            background: centre ? C.beurrePale : C.blanc,
            boxShadow: centre ? `0 0 0 4px ${C.beurre}` : "0 3px 8px rgba(30,16,51,0.06)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 8,
            padding: "0 16px",
            boxSizing: "border-box",
            opacity: centre ? (t < MORPHOSE[0] ? 1 : 0) : 1 - u,
            transform: `scale(${1 - 0.7 * u})`,
          }}
        >
          <div style={{ height: 7, borderRadius: 4, width: `${60 + ton * 35}%`, background: ton < 0.45 ? C.rouge : ton < 0.8 ? C.vert : C.gris }} />
          <div style={{ height: 7, borderRadius: 4, width: `${40 + hasard(i + 5) * 40}%`, background: C.grisClair }} />
        </div>,
      );
    }
  }
  return (
    <Camera t={t} cles={cles}>
      {tuiles}
    </Camera>
  );
};

// ---------- Indicateurs ----------
const Indicateur: React.FC<{ t: number; i: number; libelle: string; children: React.ReactNode }> = ({ t, i, libelle, children }) => {
  const a = ressort(t, FIN_PP - 0.15 + i * 0.06);
  return (
    <div
      style={{
        flex: 1,
        height: V ? 245 : 190,
        borderRadius: 22,
        padding: "26px 30px",
        boxSizing: "border-box",
        background: C.blanc,
        border: `2px solid ${C.grisClair}`,
        opacity: Math.min(1, a * 1.5),
        transform: `translateY(${(1 - a) * 60}px) scale(${0.85 + 0.15 * a})`,
      }}
    >
      <div style={{ fontSize: V ? 34 : 22, color: C.encreDouce, fontWeight: 600 }}>{libelle}</div>
      {children}
    </div>
  );
};

// ---------- Parcours : une seule frise, parcourue par une pièce de tangram ----------
// Pas de changement de vue : la caméra suit la pièce et plonge dans le creux de la Livraison,
// où les sous-étapes se révèlent au fil du zoom (c'est le même tracé, vu de plus près).
const X0 = 60;
const LARGEUR = 1448;
const COL = LARGEUR / 5;
const ZERO = 250;
const ECH = 3.4;
const ECH_SOUS = 2.6;
const ETAPES = [
  { nom: "S'informer", score: 22 },
  { nom: "Commander", score: 9 },
  { nom: "Livraison", score: -34 },
  { nom: "Installation", score: 4 },
  { nom: "Service après-vente", score: -12 },
];
const SOUS = [
  { nom: "Expédition", score: -8 },
  { nom: "Délai de livraison", score: -52 },
  { nom: "Suivi du colis", score: -21 },
  { nom: "Remise", score: 12 },
];
const L0 = X0 + 2 * COL;
const SCOL = COL / 4;
const centreEtape = (i: number) => X0 + COL / 2 + i * COL;
const PTS_SOUS = SOUS.map((e, i) => ({ x: L0 + SCOL / 2 + i * SCOL, y: ZERO - e.score * ECH_SOUS }));
// Deux versions du même tracé : de loin, une courbe lisse dont le creux est la Livraison (-34) ;
// de près, le creux révèle les sous-étapes. On passe de l'une à l'autre avec le zoom.
type Point = { x: number; y: number };
const yBezier = (pts: Point[], x: number) => {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (x <= b.x) {
      const m = (a.x + b.x) / 2;
      let bas = 0;
      let haut = 1;
      for (let k = 0; k < 30; k++) {
        const u = (bas + haut) / 2;
        const v = 1 - u;
        const xu = v * v * v * a.x + 3 * v * v * u * m + 3 * v * u * u * m + u * u * u * b.x;
        if (xu < x) bas = u;
        else haut = u;
      }
      const u = (bas + haut) / 2;
      const v = 1 - u;
      return v * v * v * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u * u * u * b.y;
    }
  }
  return pts[pts.length - 1].y;
};
const DEBUT_TRACE = { x: X0, y: ZERO - 22 * ECH };
const FIN_TRACE = { x: X0 + LARGEUR, y: ZERO + 12 * ECH };
const ETAPES_PTS = ETAPES.map((e, i) => ({ x: centreEtape(i), y: ZERO - e.score * ECH }));
const LISSE = [DEBUT_TRACE, ...ETAPES_PTS, FIN_TRACE];
const traceA = (d: number): Point[] => [
  DEBUT_TRACE,
  ETAPES_PTS[0],
  ETAPES_PTS[1],
  ...PTS_SOUS.map((p) => ({ x: p.x, y: yBezier(LISSE, p.x) + (p.y - yBezier(LISSE, p.x)) * d })),
  ETAPES_PTS[3],
  ETAPES_PTS[4],
  FIN_TRACE,
];
const chemin = (pts: Point[]) =>
  pts.reduce((c, p, i) => (i === 0 ? `M${p.x},${p.y}` : `${c} C${(pts[i - 1].x + p.x) / 2},${pts[i - 1].y} ${(pts[i - 1].x + p.x) / 2},${p.y} ${p.x},${p.y}`), "");

// Vol en rase-mottes au-dessus de la frise basculée dans l'espace, puis la feuille se redresse.
const DEBUT_VOL = 21.95;
// Passage du mur à la frise : la carte jaune (notre commentaire) devient la pièce de tangram, puis la
// frise s'ouvre en cercle autour d'elle (REVELATION).
const MORPHOSE = [21.6, DEBUT_VOL];
const REVELATION = [21.8, 22.4];
// Fin du parcours : la pièce saute du bout de la courbe et atterrit à côté du titre du plan d'action.
export const DEPART_SAUT = 29.7;
// Instant où la voix dit « chiffre d'affaires en jeu ».
const CA_LIVRAISON = 28.35;
export const ATTERRISSAGE = 30.55;
const REDRESSE = 23.9;
const FIN_PP = 24.75;
// Frise de face (la vue basculée faisait « too much ») : 0 degré.
const ANGLE_VOL = 0;
const PERSPECTIVE = 1800;
// Pendant le vol, la pièce est dans le tiers gauche de l'écran : la frise file jusqu'au bord droit.
const DECALAGE_VOL = 320;
const DEBUT_FRISE = DEBUT_VOL - 0.8;
const PIRE = 25.9;
const CITATION = 26.45;
const DEPART_CITATION = 27.3;
const lisse = (n: number) => n * n * (3 - 2 * n);
const accelere = (n: number) => n * n;
// Trajet de la pièce : [instant, abscisse, façon d'avancer]. Elle accélère dans les descentes.
const TRAJET: [number, number, (n: number) => number][] = [
  // Vol en rase-mottes : la pièce traverse S'informer et arrive sur Commander.
  [DEBUT_VOL, X0 + 2, lisse],
  [FIN_PP, centreEtape(1), (n) => 1 - Math.pow(1 - n, 1.6)],
  [25.4, PTS_SOUS[0].x, accelere],
  [PIRE, PTS_SOUS[1].x, lisse],
  [27.35, PTS_SOUS[1].x, lisse],
  [27.75, PTS_SOUS[2].x, lisse],
  [28.1, PTS_SOUS[3].x, accelere],
  [28.6, centreEtape(3), lisse],
  [29.1, centreEtape(4), lisse],
  // Elle ne s'arrête pas au bout : elle prend de l'élan et s'envole vers le plan d'action (PieceTransit).
  [DEPART_SAUT, X0 + LARGEUR - 6, accelere],
];
const xPiece = (t: number) => {
  if (t <= TRAJET[0][0]) return TRAJET[0][1];
  for (let i = 1; i < TRAJET.length; i++) {
    const [t1, x1, f] = TRAJET[i];
    const [t0, x0] = TRAJET[i - 1];
    if (t <= t1) return x0 + (x1 - x0) * f((t - t0) / (t1 - t0));
  }
  return TRAJET[TRAJET.length - 1][1];
};

// Caméra du tableau de bord (coordonnées de la page) : la colonne Livraison est centrée en x = 960.
const CLES_SUITE_H: Cle[] = [
  // La feuille redressée tombe exactement sur ce cadrage (centre 960 x 660, zoom 1,14).
  [FIN_PP, 960, 660, 1.14],
  [24.85, 960, 660, 1.14],
  [25.45, 960, 732, 4.2],
  [27.55, 960, 732, 4.2],
  [28.4, 960, 660, 1.14],
  [30.45, 1000, 680, 1.2],
];
// Vertical : la page entière (indicateurs sur deux rangées, frise dessous) tient en largeur.
const CLES_SUITE_V: Cle[] = [
  [FIN_PP, 960, 720, 0.66],
  [24.85, 960, 720, 0.66],
  [25.45, 960, 90 + 640 + 250, 2.45],
  [27.55, 960, 90 + 640 + 250, 2.45],
  [28.4, 960, 720, 0.66],
  [30.45, 990, 730, 0.69],
];
const clesSuite = () => (V ? CLES_SUITE_V : CLES_SUITE_H);
// Origine de la frise dans la page.
const OX = 140 + 36;
const oy = () => 90 + (V ? 640 : 322);
// Position de la pièce dans la page : pendant le vol, la caméra la garde au centre de l'écran.
const posPiece = (t: number): [number, number] => {
  const x = xPiece(t);
  return [OX + x, oy() + yBezier(traceA(0), x)];
};
const ZOOM_VOL = 2.6;
// Taille du wagon à l'écran (demi-largeur, en pixels) selon le zoom : il grandit un peu quand on
// s'approche et rapetisse quand on recule, pour garder la même proportion avec la frise.
const tailleWagon = (z: number) => (V ? 1.25 * KZ() * 22 * Math.pow(z / KZ(), 0.45) : 22 * Math.pow(z, 0.45));
// De face, la caméra suit la pièce en reculant doucement (2,6 puis 1,7), puis dévoile tout le tableau de bord.
const zoomVol = (t: number) => KZ() * (ZOOM_VOL - 0.9 * entre(t, DEBUT_VOL, REDRESSE, 0, 1, (n) => n * n * (3 - 2 * n)));
const clesTableau = (t: number): Cle[] =>
  t < REDRESSE ? [[0, ...posPiece(t), zoomVol(t)]] : [[REDRESSE, ...posPiece(REDRESSE), zoomVol(REDRESSE)], ...clesSuite()];

const Frise: React.FC<{ t: number }> = ({ t }) => {
  const z = camera(t, clesTableau(t)).z;
  const trace = 1;
  const principal = t > FIN_PP ? 1 - entre(z, 1.3, 2.0, 0, 1) : 1;
  const detail = t > FIN_PP ? entre(z, 2.0, 3.4, 0, 1) : 0;
  // Le creux se transforme dès que la caméra commence à plonger.
  // (seulement pendant la plongée dans la Livraison, pas pendant le zoom du départ sur les rails).
  const forme = t > FIN_PP ? entre(z, 1.3, 3.0, 0, 1, (n) => n * n * (3 - 2 * n)) : 0;
  const pts = traceA(forme);
  const yAuPoint = (x: number) => yBezier(pts, x);
  const alerte = ressort(t, PIRE, 9);
  const pouls = t > PIRE ? 0.5 + 0.5 * Math.sin((t - PIRE) * 8) : 0;
  const approche = ressort(t, 24.3, 10);
  // La pièce : un triangle du logo, posé sur le tracé et incliné selon la pente.
  const xp = xPiece(t);
  const yp = yAuPoint(xp);
  const pente = Math.atan2(yAuPoint(xp + 1.5) - yAuPoint(xp - 1.5), 3);
  const secousseImpact = t > PIRE ? Math.sin((t - PIRE) * 38) * 14 * Math.exp(-(t - PIRE) * 5) : 0;
  const taille = tailleWagon(z) / z;
  // Pendant le vol, la pièce est dessinée hors de la feuille basculée (PieceVol), face à nous.
  const visible = t < FIN_PP || t >= DEPART_SAUT ? 0 : 1;
  const ty = (p: { y: number }) => p.y;
  return (
    <svg width={1568} height={548} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <rect x={X0} y={90} width={LARGEUR} height={ZERO - 90} fill={C.vertFond} opacity={0.7} />
      <rect x={X0} y={ZERO} width={LARGEUR} height={410 - ZERO} fill={C.rougeFond} opacity={0.7} />
      <rect x={L0} y={ZERO} width={COL} height={410 - ZERO} fill={C.rouge} opacity={0.14 * approche} />
      <line x1={X0} x2={X0 + LARGEUR} y1={ZERO} y2={ZERO} stroke={C.encreDouce} strokeWidth={2 / Math.max(1, z * 0.6)} strokeDasharray="6 8" opacity={0.5} />
      {ETAPES.slice(1).map((_, i) => (
        <line key={i} x1={X0 + (i + 1) * COL} x2={X0 + (i + 1) * COL} y1={90} y2={410} stroke={C.blanc} strokeWidth={3} />
      ))}
      {/* Séparations des sous-étapes, visibles en s'approchant. */}
      {SOUS.slice(1).map((_, i) => (
        <line key={i} x1={L0 + (i + 1) * SCOL} x2={L0 + (i + 1) * SCOL} y1={90} y2={410} stroke={C.blanc} strokeWidth={0.8} opacity={detail} />
      ))}
      <rect x={L0 + SCOL} y={ZERO} width={SCOL} height={410 - ZERO} fill={C.rouge} opacity={0.18 * alerte * detail} />
      <path d={chemin(pts)} fill="none" stroke={C.encre} strokeWidth={5 / Math.max(1, z * 0.55)} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - trace} />

      {/* Étapes principales : points, scores, numéros et noms. Ils s'effacent quand on s'approche. */}
      <g opacity={principal}>
        {ETAPES.map((e, i) => {
          const x = centreEtape(i);
          const y = i === 2 ? yAuPoint(x) : ty({ y: ZERO - e.score * ECH });
          const a = ressort(t, DEBUT_FRISE + (1.0 * (i + 0.5)) / 5, 11);
          const negatif = e.score < 0;
          return (
            <g key={e.nom}>
              <circle cx={x} cy={y} r={14 * a} fill={negatif ? C.rouge : C.vert} stroke={C.blanc} strokeWidth={4} />
              <g opacity={a} transform={`translate(${x} ${y - 50 * KT()}) scale(${(0.6 + 0.4 * a) * KT()})`}>
                <rect x={-46} y={-21} width={92} height={42} rx={21} fill={C.blanc} stroke={C.grisClair} strokeWidth={2} />
                <text x={0} y={9} textAnchor="middle" fontSize={25} fontWeight={800} fill={negatif ? C.rougeTexte : C.vertTexte} fontFamily="Figtree">
                  {signe(e.score)}
                </text>
              </g>
              {i === 2 && (
                // « et le chiffre d'affaires en jeu » : le montant de la Livraison apparaît au-dessus de son score.
                <g opacity={ressort(t, CA_LIVRAISON, 11)} transform={`translate(${x} ${y - 112 * KT()}) scale(${(0.6 + 0.4 * ressort(t, CA_LIVRAISON, 11)) * KT()})`}>
                  <rect x={-118} y={-25} width={236} height={50} rx={25} fill={C.encre} />
                  <text x={0} y={9} textAnchor="middle" fontSize={25} fontWeight={800} fill={C.blanc} fontFamily="Figtree">
                    61 800 € en jeu
                  </text>
                </g>
              )}
              <g opacity={ressort(t, DEBUT_VOL - 0.5 + i * 0.05)}>
                <circle cx={x} cy={440 + 12 * KT()} r={18 * KT()} fill={C.beurre} />
                <text x={x} y={440 + 21 * KT()} textAnchor="middle" fontSize={22 * KT()} fontWeight={800} fill={C.encre} fontFamily="Figtree">
                  {i + 1}
                </text>
                <text x={x} y={440 + 65 * KT()} textAnchor="middle" fontSize={26 * (V ? 1.3 : 1)} fontWeight={700} fill={C.encre} fontFamily="Figtree">
                  {e.nom}
                </text>
              </g>
            </g>
          );
        })}
      </g>

      {/* Sous-étapes de la Livraison, à l'échelle du zoom (environ 4 fois). */}
      <g opacity={detail}>
        {SOUS.map((e, i) => {
          const p = PTS_SOUS[i];
          const pire = i === 1;
          const negatif = e.score < 0;
          const r = 4.2 * (pire ? 1 + 0.45 * alerte : 1);
          return (
            <g key={e.nom}>
              {pire && t > PIRE && <circle cx={p.x} cy={p.y} r={r + 3 + 4 * pouls} fill="none" stroke={C.rouge} strokeWidth={1.2} opacity={0.5 * (1 - pouls)} />}
              <circle cx={p.x} cy={p.y} r={r} fill={negatif ? C.rouge : C.vert} stroke={C.blanc} strokeWidth={1.2} />
              <g transform={`translate(${p.x} ${p.y - 15 * KS()}) scale(${(pire ? 1 + 0.3 * alerte : 1) * KS()})`}>
                <rect x={-12} y={-6} width={24} height={12} rx={6} fill={C.blanc} stroke={C.grisClair} strokeWidth={0.5} />
                <text x={0} y={2.6} textAnchor="middle" fontSize={7.4} fontWeight={800} fill={negatif ? C.rougeTexte : C.vertTexte} fontFamily="Figtree">
                  {signe(e.score)}
                </text>
              </g>
              <text x={p.x} y={p.y + 19 * KS()} textAnchor="middle" fontSize={6.2 * KS()} fontWeight={700} fill={C.encre} fontFamily="Figtree">
                {e.nom}
              </text>
            </g>
          );
        })}
      </g>

      {/* La pièce de tangram qui parcourt le tracé. */}
      <g
        opacity={Math.min(1, visible * 2)}
        transform={`translate(${xp} ${yp}) rotate(${(pente * 180) / Math.PI + secousseImpact}) scale(${taille * (0.5 + 0.5 * visible)})`}
      >
        <Wagon />
      </g>
    </svg>
  );
};

// La phrase du client, accrochée au point le plus bas (position à l'écran pendant le zoom).
const Citation: React.FC<{ t: number }> = ({ t }) => {
  if (t < CITATION || t > DEPART_CITATION + 0.3) return null;
  const a = ressort(t, CITATION, 12) * (1 - entre(t, DEPART_CITATION, DEPART_CITATION + 0.25, 0, 1));
  const p = PTS_SOUS[1];
  // Position à l'écran du point « Délai de livraison », avec la caméra du moment.
  const c = camera(CITATION, clesTableau(CITATION));
  const sx = CX() + (OX + p.x - c.x) * c.z;
  const sy = CY() + (oy() + p.y - c.y) * c.z;
  // En vertical, la citation se place au-dessus du point, centrée ; en horizontal, à sa gauche.
  const bx = V ? CX() : 700;
  const by = V ? 190 : sy - 70;
  return (
    <>
      <svg width={1920} height={1350} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={sx - (V ? 0 : 30)} y1={sy - (V ? 40 : 10)} x2={bx} y2={by + (V ? 60 : 0)} stroke={C.encre} strokeWidth={3} strokeDasharray="3 8" strokeLinecap="round" opacity={a} />
      </svg>
      <div
        style={{
          position: "absolute",
          ...(V ? { left: 40, right: 40, justifyContent: "center", flexWrap: "wrap", top: by - 40, whiteSpace: "normal", textAlign: "center" } : { right: 1920 - 700, top: sy - 108 }),
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "16px 26px",
          borderRadius: 22,
          background: C.encre,
          color: C.blanc,
          boxShadow: "0 18px 40px rgba(30,16,51,0.25)",
          opacity: Math.min(1, a * 2),
          transform: `translate${V ? "Y" : "X"}(${(1 - a) * -60}px) scale(${0.7 + 0.3 * a})`,
          transformOrigin: V ? "50% 50%" : "100% 50%",
          ...(V ? {} : { whiteSpace: "nowrap" }),
        }}
      >
        <span style={{ fontSize: V ? 32 : 22, fontWeight: 700, color: C.beurre }}>Note : 6 / 10</span>
        <span style={{ fontSize: V ? 42 : 34, fontWeight: 700 }}>« trois semaines pour être livré »</span>
      </div>
    </>
  );
};

// ---------- Tableau de bord ----------
// Passage à la scène 4 : la scène 3 est poussée vers la gauche.
export const POUSSEE = [30.0, 30.45];
const enDouceur = (n: number) => (n < 0.5 ? 4 * n * n * n : 1 - Math.pow(-2 * n + 2, 3) / 2);

const Tableau: React.FC<{ t: number }> = ({ t }) => {
  if (t < REVELATION[0]) return null;
  const fenetre = ressort(t, 21.3, 13);
  const compte = entre(t, FIN_PP - 0.1, FIN_PP + 1.0, 1, 12480, (n) => 1 - Math.pow(1 - n, 3));
  const remplissage = entre(t, FIN_PP, FIN_PP + 0.8, 0, 1);
  const carte = ressort(t, 21.3, 13);
  return (
    <Camera t={t} cles={clesTableau(t)} extra={secousse(t, [PIRE], 0.015)}>
      <Carte style={{ left: 140, top: 90, width: 1640, height: V ? 1240 : 900, overflow: "hidden", opacity: Math.min(1, fenetre * 2), transform: `scale(${1.25 - 0.25 * fenetre})` }}>
        <div style={{ height: 76, display: "flex", alignItems: "center", gap: 16, padding: "0 36px", borderBottom: `2px solid ${C.grisClair}` }}>
          <Logo taille={36} />
          <div style={{ fontSize: 26, fontWeight: 800 }}>Tableau de bord</div>
          <div style={{ marginLeft: "auto", fontSize: 22, color: C.encreDouce, fontWeight: 600 }}>Parcours d'achat</div>
        </div>
        <div style={{ position: "absolute", left: 36, top: 106, width: 1568, display: V ? "grid" : "flex", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
          <Indicateur t={t} i={0} libelle="Commentaires analysés">
            <div style={{ fontSize: V ? 100 : 64, fontWeight: 800, marginTop: V ? 6 : 14 }}>{fmt(compte)}</div>
          </Indicateur>
          <Indicateur t={t} i={1} libelle="Recommandation (NPS)">
            <div style={{ fontSize: V ? 100 : 64, fontWeight: 800, marginTop: V ? 6 : 14 }}>{signe(entre(t, FIN_PP, FIN_PP + 0.9, 0, -12))}</div>
          </Indicateur>
          <Indicateur t={t} i={2} libelle="Tonalité">
            <div style={{ display: "flex", height: 22, borderRadius: 11, overflow: "hidden", marginTop: 34, background: C.grisClair }}>
              <div style={{ width: `${58 * remplissage}%`, background: C.vert }} />
              <div style={{ width: `${42 * remplissage}%`, background: C.rouge }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: V ? 32 : 22, fontWeight: 700, marginTop: 14 }}>
              <span style={{ color: C.vertTexte }}>{Math.round(58 * remplissage)} % positif</span>
              <span style={{ color: C.rougeTexte }}>{Math.round(42 * remplissage)} % négatif</span>
            </div>
          </Indicateur>
          <Indicateur t={t} i={3} libelle="Clients à risque de départ">
            <div style={{ fontSize: V ? 100 : 64, fontWeight: 800, marginTop: V ? 6 : 14, color: C.rougeTexte }}>{fmt(compte * 0.15)}</div>
            {/* Chiffre d'affaires de ces clients, en gris neutre comme dans l'application. */}
            <div style={{ fontSize: V ? 32 : 22, fontWeight: 700, color: C.encreDouce, marginTop: 4 }}>{fmt((compte / 12480) * 284300)} € en jeu</div>
          </Indicateur>
        </div>
        <div
          style={{
            position: "absolute",
            left: 36,
            top: V ? 640 : 322,
            width: 1568,
            height: V ? 570 : 548,
            borderRadius: 22,
            border: `2px solid ${C.grisClair}`,
            boxSizing: "border-box",
            opacity: Math.min(1, carte * 2),
            transform: `translateY(${(1 - carte) * 60}px)`,
          }}
        >
          <div style={{ position: "absolute", left: 34, top: V ? 14 : 26, fontSize: V ? 30 : 28, fontWeight: 800, opacity: 1 - entre(camera(t, clesTableau(t)).z, 1.6, 2.4, 0, 1) }}>Parcours client</div>
          <Frise t={t} />
        </div>
      </Carte>
    </Camera>
  );
};

const angleVol = (t: number) => (t >= FIN_PP ? 0 : ANGLE_VOL * (1 - entre(t, REDRESSE, FIN_PP, 0, 1, enDouceur)));
// Projection d'un point de l'écran (avant bascule) par la rotation de la feuille autour du centre.
const projette = (sx: number, sy: number, _angle: number) => ({ x: sx, y: sy, k: 1 });
// La pièce pendant le vol : dessinée face à nous, posée sur la courbe, à la même taille que sur la frise.
const ecranVol = (t: number) => {
  const angle = angleVol(t);
  const c = camera(t, clesTableau(t));
  const [ax, ay] = posPiece(t);
  const p = projette(CX() + (ax - c.x) * c.z, CY() + (ay - c.y) * c.z, angle);
  const x = xPiece(t);
  const pente = Math.atan2(yBezier(traceA(0), x + 1.5) - yBezier(traceA(0), x - 1.5), 3);
  const rot = Math.atan2(Math.sin(pente), Math.cos(pente) * Math.cos((angle * Math.PI) / 180));
  return { x: p.x, y: p.y, rot, s: tailleWagon(c.z) * p.k };
};
const PieceVol: React.FC<{ t: number }> = ({ t }) => {
  if (t < DEBUT_VOL || t >= FIN_PP) return null;
  const { x, y, rot, s } = ecranVol(t);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) rotate(${(rot * 180) / Math.PI}) scale(${s})`}>
        <Wagon />
      </g>
    </svg>
  );
};

// La carte jaune du mur (66 x 38 à l'écran, au centre) se replie en triangle et glisse jusqu'à la
// place de la pièce au début du vol : sommets de la carte vers sommet, milieu de l'hypoténuse et
// deux coins de la base du triangle.
const Morphose: React.FC<{ t: number }> = ({ t }) => {
  if (t < MORPHOSE[0] || t >= MORPHOSE[1]) return null;
  const e = enDouceur(entre(t, MORPHOSE[0], MORPHOSE[1], 0, 1, (n) => n));
  const v = ecranVol(MORPHOSE[1]);
  const carte = [[-33, -19], [33, -19], [33, 19], [-33, 19]].map(([a, b]) => [CX() + a, CY() + b]);
  const tri = [[-1, -1.9], [0, -1.01], [1, -0.12], [-1, -0.12]].map(([a, b]) => {
    const c = Math.cos(v.rot), sn = Math.sin(v.rot);
    return [v.x + (a * c - b * sn) * v.s, v.y + (a * sn + b * c) * v.s];
  });
  const pts = carte.map(([a, b], i) => `${a + (tri[i][0] - a) * e},${b + (tri[i][1] - b) * e}`).join(" ");
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <polygon points={pts} fill={e < 0.5 ? C.beurrePale : C.beurre} stroke={C.beurre} strokeWidth={4 + (0.5 * v.s - 4) * e} strokeLinejoin="round" />
    </svg>
  );
};

// Le saut : la pièce quitte le bout de la courbe en tournant sur elle-même ; pendant ce temps, la
// scène 3 est poussée vers la gauche (POUSSEE) et la pièce atterrit dans la scène 4, à côté du titre
// « Plan d'action » (position à l'écran calculée avec la caméra de la scène 4 : centre 610 x 540, zoom 1,3).
const CIBLE_PLAN = { x: 960 + (206 + 15 - 610) * 1.3, y: 540 + (230 - 540) * 1.3 };
export const PieceTransit: React.FC<{ t: number }> = ({ t }) => {
  const { v } = useFormat();
  V = v;
  if (t < DEPART_SAUT || t >= ATTERRISSAGE) return null;
  const c = camera(DEPART_SAUT, clesTableau(DEPART_SAUT));
  const [ax, ay] = posPiece(DEPART_SAUT);
  const depart = { x: CX() + (ax - c.x) * c.z, y: CY() + (ay - c.y) * c.z };
  const poussee = entre(t, POUSSEE[0], POUSSEE[1], 0, 1, enDouceur);
  // La cible arrive avec la scène 4, qui entre par la droite.
  // En vertical, la scène 4 commence centrée en 610 x 540 avec un zoom de 1,1.
  const plan = V ? { x: CX() + (206 + 15 - 610) * 1.1, y: CY() + (230 - 540) * 1.1 } : CIBLE_PLAN;
  const cible = { x: plan.x + (1 - poussee) * (V ? 1080 : 1920), y: plan.y };
  const u = entre(t, DEPART_SAUT, ATTERRISSAGE, 0, 1, (n) => n);
  const e = enDouceur(u);
  const x = depart.x + (cible.x - depart.x) * e;
  const y = depart.y + (cible.y - depart.y) * e - Math.sin(Math.PI * u) * 110;
  const taille = tailleWagon(c.z) + (15 - tailleWagon(c.z)) * e;
  const tour = 360 * enDouceur(u);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) rotate(${tour}) scale(${taille})`}>
        <Wagon />
      </g>
    </svg>
  );
};

export const Scene3: React.FC<{ t: number }> = ({ t }) => {
  const { L, H, v } = useFormat();
  V = v;
  if (t < 20.05 || t > POUSSEE[1]) return null;
  const entree = entre(t, 20.05, 20.6, 1, 0, (n) => 1 - Math.pow(1 - n, 3));
  const poussee = entre(t, POUSSEE[0], POUSSEE[1], 0, 1, enDouceur);
  return (
    <AbsoluteFill style={{ fontFamily: POLICE, overflow: "hidden", // Fond plein tant que la scène monte par-dessus l'analyse sur fond nuit, puis les halos du fond général.
      background: `rgba(251,250,255,${1 - entre(t, 20.7, 21.5, 0, 1)})`, transform: `translate(${-poussee * L}px, ${entree * (H + 20)}px)` }}>
      <Mur t={t} />
      {/* La frise basculée : vue en rase-mottes, puis la feuille se redresse face à nous. */}
      <div style={{ position: "absolute", inset: 0, perspective: `${PERSPECTIVE}px`, perspectiveOrigin: `${960 - DECALAGE_VOL}px 540px`, clipPath: t < REVELATION[1] ? `circle(${entre(t, REVELATION[0], REVELATION[1], 0, 2300, (n) => n * n * n)}px at ${ecranVol(DEBUT_VOL).x}px ${ecranVol(DEBUT_VOL).y}px)` : undefined }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "960px 540px", transform: angleVol(t) > 0.01 ? `translateX(${-DECALAGE_VOL * (angleVol(t) / ANGLE_VOL)}px) rotateY(${angleVol(t)}deg)` : undefined }}>
          <Tableau t={t} />
        </div>
      </div>
      <PieceVol t={t} />
      <Morphose t={t} />
      <Citation t={t} />
    </AbsoluteFill>
  );
};
