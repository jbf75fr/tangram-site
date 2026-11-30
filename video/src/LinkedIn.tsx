import React from "react";
import { Format } from "./commun";
import { Introduction } from "./Introduction";

// Version du post LinkedIn, verticale 4:5 (1080 x 1350) : la même vidéo, chaque scène recomposée
// pour la verticale (voir useFormat dans commun.tsx), même voix et même musique.
export const LinkedIn: React.FC = () => (
  <Format.Provider value={{ L: 1080, H: 1350 }}>
    <Introduction linkedin />
  </Format.Provider>
);
