import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FPS, Logo, Marque, POLICE, ressort } from "./commun";
import { Introduction } from "./Introduction";
import { LEGENDES } from "./legendes";

// Version du post LinkedIn, verticale 4:5 (1080 x 1350) : la vidéo de l'accueil au milieu, en pleine
// largeur, la marque au-dessus et la phrase de la voix en grand dessous (LinkedIn lit les vidéos sans le son).
const ECHELLE = 1080 / 1920;
const HAUT = 250;
const BAS = HAUT + 1080 * ECHELLE;

export const LinkedIn: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const legende = LEGENDES.find((l) => t >= l.debut - 0.05 && t < l.fin + 0.25);
  const a = legende ? ressort(t, legende.debut - 0.05, 14) : 0;
  return (
    <AbsoluteFill style={{ background: C.fond, fontFamily: POLICE }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: HAUT, display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}>
        <Logo taille={86} contour={C.fond} />
        <Marque taille={72} />
      </div>
      <div style={{ position: "absolute", left: 0, top: HAUT, width: 1920, height: 1080, transform: `scale(${ECHELLE})`, transformOrigin: "0 0", overflow: "hidden", boxShadow: "0 30px 80px rgba(30,16,51,0.18)" }}>
        <Introduction linkedin />
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: BAS + 50, bottom: 60, display: "flex", alignItems: "flex-start", justifyContent: "center", textAlign: "center" }}>
        {legende && (
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.2, letterSpacing: -1, color: C.encre, opacity: Math.min(1, a * 2), transform: `translateY(${(1 - a) * 24}px)` }}>
            {legende.texte}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
