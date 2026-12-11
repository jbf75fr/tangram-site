import React from "react";
import { Easing, interpolate, spring } from "remotion";

// Couleurs du site (identité « Nuit et beurre », mêmes valeurs que l'application).
// Couleurs de la piste « Lumière » du site (10/12/2026) : fond très clair, textes secondaires,
// filets et barres de tonalité repris de maquette/V2.dc.html.
export const C = {
  fond: "#fbfaff",
  blanc: "#ffffff",
  encre: "#1e1033",
  encreDouce: "#4a4260",
  gris: "#d9d5e3",
  grisClair: "#ebe9f4",
  iris: "#3a0ca3",
  irisPale: "#e6e0f7",
  beurre: "#ffe45c",
  beurrePale: "#fff3a6",
  vert: "#3fae6c",
  vertTexte: "#1c7a43",
  vertFond: "#e3f4ea",
  rouge: "#e0574a",
  rougeTexte: "#b42318",
  rougeFond: "#fce6e3",
};

export const FPS = 30;
export const POLICE = "Figtree, sans-serif";
// Cartes du site : ombre plus douce et filet clair.
export const OMBRE = "0 18px 48px rgba(30,16,51,0.07), 0 2px 8px rgba(30,16,51,0.04)";

export const doux = Easing.bezier(0.2, 0.7, 0.2, 1);

// Valeur animée entre deux instants (en secondes), bornée aux extrémités.
export const entre = (
  t: number,
  debut: number,
  fin: number,
  de: number,
  a: number,
  easing: (n: number) => number = doux,
) =>
  interpolate(t, [debut, fin], [de, a], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

// Ressort qui démarre à l'instant « debut » (en secondes).
export const ressort = (t: number, debut: number, amorti = 15) =>
  spring({
    frame: Math.max(0, (t - debut) * FPS),
    fps: FPS,
    config: { damping: amorti, mass: 0.55, stiffness: 240 },
  });

// Caméra : suite de clés [instant, x visé, y visé, zoom]. Image toujours nette (pas de flou de mouvement).
export type Cle = [number, number, number, number];
const vif = Easing.bezier(0.76, 0, 0.24, 1);
export const camera = (t: number, cles: Cle[]) => {
  if (t <= cles[0][0]) return { x: cles[0][1], y: cles[0][2], z: cles[0][3] };
  for (let i = 0; i < cles.length - 1; i++) {
    const [t0, x0, y0, z0] = cles[i];
    const [t1, x1, y1, z1] = cles[i + 1];
    if (t <= t1) {
      const u = vif((t - t0) / (t1 - t0));
      return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, z: z0 * Math.pow(z1 / z0, u) };
    }
  }
  const d = cles[cles.length - 1];
  return { x: d[1], y: d[2], z: d[3] };
};

// Petit à-coup de zoom à chaque instant donné (apparition d'une étiquette, clic).
export const secousse = (t: number, instants: number[], force = 0.025) =>
  instants.reduce((acc, i) => acc + (t >= i ? force * Math.exp(-(t - i) * 9) : 0), 0);

// Format de la vidéo : horizontal 16:9 (site) ou vertical 4:5 (LinkedIn). Les scènes lisent v pour
// choisir leur mise en page ; la caméra centre toujours son point sur le milieu de l'image.
export const Format = React.createContext({ L: 1920, H: 1080 });
export const useFormat = () => {
  const f = React.useContext(Format);
  return { ...f, v: f.H > f.L };
};

export const Camera: React.FC<{ t: number; cles: Cle[]; extra?: number; children: React.ReactNode }> = ({ t, cles, extra = 0, children }) => {
  const { L, H } = useFormat();
  const c = camera(t, cles);
  const z = c.z * (1 + extra);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        transformOrigin: "0 0",
        // En vertical, le centre est remonté pour laisser le bas de l'image aux phrases incrustées.
        transform: `translate(${L / 2}px, ${H / 2 - (H > L ? 110 : 0)}px) scale(${z}) translate(${-c.x}px, ${-c.y}px)`,
      }}
    >
      {children}
    </div>
  );
};

export const Curseur: React.FC<{ x: number; y: number; appui?: boolean; opacite?: number }> = ({ x, y, appui, opacite = 1 }) => (
  <svg
    width={44}
    height={52}
    viewBox="0 0 22 26"
    style={{ position: "absolute", left: x, top: y, opacity: opacite, transform: `scale(${appui ? 0.85 : 1})`, transformOrigin: "0 0", filter: "drop-shadow(0 4px 8px rgba(30,16,51,0.3))" }}
  >
    <path d="M1,1 L1,20 L6,15.5 L9.5,23.5 L13,22 L9.5,14.5 L16,14.5 Z" fill="#ffffff" stroke="#1e1033" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

// Les sept pièces du logo, sur une grille de 32 (voir favicon.svg du site).
// Logo aux coins arrondis (même dessin que components/Logo.tsx de l'application) : d est le tracé
// arrondi, points garde les sommets d'origine pour calculer le centre de chaque pièce.
export const PIECES_LOGO: { points: string; d: string; couleur: string }[] = [
  { points: "0,0 32,0 16,16", d: "M3.39 3.39 Q0 0 4.8 0 L27.2 0 Q32 0 28.61 3.39 L19.39 12.61 Q16 16 12.61 12.61 Z", couleur: C.beurre },
  { points: "0,0 16,16 0,32", d: "M0 4.8 Q0 0 3.39 3.39 L12.61 12.61 Q16 16 12.61 19.39 L3.39 28.61 Q0 32 0 27.2 Z", couleur: C.encre },
  { points: "32,16 32,32 16,32", d: "M28.61 19.39 Q32 16 32 20.8 L32 27.2 Q32 32 27.2 32 L20.8 32 Q16 32 19.39 28.61 Z", couleur: C.encre },
  { points: "32,0 32,16 24,8", d: "M28.61 3.39 Q32 0 32 4.8 L32 11.2 Q32 16 28.61 12.61 L27.39 11.39 Q24 8 27.39 4.61 Z", couleur: C.iris },
  { points: "16,16 24,24 8,24", d: "M12.61 19.39 Q16 16 19.39 19.39 L20.61 20.61 Q24 24 19.2 24 L12.8 24 Q8 24 11.39 20.61 Z", couleur: C.iris },
  { points: "16,16 24,8 32,16 24,24", d: "M19.39 19.39 Q16 16 19.39 12.61 L20.61 11.39 Q24 8 27.39 11.39 L28.61 12.61 Q32 16 28.61 19.39 L27.39 20.61 Q24 24 20.61 20.61 Z", couleur: C.beurrePale },
  { points: "0,32 8,24 24,24 16,32", d: "M4.8 32 Q0 32 3.39 28.61 L4.61 27.39 Q8 24 12.8 24 L19.2 24 Q24 24 20.61 27.39 L19.39 28.61 Q16 32 11.2 32 Z", couleur: C.beurre },
];

// Polygone aux coins arrondis, comme les pièces du logo : chaque sommet est remplacé par une courbe
// qui commence et finit à une distance r de lui sur ses deux côtés.
export const arrondi = (pts: [number, number][], r: number) => {
  const n = pts.length;
  const coin = (i: number) => {
    const [x, y] = pts[i];
    const vers = (j: number) => {
      const [a, b] = pts[(j + n) % n];
      const l = Math.hypot(a - x, b - y);
      const k = Math.min(r, l / 2) / l;
      return [x + (a - x) * k, y + (b - y) * k];
    };
    return { avant: vers(i - 1), apres: vers(i + 1), x, y };
  };
  const cs = pts.map((_, i) => coin(i));
  return cs.map((c, i) => `${i ? "L" : "M"}${c.avant[0]} ${c.avant[1]} Q${c.x} ${c.y} ${c.apres[0]} ${c.apres[1]}`).join(" ") + " Z";
};

// La pièce du parcours (le « wagon ») : triangle du logo aux coins arrondis, avec une ombre douce
// et un reflet, dessiné dans un repère où il mesure 2 de large (à mettre à l'échelle par le parent).
export const Wagon: React.FC = () => (
  <g>
    <path d={arrondi([[-0.92, 0.1], [1.08, 0.1], [-0.92, -1.68]], 0.36)} transform="translate(0.06 0.16)" fill={C.encre} opacity={0.16} />
    <path d={arrondi([[-0.92, -0.2], [0.92, -0.2], [-0.92, -1.78]], 0.36)} fill={C.beurre} />
    <path d={arrondi([[-0.62, -0.62], [-0.08, -0.62], [-0.62, -1.1]], 0.1)} fill={C.blanc} opacity={0.45} />
  </g>
);

export const Logo: React.FC<{ taille: number; contour?: string }> = ({ taille, contour = C.blanc }) => (
  <svg width={taille} height={taille} viewBox="-1 -1 34 34">
    {PIECES_LOGO.map((p, i) => (
      <path key={i} d={p.d} fill={p.couleur} stroke={contour} strokeWidth={1.1} strokeLinejoin="round" />
    ))}
  </svg>
);

export const Marque: React.FC<{ taille: number }> = ({ taille }) => (
  <span style={{ fontFamily: POLICE, fontWeight: 800, fontSize: taille, color: C.encre, letterSpacing: -0.02 * taille }}>
    tangram<span style={{ color: C.iris }}>.cx</span>
  </span>
);

// Petit triangle de tangram, utilisé comme pastille dans les étiquettes.
export const Triangle: React.FC<{ couleur: string; taille?: number; rotation?: number }> = ({ couleur, taille = 26, rotation = 0 }) => (
  <svg width={taille} height={taille} viewBox="0 0 32 32" style={{ transform: `rotate(${rotation}deg)`, flex: "none" }}>
    <path d={arrondi([[0, 0], [32, 0], [0, 32]], 5)} fill={couleur} />
  </svg>
);

export const Carte: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      position: "absolute",
      background: C.blanc,
      borderRadius: 32,
      boxShadow: OMBRE,
      border: `1.5px solid ${C.grisClair}`,
      boxSizing: "border-box",
      fontFamily: POLICE,
      color: C.encre,
      ...style,
    }}
  >
    {children}
  </div>
);

// Pseudo-hasard stable d'une image à l'autre.
export const hasard = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const fmt = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const signe = (n: number) => (Math.round(n) > 0 ? "+" : "") + Math.round(n);
