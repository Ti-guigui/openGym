/* L'Atelier : exercices animés. Positions en cm (sol y = 0), le mannequin regarde +Z, sa gauche est +X.
   Chaque exercice : durée d'une répétition (s), images clés (t de 0 à 1, la dernière rejoint la première),
   muscles principaux (p) et secondaires (s), étapes du tempo, et une version « erreur » à comparer.
   Les appuis (mains, pieds) sont donnés en position monde : la cinématique inverse calcule coudes et genoux. */

const D = Math.PI / 180;
const copie = o => JSON.parse(JSON.stringify(o));
const sin = a => Math.sin(a * D), cos = a => Math.cos(a * D);

/* Morceaux de poses réutilisés */
const MAIN_SOL = [90, 180, 0];            // main à plat, doigts vers l'avant, paume au sol
const PIED_PLAT = (lacet = 0) => [0, lacet, 0];
const PIED_ORTEILS = [110, 0, 0];         // sur la pointe, talon vers le ciel (planche, pompe)
const PIED_TALON = [-70, 0, 0];           // sur le talon, orteils vers le ciel (rowing)
const POING = { prono: 90, doigts: 50, phal: 65 };   // course : main souple à demi fermée, pouce vers le haut
const bras2 = (g, d = null) => ({ G: g, D: d || miroir(g) });
const jambes2 = (g, d = null) => ({ G: g, D: d || miroir(g) });
function miroir(m) {                       // même réglage de l'autre côté : on inverse x des cibles et des pôles
  const o = copie(m);
  if (o.ik) o.ik[0] = -o.ik[0];
  if (o.pole) o.pole[0] = -o.pole[0];
  if (o.pied) o.pied[1] = -o.pied[1];
  return o;
}
const col = (lomb = 0, thorax = 0, cou = 0, rot = 0) => ({ lomb: { flex: lomb, rot: rot / 2 }, thorax: { flex: thorax, rot: rot / 2 }, cou: { flex: cou } });

/* Corps rigide en appui sur la pointe des pieds ou les genoux (planche, pompe) :
   épaules à la hauteur hs, appui (cheville ou genou) à la hauteur ha, à la distance L le long du corps. */
function appui(hs, ha, Lepaule, Lappui, zAppui) {
  const th = Math.asin((hs - ha) / (Lepaule + Lappui)) / D;
  const yb = ha + Lappui * sin(th), zb = zAppui + Lappui * cos(th);
  return { pitch: 90 - th, y: yb, z: zb, ys: yb + Lepaule * sin(th), zs: zb + Lepaule * cos(th) };
}

import { RECALAGE } from "./recalage.js";
import { ECARTS } from "./ecarts.js";

export const EXERCICES = {};
const E = (id, def) => { EXERCICES[id] = def; return def; };

/* ---------- GAINAGE ---------- */
{ // Planche sur les avant-bras
  // épaules 33 cm au-dessus du sol (bras vertical sur le coude), pointe des pieds 80 cm derrière
  const P = (hs, lomb, cou, t, affaisse = 0) => {
    const a = appui(hs, 12, 43, 91, -84);
    return { t, racine: { p: [0, a.y - affaisse, a.z], r: [a.pitch - affaisse * 0.3, 0, 0] }, colonne: col(lomb, 0, cou),
      bras: bras2({ ik: [15, 4, a.zs + 23], pole: [0.1, -1, -0.4], main: MAIN_SOL }),
      jambes: jambes2({ ik: [10, 12, -84], pole: [0, -1, 0], pied: PIED_ORTEILS }) };
  };
  E("planche", {
    nom: "Planche ventrale", duree: 4, reps: 1, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 24, 0], dist: 300, el: 5 }, ombre: [0, 5, 70, 220], accessoires: [{ type: "tapis", p0: [0, 0, 5] }],
    muscles: { p: ["abdominaux", "obliques"], s: ["deltoides", "fessiers", "quadriceps", "pectoraux"] },
    tempo: [[0, "Tenir · respirer normalement"]],
    cles: [P(33, 0, -8, 0), P(33.4, 0, -8, 0.5)],
    erreur: { texte: "le bassin s'affaisse : le bas du dos se creuse et encaisse à la place des abdominaux.", zone: ["lombaires"],
      cles: [P(33, -18, -20, 0, 6), P(33.3, -18, -20, 0.5, 6)] }
  });
}
{ // Planche latérale sur l'avant-bras gauche, vue de face
  const P = (y, roll, lat, t) => ({
    t, racine: { p: [0, y, 0], r: [0, 0, roll] }, colonne: { lomb: { lat }, thorax: {}, cou: { lat: -8 } },
    bras: { G: { ik: [44, 4, 24], pole: [0, -1, -1], main: MAIN_SOL }, D: { fk: { abd: 92 }, coude: 4, doigts: 10 } },   // bras du dessus tendu vers le plafond
    jambes: { G: { fk: { abd: 0 }, genou: 0 }, D: { fk: { abd: 0 }, genou: 0 } }
  });
  E("planche-laterale", {
    nom: "Planche latérale", duree: 4, reps: 1, affiche: 0.25, vue: "3/4",
    camera: { cible: [-20, 28, 0], dist: 408, el: 22 }, ombre: [-20, 0, 220, 70], accessoires: [{ type: "tapis", p0: [-20, 0, 0], ry: 90 }],
    muscles: { p: ["obliques", "abdominaux"], s: ["deltoides", "fessiers", "adducteurs"] },
    tempo: [[0, "Tenir · hanche haute, corps aligné"]],
    cles: [P(37, -73, 0, 0), P(37.4, -73, 0, 0.5)],
    erreur: { texte: "la hanche descend vers le sol : les obliques ne tiennent plus le bassin.", zone: ["obliques"],
      cles: [P(37.5, -75, 16, 0), P(37.8, -75, 16, 0.5)] }
  });
}
{ // Dead bug : bras et jambe opposés qui s'éloignent, dos plaqué
  const base = { racine: { p: [0, 10.5, 0], r: [-90, 0, 0] }, colonne: col(0, 0, 8) };
  const table = { fk: { flex: 90, abd: 6 }, genou: 90, cheville: 10 };
  const brasHaut = { fk: { flex: 90, abd: 4 }, coude: 3 };
  const P = (t, bG, bD, jG, jD, lomb = 0) => ({ t, ...copie(base), racine: { p: [0, 10.5, 0], r: [-90 + -0.75 * lomb, 0, 0] }, colonne: col(lomb, 0, 8), bras: { G: bG, D: bD }, jambes: { G: jG, D: jD } });
  const loinBras = { fk: { flex: 165, abd: 6 }, coude: 3 }, loinJambe = { fk: { flex: 22, abd: 4 }, genou: 2, cheville: -20 };
  E("dead-bug", {
    nom: "Dead bug", duree: 5, reps: 8, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 30, 5], dist: 360, el: 16 }, ombre: [0, 5, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux"], s: ["obliques", "flechisseurs"] },
    tempo: [[0, "Éloigner bras droit et jambe gauche · 2 s"], [0.25, "Revenir"], [0.5, "Éloigner bras gauche et jambe droite · 2 s"], [0.75, "Revenir"]],
    cles: [
      P(0, brasHaut, brasHaut, table, table), P(0.25, brasHaut, loinBras, loinJambe, table), P(0.5, brasHaut, brasHaut, table, table),
      P(0.75, loinBras, brasHaut, table, loinJambe)
    ],
    erreur: { texte: "le bas du dos se décolle du sol quand la jambe descend : les abdominaux lâchent.", zone: ["lombaires"],
      cles: [P(0, brasHaut, brasHaut, table, table), P(0.25, brasHaut, loinBras, { fk: { flex: 8, abd: 4 }, genou: 0 }, table, -15),
        P(0.5, brasHaut, brasHaut, table, table), P(0.75, loinBras, brasHaut, table, { fk: { flex: 8, abd: 4 }, genou: 0 }, -15)] }
  });
}
{ // Superman alterné à quatre pattes (bird dog)
  const MS = [MAIN_SOL[0], MAIN_SOL[1], MAIN_SOL[2]];
  const quatre = (bG, bD, jG, jD, lomb = 0, roll = 0, t = 0) => ({
    t, racine: { p: [0, 48, 0], r: [90, 0, roll] }, colonne: col(lomb, 0, -12),
    bras: { G: bG, D: bD }, jambes: { G: jG, D: jD }
  });
  const appuiBG = { ik: [17, 3, 44], pole: [0, 0, -1], main: MS }, appuiBD = { ik: [-17, 3, 44], pole: [0, 0, -1], main: MS };
  const genouG = { ik: [9, 7, -45], pole: [0, -1, 0.2], pied: [170, 0, 0] }, genouD = miroir(genouG);   // genou d'appui ancré au sol
  const loinB = { fk: { flex: 178, abd: 4 }, coude: 0, poignet: 0 }, loinJ = { fk: { flex: -2, abd: 2 }, genou: 0, cheville: -30 };
  E("bird-dog", {
    nom: "Superman alterné à quatre pattes", duree: 5, reps: 8, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 45, 0], dist: 360, el: 12 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["lombaires", "fessiers"], s: ["deltoides", "trapezes", "ischios", "abdominaux"] },
    tempo: [[0, "Tendre bras droit et jambe gauche · tenir 2 s"], [0.5, "Changer de côté"]],
    cles: [
      quatre(appuiBG, appuiBD, genouG, genouD, 0, 0, 0),
      quatre(appuiBG, loinB, loinJ, genouD, 0, 0, 0.18), quatre(appuiBG, loinB, loinJ, genouD, 0, 0, 0.36),
      quatre(appuiBG, appuiBD, genouG, genouD, 0, 0, 0.5),
      quatre(loinB, appuiBD, genouG, loinJ, 0, 0, 0.68), quatre(loinB, appuiBD, genouG, loinJ, 0, 0, 0.86)
    ],
    erreur: { texte: "le dos se creuse et le bassin pivote : la jambe monte trop haut au lieu de rester dans l'axe.", zone: ["lombaires"],
      cles: [quatre(appuiBG, appuiBD, genouG, genouD, 0, 0, 0),
        quatre(appuiBG, loinB, { fk: { flex: -25, abd: 10 }, genou: 0, cheville: -30 }, genouD, -12, 0, 0.18),
        quatre(appuiBG, loinB, { fk: { flex: -25, abd: 10 }, genou: 0, cheville: -30 }, genouD, -12, 0, 0.36),
        quatre(appuiBG, appuiBD, genouG, genouD, 0, 0, 0.5),
        quatre(loinB, appuiBD, genouG, { fk: { flex: -25, abd: 10 }, genou: 0, cheville: -30 }, -12, 0, 0.68),
        quatre(loinB, appuiBD, genouG, { fk: { flex: -25, abd: 10 }, genou: 0, cheville: -30 }, -12, 0, 0.86)] }
  });
}
{ // Hollow body (banane)
  const H = (t, thorax, jambes, lomb, souffle = 0) => ({
    t, racine: { p: [0, 10.5 + souffle, 0], r: [-90, 0, 0] }, colonne: col(lomb, thorax, 18),
    bras: bras2({ fk: { flex: 160, abd: 6 }, coude: 2 }), jambes: jambes2({ fk: { flex: jambes, abd: 2 }, genou: 0, cheville: -25 })
  });
  E("hollow", {
    nom: "Hollow body (banane)", duree: 4, reps: 1, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 22, 5], dist: 336, el: 12 }, ombre: [0, 0, 70, 220], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux"], s: ["flechisseurs", "obliques", "quadriceps"] },
    tempo: [[0, "Tenir · bas du dos plaqué au sol"]],
    cles: [H(0, 22, 28, 6), H(0.5, 22, 28, 6, 0.4)],
    erreur: { texte: "les jambes trop basses font creuser le bas du dos : il décolle du sol.", zone: ["lombaires"],
      cles: [H(0, 10, 10, -18, 3), H(0.5, 10, 10, -18, 3.4)] }
  });
}

/* ---------- JAMBES ---------- */
{ // Squat
  const pieds = (y = 8, z = 3, pole = 0.35, talon = 0) => jambes2({ ik: [13, y, z], pole: [pole, 0, 1], pied: [-talon, 14, 0] });
  const haut = { t: 0, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: bras2({ fk: { flex: 85, abd: 8 }, coude: 5 }), jambes: pieds() };
  const fin = { ...copie(haut), t: 0.94 };
  const ebas = { t: 0.45, racine: { p: [0, 58, -10], r: [18, 0, 0] }, colonne: col(30, 20, -10), bras: bras2({ fk: { flex: 110, abd: 8 }, coude: 5 }), jambes: pieds(8.4, 6, -0.9, 18) };   // talons levés mais orteils au sol (à 12, les pieds flottaient de 3,9 cm)
  // Capture de mouvement réelle : base CMU (mocap.cs.cmu.edu), sujet 13, essai 29, répétition des images 3828 à 4096,
  // convertie par mannequin/outils/capture-cmu.py squat : [t, hauteur et recul du bassin, bascule du bassin, lombaires, thorax, nuque]
  const CMU_13_29 = [
    [0, 99, 0, 0, 0, 0, 0], [0.064, 89.7, -4.3, 10.9, 2, -2.5, -4], [0.129, 79.9, -6.8, 17.8, 3.2, -3.2, -6.6],
    [0.193, 70.6, -8.2, 22.7, 3.5, -4.2, -8.9], [0.257, 61.9, -9.2, 25.3, 5.1, -3.9, -10.8], [0.321, 54.4, -10.7, 29.1, 6.2, -2.6, -12.7],
    [0.386, 49.2, -11.4, 29, 6.9, -2.1, -13.3], [0.45, 46, -11.3, 27.6, 6.8, -2.2, -13.9], [0.55, 46, -11.3, 27.6, 6.8, -2.2, -13.9],
    [0.606, 48.5, -11.1, 26.3, 6.9, -1.8, -13.9], [0.661, 54.8, -10.8, 23.7, 7.8, -1.3, -14.2], [0.717, 62.6, -9.6, 19.6, 7.7, 0, -13.3],
    [0.773, 70.5, -7.7, 14.4, 6.8, 0.5, -11.7], [0.829, 79, -5, 7.9, 5.1, 0.5, -11.1], [0.884, 88.5, -1.8, 1.4, 3, 0.7, -9.5],
    [0.94, 96.5, 1.5, -5, 1.3, 1.1, -5.8]];
  // bras de la capture remplacés par nos bras tendus devant (contrepoids), qui montent avec la profondeur
  const capte = ([t, py, pz, pitch, lomb, thorax, cou]) => ({ t, racine: { p: [0, py, pz], r: [pitch, 0, 0] },
    colonne: col(lomb, thorax, cou), bras: bras2({ fk: { flex: 85 + 40 * (99 - py) / 53, abd: 8 }, coude: 5 }), jambes: pieds() });
  E("squat", {
    nom: "Squat", duree: 4, reps: 10, affiche: 0.47, vue: "3/4",
    camera: { cible: [0, 84, 0], dist: 400, el: 6 },
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "lombaires", "abdominaux", "mollets"] },
    tempo: [[0, "Descente · 2 s"], [0.45, "Pause en bas"], [0.56, "Montée · 1,5 s"], [0.94, "Debout"]],
    cles: CMU_13_29.map(capte),
    erreur: { texte: "les genoux rentrent vers l'intérieur, les talons se décollent et le dos s'arrondit.", zone: ["quadriceps", "adducteurs"],
      cles: [haut, ebas, { ...copie(ebas), t: 0.55 }, fin] }
  });
}
{ // Fente arrière, jambes alternées : la droite recule, puis la gauche (deux répétitions par tour)
  const brasL = b => bras2({ fk: { flex: 8 + 26 * b, abd: 14 }, coude: 25 + 45 * b });   // b : 0 debout, 1 en bas
  const avant = { ik: [13, 8, 6], pole: [0.2, 0, 1], pied: PIED_PLAT(10) };
  const P = (t, py, pz, dr, pitch = 0, avantG = avant) => { const b = (99 - py) / 42; return { t, racine: { p: [0, py, pz], r: [pitch + 5 * b, 0, 0] }, colonne: col(0, 0, 0), bras: brasL(b), jambes: { G: avantG, D: dr } }; };
  const drDebout = { ik: [-13, 8, 3], pole: [-0.2, 0, 1], pied: PIED_PLAT(-10) };
  const drVol = { ik: [-13, 22, -34], pole: [-0.1, 0, 1], pied: [40, -6, 0] };
  // première moitié du tour : la fente telle quelle ; seconde moitié : la même en miroir
  const alterner = cles => [...cles.map(k => ({ ...k, t: k.t / 2 })),
    ...cles.map(k => ({ ...copie(k), t: 0.5 + k.t / 2, jambes: { G: miroir(k.jambes.D), D: miroir(k.jambes.G) } }))];
  const tempo = [[0, "Grand pas en arrière"], [0.4, "Descendre le genou arrière"], [0.6, "Pousser sur le talon avant"], [0.9, "Debout"]];
  // Phase deux pieds au sol tirée d'une capture réelle : base CMU, sujet 144, essai 17, images 1112 à 1192 (fente avant,
  // mesurée par rapport au pied avant ; mannequin/outils/capture-cmu.py fente). Le pas en arrière reste dessiné à la main.
  // [t, hauteur du bassin, bascule du bassin, lombaires, thorax, nuque, cheville arrière (hauteur, recul), pied arrière (angle)]
  const CMU_144_17 = [
    [0.3, 81, -1.1, 4, -1.3, 5.3, 17.3, -75.5, 45], [0.337, 72.7, 0.9, 4.4, -1.9, 3.5, 17.7, -71.8, 59], [0.375, 65.4, 3.6, 5, -2.6, 1.3, 17.4, -68.9, 70],
    [0.412, 60.9, 5, 5.6, -2.3, 0.5, 17.1, -67.3, 76], [0.45, 59.2, 5.6, 5.7, -2.5, 0.9, 16.9, -66.5, 78], [0.58, 59.2, 5.6, 5.7, -2.5, 0.9, 16.9, -66.5, 78],
    [0.615, 60.4, 5.5, 5.7, -2.3, 0.7, 16.9, -67, 78], [0.65, 64.4, 5.2, 5.3, -2.3, 0.8, 17.2, -68.4, 72], [0.685, 70.3, 4.5, 4.9, -2.3, 0.6, 17.7, -70.4, 65],
    [0.72, 77.3, 3.5, 4.8, -2.1, 0.5, 17.9, -72.9, 55]];
  const capte = ([t, py, pitch, lomb, thorax, cou, ay, az, pied]) => { const b = (99 - py) / 40; return { t, racine: { p: [0, py, -22 * b], r: [pitch, 0, 0] },
    colonne: col(lomb, thorax, cou), bras: brasL(b), jambes: { G: avant, D: { ik: [-13, ay, 6 + az], pole: [0, -0.2, 1], pied: [pied, -4, 0] } } }; };
  E("fente-arriere", {
    alterne: true,
    nom: "Fente arrière", duree: 8, cycle: 2, reps: 8, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 80, -20], dist: 420, el: 6 }, ombre: [0, -25, 90, 160],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "abdominaux"] },
    tempo: [...tempo.map(([t, x]) => [t / 2, x + " (jambe droite)"]), ...tempo.map(([t, x]) => [0.5 + t / 2, x + " (jambe gauche)"])],
    cles: alterner([P(0, 99, 0, drDebout), P(0.2, 93, -8, drVol), ...CMU_144_17.map(capte), P(0.82, 93, -8, drVol)]),
    erreur: { texte: "pas trop court : le genou avant part loin devant les orteils et le talon se décolle.", zone: ["quadriceps"],
      cles: alterner([P(0, 99, 0, drDebout), P(0.2, 93, -2, { ik: [-13, 22, -20], pole: [-0.1, 0, 1], pied: [40, -6, 0] }),
        P(0.33, 78, 4, { ik: [-13, 19, -29], pole: [-0.05, -0.1, 1], pied: [50, -5, 0] }, 6, { ik: [13, 9.5, 7], pole: [0.2, 0, 1], pied: [-8, 10, 0] }),   // à mi-descente : le talon avant commence à se lever
        P(0.45, 62, 10, { ik: [-13, 16, -38], pole: [0, -0.2, 1], pied: [60, -4, 0] }, 12, { ik: [13, 12, 8], pole: [0.2, 0, 1], pied: [-22, 10, 0] }),
        P(0.58, 62, 10, { ik: [-13, 16, -38], pole: [0, -0.2, 1], pied: [60, -4, 0] }, 12, { ik: [13, 12, 8], pole: [0.2, 0, 1], pied: [-22, 10, 0] }),
        P(0.68, 78, 4, { ik: [-13, 19, -29], pole: [-0.05, -0.1, 1], pied: [50, -5, 0] }, 6, { ik: [13, 9.5, 7], pole: [0.2, 0, 1], pied: [-8, 10, 0] }),
        P(0.78, 93, -2, { ik: [-13, 22, -20], pole: [-0.1, 0, 1], pied: [40, -6, 0] })]) }
  });
}
{ // Squat bulgare, pied arrière sur une chaise
  const ar = { ik: [-12, 60, -83], pole: [0, -0.3, 1], pied: [100, 0, 0] };
  const P = (t, py, pz, pitch, av = { ik: [12, 8, 14], pole: [0.25, 0, 1], pied: PIED_PLAT(8) }) => ({
    t, racine: { p: [0, py, pz], r: [pitch, 0, 0] }, colonne: col(4, 2, -6), bras: bras2({ fk: { flex: 10, abd: 14 }, coude: 30 }), jambes: { G: av, D: ar }
  });
  E("squat-bulgare", {
    nom: "Squat bulgare", duree: 4, reps: 8, affiche: 0.5, vue: "profil",
    camera: { cible: [0, 70, -25], dist: 430, el: 6 }, ombre: [0, -30, 90, 160],
    accessoires: [{ type: "chaise", p0: [-12, 0, -92], ry: 0 }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "ischios", "abdominaux"] },
    tempo: [[0, "Descente · 2 s"], [0.45, "Pause"], [0.55, "Montée · 1,5 s"]],
    cles: [P(0, 90, -20, 6), P(0.45, 58, -24, 14), P(0.55, 58, -24, 14)],
    erreur: { texte: "le genou avant rentre vers l'intérieur : il doit rester dans l'axe du pied.", zone: ["adducteurs", "quadriceps"],
      cles: [P(0, 90, -20, 6), P(0.45, 60, -22, 14, { ik: [12, 8, 14], pole: [-0.9, 0, 1], pied: PIED_PLAT(8) }), P(0.55, 60, -22, 14, { ik: [12, 8, 14], pole: [-0.9, 0, 1], pied: PIED_PLAT(8) })] }
  });
}
{ // Pont fessier : épaules au sol, pousser dans les talons
  const pieds = jambes2({ ik: [15, 8, 50], pole: [0.15, 1, 0], pied: PIED_PLAT(0) });
  // épaules posées au sol ; si le bas du dos se cambre (lomb < 0), le bassin bascule d'autant pour que le buste garde son angle
  const P = (t, ang, lomb = 0, cou = 0, baisse = 0) => {     // baisse : épaules plus bas (cm) pour qu'elles portent sur le tapis
    const S = [13.5 - baisse, -43], phiB = -90 - ang - lomb, phiT = -90 - ang;
    const y = S[0] - 38 * Math.cos(phiT * D) - 5 * Math.cos(phiB * D), z = S[1] - 38 * Math.sin(phiT * D) - 5 * Math.sin(phiB * D);
    return { t, racine: { p: [0, y - Math.min(0, lomb) * 0.03, z], r: [phiB, 0, 0] }, colonne: col(lomb, 0, cou), bras: bras2({ fk: { flex: -ang - 7 - Math.min(0, lomb) * 0.25, abd: 14 }, coude: 0, poignet: 0 }), jambes: pieds };
  };
  E("pont-fessier", {
    nom: "Pont fessier", duree: 3.5, reps: 12, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 25, 5], dist: 300, el: 10 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers"], s: ["ischios", "lombaires", "abdominaux"] },
    tempo: [[0, "Monter en poussant dans les talons"], [0.4, "Serrer les fesses · 2 s"], [0.65, "Redescendre lentement"]],
    cles: [P(0, 0, 0, 0), P(0.4, 30, 0, 28), P(0.62, 30, 0, 28)],
    clesFemme: [P(0, 0, 0, 0), P(0.4, 30, 0, 40, 2), P(0.62, 30, 0, 40, 2)],      // chignon : menton plus rentré, sinon la tête porte avant le haut du dos
    erreur: { texte: "monter en cambrant le bas du dos au lieu de serrer les fesses.", zone: ["lombaires"],
      cles: [P(0, 0, 0, 0), P(0.4, 34, -24, 36), P(0.62, 34, -24, 36)], clesFemme: [P(0, 0, 0, 0), P(0.4, 34, -24, 48, 2), P(0.62, 34, -24, 48, 2)] }
  });
}
{ // Mollets sur une marche
  const P = (t, y, cheville, genou = 0) => ({ t, racine: { p: [0, y, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }),
    jambes: jambes2({ fk: { flex: genou / 2, abd: 2 }, genou, cheville }) });
  E("mollets", {
    nom: "Mollets sur une marche", duree: 3.5, reps: 15, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 102, 10], dist: 480, el: 4 }, ombre: [0, 14, 90, 90], accessoires: [{ type: "marche", p0: [0, 0, 16], h: 18, p: 32 }],   // avant du pied sur la marche, talons dans le vide
    muscles: { p: ["mollets"], s: [] },
    tempo: [[0, "Monter sur la pointe · 1 s"], [0.4, "Tenir 1 s"], [0.55, "Descendre lentement · 3 s"]],
    cles: [P(0, 114, 25), P(0.2, 118.8, -5), P(0.3, 121.3, -20), P(0.4, 123.4, -34), P(0.55, 123.4, -34), P(0.65, 121.3, -20), P(0.75, 119, -5), P(0.95, 114, 25)],
    erreur: { texte: "plier les genoux pour monter : les cuisses aident et les mollets travaillent moins.", zone: ["quadriceps"],
      cles: [P(0, 111, 25, 24), P(0.1, 113, 13, 24), P(0.2, 115, 1.5, 24), P(0.4, 119, -22, 24), P(0.55, 119, -22, 24), P(0.75, 115, 1.5, 24), P(0.85, 113, 13, 24), P(0.95, 111, 25, 24)] }
  });
}

/* ---------- HAUT DU CORPS ---------- */
function pompe(id, nom, surGenoux) {
  const Lap = surGenoux ? 48 : 91;          // du bassin à l'appui (genou ou cheville)
  const ha = surGenoux ? 6 : 14, za = surGenoux ? -40 : -82;
  const mains = (pole) => bras2({ ik: [24, surGenoux ? 3.4 : 3, 42], pole: [0.6, 0.15, -1].map((v, i) => i === 0 ? v * pole : v), main: MAIN_SOL });
  const P = (t, hs, flare = 1, affaisse = 0) => {
    const a = appui(hs, ha, 43, Lap, za);
    const cou = surGenoux ? -4 : -10;
    const jambes = surGenoux ? jambes2({ fk: { flex: 0, abd: 3 }, genou: 110, cheville: -30 })
      : jambes2({ ik: [10, ha, za], pole: [0, -1, 0], pied: PIED_ORTEILS });
    return { t, racine: { p: [0, a.y - affaisse, a.z], r: [a.pitch - affaisse * 0.25, 0, 0] }, colonne: col(-affaisse * 1.2, 0, cou), bras: mains(flare), jambes };
  };
  E(id, {
    nom, duree: 3.5, reps: 10, affiche: 0.42, vue: "3/4",
    camera: { cible: [0, 30, surGenoux ? 10 : 0], dist: 390, el: 18 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux", "avant-bras"] },
    tempo: [[0, "Descente · 2 s"], [0.5, "Poitrine à un poing du sol"], [0.6, "Pousser · 1 s"]],
    cles: [P(0, 57), P(0.5, surGenoux ? 23 : 19), P(0.6, surGenoux ? 23 : 19)],
    erreur: { texte: "coudes écartés à 90° et bassin qui tombe : l'épaule souffre et le dos se creuse.", zone: ["deltoides", "lombaires"],
      cles: [P(0, 57, 1.8, 6), P(0.5, surGenoux ? 25 : 22, 1.8, surGenoux ? 6 : 10), P(0.6, surGenoux ? 25 : 22, 1.8, surGenoux ? 6 : 10)] }
  });
}
pompe("pompe", "Pompe", false);
pompe("pompe-genoux", "Pompe sur les genoux", true);

{ // Rowing sous une table : corps gainé, talons au sol
  const MAINS = bras2({ ik: [22, 63, -4.6], pole: [0.2, -1, 0.6], main: [0, 180, 180], doigts: 85, phal: 95, pouce: 85 });
  const cheville = [7.2, 112];
  const P = (t, ys, sag = 0) => {
    const th = Math.asin((ys - cheville[0]) / 131) / D;
    const y = cheville[0] + 87 * sin(th) - sag, z = cheville[1] - 87 * cos(th);
    return { t, racine: { p: [0, y, z], r: [-90 + th, 0, 0] }, colonne: col(0, 0, -4),
      bras: MAINS, jambes: jambes2({ ik: [10, cheville[0], cheville[1]], pole: [0, 1, 0], pied: PIED_TALON }), _sag: sag };
  };
  const Psag = (t, ys) => { const p = P(t, ys); p.racine.p[1] -= 4; p.jambes = jambes2({ ik: [10, cheville[0], cheville[1]], pole: [0, 1, 0], pied: PIED_TALON }); p.colonne = col(0, 0, 34); return p; };
  E("rowing-table", {
    nom: "Rowing sous une table", duree: 3.5, reps: 10, affiche: 0.5, vue: "profil",
    camera: { cible: [0, 45, 40], dist: 420, el: 6 }, ombre: [0, 40, 80, 220],
    accessoires: [{ type: "table", p0: [0, 0, -42], l: 110, p: 70 }],
    muscles: { p: ["dorsaux"], s: ["biceps", "trapezes", "deltoides", "avant-bras", "lombaires"] },
    tempo: [[0, "Tirer la poitrine vers la table · 1 s"], [0.45, "Tenir"], [0.55, "Redescendre · 2 s"]],
    cles: [P(0, 22), P(0.45, 41), P(0.55, 41)],
    erreur: { texte: "le bassin tombe : le corps n'est plus gainé et les bras tirent seuls.", zone: ["lombaires"],
      cles: [Psag(0, 22), Psag(0.45, 41), Psag(0.55, 41)] }
  });
}
{ // Traction, prise en pronation
  // poignets juste derrière et sous la barre, doigts enroulés par-dessus ; le corps passe derrière la barre en montant (menton au-dessus)
  const MAINS = bras2({ ik: [30, 206.5, -4.2], pole: [1, 0, 0.35], main: [0, 0, 180], doigts: 85, phal: 95, pouce: 100 });
  const P = (t, y, hanches = 8, genoux = 25, pitch = 0) => ({ t, racine: { p: [0, y, -6 - Math.max(0, y - 115) * 0.2], r: [pitch - Math.max(0, y - 115) * 0.12, 0, 0] }, colonne: col(0, -6, -8), bras: MAINS,
    jambes: jambes2({ fk: { flex: hanches, abd: 2 }, genou: genoux, cheville: -25 }) });
  E("traction", {
    nom: "Traction", duree: 3.5, reps: 6, affiche: 0.48, vue: "3/4",
    camera: { cible: [0, 128, 0], dist: 560, el: 3 }, ombre: [0, 0, 90, 90], accessoires: [{ type: "barre", h: 217, l: 120 }],
    muscles: { p: ["dorsaux", "biceps"], s: ["trapezes", "avant-bras", "deltoides", "abdominaux"] },
    tempo: [[0, "Tirer · menton au-dessus de la barre"], [0.45, "Tenir"], [0.55, "Descendre lentement · 3 s"]],
    cles: [P(0, 115), P(0.45, 158), P(0.55, 158)],
    erreur: { texte: "se balancer avec les jambes pour monter : l'élan fait le travail à la place du dos.", zone: ["flechisseurs"],
      cles: [P(0, 115, 10, 30, -8), P(0.2, 125, 70, 60, 4), P(0.45, 156, 30, 40, 0), P(0.55, 156, 30, 40, 0), P(0.8, 120, 0, 20, -12)] }
  });
}
{ // Dips sur une chaise
  const MAINS = bras2({ ik: [19, 48, -10], pole: [0, 0, -1], main: MAIN_SOL });
  const PIEDS = jambes2({ ik: [12, 8, 62], pole: [0, 1, 0.6], pied: PIED_PLAT(6) });
  const P = (t, y, thorax = 0, z = 0) => ({ t, racine: { p: [0, y, z], r: [0, 0, 0] }, colonne: col(0, thorax, -4), bras: MAINS, jambes: PIEDS });
  E("dips", {
    nom: "Dips sur une chaise", duree: 3.5, reps: 10, affiche: 0.47, vue: "profil",
    camera: { cible: [0, 60, 15], dist: 400, el: 8 }, ombre: [0, 15, 80, 150], accessoires: [{ type: "chaise", p0: [0, 0, -30] }],
    muscles: { p: ["triceps"], s: ["pectoraux", "deltoides"] },
    tempo: [[0, "Descente · 2 s, coudes vers l'arrière"], [0.47, "Coudes à 90°"], [0.57, "Pousser · 1 s"]],
    cles: [P(0, 57, 0, 2), P(0.47, 33, 6, 4), P(0.57, 33, 6, 4)],
    erreur: { texte: "descendre trop bas, épaules en avant : l'avant de l'épaule est en danger.", zone: ["deltoides"],
      cles: [P(0, 57, 0, 2), P(0.47, 20, 22, 8), P(0.57, 20, 22, 8)] }
  });
}

/* ---------- ÉCHAUFFEMENT ET CARDIO ---------- */
{ // Montées de genoux
  const P = (t, y, gG, gD, pitch = 0) => ({
    t, racine: { p: [0, y, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 0),
    bras: { G: { fk: { flex: gD ? 38 : -30, abd: 8 }, coude: 90, ...POING }, D: { fk: { flex: gG ? 38 : -30, abd: 8 }, coude: 90, ...POING } },
    jambes: {
      G: gG ? { fk: { flex: 90, abd: 3 }, genou: 95, cheville: -25 } : { fk: { flex: 0, abd: 3 }, genou: 4, cheville: -18 },
      D: gD ? { fk: { flex: 90, abd: 3 }, genou: 95, cheville: -25 } : { fk: { flex: 0, abd: 3 }, genou: 4, cheville: -18 }
    }
  });
  E("montees-genoux", {
    nom: "Montées de genoux", duree: 0.9, reps: 20, affiche: 0.25, vue: "3/4",
    camera: { cible: [0, 90, 0], dist: 420, el: 5 }, ombre: [0, 0, 90, 90],
    muscles: { p: ["flechisseurs", "quadriceps"], s: ["mollets", "abdominaux", "fessiers"] },
    tempo: [[0, "Genou à hauteur de hanche"], [0.5, "Changer de jambe"]],
    cles: [P(0, 101, false, false), P(0.25, 101, true, false), P(0.5, 101, false, false), P(0.75, 101, false, true)],
    erreur: { texte: "le buste part en arrière : on monte le genou en cambrant au lieu de gainer.", zone: ["lombaires"],
      cles: [P(0, 101, false, false, -10), P(0.25, 101, true, false, -14), P(0.5, 101, false, false, -10), P(0.75, 101, false, true, -14)] }
  });
}
{ // Chat-vache
  const MAINS = bras2({ ik: [17, 5, 44], pole: [0, 0, -1], main: MAIN_SOL });
  const GENOUX = jambes2({ ik: [9, 7, -45], pole: [0, -1, 0.2], pied: [170, 0, 0] });   // chevilles ancrées au sol : les genoux ne décollent pas
  // le bassin bascule en sens inverse de la colonne : les épaules restent au-dessus des mains, seul le dos s'arrondit ou se creuse
  const BASCULE = a => a > 0 ? -0.9 * a : -0.5 * a;
  const P = (t, lomb, thorax, cou) => ({ t, racine: { p: [0, 55 + Math.min(0, lomb) * 0.3, 0], r: [90 + BASCULE(lomb + thorax), 0, 0] }, colonne: col(lomb, thorax, cou), bras: MAINS, jambes: GENOUX });
  E("chat-vache", {
    nom: "Chat-vache", duree: 5, reps: 8, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 45, 0], dist: 360, el: 10 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["lombaires", "abdominaux"], s: ["trapezes", "obliques"] },
    tempo: [[0, "Chat : arrondir le dos, menton vers la poitrine"], [0.5, "Vache : creuser doucement, regard devant"]],
    cles: [P(0, 34, 30, 34), P(0.5, -26, -22, -38)]
  });
}
{ // Fente avant avec rotation du buste
  const brasR = (rot) => ({ G: { fk: { flex: 88, abd: 6 + rot / 3 }, coude: 10 }, D: { fk: { flex: 88, abd: 6 - rot / 3 }, coude: 10 } });
  const P = (t, py, pz, ga, dr, rot) => ({ t, racine: { p: [0, py, pz], r: [0, 0, 0] }, colonne: col(0, 0, 0, rot), bras: brasR(rot), jambes: { G: ga, D: dr } });
  const gDebout = { ik: [13, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }, dDebout = { ik: [-13, 8, 3], pole: [-0.2, 0, 1], pied: PIED_PLAT(-8) };
  const gAvant = { ik: [13, 8, 70], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, gVol = { ik: [13, 22, 36], pole: [0.2, 0, 1], pied: [-10, 6, 0] };
  const dBas = { ik: [-13, 15, -10], pole: [0, -0.2, 1], pied: [60, -4, 0] }, dMi = { ik: [-13, 12, -2], pole: [-0.1, -0.1, 1], pied: [28, -6, 0] };
  // première moitié du tour : jambe gauche devant ; seconde moitié : le même geste en miroir, buste tourné de l'autre côté
  const demi = [[0, 99, 0, gDebout, dDebout, 0], [0.15, 95, 10, gVol, dMi, 0], [0.32, 60, 28, gAvant, dBas, 0], [0.48, 60, 28, gAvant, dBas, 40], [0.62, 60, 28, gAvant, dBas, 0], [0.82, 95, 10, gVol, dMi, 0]];
  const tempoR = [[0, "Grand pas en avant"], [0.35, "Tourner le buste vers la jambe avant"], [0.62, "Revenir face"], [0.8, "Revenir debout"]];
  E("fente-rotation", {
    alterne: true,
    nom: "Fente avec rotation du buste", duree: 10, cycle: 2, reps: 6, affiche: 0.24, vue: "profil",
    camera: { cible: [0, 76, 25], dist: 460, el: 8 }, ombre: [0, 30, 90, 160],
    muscles: { p: ["quadriceps", "fessiers", "obliques"], s: ["adducteurs", "abdominaux", "lombaires"] },
    tempo: [...tempoR.map(([t, x]) => [t / 2, x + " (jambe gauche)"]), ...tempoR.map(([t, x]) => [0.5 + t / 2, x + " (jambe droite)"])],
    cles: [...demi.map(([t, y, z, g, d, r]) => P(t / 2, y, z, g, d, r)), ...demi.map(([t, y, z, g, d, r]) => P(0.5 + t / 2, y, z, miroir(d), miroir(g), -r))]
  });
}

/* ---------- COURSE À PIED ---------- */
/* Hauteur du bassin pour que le pied d'appui touche le sol (plan sagittal) :
   cheville sous la hanche = 44 cos(hanche) + 43 cos(hanche - genou), plus 4 (hanche) et 16 (cheville-sol). */
const hauteurAppui = (h, g) => 4 + 44 * cos(h) + 43 * cos(h - g) + 16;
function foulee(tableau, { pitch = 7, erreur = false, balancier = null } = {}) {
  // tableau : 8 phases pour la jambe gauche [hanche, genou, cheville, appui ?], contact du pied gauche à t = 0
  const n = tableau.length, cles = [];
  let yPrec = 96;
  for (let i = 0; i < n; i++) {
    const G = tableau[i], Dp = tableau[(i + n / 2) % n];
    const appuiG = G[3], appuiD = Dp[3];
    let y = appuiG ? hauteurAppui(G[0], G[1]) : appuiD ? hauteurAppui(Dp[0], Dp[1]) : yPrec + 2.5;
    yPrec = y;
    // bras opposés aux jambes ; balancier imposé (degrés) quand les hanches bougent peu (talons-fesses)
    const brasG = balancier ? balancier * Math.sin(2 * Math.PI * i / n) - 5 : -(G[0] - 10) * 0.95;
    const brasD = balancier ? -balancier * Math.sin(2 * Math.PI * i / n) - 5 : -(Dp[0] - 10) * 0.95;
    cles.push({
      t: i / n, racine: { p: [0, y, 0], r: [pitch, (G[0] - Dp[0]) * 0.12, 0] }, colonne: col(2, 0, -pitch - 2, -(G[0] - Dp[0]) * 0.15),
      bras: { G: { fk: { flex: brasG, abd: 8 }, coude: 88 + Math.max(0, brasG) * 0.3, ...POING }, D: { fk: { flex: brasD, abd: 8 }, coude: 88 + Math.max(0, brasD) * 0.3, ...POING } },
      jambes: { G: { fk: { flex: G[0], abd: 2 }, genou: G[1], cheville: G[2] }, D: { fk: { flex: Dp[0], abd: 2 }, genou: Dp[1], cheville: Dp[2] } }
    });
  }
  return cles;
}
//            hanche genou cheville appui
const FOULEE = [[24, 18, 2, 1], [8, 38, 18, 1], [-10, 25, 4, 1], [-18, 35, -25, 0], [0, 85, -5, 0], [25, 100, 5, 0], [40, 60, 8, 0], [34, 24, 5, 0]];
const FOULEE_LONGUE = [[40, 4, 18, 1], [16, 34, 18, 1], [-8, 25, 4, 1], [-18, 35, -25, 0], [0, 80, -5, 0], [25, 90, 5, 0], [42, 40, 8, 0], [42, 12, 12, 0]];
E("course", {
  nom: "Foulée de course", duree: 0.72, reps: 30, affiche: 0.08, vue: "profil",
  camera: { cible: [0, 86, 0], dist: 470, el: 4 }, ombre: [0, 0, 70, 120],
  muscles: { p: ["quadriceps", "fessiers", "mollets"], s: ["ischios", "flechisseurs", "abdominaux", "tibial"] },
  tempo: [[0, "Appui sous le bassin"], [0.3, "Poussée"], [0.4, "Phase de vol"], [0.5, "Appui de l'autre pied"], [0.8, "Phase de vol"]],
  cles: foulee(FOULEE),
  erreur: { texte: "le pied attaque loin devant, talon d'abord, jambe tendue : chaque appui freine et le genou encaisse le choc.", zone: ["quadriceps", "tibial"],
    tempo: [[0, "Attaque talon, loin devant : frein"], [0.3, "Poussée"], [0.4, "Vol"], [0.5, "Attaque talon de l'autre pied"], [0.8, "Vol"]],
    cles: foulee(FOULEE_LONGUE, { pitch: 1 }) }
});
{ // Talons-fesses
  const TF = [[0, 20, -10, 1], [-8, 85, -20, 0], [-10, 150, -35, 0], [-4, 90, -15, 0], [0, 18, -10, 1], [0, 18, -10, 1], [0, 18, -10, 1], [0, 18, -10, 1]];
  const cles = foulee(TF, { pitch: 4, balancier: 32 }).map(k => { k.racine.p[1] += 1; return k; });
  E("talons-fesses", {
    nom: "Talons-fesses", duree: 0.7, reps: 20, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 86, 0], dist: 470, el: 4 }, ombre: [0, 0, 70, 90],
    muscles: { p: ["ischios"], s: ["mollets", "flechisseurs"] },
    tempo: [[0, "Talon vers la fesse, appui rapide"], [0.5, "Changer de jambe"]],
    cles
  });
}
{ // Petits sauts chevilles toniques (le ressort)
  const P = (t, y, cheville, genou = 6) => ({ t, racine: { p: [0, y, 0], r: [2, 0, 0] }, colonne: col(0, 0, -2),
    bras: bras2({ fk: { flex: 4, abd: 12 }, coude: 18, doigts: 20, phal: 25 }), jambes: jambes2({ fk: { flex: genou * 0.5, abd: 3 }, genou, cheville }) });
  E("sauts-chevilles", {
    nom: "Petits sauts, chevilles toniques", duree: 0.42, reps: 20, affiche: 0.5, vue: "profil",
    camera: { cible: [0, 86, 0], dist: 470, el: 4 }, ombre: [0, 0, 80, 80],
    muscles: { p: ["mollets"], s: ["quadriceps", "tibial"] },
    tempo: [[0, "Contact bref sur l'avant du pied"], [0.35, "Rebond"]],
    cles: [P(0, 104, -22), P(0.2, 102, -8, 10), P(0.5, 115, -38, 2), P(0.8, 104, -28)],
    erreur: { texte: "plier beaucoup les genoux à chaque réception : on amortit au lieu de rebondir, l'effet ressort disparaît.", zone: ["quadriceps"],
      cles: [P(0, 100, -10, 20), P(0.2, 92, 10, 45), P(0.5, 108, -30, 10), P(0.8, 100, -10, 20)] }
  });
}

/* ---------- SEMAINE SANS SALLE ---------- */
{ // Pompe inclinée : mains sur un banc ou une marche haute, plus facile que la pompe au sol
  const MAINS = bras2({ ik: [24, 48, 40], pole: [0.6, 0.15, -1], main: MAIN_SOL });
  const P = (t, hs, affaisse = 0) => {
    const a = appui(hs, 14, 43, 91, -82);
    return { t, racine: { p: [0, a.y - affaisse, a.z], r: [a.pitch - affaisse * 0.25, 0, 0] }, colonne: col(-affaisse * 1.2, 0, -10), bras: MAINS,
      jambes: jambes2({ ik: [10, 14, -82], pole: [0, -1, 0], pied: PIED_ORTEILS }) };
  };
  E("pompe-inclinee", {
    nom: "Pompe inclinée", duree: 3.5, reps: 12, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 50, 0], dist: 400, el: 14 }, ombre: [0, 0, 80, 220], accessoires: [{ type: "marche", p0: [0, 0, 52], h: 45, p: 36, l: 64 }],
    muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux"] },
    tempo: [[0, "Descente · 2 s"], [0.5, "Poitrine au bord du banc"], [0.6, "Pousser · 1 s"]],
    cles: [P(0, 99), P(0.5, 64), P(0.6, 64)],
    erreur: { texte: "le bassin tombe et les épaules remontent vers les oreilles : le corps doit rester gainé d'un bloc.", zone: ["lombaires"],
      cles: [P(0, 99, 8), P(0.5, 66, 12), P(0.6, 66, 12)] }
  });
}
{ // Pompe piquée (pike) : bassin haut, la tête descend vers le sol entre les mains
  const MAINS = bras2({ ik: [22, 3, 44], pole: [0.7, 0.1, -1], main: MAIN_SOL });
  const PIEDS = jambes2({ ik: [11, 12, -62], pole: [0, -1, 0.3], pied: PIED_ORTEILS });
  const P = (t, y, z, pitch, cou = -10) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 4, cou), bras: MAINS, jambes: PIEDS });
  E("pompe-pike", {
    nom: "Pompe piquée", duree: 3.5, reps: 8, affiche: 0.48, vue: "profil",
    camera: { cible: [0, 45, 0], dist: 380, el: 8 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["deltoides", "triceps"], s: ["trapezes", "pectoraux", "abdominaux"] },
    tempo: [[0, "Descendre la tête vers le sol · 2 s"], [0.48, "Front près du sol"], [0.6, "Pousser · 1 s"]],
    cles: [P(0, 80, -2, 128), P(0.48, 68, 6, 142, -4), P(0.6, 68, 6, 142, -4)],
    erreur: { texte: "les coudes s'ouvrent sur les côtés et la tête part en avant des mains : c'est l'épaule qui encaisse.", zone: ["deltoides"],
      cles: [P(0, 80, -2, 128), P(0.48, 62, 14, 132, 10), P(0.6, 62, 14, 132, 10)] }
  });
}
{ // Superman à plat ventre : poitrine, bras et jambes décollent ensemble
  const P = (t, lomb, thorax, hanche, bras, cou = -6, y = 9) => ({ t, racine: { p: [0, y, 0], r: [90, 0, 0] }, colonne: col(lomb, thorax, cou),
    bras: bras2({ fk: { flex: bras, abd: 10 }, coude: 4, poignet: 0 }), jambes: jambes2({ fk: { flex: hanche, abd: 4 }, genou: 2, cheville: -40 }) });
  E("superman", {
    nom: "Superman", duree: 4, reps: 10, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 18, 0], dist: 330, el: 12 }, ombre: [0, 0, 70, 230], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["lombaires", "fessiers"], s: ["dorsaux", "trapezes", "ischios", "deltoides"] },
    tempo: [[0, "Décoller bras, poitrine et jambes · 1 s"], [0.3, "Tenir 2 s, regard vers le sol"], [0.7, "Redescendre"]],
    cles: [P(0, 0, 0, 0, 172, -4), P(0.15, -7, -4, -7, 170, -5, 7.5), P(0.3, -14, -8, -14, 168), P(0.7, -14, -8, -14, 168), P(0.81, -7, -4, -7, 170, -5, 7.5), P(0.92, 0, 0, 0, 172, -4)],
    erreur: { texte: "relever la tête vers le plafond : la nuque se casse. Le regard reste vers le sol.", zone: ["trapezes"],
      cles: [P(0, 0, 0, 0, 172, -4), P(0.15, -7, -4, -7, 170, -22, 7.5), P(0.3, -14, -8, -14, 168, -40), P(0.7, -14, -8, -14, 168, -40), P(0.81, -7, -4, -7, 170, -22, 7.5), P(0.92, 0, 0, 0, 172, -4)] }
  });
}
{ // Chaise contre le mur : dos au mur, cuisses horizontales
  const P = (t, y, genouZ, souffle = 0, dz = 0) => ({ t, racine: { p: [0, y + souffle, -4.4 + dz], r: [0, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ fk: { flex: 0, abd: 10 }, coude: 10 }), jambes: jambes2({ ik: [12, 8, genouZ], pole: [0, 0, 1], pied: PIED_PLAT(6) }) });
  E("chaise-mur", {
    nom: "Chaise contre le mur", duree: 4, reps: 1, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 62, 18], dist: 380, el: 6 }, ombre: [0, 22, 80, 90], accessoires: [{ type: "mur", p0: [0, 0, -17], l: 120, h: 170 }],
    muscles: { p: ["quadriceps"], s: ["fessiers", "adducteurs", "mollets"] },
    tempo: [[0, "Tenir · cuisses à l'horizontale, dos plaqué"]],
    cles: [P(0, 55, 44), P(0.5, 55, 44, 0.4)],
    erreur: { texte: "les fesses restent trop hautes : avec les genoux peu pliés, les cuisses ne travaillent presque plus.", zone: ["quadriceps"],
      cles: [P(0, 78, 24, 0, 0.6), P(0.5, 78, 24, 0.4, 0.6)] }
  });
}
{ // Relevés de jambes allongé : jambes tendues, bas du dos plaqué
  const P = (t, jambes, lomb = 0) => ({ t, racine: { p: [0, 10.5, 0], r: [-90 + -0.75 * lomb, 0, 0] }, colonne: col(lomb, 0, 10),
    bras: bras2({ fk: { flex: 0, abd: 14 }, coude: 0 }), jambes: jambes2({ fk: { flex: jambes, abd: 2 }, genou: 4, cheville: -20 }) });
  E("releve-jambes", {
    nom: "Relevés de jambes", duree: 4, reps: 10, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 30, 10], dist: 412, el: 12 }, ombre: [0, 0, 70, 220], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques", "quadriceps"] },
    tempo: [[0, "Monter les jambes tendues · 1,5 s"], [0.45, "Jambes à la verticale"], [0.55, "Redescendre lentement · 2 s"]],
    cles: [P(0, 12), P(0.45, 88), P(0.55, 88), P(0.95, 12)],
    erreur: { texte: "le bas du dos se creuse quand les jambes descendent : arrêtez la descente plus haut.", zone: ["lombaires"],
      cles: [P(0, 10, -12), P(0.45, 88), P(0.55, 88), P(0.95, 10, -12)] }
  });
}
{ // Mountain climbers : planche haute, genoux ramenés vers la poitrine en alternance
  const a = appui(57, 14, 43, 91, -82);
  const appuiJ = s => ({ ik: [10 * s, 14, -82], pole: [0, -1, 0], pied: PIED_ORTEILS });
  const genouJ = s => ({ ik: [10 * s, 48, -22], pole: [0, -1, 0], pied: PIED_ORTEILS });
  const P = (t, gG, gD, monte = 0) => ({ t, racine: { p: [0, a.y + monte, a.z], r: [a.pitch, 0, 0] }, colonne: col(6 * monte, 0, -10),
    bras: bras2({ ik: [24, 3, 42], pole: [0.6, 0.15, -1], main: MAIN_SOL }), jambes: { G: gG ? genouJ(1) : appuiJ(1), D: gD ? genouJ(-1) : appuiJ(-1) } });
  E("mountain-climber", {
    nom: "Mountain climbers", duree: 0.9, reps: 20, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 30, 0], dist: 380, el: 10 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["deltoides", "quadriceps", "pectoraux"] },
    tempo: [[0, "Genou gauche vers la poitrine"], [0.5, "Changer de jambe"]],
    cles: [P(0, false, false), P(0.25, true, false, 1), P(0.5, false, false), P(0.75, false, true, 1)],
    erreur: { texte: "les fesses montent très haut : le gainage disparaît et l'exercice perd son intérêt.", zone: ["abdominaux"],
      cles: [P(0, false, false, 14), P(0.25, true, false, 18), P(0.5, false, false, 14), P(0.75, false, true, 18)] }
  });
}
{ // Burpee : accroupi, planche, accroupi, saut bras en l'air
  const a = appui(57, 14, 43, 91, -82);
  const debout = { t: 0, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ ik: [19, 88, 2], pole: [0.4, 0, -1], main: [0, 180, 0] }), jambes: jambes2({ ik: [13, 8, 3], pole: [0.3, 0, 1], pied: [0, 10, 0] }) };
  const accroupi = t => ({ t, racine: { p: [0, 52, -14], r: [38, 0, 0] }, colonne: col(10, 6, -10),
    bras: bras2({ ik: [22, 3, 40], pole: [0.6, 0.2, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [13, 8, 3], pole: [0.35, 0, 1], pied: [0, 10, 0] }) });
  const planche = t => ({ t, racine: { p: [0, a.y, a.z], r: [a.pitch, 0, 0] }, colonne: col(0, 0, -10),
    bras: bras2({ ik: [24, 3, 42], pole: [0.6, 0.15, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [10, 14, -82], pole: [0, -1, 0], pied: PIED_ORTEILS }) });
  // petit bond entre l'accroupi et la planche : les pieds décollent au lieu de glisser à travers le sol
  const bond = t => ({ t, racine: { p: [0, (52 + a.y) / 2 + 6, (-14 + a.z) / 2], r: [(38 + a.pitch) / 2, 0, 0] }, colonne: col(5, 3, -10),
    bras: bras2({ ik: [23, 3, 41], pole: [0.6, 0.15, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [12, 26, -40], pole: [0, -1, 0.5], pied: [60, 0, 0] }) });
  const saut = { t: 0.78, racine: { p: [0, 112, 0], r: [0, 0, 0] }, colonne: col(0, 0, -4),
    bras: bras2({ fk: { flex: 172, abd: 8 }, coude: 4, prono: 90 }), jambes: jambes2({ ik: [13, 22, 3], pole: [0.2, 0, 1], pied: [35, 0, 0] }) };
  // après le saut, les bras redescendent par les côtés (sans passer derrière la tête)
  const bras_redescendent = { ...copie(debout), t: 0.89, racine: { p: [0, 99, 0], r: [0, 0, 0] }, bras: bras2({ fk: { flex: 10, abd: 62 }, coude: 10, prono: 90 }) };
  E("burpee", {
    nom: "Burpee", duree: 3.2, reps: 8, affiche: 0.38, vue: "3/4",
    camera: { cible: [0, 96, -22], dist: 510, el: 10 }, ombre: [0, -20, 90, 220], accessoires: [{ type: "tapis", p0: [0, 0, -20] }],
    muscles: { p: ["quadriceps", "pectoraux"], s: ["fessiers", "deltoides", "triceps", "abdominaux", "mollets"] },
    tempo: [[0, "S'accroupir, mains au sol"], [0.24, "Pieds en arrière : planche"], [0.5, "Pieds sous les mains"], [0.68, "Sauter, bras en l'air"], [0.86, "Atterrir souplement"]],
    cles: [debout, accroupi(0.16), bond(0.24), planche(0.32), planche(0.46), bond(0.53), accroupi(0.6), saut, bras_redescendent, { ...copie(debout), t: 0.97 }]
  });
}
{ // Jumping jacks : sauter jambes écartées, bras au-dessus de la tête
  // Capture réelle CMU sujet 13, essai 29, images 270 à 396 (mannequin/outils/capture-cmu.py jj) :
  // [t, hauteur du bassin, demi-écart des chevilles, chevilles décollées du sol, écartement des bras, coude]
  const CMU_13_29_JJ = [
    [0, 89.5, 12, 1.4, 2, 30], [0.083, 96.4, 12.8, 4, 6, 32], [0.167, 107.2, 17.7, 9.2, 26, 40], [0.25, 109.9, 25.4, 12.6, 55, 46],
    [0.333, 104.6, 33.4, 10.8, 83, 48], [0.417, 92.6, 39.8, 5, 108, 54], [0.5, 82.4, 37.8, 1.1, 122, 70], [0.583, 85.1, 37.4, 1.6, 116, 69],
    [0.667, 96.9, 35.8, 6.4, 93, 59], [0.75, 105.9, 30.2, 10.7, 69, 45], [0.833, 106.9, 20.2, 11.5, 44, 37], [0.917, 99.6, 13.4, 7, 19, 35]];
  const capte = ([t, y, pieds, decolle, bras, coude]) => ({ t, racine: { p: [0, y, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0),
    // la capture ne monte les bras qu'à 122° : on garde son rythme mais on va jusqu'au-dessus de la tête (172°), coudes presque tendus
    bras: bras2({ fk: { flex: 0, abd: 2 + (bras - 2) * 170 / 120 }, coude: 6 + (coude - 30) / 5, prono: 90 }),
    jambes: jambes2({ ik: [pieds, 8 + decolle, 3], pole: [0.3, 0, 1], pied: [Math.min(25, decolle * 3), 8, 0] }) });   // pointe du pied tendue en l'air
  E("jumping-jack", {
    nom: "Jumping jacks", duree: 1, reps: 20, affiche: 0.5, vue: "face",
    camera: { cible: [0, 100, 0], dist: 520, el: 4 }, ombre: [0, 0, 110, 90],
    muscles: { p: ["mollets", "deltoides"], s: ["quadriceps", "fessiers", "adducteurs"] },
    tempo: [[0, "Pieds joints, bras le long du corps"], [0.5, "Pieds écartés, bras en l'air"]],
    cles: CMU_13_29_JJ.map(capte)
  });
}
{ // Soulevé de terre roumain avec un sac à dos : charnière de hanche, dos droit
  const PIEDS = jambes2({ ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) });
  const P = (t, y, z, pitch, mains, colonne = col(0, 0, -6)) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne,
    bras: bras2({ ik: mains, pole: [0.3, 0, -1], main: [0, 180, 0] }), jambes: PIEDS });
  const haut = P(0, 99, 0, 0, [14, 72, 8], col(0, 0, 0));
  const bas = P(0.45, 92, -16, 68, [14, 56, 22]);
  // Rythme réel, capture CMU sujet 115 essais 02 (images 30 à 90 et 118 à 165, mannequin/outils/capture-cmu.py progression) :
  // progression [recul des hanches, bascule du buste] de 0 (debout) à 1 (en bas). Descente : les hanches reculent d'abord ;
  // montée : le buste se redresse d'abord, les hanches reviennent en dernier. Les poses extrêmes restent les nôtres.
  const DESC = [[0.21, 0.12], [0.6, 0.36], [0.91, 0.61], [0.98, 0.8], [0.98, 0.94]], MONT = [[0.05, 0.18], [0.19, 0.39], [0.45, 0.61], [0.72, 0.79], [0.92, 0.93]];
  const entre = (t, z, b) => P(t, 99 - 7 * b, -16 * z, 68 * b, [14, 72 - 16 * b, 8 + 14 * b], col(0, 0, -6 * b));
  const descente = DESC.map(([z, b], j) => entre(0.45 * (j + 1) / 6, z, b));
  const montee = MONT.map(([z, b], j) => entre(0.56 + 0.38 * (j + 1) / 6, 1 - z, 1 - b));
  E("souleve-roumain", {
    nom: "Soulevé de terre roumain", duree: 4, reps: 10, affiche: 0.47, vue: "profil",
    camera: { cible: [0, 90, 0], dist: 440, el: 6 }, ombre: [0, 0, 90, 110],
    muscles: { p: ["ischios", "fessiers"], s: ["lombaires", "dorsaux", "avant-bras"] },
    tempo: [[0, "Reculer les fesses, dos droit · 2 s"], [0.45, "Les mains descendent le long des cuisses"], [0.56, "Pousser les hanches vers l'avant · 1 s"]],
    cles: [haut, ...descente, bas, { ...copie(bas), t: 0.56 }, ...montee, { ...copie(haut), t: 0.94 }],
    erreur: { texte: "le dos s'arrondit pour descendre plus bas : ce sont les lombaires qui encaissent au lieu des hanches.", zone: ["lombaires"],
      cles: [haut, P(0.45, 95, -6, 46, [14, 40, 26], col(28, 24, 12)), P(0.56, 95, -6, 46, [14, 40, 26], col(28, 24, 12)), { ...copie(haut), t: 0.94 }] }
  });
}

/* ---------- SALLE DE SPORT : poids libres, banc, poulie ---------- */
const PRISE = { doigts: 88, phal: 95, pouce: 80 };      // main fermée sur une barre ou un haltère
const DEBOUT = jambes2({ ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) });
const HALTERES = [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }];
{ // Curl biceps aux haltères : coudes collés au corps, seuls les avant-bras bougent
  const P = (t, coude, epaule = 0, lomb = 0) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, 0, 0),
    bras: bras2({ fk: { flex: epaule, abd: 6 }, coude, prono: 0, ...PRISE }), jambes: DEBOUT });
  E("curl-biceps", {
    nom: "Curl biceps aux haltères", duree: 3.5, reps: 10, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 110, 0], dist: 380, el: 6 }, ombre: [0, 0, 70, 70], accessoires: HALTERES,
    muscles: { p: ["biceps"], s: ["avant-bras", "deltoides"] },
    tempo: [[0, "Monter en 1 s, coudes fixes"], [0.4, "Serrer en haut"], [0.5, "Descendre en 2 s"]],
    cles: [P(0, 4), P(0.4, 135, 8), P(0.5, 135, 8), P(0.95, 4)],
    erreur: { texte: "le buste part en arrière et les coudes avancent : l'élan du dos soulève le poids à la place des biceps.", zone: ["lombaires", "deltoides"],
      cles: [P(0, 4), P(0.4, 130, 45, -18), P(0.5, 130, 45, -18), P(0.95, 4)] }
  });
}
{ // Développé couché à la barre : allongé sur le banc, la barre descend au bas des pectoraux
  const BANC = { type: "banc", p0: [0, 0, -15] };
  const J = jambes2({ ik: [20, 8, 48], pole: [0.3, 1, 0], pied: PIED_PLAT(8) });
  const P = (t, y, z, ecart = 28, pole = [0.8, -1, 0.3]) => ({ t, racine: { p: [0, 60, 0], r: [-90, 0, 0] }, colonne: col(0, -4, 10),
    bras: bras2({ ik: [ecart, y, z], pole, ...PRISE }), jambes: J });
  const haut = P(0, 110, -40), bas = P(0.45, 76, -34);
  E("developpe-couche", {
    nom: "Développé couché à la barre", duree: 3.5, reps: 8, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 70, -10], dist: 420, el: 18 }, ombre: [0, -15, 90, 200], accessoires: [BANC, { type: "barre-olympique", main: "2" }],
    muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "avant-bras"] },
    tempo: [[0, "Descendre en 2 s vers le bas des pectoraux"], [0.45, "Toucher sans rebondir"], [0.55, "Pousser en 1 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "coudes écartés à 90° et barre qui descend vers le cou : l'avant de l'épaule se coince.", zone: ["deltoides"],
      cles: [haut, P(0.45, 80, -46, 30, [1, 0, 0]), P(0.55, 80, -46, 30, [1, 0, 0]), { ...copie(haut), t: 0.95 }] }
  });
}

{ // Développé incliné aux haltères : dossier à 30°, haltères qui montent au-dessus des épaules
  const BANC = { type: "banc", dossier: 30, ry: 180, p0: [0, 0, 0] };
  const J = jambes2({ ik: [20, 8, 72], pole: [0.3, 0.3, 1], pied: PIED_PLAT(8) });
  const P = (t, y, z, x, pole = [0.9, -1, 0.2]) => ({ t, racine: { p: [0, 62, 18], r: [-58, 0, 0] }, colonne: col(0, -2, 22),
    bras: bras2({ ik: [x, y, z], pole, prono: -80, ...PRISE }), jambes: J });
  const haut = P(0, 128, -12, 14), bas = P(0.45, 88, -10, 33);
  E("developpe-incline", {
    nom: "Développé incliné aux haltères", duree: 3.5, reps: 10, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 80, 0], dist: 430, el: 12 }, ombre: [0, 5, 90, 180], accessoires: [BANC, ...HALTERES],
    muscles: { p: ["pectoraux", "deltoides"], s: ["triceps"] },
    tempo: [[0, "Descendre en 2 s, coudes à 45°"], [0.45, "Étirer la poitrine"], [0.55, "Pousser en 1 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "les haltères descendent trop bas, coudes sous le banc : l'épaule part en avant et se fragilise.", zone: ["deltoides"],
      cles: [haut, P(0.45, 76, -14, 40, [1, -1, -0.2]), P(0.55, 76, -14, 40, [1, -1, -0.2]), { ...copie(haut), t: 0.95 }] }
  });
}
{ // Rowing haltère un bras : genou et main droits sur le banc, le bras gauche tire
  const BANC = { type: "banc", p0: [-12, 0, 10] };
  const D_ = { fk: { flex: 80, abd: 4 }, coude: 4, main: MAIN_SOL };          // bras d'appui tendu à la verticale, main à plat sur le banc
  const JB = { G: { ik: [24, 8, 16], pole: [0.2, 0, 1], pied: PIED_PLAT(10) }, D: { ik: [-12, 58, -40], pole: [0, -1, 0.2] } };
  const P = (t, main, pole = [0.3, 1, -1], rot = 0) => ({ t, racine: { p: [0, 96 + rot * 0.05, 0], r: [78, 0, 0] }, colonne: col(0, 0, -30, rot),
    bras: { G: { ik: main, pole, prono: -85, ...PRISE }, D: rot ? { ...D_, coude: 28 } : D_ }, jambes: JB });   // buste tourné : l'épaule d'appui descend, le coude plie
  const bas = P(0, [25, 52, 44]), haut = P(0.4, [25, 88, 18]);
  const plie = k => ({ ...copie(k), bras: { ...copie(k.bras), D: { ...D_, coude: 28 } } });   // erreur : coude d'appui plié tout du long, sinon il se déplie pendant la rotation et la main entre dans le banc       // l'haltère pend à côté du genou d'appui, sans le toucher
  E("rowing-haltere", {
    nom: "Rowing haltère à un bras", duree: 3.5, reps: 10, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 70, 15], dist: 420, el: 10 }, ombre: [0, 10, 80, 180], accessoires: [BANC, { type: "haltere", main: "G" }],
    muscles: { p: ["dorsaux"], s: ["biceps", "trapezes", "deltoides", "avant-bras"] },
    tempo: [[0, "Tirer le coude vers la hanche · 1 s"], [0.4, "Serrer l'omoplate"], [0.5, "Descendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "le buste tourne vers le plafond pour monter la charge : c'est le dos qui se tord au lieu du grand dorsal qui travaille.", zone: ["lombaires", "obliques"],
      cles: [plie(bas), P(0.4, [27, 98, 22], [0.6, 1, -0.4], 30), P(0.5, [27, 98, 22], [0.6, 1, -0.4], 30), { ...plie(bas), t: 0.95 }] }
  });
}
{ // Tirage vertical à la poulie haute, assis
  const J = jambes2({ ik: [16, 8, 42], pole: [0.2, 0, 1], pied: PIED_PLAT(8) });
  const P = (t, y, z, x, pitch = -8, pole = [1, -0.4, 0]) => ({ t, racine: { p: [0, 61, -8], r: [pitch, 0, 0] }, colonne: col(0, -6, -8),
    bras: bras2({ ik: [x, y, z], pole, ...PRISE }), jambes: J });
  const haut = P(0, 154, 2, 32), bas = P(0.45, 108, 8, 30);
  E("tirage-vertical", {
    nom: "Tirage vertical à la poulie", duree: 3.5, reps: 10, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 110, 0], dist: 470, el: 8 }, ombre: [0, -10, 90, 140],
    accessoires: [{ type: "banc", l: 60, p0: [0, 0, -12] }, { type: "poulie", h: 225, bras: 72, ry: 180, p0: [0, 0, 76] },    // face à la machine : la potence revient au-dessus de la tête
      { type: "machine", pieces: [{ c: [5, 44], p: [0, 72, 30], r: [0, 0, 90], m: "cuir" }, { b: [6, 6, 46], p: [0, 72, 53] }] },       // boudins qui bloquent les cuisses
      { type: "cable", de: [0, 219, 4], main: "2", poignee: 110 }],
    muscles: { p: ["dorsaux"], s: ["biceps", "trapezes", "avant-bras", "deltoides"] },
    tempo: [[0, "Tirer la barre vers le haut de la poitrine · 1 s"], [0.45, "Coudes vers les hanches"], [0.55, "Remonter en 2 s, bras tendus"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "se pencher loin en arrière et tirer derrière la nuque : le dos se creuse et l'épaule force en rotation.", zone: ["lombaires", "deltoides"],
      cles: [haut, P(0.45, 128, -14, 30, -32), P(0.55, 128, -14, 30, -32), { ...copie(haut), t: 0.95 }] }
  });
}
{ // Rowing barre buste penché
  const J = jambes2({ ik: [14, 8, 4], pole: [0.2, 0, 1], pied: PIED_PLAT(6) });
  const P = (t, y, z, pitch = 45, colonne = col(0, 0, -20), py = 92) => ({ t, racine: { p: [0, py, -12], r: [pitch, 0, 0] }, colonne,
    bras: bras2({ ik: [22, y, z], pole: [0.3, 0.4, -1], ...PRISE }), jambes: J });
  const bas = P(0, 72, 22), haut = P(0.4, 98, 2);
  E("rowing-barre", {
    nom: "Rowing barre buste penché", duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 90, 5], dist: 430, el: 6 }, ombre: [0, 0, 90, 110], accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["dorsaux", "trapezes"], s: ["biceps", "lombaires", "ischios", "deltoides", "avant-bras"] },
    tempo: [[0, "Tirer la barre vers le nombril · 1 s"], [0.4, "Serrer les omoplates"], [0.5, "Descendre en 2 s, dos fixe"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "dos rond et buste qui se redresse à chaque répétition : les lombaires encaissent et le dos ne travaille presque plus.", zone: ["lombaires"],
      cles: [P(0, 74, 22, 50, col(26, 20, 0)), P(0.4, 104, 12, 22, col(18, 12, 0), 96), P(0.5, 104, 12, 22, col(18, 12, 0), 96), P(0.95, 74, 22, 50, col(26, 20, 0))] }
  });
}
{ // Soulevé de terre à la barre : la barre part du sol, frôle les tibias, et on se redresse en poussant le sol
  const J = jambes2({ ik: [14, 8, 3], pole: [0.25, 0, 1], pied: PIED_PLAT(8) });
  const P = (t, py, pz, pitch, mains, colonne = col(0, 0, -20)) => ({ t, racine: { p: [0, py, pz], r: [pitch, 0, 0] }, colonne,
    bras: bras2({ ik: mains, pole: [0.2, 0, -1], ...PRISE }), jambes: J });
  // rythme réel (capture CMU 115_06, hauteur du bassin) : en descendant on reste haut longtemps puis on descend vite ;
  // en montant la hauteur accélère au milieu. Seuls les instants des clés en viennent : les poses restent les nôtres.
  // trajet de la barre : épaules au-dessus de la barre, hanches en arrière ; les genoux reculent avant que la barre passe
  // (genoux), puis la barre glisse devant les cuisses (cuisses) : sinon elle traverse tibias et cuisses
  const bas = P(0, 62, -26, 56, [22, 30, 16]), genoux = P(0.29, 80, -24, 45, [22, 52, 16], col(0, 0, -14)),
    cuisses = P(0.365, 90, -14, 28, [22, 66, 13], col(0, 0, -8)), haut = P(0.5, 99, 0, 0, [22, 83, 9.5], col(0, 0, 0));      // cibles des mains à portée des bras : sinon le bras tendu décide seul
  const verrou = t => P(t, 96, -6, 12, [22, 78, 12], col(0, 0, -4));     // fin de la montée : la barre reste devant le haut des cuisses
  const E0 = t => P(t, 72, -18, 64, [22, 32, 18], col(30, 26, 10)), E1 = t => P(t, 84, -18, 50, [22, 52, 17], col(24, 20, 6)),
    E2 = t => P(t, 92, -13, 34, [22, 66, 15], col(14, 12, 4));
  E("souleve-de-terre", {
    nom: "Soulevé de terre", duree: 4.5, reps: 5, affiche: 0.02, vue: "3/4",
    camera: { cible: [0, 80, 0], dist: 440, el: 6 }, ombre: [0, 0, 90, 110], accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["fessiers", "ischios", "lombaires"], s: ["quadriceps", "dorsaux", "trapezes", "avant-bras", "abdominaux"] },
    tempo: [[0, "Dos plat, pousser le sol avec les jambes"], [0.3, "La barre frôle les tibias"], [0.5, "Hanches en avant, debout"], [0.6, "Redescendre en reculant les fesses"]],
    cles: [bas, genoux, cuisses, verrou(0.43), haut, { ...copie(haut), t: 0.6 }, verrou(0.75), { ...copie(cuisses), t: 0.8 }, { ...copie(genoux), t: 0.86 },
      { ...copie(bas), t: 0.97 }],
    erreur: { texte: "dos arrondi au départ : la charge tire sur les lombaires au lieu des hanches et des jambes.", zone: ["lombaires"],
      cles: [E0(0), E1(0.29), E2(0.365), verrou(0.43), haut, { ...copie(haut), t: 0.6 }, verrou(0.75), E2(0.8), E1(0.86), E0(0.97)] }
  });
}
{ // Développé militaire debout aux haltères
  const P = (t, y, x, lomb = 0, z = 4) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, lomb * 0.6, 0),
    bras: bras2({ ik: [x, y, z], pole: [1, -1, 0.2], prono: -80, ...PRISE }), jambes: DEBOUT });
  const bas = P(0, 150, 31), haut = P(0.4, 190, 17);           // départ : haltères au niveau des oreilles, avant-bras verticaux
  E("developpe-militaire", {
    nom: "Développé militaire aux haltères", duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 120, 0], dist: 420, el: 6 }, ombre: [0, 0, 70, 70], accessoires: HALTERES,
    muscles: { p: ["deltoides", "triceps"], s: ["trapezes", "pectoraux", "abdominaux"] },
    tempo: [[0, "Pousser au-dessus de la tête · 1 s"], [0.4, "Bras tendus, sans bloquer"], [0.5, "Redescendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "le bas du dos se creuse pour pousser : abdominaux et fessiers relâchés, ce sont les lombaires qui prennent.", zone: ["lombaires"],
      cles: [P(0, 150, 31, -18, 10), P(0.4, 188, 17, -26, 14), P(0.5, 188, 17, -26, 14), P(0.95, 150, 31, -18, 10)] }
  });
}
{ // Élévations latérales
  const P = (t, abd, coude = 18, cou = 0, flex = 10) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 4, cou),
    bras: bras2({ fk: { flex, abd }, coude, prono: -85, ...PRISE }), jambes: DEBOUT });
  E("elevations-laterales", {
    nom: "Élévations latérales", duree: 3.5, reps: 12, affiche: 0.4, vue: "face",
    camera: { cible: [0, 120, 0], dist: 420, el: 6 }, ombre: [0, 0, 80, 70], accessoires: HALTERES,
    muscles: { p: ["deltoides"], s: ["trapezes"] },
    tempo: [[0, "Monter sur les côtés · 1 s"], [0.4, "Coudes à hauteur d'épaule"], [0.5, "Descendre en 2 s"]],
    cles: [P(0, 8), P(0.4, 86), P(0.5, 86), P(0.95, 8)],
    erreur: { texte: "monter au-dessus des épaules en haussant les épaules : ce sont les trapèzes qui travaillent, pas les deltoïdes.", zone: ["trapezes"],
      cles: [P(0, 8), P(0.4, 120, 30, 15, 25), P(0.5, 120, 30, 15, 25), P(0.95, 8)] }
  });
}
{ // Extension des triceps à la poulie haute (pushdown)
  const P = (t, coude, flex = 4, pitch = 10) => ({ t, racine: { p: [0, 98, -4], r: [pitch, 0, 0] }, colonne: col(0, 0, -4),
    bras: bras2({ fk: { flex, abd: 8 }, coude, prono: 80, ...PRISE }), jambes: DEBOUT });
  E("triceps-poulie", {
    nom: "Extension des triceps à la poulie", duree: 3, reps: 12, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 115, 2], dist: 470, el: 6 }, ombre: [0, 15, 90, 120],
    accessoires: [{ type: "poulie", h: 205, p0: [0, 0, 52] }, { type: "cable", de: [0, 205, 58], main: "2", poignee: 30 }],
    muscles: { p: ["triceps"], s: ["avant-bras", "abdominaux"] },
    tempo: [[0, "Pousser vers le bas · 1 s"], [0.4, "Bras tendus, coudes collés"], [0.5, "Remonter en 2 s jusqu'à 90°"]],
    cles: [P(0, 100), P(0.4, 4), P(0.5, 4), P(0.95, 100)],
    erreur: { texte: "les coudes s'écartent et avancent : les épaules et le dos aident, les triceps travaillent moins.", zone: ["deltoides", "pectoraux"],
      cles: [P(0, 120, 45, 20), P(0.4, 10, 9, 30), P(0.5, 10, 9, 30), P(0.95, 120, 45, 20)] }
  });
}
{ // Squat barre sur le dos, et fentes arrière avec haltères : mêmes mouvements que les versions au poids du corps
  const BARRE = bras2({ fk: { flex: -45, abd: 50, rot: 85 }, coude: 142, prono: 0, ...PRISE });
  const sq = EXERCICES["squat"], fe = EXERCICES["fente-arriere"];
  const avecBras = (cles, bras) => cles.map(k => ({ ...copie(k), bras: copie(bras) }));
  // barre sur les trapèzes : la nuque reste neutre (tête en arrière, elle irait dans la barre)
  const nuque = (cles, mini = -4) => cles.map(k => { if (k.colonne?.cou) k.colonne.cou.flex = Math.max(k.colonne.cou.flex || 0, mini); return k; });
  E("squat-barre", {
    ...copie(sq), recalageDe: "squat", nom: "Squat barre sur le dos", reps: 8, accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "lombaires", "abdominaux", "trapezes"] },
    cles: nuque(avecBras(sq.cles, BARRE)),
    erreur: { ...copie(sq.erreur), cles: nuque(avecBras(sq.erreur.cles, BARRE), 0), clesFemme: nuque(avecBras(sq.erreur.cles, BARRE)) }   // nuque : l'homme touche la barre tête en arrière, la femme tête en avant
  });
  const BAS = bras2({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE });
  E("fentes-halteres", {
    ...copie(fe), recalageDe: "fente-arriere", nom: "Fentes arrière avec haltères", accessoires: HALTERES,
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "avant-bras", "trapezes"] },
    cles: avecBras(fe.cles, BAS), erreur: { ...copie(fe.erreur), cles: avecBras(fe.erreur.cles, BAS) }
  });
  const sr = EXERCICES["souleve-roumain"], devant = b => ({ ...b, ...PRISE, ik: [b.ik[0] + 3, b.ik[1] + 4, b.ik[2] + 13] });   // les disques frôlent les cuisses sans y entrer
  const PRISE_SR = k => ({ ...copie(k), bras: { G: devant(k.bras.G), D: devant(k.bras.D) } });
  E("souleve-roumain-halteres", {
    ...copie(sr), recalageDe: "souleve-roumain", nom: "Soulevé de terre roumain aux haltères", reps: 10, accessoires: HALTERES,
    cles: sr.cles.map(PRISE_SR), erreur: { ...copie(sr.erreur), cles: sr.erreur.cles.map(PRISE_SR) }
  });
}
{ // Hip thrust : haut du dos sur le banc, barre sur les hanches
  const J = jambes2({ ik: [18, 8, 40], pole: [0.3, 1, 0.4], pied: PIED_PLAT(8) });
  const P = (t, py, pz, pitch, cou = 0, lomb = 0) => {
    const hz = pz + 4, hy = py - 1 + (pitch > -70 ? 5 : 0);   // en bas, les cuisses remontent vers les genoux : barre 5 cm plus haut
    return { t, racine: { p: [0, py, pz], r: [pitch, 0, 0] }, colonne: col(lomb, 0, cou),
      bras: bras2({ ik: [30, hy + 18, hz + 2], pole: [0.5, 1, 0], ...PRISE }), jambes: J };
  };
  const bas = P(0, 28, -12, -50, 30), haut = P(0.4, 56, -2, -88, 40);
  E("hip-thrust", {
    nom: "Hip thrust à la barre", duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 50, -5], dist: 430, el: 8 }, ombre: [0, 0, 90, 150],
    accessoires: [{ type: "banc", l: 110, ry: 90, p0: [0, 0, -46] }, { type: "barre-olympique", main: "2" }],
    muscles: { p: ["fessiers"], s: ["ischios", "quadriceps", "abdominaux"] },
    tempo: [[0, "Pousser dans les talons · 1 s"], [0.4, "Serrer les fesses 1 s, menton rentré"], [0.55, "Redescendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.55 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "monter en cambrant le bas du dos, tête en arrière : les lombaires remplacent les fessiers.", zone: ["lombaires"],
      cles: [bas, P(0.4, 64, -2, -94, -10, -22), P(0.55, 64, -2, -94, -10, -22), { ...copie(bas), t: 0.95 }] }
  });
}

/* ---------- MACHINES ---------- */
const ASSIS = 61;                                          // hauteur du bassin assis sur un siège de 47 cm
const PILE = (x, z) => [{ b: [8, 220, 8], p: [x - 14, 110, z] }, { b: [8, 220, 8], p: [x + 14, 110, z] }, { b: [36, 6, 14], p: [x, 217, z] },
  { b: [22, 70, 12], p: [x, 38, z], m: "fonte" }, { b: [50, 1, 30], p: [x, 0.5, z] }];
const SIEGE = (z = 0, dos = true, h = 47) => [{ b: [44, 8, 44], p: [0, h - 4, z + 6], m: "cuir" }, { b: [7, h - 8, 7], p: [0, (h - 8) / 2, z + 6] },
  { b: [70, 1, 80], p: [0, 0.5, z + 10] }, ...(dos ? [{ b: [44, 70, 8], p: [0, h + 38, z - 17], m: "cuir" }, { b: [7, h + 60, 7], p: [0, (h + 60) / 2, z - 24] }] : [])];
const MAINS_SIEGE = bras2({ ik: [25, 49, 6], pole: [0.3, -1, 0], ...PRISE });
const machine = (pieces, o = {}) => ({ type: "machine", pieces, ...o });
const levier = (de, suit, decal, r = 2, perp) => ({ type: "cable", r, de, suit, decal, perp });
/* Bas du tibia (un cinquième du chemin de la cheville au genou), des deux jambes : là où se posent les boudins */
const TIBIAS = ["chevilleG", "chevilleG", "chevilleG", "chevilleG", "genouG", "chevilleD", "chevilleD", "chevilleD", "chevilleD", "genouD"];
{ // Leg extension : assis, les tibias poussent le boudin vers l'avant
  const J = g => jambes2({ fk: { flex: 88, abd: 2 }, genou: g, cheville: 10 });
  const P = (t, g, lomb = 0) => ({ t, racine: { p: [0, ASSIS + (lomb ? 2 : 0), lomb ? 4.5 : -4], r: [-4, 0, 0] }, colonne: col(lomb, 0, -4), bras: MAINS_SIEGE, jambes: J(g) });
  const TIBIA_AVANT = ["genouG", "chevilleG", 10];          // boudin contre le devant du bas des tibias
  E("leg-extension", {
    nom: "Leg extension", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 70, 15], dist: 430, el: 8 }, ombre: [0, 10, 90, 120],
    accessoires: [machine([...SIEGE(-4), ...PILE(-55, -20), { c: [5, 12], p: [24, 56, 40], r: [0, 0, 90], m: "acier" }, { c: [5, 12], p: [-24, 56, 40], r: [0, 0, 90], m: "acier" }]),
      machine([{ c: [5, 40], r: [0, 0, 90], m: "cuir" }], { suit: TIBIAS, perp: TIBIA_AVANT }),
      levier([24, 56, 40], TIBIAS, [22, 0, 0], 2, TIBIA_AVANT), levier([-24, 56, 40], TIBIAS, [-22, 0, 0], 2, TIBIA_AVANT)],
    muscles: { p: ["quadriceps"], s: [] },
    tempo: [[0, "Tendre les jambes · 1 s"], [0.4, "Serrer 1 s en haut"], [0.5, "Redescendre en 2 s"]],
    cles: [P(0, 90), P(0.4, 4), P(0.5, 4), P(0.95, 90)],
    erreur: { texte: "lancer la charge en décollant les fesses et en tirant sur les poignées : le dos aide et le genou encaisse un choc en haut.", zone: ["lombaires"],
      cles: [P(0, 90), P(0.25, 0, -14), P(0.35, 0, -14), P(0.55, 95)] }
  });
}
{ // Leg curl assis : les talons tirent le boudin vers le bas et l'arrière
  const J = g => jambes2({ fk: { flex: 88, abd: 2 }, genou: g, cheville: 10 });
  const J2 = (g, f) => jambes2({ fk: { flex: 88 + f, abd: 2 }, genou: g, cheville: 10 });
  const P = (t, g, flexDos = 0) => ({ t, racine: { p: [0, ASSIS, -4], r: [-4 + flexDos, 0, 0] }, colonne: col(0, 0, -4), bras: MAINS_SIEGE, jambes: J2(g, flexDos) });
  const pieds = ["chevilleG", "chevilleD"];
  const MOLLET = ["genouG", "chevilleG", -11];             // boudin derrière le bas des mollets
  E("leg-curl", {
    nom: "Leg curl assis", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 70, 15], dist: 430, el: 8 }, ombre: [0, 10, 90, 120],
    accessoires: [machine([...SIEGE(-4), ...PILE(-55, -20), { c: [5, 40], p: [0, 72, 34], r: [0, 0, 90], m: "cuir" }, { b: [5, 30, 5], p: [24, 72, 34] }, { b: [5, 30, 5], p: [-24, 72, 34] },
      { c: [5, 12], p: [24, 56, 40], r: [0, 0, 90], m: "acier" }, { c: [5, 12], p: [-24, 56, 40], r: [0, 0, 90], m: "acier" }]),
      machine([{ c: [5, 40], r: [0, 0, 90], m: "cuir" }], { suit: TIBIAS, perp: MOLLET }),
      levier([24, 56, 40], TIBIAS, [22, 0, 0], 2, MOLLET), levier([-24, 56, 40], TIBIAS, [-22, 0, 0], 2, MOLLET)],
    muscles: { p: ["ischios"], s: ["mollets"] },
    tempo: [[0, "Tirer les talons sous le siège · 1 s"], [0.4, "Tenir 1 s"], [0.5, "Remonter en 2 s"]],
    cles: [P(0, 4), P(0.4, 100), P(0.5, 100), P(0.95, 4)],
    erreur: { texte: "le bassin se soulève et le buste bascule pour finir le mouvement : les ischios ne travaillent plus sur toute l'amplitude.", zone: ["lombaires"],
      cles: [P(0, 4), P(0.4, 70, 18), P(0.5, 70, 18), P(0.95, 4)] }
  });
}
{ // Presse à cuisses à 45° : dos sur le dossier, les pieds poussent le plateau le long des rails
  const u = [0, Math.SQRT1_2, Math.SQRT1_2];
  const J = (d, ecart = 15, pole = [0.35, 0.7, -0.6]) => jambes2({ ik: [ecart, 49 + d * u[1], 4 + d * u[2]], pole, pied: [-135, 0, 0] });
  const P = (t, d, extra = {}) => ({ t, racine: { p: [0, 52, 2], r: [-52, 0, 0] }, colonne: col(0, 0, 20), bras: bras2({ ik: [27, 46, 12], pole: [0.3, -1, 0], ...PRISE }), jambes: J(d), ...extra });
  const pieds = ["chevilleG", "chevilleD"];
  const PLIE = { racine: { p: [0, 56, 8], r: [-36, 0, 0] }, colonne: col(24, 10, 20) };
  E("presse-cuisses", {
    nom: "Presse à cuisses", duree: 4, reps: 10, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 75, 35], dist: 470, el: 8 }, ombre: [0, 30, 100, 220],
    accessoires: [machine([{ b: [44, 70, 8], p: [0, 66, -36], r: [-52, 0, 0], m: "cuir" }, { b: [44, 8, 40], p: [0, 41, 6], r: [-12, 0, 0], m: "cuir" },
      { b: [70, 4, 220], p: [0, 2, 40] }, { b: [8, 40, 8], p: [0, 20, -10] }, { b: [8, 30, 8], p: [0, 15, -40] },
      { c: [2.5, 170], p: [40, 95, 80], r: [45, 0, 0], m: "acier" }, { c: [2.5, 170], p: [-40, 95, 80], r: [45, 0, 0], m: "acier" },
      { b: [6, 150, 6], p: [42, 75, 140] }, { b: [6, 150, 6], p: [-42, 75, 140] }]),
      machine([{ b: [76, 50, 4], p: [0, -5, 0] }, { b: [80, 12, 10], p: [0, -26, 4] }, { c: [12, 6], p: [42, 12, 6], r: [0, 0, 90], m: "fonte" }, { c: [12, 6], p: [-42, 12, 6], r: [0, 0, 90], m: "fonte" }],
        { suit: pieds, decal: [0, 6.5, 6.5], rx: -45 })],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets"] },
    tempo: [[0, "Descendre en 2 s, genoux vers les épaules"], [0.45, "Bas du dos collé au dossier"], [0.55, "Pousser dans les talons · 1 s"], [0.95, "Sans verrouiller les genoux"]],
    cles: [P(0, 80), P(0.45, 40), P(0.55, 40), P(0.95, 80)],
    erreur: { texte: "descendre si bas que les fesses décollent et le bas du dos s'enroule : les lombaires prennent la charge.", zone: ["lombaires"],
      cles: [P(0, 82), P(0.45, 30, PLIE), P(0.55, 30, PLIE), P(0.95, 82)] }
  });
}
{ // Chest press : assis, pousser les poignées vers l'avant
  const J = jambes2({ fk: { flex: 86, abd: 6 }, genou: 80, pied: PIED_PLAT(6) });
  const P = (t, z, x = 26, coudes = [0.9, -0.6, -0.3]) => ({ t, racine: { p: [0, ASSIS, -6], r: [0, 0, 0] }, colonne: col(0, -6, 0),
    bras: bras2({ ik: [x, 97, z], pole: coudes, prono: 80, ...PRISE }), jambes: J });
  const poignees = ["G", "D"].map(c => machine([{ c: [1.6, 14], r: [0, 0, 90], m: "acier" }], { main: c }));
  E("chest-press", {
    nom: "Chest press (développé assis à la machine)", duree: 3.5, reps: 10, affiche: 0.05, vue: "3/4",
    camera: { cible: [0, 95, 10], dist: 440, el: 8 }, ombre: [0, 5, 90, 120],
    accessoires: [machine([...SIEGE(-6), ...PILE(0, -60), { c: [3, 90], p: [0, 155, -20], r: [0, 0, 90], m: "acier" }]), ...poignees,
      levier([42, 155, -20], ["poingG"], [7, 0, 0], 2.2), levier([-42, 155, -20], ["poingD"], [-7, 0, 0], 2.2)],
    muscles: { p: ["pectoraux", "triceps"], s: ["deltoides"] },
    tempo: [[0, "Pousser devant soi · 1 s"], [0.4, "Bras presque tendus"], [0.5, "Revenir en 2 s, poignées au niveau de la poitrine"]],
    cles: [P(0, 6), P(0.4, 40, 22), P(0.5, 40, 22), P(0.95, 6)],
    erreur: { texte: "le dos se décolle du dossier et les épaules montent vers les oreilles : les épaules poussent à la place des pectoraux.", zone: ["deltoides", "trapezes"],
      cles: [P(0, 0, 28, [1, -0.1, 0]), P(0.4, 40, 22, [1, -0.1, 0]), P(0.5, 40, 22, [1, -0.1, 0]), P(0.95, 0, 28, [1, -0.1, 0])] }
  });
}

{ // Adducteurs et abducteurs à la machine : assis, les genoux serrent ou écartent les boudins
  const J = abd => jambes2({ fk: { flex: 84, abd }, genou: 88, cheville: 10 });
  const P = (t, abd, lomb = 0) => ({ t, racine: { p: [0, ASSIS, -4], r: [-6, 0, 0] }, colonne: col(lomb, 0, -4), bras: MAINS_SIEGE, jambes: J(abd) });
  const coussins = cote => [["genouG", -1], ["genouD", 1]].flatMap(([os, s]) => [
    machine([{ b: [5, cote < 0 ? 12 : 24, cote < 0 ? 14 : 18], m: "cuir" }], { suit: [os], decal: cote < 0 ? [-s * 10, 3.5, -9] : [s * 10.3, -10, 4] }),   // dehors, le genou est plus large ; dedans, contre le bas de la cuisse
    (cote < 0 ? levier([-s * 28, 58, 70], [os], [-s * 15, 3.5, -9], 2.2) : levier([s * 8, 28, 30], [os], [s * 10, -14, -2], 2.2))]);
  const cadre = machine([...SIEGE(-4), ...PILE(0, -70), { b: [30, 30, 10], p: [0, 15, 32] }]);
  const montants = (x, h, z) => machine([{ b: [5, h, 5], p: [x, h / 2, z] }, { b: [5, h, 5], p: [-x, h / 2, z] }]);   // du sol au pivot de chaque levier
  E("adducteurs-machine", {
    nom: "Machine à adducteurs", duree: 3.5, reps: 12, affiche: 0.4, vue: "face",
    camera: { cible: [0, 70, 0], dist: 430, el: 14 }, ombre: [0, 5, 100, 120], accessoires: [cadre, montants(8, 28, 30), ...coussins(1)],
    muscles: { p: ["adducteurs"], s: [] },
    tempo: [[0, "Serrer les genoux · 1 s"], [0.4, "Tenir 1 s"], [0.5, "Ouvrir en 2 s, sans lâcher la charge"]],
    cles: [P(0, 40), P(0.4, 4), P(0.5, 4), P(0.95, 40)],
    erreur: { texte: "ouvrir plus loin que la souplesse ne le permet et laisser claquer la pile : l'aine est étirée sous charge.", zone: ["adducteurs"],
      cles: [P(0, 55, 12), P(0.3, 10), P(0.4, 10), P(0.6, 55, 12)] }
  });
  E("abducteurs-machine", {
    nom: "Machine à abducteurs", duree: 3.5, reps: 12, affiche: 0.4, vue: "face",
    camera: { cible: [0, 70, 0], dist: 430, el: 14 }, ombre: [0, 5, 100, 120], accessoires: [cadre, montants(28, 58, 70), ...coussins(-1)],
    muscles: { p: ["fessiers"], s: [] },
    tempo: [[0, "Écarter les genoux · 1 s"], [0.4, "Tenir 1 s"], [0.5, "Revenir en 2 s"]],
    cles: [P(0, 4), P(0.4, 40), P(0.5, 40), P(0.95, 4)],
    erreur: { texte: "se pencher en avant et donner des à-coups : l'élan du buste remplace le travail des fessiers.", zone: ["lombaires"],
      cles: [P(0, 4), P(0.3, 40, 26), P(0.4, 40, 26), P(0.6, 4)] }
  });
}
{ // Butterfly (pec deck) et oiseau à la machine : bras presque tendus qui se ferment devant la poitrine, ou s'ouvrent vers l'arrière
  const J = jambes2({ fk: { flex: 86, abd: 6 }, genou: 80, pied: PIED_PLAT(6) });
  const P = (t, x, z, y = 100, lomb = 0, pole = [1, -0.3, -0.6]) => ({ t, racine: { p: [0, ASSIS, -6], r: [0, 0, 0] }, colonne: col(lomb, -4, 0),
    bras: bras2({ ik: [x, y, z], pole, prono: 0, ...PRISE }), jambes: J });
  const poignees = ["G", "D"].map(c => machine([{ c: [1.6, 14], r: [0, 0, 90], m: "acier" }], { main: c }));
  const ouvert = P(0, 62, -2), ferme = P(0.4, 8, 40);
  E("pec-deck", {
    nom: "Butterfly (pec deck)", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 100, 5], dist: 450, el: 10 }, ombre: [0, 0, 100, 110],
    accessoires: [machine([...SIEGE(-6), ...PILE(0, -60), { c: [3, 70], p: [0, 172, -12], r: [0, 0, 90], m: "acier" }]), ...poignees,
      levier([20, 172, -12], ["poingG"], [0, 7, 0], 2.2), levier([-20, 172, -12], ["poingD"], [0, 7, 0], 2.2)],
    muscles: { p: ["pectoraux"], s: ["deltoides", "biceps"] },
    tempo: [[0, "Fermer les bras devant soi · 1 s"], [0.4, "Serrer la poitrine 1 s"], [0.5, "Ouvrir en 2 s jusqu'aux épaules"]],
    cles: [ouvert, ferme, { ...copie(ferme), t: 0.5 }, { ...copie(ouvert), t: 0.95 }],
    erreur: { texte: "ouvrir les bras loin derrière le corps : l'avant de l'épaule est tiré à son maximum sous charge.", zone: ["deltoides"],
      cles: [P(0, 66, -19), ferme, { ...copie(ferme), t: 0.5 }, P(0.95, 66, -19)] }
  });
  const R = (t, x, z, y = 104, lomb = 6) => P(t, x, z, y, lomb, [1, 0.3, -0.2]);
  const devant = R(0, 9, 40), ecarte = R(0.4, 64, 2);
  E("oiseau-machine", {
    nom: "Oiseau à la machine (arrière d'épaule)", duree: 3.5, reps: 15, affiche: 0.4, vue: "dos",
    camera: { cible: [0, 105, 0], dist: 450, el: 12 }, ombre: [0, 0, 100, 110],
    accessoires: [machine([...SIEGE(-6, false), { b: [36, 46, 8], p: [0, 96, 17], m: "cuir" }, { b: [7, 7, 55], p: [0, 112, 44] }, ...PILE(0, 70),
      { c: [3, 70], p: [0, 172, 30], r: [0, 0, 90], m: "acier" }]), ...poignees,
      levier([20, 172, 30], ["poingG"], [0, 7, 0], 2.2), levier([-20, 172, 30], ["poingD"], [0, 7, 0], 2.2)],
    muscles: { p: ["deltoides", "trapezes"], s: ["dorsaux"] },
    tempo: [[0, "Ouvrir les bras vers l'arrière · 1 s"], [0.4, "Serrer les omoplates"], [0.5, "Revenir en 2 s"]],
    cles: [devant, ecarte, { ...copie(ecarte), t: 0.5 }, { ...copie(devant), t: 0.95 }],
    erreur: { texte: "hausser les épaules et se redresser en arrière : ce sont les trapèzes et le dos qui tirent, pas l'arrière des épaules.", zone: ["trapezes", "lombaires"],
      cles: [devant, R(0.4, 60, -6, 116, -14), R(0.5, 60, -6, 116, -14), { ...copie(devant), t: 0.95 }] }
  });
}
{ // Développé épaules à la machine
  const J = jambes2({ fk: { flex: 86, abd: 6 }, genou: 80, pied: PIED_PLAT(6) });
  const P = (t, y, x, lomb = 0) => ({ t, racine: { p: [0, ASSIS - (lomb ? 2 : 0), lomb ? 6 : -6], r: [0, 0, 0] }, colonne: col(lomb, lomb * 0.4, -lomb),
    bras: bras2({ ik: [x, y, -4], pole: [1, -1, 0.2], prono: 80, ...PRISE }), jambes: J });
  const poignees = ["G", "D"].map(c => machine([{ c: [1.6, 14], r: [0, 0, 90], m: "acier" }], { main: c }));
  E("shoulder-press", {
    nom: "Développé épaules à la machine", duree: 3.5, reps: 10, affiche: 0.05, vue: "3/4",
    camera: { cible: [0, 110, 0], dist: 460, el: 8 }, ombre: [0, 0, 90, 110],
    accessoires: [machine([...SIEGE(-6), ...PILE(0, -70), { c: [3, 90], p: [0, 70, -44], r: [0, 0, 90], m: "acier" }]), ...poignees,
      levier([40, 70, -44], ["poingG"], [7, 0, 0], 2.2), levier([-40, 70, -44], ["poingD"], [-7, 0, 0], 2.2)],
    muscles: { p: ["deltoides", "triceps"], s: ["trapezes", "pectoraux"] },
    tempo: [[0, "Pousser vers le haut · 1 s"], [0.4, "Sans verrouiller les coudes"], [0.5, "Redescendre en 2 s jusqu'aux épaules"]],
    cles: [P(0, 106, 28), P(0.4, 148, 18), P(0.5, 148, 18), P(0.95, 106, 28)],
    erreur: { texte: "cambrer le bas du dos et décoller le dos du dossier pour pousser : les lombaires encaissent.", zone: ["lombaires"],
      cles: [P(0, 106, 28, -12), P(0.4, 146, 18, -18), P(0.5, 146, 18, -18), P(0.95, 106, 28, -12)] }
  });
}
{ // Rowing assis à la poulie basse
  const J = jambes2({ ik: [13, 26, 46], pole: [0.2, 1, 0.3], pied: [-60, 6, 0] });
  const P = (t, z, y, pitch = 0, lomb = 0) => ({ t, racine: { p: [0, 58, -26], r: [pitch, 0, 0] }, colonne: col(lomb, 0, -6),
    bras: bras2({ ik: [14, y, z], pole: [0.4, 0, -1], prono: -85, ...PRISE }), jambes: J });
  E("rowing-assis", {
    nom: "Rowing assis à la poulie basse", duree: 3.5, reps: 12, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 70, 20], dist: 470, el: 8 }, ombre: [0, 10, 100, 220],
    accessoires: [{ type: "banc", l: 80, p0: [0, 0, -28] }, machine([...PILE(0, 90), { b: [50, 30, 6], p: [0, 18, 62.2], r: [-30, 0, 0] }, { b: [8, 20, 8], p: [0, 10, 65.2] }]),
      { type: "cable", de: [0, 22, 82], main: "2", poignee: 18 }],
    muscles: { p: ["dorsaux", "trapezes"], s: ["biceps", "deltoides", "lombaires"] },
    tempo: [[0, "Tirer la poignée vers le nombril · 1 s"], [0.4, "Serrer les omoplates, buste droit"], [0.5, "Rendre en 2 s, bras tendus"]],
    cles: [P(0, 24, 92, 6), P(0.4, -6, 86), P(0.5, -6, 86), P(0.95, 24, 92, 6)],
    erreur: { texte: "se jeter en arrière pour tirer, puis s'enrouler vers l'avant : c'est le dos qui balance la charge.", zone: ["lombaires"],
      cles: [P(0, 34, 84, 30, 22), P(0.4, -14, 92, -24), P(0.5, -14, 92, -24), P(0.95, 34, 84, 30, 22)] }
  });
}
{ // Écarté à la poulie vis-à-vis
  const P = (t, x, y, z, pitch = 12, pole = [1, 0.2, -0.6]) => ({ t, racine: { p: [0, 98, -4], r: [pitch, 0, 0] }, colonne: col(0, 0, -6),
    bras: bras2({ ik: [x, y, z], pole, prono: 0, ...PRISE }), jambes: jambes2({ ik: [14, 8, 6], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }) });
  const ouvert = P(0, 72, 142, 4), ferme = P(0.4, 8, 110, 44);
  E("vis-a-vis", {
    nom: "Écarté à la poulie vis-à-vis", duree: 3.5, reps: 12, affiche: 0.42, vue: "3/4",
    camera: { cible: [0, 120, 0], dist: 520, el: 6 }, ombre: [0, 0, 120, 100],
    accessoires: [machine([...PILE(100, -10), ...PILE(-100, -10)]),
      { type: "cable", de: [94, 200, -6], main: "G", poignee: 12 }, { type: "cable", de: [-94, 200, -6], main: "D", poignee: 12 }],
    muscles: { p: ["pectoraux"], s: ["deltoides", "biceps", "abdominaux"] },
    tempo: [[0, "Ramener les mains devant le bas de la poitrine · 1 s"], [0.4, "Serrer 1 s"], [0.5, "Ouvrir en 2 s, coudes légèrement fléchis"]],
    cles: [ouvert, ferme, { ...copie(ferme), t: 0.5 }, { ...copie(ouvert), t: 0.95 }],
    erreur: { texte: "plier fort les coudes et pousser comme un développé : les triceps et les épaules prennent le relais des pectoraux.", zone: ["triceps", "deltoides"],
      cles: [P(0, 50, 130, -6, 12, [1, -1, -0.3]), P(0.4, 14, 118, 44, 12, [1, -1, -0.3]), P(0.5, 14, 118, 44, 12, [1, -1, -0.3]), P(0.95, 50, 130, -6, 12, [1, -1, -0.3])] }
  });
}
{ // Face pull à la poulie, corde à hauteur du visage
  const P = (t, x, y, z, pitch = 4, pole = [1, 1, -0.6]) => ({ t, racine: { p: [0, 98, -6], r: [pitch, 0, 0] }, colonne: col(0, 0, -4),
    bras: bras2({ ik: [x, y, z], pole, prono: 0, ...PRISE }), jambes: jambes2({ ik: [14, 8, 2], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }) });
  const tendu = P(0, 9, 148, 40), tire = P(0.4, 26, 156, 8);
  E("face-pull", {
    nom: "Face pull à la poulie", duree: 3.5, reps: 15, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 130, 20], dist: 480, el: 6 }, ombre: [0, 20, 90, 140],
    accessoires: [machine(PILE(0, 72)), { type: "cable", de: [0, 160, 66], main: "2", poignee: 20 }],
    muscles: { p: ["deltoides", "trapezes"], s: ["dorsaux", "biceps"] },
    tempo: [[0, "Tirer la corde vers le front, coudes hauts · 1 s"], [0.4, "Écarter les mains, pouces vers l'arrière"], [0.5, "Rendre en 2 s"]],
    cles: [tendu, tire, { ...copie(tire), t: 0.5 }, { ...copie(tendu), t: 0.95 }],
    erreur: { texte: "tirer vers le menton coudes bas en se penchant en arrière : on fait un rowing avec élan au lieu de travailler l'arrière des épaules.", zone: ["lombaires"],
      cles: [tendu, P(0.4, 18, 128, 4, -16, [0.6, -1, -0.6]), P(0.5, 18, 128, 4, -16, [0.6, -1, -0.6]), { ...copie(tendu), t: 0.95 }] }
  });
}
{ // Banc à lombaires à 45° (extension du dos)
  const J = jambes2({ ik: [11, 34, -61], pole: [0, -0.7, 0.7], cheville: 0 });          // jambes presque tendues sur la ligne à 45° de la hanche
  const BRAS = bras2({ fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 });          // bras croisés sur la poitrine : rien ne pend vers le montant du banc
  const P = (t, pitch, lomb = 0, thorax = 0) => ({ t, racine: { p: [0, 100, 2], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, -10), bras: BRAS, jambes: J });
  E("banc-lombaires", {
    nom: "Banc à lombaires (extension à 45°)", duree: 4, reps: 12, affiche: 0.05, vue: "profil",
    camera: { cible: [0, 80, 0], dist: 470, el: 6 }, ombre: [0, -20, 90, 160],
    accessoires: [machine([{ b: [40, 26, 8], p: [0, 71.4, -2], r: [45, 0, 0], m: "cuir" }, { b: [6, 100, 6], p: [0, 31.1, -32.5], r: [45, 0, 0] },
      { b: [44, 4, 30], p: [0, 23.6, -64.4], r: [45, 0, 0] }, { c: [4, 36], p: [0, 44.5, -63.9], r: [0, 0, 90], m: "cuir" }, { b: [60, 4, 120], p: [0, 2, -20] }])],
    muscles: { p: ["lombaires", "fessiers"], s: ["ischios"] },
    tempo: [[0, "Remonter jusqu'à l'alignement · 1 s"], [0.45, "Corps droit, pas plus haut"], [0.55, "Descendre en 2 s en pliant les hanches"]],
    cles: [P(0, 108, 10, 6), P(0.45, 45), P(0.55, 45), P(0.95, 108, 10, 6)],
    erreur: { texte: "remonter au-delà de l'alignement en creusant le dos, tête en arrière : les vertèbres lombaires sont écrasées.", zone: ["lombaires"],
      cles: [P(0, 108, 10, 6), P(0.45, 30, -26, -12), P(0.55, 30, -26, -12), P(0.95, 108, 10, 6)] }
  });
}
{ // Crunch à la machine
  const P = (t, lomb, thorax, pitch = 0) => ({ t, racine: { p: [0, ASSIS - pitch * 0.06, -6], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, 14),
    bras: bras2({ fk: { flex: 165, abd: 30 }, coude: 112, prono: 80, ...PRISE }), jambes: jambes2({ fk: { flex: 86 + pitch, abd: 6 }, genou: 70, pied: PIED_PLAT(6) }) });
  const poignees = ["G", "D"].map(c => machine([{ c: [1.6, 14], r: [0, 0, 90], m: "acier" }], { main: c }));
  E("crunch-machine", {
    nom: "Crunch à la machine", duree: 3.5, reps: 15, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 95, 5], dist: 440, el: 8 }, ombre: [0, 0, 90, 110],
    accessoires: [machine([...SIEGE(-6), ...PILE(-55, -30)]), ...poignees,
      levier([30, 135, -26], ["poingG"], [6, 0, 0], 2.2), levier([-30, 135, -26], ["poingD"], [-6, 0, 0], 2.2)],
    muscles: { p: ["abdominaux"], s: ["obliques"] },
    tempo: [[0, "Enrouler le buste, côtes vers le bassin · 1 s"], [0.4, "Souffler, serrer 1 s"], [0.5, "Dérouler en 2 s"]],
    cles: [P(0, 0, 0), P(0.4, 34, 30), P(0.5, 34, 30), P(0.95, 0, 0)],
    erreur: { texte: "tirer avec les bras et basculer d'un bloc depuis les hanches, dos droit : les abdominaux ne s'enroulent pas.", zone: ["flechisseurs"],
      cles: [P(0, 0, 0), P(0.4, 0, 0, 38), P(0.5, 0, 0, 38), P(0.95, 0, 0)] }
  });
}
{ // Machines dérivées d'un exercice déjà animé : mêmes mouvements, matériel différent
  const avec = (id, o) => ({ ...copie(EXERCICES[id]), recalageDe: EXERCICES[id].recalageDe || id, ...o });
  // Smith machine : la barre du squat glisse dans deux rails verticaux
  E("smith-squat", avec("squat-barre", { nom: "Squat à la Smith machine", reps: 10,
    accessoires: [{ type: "barre-olympique", main: "2" }, machine([{ b: [8, 230, 8], p: [92, 115, -4] }, { b: [8, 230, 8], p: [-92, 115, -4] }, { b: [200, 8, 8], p: [0, 230, -4] }])] }));
  // Curl à la poulie basse
  const devantCuisses = cles => cles.map(k => { k = copie(k); for (const c of "GD") k.bras[c].fk.flex = Math.max(k.bras[c].fk.flex || 0, 10); return k; });   // la poignée passe devant les cuisses
  E("curl-poulie", avec("curl-biceps", { nom: "Curl biceps à la poulie basse", vue: "profil", camera: { cible: [0, 105, 20], dist: 440, el: 6 },
    cles: devantCuisses(EXERCICES["curl-biceps"].cles), erreur: { ...copie(EXERCICES["curl-biceps"].erreur), cles: devantCuisses(EXERCICES["curl-biceps"].erreur.cles) },
    accessoires: [machine(PILE(0, 50)), { type: "cable", de: [0, 22, 44], main: "2", poignee: 40 }] }));
  // Mollets debout à la machine : boudins sur les épaules
  const m = EXERCICES["mollets"];
  const mains = k => ({ ...copie(k), bras: bras2({ ik: [22, k.racine.p[1] + 42, 8], pole: [0.5, -1, 0], prono: 80, ...PRISE }) });
  E("mollets-machine", { ...copie(m), recalageDe: "mollets", nom: "Mollets debout à la machine",
    cles: m.cles.map(mains), erreur: { ...copie(m.erreur), cles: m.erreur.cles.map(mains) },
    accessoires: [...m.accessoires, machine(PILE(0, -50)),
      machine([{ b: [12, 7, 20], m: "cuir" }], { suit: ["epauleG"], decal: [0, 12.5, 0] }), machine([{ b: [12, 7, 20], m: "cuir" }], { suit: ["epauleD"], decal: [0, 12.5, 0] }),
      levier([18, 165, -48], ["epauleG"], [0, 9, -6], 2.5), levier([-18, 165, -48], ["epauleD"], [0, 9, -6], 2.5)] });
  // Traction assistée : les genoux reposent sur un appui qui pousse vers le haut
  const tr = EXERCICES["traction"];
  const genoux = k => ({ ...copie(k), racine: { ...copie(k.racine), r: [Math.max(k.racine.r[0], -6), 0, 0] },      // genoux sur l'appui : le corps bascule peu
    jambes: jambes2({ fk: { flex: 4, abd: 3 }, genou: 95, cheville: -20 }) });
  E("traction-assistee", { ...copie(tr), recalageDe: "traction", nom: "Traction assistée à la machine",
    cles: tr.cles.map(genoux), erreur: { ...copie(tr.erreur), cles: tr.erreur.cles.map(genoux) },
    accessoires: [...tr.accessoires, machine(PILE(0, -85)),
      machine([{ b: [40, 6, 26], m: "cuir" }], { suit: ["genouG", "genouD"], decal: [0, -8.5, -10] }), levier([0, 40, -40], ["genouG", "genouD"], [0, -11.5, -10], 2.5)] });
}

{ // Hack squat : dos contre le chariot incliné, les épaules sous les boudins, le corps descend le long des rails
  const d = [0, -0.82, -0.57];                                   // direction des rails (vers le bas et l'arrière)
  const P = (t, k, pole = [0.3, 0, 1], cheville = PIED_PLAT(10)) => ({ t, racine: { p: [0, 94 + 46 * k * d[1], -10 + 46 * k * d[2]], r: [-35, 0, 0] }, colonne: col(0, 0, 18),
    bras: bras2({ fk: { flex: 30, abd: 28 }, coude: 118, prono: 80, ...PRISE }), jambes: jambes2({ ik: [15, 16 + cheville[0] / 12, 22], pole, pied: cheville }) });
  const chariot = machine([{ b: [40, 64, 8], m: "cuir" }], { suit: ["thorax"], decal: [0, -9.3, -11.8], rx: -35 });
  const epaules = ["G", "D"].map(c => machine([{ b: [12, 7, 22], m: "cuir" }], { suit: ["epaule" + c], decal: [0, 10.5, -5], rx: -35 }));
  E("hack-squat", {
    nom: "Hack squat", duree: 4, reps: 10, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 85, 0], dist: 470, el: 8 }, ombre: [0, 0, 100, 160],
    accessoires: [machine([{ b: [80, 6, 50], p: [0, 6, 22] }, { b: [100, 2, 200], p: [0, 1, -20] },
      { c: [3, 150], p: [32, 62, -79], r: [35, 0, 0], m: "acier" }, { c: [3, 150], p: [-32, 62, -79], r: [35, 0, 0], m: "acier" },
      { b: [6, 150, 6], p: [38, 75, -120] }, { b: [6, 150, 6], p: [-38, 75, -120] }]), chariot, ...epaules],
    muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "ischios", "mollets"] },
    tempo: [[0, "Déverrouiller, descendre en 2 s"], [0.45, "Cuisses parallèles au plateau"], [0.55, "Pousser dans tout le pied · 1 s"], [0.95, "Sans verrouiller les genoux"]],
    cles: [P(0, 0), P(0.45, 1), P(0.55, 1), P(0.95, 0)],
    erreur: { texte: "les genoux rentrent vers l'intérieur et les talons décollent du plateau : le genou encaisse en torsion.", zone: ["adducteurs", "quadriceps"],
      cles: [P(0, 0), P(0.45, 1.05, [-0.5, 0, 1], [24, 6, 0]), P(0.55, 1.05, [-0.5, 0, 1], [24, 6, 0]), P(0.95, 0)] }
  });
}
{ // Presse horizontale : les pieds sont sur un plateau fixe, c'est le siège qui recule sur ses rails
  const P = (t, z, colonne = col(0, 0, 14), pole = [0.35, 0.6, 0.4]) => ({ t, racine: { p: [0, 56, z], r: [-25, 0, 0] }, colonne,
    bras: bras2({ ik: [27, 50, z + 10], pole: [0.3, -1, 0], ...PRISE }), jambes: jambes2({ ik: [15, 52, 62], pole, pied: [-80, 8, 0] }) });
  const siege = machine([{ b: [44, 8, 40], p: [0, -14, 2], m: "cuir" }, { b: [44, 62, 8], p: [0, 22, -24], r: [-25, 0, 0], m: "cuir" }, { b: [50, 6, 50], p: [0, -22, -4] },
    { b: [6, 10, 22], p: [27, -8, 10] }, { b: [6, 10, 22], p: [-27, -8, 10] }], { suit: ["hancheG", "hancheD"], decal: [0, -1.5, -1.5] });
  E("presse-horizontale", {
    nom: "Presse horizontale (assise)", duree: 4, reps: 12, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 70, 15], dist: 470, el: 8 }, ombre: [0, 10, 90, 220],
    accessoires: [machine([{ b: [70, 70, 6], p: [0, 50, 75.5], m: "cuir" }, { b: [8, 100, 8], p: [0, 50, 83.5] }, { b: [70, 6, 200], p: [0, 25, -10] },
      { b: [8, 25, 8], p: [30, 12, -90] }, { b: [8, 25, 8], p: [-30, 12, -90] }, { b: [8, 25, 8], p: [30, 12, 70] }, { b: [8, 25, 8], p: [-30, 12, 70] },
      ...PILE(-60, 40)]), siege],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets"] },
    tempo: [[0, "Pousser le plateau : le siège recule · 1 s"], [0.45, "Jambes presque tendues"], [0.55, "Revenir en 2 s, genoux vers la poitrine"]],
    cles: [P(0, 16), P(0.45, -20), P(0.55, -20), P(0.95, 16)],
    erreur: { texte: "revenir si près du plateau que le bassin s'enroule et le bas du dos se décolle du dossier.", zone: ["lombaires"],
      cles: [P(0, 26, col(24, 12, 14), [0.5, 0.6, 0.2]), P(0.45, -20), P(0.55, -20), P(0.95, 26, col(24, 12, 14), [0.5, 0.6, 0.2])] }
  });
}
{ // Hip thrust à la machine : même mouvement qu'à la barre, une ceinture rembourrée sur les hanches remplace la barre
  const ht = EXERCICES["hip-thrust"];
  const PLI = ["hancheG", "hancheG", "genouG", "hancheD", "hancheD", "genouD"], HANCHE = ["hancheG", "genouG", [20.5, 18]];   // coussin sur le pli de la hanche
  E("hip-thrust-machine", { ...copie(ht), recalageDe: ht.recalageDe || "hip-thrust", nom: "Hip thrust à la machine",
    accessoires: [{ type: "banc", l: 110, ry: 90, p0: [0, 0, -46] }, machine([...PILE(-75, -46), { b: [6, 60, 6], p: [-50, 30, 6] }, { b: [6, 60, 6], p: [50, 30, 6] }]),
      machine([{ c: [6, 56], r: [0, 0, 90], m: "cuir" }], { suit: PLI, perp: HANCHE }),
      levier([50, 58, 6], PLI, [28, 0, 0], 2.5, HANCHE), levier([-50, 58, 6], PLI, [-28, 0, 0], 2.5, HANCHE)] });
}
{ // Machine à fessiers (kickback) : buste sur le coussin, une jambe pousse le levier vers l'arrière
  const P = (t, flex, genou, lomb = 0) => ({ t, racine: { p: [0, 96, 0], r: [40, 0, 0] }, colonne: col(lomb, 0, -20),
    bras: bras2({ ik: [22, 92, 40], pole: [0.4, -1, 0], prono: 80, ...PRISE }),
    jambes: { G: { ik: [12, 8, 14], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }, D: { fk: { flex, abd: 2 }, genou, cheville: 10 } } });
  E("kickback-machine", {
    nom: "Machine à fessiers (kickback)", duree: 3.5, reps: 12, affiche: 0.42, vue: "profil",
    camera: { cible: [0, 85, -10], dist: 470, el: 8 }, ombre: [0, 0, 90, 160],
    accessoires: [machine([{ b: [36, 30, 8], p: [0, 106, 30], r: [40, 0, 0], m: "cuir" }, { b: [6, 100, 6], p: [0, 50, 40] }, { b: [60, 4, 80], p: [0, 2, 25] },
      { b: [50, 6, 6], p: [0, 90, 46] }, ...PILE(-60, 50)]),
      machine([{ b: [16, 6, 14], m: "cuir" }], { suit: ["chevilleD"], decal: [0, -9, -10.5] }), levier([-22, 92, 0], ["chevilleD"], [-10, -9, -10.5], 2.5)],
    muscles: { p: ["fessiers"], s: ["ischios", "lombaires"] },
    tempo: [[0, "Pousser le talon vers l'arrière · 1 s"], [0.4, "Serrer la fesse, jambe dans l'axe du buste"], [0.5, "Revenir en 2 s, genou sous la hanche"]],
    cles: [P(0, 80, 95), P(0.4, -4, 25), P(0.5, -4, 25), P(0.95, 80, 95)],
    erreur: { texte: "monter la jambe trop haut en creusant le dos : ce sont les lombaires qui finissent le mouvement.", zone: ["lombaires"],
      cles: [P(0, 80, 95), P(0.4, -30, 5, -20), P(0.5, -30, 5, -20), P(0.95, 80, 95)] }
  });
}

/* ---------- VARIANTES (demandées pour l'appli Ti Guigui FIT) ----------
   Même mouvement qu'un exercice existant : on copie ses images clés (et son recalage) et on ne change que les bras
   (prise, écart des mains) et le matériel tenu. */
{
  const bras = (cles, f) => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras?.[c]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1); return n; });
  const variante = (id, base, def, f = b => b) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: bras(b.cles, f), clesFemme: bras(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: bras(e.cles, f), clesFemme: bras(e.clesFemme, f) } });
    if (!EXERCICES[id].clesFemme) delete EXERCICES[id].clesFemme;
    if (e && !e.clesFemme) delete EXERCICES[id].erreur.clesFemme;
  };
  variante("curl-marteau", "curl-biceps", { nom: "Curl marteau aux haltères", muscles: { p: ["biceps", "avant-bras"], s: ["deltoides"] } },
    b => ({ ...b, prono: 90, fk: { ...b.fk, abd: 9 } }));              // pouces vers le haut tout le long, haltères écartés des cuisses
  variante("curl-barre", "curl-biceps", { nom: "Curl à la barre", accessoires: [{ type: "barre-olympique", main: "2" }] },
    b => ({ ...b, fk: { ...b.fk, abd: 9, flex: Math.max(b.fk.flex, 5) }, coude: Math.max(b.coude, 20) }));   // mains à la largeur des épaules ; coudes un peu fléchis en bas : la barre reste devant les cuisses
  variante("developpe-couche-halteres", "developpe-couche",
    { nom: "Développé couché aux haltères", accessoires: [EXERCICES["developpe-couche"].accessoires[0], ...HALTERES] });
  variante("pompe-diamant", "pompe", { nom: "Pompe diamant (mains rapprochées)", muscles: { p: ["triceps", "pectoraux"], s: ["deltoides", "abdominaux", "avant-bras"] } },
    (b, s) => ({ ...b, ik: [7 * s, b.ik[1], b.ik[2]], pole: [b.pole[0] * 0.4, b.pole[1], b.pole[2]] }));   // mains sous la poitrine, coudes le long du corps
  variante("traction-supination", "traction", { recalageDe: "traction-supination", nom: "Traction en supination (chin-up)", muscles: { p: ["dorsaux", "biceps"], s: ["avant-bras", "trapezes", "abdominaux"] } },
    (b, s) => ({ ...b, ik: [24 * s, b.ik[1], b.ik[2]] }));            // prise plus serrée, poignets devant la barre ; paumes vers soi : table ORIENTATION
  variante("rowing-halteres", "rowing-barre", { nom: "Rowing buste penché aux haltères", accessoires: HALTERES });
  variante("souleve-roumain-barre", "souleve-roumain", { nom: "Soulevé de terre roumain à la barre", reps: 8, accessoires: [{ type: "barre-olympique", main: "2" }] },
    (b, s) => ({ ...b, ...PRISE, ik: [22 * s, b.ik[1] + 4, b.ik[2] + 13] }));   // la barre glisse le long des cuisses
  variante("squat-bulgare-halteres", "squat-bulgare", { nom: "Squat bulgare aux haltères", accessoires: [...EXERCICES["squat-bulgare"].accessoires, ...HALTERES] },
    () => ({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE }));   // bras pendants, haltères le long des jambes
}

/* ---------- LOT 2 pour l'appli : poses nouvelles ou fortement modifiées ---------- */
{ // Développé militaire à la barre : la barre part du haut de la poitrine et passe devant le visage (la tête recule un peu)
  const P = (t, y, z, cou = 0, lomb = 0) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, lomb * 0.6, cou),
    bras: bras2({ ik: [24, y, z], pole: [1, -1, 0.2], ...PRISE }), jambes: DEBOUT });
  const bas = P(0, 146, 16, -8), mi = P(0.18, 170, 13, -10), haut = P(0.4, 197, 1);
  E("developpe-militaire-barre", {
    nom: "Développé militaire à la barre", duree: 3.5, reps: 8, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 125, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80], accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["deltoides", "triceps"], s: ["trapezes", "pectoraux", "abdominaux"] },
    tempo: [[0, "Pousser · 1 s, la tête recule"], [0.4, "Barre au-dessus de la tête"], [0.5, "Redescendre en 2 s"]],
    cles: [bas, mi, haut, { ...copie(haut), t: 0.5 }, { ...copie(mi), t: 0.75 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "le bas du dos se creuse pour faire passer la barre : ce sont les lombaires qui prennent.", zone: ["lombaires"],
      cles: [P(0, 146, 18, -8, -16), P(0.18, 170, 16, -8, -20), P(0.4, 196, 8, 0, -24), P(0.5, 196, 8, 0, -24), P(0.75, 170, 16, -8, -20), P(0.95, 146, 18, -8, -16)] }
  });
}
{ // Écarté couché aux haltères : bras presque tendus qui s'ouvrent en arc au-dessus de la poitrine
  const dc = EXERCICES["developpe-couche"].cles[0];
  const P = (t, x, y, coudes = 1) => ({ t, racine: copie(dc.racine), colonne: copie(dc.colonne), jambes: copie(dc.jambes),
    bras: bras2({ ik: [x, y, -36], pole: [1, -coudes, 0], ...PRISE }) });
  const haut = P(0, 11, 112), bas = P(0.45, 58, 78);
  E("ecarte-halteres", {
    nom: "Écarté couché aux haltères", duree: 3.5, reps: 12, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 70, -10], dist: 440, el: 22 }, ombre: [0, -15, 110, 200], accessoires: [EXERCICES["developpe-couche"].accessoires[0], ...HALTERES],
    muscles: { p: ["pectoraux"], s: ["deltoides", "biceps"] },
    tempo: [[0, "Ouvrir en arc · 2 s"], [0.45, "Étirement de la poitrine"], [0.55, "Refermer en serrant · 1 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "descendre trop bas, bras tendus : l'avant de l'épaule est tiré au-delà de ce qu'il supporte.", zone: ["deltoides"],
      cles: [haut, P(0.45, 66, 64, 0.2), P(0.55, 66, 64, 0.2), { ...copie(haut), t: 0.95 }] }
  });
}
{ // Relevés de genoux et de jambes, suspendu à la barre : mêmes mains que la traction, bras tendus
  const tr = EXERCICES["traction"], base = tr.cles[0];
  const H = (t, hanches, genoux, pitch = 0) => ({ ...copie(base), t, racine: { p: [...base.racine.p], r: [base.racine.r[0] + pitch, 0, 0] },
    jambes: jambes2({ fk: { flex: hanches, abd: 2 }, genou: genoux, cheville: -20 }) });
  const def = (nom, haut) => ({
    nom, duree: 3.5, reps: 10, affiche: 0.42, vue: "profil",
    camera: { cible: [0, 128, 0], dist: 560, el: 3 }, ombre: [0, 0, 90, 90], accessoires: copie(tr.accessoires),
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["avant-bras", "dorsaux", "quadriceps"] },
    tempo: [[0, "Monter sans se balancer · 1,5 s"], [0.45, "Tenir en haut"], [0.55, "Redescendre en 2 s"]],
    cles: [H(0, 6, 15), haut, { ...copie(haut), t: 0.55 }, H(0.95, 6, 15)],
    erreur: { texte: "se balancer d'avant en arrière : l'élan soulève les jambes à la place des abdominaux.", zone: ["lombaires"],
      cles: [H(0, -10, 25, 12), { ...copie(haut), racine: { ...copie(haut.racine), r: [haut.racine.r[0] - 14, 0, 0] } }, H(0.6, 30, 40, -10), H(0.95, -10, 25, 12)] }
  });
  E("releve-genoux-suspendu", def("Relevé de genoux suspendu", H(0.45, 100, 105, -4)));
  E("releve-jambes-suspendu", def("Relevé de jambes suspendu", H(0.45, 88, 6, -8)));
}
{ // Dips aux barres parallèles : bras tendus en haut, buste un peu penché en bas, genoux pliés
  const BARRES = machine([{ c: [2.4, 60], p: [25, 111, 5], r: [90, 0, 0], m: "acier" }, { c: [2.4, 60], p: [-25, 111, 5], r: [90, 0, 0], m: "acier" },
    { b: [5, 111, 5], p: [25, 55.5, 32] }, { b: [5, 111, 5], p: [-25, 55.5, 32] }, { b: [5, 111, 5], p: [25, 55.5, -22] }, { b: [5, 111, 5], p: [-25, 55.5, -22] }]);
  const P = (t, y, pitch, z = 0, hy = 118) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, pitch * 0.3, -6),
    bras: bras2({ ik: [24, hy, 5], pole: [0.2, 0, -1], ...PRISE }), jambes: jambes2({ fk: { flex: 15, abd: 2 }, genou: 85, cheville: -25 }) });
  const haut = P(0, 124, 4, -2), bas = P(0.45, 95, 16, -6);
  E("dips-barres", {
    nom: "Dips aux barres parallèles", duree: 3.5, reps: 8, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 110, 0], dist: 500, el: 6 }, ombre: [0, 5, 90, 100], accessoires: [BARRES],
    muscles: { p: ["triceps", "pectoraux"], s: ["deltoides", "abdominaux"] },
    tempo: [[0, "Descendre en 2 s, coudes vers l'arrière"], [0.45, "Bras à angle droit"], [0.55, "Pousser · 1 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "descendre trop bas, épaules qui roulent en avant : l'avant de l'épaule est écrasé.", zone: ["deltoides"],
      cles: [haut, P(0.45, 82, 24, -9, 119.5), P(0.55, 82, 24, -9, 119.5), { ...copie(haut), t: 0.95 }] }
  });
}
{ // Split squat : pieds fixes, un devant, un derrière sur la pointe ; le bassin descend tout droit
  const brasL = b => bras2({ fk: { flex: 8 + 26 * b, abd: 14 }, coude: 25 + 45 * b });
  const avant = { ik: [13, 8, 6], pole: [0.2, 0, 1], pied: PIED_PLAT(10) };
  const P = (t, y, ay, pied, pitch = 5) => { const b = (84 - y) / 26; return { t, racine: { p: [0, y, -24], r: [pitch, 0, 0] }, colonne: col(-2, 1, 0),
    bras: brasL(b), jambes: { G: avant, D: { ik: [-13, ay, -58], pole: [0, -0.2, 1], pied: [pied, -4, 0] } } }; };
  const haut = P(0, 84, 14, 45), bas = P(0.45, 58, 16, 72);
  E("split-squat", {
    nom: "Split squat (fente statique)", duree: 4, reps: 8, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 75, -20], dist: 430, el: 6 }, ombre: [0, -25, 90, 160],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "abdominaux"] },
    tempo: [[0, "Descendre tout droit · 2 s"], [0.45, "Genou arrière près du sol"], [0.55, "Pousser sur le talon avant"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "le buste plonge en avant : le dos travaille et le genou avant part loin devant.", zone: ["lombaires"],
      cles: [haut, P(0.45, 60, 16, 72, 28), P(0.55, 60, 16, 72, 28), { ...copie(haut), t: 0.95 }] }
  });
}
{ // Goblet squat : le squat capté (CMU), un haltère tenu à deux mains contre la poitrine
  const sq = EXERCICES["squat"];
  const goblet = cles => cles.map(k => {
    const n = copie(k), a = (n.racine.r[0] + n.colonne.lomb.flex + n.colonne.thorax.flex) * D, [, py, pz] = n.racine.p;
    n.bras = bras2({ ik: [15, py + 36 * Math.cos(a) + 2, pz + 36 * Math.sin(a) + 24], pole: [1, -1, 0.2], ...PRISE });
    return n;
  });
  E("goblet-squat", {
    ...copie(sq), recalageDe: "squat", nom: "Goblet squat (haltère contre la poitrine)", reps: 10, accessoires: [{ type: "haltere", main: "2" }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "abdominaux", "deltoides", "biceps"] },
    cles: goblet(sq.cles), erreur: { ...copie(sq.erreur), cles: goblet(sq.erreur.cles) }
  });
}

/* ---------- LOT 3 pour l'appli ---------- */
{ // Élévation latérale à la poulie basse, un bras : le câble part de la poulie placée de l'autre côté et passe devant le corps
  const el = EXERCICES["elevations-laterales"], APPUI = { fk: { flex: 8, abd: 28 }, coude: 35 };   // main droite posée vers la colonne
  const unBras = cles => cles.map(k => { const n = copie(k); n.bras.G.fk.flex = Math.max(n.bras.G.fk.flex, 22); n.bras.D = copie(APPUI); return n; });
  E("elevation-laterale-poulie", {
    ...copie(el), recalageDe: "elevations-laterales", nom: "Élévation latérale à la poulie basse (un bras)", vue: "3/4",
    camera: { cible: [0, 110, 0], dist: 460, el: 6 }, ombre: [-10, 0, 110, 80],
    accessoires: [{ type: "poulie", h: 18, p0: [-48, 0, 8] }, { type: "cable", de: [-44, 18, 12], main: "G", poignee: 10 }],
    cles: unBras(el.cles), erreur: { ...copie(el.erreur), cles: unBras(el.erreur.cles) }
  });
}
{ // Oiseau buste penché aux haltères : même buste que le rowing, les bras s'ouvrent sur les côtés, coudes légèrement fléchis
  const rb = EXERCICES["rowing-barre"].cles[0];
  const P = (t, flex, abd, coude = 18, cou = -20) => ({ t, racine: copie(rb.racine), colonne: col(0, 0, cou), jambes: copie(rb.jambes),
    bras: bras2({ fk: { flex, abd }, coude, prono: 90, ...PRISE }) });
  const bas = P(0, 48, 10), haut = P(0.4, 18, 80, 22);
  E("oiseau-halteres", {
    nom: "Oiseau buste penché aux haltères", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: "rowing-barre",
    camera: { cible: [0, 90, 5], dist: 440, el: 8 }, ombre: [0, 0, 100, 110], accessoires: HALTERES,
    muscles: { p: ["deltoides", "trapezes"], s: ["dorsaux", "lombaires", "ischios"] },
    tempo: [[0, "Ouvrir les bras sur les côtés · 1 s"], [0.4, "Serrer les omoplates"], [0.5, "Redescendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "le buste se redresse et donne de l'élan : les bras montent avec le dos au lieu des épaules.", zone: ["lombaires"],
      cles: [bas, { ...P(0.4, 25, 84, 30, -10), racine: { ...copie(rb.racine), r: [rb.racine.r[0] - 22, 0, 0] } }, { ...P(0.5, 25, 84, 30, -10), racine: { ...copie(rb.racine), r: [rb.racine.r[0] - 22, 0, 0] } }, { ...copie(bas), t: 0.95 }] }
  });
}
{ // Fente avant : la phase basse captée (CMU) de la fente arrière, déplacée pour que le pied arrière reste en place
  const fa = EXERCICES["fente-arriere"], k0 = fa.cles[0];
  const bas = fa.cles.filter(k => k.t < 0.5 && k.jambes.D.ik && k.jambes.D.ik[2] < -40);
  const t0 = bas[0].t, t1 = bas[bas.length - 1].t, dz = 3 - bas[0].jambes.D.ik[2];
  const capte = bas.map(k => { const n = copie(k); n.t = 0.3 + 0.42 * (k.t - t0) / (t1 - t0); n.racine.p[2] += dz; n.jambes.G.ik[2] += dz; n.jambes.D.ik[2] += dz; return n; });
  const debout = t => ({ ...copie(k0), t });
  const pas = t => { const n = debout(t); n.racine.p = [0, 95, 16]; n.racine.r = [3, 0, 0]; n.jambes.G = { ik: [13, 22, 40], pole: [0.2, 0, 1], pied: [-15, 10, 0] }; return n; };
  const penche = cles => cles.map(k => { const n = copie(k); n.racine.r[0] += 22; return n; });
  E("fente-avant", {
    nom: "Fente avant", duree: 4, reps: 8, affiche: 0.5, vue: "profil",
    camera: { cible: [0, 80, 25], dist: 440, el: 6 }, ombre: [0, 30, 90, 170],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "abdominaux"] },
    tempo: [[0, "Grand pas en avant"], [0.3, "Descendre le genou arrière"], [0.72, "Pousser sur le talon avant pour revenir"], [0.95, "Debout"]],
    cles: [debout(0), pas(0.15), ...capte, pas(0.85), debout(0.97)],
    erreur: { texte: "le buste plonge en avant à la réception : le dos encaisse et le genou avant part loin devant.", zone: ["lombaires"],
      cles: [debout(0), pas(0.15), ...penche(capte), pas(0.85), debout(0.97)] }
  });
}
{ // Montée sur banc aux haltères : le pied gauche reste sur la boîte, le droit monte puis redescend
  const BOITE = machine([{ b: [50, 44, 40], p: [0, 22, 36] }]);
  const G = { ik: [12, 52, 34], pole: [0.2, 0, 1], pied: PIED_PLAT(6) };
  const BAS = bras2({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE });
  const P = (t, y, z, pitch, D) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, -4), bras: copie(BAS), jambes: { G: copie(G), D } });
  const sol = { ik: [-12, 8, -8], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) }, monte = { ik: [-12, 40, -10], pole: [-0.2, 0, 1], pied: [20, -4, 0] },
    dessus = { ik: [-12, 52, 32], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) };
  const auDessus = { ik: [-12, 64, 12], pole: [-0.2, 0, 1], pied: [10, -4, 0] };
  const depart = P(0, 96, 2, 14, sol), haut = P(0.4, 139, 30, 0, dessus);
  E("step-up", {
    nom: "Montée sur banc aux haltères (step-up)", duree: 4, reps: 8, affiche: 0.25, vue: "profil",
    camera: { cible: [0, 100, 20], dist: 480, el: 6 }, ombre: [0, 20, 90, 120], accessoires: [BOITE, ...HALTERES],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "mollets", "avant-bras", "abdominaux"] },
    tempo: [[0, "Pousser sur le pied posé sur le banc · 1,5 s"], [0.4, "Debout sur le banc"], [0.55, "Redescendre en contrôlant · 2 s"]],
    // le pied droit passe au-dessus du bord de la boîte (au-dessus) au lieu de couper son coin
    cles: [depart, P(0.15, 116, 18, 9, monte), P(0.28, 132, 26, 3, auDessus), haut, { ...copie(haut), t: 0.55 }, P(0.66, 132, 26, 3, auDessus), P(0.8, 116, 18, 9, monte), { ...copie(depart), t: 0.95 }],
    erreur: { texte: "pousser avec la jambe restée au sol : c'est elle qui fait le travail, pas celle posée sur le banc.", zone: ["mollets"],
      cles: [depart, P(0.15, 120, 14, 20, { ik: [-12, 24, -6], pole: [-0.2, 0, 1], pied: [40, -4, 0] }), P(0.28, 132, 26, 3, auDessus), haut, { ...copie(haut), t: 0.55 }, P(0.66, 132, 26, 3, auDessus), P(0.8, 116, 18, 9, monte), { ...copie(depart), t: 0.95 }] }
  });
}
{ // Leg curl allongé : à plat ventre sur la machine, le boudin derrière les chevilles monte vers les fesses
  const MOLLET = ["genouG", "chevilleG", -11];
  const MACHINE = machine([{ b: [40, 7, 88], p: [0, 58, -6], m: "cuir" }, { b: [8, 54, 8], p: [0, 27, 30] }, { b: [8, 54, 8], p: [0, 27, -36] },
    { b: [60, 4, 30], p: [0, 2, 30] }, { b: [60, 4, 30], p: [0, 2, -36] }, { c: [1.6, 50], p: [0, 44, 40], r: [0, 0, 90], m: "acier" }]);
  const P = (t, g, hanches = 0, pitch = 90) => ({ t, racine: { p: [0, 72, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 18),
    bras: bras2({ ik: [22, 47, 40], pole: [1, 0, -0.3], ...PRISE }), jambes: jambes2({ fk: { flex: hanches, abd: 3 }, genou: g, cheville: 10 }) });
  E("leg-curl-allonge", {
    nom: "Leg curl allongé", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 70, -10], dist: 470, el: 14 }, ombre: [0, -10, 90, 200],
    accessoires: [MACHINE, machine([{ c: [5, 40], r: [0, 0, 90], m: "cuir" }], { suit: TIBIAS, perp: MOLLET })],
    muscles: { p: ["ischios"], s: ["mollets", "fessiers"] },
    tempo: [[0, "Ramener les talons vers les fesses · 1 s"], [0.4, "Tenir 1 s, hanches collées"], [0.5, "Redescendre en 2 s"]],
    cles: [P(0, 6), P(0.4, 115), P(0.5, 115), P(0.95, 6)],
    erreur: { texte: "les hanches décollent du banc pour finir le mouvement : le bas du dos se cambre.", zone: ["lombaires"],
      cles: [P(0, 6), P(0.4, 100, 14, 83), P(0.5, 100, 14, 83), P(0.95, 6)] }
  });
}
{ // Swing kettlebell : charnière de hanche, la kettlebell passe entre les cuisses puis monte à hauteur d'épaules
  const KB = machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main: "2" });
  const J = jambes2({ ik: [17, 8, 4], pole: [0.35, 0, 1], pied: PIED_PLAT(10) });
  const P = (t, y, z, pitch, hy, hz, lomb = 0) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(lomb, 0, -pitch * 0.25),
    bras: bras2({ ik: [5, hy, hz], pole: [0.3, -0.2, -1], ...PRISE }), jambes: J });
  const bas = P(0, 86, -16, 58, 52, -14), mi = P(0.22, 95, -6, 22, 92, 34), haut = P(0.45, 99, 0, -3, 140, 50);
  E("swing-kettlebell", {
    nom: "Swing kettlebell", duree: 1.8, reps: 15, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 95, 10], dist: 470, el: 6 }, ombre: [0, 0, 90, 110], accessoires: [KB],
    muscles: { p: ["fessiers", "ischios"], s: ["lombaires", "abdominaux", "deltoides", "avant-bras"] },
    tempo: [[0, "Pousser les hanches vers l'avant"], [0.45, "Bras tendus, la kettlebell flotte"], [0.55, "Laisser redescendre, hanches en arrière"]],
    cles: [bas, mi, haut, { ...copie(haut), t: 0.52 }, { ...copie(mi), t: 0.75 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "squatter au lieu de plier les hanches et lever avec les bras : les épaules tirent, les fessiers ne poussent pas.", zone: ["deltoides", "quadriceps"],
      cles: [P(0, 70, -10, 25, 40, 2, 10), P(0.22, 88, -4, 12, 100, 36), P(0.45, 97, 0, -6, 150, 40, -10), P(0.52, 97, 0, -6, 150, 40, -10), P(0.75, 88, -4, 12, 100, 36), P(0.95, 70, -10, 25, 40, 2, 10)] }
  });
}

/* ---------- LOT 4 pour l'appli ---------- */
{
  const KETTLE = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  const bras = (cles, f) => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras?.[c]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1, n); return n; });
  const jambes = (cles, f) => cles && cles.map(k => { const n = copie(k); n.jambes = f(n.jambes, n); return n; });
  const variante = (id, base, def, f = b => b, fj = null) => {
    const b = EXERCICES[base], e = b.erreur, g = c => { const r = bras(c, f); return fj ? jambes(r, fj) : r; };
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: g(b.cles), clesFemme: g(b.clesFemme),
      erreur: e && { ...copie(e), cles: g(e.cles), clesFemme: g(e.clesFemme) } });
    if (!EXERCICES[id].clesFemme) delete EXERCICES[id].clesFemme;
    if (e && !e.clesFemme) delete EXERCICES[id].erreur.clesFemme;
  };
  // Pont fessier à la barre : la barre posée sur les hanches, tenue des deux mains (comme le hip thrust)
  variante("pont-fessier-barre", "pont-fessier", { nom: "Pont fessier à la barre", accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "barre-olympique", main: "2" }],
    muscles: { p: ["fessiers"], s: ["ischios", "lombaires", "abdominaux", "avant-bras"] } },
    (b, s, n) => ({ ik: [30 * s, n.racine.p[1] + 17, n.racine.p[2] + 6], pole: [0.5 * s, 1, 0], ...PRISE }));
  // Hip thrust sur une jambe : la droite tendue dans le prolongement de la cuisse
  variante("hip-thrust-une-jambe", "hip-thrust", { nom: "Hip thrust sur une jambe à la barre", muscles: { p: ["fessiers"], s: ["ischios", "quadriceps", "abdominaux", "flechisseurs"] } },
    b => b, (j, n) => ({ G: j.G, D: { ik: [-14, n.racine.p[1] + 8, n.racine.p[2] + 86], pole: [0, 1, 0], pied: [-15, 0, 0] } }));
  // Kettlebell : soulevé de terre (charnière de hanche), rowing un bras, goblet squat tenu par la poignée
  variante("souleve-terre-kettlebell", "souleve-roumain", { nom: "Soulevé de terre à la kettlebell", reps: 10, accessoires: [KETTLE("2")] },
    (b, s) => ({ ...b, ...PRISE, ik: [6 * s, b.ik[1] + 2, b.ik[2] + 15] }));   // assez devant pour que la kettlebell passe devant les cuisses
  variante("rowing-kettlebell", "rowing-haltere", { nom: "Rowing kettlebell à un bras", accessoires: [EXERCICES["rowing-haltere"].accessoires[0], KETTLE("G")] });
  variante("goblet-squat-kettlebell", "goblet-squat", { nom: "Goblet squat à la kettlebell", accessoires: [KETTLE("2")] },
    (b, s) => ({ ...b, ik: [6 * s, b.ik[1] - 9, b.ik[2] + 8] }));   // tenue plus loin et plus bas : la cloche pend devant la poitrine, sous le menton
  // Dips entre deux chaises : une main sur chaque chaise, de part et d'autre des hanches
  variante("dips-chaises", "dips", { nom: "Dips entre deux chaises", accessoires: [{ type: "chaise", p0: [44, 0, -2], ry: -90 }, { type: "chaise", p0: [-44, 0, -2], ry: 90 }] },
    (b, s) => ({ ...b, ik: [31 * s, b.ik[1] + 4, -2] }));
  // Fente croisée (curtsey) : la jambe qui recule passe derrière l'autre
  const croise = (j) => { const o = copie(j); for (const c of ["G", "D"]) { const m = o[c]; if (m.ik && m.ik[2] < -20) m.ik[0] = (c === "D" ? 1 : -1) * 9; } return o; };
  variante("fente-croisee", "fente-arriere", { nom: "Fente croisée (curtsey)", muscles: { p: ["fessiers", "quadriceps"], s: ["adducteurs", "ischios", "mollets", "abdominaux"] } }, b => b, croise);
}
{ // L-sit au sol : mains à plat près des hanches, bassin décollé, jambes tendues à l'horizontale
  const MAINS = bras2({ ik: [21, 5, 2], pole: [0, 0, -1], main: MAIN_SOL });
  const P = (t, y, flex, cou = -6) => ({ t, racine: { p: [0, y, 0], r: [-4, 0, 0] }, colonne: col(8, 6, cou), bras: MAINS,
    jambes: jambes2({ fk: { flex, abd: 3 }, genou: 2, cheville: 30 }) });
  const assis = P(0, 13, 86), tenu = P(0.25, 19, 90);
  E("l-sit", {
    nom: "L-sit au sol", duree: 6, reps: 3, affiche: 0.5, vue: "profil",
    camera: { cible: [0, 35, 20], dist: 360, el: 8 }, ombre: [0, 20, 70, 130], accessoires: [{ type: "tapis", p0: [0, 0, 20] }],
    muscles: { p: ["abdominaux", "flechisseurs", "triceps"], s: ["quadriceps", "deltoides", "dorsaux"] },
    tempo: [[0, "Pousser dans les mains, décoller les fesses"], [0.25, "Tenir · jambes tendues"], [0.8, "Reposer doucement"]],
    cles: [assis, tenu, { ...copie(tenu), t: 0.8 }, { ...copie(assis), t: 0.95 }],
    erreur: { texte: "les genoux plient et les épaules remontent vers les oreilles : les bras ne poussent plus.", zone: ["trapezes"],
      cles: [assis, { ...P(0.25, 17, 80, 4), jambes: jambes2({ fk: { flex: 115, abd: 3 }, genou: 45, cheville: 20 }) }, { ...P(0.8, 17, 80, 4), jambes: jambes2({ fk: { flex: 115, abd: 3 }, genou: 45, cheville: 20 }) }, { ...copie(assis), t: 0.95 }] }
  });
}
{ // Étirement des fléchisseurs de hanche, un genou au sol : le bassin avance doucement
  const brasH = z => bras2({ ik: [19, 64, z + 2], pole: [1, 0, -0.6] });     // mains sur les hanches
  const avant = { ik: [13, 8, 10], pole: [0.2, 0, 1], pied: PIED_PLAT(10) }, genou = { ik: [-13, 7, -58], pole: [0, -1, 0.3], pied: [-30, -4, 0] };
  const P = (t, z, pitch = 0) => ({ t, racine: { p: [0, 58, z], r: [pitch, 0, 0] }, colonne: col(-4, 2, 0), bras: brasH(z), jambes: { G: avant, D: genou } });
  const recule = P(0, -26, 2), avance = P(0.4, -16, -4);
  E("etirement-flechisseurs", {
    nom: "Étirement des fléchisseurs de hanche (un genou au sol)", duree: 6, reps: 4, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 55, -20], dist: 420, el: 6 }, ombre: [0, -25, 90, 160], accessoires: [{ type: "tapis", p0: [0, 0, -25] }],
    muscles: { p: ["flechisseurs"], s: ["quadriceps", "fessiers"] },
    tempo: [[0, "Serrer la fesse du genou au sol"], [0.4, "Avancer le bassin · tenir"], [0.75, "Revenir doucement"]],
    cles: [recule, avance, { ...copie(avance), t: 0.75 }, { ...copie(recule), t: 0.95 }],
    erreur: { texte: "le bas du dos se creuse au lieu d'avancer le bassin : l'étirement part dans les lombaires.", zone: ["lombaires"],
      cles: [recule, { ...P(0.4, -20, 8), colonne: col(-24, -8, -6) }, { ...P(0.75, -20, 8), colonne: col(-24, -8, -6) }, { ...copie(recule), t: 0.95 }] }
  });
}

/* ---------- LOT 5 pour l'appli : grands classiques de musculation ---------- */
{
  const bras = (cles, f) => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras?.[c]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1, n); return n; });
  const variante = (id, base, def, f = b => b) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: bras(b.cles, f), clesFemme: bras(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: bras(e.cles, f), clesFemme: bras(e.clesFemme, f) } });
    if (!EXERCICES[id].clesFemme) delete EXERCICES[id].clesFemme;
    if (e && !e.clesFemme) delete EXERCICES[id].erreur.clesFemme;
  };
  variante("developpe-couche-serre", "developpe-couche", { nom: "Développé couché prise serrée", muscles: { p: ["triceps", "pectoraux"], s: ["deltoides", "avant-bras"] } },
    (b, s) => ({ ...b, ik: [15 * s, b.ik[1], b.ik[2]], pole: [0.5 * s, -1, 0.6] }));     // mains à la largeur des épaules, coudes le long du corps
  variante("developpe-incline-barre", "developpe-incline", { nom: "Développé incliné à la barre", accessoires: [EXERCICES["developpe-incline"].accessoires[0], { type: "barre-olympique", main: "2" }] },
    (b, s) => ({ ...b, ik: [28 * s, b.ik[1], b.ik[2]] }));
  // Good morning : la charnière du roumain, barre sur les trapèzes (bras du squat barre), nuque neutre
  const sq = EXERCICES["squat-barre"].cles[0].bras;
  variante("good-morning", "souleve-roumain", { nom: "Good morning à la barre", reps: 10, accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["ischios", "lombaires"], s: ["fessiers", "abdominaux", "trapezes"] } }, (b, s) => copie(s > 0 ? sq.G : sq.D));
  for (const o of [EXERCICES["good-morning"], EXERCICES["good-morning"].erreur]) for (const k of o.cles) if (k.colonne?.cou) k.colonne.cou.flex = Math.max(k.colonne.cou.flex || 0, -4);
  // Front squat : le squat capté, barre posée sur l'avant des épaules, coudes hauts
  const AVANT_EP = bras2({ fk: { flex: 92, abd: 22 }, coude: 150, ...PRISE });
  variante("front-squat", "squat", { nom: "Front squat (barre devant)", reps: 8, accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["abdominaux", "adducteurs", "lombaires", "trapezes"] } }, (b, s) => copie(s > 0 ? AVANT_EP.G : AVANT_EP.D));
}
{ // Rowing debout (tirage menton) : la barre monte le long du corps jusqu'au bas de la poitrine, coudes plus hauts que les mains
  const P = (t, y, z, lomb = 0) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, 0, 0), bras: bras2({ ik: [12, y, z], pole: [1, 1, -0.3], ...PRISE }), jambes: DEBOUT });
  const bas = P(0, 86, 17), haut = P(0.4, 132, 17);
  E("rowing-debout", {
    nom: "Rowing debout à la barre (tirage menton)", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 115, 0], dist: 420, el: 6 }, ombre: [0, 0, 80, 80], accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["deltoides", "trapezes"], s: ["biceps", "avant-bras"] },
    tempo: [[0, "Monter la barre le long du corps · 1 s"], [0.4, "Coudes à hauteur d'épaules"], [0.5, "Redescendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "monter la barre jusqu'au menton en se cambrant : les épaules se coincent et le bas du dos compense.", zone: ["lombaires", "trapezes"],
      cles: [bas, P(0.4, 150, 14, -16), P(0.5, 150, 14, -16), { ...copie(bas), t: 0.95 }] }
  });
}
{ // Allongé sur le banc plat : barre au front (skull crusher) et pull-over à l'haltère
  const dc = EXERCICES["developpe-couche"], k0 = dc.cles[0];
  const L = (t, x, y, z, pole) => ({ t, racine: copie(k0.racine), colonne: copie(k0.colonne), jambes: copie(k0.jambes), bras: bras2({ ik: [x, y, z], pole, ...PRISE }) });
  const coudes = [0.2, 1, 0.3];               // coudes pointés vers le plafond
  const hautF = L(0, 12, 112, -38, coudes), basF = L(0.45, 12, 82, -62, coudes);
  E("barre-front", {
    nom: "Barre au front (skull crusher)", duree: 3.5, reps: 10, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 75, -20], dist: 430, el: 18 }, ombre: [0, -15, 90, 200], accessoires: [dc.accessoires[0], { type: "barre-olympique", main: "2" }],
    muscles: { p: ["triceps"], s: ["avant-bras", "deltoides"] },
    tempo: [[0, "Plier les coudes · 2 s, la barre vient au-dessus du front"], [0.45, "Coudes fixes"], [0.55, "Tendre les bras · 1 s"]],
    cles: [hautF, basF, { ...copie(basF), t: 0.55 }, { ...copie(hautF), t: 0.95 }],
    erreur: { texte: "les coudes s'écartent et partent vers la tête : les épaules prennent le relais des triceps.", zone: ["deltoides"],
      cles: [hautF, L(0.45, 16, 86, -72, [1, 0.6, -0.4]), L(0.55, 16, 86, -72, [1, 0.6, -0.4]), { ...copie(hautF), t: 0.95 }] }
  });
  const hautP = L(0, 12, 112, -36, [1, 0, 0]), basP = L(0.45, 12, 76, -98, [1, -0.2, 0]);
  E("pullover-haltere", {
    nom: "Pull-over à l'haltère", duree: 4, reps: 12, affiche: 0.45, vue: "3/4",
    camera: { cible: [0, 75, -30], dist: 450, el: 18 }, ombre: [0, -25, 90, 220], accessoires: [dc.accessoires[0], { type: "haltere", main: "2" }],
    muscles: { p: ["dorsaux", "pectoraux"], s: ["triceps", "abdominaux", "deltoides"] },
    tempo: [[0, "Descendre derrière la tête · 2 s, bras presque tendus"], [0.45, "Étirement"], [0.55, "Ramener au-dessus de la poitrine"]],
    cles: [hautP, basP, { ...copie(basP), t: 0.55 }, { ...copie(hautP), t: 0.95 }],
    erreur: { texte: "le bas du dos se creuse quand l'haltère passe derrière la tête : les côtes s'ouvrent au lieu des épaules.", zone: ["lombaires"],
      cles: [hautP, { ...L(0.45, 12, 72, -106, [1, -0.2, 0]), colonne: col(-6, -6, 10) }, { ...L(0.55, 12, 72, -106, [1, -0.2, 0]), colonne: col(-6, -6, 10) }, { ...copie(hautP), t: 0.95 }] }
  });
}
{ // Crunch au sol : genoux pliés, les épaules décollent en enroulant le haut du dos, bras tendus vers les genoux
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const P = (t, lomb, thorax, cou, flex = 25) => ({ t, racine: copie(k0.racine), colonne: col(lomb, thorax, cou), jambes: copie(k0.jambes), bras: bras2({ fk: { flex, abd: 10 }, coude: 8 }) });
  const bas = P(0, 0, 0, 0, 20), haut = P(0.4, 8, 32, 12, 45);
  E("crunch", {
    nom: "Crunch au sol", duree: 3, reps: 15, affiche: 0.4, vue: "profil", recalageDe: "pont-fessier",
    camera: { cible: [0, 25, 5], dist: 300, el: 10 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux"], s: ["obliques"] },
    tempo: [[0, "Enrouler le haut du dos · 1 s"], [0.4, "Serrer les abdos"], [0.5, "Redescendre en 2 s"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "tirer sur la nuque pour monter : le cou se plie et les abdominaux travaillent peu.", zone: ["trapezes"],
      cles: [bas, P(0.4, 2, 16, 40, 30), P(0.5, 2, 16, 40, 30), { ...copie(bas), t: 0.95 }] }
  });
}
{ // Extension des triceps à la nuque : un haltère à deux mains, bras à la verticale, seuls les avant-bras bougent
  const P = (t, coude, flex = 168, lomb = 0) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, lomb * 0.5, 4),
    bras: bras2({ fk: { flex, abd: 9 }, coude, ...PRISE }), jambes: DEBOUT });
  const haut = P(0, 8), bas = P(0.45, 125);
  E("extension-triceps-nuque", {
    nom: "Extension des triceps à la nuque (haltère)", duree: 3.5, reps: 12, affiche: 0.4, vue: "3/4",
    camera: { cible: [0, 135, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 70], accessoires: [{ type: "haltere", main: "2" }],
    muscles: { p: ["triceps"], s: ["deltoides", "abdominaux"] },
    tempo: [[0, "Descendre l'haltère derrière la tête · 2 s"], [0.45, "Coudes vers le plafond"], [0.55, "Tendre les bras · 1 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "les coudes s'écartent et le dos se cambre : les épaules et les lombaires aident.", zone: ["lombaires", "deltoides"],
      cles: [haut, { ...P(0.45, 115, 150, -14), bras: bras2({ fk: { flex: 150, abd: 30 }, coude: 115, ...PRISE }) }, { ...P(0.55, 115, 150, -14), bras: bras2({ fk: { flex: 150, abd: 30 }, coude: 115, ...PRISE }) }, { ...copie(haut), t: 0.95 }] }
  });
}

/* ---------- LOT 6 pour l'appli ---------- */
{
  const bras = (cles, f) => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras?.[c]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1, n); return n; });
  const corps = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const variante = (id, base, def, f = b => b, fk = null) => {
    const b = EXERCICES[base], e = b.erreur, g = c => { const r = bras(c, f); return fk ? corps(r, fk) : r; };
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: g(b.cles), clesFemme: g(b.clesFemme),
      erreur: e && { ...copie(e), cles: g(e.cles), clesFemme: g(e.clesFemme) } });
    if (!EXERCICES[id].clesFemme) delete EXERCICES[id].clesFemme;
    if (e && !EXERCICES[id].erreur.clesFemme) delete EXERCICES[id].erreur.clesFemme;
  };
  // Élévation frontale : le geste des élévations latérales, mais les bras montent devant
  variante("elevation-frontale", "elevations-laterales", { nom: "Élévation frontale aux haltères", vue: "3/4", muscles: { p: ["deltoides"], s: ["pectoraux", "trapezes"] } },
    b => { const n = { ...b, fk: { flex: b.fk.abd + 2, abd: 8 } }; delete n.prono; return n; });
  variante("tirage-vertical-serre", "tirage-vertical", { nom: "Tirage vertical prise serrée neutre" }, (b, s) => ({ ...b, ik: [9 * s, b.ik[1], b.ik[2]] }));
  // Développé épaules assis : bras du développé militaire, assis sur un banc à dossier droit
  const ASSIS_J = jambes2({ ik: [17, 8, 50], pole: [0.3, 0, 1], pied: PIED_PLAT(8) });
  variante("developpe-epaules-assis", "developpe-militaire", { nom: "Développé épaules assis aux haltères", recalageDe: "developpe-epaules-assis",
    camera: { cible: [0, 95, 5], dist: 430, el: 6 }, ombre: [0, 5, 80, 110], accessoires: [{ type: "banc", dossier: 82, ry: 0, p0: [0, 0, 2] }, ...HALTERES] },
    b => ({ ...b, ik: [b.ik[0], b.ik[1] - 45, b.ik[2]] }), n => { n.racine.p = [0, 54, 6]; n.racine.r = [-4, 0, 0]; n.jambes = copie(ASSIS_J);
      n.colonne.lomb.flex = Math.max(n.colonne.lomb.flex, 0); n.colonne.thorax.flex = Math.max(n.colonne.thorax.flex, 0); });   // assis contre le dossier : pas de cambrure possible
  EXERCICES["developpe-epaules-assis"].erreur.texte = "les haltères partent devant le visage et les coudes avancent : l'avant de l'épaule prend toute la charge.";
  EXERCICES["developpe-epaules-assis"].erreur.zone = ["deltoides"];
  // Squat sumo : pieds larges et ouverts, le reste du squat capté
  variante("squat-sumo", "squat", { nom: "Squat sumo", recalageDe: "squat-sumo", muscles: { p: ["adducteurs", "fessiers", "quadriceps"], s: ["ischios", "lombaires", "abdominaux"] } },
    b => b, n => { const G = { ...n.jambes.G, ik: [27, n.jambes.G.ik[1], n.jambes.G.ik[2]], pole: [0.9, 0, 1], pied: [n.jambes.G.pied?.[0] || 0, 38, 0] }; n.jambes = { G, D: miroir(G) }; n.racine.p[1] -= 2; });   // pieds écartés : le bassin descend un peu
}
{ // Squat sauté : la descente du squat, puis une impulsion qui décolle les pieds du sol
  const sq = EXERCICES["squat"].cles, debout = sq[0], bas = sq.reduce((a, k) => (k.racine.p[1] < a.racine.p[1] ? k : a));
  const K = (k, t) => ({ ...copie(k), t });
  const envol = { ...copie(debout), t: 0.55, racine: { p: [0, 113, 1], r: [-2, 0, 0] }, bras: bras2({ fk: { flex: 150, abd: 10 }, coude: 10 }),
    jambes: jambes2({ fk: { flex: 2, abd: 3 }, genou: 6, cheville: 35 }) };
  const pointes = t => ({ ...copie(debout), t, racine: { p: [0, 105, 1], r: [0, 0, 0] }, bras: bras2({ fk: { flex: 120, abd: 10 }, coude: 10 }),
    jambes: jambes2({ ik: [13, 17, 4], pole: [0.3, 0, 1], pied: [35, 14, 0] }) });   // impulsion et réception sur la pointe des pieds
  const reception = { ...K(bas, 0.75), racine: { ...copie(bas.racine), p: [bas.racine.p[0], bas.racine.p[1] + 14, bas.racine.p[2] * 0.6] } };
  E("squat-saute", {
    nom: "Squat sauté", duree: 2, reps: 10, affiche: 0.55, vue: "3/4",
    camera: { cible: [0, 90, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80],
    muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios", "abdominaux"] },
    tempo: [[0, "Descendre"], [0.35, "Pousser fort dans le sol"], [0.55, "En l'air, corps gainé"], [0.75, "Réception genoux souples"]],
    cles: [K(debout, 0), K(bas, 0.35), pointes(0.46), envol, pointes(0.64), reception, K(debout, 0.95)],
    erreur: { texte: "se réceptionner jambes tendues : le choc remonte dans les genoux et le dos.", zone: ["quadriceps", "lombaires"],
      cles: [K(debout, 0), K(bas, 0.35), pointes(0.46), envol, pointes(0.64), K(debout, 0.75), K(debout, 0.95)] }
  });
}
{ // Rotation russe : assis buste en arrière, pieds au sol, les mains jointes passent d'un côté à l'autre
  const P = (t, rot) => ({ t, racine: { p: [0, 13, 0], r: [-32, 0, 0] }, colonne: col(10, 8, 6, rot),
    bras: bras2({ fk: { flex: 55, abd: -32 }, coude: 82, doigts: 70, phal: 80, pouce: 60 }), jambes: jambes2({ ik: [12, 8, 46], pole: [0.2, 1, 0.2], pied: PIED_PLAT(6) }) });
  E("russian-twist", {
    nom: "Rotation russe (russian twist)", duree: 3, reps: 10, affiche: 0.2, vue: "3/4",
    camera: { cible: [0, 35, 15], dist: 360, el: 12 }, ombre: [0, 15, 70, 120], accessoires: [{ type: "tapis", p0: [0, 0, 10] }],
    muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs", "lombaires"] },
    tempo: [[0, "Tourner les épaules vers la gauche"], [0.5, "Puis vers la droite, dos droit"]],
    cles: [P(0, 0), P(0.22, 40), P(0.3, 40), P(0.5, 0), P(0.72, -40), P(0.8, -40)],
    erreur: { texte: "le dos s'arrondit et seuls les bras bougent : les obliques ne tournent pas le buste.", zone: ["lombaires"],
      cles: [{ ...P(0, 0), colonne: col(30, 24, 18, 0) }, { ...P(0.22, 8), colonne: col(30, 24, 18, 8), bras: bras2({ fk: { flex: 62, abd: 30 }, coude: 55 }) },
        { ...P(0.5, 0), colonne: col(30, 24, 18, 0) }, { ...P(0.72, -8), colonne: col(30, 24, 18, -8), bras: bras2({ fk: { flex: 62, abd: -10 }, coude: 55 }) }] }
  });
}
{ // Donkey kick à quatre pattes : le genou droit plié à 90° pousse le talon vers le plafond
  const k0 = EXERCICES["bird-dog"].cles[0];
  const P = (t, D, lomb = 0) => ({ ...copie(k0), t, colonne: col(lomb, 0, -12), jambes: { G: copie(k0.jambes.G), D } });
  const haut = { fk: { flex: -12, abd: 2 }, genou: 92, cheville: 5 };
  E("donkey-kick", {
    nom: "Donkey kick (à quatre pattes)", duree: 3, reps: 12, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 50, 0], dist: 380, el: 12 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers"], s: ["ischios", "lombaires", "abdominaux"] },
    tempo: [[0, "Pousser le talon vers le plafond · 1 s"], [0.4, "Serrer la fesse"], [0.5, "Revenir sans poser le genou"]],
    cles: [P(0, copie(k0.jambes.D)), P(0.4, haut), P(0.5, haut), P(0.95, copie(k0.jambes.D))],
    erreur: { texte: "le bas du dos se creuse pour monter plus haut : ce sont les lombaires qui travaillent.", zone: ["lombaires"],
      cles: [P(0, copie(k0.jambes.D)), P(0.4, { ...haut, fk: { flex: -30, abd: 2 } }, -22), P(0.5, { ...haut, fk: { flex: -30, abd: 2 } }, -22), P(0.95, copie(k0.jambes.D))] }
  });
}

/* ---------- LOT 7 pour l'appli ---------- */
{
  const bras = (cles, f) => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras?.[c]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1, n); return n; });
  const variante = (id, base, def, f = b => b) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: bras(b.cles, f), erreur: e && { ...copie(e), cles: bras(e.cles, f) } });
    delete EXERCICES[id].clesFemme; if (EXERCICES[id].erreur) delete EXERCICES[id].erreur.clesFemme;
  };
  variante("pompe-large", "pompe", { nom: "Pompe mains larges", muscles: { p: ["pectoraux"], s: ["triceps", "deltoides", "abdominaux"] } },
    (b, s) => ({ ...b, ik: [38 * s, b.ik[1], b.ik[2]], pole: [b.pole[0] * 1.6, b.pole[1], b.pole[2]] }));
  variante("curl-inverse", "curl-barre", { nom: "Curl inversé à la barre (prise en pronation)", muscles: { p: ["avant-bras", "biceps"], s: ["deltoides"] } },
    b => ({ ...b, prono: 180 }));                                     // paumes vers le bas tout le long
}
{ // Crunch inversé : allongé, genoux pliés au-dessus des hanches ; le bassin s'enroule et décolle un peu
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const P = (t, flex, lomb = 0) => ({ t, racine: copie(k0.racine), colonne: col(lomb, 0, 0), bras: copie(k0.bras), jambes: jambes2({ fk: { flex, abd: 4 }, genou: 98, cheville: 10 }) });
  const bas = P(0, 82), haut = P(0.4, 112, 0);
  E("crunch-inverse", {
    nom: "Crunch inversé", duree: 3, reps: 15, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 25, 5], dist: 320, el: 10 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux"], s: ["flechisseurs", "obliques"] },
    tempo: [[0, "Ramener les genoux vers la poitrine · 1 s"], [0.4, "Le bassin décolle à peine"], [0.5, "Redescendre en 2 s, sans poser les pieds"]],
    cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "balancer les jambes avec élan : ce sont les fléchisseurs de hanche qui travaillent, pas les abdominaux.", zone: ["flechisseurs"],
      cles: [P(0, 60), P(0.4, 110, 2), P(0.5, 110, 2), P(0.95, 60)] }
  });
}
{ // Kickback triceps aux haltères : buste penché, bras collé le long du buste, seul l'avant-bras se tend vers l'arrière
  const rb = EXERCICES["rowing-barre"].cles[0];
  const P = (t, coude, flex = -12) => ({ t, racine: { ...copie(rb.racine), r: [60, 0, 0] }, colonne: col(0, 0, -24), jambes: copie(rb.jambes),
    bras: bras2({ fk: { flex, abd: 7 }, coude, prono: 90, ...PRISE }) });
  const plie = P(0, 95, -24), tendu = P(0.4, 5, -26);
  E("kickback-triceps", {
    nom: "Kickback triceps aux haltères", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "kickback-triceps",
    camera: { cible: [0, 90, 0], dist: 430, el: 8 }, ombre: [0, 0, 90, 110], accessoires: HALTERES,
    muscles: { p: ["triceps"], s: ["deltoides", "lombaires"] },
    tempo: [[0, "Tendre le bras vers l'arrière · 1 s"], [0.4, "Serrer le triceps"], [0.5, "Revenir à 90° en 2 s"]],
    cles: [plie, tendu, { ...copie(tendu), t: 0.5 }, { ...copie(plie), t: 0.95 }],
    erreur: { texte: "le coude descend et le bras se balance : l'épaule fait le mouvement à la place du triceps.", zone: ["deltoides"],
      cles: [P(0, 95, 25), P(0.4, 20, -30), P(0.5, 20, -30), P(0.95, 95, 25)] }
  });
}
{ // Fente latérale : la jambe gauche part sur le côté, la hanche recule et descend, la jambe droite reste tendue
  const BR = bras2({ fk: { flex: 70, abd: 8 }, coude: 20 });
  const P = (t, x, y, z, pitch, G, D = { ik: [-22, 8, 3], pole: [-0.2, 0, 1], pied: PIED_PLAT(-8) }) => ({ t, racine: { p: [x, y, z], r: [pitch, 0, 0] }, colonne: col(4, 4, -6), bras: BR, jambes: { G, D } });
  const pose = { ik: [72, 8, 4], pole: [0.4, 0, 1], pied: PIED_PLAT(18) }, vol = { ik: [45, 20, 5], pole: [0.4, 0, 1], pied: [10, 12, 0] }, rest = { ik: [18, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(8) };
  const debout = P(0, -2, 98, 0, 0, rest), bas = P(0.45, 40, 70, -10, 25, pose);
  E("fente-laterale", {
    nom: "Fente latérale", duree: 4, reps: 8, affiche: 0.45, vue: "face",
    camera: { cible: [25, 80, 0], dist: 500, el: 8 }, ombre: [28, 0, 150, 80],
    muscles: { p: ["quadriceps", "fessiers", "adducteurs"], s: ["ischios", "mollets", "abdominaux"] },
    tempo: [[0, "Grand pas sur le côté"], [0.45, "Hanche en arrière, genou au-dessus du pied"], [0.55, "Pousser pour revenir"]],
    cles: [debout, P(0.2, 14, 95, -2, 8, vol), bas, { ...copie(bas), t: 0.55 }, P(0.8, 14, 95, -2, 8, vol), { ...copie(debout), t: 0.95 }],
    erreur: { texte: "le genou rentre vers l'intérieur et le buste reste droit : le genou encaisse au lieu de la hanche.", zone: ["adducteurs"],
      cles: [debout, P(0.2, 14, 95, -2, 8, vol), P(0.45, 40, 68, -4, 6, { ...pose, pole: [-0.4, 0, 1] }), P(0.55, 40, 68, -4, 6, { ...pose, pole: [-0.4, 0, 1] }), P(0.8, 14, 95, -2, 8, vol), { ...copie(debout), t: 0.95 }] }
  });
}

/* ---------- LOT 8 pour l'appli : étirements (postures tenues : on entre, on tient, on revient) ---------- */
const TENIR = [[0, "Entrer doucement dans la posture"], [0.25, "Tenir 20 à 30 s, respirer lentement"], [0.8, "Revenir sans à-coup"]];
const tenue = (neutre, etire, autres = {}) => ({ duree: 8, reps: 2, affiche: 0.5, tempo: TENIR, ...autres,
  cles: [{ ...copie(neutre), t: 0 }, { ...copie(etire), t: 0.25 }, { ...copie(etire), t: 0.8 }, { ...copie(neutre), t: 0.95 }] });
const BRAS_BAS = bras2({ fk: { flex: 4, abd: 8 }, coude: 8 });
{ // Quadriceps debout : la main droite ramène le talon droit vers la fesse, genoux serrés
  const P = (talon, flex = 0, lomb = 0) => ({ racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, 0, 0),
    bras: talon ? { G: { fk: { flex: 75, abd: 25 }, coude: 10 }, D: { ik: [-12, 84, -24], pole: [-0.3, 0, -1], ...PRISE } } : copie(BRAS_BAS),
    jambes: talon ? { G: copie(DEBOUT.G), D: { fk: { flex, abd: 1 }, genou: 148, cheville: 30 } } : copie(DEBOUT) });
  E("etirement-quadriceps", { nom: "Étirement des quadriceps debout", vue: "profil", camera: { cible: [0, 95, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 70],
    muscles: { p: ["quadriceps"], s: ["flechisseurs"] }, ...tenue(P(false), P(true, -4)),
    erreur: { texte: "le genou part vers l'avant et le dos se creuse : l'étirement du quadriceps disparaît.", zone: ["lombaires"], ...tenue(P(false), P(true, 30, -14)) } });
}
{ // Ischio-jambiers assis, une jambe : jambe gauche tendue, plante du pied droit contre la cuisse gauche, buste penché depuis les hanches
  const P = (pitch, lomb, bras) => ({ racine: { p: [0, 12, 0], r: [-8 + pitch, 0, 0] }, colonne: col(lomb, lomb * 0.8, 6),
    bras: bras2({ ik: [10, bras ? 15 : 20, bras || 22], pole: [1, -1, 0] }),   // mains posées sur le tibia de la jambe tendue
    jambes: { G: { fk: { flex: 85 + pitch, abd: 4 }, genou: 0, cheville: -5 }, D: { ik: [2, 7, 32], pole: [-1, 0.2, 0.3], pied: [10, 50, 30] } } });   // cheville contre l'intérieur de la cuisse gauche, genou vers la droite
  E("etirement-ischios-assis", { nom: "Étirement des ischio-jambiers assis (une jambe)", vue: "profil", camera: { cible: [0, 30, 25], dist: 380, el: 10 },
    ombre: [0, 25, 70, 140], accessoires: [{ type: "tapis", p0: [0, 0, 25] }],
    muscles: { p: ["ischios"], s: ["mollets", "lombaires"] }, ...tenue(P(0, 0, 0), P(32, 10, 50)),
    erreur: { texte: "le dos s'enroule pour aller chercher le pied : ce sont les lombaires qui tirent, pas les ischios.", zone: ["lombaires"], ...tenue(P(0, 0, 0), P(10, 34, 44)) } });
}
{ // Mollet contre un mur : mains au mur, jambe arrière tendue talon au sol, genou avant plié
  const P = (z, pitch, kz) => ({ racine: { p: [0, 92, z], r: [pitch, 0, 0] }, colonne: col(0, 0, -6),
    bras: bras2({ ik: [22, 132, 44], pole: [0.4, -1, -0.4], ...PRISE, doigts: 10, phal: 10, pouce: 20 }),
    jambes: { G: { ik: [12, 8, kz], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: { ik: [-12, 8, -38], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) } } });
  E("etirement-mollet-mur", { nom: "Étirement du mollet contre un mur", vue: "profil", camera: { cible: [0, 90, 10], dist: 470, el: 6 }, ombre: [0, 0, 80, 120],
    accessoires: [{ type: "mur", p0: [0, 0, 58], l: 120, h: 180 }], recalageDe: "etirement-mollet-mur",
    muscles: { p: ["mollets"], s: ["ischios"] }, ...tenue(P(0, 12, 22), P(10, 22, 26)),
    erreur: { texte: "le talon arrière décolle : le mollet n'est plus étiré.", zone: ["mollets"],
      ...tenue(P(0, 12, 22), { ...P(10, 22, 26), jambes: { G: { ik: [12, 8, 26], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: { ik: [-12, 16, -34], pole: [-0.2, 0, 1], pied: [35, -6, 0] } } }) } });
}
{ // Pectoraux : mains jointes dans le dos, on ouvre la poitrine en levant légèrement les mains vers l'arrière
  const P = (y, z, thorax, cou = 0) => ({ racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, thorax, cou),
    bras: bras2({ ik: [5, y, z], pole: [1, 0, -0.3], ...PRISE }), jambes: copie(DEBOUT) });
  E("etirement-pectoraux", { nom: "Étirement des pectoraux (mains jointes dans le dos)", vue: "3/4", camera: { cible: [0, 115, 0], dist: 420, el: 6 }, ombre: [0, 0, 70, 70],
    muscles: { p: ["pectoraux", "deltoides"], s: ["biceps"] }, ...tenue(P(84, -16, 0), P(92, -30, -8, -4)),
    erreur: { texte: "le buste se penche en avant pour monter les mains : la poitrine se ferme au lieu de s'ouvrir.", zone: ["lombaires"],
      ...tenue(P(84, -16, 0), { ...P(102, -34, 14, 10), racine: { p: [0, 99, 0], r: [22, 0, 0] } }) } });
}
{ // Triceps au-dessus de la tête : main droite derrière la nuque, la main gauche pousse doucement le coude droit
  const P = (etire, lomb = 0) => ({ racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(lomb, 0, 4), jambes: copie(DEBOUT),
    bras: etire ? { D: { fk: { flex: 172, abd: 12 }, coude: 150 }, G: { ik: [-9, 176, 1], pole: [1, 0.2, 0.3], doigts: 30, phal: 30 } } : copie(BRAS_BAS) });
  E("etirement-triceps", { nom: "Étirement des triceps au-dessus de la tête", vue: "3/4", camera: { cible: [0, 130, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 70],
    muscles: { p: ["triceps"], s: ["dorsaux"] }, ...tenue(P(false), P(true)),
    erreur: { texte: "le dos se cambre et la tête part en avant : l'épaule compense et le triceps s'étire peu.", zone: ["lombaires"], ...tenue(P(false), P(true, -16)) } });
}
{ // Épaule : bras droit tendu en travers de la poitrine, l'avant-bras gauche le rapproche
  const P = (etire, x = 24) => ({ racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), jambes: copie(DEBOUT),
    bras: etire ? { D: { ik: [x, 135, 20], pole: [0, -1, 0], doigts: 20, phal: 20 }, G: { ik: [x - 14, 131, 26], pole: [1, -1, 0], doigts: 40, phal: 40 } } : copie(BRAS_BAS) });
  E("etirement-epaule-croise", { nom: "Étirement de l'épaule, bras croisé", vue: "3/4", camera: { cible: [0, 125, 0], dist: 420, el: 6 }, ombre: [0, 0, 70, 70],
    muscles: { p: ["deltoides"], s: ["trapezes", "dorsaux"] }, ...tenue(P(false), P(true)),
    erreur: { texte: "le bras passe trop haut, vers le cou : l'épaule se coince au lieu de s'étirer.", zone: ["trapezes"], ...tenue(P(false), { ...P(true, 18), bras: { D: { ik: [18, 152, 18], pole: [0, -1, 0] }, G: { ik: [4, 146, 24], pole: [1, -1, 0] } } }) } });
}
{ // Posture de l'enfant : assis sur les talons, buste posé sur les cuisses, bras allongés devant au sol
  const P = (pitch, y, z, lomb, bx) => ({ racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(lomb, lomb, lomb > 20 ? 20 : 18),
    bras: bras2({ ik: [17, 3, bx], pole: [0, 1, 0.3], main: MAIN_SOL }),
    jambes: jambes2({ ik: [10, 7, -18], pole: [0, -1, 1], pied: [165, 0, 0] }) });
  E("posture-enfant", { nom: "Posture de l'enfant", vue: "profil", camera: { cible: [0, 30, 15], dist: 360, el: 10 }, ombre: [0, 10, 70, 160],
    accessoires: [{ type: "tapis", p0: [0, 0, 10] }], recalageDe: "posture-enfant",
    muscles: { p: ["dorsaux", "lombaires"], s: ["fessiers", "deltoides"] }, ...tenue(P(40, 40, 6, 6, 52), P(68, 27, -6, 26, 82)),
    erreur: { texte: "les fesses décollent des talons et les bras se plient : le dos ne s'allonge plus.", zone: ["lombaires"], ...tenue(P(40, 40, 6, 6, 52), P(62, 38, 6, 14, 58)) } });
}
{ // Cobra : allongé sur le ventre, les mains sous les épaules poussent le buste vers le haut, bassin au sol
  const P = (lomb, thorax, cou, bz) => ({ racine: { p: [0, 10, 0], r: [90, 0, 0] }, colonne: col(lomb, thorax, cou),
    bras: bras2({ ik: [18, 3, bz], pole: [0, 0, -1], main: MAIN_SOL }), jambes: jambes2({ fk: { flex: 0, abd: 4 }, genou: 0, cheville: 60 }) });
  E("cobra", { nom: "Cobra (extension du dos)", vue: "profil", camera: { cible: [0, 25, 20], dist: 380, el: 10 }, ombre: [0, 0, 70, 190],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "cobra",
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["pectoraux"] }, ...tenue(P(0, 0, -10, 40), P(-30, -22, -12, 34)),
    erreur: { texte: "la tête part en arrière et les épaules montent vers les oreilles : la nuque se tasse.", zone: ["trapezes"], ...tenue(P(0, 0, -10, 40), P(-34, -26, -40, 34)) } });
}
{ // Papillon : assis droit, plantes des pieds jointes, les genoux descendent vers le sol
  const P = (genouY, pitch = -4) => ({ racine: { p: [0, 12, 0], r: [pitch, 0, 0] }, colonne: col(-2, 0, 0),
    bras: bras2({ ik: [6, 13, 35], pole: [1, -0.3, 0], ...PRISE }), jambes: jambes2({ ik: [4, 7, 33], pole: [1, genouY, 0.2], pied: [0, 0, 60] }) });
  E("papillon", { nom: "Papillon (étirement des adducteurs)", vue: "face", camera: { cible: [0, 30, 15], dist: 360, el: 16 }, ombre: [0, 15, 90, 90],
    accessoires: [{ type: "tapis", p0: [0, 0, 15] }], recalageDe: "papillon",
    muscles: { p: ["adducteurs"], s: ["fessiers"] }, ...tenue(P(1.2), P(0.2, 8)),
    erreur: { texte: "le dos s'arrondit et la tête descend : on force sur le dos au lieu d'ouvrir les hanches.", zone: ["lombaires"], ...tenue(P(1.2), { ...P(0.5, 20), colonne: col(24, 20, 20) }) } });
}
{ // Genou vers la poitrine, allongé : les deux mains ramènent le genou droit, la jambe gauche reste au sol
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const P = (flex, mains) => ({ racine: copie(k0.racine), colonne: col(0, 0, 0),
    bras: mains ? { G: { ik: [-2, 55, -12], pole: [1, -1, 0], doigts: 70, phal: 80 }, D: { ik: [-16, 55, -12], pole: [-1, -1, 0], doigts: 70, phal: 80 } } : copie(k0.bras),   // les deux mains sur le genou droit
    jambes: { G: { fk: { flex: 2, abd: 3 }, genou: 2, cheville: 10 }, D: mains ? { fk: { flex, abd: 2 }, genou: 125, cheville: 10 } : copie(k0.jambes.D) } });   // départ : pied droit à plat au sol
  E("genou-poitrine", { nom: "Genou vers la poitrine (allongé)", vue: "profil", camera: { cible: [0, 25, 5], dist: 330, el: 12 }, ombre: [0, 0, 70, 180],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "genou-poitrine",
    muscles: { p: ["fessiers", "lombaires"], s: ["ischios"] }, ...tenue(P(30, false), P(118, true)),
    erreur: { texte: "la tête et les épaules décollent pour tirer le genou : la nuque se crispe.", zone: ["trapezes"],
      ...tenue(P(30, false), { ...P(110, true), colonne: col(6, 24, 30) }) } });
}

/* ---------- LOT 9 pour l'appli : étirements (suite) ---------- */
{ // Chien tête en bas : mains et pieds au sol, bassin au plus haut ; on part genoux pliés, talons levés
  const P = (y, z, pitch, ay, pied, pole) => ({ racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ ik: [20, 3, 64], pole: [0.3, 0, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [12, ay, -52], pole, pied }) });
  const plie = P(74, 4, 122, 13, [35, 0, 0], [0, -1, 1]), tendu = P(84, 0, 136, 8, PIED_PLAT(4), [0, 0, 1]);
  E("chien-tete-en-bas", { nom: "Chien tête en bas", vue: "profil", camera: { cible: [0, 50, 5], dist: 420, el: 8 }, ombre: [0, 5, 70, 160],
    accessoires: [{ type: "tapis", p0: [0, 0, 5] }], recalageDe: "chien-tete-en-bas",
    muscles: { p: ["ischios", "mollets"], s: ["dorsaux", "deltoides", "fessiers"] }, ...tenue(plie, tendu),
    erreur: { texte: "le dos s'arrondit pour garder les jambes tendues : allonger le dos d'abord, quitte à plier les genoux.", zone: ["lombaires"],
      ...tenue(plie, { ...copie(tendu), racine: { p: [0, 78, 4], r: [128, 0, 0] }, colonne: col(24, 16, 14) }) } });
}
{ // Pigeon : jambe gauche repliée devant, tibia en travers ; jambe droite tendue derrière ; buste qui se penche
  const P = (y, pitch, lomb) => ({ racine: { p: [0, y, 0], r: [pitch, 0, 0] }, colonne: col(lomb, lomb * 0.6, 6),
    bras: bras2({ ik: [22, 3, 26], pole: [0.3, 0, -1], main: MAIN_SOL }),
    jambes: { G: { ik: [-12, 6, 26], pole: [1, 0.2, 0.4], pied: [0, -60, 70] }, D: { ik: [-12, 6, -74], pole: [0, -1, 0], pied: [160, 0, 0] } } });
  E("pigeon", { nom: "Pigeon (étirement des fessiers)", vue: "3/4", camera: { cible: [0, 30, 0], dist: 400, el: 14 }, ombre: [0, -15, 90, 170],
    accessoires: [{ type: "tapis", p0: [0, 0, -10] }], recalageDe: "pigeon",
    muscles: { p: ["fessiers"], s: ["flechisseurs", "adducteurs"] }, ...tenue(P(40, 4, 0), P(40, 30, 14)),
    erreur: { texte: "le bassin bascule sur le côté de la jambe pliée : l'étirement passe dans le dos au lieu de la hanche.", zone: ["lombaires"],
      ...tenue(P(40, 4, 0), { ...P(42, 18, 28), racine: { p: [0, 42, 0], r: [18, 0, 14] } }) } });
}
{ // Pliure avant debout : jambes tendues, le buste descend depuis les hanches, bras qui pendent vers les pieds
  const P = (y, z, pitch, lomb, flex) => ({ racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(lomb, lomb * 0.7, lomb * 0.6),
    bras: bras2({ fk: { flex, abd: 6 }, coude: 8 }), jambes: copie(DEBOUT) });
  E("pliure-avant", { nom: "Pliure avant debout (ischio-jambiers)", vue: "profil", camera: { cible: [0, 70, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 90],
    recalageDe: "pliure-avant", muscles: { p: ["ischios", "lombaires"], s: ["mollets", "fessiers"] }, ...tenue(P(99, 0, 0, 0, 4), P(94, -12, 70, 20, 30)),
    erreur: { texte: "les genoux plient et le dos s'enroule d'un coup : on descend plus bas mais on étire beaucoup moins les ischios.", zone: ["lombaires"],
      ...tenue(P(99, 0, 0, 0, 4), { ...P(84, -10, 55, 38, 40), jambes: jambes2({ ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) }) } });
}
{ // Torsion allongée : sur le dos, bras en croix, les deux genoux pliés tombent ensemble sur le côté gauche
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const P = (x, pole, cou = 0) => ({ racine: copie(k0.racine), colonne: col(0, 0, cou), bras: bras2({ fk: { flex: 0, abd: 85 }, coude: 5 }),
    jambes: { G: { ik: [15 + x, 8 + Math.abs(x) * 0.25, 46], pole, pied: PIED_PLAT(0) }, D: { ik: [-15 + x, 8 + Math.abs(x) * 0.35, 46], pole, pied: PIED_PLAT(0) } } });
  E("torsion-allongee", { nom: "Torsion allongée (genoux sur le côté)", vue: "3/4", camera: { cible: [0, 20, 5], dist: 380, el: 30 }, ombre: [0, 0, 120, 180],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "torsion-allongee",
    muscles: { p: ["obliques", "lombaires"], s: ["fessiers", "pectoraux"] }, ...tenue(P(0, [0.15, 1, 0]), P(24, [1, -0.2, 0.2], -6)),
    erreur: { texte: "l'épaule opposée décolle du sol pour suivre les genoux : la colonne ne tourne plus.", zone: ["obliques"],
      ...tenue(P(0, [0.15, 1, 0]), { ...P(24, [1, -0.2, 0.2], -6), bras: { G: { fk: { flex: 0, abd: 85 }, coude: 5 }, D: { fk: { flex: 60, abd: 20 }, coude: 30 } } }) } });
}
{ // Poignets à quatre pattes : doigts tournés vers les genoux, on recule doucement le bassin
  const k0 = EXERCICES["bird-dog"].cles[0];
  const MAINS = bras2({ ik: [17, 3, 44], pole: [0, 0, 1], main: [90, 0, 0] });
  const P = (z, pitch) => ({ ...copie(k0), racine: { p: [0, 48, z], r: [pitch, 0, 0] }, bras: copie(MAINS) });
  E("etirement-poignets", { nom: "Étirement des poignets à quatre pattes", vue: "profil", camera: { cible: [0, 30, 15], dist: 340, el: 14 }, ombre: [0, 0, 70, 200],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "etirement-poignets",
    muscles: { p: ["avant-bras"], s: ["biceps"] }, ...tenue(P(0, 90), P(-10, 98)),
    erreur: { texte: "reculer trop loin d'un coup, coudes pliés : le poignet est tiré brusquement au lieu de s'étirer.", zone: ["avant-bras"], ...tenue(P(0, 90), P(-18, 104)) } });
}
{ // Fessier en figure 4, allongé : cheville droite posée sur le genou gauche, pied gauche au sol
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const croise = { ik: [9, 44, 27], pole: [-1, 0.3, 0.1], pied: [0, 0, -40] };
  const P = (D, z = 50) => ({ racine: copie(k0.racine), colonne: col(0, 0, 0), bras: copie(k0.bras),
    jambes: { G: { ik: [15, 8, z], pole: [0.15, 1, 0], pied: PIED_PLAT(0) }, D } });
  E("fessier-figure-4", { nom: "Fessier en figure 4 (allongé)", vue: "3/4", camera: { cible: [0, 25, 10], dist: 340, el: 20 }, ombre: [0, 0, 80, 180],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "fessier-figure-4",
    muscles: { p: ["fessiers"], s: ["adducteurs", "lombaires"] }, ...tenue(P(copie(k0.jambes.D)), P(croise, 46)),
    erreur: { texte: "le bassin tourne et le genou croisé se referme : la fesse ne s'étire plus.", zone: ["fessiers"],
      ...tenue(P(copie(k0.jambes.D)), P({ ...croise, pole: [-0.2, 1, 0.1] }, 46)) } });
}

/* ---------- LOT 10 pour l'appli : charges sur des mouvements existants, relevé de buste, pompe déclinée ---------- */
{ // Variantes : mêmes appuis que l'exercice d'origine (recalageDe), seuls les bras et la charge changent
  const brasDe = (cles, f) => cles && cles.map(k => { const n = copie(k); n.bras = f(n.bras); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: brasDe(b.cles, f), clesFemme: brasDe(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: brasDe(e.cles, f), clesFemme: brasDe(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const cote = (bras, f) => ({ G: f(bras.G, 1), D: f(bras.D, -1) });
  // barre sur les trapèzes (bras du squat barre) : la nuque reste neutre, la tête en arrière irait dans la barre
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BAS = bras2({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE });
  const nuque = id => { for (const o of [EXERCICES[id], EXERCICES[id].erreur]) for (const k of [...(o.cles || []), ...(o.clesFemme || [])])
    if (k.colonne?.cou) k.colonne.cou.flex = Math.max(k.colonne.cou.flex || 0, -4); };
  const BARRE_DOS = { accessoires: [{ type: "barre-olympique", main: "2" }] };
  V("fente-arriere-barre", "fente-arriere", { nom: "Fente arrière, barre sur le dos", ...BARRE_DOS,
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "abdominaux", "trapezes"] } }, () => copie(BARRE));
  V("fente-avant-barre", "fente-avant", { nom: "Fente avant, barre sur le dos", ...BARRE_DOS,
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "abdominaux", "trapezes"] } }, () => copie(BARRE));
  nuque("fente-arriere-barre"); nuque("fente-avant-barre");
  V("fente-avant-halteres", "fente-avant", { nom: "Fente avant avec haltères", accessoires: HALTERES,
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "mollets", "avant-bras", "trapezes"] } }, () => copie(BAS));
  V("rowing-debout-halteres", "rowing-debout", { nom: "Rowing debout aux haltères", accessoires: HALTERES },
    b => cote(b, (m, s) => ({ ...m, ik: [16 * s, m.ik[1], m.ik[2]] })));      // haltères un peu plus écartés que la barre
  V("souleve-terre-halteres", "souleve-de-terre", { nom: "Soulevé de terre aux haltères", reps: 8, accessoires: HALTERES },
    b => cote(b, (m, s) => ({ ...m, ik: [28 * s, m.ik[1], m.ik[2] - 4] })));  // haltères le long des jambes, paumes face à face (table ORIENTATION)
}
{ // Soulevé de terre sumo : pieds larges et pointes ouvertes, mains entre les genoux, buste plus droit que le soulevé classique
  const sdt = EXERCICES["souleve-de-terre"];
  const sumo = cles => cles.map(k => {
    const n = copie(k); n.racine.r[0] *= 0.72; n.racine.p[2] *= 0.6; n.racine.p[1] -= 3 + (99 - n.racine.p[1]) * 0.12;   // pieds écartés : la jambe descend moins bas
    n.jambes = jambes2({ ik: [30, 8, 3], pole: [0.8, 0, 0.6], pied: PIED_PLAT(30) });
    n.bras.G.ik[0] = 14; n.bras.D.ik[0] = -14; return n;
  });
  E("souleve-terre-sumo", {
    ...copie(sdt), recalageDe: "souleve-terre-sumo", nom: "Soulevé de terre sumo", ombre: [0, 0, 110, 110],
    muscles: { p: ["fessiers", "quadriceps", "adducteurs"], s: ["ischios", "lombaires", "trapezes", "avant-bras"] },
    tempo: [[0, "Genoux ouverts vers les pointes, pousser le sol"], [0.3, "La barre monte tout droit"], [0.5, "Hanches en avant, debout"], [0.6, "Redescendre en ouvrant les genoux"]],
    cles: sumo(sdt.cles),
    erreur: { texte: "les genoux rentrent vers l'intérieur en poussant : ils doivent rester dans l'axe des pieds.", zone: ["adducteurs", "quadriceps"],
      cles: sumo(sdt.cles).map(k => { if (k.racine.p[1] < 95) for (const [c, s] of [["G", 1], ["D", -1]]) { k.jambes[c].pole = [-0.15 * s, 0, 1]; k.bras[c].ik[2] += 2; } return k; }) }
  });
}
{ // Relevé de buste (sit-up) : pieds à plat, le buste s'enroule puis monte jusqu'à la verticale, bras croisés sur la poitrine
  const k0 = EXERCICES["pont-fessier"].cles[0], BRAS = bras2({ fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 });
  const P = (t, monte, lomb, thorax, cou, piedY = 8) => ({ t, racine: { p: [...k0.racine.p], r: [k0.racine.r[0] + monte, 0, 0] }, colonne: col(lomb, thorax, cou),
    bras: copie(BRAS), jambes: jambes2({ ik: [15, piedY, 50], pole: [0.15, 1, 0], pied: PIED_PLAT(0) }) });
  const bas = P(0, 0, 0, 0, 0), enroule = P(0.18, 12, 10, 26, 14), haut = P(0.42, 62, 6, 12, 6);
  E("sit-up", {
    nom: "Relevé de buste (sit-up)", duree: 3.5, reps: 12, affiche: 0.42, vue: "profil",
    camera: { cible: [0, 35, 5], dist: 330, el: 8 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques"] },
    tempo: [[0, "Enrouler le haut du dos"], [0.18, "Monter jusqu'à la verticale · 1,5 s"], [0.55, "Redescendre en 2 s, vertèbre par vertèbre"]],
    cles: [bas, enroule, haut, { ...copie(haut), t: 0.55 }, { ...copie(enroule), t: 0.8 }, { ...copie(bas), t: 0.95 }],
    erreur: { texte: "monter dos plat d'un coup de reins : ce sont les fléchisseurs de hanche qui tirent et le bas du dos se creuse.", zone: ["lombaires", "flechisseurs"],
      cles: [bas, P(0.18, 22, -4, 0, 10), P(0.3, 40, -5, 0, 8), P(0.42, 58, -6, 0, 6), P(0.55, 58, -6, 0, 6), P(0.67, 40, -5, 0, 8), P(0.8, 22, -4, 0, 10), { ...copie(bas), t: 0.95 }] }
  });
}
{ // Pompe déclinée : pieds sur un banc, le corps descend tête vers le bas ; même mains que la pompe au sol
  const HP = 45, ha = HP + 14, za = -82;
  const P = (t, hs, affaisse = 0) => {
    const a = appui(hs, ha, 43, 91, za);
    return { t, racine: { p: [0, a.y - affaisse, a.z], r: [a.pitch - affaisse * 0.25, 0, 0] }, colonne: col(-affaisse * 1.2, 0, -10),
      bras: bras2({ ik: [24, 3, 42], pole: [0.6, 0.15, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [10, ha, za], pole: [0, -1, 0], pied: PIED_ORTEILS }) };
  };
  E("pompe-declinee", {
    nom: "Pompe déclinée (pieds sur un banc)", duree: 3.5, reps: 10, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 40, -10], dist: 420, el: 12 }, ombre: [0, -10, 80, 240],
    accessoires: [{ type: "tapis", p0: [0, 0, 20] }, { type: "marche", p0: [0, 0, -88], h: HP, p: 36, l: 64 }],
    muscles: { p: ["pectoraux", "deltoides"], s: ["triceps", "abdominaux"] },
    tempo: [[0, "Descente · 2 s"], [0.5, "Poitrine à un poing du sol"], [0.6, "Pousser · 1 s"]],
    cles: [P(0, 57), P(0.2, 42), P(0.5, 20), P(0.6, 20), P(0.85, 42)],
    erreur: { texte: "le bassin tombe vers le sol : le bas du dos se creuse au lieu de rester gainé.", zone: ["lombaires"],
      cles: [P(0, 57, 8), P(0.2, 43, 10), P(0.5, 22, 12), P(0.6, 22, 12), P(0.85, 43, 10)] }
  });
}

/* ---------- LOT 11 pour l'appli : poulie, barre, haltères et variantes au poids du corps ---------- */
{
  const appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const V = (id, base, def, f) => {   // f(image clé) modifie bras, corps ou jambes ; normale et erreur, homme et femme
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const deuxBras = f => n => { for (const [c, s] of [["G", 1], ["D", -1]]) n.bras[c] = f(n.bras[c], s, n); };
  const POULIE = EXERCICES["curl-poulie"].accessoires;
  V("curl-marteau-poulie", "curl-poulie", { nom: "Curl marteau à la poulie (corde)", muscles: { p: ["biceps", "avant-bras"], s: ["deltoides"] } },
    deuxBras(b => ({ ...b, prono: 90, fk: { ...b.fk, flex: Math.min(b.fk.flex, 30) } })));   // erreur : coudes moins avancés, la main resterait dans la pile                              // pouces vers le haut, comme avec une corde
  V("curl-inverse-poulie", "curl-poulie", { nom: "Curl inversé à la poulie basse", muscles: { p: ["avant-bras", "biceps"], s: ["deltoides"] } },
    deuxBras(b => ({ ...b, prono: 180, fk: { ...b.fk, flex: Math.min(b.fk.flex, 30) } })));                             // paumes vers le bas
  V("rowing-debout-poulie", "rowing-debout", { nom: "Rowing debout à la poulie basse", vue: "profil", camera: { cible: [0, 115, 15], dist: 440, el: 6 },
    accessoires: [POULIE[0], { type: "cable", de: [0, 22, 44], main: "2", poignee: 30 }] }, deuxBras(b => ({ ...b, ik: [b.ik[0], b.ik[1], b.ik[2] + 4] })));
  V("elevation-frontale-barre", "elevation-frontale", { nom: "Élévation frontale à la barre", accessoires: [{ type: "barre-olympique", main: "2" }] },
    deuxBras(b => ({ ...b, fk: { ...b.fk, abd: 9 }, prono: 0, ...PRISE })));   // mains à la largeur des épaules, paumes vers le bas
  // Squat aux haltères : le squat capté, bras pendants à la verticale quel que soit le penché du buste
  V("squat-halteres", "squat", { nom: "Squat aux haltères", reps: 10, accessoires: HALTERES,
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "avant-bras", "trapezes", "abdominaux"] } },
    n => { const a = n.racine.r[0] + n.colonne.lomb.flex + n.colonne.thorax.flex; n.bras = bras2({ fk: { flex: a + 2, abd: 12 }, coude: 4, prono: -85, ...PRISE }); });
  // Step-up au poids du corps : même montée, bras libres qui accompagnent
  V("step-up-sans-poids", "step-up", { nom: "Montée sur banc (step-up)", accessoires: [EXERCICES["step-up"].accessoires[0]],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "mollets", "abdominaux"] } },
    n => { n.bras = bras2({ fk: { flex: 8, abd: 10 }, coude: 25 }); });
  // Curl assis aux haltères : les bras du curl debout, assis au bout d'un banc plat
  const ASSIS = jambes2({ ik: [17, 8, 50], pole: [0.3, 0, 1], pied: PIED_PLAT(8) });
  V("curl-assis", "curl-biceps", { nom: "Curl biceps assis aux haltères", recalageDe: "curl-assis", camera: { cible: [0, 90, 5], dist: 400, el: 6 },
    ombre: [0, 5, 80, 110], accessoires: [{ type: "banc", ry: 0, p0: [0, 0, 2] }, ...HALTERES] },
    n => { n.racine.p = [0, 54, 6]; n.racine.r = [n.colonne.lomb.flex < 0 ? -10 : 0, 0, 0]; n.jambes = copie(ASSIS);
      for (const c of ["G", "D"]) n.bras[c].fk.abd = 19; });           // haltères à côté du banc, pas dedans
  // Pont fessier sur une jambe : la jambe droite tendue dans l'axe de la cuisse gauche
  V("pont-fessier-une-jambe", "pont-fessier", { nom: "Pont fessier sur une jambe", reps: 10, recalageDe: "pont-fessier-une-jambe",
    muscles: { p: ["fessiers"], s: ["ischios", "lombaires", "abdominaux", "obliques"] } },
    n => { n.jambes.D = { fk: { flex: 30 + 1.5 * (n.racine.r[0] + 90), abd: -4 }, genou: 2, cheville: 15 }; });   // levée de 30° au sol, dans l'axe du corps en haut
}

/* ---------- LOT 12 pour l'appli : squat large, poulie, pupitre, abdos allongés, pompe au mur, bateau ---------- */
{
  const appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Squat large à la barre : le squat sumo, barre sur les trapèzes, nuque neutre
  const BARRE = EXERCICES["squat-barre"].cles[0].bras;
  V("squat-large-barre", "squat-sumo", { nom: "Squat large, barre sur le dos", reps: 8, accessoires: [{ type: "barre-olympique", main: "2" }],
    muscles: { p: ["adducteurs", "fessiers", "quadriceps"], s: ["ischios", "lombaires", "abdominaux", "trapezes"] } },
    n => { n.bras = copie(BARRE); if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); });
  // Élévation frontale à la poulie basse : dos à la machine, le câble passe entre les jambes
  V("elevation-frontale-poulie", "elevation-frontale-barre", { nom: "Élévation frontale à la poulie basse", vue: "profil", camera: { cible: [0, 115, 0], dist: 470, el: 6 },
    ombre: [0, -15, 90, 140], accessoires: [machine(PILE(0, -50)), { type: "cable", de: [0, 22, -44], main: "2", poignee: 30 }] }, () => { });
}
{ // Allongé sur le dos, jambes tendues décollées du sol : battements (haut-bas) et ciseaux (croisés)
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const L = (t, g, d, lomb = 0) => ({ t, racine: copie(k0.racine), colonne: col(lomb, 0, 8), bras: copie(k0.bras), jambes: { G: g, D: d } });
  const J = (flex, abd = 3) => ({ fk: { flex, abd }, genou: 2, cheville: 25 }), Jd = (flex, abd = 3) => ({ fk: { flex, abd: -abd }, genou: 2, cheville: 25 });
  const abdos = { muscles: { p: ["abdominaux", "flechisseurs"], s: ["quadriceps", "obliques"] }, vue: "profil", camera: { cible: [0, 25, 20], dist: 340, el: 12 },
    ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }] };
  E("battements-jambes", { ...abdos, nom: "Battements de jambes (flutter kicks)", duree: 1, reps: 20, affiche: 0.25, recalageDe: "battements-jambes",
    tempo: [[0, "Petits battements rapides, jambes tendues"], [0.5, "Bas du dos collé au sol"]],
    cles: [L(0, J(22), Jd(8)), L(0.5, J(8), Jd(22))],
    erreur: { texte: "le bas du dos se creuse et décolle du sol : ce sont les lombaires qui souffrent, pas les abdominaux qui travaillent.", zone: ["lombaires"],
      cles: [L(0, J(10), Jd(-4), -14), L(0.5, J(-4), Jd(10), -14)] } });
  E("ciseaux-allonge", { ...abdos, nom: "Ciseaux allongé (jambes croisées)", duree: 1.6, reps: 12, affiche: 0.25, recalageDe: "ciseaux-allonge", vue: "3/4",
    camera: { cible: [0, 25, 20], dist: 340, el: 30 },
    tempo: [[0, "Ouvrir les jambes"], [0.25, "Croiser, jambe gauche dessus"], [0.5, "Ouvrir"], [0.75, "Croiser, jambe droite dessus"]],
    cles: [L(0, J(12, 24), Jd(12, 24)), L(0.25, J(16, -9), Jd(8, -9)), L(0.5, J(12, 24), Jd(12, 24)), L(0.75, J(8, -9), Jd(16, -9))],
    erreur: { texte: "les jambes descendent trop bas et le dos se creuse : le bas du dos prend le relais des abdominaux.", zone: ["lombaires"],
      cles: [L(0, J(2, 24), Jd(2, 24), -14), L(0.25, J(6, -9), Jd(-2, -9), -14), L(0.5, J(2, 24), Jd(2, 24), -14), L(0.75, J(-2, -9), Jd(6, -9), -14)] } });
}
{ // Pompe contre le mur : debout penché, mains au mur à hauteur d'épaules, le corps reste droit des chevilles aux épaules
  const MAIN_MUR = [0, 0, 0], MUR = 100, J = jambes2({ ik: [12, 8, 0], pole: [0.2, 0, 1], pied: PIED_PLAT(6) });
  const P = (t, th, affaisse = 0) => ({ t, racine: { p: [0, 8 + 88 * cos(th) - affaisse, 88 * sin(th)], r: [th - affaisse, 0, 0] }, colonne: col(-affaisse * 1.5, 0, -6),
    bras: bras2({ ik: [24, 136, MUR - 8], pole: [0.8, -0.3, -0.4], main: MAIN_MUR, doigts: 10, phal: 10, pouce: 20 }), jambes: J });
  E("pompe-mur", {
    nom: "Pompe contre le mur", duree: 3, reps: 15, affiche: 0.45, vue: "profil",
    camera: { cible: [0, 100, 40], dist: 460, el: 6 }, ombre: [0, 20, 80, 140], accessoires: [machine([{ b: [60, 200, 4], p: [0, 100, MUR + 2] }])],
    muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux"] },
    tempo: [[0, "Plier les coudes, la poitrine vers le mur · 2 s"], [0.45, "Nez près du mur"], [0.55, "Pousser · 1 s"]],
    cles: [P(0, 18), P(0.45, 27), P(0.55, 27), P(0.95, 18)],
    erreur: { texte: "le bassin part en avant et le dos se creuse : le corps n'est plus gainé d'un bloc.", zone: ["lombaires"],
      cles: [P(0, 18), P(0.45, 25, 8), P(0.55, 25, 8), P(0.95, 18)] }
  });
}
{ // Posture du bateau : en équilibre sur les fesses, buste incliné en arrière, jambes levées, bras tendus vers l'avant
  const P = (assis) => assis
    ? { racine: { p: [0, 10, 0], r: [-8, 0, 0] }, colonne: col(0, 4, -4), bras: bras2({ fk: { flex: 40, abd: 12 }, coude: 15 }),
        jambes: jambes2({ ik: [12, 8, 46], pole: [0.2, 1, 0.3], pied: PIED_PLAT(0) }) }
    : { racine: { p: [0, 10, 0], r: [-32, 0, 0] }, colonne: col(0, 2, -8), bras: bras2({ fk: { flex: 62, abd: 10 }, coude: 4 }),
        jambes: jambes2({ fk: { flex: 108, abd: 4 }, genou: 20, cheville: 15 }) };
  const creuse = { ...P(false), colonne: col(16, 20, 14) };
  E("bateau", { nom: "Posture du bateau (gainage assis)", vue: "profil", camera: { cible: [0, 35, 15], dist: 330, el: 8 }, ombre: [0, 0, 70, 140],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "bateau",
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques", "quadriceps", "lombaires"] }, ...tenue(P(true), P(false)),
    erreur: { texte: "le dos s'arrondit et la poitrine se ferme : on s'affaisse au lieu de gainer, le bas du dos encaisse.", zone: ["lombaires"],
      ...tenue(P(true), creuse) } });
}

/* ---------- LOT 13 pour l'appli : prises larges, step-up et squat serré à la barre, poulie en supination, développé assis à la barre ---------- */
{
  const appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BARRE_OLY = { type: "barre-olympique", main: "2" };
  const nuque = n => { if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); };
  const ecarte = dx => n => { for (const c of ["G", "D"]) { const b = n.bras?.[c]; if (b?.ik) b.ik[0] += Math.sign(b.ik[0]) * dx; } };
  // Step-up et squat pieds serrés : barre sur les trapèzes, nuque neutre
  V("step-up-barre", "step-up", { nom: "Montée sur banc avec barre (step-up)", accessoires: [EXERCICES["step-up"].accessoires[0], BARRE_OLY],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "mollets", "abdominaux", "trapezes"] } }, n => { n.bras = copie(BARRE); nuque(n); });
  V("squat-serre-barre", "squat-barre", { nom: "Squat pieds serrés, barre sur le dos",
    muscles: { p: ["quadriceps"], s: ["fessiers", "ischios", "lombaires", "abdominaux", "trapezes"] } },
    n => { for (const c of ["G", "D"]) if (n.jambes?.[c]?.ik) n.jambes[c].ik[0] *= 0.6; });
  // Prises larges : les mains s'écartent sur la barre
  V("developpe-couche-large", "developpe-couche", { nom: "Développé couché prise large", muscles: { p: ["pectoraux"], s: ["deltoides", "triceps"] } }, ecarte(12));
  V("rowing-debout-large", "rowing-debout", { nom: "Rowing debout prise large", muscles: { p: ["deltoides", "trapezes"], s: ["biceps", "avant-bras"] } }, ecarte(12));
  V("curl-barre-large", "curl-barre", { nom: "Curl à la barre prise large" }, n => { for (const c of ["G", "D"]) if (n.bras?.[c]?.fk) n.bras[c].fk.abd += 9; });
  // Extension à la poulie haute en supination : paumes vers le haut (table ORIENTATION)
  V("triceps-poulie-supination", "triceps-poulie", { nom: "Extension des triceps à la poulie en supination" }, () => { });
  // Développé assis à la barre : le développé militaire, assis contre un dossier droit (pas de cambrure possible)
  const ASSIS_J = jambes2({ ik: [17, 8, 50], pole: [0.3, 0, 1], pied: PIED_PLAT(8) });
  V("developpe-assis-barre", "developpe-militaire-barre", { nom: "Développé épaules assis à la barre", recalageDe: "developpe-assis-barre",
    camera: { cible: [0, 95, 5], dist: 440, el: 6 }, ombre: [0, 5, 80, 110], accessoires: [{ type: "banc", dossier: 82, ry: 0, p0: [0, 0, 2] }, BARRE_OLY] },
    // assis 6 cm plus en avant : la barre aussi ; la tête ne recule pas, le dossier est derrière
    n => { for (const c of ["G", "D"]) { n.bras[c].ik[1] -= 45; n.bras[c].ik[2] += 6; } n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, 0); n.racine.p = [0, 54, 6]; n.racine.r = [-4, 0, 0]; n.jambes = copie(ASSIS_J);
      n.colonne.lomb.flex = Math.max(n.colonne.lomb.flex, 0); n.colonne.thorax.flex = Math.max(n.colonne.thorax.flex, 0); });
  const da = EXERCICES["developpe-assis-barre"];
  da.erreur = { texte: "la barre part devant le visage et les coudes avancent : l'avant de l'épaule prend toute la charge.", zone: ["deltoides"],
    cles: da.cles.map((k, i) => { const n = copie(k); if (i > 0 && i < da.cles.length - 1) for (const c of ["G", "D"]) n.bras[c].ik[2] += 14; return n; }) };
}

/* ---------- LOT 14 pour l'appli : squats sur banc, au-dessus de la tête et sautés, prises serrées et larges, tirage bras tendus ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BARRE_OLY = { type: "barre-olympique", main: "2" };
  const nuque = n => { if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); };
  const ecarte = dx => n => { for (const c of ["G", "D"]) { const b = n.bras?.[c]; if (b?.ik) b.ik[0] += Math.sign(b.ik[0]) * dx; } };
  // Squat sur banc : on descend jusqu'à effleurer le banc placé derrière (les fesses s'arrêtent à la hauteur de l'assise)
  const BANC_SQ = { type: "banc", l: 60, ry: 90, p0: [0, 0, -30] }, surBanc = n => { n.racine.p[1] = Math.max(n.racine.p[1], 58); };
  V("squat-banc-barre", "squat-barre", { nom: "Squat sur banc, barre sur le dos", recalageDe: "squat-banc-barre", accessoires: [BANC_SQ, BARRE_OLY] }, surBanc);
  V("squat-banc-halteres", "squat-halteres", { nom: "Squat sur banc aux haltères", recalageDe: "squat-banc-halteres", accessoires: [BANC_SQ, ...HALTERES] }, surBanc);
  // Squat barre au-dessus de la tête : bras tendus et verticaux quelle que soit l'inclinaison du buste, prise large
  V("squat-barre-tete", "squat", { nom: "Squat barre au-dessus de la tête (overhead squat)", reps: 6, accessoires: [BARRE_OLY],
    muscles: { p: ["quadriceps", "fessiers"], s: ["deltoides", "trapezes", "abdominaux", "lombaires"] } },
    n => { n.bras = bras2({ ik: [42, n.racine.p[1] + 96, 2], pole: [1, -0.3, -0.2], ...PRISE }); });   // barre à bout de bras, au-dessus du milieu des pieds
  // Squat sauté avec barre sur le dos
  V("squat-saute-barre", "squat-saute", { nom: "Squat sauté avec barre", reps: 6, accessoires: [BARRE_OLY],
    muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios", "abdominaux", "trapezes"] } }, n => { n.bras = copie(BARRE); nuque(n); });
  // Prises : rowing buste penché serré, tirage vertical en supination, rowing assis prise large
  V("rowing-barre-serre", "rowing-barre", { nom: "Rowing barre prise serrée" },   // mains rapprochées : la barre s'arrête 3 cm plus tôt devant le ventre
    n => { ecarte(-8)(n); for (const c of ["G", "D"]) n.bras[c].ik[2] += 3; });
  V("tirage-vertical-supination", "tirage-vertical", { nom: "Tirage vertical en supination", muscles: { p: ["dorsaux", "biceps"], s: ["trapezes", "avant-bras"] } },
    n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 16; });
  const ra = EXERCICES["rowing-assis"].accessoires;
  V("rowing-assis-large", "rowing-assis", { nom: "Rowing assis à la poulie, prise large", accessoires: [ra[0], ra[1], { ...copie(ra[2]), poignee: 64 }],
    muscles: { p: ["trapezes", "dorsaux", "deltoides"], s: ["biceps", "lombaires"] } }, ecarte(12));
  // Tirage bras tendus à la poulie haute : bras presque tendus, la barre descend en arc des épaules aux cuisses
  const tp = EXERCICES["triceps-poulie"].cles[0];
  const T = (t, flex, coude = 6) => ({ ...copie(tp), t, racine: { p: [0, 97, -6], r: [18, 0, 0] }, colonne: col(0, 0, -8),
    bras: bras2({ fk: { flex, abd: 10 }, coude, prono: 80, ...PRISE }) });
  E("tirage-bras-tendus", {
    nom: "Tirage bras tendus à la poulie haute", duree: 3, reps: 12, affiche: 0.4, vue: "profil",
    camera: { cible: [0, 115, 2], dist: 480, el: 6 }, ombre: [0, 15, 90, 120],
    accessoires: [{ type: "poulie", h: 205, p0: [0, 0, 62] }, { type: "cable", de: [0, 205, 68], main: "2", poignee: 60 }],
    muscles: { p: ["dorsaux"], s: ["triceps", "abdominaux", "trapezes"] },
    tempo: [[0, "Descendre la barre en arc, bras tendus · 1 s"], [0.4, "Barre contre les cuisses"], [0.5, "Remonter en 2 s jusqu'aux yeux"]],
    cles: [T(0, 118), T(0.4, 12), T(0.5, 12), T(0.95, 118)],
    erreur: { texte: "les coudes se plient et poussent vers le bas : c'est un exercice de triceps, plus de dorsaux.", zone: ["triceps"],
      cles: [T(0, 90, 70), T(0.4, 14, 10), T(0.5, 14, 10), T(0.95, 90, 70)] }
  });
}

/* ---------- LOT 15 pour l'appli : curls alternés, squat rapide, good morning assis, sit-up 3/4, planche latérale genoux pliés ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BARRE_OLY = { type: "barre-olympique", main: "2" };
  // Curls alternés : un bras monte pendant que l'autre attend en bas, puis on change (images clés 0 = bas, 1 = haut du curl d'origine)
  const alterne = cles => {
    if (!cles) return cles;
    const bas = cles[0], haut = cles[1];
    const K = (t, g, d) => ({ ...copie(g || d ? haut : bas), t, bras: { G: copie((g ? haut : bas).bras.G), D: copie((d ? haut : bas).bras.D) } });
    return [K(0, 0, 0), K(0.2, 1, 0), K(0.25, 1, 0), K(0.475, 0, 0), K(0.5, 0, 0), K(0.7, 0, 1), K(0.75, 0, 1), K(0.975, 0, 0)];
  };
  const ALT = (id, base, nom) => {
    const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: id, nom, duree: b.duree * 2, affiche: 0.2,
      tempo: [[0, "Monter le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, "Monter le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]],
      cles: alterne(b.cles), clesFemme: alterne(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: alterne(b.erreur.cles), clesFemme: alterne(b.erreur.clesFemme) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  ALT("curl-alterne", "curl-biceps", "Curl alterné aux haltères");
  // haltères un peu écartés des cuisses, comme au curl marteau : le bras qui attend en bas ne frotte pas la jambe
  for (const o of [EXERCICES["curl-alterne"], EXERCICES["curl-alterne"].erreur]) for (const cles of [o.cles, o.clesFemme]) for (const k of cles || [])
    for (const c of ["G", "D"]) if (k.bras[c].fk) k.bras[c].fk.abd = Math.max(k.bras[c].fk.abd || 0, 17);
  ALT("curl-marteau-alterne", "curl-marteau", "Curl marteau alterné");
  ALT("curl-assis-alterne", "curl-assis", "Curl alterné assis aux haltères");
  // Squat rapide (speed squat) : barre légère, descente contrôlée et montée explosive
  V("squat-vitesse-barre", "squat-barre", { nom: "Squat rapide à la barre (speed squat)", duree: 2.2, reps: 6,
    tempo: [[0, "Descendre en contrôle"], [0.45, "Toucher le bas"], [0.56, "Remonter le plus vite possible"]] }, () => { });
  // Sit-up 3/4 : le buste s'arrête vers 45° au lieu de monter à la verticale
  const s0 = EXERCICES["sit-up"].cles[0].racine.r[0];
  V("sit-up-3-4", "sit-up", { nom: "Relevé de buste 3/4 (s'arrêter à 45°)", recalageDe: "sit-up-3-4",
    tempo: [[0, "Enrouler le haut du dos"], [0.18, "Monter jusqu'à 45° · 1 s"], [0.55, "Redescendre en 2 s"]] },
    n => { n.racine.r[0] = s0 + (n.racine.r[0] - s0) * 0.62; });
  // Planche latérale genoux pliés : appui sur l'avant-bras et le genou, jambes pliées vers l'arrière
  V("planche-laterale-genoux", "planche-laterale", { nom: "Planche latérale genoux pliés", recalageDe: "planche-laterale-genoux" },
    n => { for (const c of ["G", "D"]) n.jambes[c] = { fk: { abd: 0, flex: 10 }, genou: 95 }; });
}
{ // Good morning assis : assis au bout d'un banc, barre sur les trapèzes, le buste bascule vers l'avant en gardant le dos droit
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BARRE = EXERCICES["squat-barre"].cles[0].bras;
  const P = (t, pitch, dos = col(0, 0, -4)) => ({ t, racine: { p: [0, 54, 4], r: [pitch, 0, 0] }, colonne: dos, bras: copie(BARRE), jambes: ASSIS });
  E("good-morning-assis", {
    nom: "Good morning assis à la barre", duree: 3.5, reps: 10, affiche: 0.45, vue: "profil", recalageDe: "good-morning-assis",
    camera: { cible: [0, 80, 10], dist: 420, el: 6 }, ombre: [0, 5, 80, 110],
    accessoires: [{ type: "banc", l: 60, ry: 90, p0: [0, 0, -4] }, { type: "barre-olympique", main: "2" }],
    muscles: { p: ["lombaires", "fessiers"], s: ["ischios", "abdominaux", "trapezes"] },
    tempo: [[0, "Basculer le buste vers l'avant, dos droit · 2 s"], [0.45, "Buste vers 45°"], [0.55, "Se redresser · 1 s"]],
    cles: [P(0, -2), P(0.45, 44), P(0.55, 44), P(0.95, -2)],
    erreur: { texte: "le dos s'arrondit pour descendre plus bas : les disques du bas du dos encaissent la charge.", zone: ["lombaires"],
      cles: [P(0, -2), P(0.45, 30, col(22, 18, 10)), P(0.55, 30, col(22, 18, 10)), P(0.95, -2)] }
  });
}

/* ---------- LOT 16 pour l'appli : assis aux haltères, mollets aux haltères, curls inversé et serré, pompe inclinée serrée, développé couché à la Smith ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const alterne = cles => {
    if (!cles) return cles;
    const bas = cles[0], haut = cles[1];
    const K = (t, g, d) => ({ ...copie(g || d ? haut : bas), t, bras: { G: copie((g ? haut : bas).bras.G), D: copie((d ? haut : bas).bras.D) } });
    return [K(0, 0, 0), K(0.2, 1, 0), K(0.25, 1, 0), K(0.475, 0, 0), K(0.5, 0, 0), K(0.7, 0, 1), K(0.75, 0, 1), K(0.975, 0, 0)];
  };
  // Assis au bout d'un banc plat (comme le good morning assis)
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  const assis = n => { n.racine.p = [0, 54, 4]; n.racine.r = [-2, 0, 0]; n.jambes = copie(ASSIS); };
  V("elevations-laterales-assis", "elevations-laterales", { nom: "Élévations latérales assis", recalageDe: "elevations-laterales-assis",
    camera: { cible: [0, 95, 0], dist: 420, el: 6 }, accessoires: [BANC_ASSIS, ...HALTERES] },   // assis, les cuisses sont sous les mains : bras écartés au départ
    n => { assis(n); for (const c of ["G", "D"]) n.bras[c].fk.abd = Math.max(n.bras[c].fk.abd || 0, 24); });
  const b = EXERCICES["developpe-epaules-assis"];
  E("developpe-epaules-assis-alterne", { ...copie(b), recalageDe: "developpe-epaules-assis-alterne", nom: "Développé épaules assis alterné", duree: b.duree * 2, affiche: 0.2,
    tempo: [[0, "Pousser le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, "Pousser le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]],
    cles: alterne(b.cles), erreur: { ...copie(b.erreur), cles: alterne(b.erreur.cles) } });
  delete EXERCICES["developpe-epaules-assis-alterne"].clesFemme; delete EXERCICES["developpe-epaules-assis-alterne"].erreur.clesFemme;
  // Mollets sur une marche, un haltère dans chaque main, bras pendants
  V("mollets-halteres", "mollets", { nom: "Mollets debout aux haltères", accessoires: [EXERCICES["mollets"].accessoires[0], ...HALTERES], muscles: { p: ["mollets"], s: ["avant-bras", "trapezes"] } },
    n => { n.bras = bras2({ fk: { flex: 2, abd: 14 }, coude: 4, prono: -85, ...PRISE }); });
  // Curl inversé aux haltères (paumes vers le bas), curl barre prise serrée
  V("curl-inverse-halteres", "curl-biceps", { nom: "Curl inversé aux haltères (prise en pronation)", muscles: { p: ["avant-bras", "biceps"], s: ["deltoides"] } },
    n => { for (const c of ["G", "D"]) { n.bras[c].prono = 180; n.bras[c].fk.abd = Math.max(n.bras[c].fk.abd || 0, 17); } });
  V("curl-barre-serre", "curl-barre", { nom: "Curl barre EZ prise serrée" }, n => { for (const c of ["G", "D"]) n.bras[c].fk.abd = Math.max((n.bras[c].fk.abd || 0) - 5, 2); });
  // Pompe inclinée mains serrées : mains rapprochées sur le banc, coudes le long du corps
  V("pompe-inclinee-serree", "pompe-inclinee", { nom: "Pompe inclinée mains serrées", muscles: { p: ["triceps", "pectoraux"], s: ["deltoides", "abdominaux"] } },
    n => { for (const c of ["G", "D"]) { const m = n.bras[c]; m.ik[0] = Math.sign(m.ik[0]) * 9; m.pole[0] *= 0.4; } });
  // Développé couché à la Smith machine : la barre monte et descend à la verticale entre deux rails
  const RAILS = machine([{ b: [8, 135, 8], p: [92, 67, -37] }, { b: [8, 135, 8], p: [-92, 67, -37] }, { b: [200, 8, 8], p: [0, 135, -37] }]);
  const verticale = n => { for (const c of ["G", "D"]) n.bras[c].ik[2] = -37; };
  const dc = EXERCICES["developpe-couche"].accessoires;
  V("developpe-couche-smith", "developpe-couche", { nom: "Développé couché à la Smith machine", accessoires: [...copie(dc), RAILS] }, verticale);
  V("developpe-couche-serre-smith", "developpe-couche-serre", { nom: "Développé couché prise serrée à la Smith machine", accessoires: [...copie(EXERCICES["developpe-couche-serre"].accessoires), RAILS] }, verticale);
}

/* ---------- LOT 17 pour l'appli : triceps aux haltères (allongé, kickbacks), squat sauté aux haltères, tractions assistée en supination et prise mixte ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Extension des triceps allongé aux haltères : la barre au front, un haltère dans chaque main, prise neutre
  V("extension-triceps-halteres", "barre-front", { nom: "Extension des triceps allongé aux haltères", accessoires: [EXERCICES["barre-front"].accessoires[0], ...HALTERES] },
    n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 21; });   // les haltères passent de chaque côté de la tête
  // Squat sauté aux haltères : bras pendants, haltères à la verticale des épaules tout le long
  V("squat-saute-halteres", "squat-saute", { nom: "Squat sauté aux haltères", reps: 8, accessoires: HALTERES,
    muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios", "avant-bras", "abdominaux"] } },
    n => { const a = n.racine.r[0] + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0); n.bras = bras2({ fk: { flex: a + 2, abd: 14 }, coude: 4, prono: -85, ...PRISE }); });
  // Tractions : assistée en supination (prise de la traction supination), prise mixte (main gauche en supination)
  V("traction-assistee-supination", "traction-assistee", { nom: "Traction assistée en supination", recalageDe: "traction-assistee-supination",
    muscles: { p: ["dorsaux", "biceps"], s: ["avant-bras", "trapezes"] } }, n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 24; });
  V("traction-mixte", "traction", { nom: "Traction prise mixte (une main en supination)", recalageDe: "traction-mixte" }, () => { });
}
{ // Kickbacks : buste penché, le haut du bras reste le long du corps et le coude se tend vers l'arrière
  const K1 = EXERCICES["rowing-haltere"].cles[0], KB = (coude, flex = -14) => ({ fk: { flex, abd: 14 }, coude, prono: 0, ...PRISE });
  const U = (t, coude, flex) => ({ ...copie(K1), t, bras: { G: { ...KB(coude, flex), fk: { flex: flex ?? -14, abd: 24 } }, D: copie(K1.bras.D) } });   // l'haltère passe à côté du genou d'appui
  E("kickback-haltere", {
    nom: "Kickback à un bras (extension triceps penché)", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "kickback-haltere",
    camera: { cible: [0, 70, 15], dist: 420, el: 10 }, ombre: [0, 10, 80, 180], accessoires: [copie(EXERCICES["rowing-haltere"].accessoires[0]), { type: "haltere", main: "G" }],
    muscles: { p: ["triceps"], s: ["deltoides", "dorsaux"] },
    tempo: [[0, "Tendre le coude vers l'arrière · 1 s"], [0.4, "Bras tendu, serrer"], [0.5, "Revenir en 2 s"]],
    cles: [U(0, 95), U(0.4, 6), U(0.5, 6), U(0.95, 95)],
    erreur: { texte: "le coude descend et le bras balance : c'est l'épaule qui lance l'haltère, pas le triceps qui tend le bras.", zone: ["deltoides"],
      cles: [U(0, 95, 30), U(0.4, 20, -30), U(0.5, 20, -30), U(0.95, 95, 30)] }
  });
  const R0 = EXERCICES["rowing-halteres"].cles[0];
  const D = (t, coude, flex = -14) => ({ ...copie(R0), t, bras: bras2(KB(coude, flex)) });
  E("kickback-halteres-debout", {
    nom: "Kickback debout aux haltères, buste penché", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "kickback-halteres-debout",
    camera: { cible: [0, 90, 5], dist: 430, el: 6 }, ombre: [0, 0, 90, 110], accessoires: HALTERES,
    muscles: { p: ["triceps"], s: ["deltoides", "lombaires"] },
    tempo: [[0, "Tendre les coudes vers l'arrière · 1 s"], [0.4, "Bras tendus, serrer"], [0.5, "Revenir en 2 s"]],
    cles: [D(0, 95), D(0.4, 6), D(0.5, 6), D(0.95, 95)],
    erreur: { texte: "les coudes descendent et les bras balancent : l'élan des épaules remplace le travail des triceps.", zone: ["deltoides"],
      cles: [D(0, 95, 30), D(0.4, 20, -30), D(0.5, 20, -30), D(0.95, 95, 30)] }
  });
}

/* ---------- LOT 18 pour l'appli : barre sur le dos (mollets, squat bulgare), curl inversé à la barre, rowing en supination ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BARRE_OLY = { type: "barre-olympique", main: "2" };
  const dos = n => { n.bras = copie(BARRE); if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); };   // nuque neutre sous la barre
  V("mollets-barre", "mollets", { nom: "Mollets debout, barre sur le dos", accessoires: [EXERCICES["mollets"].accessoires[0], BARRE_OLY],
    muscles: { p: ["mollets"], s: ["trapezes", "abdominaux"] } }, dos);
  V("squat-bulgare-barre", "squat-bulgare", { nom: "Squat bulgare, barre sur le dos", accessoires: [EXERCICES["squat-bulgare"].accessoires[0], BARRE_OLY],
    muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "ischios", "abdominaux", "trapezes"] } }, dos);
  // Curl inversé à la barre : paumes vers le bas tout le long
  V("curl-inverse-barre", "curl-barre", { nom: "Curl inversé à la barre (prise en pronation)", muscles: { p: ["avant-bras", "biceps"], s: ["deltoides"] } },
    n => { for (const c of ["G", "D"]) n.bras[c].prono = 180; });
  // Rowing barre en supination : paumes vers l'avant (table ORIENTATION), mains un peu plus serrées, coudes le long du corps
  V("rowing-barre-supination", "rowing-barre", { nom: "Rowing barre buste penché en supination", muscles: { p: ["dorsaux", "biceps"], s: ["trapezes", "lombaires", "ischios", "avant-bras"] } },
    n => { for (const c of ["G", "D"]) { const b = n.bras?.[c]; if (b?.ik) { b.ik[0] -= Math.sign(b.ik[0]) * 4; b.ik[2] += 3; } } });   // la barre s'arrête 3 cm devant le ventre
}

/* ---------- LOT 19 pour l'appli : développés en prise neutre et alterné, élévations frontales assis ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, def, f) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const alterne = cles => {      // images clés 0 = bas, 1 = haut de l'exercice d'origine ; un bras après l'autre
    if (!cles) return cles;
    const bas = cles[0], haut = cles[1];
    const K = (t, g, d) => ({ ...copie(g || d ? haut : bas), t, bras: { G: copie((g ? haut : bas).bras.G), D: copie((d ? haut : bas).bras.D) } });
    return [K(0, 0, 0), K(0.2, 1, 0), K(0.25, 1, 0), K(0.475, 0, 0), K(0.5, 0, 0), K(0.7, 0, 1), K(0.75, 0, 1), K(0.975, 0, 0)];
  };
  const ALT = (id, base, nom, tempo) => {
    const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: id, nom, duree: b.duree * 2, affiche: 0.2, tempo,
      cles: alterne(b.cles), clesFemme: alterne(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: alterne(b.erreur.cles), clesFemme: alterne(b.erreur.clesFemme) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Prise neutre : paumes face à face (table ORIENTATION), même trajet
  V("developpe-militaire-neutre", "developpe-militaire", { nom: "Développé debout aux haltères, prise neutre" }, () => { });
  V("developpe-epaules-assis-neutre", "developpe-epaules-assis", { nom: "Développé épaules assis, prise neutre" }, () => { });
  ALT("developpe-militaire-alterne", "developpe-militaire", "Développé debout alterné aux haltères",
    [[0, "Pousser le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, "Pousser le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]]);
  // Élévation frontale assis au bout d'un banc (même assise que les élévations latérales assis)
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  V("elevation-frontale-assis", "elevation-frontale", { nom: "Élévation frontale assis aux haltères", recalageDe: "elevation-frontale-assis",
    camera: { cible: [0, 95, 0], dist: 420, el: 6 }, accessoires: [BANC_ASSIS, ...HALTERES] },
    n => { n.racine.p = [0, 54, 4]; n.racine.r = [-2, 0, 0]; n.jambes = copie(ASSIS); for (const c of ["G", "D"]) n.bras[c].fk.abd = Math.max(n.bras[c].fk.abd || 0, 32); });   // haltères écartés des cuisses
  ALT("elevation-frontale-assis-alterne", "elevation-frontale-assis", "Élévation frontale assis alternée",
    [[0, "Monter le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, "Monter le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]]);
}

/* ---------- LOT 20 pour l'appli : exercices à un bras (haltère dans la main gauche), élévation frontale alternée ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D;     // la main droite, vide, pend le long du corps
  const UN = (id, base, nom) => {
    const b = EXERCICES[base], e = b.erreur, f = n => { n.bras.D = copie(LIBRE); };
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...(b.accessoires || []).filter(a => a.type !== "haltere"), { type: "haltere", main: "G" }],
      cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f), erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  UN("developpe-militaire-un-bras", "developpe-militaire", "Développé debout à un bras, haltère");
  UN("elevation-laterale-un-bras", "elevations-laterales", "Élévation latérale à un bras, haltère");
  UN("rowing-debout-un-bras", "rowing-debout-halteres", "Rowing debout à un bras, haltère");
  UN("curl-inverse-un-bras", "curl-inverse-halteres", "Curl inversé à un bras, haltère");
  // Élévation frontale debout alternée (images clés 0 = bas, 1 = haut de l'élévation frontale)
  const alterne = cles => {
    if (!cles) return cles;
    const bas = cles[0], haut = cles[1];
    const K = (t, g, d) => ({ ...copie(g || d ? haut : bas), t, bras: { G: copie((g ? haut : bas).bras.G), D: copie((d ? haut : bas).bras.D) } });
    return [K(0, 0, 0), K(0.2, 1, 0), K(0.25, 1, 0), K(0.475, 0, 0), K(0.5, 0, 0), K(0.7, 0, 1), K(0.75, 0, 1), K(0.975, 0, 0)];
  };
  const b = EXERCICES["elevation-frontale"];
  E("elevation-frontale-alterne", { ...copie(b), recalageDe: "elevation-frontale-alterne", nom: "Élévation frontale alternée aux haltères", duree: b.duree * 2, affiche: 0.2,
    tempo: [[0, "Monter le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, "Monter le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]],
    cles: alterne(b.cles), clesFemme: alterne(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: alterne(b.erreur.cles), clesFemme: alterne(b.erreur.clesFemme) } });
  for (const o of [EXERCICES["elevation-frontale-alterne"], EXERCICES["elevation-frontale-alterne"].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
}

/* ---------- LOT 21 pour l'appli : développés et rowing à la kettlebell, développé prise neutre à un bras ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const KETTLE = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  // développés : la kettlebell repose derrière le poignet, sur le dos de l'avant-bras (elle ne pend pas sous la main)
  const KETTLE_DOS = main => machine([{ s: 8, p: [0, -4, -14], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 2.4, 9], p: [6, -2, -5], m: "fonte" }, { b: [2.4, 2.4, 9], p: [-6, -2, -5], m: "fonte" }], { main });
  const LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D;
  // copie de l'exercice ; f modifie chaque image clé ; kettle : chaque haltère devient une kettlebell tenue par la même main
  const V = (id, base, nom, { f = () => { }, unBras = false, kettle = false, cles: tr = c => c } = {}) => {
    const b = EXERCICES[base], e = b.erreur, g = n => { if (unBras) n.bras.D = copie(LIBRE); f(n); };
    let acc = (b.accessoires || []).filter(a => !(unBras && a.type === "haltere" && a.main === "D"));
    if (kettle) acc = acc.map(a => a.type === "haltere" ? (kettle === "dos" ? KETTLE_DOS : KETTLE)(a.main) : a);
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: acc,
      cles: tr(appl(b.cles, g)), clesFemme: tr(appl(b.clesFemme, g)), erreur: e && { ...copie(e), cles: tr(appl(e.cles, g)), clesFemme: tr(appl(e.clesFemme, g)) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const alterne = cles => {      // images clés 0 = bas, 1 = haut ; un bras après l'autre
    if (!cles) return cles;
    const bas = cles[0], haut = cles[1];
    const K = (t, g, d) => ({ ...copie(g || d ? haut : bas), t, bras: { G: copie((g ? haut : bas).bras.G), D: copie((d ? haut : bas).bras.D) } });
    return [K(0, 0, 0), K(0.2, 1, 0), K(0.25, 1, 0), K(0.475, 0, 0), K(0.5, 0, 0), K(0.7, 0, 1), K(0.75, 0, 1), K(0.975, 0, 0)];
  };
  const TEMPO_ALT = verbe => [[0, verbe + " le bras gauche · 1 s"], [0.25, "Redescendre en 2 s"], [0.5, verbe + " le bras droit · 1 s"], [0.75, "Redescendre en 2 s"]];
  V("developpe-neutre-un-bras", "developpe-militaire-neutre", "Développé debout à un bras, prise neutre", { unBras: true });
  V("developpe-kettlebell-un-bras", "developpe-militaire", "Développé debout à un bras, kettlebell", { unBras: true, kettle: "dos" });
  V("developpe-kettlebell-alterne", "developpe-militaire-alterne", "Développé debout alterné aux kettlebells", { kettle: "dos" });
  V("developpe-kettlebell-assis", "developpe-epaules-assis", "Développé assis aux kettlebells", { kettle: "dos" });
  V("rowing-kettlebell-alterne", "rowing-halteres", "Rowing buste penché alterné aux kettlebells", { kettle: true, cles: alterne,
    f: n => { for (const c of ["G", "D"]) { const b = n.bras[c]; if (b.ik) b.ik[0] += Math.sign(b.ik[0]) * 5; } } });   // la kettlebell pend plus bas que l'haltère : mains écartées des cuisses
  // développés à la kettlebell : pas de version « erreur » (dos cambré, l'avant-bras penché passe dans la kettlebell posée derrière le poignet)
  for (const id of ["developpe-kettlebell-un-bras", "developpe-kettlebell-alterne", "developpe-kettlebell-assis"]) delete EXERCICES[id].erreur;
  Object.assign(EXERCICES["rowing-kettlebell-alterne"], { recalageDe: "rowing-kettlebell-alterne", duree: EXERCICES["rowing-halteres"].duree * 2, affiche: 0.2, tempo: TEMPO_ALT("Tirer") });
}

/* ---------- LOT 22 pour l'appli : la Smith machine (barre guidée à la verticale entre deux rails) ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  // rails à la profondeur z de la barre, assez hauts pour le point le plus haut du mouvement
  const RAILS = (z, h) => machine([{ b: [8, h, 8], p: [92, h / 2, z] }, { b: [8, h, 8], p: [-92, h / 2, z] }, { b: [200, 8, 8], p: [0, h, z] }]);
  const SMITH = (id, base, nom, z, h) => {
    const b = EXERCICES[base], e = b.erreur, f = n => { for (const c of ["G", "D"]) n.bras[c].ik[2] = z; };
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...copie(b.accessoires), RAILS(z, h)],
      cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f), erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  SMITH("militaire-smith", "developpe-militaire-barre", "Développé militaire debout à la Smith machine", 18, 225);
  SMITH("developpe-assis-smith", "developpe-assis-barre", "Développé épaules assis à la Smith machine", 21, 180);
  SMITH("rowing-debout-smith", "rowing-debout", "Rowing debout à la Smith machine", 21, 175);
  SMITH("souleve-de-terre-smith", "souleve-de-terre", "Soulevé de terre à la Smith machine", 14, 225);
  SMITH("developpe-incline-smith", "developpe-incline-barre", "Développé incliné à la Smith machine", -13, 165);
  // la barre guidée arrive plus haut sur la poitrine : elle s'arrête 3 cm plus haut que la barre libre
  for (const o of [EXERCICES["developpe-incline-smith"], EXERCICES["developpe-incline-smith"].erreur]) for (const k of [...(o.cles || []), ...(o.clesFemme || [])])
    for (const c of ["G", "D"]) k.bras[c].ik[1] = Math.max(k.bras[c].ik[1], 94);
}

/* ---------- LOT 23 pour l'appli : Smith machine, prises inversées et rowings ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const RAILS = (z, h) => machine([{ b: [8, h, 8], p: [92, h / 2, z] }, { b: [8, h, 8], p: [-92, h / 2, z] }, { b: [200, 8, 8], p: [0, h, z] }]);
  const V = (id, base, nom, { z, h, f = () => { }, muscles } = {}) => {
    const b = EXERCICES[base], e = b.erreur, g = n => { for (const c of ["G", "D"]) { if (z !== undefined) n.bras[c].ik[2] = z; } f(n); };
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...(muscles && { muscles }), accessoires: [...copie(b.accessoires), ...(z !== undefined ? [RAILS(z, h)] : [])],
      cles: appl(b.cles, g), clesFemme: appl(b.clesFemme, g), erreur: e && { ...copie(e), cles: appl(e.cles, g), clesFemme: appl(e.clesFemme, g) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Prise inversée (paumes vers le visage) : même trajet, l'orientation des mains change (table ORIENTATION)
  V("developpe-couche-smith-inverse", "developpe-couche-smith", "Développé couché prise inversée à la Smith machine", { muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "biceps"] } });
  V("developpe-incline-smith-inverse", "developpe-incline-smith", "Développé incliné prise inversée à la Smith machine", { muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "biceps"] } });
  // Rowings buste penché : la barre monte à la verticale entre les rails
  V("rowing-serre-smith", "rowing-barre-serre", "Rowing buste penché prise serrée à la Smith machine", { z: 10, h: 200 });
  V("rowing-large-smith", "rowing-barre", "Rowing buste penché prise large à la Smith machine (arrière d'épaules)", { z: 10, h: 200,
    muscles: { p: ["deltoides", "trapezes"], s: ["dorsaux", "biceps", "lombaires"] }, f: n => { for (const c of ["G", "D"]) n.bras[c].ik[0] += Math.sign(n.bras[c].ik[0]) * 12; } });
}

/* ---------- LOT 24 pour l'appli : mollets assis à la barre, développé aux kettlebells, curl à la poulie à un bras ---------- */
{ // Mollets assis : assis au bout d'un banc, barre posée sur les cuisses près des genoux ; les talons montent, l'avant du pied reste au sol
  const S = Math.sin, C = Math.cos;
  const P = (t, a) => {          // a : angle du pied (degrés), talon levé ; la cheville tourne autour de l'avant du pied
    const r = a * D, dy = 13 * S(r) - 8 * (1 - C(r));        // la barre monte avec les genoux
    return { t, racine: { p: [0, 54, 4], r: [-2, 0, 0] }, colonne: col(0, 0, 0),
      bras: bras2({ ik: [26, 67 + dy, 36], pole: [1, -0.5, -0.3], ...PRISE }),
      jambes: jambes2({ ik: [20, 8 + dy, 48 + 13 * (1 - C(r))], pole: [0.3, 0, 1], pied: [a, 8, 0] }) };
  };
  E("mollets-assis-barre", {
    nom: "Mollets assis, barre sur les cuisses", duree: 3, reps: 15, affiche: 0.4, vue: "profil", recalageDe: "mollets-assis-barre",
    camera: { cible: [0, 50, 20], dist: 380, el: 8 }, ombre: [0, 20, 80, 120],
    accessoires: [{ type: "banc", l: 60, ry: 90, p0: [0, 0, -4] }, { type: "barre-olympique", main: "2" }],
    muscles: { p: ["mollets"], s: [] },
    tempo: [[0, "Monter les talons · 1 s"], [0.4, "Tenir 1 s en haut"], [0.55, "Descendre lentement · 2 s"]],
    cles: [P(0, 0), P(0.4, 32), P(0.55, 32), P(0.95, 0)],
    erreur: { texte: "monter à peine les talons, par petits rebonds : le mollet ne travaille que sur un bout du mouvement.", zone: ["mollets"],
      cles: [P(0, 10), P(0.2, 16), P(0.3, 10), P(0.5, 16), P(0.7, 10), P(0.95, 10)] }
  });
}
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const KETTLE_DOS = main => machine([{ s: 8, p: [0, -4, -14], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 2.4, 9], p: [6, -2, -5], m: "fonte" }, { b: [2.4, 2.4, 9], p: [-6, -2, -5], m: "fonte" }], { main });
  const b = EXERCICES["developpe-militaire"];
  E("developpe-kettlebell", { ...copie(b), recalageDe: "developpe-militaire", nom: "Développé militaire debout aux kettlebells", accessoires: [KETTLE_DOS("G"), KETTLE_DOS("D")],
    cles: appl(b.cles, () => { }), clesFemme: appl(b.clesFemme, () => { }) });
  delete EXERCICES["developpe-kettlebell"].erreur;     // dos cambré : l'avant-bras penché passerait dans la kettlebell (voir lot 21)
  if (!EXERCICES["developpe-kettlebell"].clesFemme) delete EXERCICES["developpe-kettlebell"].clesFemme;
  // Curl à la poulie basse à un bras : une seule poignée dans la main gauche, la main droite pend le long du corps
  const c = EXERCICES["curl-poulie"], LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D, g = n => { n.bras.D = copie(LIBRE); };
  E("curl-poulie-un-bras", { ...copie(c), recalageDe: c.recalageDe || "curl-poulie", nom: "Curl à la poulie basse à un bras",
    accessoires: c.accessoires.map(a => a.type === "cable" ? { type: "cable", de: a.de, main: "G" } : copie(a)),
    cles: appl(c.cles, g), clesFemme: appl(c.clesFemme, g), erreur: c.erreur && { ...copie(c.erreur), cles: appl(c.erreur.cles, g), clesFemme: appl(c.erreur.clesFemme, g) } });
  for (const o of [EXERCICES["curl-poulie-un-bras"], EXERCICES["curl-poulie-un-bras"].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
}

/* ---------- LOT 25 pour l'appli : développés aux haltères en prise neutre, serrée et à un bras, crunch bras tendus ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f = () => { }, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const x = dx => n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * dx; };
  // Prise neutre (paumes face à face, table ORIENTATION) : couché et incliné
  V("developpe-couche-neutre", "developpe-couche-halteres", "Développé couché aux haltères, prise neutre");
  V("developpe-incline-neutre", "developpe-incline", "Développé incliné aux haltères, prise neutre");
  // Prise serrée : les haltères se touchent presque au-dessus de la poitrine, coudes le long du corps
  V("developpe-couche-serre-halteres", "developpe-couche-halteres", "Développé couché serré aux haltères",
    n => { x(11)(n); for (const c of ["G", "D"]) { n.bras[c].ik[1] = Math.max(n.bras[c].ik[1], 82); n.bras[c].ik[2] = Math.max(n.bras[c].ik[2], -43); } },   // haltères serrés : ils s'arrêtent au-dessus du sternum
    { muscles: { p: ["triceps", "pectoraux"], s: ["deltoides"] } });
  // Un bras : la main droite, vide, repose le long du corps sur le banc
  const LIBRE = bras2({ fk: { flex: 0, abd: 14 }, coude: 5 }).D;
  V("developpe-couche-un-bras", "developpe-couche-halteres", "Développé couché à un bras, haltère", n => { n.bras.D = copie(LIBRE); },
    { accessoires: EXERCICES["developpe-couche-halteres"].accessoires.filter(a => a.main !== "D") });
  // Crunch bras tendus au-dessus de la tête : les bras restent dans l'axe du buste
  V("crunch-bras-tendus", "crunch", "Crunch bras tendus au-dessus de la tête", n => { n.bras = bras2({ fk: { flex: 165, abd: 12 }, coude: 4 }); });
}

/* ---------- LOT 26 pour l'appli : curls sur banc incliné, élévations latérale pouces en haut et frontale au-dessus de la tête ---------- */
{ // Curl incliné : assis dos au banc incliné, les bras pendent à la verticale derrière le buste et seul le coude plie
  const b0 = EXERCICES["developpe-incline"].cles[0];
  const K = (t, coude, flex, prono) => ({ ...copie(b0), t, bras: bras2({ fk: { flex, abd: prono ? 16 : 28 }, coude, prono, ...PRISE }) });   // paumes vers l'avant : l'haltère est en travers, bras plus écartés
  const curl = (id, nom, prono, muscles) => E(id, {
    nom, duree: 3.5, reps: 10, affiche: 0.4, vue: "profil", recalageDe: id,
    camera: { cible: [0, 80, 5], dist: 430, el: 8 }, ombre: [0, 10, 80, 150], accessoires: [copie(EXERCICES["developpe-incline"].accessoires[0]), ...HALTERES], muscles,
    tempo: [[0, "Plier les coudes · 1 s"], [0.4, "Serrer en haut"], [0.5, "Redescendre en 2 s, bras tendus en bas"]],
    cles: [K(0, 4, -50, prono), K(0.4, 130, -46, prono), K(0.5, 130, -46, prono), K(0.95, 4, -50, prono)],
    erreur: { texte: "les coudes avancent pendant la montée : l'épaule prend le relais et le biceps perd l'étirement qui fait l'intérêt du banc incliné.", zone: ["deltoides"],
      cles: [K(0, 4, -50, prono), K(0.4, 130, 10, prono), K(0.5, 130, 10, prono), K(0.95, 4, -50, prono)] } });
  curl("curl-incline", "Curl incliné aux haltères", 0, { p: ["biceps"], s: ["avant-bras"] });
  curl("curl-marteau-incline", "Curl marteau sur banc incliné", 90, { p: ["biceps", "avant-bras"], s: [] });
}
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // « Full can » : bras montés à 30° vers l'avant (plan de l'omoplate), pouces vers le haut
  V("elevation-laterale-pouces", "elevations-laterales", "Élévation latérale pouces en haut (full can)",
    n => { for (const c of ["G", "D"]) { n.bras[c].fk.flex = 30; n.bras[c].prono = 90; } });
  // Élévation frontale jusqu'au-dessus de la tête : le haut du mouvement passe de 88° à 165°
  V("elevation-frontale-haute", "elevation-frontale", "Élévation frontale jusqu'au-dessus de la tête",
    n => { for (const c of ["G", "D"]) if (n.bras[c].fk.flex > 60) n.bras[c].fk.flex = 165; }, { muscles: { p: ["deltoides"], s: ["trapezes", "pectoraux", "abdominaux"] } });
}

/* ---------- LOT 27 pour l'appli : flexions et extensions des poignets, assis, avant-bras posés sur les cuisses ---------- */
{
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  // buste penché en avant, les mains dépassent des genoux ; seul le poignet bouge (w : degrés, négatif = main qui tombe vers le sol)
  const P = (t, w, prono, x) => ({ t, racine: { p: [0, 54, 4], r: [22, 0, 0] }, colonne: col(4, 0, -10),
    bras: bras2({ ik: [x, 63, 56], pole: [0.4, -1, -0.3], prono, poignet: w, ...PRISE }), jambes: copie(ASSIS) });
  const poignets = (id, nom, prono, barre, muscles) => {
    const s = prono ? -1 : 1, x = barre ? 15 : 13;     // paumes en bas : la main monte en extension (poignet négatif)
    E(id, { nom, duree: 2.5, reps: 15, affiche: 0.4, vue: "profil", recalageDe: id,
      camera: { cible: [0, 60, 30], dist: 330, el: 12 }, ombre: [0, 20, 70, 110],
      accessoires: [BANC_ASSIS, ...(barre ? [{ type: "barre-olympique", main: "2" }] : HALTERES)], muscles,
      tempo: [[0, "Enrouler les poignets · 1 s"], [0.4, "Serrer en haut"], [0.5, "Redescendre en 1,5 s"]],
      cles: [P(0, -35 * s, prono, x), P(0.4, 40 * s, prono, x), P(0.5, 40 * s, prono, x), P(0.95, -35 * s, prono, x)],
      erreur: { texte: "les avant-bras se soulèvent des cuisses : ce sont les bras qui montent la charge, plus les poignets.", zone: ["biceps"],
        cles: [P(0, -10 * s, prono, x), { ...P(0.4, 20 * s, prono, x), bras: bras2({ ik: [x, 72, 54], pole: [0.4, -1, -0.3], prono, poignet: 20 * s, ...PRISE }) },
          { ...P(0.5, 20 * s, prono, x), bras: bras2({ ik: [x, 72, 54], pole: [0.4, -1, -0.3], prono, poignet: 20 * s, ...PRISE }) }, P(0.95, -10 * s, prono, x)] } });
  };
  const AV = { p: ["avant-bras"], s: [] };
  poignets("curl-poignets", "Flexion des poignets aux haltères, assis", 0, false, AV);
  poignets("curl-poignets-inverse", "Extension des poignets aux haltères (paumes en bas), assis", 180, false, AV);
  poignets("curl-poignets-barre", "Flexion des poignets à la barre, assis", 0, true, AV);
  poignets("curl-poignets-inverse-barre", "Extension des poignets à la barre (paumes en bas), assis", 180, true, AV);
}

/* ---------- LOT 28 pour l'appli : poignets en prise neutre, curl concentré assis ---------- */
{
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  // Poignets en prise neutre (pouces en haut) : la main monte et descend sur le côté (même pose que le lot 27)
  const P = (t, w) => ({ t, racine: { p: [0, 54, 4], r: [22, 0, 0] }, colonne: col(4, 0, -10),
    bras: bras2({ ik: [13, 63, 56], pole: [0.4, -1, -0.3], prono: 90, poignet: w, ...PRISE }), jambes: copie(ASSIS) });
  E("curl-poignets-neutre", { ...copie(EXERCICES["curl-poignets"]), recalageDe: "curl-poignets", nom: "Flexion des poignets en prise neutre, assis",
    cles: [P(0, -30), P(0.4, 35), P(0.5, 35), P(0.95, -30)], erreur: undefined });
  delete EXERCICES["curl-poignets-neutre"].erreur;
  // Curl concentré : assis jambes écartées, buste penché, le coude gauche calé contre l'intérieur de la cuisse ; la main droite sur l'autre genou
  const JAMBES = jambes2({ ik: [38, 8, 44], pole: [0.7, 0, 1], pied: PIED_PLAT(18) });   // pieds bien écartés : l'haltère descend entre les tibias
  const C = (t, coude, prono, flex = 32) => ({ t, racine: { p: [0, 54, 4], r: [32, 0, 0] }, colonne: col(6, 0, -14),
    bras: { G: { fk: { flex, abd: -14 }, coude, prono, ...PRISE }, D: { ik: [-24, 58, 40], pole: [-1, -0.5, -0.3], prono: -60 } }, jambes: copie(JAMBES) });
  const conc = (id, nom, prono, muscles) => E(id, {
    nom, duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 60, 20], dist: 360, el: 12 }, ombre: [0, 20, 80, 110], accessoires: [BANC_ASSIS, { type: "haltere", main: "G" }], muscles,
    tempo: [[0, "Monter l'haltère vers l'épaule · 1 s"], [0.4, "Serrer le biceps"], [0.5, "Redescendre en 2 s, bras tendu"]],
    cles: [C(0, 6, prono), C(0.4, 135, prono), C(0.5, 135, prono), C(0.95, 6, prono)],
    erreur: { texte: "le coude quitte la cuisse et l'épaule tire vers l'arrière : le biceps n'est plus isolé.", zone: ["deltoides"],
      cles: [C(0, 6, prono), C(0.4, 120, prono, 70), C(0.5, 120, prono, 70), C(0.95, 6, prono)] } });
  conc("curl-concentration", "Curl concentré assis, haltère", 0, { p: ["biceps"], s: ["avant-bras"] });
  conc("curl-concentration-inverse", "Curl concentré assis en prise inversée", 180, { p: ["avant-bras", "biceps"], s: [] });
}

/* ---------- LOT 29 pour l'appli : kickbacks assis, curl concentré debout ---------- */
{
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  // Kickback assis au bout du banc, buste penché : le haut du bras reste le long du corps, le coude se tend vers l'arrière
  const KB = (coude, flex = -24) => ({ fk: { flex, abd: 26 }, coude, prono: 0, ...PRISE });   // assis, les cuisses sont sous les mains : bras plus en arrière et écartés
  const APPUI = { ik: [-16, 60, 30], pole: [-1, -0.5, 0], prono: -60 };      // main droite posée sur la cuisse droite
  const S = (t, coude, flex, unBras) => ({ t, racine: { p: [0, 54, 4], r: [40, 0, 0] }, colonne: col(6, 0, -14),
    bras: unBras ? { G: KB(coude, flex), D: copie(APPUI) } : bras2(KB(coude, flex)), jambes: copie(ASSIS) });
  const kick = (id, nom, unBras) => E(id, {
    nom, duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: id,
    camera: { cible: [0, 70, 10], dist: 380, el: 8 }, ombre: [0, 10, 80, 120],
    accessoires: [BANC_ASSIS, ...(unBras ? [{ type: "haltere", main: "G" }] : HALTERES)], muscles: { p: ["triceps"], s: ["deltoides"] },
    tempo: [[0, "Tendre le coude vers l'arrière · 1 s"], [0.4, "Bras tendu, serrer"], [0.5, "Revenir en 2 s"]],
    cles: [S(0, 80, -24, unBras), S(0.4, 6, -24, unBras), S(0.5, 6, -24, unBras), S(0.95, 80, -24, unBras)],
    erreur: { texte: "le coude descend et le bras balance : c'est l'épaule qui lance l'haltère, pas le triceps qui tend le bras.", zone: ["deltoides"],
      cles: [S(0, 80, -8, unBras), S(0.4, 20, -36, unBras), S(0.5, 20, -36, unBras), S(0.95, 80, -8, unBras)] } });
  kick("kickback-assis", "Kickback assis aux haltères, buste penché", false);
  kick("kickback-assis-un-bras", "Kickback assis à un bras", true);
  // Curl concentré debout : buste penché, le bras gauche pend à la verticale et seul le coude plie ; la main droite sur le genou droit
  const K0 = EXERCICES["kickback-halteres-debout"].cles[0];
  const C = (t, coude, flex = 45) => ({ ...copie(K0), t, bras: { G: { fk: { flex, abd: -4 }, coude, prono: 0, ...PRISE }, D: { ik: [-14, 54, 18], pole: [-1, -0.5, 0], prono: -60 } } });
  E("curl-concentration-debout", {
    nom: "Curl concentré debout, buste penché", duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4", recalageDe: "curl-concentration-debout",
    camera: { cible: [0, 85, 10], dist: 430, el: 8 }, ombre: [0, 0, 90, 110], accessoires: [{ type: "haltere", main: "G" }],
    muscles: { p: ["biceps"], s: ["avant-bras", "lombaires"] },
    tempo: [[0, "Monter l'haltère vers l'épaule · 1 s"], [0.4, "Serrer le biceps"], [0.5, "Redescendre en 2 s, bras tendu"]],
    cles: [C(0, 6), C(0.4, 135), C(0.5, 135), C(0.95, 6)],
    erreur: { texte: "le coude part vers l'avant : l'épaule aide et le biceps travaille moins.", zone: ["deltoides"],
      cles: [C(0, 6), C(0.4, 120, 78), C(0.5, 120, 78), C(0.95, 6)] } });
}

/* ---------- LOT 30 pour l'appli : extensions des triceps au-dessus de la tête (un bras, barre, assis) ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const ASSIS = jambes2({ ik: [20, 8, 48], pole: [0.3, 0, 1], pied: PIED_PLAT(8) }), BANC_ASSIS = { type: "banc", l: 60, ry: 90, p0: [0, 0, -4] };
  const assis = n => { n.racine.p = [0, 54, 4]; n.racine.r = [-2, 0, 0]; n.jambes = copie(ASSIS); };
  const LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D;
  const barre = n => { for (const c of ["G", "D"]) n.bras[c].fk.abd = 17; };      // mains à la largeur des épaules sur la barre
  const BARRE = { type: "barre-olympique", main: "2" }, b = "extension-triceps-nuque";
  V("extension-nuque-un-bras", b, "Extension des triceps à un bras au-dessus de la tête", n => { n.bras.D = copie(LIBRE); }, { accessoires: [{ type: "haltere", main: "G" }] });
  V("extension-nuque-barre", b, "Extension des triceps à la barre au-dessus de la tête", barre, { accessoires: [BARRE] });
  V("extension-nuque-assis", b, "Extension des triceps assis, haltère à deux mains", assis,
    { recalageDe: "extension-nuque-assis", accessoires: [BANC_ASSIS, { type: "haltere", main: "2" }], camera: { cible: [0, 95, 0], dist: 420, el: 6 } });
  V("extension-nuque-barre-assis", b, "Extension des triceps assis à la barre", n => { assis(n); barre(n); },
    { recalageDe: "extension-nuque-barre-assis", accessoires: [BANC_ASSIS, BARRE], camera: { cible: [0, 95, 0], dist: 420, el: 6 } });
  delete EXERCICES["extension-nuque-assis"].erreur;    // assis, la version « erreur » fait passer l'haltère dans les avant-bras (homme)
}

/* ---------- LOT 31 pour l'appli : mollets sur une jambe, curl Zottman ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: id, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Mollets sur une jambe : la jambe droite plie, le pied droit passe derrière la cheville gauche
  const uneJambe = n => { n.jambes.D = { fk: { flex: 4, abd: 2 }, genou: 75, cheville: 10 }; };
  V("mollets-une-jambe", "mollets", "Mollets sur une jambe, sur une marche", uneJambe, { recalageDe: "mollets" });   // la jambe d'appui fait le même trajet
  const LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D;
  V("mollets-une-jambe-haltere", "mollets-halteres", "Mollets sur une jambe, haltère dans la main", n => { uneJambe(n); n.bras.D = copie(LIBRE); n.bras.G.fk.abd = 20; },
    { recalageDe: "mollets", accessoires: [EXERCICES["mollets"].accessoires[0], { type: "haltere", main: "G" }] });
  // Curl Zottman : monter paumes vers le haut, tourner en haut, redescendre paumes vers le bas, retourner en bas
  const zot = n => { for (const c of ["G", "D"]) { n.bras[c].fk.abd = Math.max(n.bras[c].fk.abd, 17); if (n.t >= 0.45) n.bras[c].prono = 180; } };   // haltère en travers : bras écartés des cuisses
  E("curl-zottman", { ...copie(EXERCICES["curl-marteau"]), recalageDe: EXERCICES["curl-marteau"].recalageDe || "curl-biceps", nom: "Curl Zottman aux haltères",
    muscles: { p: ["biceps", "avant-bras"], s: ["deltoides"] },
    tempo: [[0, "Monter paumes vers le haut · 1 s"], [0.4, "En haut, tourner les paumes vers le bas"], [0.5, "Redescendre en 2 s, paumes en bas"]],
    cles: appl(EXERCICES["curl-marteau"].cles, n => { for (const c of ["G", "D"]) n.bras[c].prono = 0; zot(n); }),
    erreur: { ...copie(EXERCICES["curl-marteau"].erreur), cles: appl(EXERCICES["curl-marteau"].erreur.cles, n => { for (const c of ["G", "D"]) n.bras[c].prono = 0; zot(n); }) } });
  delete EXERCICES["curl-zottman"].clesFemme; delete EXERCICES["curl-zottman"].erreur.clesFemme;
}

/* ---------- LOT 32 pour l'appli : split squat à la barre, fente croisée aux haltères, développé Arnold ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BAS = bras2({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE });
  V("split-squat-barre", "split-squat", "Split squat, barre sur le dos", n => { n.bras = copie(BARRE); if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); },
    { accessoires: [{ type: "barre-olympique", main: "2" }], muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "adducteurs", "abdominaux", "trapezes"] } });
  V("fente-croisee-halteres", "fente-croisee", "Fente croisée aux haltères (curtsey)", n => { n.bras = copie(BAS); }, { accessoires: HALTERES });
  // Développé Arnold : en bas les paumes regardent le visage, mains devant les épaules ; elles tournent vers l'avant en montant
  const b = EXERCICES["developpe-militaire"], k0 = b.cles[0];
  const A = (t, x, y, z, paume) => ({ ...copie(k0), t, bras: bras2({ ...copie(k0.bras.G), ik: [x, y, z], paume, ...PRISE }) });
  const ARR = [0, 0, -1], LAT = [-1, 0, 0], AV = [0, 0, 1];
  E("developpe-arnold", { ...copie(b), recalageDe: b.recalageDe || "developpe-militaire", nom: "Développé Arnold aux haltères", affiche: 0.4,
    tempo: [[0, "Pousser en tournant les paumes vers l'avant · 1,5 s"], [0.4, "Bras tendus au-dessus de la tête"], [0.5, "Redescendre en tournant les paumes vers soi · 2 s"]],
    cles: [A(0, 17, 142, 25, ARR), A(0.2, 27, 166, 13, LAT), A(0.4, 17, 190, 4, AV), A(0.5, 17, 190, 4, AV), A(0.72, 27, 166, 13, LAT), A(0.95, 17, 142, 25, ARR)] });   // en bas, haltères devant le menton, pas dedans
  delete EXERCICES["developpe-arnold"].erreur; delete EXERCICES["developpe-arnold"].clesFemme;
}

/* ---------- LOT 33 pour l'appli : fentes latérales chargées, curl bras écartés, pullover à la barre ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, BAS = bras2({ fk: { flex: 2, abd: 7 }, coude: 4, prono: -85, ...PRISE });
  const dos = n => { n.bras = copie(BARRE); if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); };
  V("fente-laterale-halteres", "fente-laterale", "Fente latérale aux haltères", n => { n.bras = copie(BAS); }, { accessoires: HALTERES });
  V("fente-laterale-barre", "fente-laterale", "Fente latérale, barre sur le dos", dos, { accessoires: [{ type: "barre-olympique", main: "2" }] });
  // Curl « intérieur » : coudes écartés du buste, l'haltère monte vers l'épaule par l'extérieur
  V("curl-bras-ecartes", "curl-biceps", "Curl aux haltères, bras écartés", n => { for (const c of ["G", "D"]) { n.bras[c].fk.abd = 30; n.bras[c].coude = Math.min(n.bras[c].coude, 120); } });   // en haut, l'haltère s'arrête avant la poitrine
  // Pullover à la barre : mêmes trajets que l'haltère, mains à la largeur des épaules
  V("pullover-barre", "pullover-haltere", "Pullover à la barre", n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 22; },
    { accessoires: [copie(EXERCICES["pullover-haltere"].accessoires[0]), { type: "barre-olympique", main: "2" }] });
}

/* ---------- LOT 34 pour l'appli : hip thrust et pont fessier à l'haltère, fente avant aux kettlebells ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Un haltère posé en travers des hanches, tenu par les deux mains rapprochées (au lieu de la barre)
  const haltere = n => { const bas = n.t < 0.2 || n.t > 0.8;     // en bas, les cuisses remontent vers l'haltère : il passe plus haut
    for (const c of ["G", "D"]) { const b = n.bras[c]; b.ik[0] = Math.sign(b.ik[0]) * 17; b.ik[1] += bas ? 14 : 8; if (bas) b.ik[2] -= 4; } };   // mains sur les disques, haltère au-dessus des hanches
  const avec = base => [...EXERCICES[base].accessoires.filter(a => a.type !== "barre-olympique"), { type: "haltere", main: "2" }];
  V("hip-thrust-haltere", "hip-thrust", "Hip thrust à l'haltère", haltere, { accessoires: avec("hip-thrust") });
  V("hip-thrust-une-jambe-haltere", "hip-thrust-une-jambe", "Hip thrust sur une jambe à l'haltère", haltere, { accessoires: avec("hip-thrust-une-jambe") });
  V("pont-fessier-haltere", "pont-fessier-barre", "Pont fessier à l'haltère", haltere, { accessoires: avec("pont-fessier-barre") });
  // Fente avant aux kettlebells : bras pendants, une kettlebell dans chaque main
  const KETTLE = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  V("fente-avant-kettlebells", "fente-avant-halteres", "Fente avant aux kettlebells", n => { for (const c of ["G", "D"]) n.bras[c].fk.abd = 17; },
    { accessoires: [KETTLE("G"), KETTLE("D")] });
}

/* ---------- LOT 35 pour l'appli : squats sumo chargés, fentes et split squat en front rack ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const KETTLE = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  // Squat sumo : la charge pend entre les jambes, bras tendus, mains rapprochées
  const PEND = n => { const a = (n.racine.r[0] || 0) + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0);
    n.bras = bras2({ fk: { flex: a + 14, abd: -7 }, coude: 4, prono: -85, ...PRISE }); };   // la charge passe devant les cuisses
  V("squat-sumo-kettlebell", "squat-sumo", "Squat sumo à la kettlebell", PEND, { accessoires: [KETTLE("2")] });
  V("squat-sumo-haltere", "squat-sumo", "Squat sumo à l'haltère", PEND, { accessoires: [{ type: "haltere", main: "2" }] });
  const BARRE = EXERCICES["squat-barre"].cles[0].bras, FRONT = EXERCICES["front-squat"].cles[0].bras, BARRE_OLY = { type: "barre-olympique", main: "2" };
  const nuque = n => { if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, -4); };
  V("squat-sumo-barre", "squat-sumo", "Squat sumo, barre sur le dos", n => { n.bras = copie(BARRE); if (n.colonne?.cou) n.colonne.cou.flex = Math.max(n.colonne.cou.flex || 0, 4); }, { accessoires: [BARRE_OLY] });
  for (const [o, src] of [[EXERCICES["squat-sumo-barre"], EXERCICES["squat-sumo"]], [EXERCICES["squat-sumo-barre"].erreur, EXERCICES["squat-sumo"].erreur]])
    o.clesFemme = appl(src.cles, n => { n.bras = copie(BARRE); nuque(n); });    // femme (chignon) : nuque neutre ; homme : menton rentré
  // Front rack : la barre repose sur l'avant des épaules, coudes hauts (bras du front squat)
  const rack = n => { n.bras = copie(FRONT); if (n.colonne?.cou) n.colonne.cou.flex = Math.min(n.colonne.cou.flex || 0, -8); };   // menton relevé au-dessus de la barre
  V("fente-avant-front", "fente-avant", "Fente avant, barre devant (front rack)", rack, { accessoires: [BARRE_OLY] });
  V("fente-arriere-front", "fente-arriere", "Fente arrière, barre devant (front rack)", rack, { accessoires: [BARRE_OLY] });
  V("split-squat-front", "split-squat", "Split squat, barre devant (front rack)", rack, { accessoires: [BARRE_OLY] });
}

/* ---------- LOT 36 pour l'appli : prise goblet (haltère ou kettlebell contre la poitrine) sur fentes et squats ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Mains devant la poitrine (repère du goblet squat), suivant l'inclinaison du buste : haut 38 cm au-dessus du bassin, 24 cm devant
  const goblet = (x, h, d) => n => { const a = ((n.racine.r[0] || 0) + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0)) * D, [, y, z] = n.racine.p;
    n.bras = bras2({ ik: [x, y + h * Math.cos(a), z + d * Math.cos(a) + (h + 4) * Math.sin(a)], pole: [1, -1, 0.2], ...PRISE }); };
  const H = goblet(15, 38, 24), HALT = { accessoires: [{ type: "haltere", main: "2" }] };
  V("split-squat-goblet", "split-squat", "Split squat goblet (haltère contre la poitrine)", H, HALT);
  V("fente-croisee-goblet", "fente-croisee", "Fente croisée goblet, haltère", H, HALT);
  V("squat-bulgare-goblet", "squat-bulgare", "Squat bulgare goblet, haltère", H, { accessoires: [EXERCICES["squat-bulgare"].accessoires[0], { type: "haltere", main: "2" }] });
  V("squat-sumo-goblet", "squat-sumo", "Squat sumo goblet, haltère", H, HALT);
}

/* ---------- LOT 37 pour l'appli : squat sur banc et chaise au mur en goblet, soulevé de terre sumo à la kettlebell ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const V = (id, base, nom, f, def = {}) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f),
      erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  const goblet = n => { const a = ((n.racine.r[0] || 0) + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0)) * D, [, y, z] = n.racine.p;
    n.bras = bras2({ ik: [15, y + 38 * Math.cos(a), z + 24 * Math.cos(a) + 42 * Math.sin(a)], pole: [1, -1, 0.2], ...PRISE }); };
  const HALTERE = { type: "haltere", main: "2" };
  V("squat-banc-goblet", "squat-banc-halteres", "Squat sur banc goblet (haltère contre la poitrine)", goblet,
    { accessoires: [EXERCICES["squat-banc-halteres"].accessoires[0], HALTERE] });
  V("chaise-mur-goblet", "chaise-mur", "Chaise au mur avec un haltère contre la poitrine", goblet, { accessoires: [EXERCICES["chaise-mur"].accessoires[0], HALTERE] });
  // Soulevé de terre sumo : la charge entre les jambes, mains rapprochées
  const KETTLE = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  const serre = x => n => { for (const c of ["G", "D"]) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * x; };
  V("souleve-terre-sumo-kettlebell", "souleve-terre-sumo", "Soulevé de terre sumo à la kettlebell", n => { serre(6)(n); for (const c of ["G", "D"]) n.bras[c].ik[2] += 5; }, { accessoires: [KETTLE("2")] });   // la kettlebell passe devant les cuisses
}

/* ---------- LOT 38 pour l'appli : planche inversée ---------- */
{ // Planche inversée : sur le dos, appui sur les talons et les mains sous les épaules (doigts vers les pieds), corps aligné
  const P = (t, y, pitch, lomb = 0) => ({ t, racine: { p: [0, y, -6], r: [pitch, 0, 0] }, colonne: col(lomb, 0, 6),
    bras: bras2({ ik: [17, 3, -70], pole: [0.1, 1, 0.4], main: MAIN_SOL }),
    jambes: jambes2({ ik: [10, 7, 84], pole: [0, 1, 0], pied: [-20, 0, 0] }) });
  E("planche-inversee", {
    nom: "Planche inversée", duree: 8, reps: 2, affiche: 0.5, vue: "profil", recalageDe: "planche-inversee",
    camera: { cible: [0, 30, 5], dist: 400, el: 8 }, ombre: [0, 5, 80, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers", "ischios"], s: ["deltoides", "triceps", "lombaires", "abdominaux"] },
    tempo: [[0, "Tenir · bassin haut, corps aligné"]],
    cles: [P(0, 32, -81), P(0.95, 32, -81)],
    erreur: { texte: "le bassin s'affaisse vers le sol : les fessiers lâchent et le bas du dos se creuse.", zone: ["fessiers", "lombaires"],
      cles: [P(0, 24, -78, 12), P(0.95, 24, -78, 12)] } });
}

/* ---------- LOT 39 pour l'appli : crunch à genoux à la poulie haute ---------- */
{ // À genoux face à la poulie, la corde tenue de chaque côté de la tête ; le buste s'enroule vers les genoux, les hanches restent fixes
  const MACH = copie(EXERCICES["curl-poulie"].accessoires[0]);
  const P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 52, -36], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou),
    bras: bras2({ fk: { flex: 150, abd: 18 }, coude: 135, prono: 90, ...PRISE }),
    jambes: jambes2({ fk: { flex: pitch, abd: 4 }, genou: pitch + 98, cheville: 40 }) });   // cuisses verticales quel que soit le bassin
  E("crunch-poulie-genoux", {
    nom: "Crunch à genoux à la poulie haute", duree: 3, reps: 15, affiche: 0.4, vue: "profil", recalageDe: "crunch-poulie-genoux",
    camera: { cible: [0, 70, 15], dist: 430, el: 8 }, ombre: [0, 10, 80, 120],
    accessoires: [MACH, { type: "cable", de: [0, 215, 44], main: "2" }],
    muscles: { p: ["abdominaux"], s: ["obliques"] },
    tempo: [[0, "Enrouler le buste vers les genoux · 1 s"], [0.4, "Serrer les abdominaux"], [0.5, "Remonter en 2 s"]],
    cles: [P(0, 8, 0, 4, 0), P(0.4, 14, 26, 34, 18), P(0.5, 14, 26, 34, 18), P(0.95, 8, 0, 4, 0)],
    erreur: { texte: "les hanches reculent et le buste reste droit : on tire avec les bras et le poids du corps, pas avec les abdominaux.", zone: ["deltoides"],
      cles: [P(0, 8, 0, 4, 0), P(0.2, 17, 1, 5, 0), P(0.4, 26, 2, 6, 0), P(0.5, 26, 2, 6, 0), P(0.7, 17, 1, 5, 0), P(0.95, 8, 0, 4, 0)] } });
}

/* ---------- LOT 40 pour l'appli : développé à un bras à genoux (haltère, kettlebell) ---------- */
{ // Même pose à genoux que le crunch à la poulie (lot 39), buste droit ; les mains descendent d'autant que le bassin (99 -> 52 cm)
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const genoux = n => { n.racine.p = [0, 52, 0]; n.racine.r = [0, 0, 0]; n.colonne = col(0, 2, 0);
    n.jambes = jambes2({ fk: { flex: 0, abd: 4 }, genou: 104, cheville: 40 });
    for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[1] -= 47; };
  const KETTLE_DOS = main => machine([{ s: 8, p: [0, -4, -14], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 2.4, 9], p: [6, -2, -5], m: "fonte" }, { b: [2.4, 2.4, 9], p: [-6, -2, -5], m: "fonte" }], { main });
  const V = (id, base, nom, acc) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: id, nom, camera: { cible: [0, 80, 0], dist: 420, el: 6 }, accessoires: acc, cles: appl(b.cles, genoux) });
    delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; };   // l'erreur debout (dos cambré) ne se transpose pas à genoux
  V("developpe-genoux-un-bras", "developpe-militaire-un-bras", "Développé à un bras à genoux, haltère", [{ type: "haltere", main: "G" }]);
  V("developpe-genoux-un-bras-kettlebell", "developpe-kettlebell-un-bras", "Développé à un bras à genoux, kettlebell", [KETTLE_DOS("G")]);
  for (const k of EXERCICES["developpe-genoux-un-bras-kettlebell"].cles) if (k.bras.G.ik[1] < 115) k.bras.G.ik[2] += 4;   // en bas, la kettlebell reste derrière le poignet sans toucher le bras
}

/* ---------- LOT 41 pour l'appli : écarté incliné aux haltères ---------- */
{ // Même banc et même corps que le développé incliné ; les bras s'ouvrent en arc, coudes légèrement fléchis
  const b = EXERCICES["developpe-incline"];
  const K = (k, t, x, y, z) => ({ ...copie(k), t, bras: bras2({ ik: [x, y, z], pole: [1, -1, 0], ...PRISE }) });
  const fly = cles => cles && [K(cles[0], 0, 11, 128, -12), K(cles[1], 0.4, 54, 98, -16), K(cles[2], 0.5, 54, 98, -16), K(cles[3], 0.95, 11, 128, -12)];
  E("ecarte-incline", { ...copie(b), recalageDe: b.recalageDe || "developpe-incline", nom: "Écarté incliné aux haltères",
    muscles: { p: ["pectoraux"], s: ["deltoides", "biceps"] },
    tempo: [[0, "Ouvrir les bras en arc · 2 s"], [0.4, "Étirement des pectoraux"], [0.5, "Refermer en serrant · 1 s"]],
    cles: fly(b.cles), clesFemme: fly(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), texte: "les coudes se plient et les bras descendent trop bas : l'avant de l'épaule est étiré sous charge.", zone: ["deltoides"],
      cles: [K(b.cles[0], 0, 11, 128, -12), K(b.cles[1], 0.4, 50, 84, -20), K(b.cles[2], 0.5, 50, 84, -20), K(b.cles[3], 0.95, 11, 128, -12)] } });
  if (!EXERCICES["ecarte-incline"].clesFemme) delete EXERCICES["ecarte-incline"].clesFemme;
  delete EXERCICES["ecarte-incline"].erreur.clesFemme;
}

/* ---------- LOT 42 pour l'appli : allongé sur le ventre sur un banc incliné (rowing, oiseau) ---------- */
{ // Banc incliné retourné : la poitrine repose sur le dossier, les pieds au sol derrière ; les bras pendent à la verticale (flex = inclinaison)
  const T = 58, BANC = { type: "banc", dossier: 30, ry: 0, p0: [0, 0, 0] };
  const P = (t, bras) => ({ t, racine: { p: [0, 62, -18], r: [T, 0, 0] }, colonne: col(0, -2, -22), bras,
    jambes: jambes2({ ik: [16, 11, -72], pole: [0.2, 0, -1], pied: PIED_ORTEILS }) });
  const B = (flex, abd, coude, prono = 0) => bras2({ fk: { flex, abd }, coude, prono, ...PRISE });
  const ex = (id, nom, acc, muscles, tempo, bas, haut, faux) => E(id, {
    nom, duree: 3.5, reps: 12, affiche: 0.4, vue: "profil", recalageDe: id,
    camera: { cible: [0, 60, -5], dist: 430, el: 10 }, ombre: [0, -10, 80, 160], accessoires: [BANC, ...acc], muscles, tempo,
    cles: [P(0, bas), P(0.4, haut), P(0.5, haut), P(0.95, bas)],
    erreur: { texte: faux, zone: ["lombaires", "trapezes"], cles: [P(0, bas), { ...P(0.4, haut), colonne: col(-14, -10, -30) }, { ...P(0.5, haut), colonne: col(-14, -10, -30) }, P(0.95, bas)] } });
  const T1 = [[0, "Tirer · 1 s"], [0.4, "Serrer en haut"], [0.5, "Redescendre en 2 s"]];
  const decolle = "la poitrine décolle du banc et le dos se cambre : l'élan du buste remplace le travail des bras et du dos.";
  ex("rowing-incline-halteres", "Rowing sur banc incliné aux haltères", HALTERES, { p: ["dorsaux", "trapezes"], s: ["biceps", "deltoides"] }, T1,
    B(T, 12, 4), B(-8, 16, 100), decolle);
  ex("oiseau-incline", "Oiseau sur banc incliné aux haltères", HALTERES, { p: ["deltoides"], s: ["trapezes"] }, T1,
    B(T, 10, 15), B(T, 82, 15), decolle);
}

/* ---------- LOT 43 pour l'appli : élévation frontale en supination ---------- */
{
  const b = EXERCICES["elevation-frontale"], appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const sup = n => { for (const c of ["G", "D"]) { n.bras[c].prono = 0; n.bras[c].fk.abd = Math.max(n.bras[c].fk.abd || 0, 14); } };   // paumes vers l'avant, haltères en travers
  E("elevation-frontale-supination", { ...copie(b), recalageDe: b.recalageDe || "elevation-frontale", nom: "Élévation frontale paumes vers le haut",
    cles: appl(b.cles, sup), clesFemme: appl(b.clesFemme, sup), erreur: b.erreur && { ...copie(b.erreur), cles: appl(b.erreur.cles, sup), clesFemme: appl(b.erreur.clesFemme, sup) } });
  for (const o of [EXERCICES["elevation-frontale-supination"], EXERCICES["elevation-frontale-supination"].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
}

/* ---------- LOT 44 pour l'appli : banc décliné (développés) ---------- */
{ // Banc décliné : le dossier descend de 18° vers la tête ; bassin sur l'assise haute, pieds au sol devant ; bras en angles articulaires par rapport au buste
  const BANC = { type: "banc", dossier: -18, ry: 180, p0: [0, 0, 0] }, T = -108;
  const P = (t, flex, abd, coude) => ({ t, racine: { p: [0, 56, 20], r: [T, 0, 0] }, colonne: col(0, 0, 8),
    bras: bras2({ fk: { flex, abd }, coude, ...PRISE }), jambes: jambes2({ ik: [16, 8, 62], pole: [0.2, 1, 0.3], pied: PIED_PLAT(8) }) });
  const dev = (id, nom, acc, muscles) => E(id, {
    nom, duree: 3.5, reps: 10, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 55, 0], dist: 430, el: 12 }, ombre: [0, 0, 80, 170], accessoires: [BANC, ...acc], muscles,
    tempo: [[0, "Pousser · 1 s"], [0.4, "Bras tendus au-dessus de la poitrine"], [0.5, "Redescendre en 2 s"]],
    cles: [P(0, 18, 68, 88), P(0.4, 90, 12, 5), P(0.5, 90, 12, 5), P(0.95, 18, 68, 88)],
    erreur: { texte: "les coudes s'ouvrent à 90° et la charge descend vers le cou : l'avant des épaules est en danger.", zone: ["deltoides"],
      cles: [P(0, 5, 88, 95), P(0.4, 90, 12, 5), P(0.5, 90, 12, 5), P(0.95, 5, 88, 95)] } });
  const PECS = { p: ["pectoraux"], s: ["triceps", "deltoides"] };
  dev("developpe-decline-halteres", "Développé décliné aux haltères", HALTERES, PECS);
  dev("developpe-decline-barre", "Développé décliné à la barre", [{ type: "barre-olympique", main: "2" }], PECS);
  dev("developpe-decline-marteau", "Développé décliné aux haltères, prise neutre", HALTERES, { p: ["pectoraux", "triceps"], s: ["deltoides"] });
  // Écarté décliné : les bras s'ouvrent en arc, coudes légèrement fléchis
  E("ecarte-decline", { ...copie(EXERCICES["developpe-decline-halteres"]), recalageDe: "developpe-decline-halteres", nom: "Écarté décliné aux haltères",
    muscles: { p: ["pectoraux"], s: ["deltoides", "biceps"] },
    tempo: [[0, "Ouvrir les bras en arc · 2 s"], [0.4, "Étirement des pectoraux"], [0.5, "Refermer en serrant · 1 s"]],
    cles: [P(0, 90, 8, 15), P(0.4, 12, 82, 22), P(0.5, 12, 82, 22), P(0.95, 90, 8, 15)],
    erreur: { texte: "les coudes se plient et les bras descendent trop bas : l'avant de l'épaule est étiré sous charge.", zone: ["deltoides"],
      cles: [P(0, 90, 8, 15), P(0.4, 0, 88, 60), P(0.5, 0, 88, 60), P(0.95, 90, 8, 15)] } });
}

/* ---------- LOT 45 pour l'appli : crunch et relevé de buste sur banc décliné ---------- */
{ // Même banc décliné (lot 44) ; les jambes passent par-dessus le bout haut et les pieds se calent dessous ; mains croisées sur la poitrine
  const BANC = { type: "banc", dossier: -18, ry: 180, p0: [0, 0, 0] };
  const P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 56, 20], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou),
    bras: bras2({ fk: { flex: 10, abd: 22 }, coude: 140 }), jambes: jambes2({ ik: [12, 38, 67], pole: [0.2, 1, 0.3], pied: PIED_PLAT(0) }) });
  const ex = (id, nom, cles, faux) => E(id, {
    nom, duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: id,
    camera: { cible: [0, 55, 5], dist: 400, el: 10 }, ombre: [0, 0, 80, 170], accessoires: [BANC],
    muscles: { p: ["abdominaux"], s: ["obliques"] },
    tempo: [[0, "Enrouler le buste · 1 s"], [0.4, "Serrer les abdominaux"], [0.5, "Redescendre lentement · 2 s"]],
    cles, erreur: { texte: faux, zone: ["lombaires"], cles: cles.map(k => ({ ...copie(k), colonne: col(-6, 4, 0) })) } });
  ex("crunch-decline", "Crunch sur banc décliné", [P(0, -108, 0, 0, 8), P(0.4, -108, 12, 34, 18), P(0.5, -108, 12, 34, 18), P(0.95, -108, 0, 0, 8)],
    "le dos reste droit et la nuque tire : on lève la tête au lieu d'enrouler le buste.");
  ex("sit-up-decline", "Relevé de buste sur banc décliné", [P(0, -108, 0, 0, 8), P(0.2, -80, 10, 24, 14), P(0.4, -40, 10, 20, 10), P(0.5, -40, 10, 20, 10), P(0.7, -80, 10, 24, 14), P(0.95, -108, 0, 0, 8)],
    "le dos se cambre en montant : ce sont les fléchisseurs de hanche et les lombaires qui tirent, pas les abdominaux.");
}

/* ---------- LOT 49 pour l'appli : développés et écartés aux poulies basses ---------- */
{ // Même corps que la version aux haltères ; deux colonnes de poulie de chaque côté, le câble part du bas jusqu'à chaque poignée
  const C = (id, base, nom, z, x = 100) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom,
      accessoires: [...b.accessoires.filter(a => a.type !== "haltere"), machine([...PILE(x, z), ...PILE(-x, z)]),
        { type: "cable", de: [x - 6, 20, z], main: "G", poignee: 12 }, { type: "cable", de: [6 - x, 20, z], main: "D", poignee: 12 }] }); };
  C("developpe-couche-poulie", "developpe-couche-halteres", "Développé couché aux poulies", -36);
  C("developpe-incline-poulie", "developpe-incline", "Développé incliné aux poulies", -12);
  C("ecarte-poulie", "ecarte-halteres", "Écarté couché aux poulies", -36);
  C("ecarte-incline-poulie", "ecarte-incline", "Écarté incliné aux poulies", -12);
  C("ecarte-decline-poulie", "ecarte-decline", "Écarté décliné aux poulies", -30);
  C("developpe-militaire-poulie", "developpe-militaire", "Développé épaules debout aux poulies", 10, 80);
  C("developpe-militaire-alterne-poulie", "developpe-militaire-alterne", "Développé épaules debout alterné aux poulies", 10, 80);
}

/* ---------- LOT 50 pour l'appli : développé décliné, soulevé de terre et rowing un bras à la poulie ---------- */
{ // Une colonne de poulie devant (z) ; le câble remplace la barre ou l'haltère
  const F = (id, base, nom, acc) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...b.accessoires.filter(a => !a.main), ...acc] }); };
  F("developpe-decline-poulie", "developpe-decline-halteres", "Développé décliné aux poulies", [machine([...PILE(100, -30), ...PILE(-100, -30)]),
    { type: "cable", de: [94, 20, -30], main: "G", poignee: 12 }, { type: "cable", de: [-94, 20, -30], main: "D", poignee: 12 }]);
  F("souleve-de-terre-poulie", "souleve-de-terre", "Soulevé de terre à la poulie basse", [machine(PILE(0, 90)), { type: "cable", de: [0, 20, 84], main: "2", poignee: 44 }]);
  F("rowing-poulie-un-bras", "rowing-haltere", "Rowing un bras à la poulie basse", [machine(PILE(22, 110)), { type: "cable", de: [22, 20, 104], main: "G", poignee: 12 }]);
}

/* ---------- LOT 51 pour l'appli : développés et écarté à un bras aux poulies ---------- */
{
  // Un bras : la main droite, vide, repose le long du corps sur le banc ; seul le câble gauche reste
  const LIBRE = bras2({ fk: { flex: 0, abd: 14 }, coude: 5 }).D, appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const U = (id, base, nom) => { const s = EXERCICES[base], e = s.erreur, f = n => { n.bras.D = copie(LIBRE); };
    E(id, { ...copie(s), recalageDe: s.recalageDe || base, nom, accessoires: s.accessoires.filter(a => a.main !== "D"),
      cles: appl(s.cles, f), clesFemme: appl(s.clesFemme, f), erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme; };
  U("developpe-incline-poulie-un-bras", "developpe-incline-poulie", "Développé incliné à un bras à la poulie");
  U("developpe-decline-poulie-un-bras", "developpe-decline-poulie", "Développé décliné à un bras à la poulie");
  U("ecarte-decline-poulie-un-bras", "ecarte-decline-poulie", "Écarté décliné à un bras à la poulie");
}

/* ---------- LOT 52 pour l'appli : debout à la poulie, un bras (extension des triceps, curl inversé) ---------- */
{ // Une seule poignée dans la main gauche, la main droite pend le long du corps (comme curl-poulie-un-bras)
  const LIBRE = bras2({ fk: { flex: 6, abd: 8 }, coude: 10 }).D, appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const U = (id, base, nom) => { const s = EXERCICES[base], e = s.erreur, f = n => { n.bras.D = copie(LIBRE); };
    E(id, { ...copie(s), recalageDe: s.recalageDe || base, nom,
      accessoires: s.accessoires.map(a => a.type === "cable" ? { type: "cable", de: a.de, main: "G", poignee: 12 } : copie(a)),
      cles: appl(s.cles, f), clesFemme: appl(s.clesFemme, f), erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme; };
  U("triceps-poulie-un-bras", "triceps-poulie", "Extension des triceps à la poulie, un bras");
  U("curl-inverse-poulie-un-bras", "curl-inverse-poulie", "Curl inversé à la poulie basse, un bras");
}

/* ---------- LOT 53 pour l'appli : tirage entre les jambes à la poulie basse (pull-through) ---------- */
{ // Dos à la poulie, corde tenue à deux mains entre les cuisses ; même charnière de hanche que le soulevé de terre roumain
  const b = EXERCICES["souleve-roumain-barre"], appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const f = n => { for (const c of ["G", "D"]) {   // mains devant le bassin en haut, entre les genoux en bas ; pieds plus écartés pour le câble
    const m = n.bras[c], a = Math.min(1, Math.max(0, (76 - m.ik[1]) / 16));
    m.ik = [Math.sign(m.ik[0]) * 5, 80 - 25 * a, 18 - 6 * a]; n.jambes[c].ik[0] = Math.sign(n.jambes[c].ik[0]) * 20; } };
  E("pull-through-poulie", { ...copie(b), recalageDe: b.recalageDe || "souleve-roumain-barre", nom: "Tirage entre les jambes à la poulie (pull-through)",
    muscles: { p: ["fessiers", "ischios"], s: ["lombaires", "avant-bras"] },
    accessoires: [machine(PILE(0, -95)), { type: "cable", de: [0, 20, -89], main: "2", poignee: 10 }],
    cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f), erreur: b.erreur && { ...copie(b.erreur), cles: appl(b.erreur.cles, f), clesFemme: appl(b.erreur.clesFemme, f) } });
  for (const o of [EXERCICES["pull-through-poulie"], EXERCICES["pull-through-poulie"].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
}

/* ---------- LOT 54 pour l'appli : debout à la poulie basse, câble à la cheville (abduction, adduction, extension, flexion de hanche) ---------- */
{ // Debout sur la jambe droite ; la jambe gauche, sangle à la cheville, bouge seule ; une main tient la colonne, l'autre sur la hanche
  const HANCHE = s => ({ ik: [22 * s, 100, 0], pole: [s, -0.3, -1] }), TIENT = (x, z) => ({ ik: [x, 112, z], pole: [Math.sign(x), -1, 0], ...PRISE });
  const P = (t, flex, abd, bras, pitch = 0) => ({ t, racine: { p: [0, 99, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 0), bras,
    jambes: { G: jambes2({ fk: { flex, abd }, genou: 6, cheville: 15 }).G, D: DEBOUT.D } });
  const ex = (id, nom, pile, de, bras, muscles, repos, effort, pitch = 0) => E(id, {
    nom, duree: 3, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 90, 0], dist: 460, el: 6 }, ombre: [0, 0, 90, 90],
    accessoires: [machine(pile), { type: "cable", de, suit: ["chevilleG"] }], muscles,
    tempo: [[0, "Écarter la jambe · 1 s, buste immobile"], [0.4, "Tenir 1 s"], [0.5, "Revenir lentement · 2 s"]],
    cles: [P(0, ...repos, bras, pitch), P(0.4, ...effort, bras, pitch), P(0.5, ...effort, bras, pitch), P(0.95, ...repos, bras, pitch)],
    erreur: { texte: "le buste penche pour aller plus loin : ce sont les lombaires et les obliques qui font le mouvement.", zone: ["lombaires", "obliques"],
      cles: [P(0, ...repos, bras, pitch), { ...P(0.4, effort[0] * 1.4, effort[1] * 1.4, bras, pitch), colonne: col(0, -12, 0) },
        { ...P(0.5, effort[0] * 1.4, effort[1] * 1.4, bras, pitch), colonne: col(0, -12, 0) }, P(0.95, ...repos, bras, pitch)] } });
  ex("abduction-poulie", "Abduction de hanche debout à la poulie basse", PILE(-60, 40), [-60, 15, 34], bras2(HANCHE(1), TIENT(-40, 40)),
    { p: ["fessiers"], s: ["obliques"] }, [0, 2], [0, 34]);
  ex("adduction-poulie", "Adduction de hanche debout à la poulie basse", PILE(75, -45), [75, 15, -39], bras2(HANCHE(1), HANCHE(-1)),
    { p: ["adducteurs"], s: ["abdominaux"] }, [0, 26], [8, -8]);
  ex("extension-hanche-poulie", "Extension de hanche debout à la poulie basse (kickback)", PILE(0, 56), [0, 15, 50], bras2(TIENT(14, 46), TIENT(-14, 46)),
    { p: ["fessiers"], s: ["ischios", "lombaires"] }, [6, 4], [-30, 4], 8);
  ex("flexion-hanche-poulie", "Flexion de hanche debout à la poulie basse", PILE(0, -56), [0, 15, -50], bras2(HANCHE(1), HANCHE(-1)),
    { p: ["flechisseurs"], s: ["quadriceps", "abdominaux"] }, [-6, 4], [50, 4]);
}

/* ---------- LOT 55 pour l'appli : kickback des triceps à la poulie basse (un bras sur banc, deux bras debout) ---------- */
{ // Poulies basses sur les côtés, en avant : le câble passe à l'extérieur des jambes et remplace l'haltère
  const F = (id, base, nom, acc) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, vue: "3/4", accessoires: [...b.accessoires.filter(a => !a.main), ...acc] }); };   // de profil, la colonne cache le corps
  F("kickback-poulie", "kickback-haltere", "Kickback à un bras à la poulie basse", [machine(PILE(75, 40)), { type: "cable", de: [69, 20, 34], main: "G", poignee: 12 }]);
  F("kickback-poulie-debout", "kickback-halteres-debout", "Kickback debout à la poulie basse, deux bras", [machine([...PILE(95, 40), ...PILE(-95, 40)]),
    { type: "cable", de: [89, 20, 34], main: "G", poignee: 12 }, { type: "cable", de: [-89, 20, 34], main: "D", poignee: 12 }]);
}

/* ---------- LOT 56 pour l'appli : mollets debout à la poulie, rowing assis à un bras ---------- */
{ // Mollets : poignées tenues bras le long du corps, câbles venant des poulies basses de chaque côté
  const F = (id, base, nom, acc, def = {}) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, ...def, accessoires: [...b.accessoires.filter(a => !a.main), ...acc] }); };
  F("mollets-poulie", "mollets-halteres", "Mollets debout à la poulie basse", [machine([...PILE(95, 0), ...PILE(-95, 0)]),
    { type: "cable", de: [89, 20, 0], main: "G", poignee: 12 }, { type: "cable", de: [-89, 20, 0], main: "D", poignee: 12 }], { vue: "3/4" });
  F("mollets-une-jambe-poulie", "mollets-une-jambe-haltere", "Mollets sur une jambe à la poulie basse", [machine(PILE(95, 0)),
    { type: "cable", de: [89, 20, 0], main: "G", poignee: 12 }], { vue: "3/4" });
  // Rowing assis à un bras : la main droite repose sur la cuisse, une seule poignée
  const r = EXERCICES["rowing-assis"], appl = (cles, f) => cles && cles.map(k => { const n = copie(k); f(n); return n; });
  const g = n => { n.bras.D = bras2({ fk: { flex: 30, abd: 12 }, coude: 45 }).D; };
  E("rowing-assis-un-bras", { ...copie(r), recalageDe: r.recalageDe || "rowing-assis", nom: "Rowing assis à un bras à la poulie basse",
    accessoires: r.accessoires.map(a => a.type === "cable" ? { ...copie(a), main: "G", poignee: 12 } : copie(a)),
    cles: appl(r.cles, g), clesFemme: appl(r.clesFemme, g), erreur: r.erreur && { ...copie(r.erreur), cles: appl(r.erreur.cles, g), clesFemme: appl(r.erreur.clesFemme, g) } });
  for (const o of [EXERCICES["rowing-assis-un-bras"], EXERCICES["rowing-assis-un-bras"].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
}

/* ---------- LOT 57 pour l'appli : extension des triceps au-dessus de la tête à la poulie (deux bras, un bras) ---------- */
{ // Dos à la colonne ; le câble part d'une poulie réglée au-dessus de la tête, derrière, et file vers l'arrière au-dessus de la nuque
  const F = (id, base, nom, main) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...b.accessoires.filter(a => !a.main), machine(PILE(0, -62)),
      { type: "cable", de: [0, 190, -56], main, poignee: 12 }] }); };
  F("extension-nuque-poulie", "extension-triceps-nuque", "Extension des triceps au-dessus de la tête à la poulie", "2");
  F("extension-nuque-poulie-un-bras", "extension-nuque-un-bras", "Extension des triceps au-dessus de la tête à la poulie, un bras", "G");
}

/* ---------- LOT 58 pour l'appli : curl à la poulie haute, bras écartés (debout, assis) ---------- */
{ // Entre les deux colonnes du vis-à-vis, poulies hautes ; bras tendus à l'horizontale sur les côtés, les mains viennent vers les oreilles
  const ROT = 80, B = coude => bras2({ fk: { flex: 0, abd: 86, rot: ROT }, coude, prono: 0, ...PRISE });
  const ACC = [machine([...PILE(100, -10), ...PILE(-100, -10)]),
    { type: "cable", de: [94, 200, -6], main: "G", poignee: 12 }, { type: "cable", de: [-94, 200, -6], main: "D", poignee: 12 }];
  const ex = (id, nom, racine, jambes, acc) => { const P = (t, coude, abd = 86) => ({ t, racine: copie(racine), colonne: col(0, 0, 0), jambes,
      bras: bras2({ fk: { flex: 0, abd, rot: ROT }, coude, prono: 0, ...PRISE }) });
    E(id, { nom, duree: 3, reps: 12, affiche: 0.4, vue: "face", recalageDe: id,
      camera: { cible: [0, racine.p[1] + 40, 0], dist: 500, el: 6 }, ombre: [0, 0, 120, 100], accessoires: acc,
      muscles: { p: ["biceps"], s: ["deltoides", "avant-bras"] },
      tempo: [[0, "Plier les coudes, mains vers les oreilles · 1 s"], [0.4, "Serrer les biceps"], [0.5, "Tendre en 2 s"]],
      cles: [P(0, 10), P(0.4, 125), P(0.5, 125), P(0.95, 10)],
      erreur: { texte: "les coudes descendent pendant la flexion : les épaules lâchent et le biceps travaille moins.", zone: ["deltoides"],
        cles: [P(0, 10), P(0.4, 125, 62), P(0.5, 125, 62), P(0.95, 10)] } }); };
  ex("curl-poulie-haute", "Curl biceps à la poulie haute, bras écartés", { p: [0, 99, 0], r: [0, 0, 0] }, DEBOUT, ACC);
  const a = EXERCICES["developpe-epaules-assis"], k = a.cles[0];      // même banc et même assise que le développé assis
  ex("curl-poulie-haute-assis", "Curl biceps à la poulie haute, assis", k.racine, k.jambes,
    [...a.accessoires.filter(x => !x.main), ...ACC.slice(0, 1), ...ACC.slice(1).map(c => ({ ...c, de: [c.de[0], 170, c.de[2]] }))]);
  EXERCICES["curl-poulie-haute-assis"].cles.forEach((c, i) => { c.colonne = copie(k.colonne); EXERCICES["curl-poulie-haute-assis"].erreur.cles[i].colonne = copie(k.colonne); });
}

/* ---------- LOT 59 pour l'appli : flexion latérale debout (haltère, kettlebell, poulie, mains derrière la tête) ---------- */
{ // La colonne s'incline sur le côté (vers la main gauche chargée) ; le bassin reste droit, la main gauche glisse le long de la cuisse
  const LAT = (a, cou = 0) => ({ lomb: { flex: 0, lat: a * 0.55 }, thorax: { flex: 0, lat: a * 0.45 }, cou: { flex: cou, lat: -a * 0.2 } });   // lat positif : vers la gauche (côté chargé)
  const G = bras2({ fk: { flex: 4, abd: 22 }, coude: 6, prono: -85, ...PRISE }).G;   // la charge reste à côté de la cuisse
  const NUQUE = bras2({ fk: { flex: -55, abd: 85, rot: 85 }, coude: 160, doigts: 30 }), HANCHES = bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }, { ik: [-18, 105, 0], pole: [-1, -0.3, -1] });
  const ex = (id, nom, acc, brasG, brasD, extra = {}) => { const P = (t, a) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: LAT(a), jambes: DEBOUT,
      bras: { G: copie(brasG), D: brasD === HANCHES.D ? { ...copie(brasD), ik: [-19 + 0.2 * a, 110 + 0.2 * a, 2] } : copie(brasD) } });   // main sur la hanche : la cible suit le buste penché, sinon hors de portée
    E(id, { nom, duree: 3, reps: 12, affiche: 0.4, vue: "face", recalageDe: id,
      camera: { cible: [0, 110, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 70], accessoires: acc,
      muscles: { p: ["obliques"], s: ["lombaires", "abdominaux"] },
      tempo: [[0, "Descendre sur le côté · 2 s, sans pencher en avant"], [0.4, "Étirement du côté opposé"], [0.5, "Remonter et dépasser un peu le centre · 1 s"]],
      cles: [P(0, 0), P(0.4, 20), P(0.5, 20), P(0.75, -8), P(0.95, 0)],
      erreur: { texte: "le buste part en avant ou en arrière au lieu de rester de profil : les obliques ne travaillent plus seuls.", zone: ["lombaires"],
        cles: [P(0, 0), { ...P(0.4, 20), colonne: { ...LAT(20), lomb: { flex: 14, lat: 11 } } }, { ...P(0.5, 20), colonne: { ...LAT(20), lomb: { flex: 14, lat: 11 } } }, P(0.75, -8), P(0.95, 0)] }, ...extra }); };
  ex("flexion-laterale-haltere", "Flexion latérale à l'haltère", [{ type: "haltere", main: "G" }], G, HANCHES.D);
  EXERCICES["flexion-laterale-haltere"].erreur.cles.forEach(k => { k.bras.G.fk.abd += 8; });   // buste en avant : l'haltère s'écarte plus de la cuisse
  ex("flexion-laterale-kettlebell", "Flexion latérale au kettlebell", [copie(EXERCICES["rowing-kettlebell"].accessoires[1])], G, HANCHES.D);
  ex("flexion-laterale-poulie", "Flexion latérale à la poulie basse", [machine(PILE(78, 0)), { type: "cable", de: [72, 20, 0], main: "G", poignee: 12 }], G, HANCHES.D);
  ex("flexion-laterale-mains-nuque", "Flexion latérale debout, mains derrière la tête", [], NUQUE.G, NUQUE.D);
  // Lot 60 : sans charge, bras droit tendu au-dessus de la tête (on s'incline du côté opposé), deux bras joints, ou bras le long du corps
  const HAUT = bras2({ fk: { flex: 170, abd: 14 }, coude: 8, doigts: 10 }), JOINTS = bras2({ fk: { flex: 172, abd: 3 }, coude: 12, doigts: 10 });
  const LIBRES = bras2({ fk: { flex: 4, abd: 9 }, coude: 8 });
  ex("flexion-laterale-bras-leve", "Flexion latérale debout, un bras au-dessus de la tête", [], HANCHES.G, HAUT.D);
  ex("flexion-laterale-bras-joints", "Flexion latérale debout, mains jointes au-dessus de la tête", [], JOINTS.G, JOINTS.D);
  ex("flexion-laterale-bras-le-long", "Flexion latérale debout, bras le long du corps", [], LIBRES.G, LIBRES.D);
}

/* ---------- LOT 61 pour l'appli : élastique sous les pieds (curl, élévations, développé, rowing, oiseau, soulevé jambes tendues) ---------- */
{ // Même corps que la version aux haltères ; un élastique part de sous chaque pied (avant du pied) jusqu'à la poignée de la main du même côté
  const BANDE = 0xd04a3a;
  const B = (id, base, nom, cotes = ["G", "D"]) => { const b = EXERCICES[base], ik = b.cles[0].jambes.G.ik || [12, 8, 3];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...b.accessoires.filter(a => !a.main),
      ...cotes.map(c => ({ type: "cable", de: [(c === "G" ? 1 : -1) * ik[0], 1, ik[2] + 8], main: c, r: 0.9, couleur: BANDE, poignee: 10 }))] }); };
  B("curl-elastique", "curl-biceps", "Curl biceps à l'élastique");
  B("curl-marteau-elastique", "curl-marteau", "Curl marteau à l'élastique");
  B("curl-inverse-elastique", "curl-inverse-halteres", "Curl inversé à l'élastique");
  B("curl-alterne-elastique", "curl-alterne", "Curl alterné à l'élastique");
  B("elevation-laterale-elastique", "elevations-laterales", "Élévations latérales à l'élastique");
  B("elevation-frontale-elastique", "elevation-frontale", "Élévation frontale à l'élastique");
  B("developpe-epaules-elastique", "developpe-militaire", "Développé épaules debout à l'élastique");
  B("rowing-penche-elastique", "rowing-halteres", "Rowing buste penché à l'élastique");
  B("oiseau-elastique", "oiseau-halteres", "Oiseau buste penché à l'élastique");
  B("souleve-jambes-tendues-elastique", "souleve-roumain-halteres", "Soulevé de terre jambes tendues à l'élastique");
  B("rowing-debout-elastique", "rowing-debout-halteres", "Rowing debout à l'élastique");
}

/* ---------- LOT 62 pour l'appli : élastique accroché (poteau) à la place de la poulie ; rowing assis élastique autour des pieds ; kickback élastique ---------- */
{ // Un poteau remplace la colonne ; l'élastique part du même point d'accroche que le câble, un brin par main
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 10 });
  const POTEAU = (x, z) => machine([{ b: [7, 230, 7], p: [x, 115, z] }, { b: [30, 2, 30], p: [x, 1, z] }]);
  const A = (id, base, nom) => { const b = EXERCICES[base], c = b.accessoires.find(a => a.type === "cable"), [x, y, z] = c.de;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom,
      accessoires: [...b.accessoires.filter(a => !["poulie", "machine", "cable"].includes(a.type)), POTEAU(x, z + 6 * Math.sign(z)), brin([x + 2, y, z], "G"), brin([x - 2, y, z], "D")] }); };
  A("triceps-elastique", "triceps-poulie", "Extension des triceps à l'élastique accroché en haut");
  A("tirage-bras-tendus-elastique", "tirage-bras-tendus", "Tirage bras tendus à l'élastique");
  A("face-pull-elastique", "face-pull", "Face pull à l'élastique");
  // Rowing assis : l'élastique passe autour des pieds, posés sur la cale
  const r = EXERCICES["rowing-assis"], cale = r.accessoires.find(a => a.type === "machine").pieces.slice(-2);
  E("rowing-assis-elastique", { ...copie(r), recalageDe: r.recalageDe || "rowing-assis", nom: "Rowing assis à l'élastique",
    accessoires: [copie(r.accessoires[0]), machine(cale), brin([13, 26, 52], "G"), brin([-13, 26, 52], "D")] });
  // Kickback debout, buste penché : élastique sous les pieds
  const k = EXERCICES["kickback-halteres-debout"], ik = k.cles[0].jambes.G.ik || [12, 8, 3];
  E("kickback-elastique", { ...copie(k), recalageDe: k.recalageDe || "kickback-halteres-debout", nom: "Kickback des triceps à l'élastique",
    accessoires: [brin([ik[0], 1, ik[2] + 8], "G"), brin([-ik[0], 1, ik[2] + 8], "D")] });
}

/* ---------- LOT 63 pour l'appli : debout, élastique accroché derrière (développé et écarté, deux bras ou alterné) ---------- */
{ // Même posture que le vis-à-vis (buste un peu penché en avant) ; deux montants derrière, de chaque côté, à hauteur de poitrine
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 10 });
  const MONTANTS = machine([{ b: [7, 200, 7], p: [48, 100, -58] }, { b: [7, 200, 7], p: [-48, 100, -58] }, { b: [103, 6, 7], p: [0, 197, -58] }]);
  const acc = [MONTANTS, brin([45, 125, -54], "G"), brin([-45, 125, -54], "D")];
  const vv = EXERCICES["vis-a-vis"], k0 = vv.cles[0];
  const P = (t, g, d = g) => ({ t, racine: copie(k0.racine), colonne: copie(k0.colonne), jambes: copie(k0.jambes),
    bras: { G: { ik: g, pole: [1, -1, -0.3], ...PRISE }, D: { ik: [-d[0], d[1], d[2]], pole: [-1, -1, -0.3], ...PRISE } } });
  const POITRINE = [22, 130, 22], DEVANT = [12, 132, 62];
  const tempo = [[0, "Pousser devant soi · 1 s"], [0.4, "Bras tendus, sans bloquer"], [0.5, "Revenir en 2 s"]];
  const dev = (id, nom, cles) => E(id, { nom, duree: 3, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 115, 0], dist: 480, el: 6 }, ombre: [0, 0, 110, 140], accessoires: acc,
    muscles: { p: ["pectoraux"], s: ["triceps", "deltoides"] }, tempo, cles,
    erreur: { texte: "les coudes remontent à hauteur des épaules : l'avant des épaules force à la place des pectoraux.", zone: ["deltoides"],
      cles: cles.map(k => ({ ...copie(k), bras: { G: { ...k.bras.G, pole: [0.3, 1, -0.3] }, D: { ...k.bras.D, pole: [-0.3, 1, -0.3] } } })) } });
  dev("developpe-debout-elastique", "Développé debout à l'élastique", [P(0, POITRINE), P(0.4, DEVANT), P(0.5, DEVANT), P(0.95, POITRINE)]);
  dev("developpe-debout-alterne-elastique", "Développé debout alterné à l'élastique",
    [P(0, POITRINE), P(0.2, DEVANT, POITRINE), P(0.3, DEVANT, POITRINE), P(0.48, POITRINE), P(0.68, POITRINE, DEVANT), P(0.78, POITRINE, DEVANT), P(0.95, POITRINE)]);
  E("ecarte-debout-elastique", { ...copie(vv), recalageDe: vv.recalageDe || "vis-a-vis", nom: "Écarté debout à l'élastique", accessoires: acc });
}

/* ---------- LOT 64 pour l'appli : tirage vertical à l'élastique accroché en hauteur (à genoux, un bras, assis prise serrée) ---------- */
{ // Les bras du tirage vertical ; à genoux (genoux() du lot 40) les mains descendent de 9 cm et avancent de 8 cm avec le bassin
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 10 });
  const HAUT = (main = ["G", "D"]) => [machine([{ b: [7, 230, 7], p: [0, 115, 52] }, { b: [7, 7, 30], p: [0, 214, 40] }, { b: [30, 2, 30], p: [0, 1, 52] }]),
    ...main.map(c => brin([c === "G" ? 3 : -3, 212, 28], c))];
  const GEN = jambes2({ fk: { flex: 0, abd: 4 }, genou: 104, cheville: 40 });
  const LIBRE = bras2({ fk: { flex: 6, abd: 10 }, coude: 12 }).D;
  const K = (base, f = n => n) => EXERCICES[base].cles.map(k => { const n = copie(k);
    n.racine = { p: [0, 52, 0], r: [0, 0, 0] }; n.jambes = copie(GEN);   // bassin droit : sinon les pieds s'enfoncent
    for (const c of ["G", "D"]) n.bras[c].ik = [n.bras[c].ik[0], n.bras[c].ik[1] - 9, n.bras[c].ik[2] + 8];
    return f(n); });
  const ex = (id, nom, cles, acc, faux) => E(id, { ...copie(EXERCICES["tirage-vertical"]), recalageDe: id, nom, vue: "3/4",
    camera: { cible: [0, 100, 10], dist: 470, el: 6 }, ombre: [0, 0, 90, 140], accessoires: acc, cles,
    erreur: { texte: faux, zone: ["lombaires"], cles: cles.map(k => ({ ...copie(k), colonne: col(-16, -10, 0) })) } });
  const recule = "le buste bascule loin en arrière pour tirer : l'élan remplace le travail du dos.";
  ex("tirage-genoux-elastique", "Tirage vertical à genoux à l'élastique", K("tirage-vertical"), HAUT(), recule);
  ex("tirage-genoux-un-bras-elastique", "Tirage vertical à genoux à un bras à l'élastique", K("tirage-vertical", n => { n.bras.D = copie(LIBRE); return n; }), HAUT(["G"]), recule);
  // Assis sur le banc, prise serrée : même banc que le tirage vertical, sans la machine
  const s = EXERCICES["tirage-vertical-serre"];
  E("tirage-serre-assis-elastique", { ...copie(s), recalageDe: "tirage-serre-assis-elastique", nom: "Tirage vertical assis à l'élastique, prise serrée",
    accessoires: [copie(s.accessoires[0]), ...HAUT()] });
}

/* ---------- LOT 65 pour l'appli : mollets à l'élastique (deux pieds, un pied) ---------- */
{ // Même corps que les mollets aux haltères ; l'élastique passe sous l'avant des pieds, sur la marche, et remonte jusqu'aux mains
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 10 });
  const M = (id, base, nom, mains) => { const b = EXERCICES[base];
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...b.accessoires.filter(a => !a.main), ...mains.map(c => brin([c === "G" ? 14 : -14, 18.5, 12], c))] }); };
  M("mollets-elastique", "mollets-halteres", "Mollets debout à l'élastique", ["G", "D"]);
  M("mollets-une-jambe-elastique", "mollets-une-jambe-haltere", "Mollets sur une jambe à l'élastique", ["G"]);
}

/* ---------- LOT 66 pour l'appli : étirement des ischio-jambiers allongé (jambe tendue vers le plafond) ---------- */
{ // Même mise en place que genou-poitrine ; la jambe droite monte tendue, les mains la tiennent derrière la cuisse
  const g = EXERCICES["genou-poitrine"];
  const leve = k => { const n = copie(k); if (!n.jambes.D.fk) return n;
    n.jambes.D = { fk: { flex: 84, abd: 2 }, genou: 6, cheville: -8 };
    n.bras = { G: { ik: [-8, 62, 2], pole: [1, -1, 0], doigts: 70, phal: 80 }, D: { ik: [-22, 62, 2], pole: [-1, -1, 0], doigts: 70, phal: 80 } };
    return n; };
  E("etirement-ischios-allonge", { ...copie(g), recalageDe: "etirement-ischios-allonge", nom: "Étirement des ischio-jambiers allongé, jambe tendue", camera: { cible: [0, 45, 5], dist: 470, el: 12 },
    muscles: { p: ["ischios"], s: ["mollets"] }, cles: g.cles.map(leve) });
  const bas = d => k => { const n = copie(k); if (n.jambes.D.fk && n.jambes.D.fk.flex > 60) n.racine.p[1] -= d; return n; };   // jambe levée : le bassin redescend sur le tapis
  EXERCICES["etirement-ischios-allonge"].clesFemme = EXERCICES["etirement-ischios-allonge"].cles.map(bas(1.5));
  EXERCICES["etirement-ischios-allonge"].cles = EXERCICES["etirement-ischios-allonge"].cles.map(bas(3.5));
  if (EXERCICES["etirement-ischios-allonge"].erreur) delete EXERCICES["etirement-ischios-allonge"].erreur;
}

/* ---------- LOT 67 pour l'appli : posture du chameau (à genoux, cambré, mains sur les reins) ---------- */
{
  const GEN = jambes2({ fk: { flex: 0, abd: 6 }, genou: 104, cheville: 40 });
  const P = (t, lomb, thorax, cou, avance) => ({ t, racine: { p: [0, 52, avance], r: [0, 0, 0] }, colonne: col(lomb, thorax, cou), jambes: copie(GEN),
    bras: { G: { ik: [14, 72, -8], pole: [1, 0.3, -1], doigts: 20 }, D: { ik: [-14, 72, -8], pole: [-1, 0.3, -1], doigts: 20 } } });
  const ouvert = P(0.3, -22, -18, -24, 4);
  E("posture-chameau", { nom: "Posture du chameau (à genoux, mains sur les reins)", duree: 8, reps: 3, affiche: 0.5, vue: "profil", recalageDe: "posture-chameau",
    camera: { cible: [0, 80, 0], dist: 400, el: 6 }, ombre: [0, 0, 80, 120], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["pectoraux", "quadriceps"] },
    tempo: [[0, "Hanches au-dessus des genoux, mains sur les reins"], [0.3, "Pousser les hanches en avant, ouvrir la poitrine · respirer"], [0.8, "Revenir lentement"]],
    cles: [P(0, 0, 0, 0, 0), ouvert, { ...copie(ouvert), t: 0.8 }, P(0.95, 0, 0, 0, 0)],
    erreur: { texte: "la tête part en arrière et le bas du dos s'écrase : c'est la nuque et les lombaires qui plient, pas la poitrine qui s'ouvre.", zone: ["lombaires"],
      cles: [P(0, 0, 0, 0, 0), P(0.3, -34, -6, -40, 0), P(0.8, -34, -6, -40, 0), P(0.95, 0, 0, 0, 0)] } });
}

/* ---------- LOT 68 pour l'appli : étirement des poignets debout (bras tendu devant, l'autre main tire les doigts) ---------- */
{ // Bras gauche tendu devant à hauteur d'épaule ; la main droite vient sur les doigts gauches et les ramène vers soi
  const P = (t, prono, poignet, main, flex = 88) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), jambes: DEBOUT,
    bras: { G: { fk: { flex, abd: 4 }, coude: 3, prono, poignet, doigts: 0, phal: 0 }, D: { ik: main, pole: [-1, -1, 0], doigts: 40, phal: 30 } } });
  const ex = (id, nom, prono, poignet, main) => E(id, { nom, duree: 8, reps: 3, affiche: 0.5, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 120, 20], dist: 380, el: 6 }, ombre: [0, 0, 70, 80],
    muscles: { p: ["avant-bras"], s: [] },
    tempo: [[0, "Tendre le bras devant soi"], [0.25, "Ramener doucement les doigts vers soi · tenir en respirant"], [0.85, "Relâcher"]],
    cles: [P(0, prono, 0, [16, 112, 40]), P(0.25, prono, poignet, main), P(0.85, prono, poignet, main), P(0.95, prono, 0, [16, 112, 40])] });
  ex("etirement-poignet-flechisseurs", "Étirement des fléchisseurs du poignet (paume vers le haut)", 0, -75, [15, 132, 70]);
  ex("etirement-poignet-extenseurs", "Étirement des extenseurs du poignet (paume vers le bas)", 180, 75, [15, 126, 72]);
}

/* ---------- LOT 69 pour l'appli : étirements de la nuque debout (flexion, extension, avant-arrière, inclinaison, rotation) ---------- */
{ // Debout, épaules relâchées ; seule la tête bouge (cou : flex positif = menton vers la poitrine, lat positif = vers l'épaule gauche)
  const BRAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 }), TETE = { ik: [6, 172, 4], pole: [-0.5, 1, 0.3], doigts: 20 };
  const P = (t, cou, bras = BRAS) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: { lomb: { flex: 0 }, thorax: { flex: 0 }, cou }, jambes: DEBOUT, bras: copie(bras) });
  const ex = (id, nom, cles, muscles = { p: ["trapezes"], s: [] }) => E(id, { nom, duree: 8, reps: 3, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 140, 0], dist: 300, el: 4 }, ombre: [0, 0, 70, 70], muscles,
    tempo: [[0, "Épaules basses, dos droit"], [0.15, "Bouger la tête lentement · tenir en respirant"], [0.85, "Revenir au centre"]], cles });
  const N = { flex: 0 };
  ex("nuque-flexion", "Étirement de la nuque, menton vers la poitrine", [P(0, N), P(0.2, { flex: 38 }), P(0.85, { flex: 38 }), P(0.95, N)]);
  ex("nuque-extension", "Étirement de la nuque, regard vers le plafond", [P(0, N), P(0.2, { flex: -34 }), P(0.85, { flex: -34 }), P(0.95, N)]);
  ex("nuque-avant-arriere", "Étirement de la nuque, avant puis arrière", [P(0, N), P(0.2, { flex: 36 }), P(0.4, { flex: 36 }), P(0.6, { flex: -30 }), P(0.8, { flex: -30 }), P(0.95, N)]);
  const aide = { G: copie(BRAS.G), D: { ...TETE, ik: [6, 174, 2] } };
  ex("nuque-laterale", "Étirement de la nuque sur le côté, main sur la tête", [P(0, N), P(0.2, { flex: 0, lat: -32 }, aide), P(0.85, { flex: 0, lat: -32 }, aide), P(0.95, N)]);
  ex("nuque-rotation", "Rotation de la nuque d'un côté puis de l'autre", [P(0, N), P(0.2, { flex: 0, rot: 55 }), P(0.4, { flex: 0, rot: 55 }), P(0.6, { flex: 0, rot: -55 }), P(0.8, { flex: 0, rot: -55 }), P(0.95, N)]);
}

/* ---------- LOT 70 pour l'appli : étirements debout (bras au-dessus de la tête, ouverture de poitrine, coudes en arrière, genou contre la poitrine) ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0), jambes = DEBOUT) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne, jambes, bras: copie(bras) });
  const BAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 });
  const ex = (id, nom, cles, muscles, tempo) => E(id, { nom, duree: 8, reps: 3, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 120, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80], muscles, tempo, cles });
  const T = (a, b) => [[0, a], [0.2, b], [0.85, "Revenir doucement"]];
  // Bras tendus au-dessus de la tête, doigts croisés, poitrine ouverte
  const HAUT = bras2({ fk: { flex: 172, abd: 6 }, coude: 4, doigts: 40 });
  ex("bras-tendus-haut", "Étirement bras tendus au-dessus de la tête", [P(0, BAS), P(0.25, HAUT, col(0, -6, -10)), P(0.8, HAUT, col(0, -6, -10)), P(0.95, BAS)],
    { p: ["dorsaux", "deltoides"], s: ["pectoraux", "abdominaux"] }, T("Monter les bras", "S'étirer vers le haut, poitrine ouverte · respirer"));
  // Ouverture de poitrine dynamique : bras sur les côtés, devant, puis ramenés en arrière
  const COTES = bras2({ fk: { flex: 0, abd: 88 }, coude: 4 }), DEVANT = bras2({ fk: { flex: 88, abd: 6 }, coude: 4 }), ARRIERE = bras2({ fk: { flex: -18, abd: 84 }, coude: 4 });
  ex("ouverture-poitrine", "Ouverture de poitrine dynamique, bras tendus", [P(0, COTES), P(0.25, DEVANT), P(0.5, ARRIERE), P(0.75, DEVANT), P(0.95, COTES)],
    { p: ["pectoraux"], s: ["deltoides", "trapezes"] }, [[0, "Bras sur les côtés à hauteur d'épaules"], [0.25, "Ramener devant"], [0.5, "Ouvrir loin en arrière"]]);
  // Mains derrière la tête, coudes tirés vers l'arrière
  const NUQUE = d => bras2({ fk: { flex: d, abd: 85, rot: 85 }, coude: 160, doigts: 30 });
  ex("coudes-arriere", "Étirement mains derrière la tête, coudes en arrière", [P(0, NUQUE(-30)), P(0.25, NUQUE(-62)), P(0.8, NUQUE(-62)), P(0.95, NUQUE(-30))],
    { p: ["pectoraux"], s: ["trapezes", "deltoides"] }, T("Mains derrière la tête", "Tirer les coudes en arrière, omoplates serrées"));
  // Debout sur la jambe gauche, genou droit ramené contre la poitrine avec les deux mains
  const GENOU = { G: DEBOUT.G, D: { fk: { flex: 112, abd: 4 }, genou: 125, cheville: 10 } };
  const TIENT = { G: { ik: [-3, 92, 40], pole: [1, -1, 0], doigts: 70, phal: 80 }, D: { ik: [-17, 92, 40], pole: [-1, -1, 0], doigts: 70, phal: 80 } };
  ex("genou-poitrine-debout", "Genou contre la poitrine, debout", [P(0, BAS), P(0.25, TIENT, col(0, 0, 0), GENOU), P(0.8, TIENT, col(0, 0, 0), GENOU), P(0.95, BAS)],
    { p: ["fessiers", "lombaires"], s: ["ischios"] }, T("Debout sur une jambe", "Tirer le genou contre la poitrine · tenir en respirant"));
}

/* ---------- LOT 71 pour l'appli : cercles de bras, cercles de coudes, dos rond bras devant, étirement bras levé en rotation ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0)) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne, jambes: DEBOUT, bras: copie(bras) });
  const BAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 });
  const ex = (id, nom, cles, muscles, tempo, duree = 8) => E(id, { nom, duree, reps: 3, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 120, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80], muscles, tempo, cles });
  // Cercles de bras : bras tendus sur les côtés, la main décrit un cercle (avant puis arrière)
  const tour = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(2 * Math.PI * i / n) * r, Math.sin(2 * Math.PI * i / n) * r));
  const CERCLE = (t, a, b) => P(t, bras2({ fk: { flex: a, abd: 86 + b }, coude: 4 }));
  const cercles = (r, f) => [...tour(8, r, (a, b) => [a, b]), ...tour(8, r, (a, b) => [a, -b])].map(([a, b], i) => f(0.06 + i * 0.055, a, b));
  ex("cercles-bras", "Cercles de bras, bras tendus sur les côtés", [P(0, BAS), CERCLE(0.03, 14, 0), ...cercles(14, CERCLE), P(0.97, BAS)],
    { p: ["deltoides"], s: ["trapezes"] }, [[0, "Bras sur les côtés à hauteur d'épaules"], [0.06, "Petits cercles vers l'avant"], [0.5, "Puis vers l'arrière"]]);
  // Cercles de coudes : bouts des doigts sur les épaules, les coudes dessinent de grands cercles
  const COUDE = (t, a, b) => P(t, bras2({ fk: { flex: 12 + a, abd: 78 + b, rot: 20 }, coude: 155, doigts: 30 }));   // rot 60 : mains aux oreilles ; IK aux épaules : coudes collés au corps
  ex("cercles-coudes", "Cercles de coudes, doigts sur les épaules", [P(0, BAS), COUDE(0.03, 24, 0), ...cercles(24, COUDE), P(0.97, BAS)],
    { p: ["deltoides"], s: ["trapezes", "pectoraux"] }, [[0, "Doigts sur les épaules"], [0.06, "Grands cercles avec les coudes vers l'avant"], [0.5, "Puis vers l'arrière"]]);
  // Dos rond, bras tendus devant : on pousse les mains loin devant et on arrondit le haut du dos
  const DEVANT = bras2({ fk: { flex: 86, abd: 4 }, coude: 4, doigts: 40 });
  const ROND = col(4, 22, 18), DEVANT_ROND = bras2({ fk: { flex: 110, abd: 4 }, coude: 4, doigts: 40 });   // le buste penche de 26° : les bras gardent l'horizontale
  ex("dos-rond-bras-devant", "Étirement du haut du dos, bras tendus devant", [P(0, BAS), P(0.2, DEVANT), P(0.35, DEVANT_ROND, ROND), P(0.8, DEVANT_ROND, ROND), P(0.95, BAS)],
    { p: ["trapezes", "dorsaux"], s: ["deltoides"] }, [[0, "Pieds écartés largeur de hanches"], [0.2, "Bras tendus devant à hauteur de poitrine"], [0.35, "Arrondir le haut du dos, écarter les omoplates · respirer"], [0.85, "Revenir doucement"]]);
  // Bras droit levé, le haut du corps s'incline vers la gauche en tournant
  const LEVE = { G: { fk: { flex: 3, abd: 8 }, coude: 8 }, D: { fk: { flex: 170, abd: 2 }, coude: 6 } };
  const PENCHE = { lomb: { flex: 0, lat: 13, rot: -6 }, thorax: { flex: 0, lat: 13, rot: -6 }, cou: { flex: 0, lat: 2 } };   // lat positif : vers la gauche, loin du bras levé
  ex("etirement-bras-leve-rotation", "Étirement bras levé, inclinaison et rotation", [P(0, BAS), P(0.2, LEVE), P(0.4, LEVE, PENCHE), P(0.8, LEVE, PENCHE), P(0.95, BAS)],
    { p: ["dorsaux", "obliques"], s: ["deltoides"] }, [[0, "Pieds écartés largeur d'épaules"], [0.2, "Lever un bras au-dessus de la tête"], [0.4, "S'incliner et tourner du côté opposé · respirer"], [0.85, "Revenir doucement"]]);
}

/* ---------- LOT 72 pour l'appli : inclinaison bras sur les côtés, ischios talon devant, pliure jambes croisées, demi-squat avec inclinaison ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0), jambes = DEBOUT, racine = { p: [0, 99, 0], r: [0, 0, 0] }) => ({ t, racine: copie(racine), colonne, jambes: copie(jambes), bras: copie(bras) });
  const BAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 });
  const ex = (id, nom, cles, muscles, tempo, o = {}) => E(id, { nom, duree: 10, reps: 3, affiche: 0.3, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 110, 0], dist: 460, el: 6 }, ombre: [0, 0, 80, 90], muscles, tempo, cles, ...o });
  const LAT = a => ({ lomb: { flex: 0, lat: a }, thorax: { flex: 0, lat: a }, cou: { flex: 0, lat: a * 0.15 } });   // lat positif : vers la gauche
  // Debout, bras tendus sur les côtés, le buste s'incline d'un côté puis de l'autre
  const CROIX = bras2({ fk: { flex: 0, abd: 88 }, coude: 4 });
  ex("inclinaison-bras-cotes", "Inclinaison latérale, bras tendus sur les côtés", [P(0, BAS), P(0.1, CROIX), P(0.25, CROIX, LAT(13)), P(0.45, CROIX, LAT(13)), P(0.55, CROIX), P(0.7, CROIX, LAT(-13)), P(0.88, CROIX, LAT(-13)), P(0.97, BAS)],
    { p: ["obliques", "dorsaux"], s: ["deltoides"] }, [[0, "Pieds largeur d'épaules, bras sur les côtés"], [0.25, "S'incliner d'un côté · tenir en respirant"], [0.7, "Puis de l'autre côté"]]);
  // Talon droit posé devant, pointe relevée ; le buste descend dos plat depuis les hanches
  const TALON = { G: { ik: [12, 8, -20], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }, D: { ik: [-12, 8, 48], pole: [0, 0, 1], pied: [-35, 0, 0] } };
  const PLIE = { p: [0, 90, -12], r: [34, 0, 0] }, DROIT = { p: [0, 94, -8], r: [0, 0, 0] };
  const MAINS = bras2({ fk: { flex: 20, abd: 6 }, coude: 10 });
  ex("ischios-talon-devant", "Étirement des ischio-jambiers, talon devant", [P(0, BAS), P(0.15, BAS, col(0, 0, 0), TALON, DROIT), P(0.35, MAINS, col(0, 0, 4), TALON, PLIE), P(0.8, MAINS, col(0, 0, 4), TALON, PLIE), P(0.97, BAS)],
    { p: ["ischios"], s: ["mollets", "lombaires"] }, [[0, "Poser un talon devant, pointe du pied relevée"], [0.35, "Descendre le buste dos plat · tenir en respirant"], [0.85, "Remonter doucement"]], { vue: "profil" });
  // Pliure avant pieds croisés
  const CROISE = { G: { ik: [-3, 8, 7], pole: [0.2, 0, 1], pied: PIED_PLAT(0) }, D: { ik: [6, 8, -5], pole: [-0.2, 0, 1], pied: PIED_PLAT(0) } };
  const PEND = bras2({ fk: { flex: 30, abd: 6 }, coude: 8 });
  ex("pliure-avant-jambes-croisees", "Pliure avant debout, pieds croisés", [P(0, BAS, col(0, 0, 0), CROISE, { p: [0, 97.5, 0], r: [0, 0, 0] }), P(0.3, PEND, col(20, 14, 12), CROISE, { p: [0, 94, -12], r: [70, 0, 0] }), P(0.8, PEND, col(20, 14, 12), CROISE, { p: [0, 94, -12], r: [70, 0, 0] }), P(0.97, BAS, col(0, 0, 0), CROISE, { p: [0, 97.5, 0], r: [0, 0, 0] })],
    { p: ["ischios"], s: ["mollets", "lombaires"] }, [[0, "Croiser un pied devant l'autre"], [0.3, "Se pencher en avant, tête relâchée · respirer"], [0.85, "Remonter lentement"]], { vue: "profil" });
  // Demi-squat jambes écartées, un bras monte et le buste s'incline de l'autre côté, puis l'inverse
  const LARGE = jambes2({ ik: [26, 8, 6], pole: [0.4, 0, 1], pied: PIED_PLAT(20) }), BASSIN = { p: [0, 84, 0], r: [8, 0, 0] };
  const HANCHES = bras2({ ik: [22, 100, 0], pole: [1, 0, -1], doigts: 20 });
  const D_HAUT = { G: copie(HANCHES.G), D: { fk: { flex: 170, abd: 2 }, coude: 6 } }, G_HAUT = { G: { fk: { flex: 170, abd: 2 }, coude: 6 }, D: copie(HANCHES.D) };
  const DH = { ...LAT(12), lomb: { flex: 6, lat: 12 } }, GH = { ...LAT(-12), lomb: { flex: 6, lat: -12 } };
  const Q = (t, bras, colonne) => P(t, bras, colonne, LARGE, BASSIN);
  ex("demi-squat-inclinaison", "Demi-squat, bras levé et inclinaison sur le côté", [P(0, HANCHES, col(0, 0, 0), LARGE, { p: [0, 96.5, 0], r: [0, 0, 0] }), Q(0.12, HANCHES, col(6, 0, 0)), Q(0.3, D_HAUT, DH), Q(0.45, HANCHES, col(6, 0, 0)), Q(0.63, G_HAUT, GH), Q(0.8, HANCHES, col(6, 0, 0)), P(0.95, HANCHES, col(0, 0, 0), LARGE, { p: [0, 96.5, 0], r: [0, 0, 0] })],
    { p: ["obliques", "quadriceps"], s: ["fessiers", "dorsaux"] }, [[0, "Pieds plus larges que les épaules"], [0.12, "Descendre en demi-squat, buste droit"], [0.3, "Lever un bras et s'incliner de l'autre côté"], [0.63, "Puis de l'autre côté"]], { vue: "face" });
}

/* ---------- LOT 73 pour l'appli : rotation du buste debout, mains jointes dans le dos, squat profond coudes aux genoux, fléchisseurs de hanche debout ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0), jambes = DEBOUT, racine = { p: [0, 99, 0], r: [0, 0, 0] }) => ({ t, racine: copie(racine), colonne, jambes: copie(jambes), bras: copie(bras) });
  const BAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 });
  const ex = (id, nom, cles, muscles, tempo, o = {}) => E(id, { nom, duree: 10, reps: 3, affiche: 0.3, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 110, 0], dist: 460, el: 6 }, ombre: [0, 0, 80, 90], muscles, tempo, cles, ...o });
  const ROT = -80;   // rotation interne : avant-bras à l'horizontale devant la poitrine (0 : mains au visage)
  // Rotation du buste : avant-bras croisés devant la poitrine, le haut du corps tourne d'un côté puis de l'autre, bassin de face
  const CROISES = bras2({ fk: { flex: 82, abd: 12, rot: ROT }, coude: 100, doigts: 20 });
  ex("rotation-buste-debout", "Rotation du buste debout, bras à hauteur de poitrine", [P(0, BAS), P(0.1, CROISES), P(0.25, CROISES, col(0, 0, 0, 60)), P(0.42, CROISES, col(0, 0, 0, 60)), P(0.52, CROISES), P(0.67, CROISES, col(0, 0, 0, -60)), P(0.85, CROISES, col(0, 0, 0, -60)), P(0.97, BAS)],
    { p: ["obliques"], s: ["lombaires", "dorsaux"] }, [[0, "Pieds largeur d'épaules, bras à hauteur de poitrine"], [0.25, "Tourner le haut du corps, hanches de face · tenir"], [0.67, "Puis de l'autre côté"]]);
  // Mains jointes dans le dos, bras tendus qui s'éloignent du corps, poitrine ouverte
  const DOS = h => ({ G: { ik: [3, h, -30 - (h - 78) * 1.5], pole: [1, -0.3, 0], doigts: 50, phal: 40 }, D: { ik: [-3, h, -30 - (h - 78) * 1.5], pole: [-1, -0.3, 0], doigts: 50, phal: 40 } });
  ex("mains-jointes-dos", "Étirement mains jointes dans le dos", [P(0, BAS), P(0.2, DOS(78)), P(0.4, DOS(90), col(0, -6, -4)), P(0.8, DOS(90), col(0, -6, -4)), P(0.95, BAS)],
    { p: ["pectoraux", "deltoides"], s: ["biceps"] }, [[0, "Joindre les mains derrière le dos"], [0.4, "Tendre les bras et les éloigner du dos, poitrine ouverte · respirer"], [0.85, "Relâcher"]], { vue: "profil" });
  // Squat profond, talons au sol, mains jointes devant la poitrine et coudes qui poussent les genoux
  const LARGE = jambes2({ ik: [20, 8, 4], pole: [0.7, 0, 1], pied: PIED_PLAT(22) }), DEBOUT_L = { p: [0, 97, 0], r: [0, 0, 0] };
  const BAS_SQ = { p: [0, 36, -8], r: [22, 0, 0] }, PRIERE = bras2({ ik: [3, 74, 30], pole: [1, -1, 0], doigts: 0 });
  ex("squat-profond-coudes", "Squat profond, coudes contre les genoux", [P(0, BAS, col(0, 0, 0), LARGE, DEBOUT_L), P(0.3, PRIERE, col(12, 2, -10), LARGE, BAS_SQ), P(0.8, PRIERE, col(12, 2, -10), LARGE, BAS_SQ), P(0.97, BAS, col(0, 0, 0), LARGE, DEBOUT_L)],
    { p: ["adducteurs", "fessiers"], s: ["mollets", "lombaires"] }, [[0, "Pieds un peu plus larges que les épaules, pointes vers l'extérieur"], [0.3, "Descendre en squat profond, talons au sol, coudes contre les genoux · respirer"], [0.85, "Remonter doucement"]]);
  // Fléchisseurs de hanche debout : pas en avant, bassin rentré, hanches poussées vers l'avant
  const DECALE = { G: { ik: [13, 8, 34], pole: [0.2, 0, 1], pied: PIED_PLAT(4) }, D: { ik: [-13, 17, -42], pole: [0, 0, 1], pied: [42, 0, 0] } };
  const HANCHES = bras2({ ik: [22, 100, 0], pole: [1, 0, -1], doigts: 20 });
  ex("flechisseurs-hanche-debout", "Étirement des fléchisseurs de hanche, debout en fente", [P(0, HANCHES), P(0.2, HANCHES, col(0, 0, 0), DECALE, { p: [0, 92, -4], r: [0, 0, 0] }), P(0.4, HANCHES, col(-4, 0, 0), DECALE, { p: [0, 86, 4], r: [-6, 0, 0] }), P(0.8, HANCHES, col(-4, 0, 0), DECALE, { p: [0, 86, 4], r: [-6, 0, 0] }), P(0.95, HANCHES)],
    { p: ["flechisseurs"], s: ["quadriceps", "fessiers"] }, [[0, "Mains sur les hanches"], [0.2, "Un grand pas en avant"], [0.4, "Rentrer le bassin, serrer la fesse arrière, avancer les hanches · tenir"], [0.85, "Revenir"]], { vue: "profil" });
}

/* ---------- LOT 74 pour l'appli : cambrure debout, cercles de hanches, cercles de genoux, bras enroulés, petit soldat ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0), jambes = DEBOUT, racine = { p: [0, 99, 0], r: [0, 0, 0] }) => ({ t, racine: copie(racine), colonne, jambes: copie(jambes), bras: copie(bras) });
  const BAS = bras2({ fk: { flex: 3, abd: 8 }, coude: 8 });
  const ex = (id, nom, cles, muscles, tempo, o = {}) => E(id, { nom, duree: 8, reps: 3, affiche: 0.3, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 110, 0], dist: 460, el: 6 }, ombre: [0, 0, 80, 90], muscles, tempo, cles, ...o });
  const HANCHES = bras2({ ik: [22, 100, 0], pole: [1, 0, -1], doigts: 20 });
  const tour = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n)));
  // Cambrure debout : mains sur les reins, hanches poussées en avant, buste qui part en arrière
  const REINS = bras2({ ik: [14, 96, -10], pole: [1, 0.3, -1], doigts: 20 });
  ex("cambrure-debout", "Cambrure debout, mains sur les reins", [P(0, BAS), P(0.15, REINS), P(0.4, REINS, col(-16, -12, -14), DEBOUT, { p: [0, 98, 4], r: [0, 0, 0] }), P(0.8, REINS, col(-16, -12, -14), DEBOUT, { p: [0, 98, 4], r: [0, 0, 0] }), P(0.95, BAS)],
    { p: ["abdominaux"], s: ["flechisseurs", "pectoraux"] }, [[0, "Mains sur les reins"], [0.15, "Serrer les fessiers, pousser les hanches en avant"], [0.4, "Pencher le buste en arrière doucement · respirer"], [0.85, "Revenir"]], { vue: "profil" });
  // Cercles de hanches : pieds écartés, mains sur les hanches, le bassin dessine un grand cercle
  const ECART = jambes2({ ik: [18, 8, 3], pole: [0.3, 0, 1], pied: PIED_PLAT(10) });
  ex("cercles-hanches", "Cercles de hanches, mains sur les hanches", tour(8, (c, s2) => P(0.05 + (Math.atan2(s2, c) / (2 * Math.PI) + 1) % 1 * 0.9, HANCHES, col(-c * 4, 0, 0), ECART, { p: [s2 * 7, 97, c * 6], r: [0, 0, -s2 * 4] })).map((k, i) => ({ ...k, t: 0.03 + i * 0.1175 })),
    { p: ["lombaires", "obliques"], s: ["fessiers"] }, [[0, "Pieds un peu plus larges que les épaules, mains sur les hanches"], [0.03, "Dessiner un grand cercle avec le bassin"]], { vue: "face" });
  // Cercles de genoux : pieds joints, genoux fléchis, mains sur les genoux, les genoux tournent ensemble
  const JOINTS = jambes2({ ik: [7, 8, 3], pole: [0, 0, 1], pied: PIED_PLAT(0) });
  const GENOUX = bras2({ ik: [9, 56, 22], pole: [1, -0.4, 0], doigts: 40 });
  ex("cercles-genoux", "Cercles de genoux, mains sur les genoux", tour(8, (c, s2) => P(0, { G: { ...GENOUX.G, ik: [9 + s2 * 6, 56, 22 + c * 3] }, D: { ...GENOUX.D, ik: [-9 + s2 * 6, 56, 22 + c * 3] } }, col(24, 10, -10),
      { G: { ...JOINTS.G, pole: [s2 * 0.6, 0, 1] }, D: { ...JOINTS.D, pole: [s2 * 0.6, 0, 1] } }, { p: [-s2 * 3, 86 + c * 2, -12], r: [26, 0, 0] })).map((k, i) => ({ ...k, t: 0.03 + i * 0.1175 })),
    { p: ["quadriceps"], s: ["mollets"] }, [[0, "Pieds joints, genoux fléchis, mains sur les genoux"], [0.03, "Faire tourner les genoux en cercle, puis dans l'autre sens"]]);
  // Bras enroulés : bras grands ouverts, puis enroulés autour du corps, mains sur le haut du dos
  const OUVERTS = bras2({ fk: { flex: 0, abd: 88 }, coude: 6 });
  const ENROULES = { G: { ik: [-12, 132, -8], pole: [0.3, -1, 0], doigts: 20 }, D: { ik: [12, 128, -6], pole: [-0.3, -1, 0], doigts: 20 } };
  ex("bras-enroules", "Bras ouverts puis enroulés autour du corps", [P(0, BAS), P(0.15, OUVERTS), P(0.35, ENROULES, col(0, 8, 4)), P(0.55, OUVERTS), P(0.75, ENROULES, col(0, 8, 4)), P(0.95, OUVERTS)],
    { p: ["trapezes", "deltoides"], s: ["pectoraux"] }, [[0, "Bras grands ouverts"], [0.35, "Enrouler les bras, mains sur le haut du dos"], [0.55, "Ouvrir à nouveau"]], { duree: 4 });
  // Petit soldat : bras tendus devant, une jambe tendue monte vers les mains, puis l'autre
  const DEVANT = bras2({ fk: { flex: 88, abd: 6 }, coude: 4 });
  const KICK = c => { const j = copie(DEBOUT); j[c] = { fk: { flex: 100, abd: 2 }, genou: 4, cheville: 10 }; return j; };
  ex("petit-soldat", "Petit soldat, jambe tendue vers les mains", [P(0, DEVANT), P(0.22, DEVANT, col(4, 0, 0), KICK("D")), P(0.45, DEVANT), P(0.72, DEVANT, col(4, 0, 0), KICK("G")), P(0.95, DEVANT)],
    { p: ["ischios"], s: ["flechisseurs", "fessiers"] }, [[0, "Bras tendus devant"], [0.22, "Lancer une jambe tendue vers les mains"], [0.72, "Puis l'autre"]], { duree: 3, vue: "profil" });
}

/* ---------- LOT 75 pour l'appli : étirements au bâton (inclinaison, derrière le dos, rotation sur les épaules, passage par-dessus la tête) ---------- */
{
  const P = (t, bras, colonne = col(0, 0, 0)) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne, jambes: DEBOUT, bras: copie(bras) });
  const BATON = { type: "barre-olympique", main: "2", baton: true, l: 150 };
  const ex = (id, nom, cles, muscles, tempo, o = {}) => E(id, { nom, duree: 8, reps: 3, affiche: 0.3, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 120, 0], dist: 480, el: 6 }, ombre: [0, 0, 80, 90], accessoires: [copie(BATON)], muscles, tempo, cles, ...o });
  const DEVANT = bras2({ ik: [28, 98, 18], pole: [1, -1, 0], doigts: 88, phal: 95, pouce: 80 });
  const HAUT = bras2({ fk: { flex: 0, abd: 150 }, coude: 4, doigts: 88, phal: 95, pouce: 80 });   // flex 168 + abd : bras croisés au-dessus de la tête
  const LAT = a => ({ lomb: { flex: 0, lat: a }, thorax: { flex: 0, lat: a }, cou: { flex: 0, lat: a * 0.15 } });   // lat positif : vers la gauche
  // Bâton tenu bras tendus au-dessus de la tête, le buste s'incline d'un côté puis de l'autre
  ex("baton-inclinaison", "Inclinaison latérale, bâton au-dessus de la tête", [P(0, DEVANT), P(0.12, HAUT), P(0.3, HAUT, LAT(13)), P(0.45, HAUT, LAT(13)), P(0.55, HAUT), P(0.72, HAUT, LAT(-13)), P(0.87, HAUT, LAT(-13)), P(0.97, DEVANT)],
    { p: ["dorsaux", "obliques"], s: ["deltoides"] }, [[0, "Bâton dans les mains, prise large"], [0.12, "Monter le bâton bras tendus"], [0.3, "S'incliner d'un côté · tenir"], [0.72, "Puis de l'autre"]]);
  // Bâton derrière le dos, bras tendus, qu'on éloigne du corps
  const DOS = h => ({ G: { ik: [24, h, -26 - (h - 80) * 1.4], pole: [1, -0.3, 0], doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-24, h, -26 - (h - 80) * 1.4], pole: [-1, -0.3, 0], doigts: 88, phal: 95, pouce: 80 } });
  ex("baton-derriere-dos", "Bâton derrière le dos, bras tendus vers l'arrière", [P(0, DOS(80)), P(0.3, DOS(90), col(0, -6, -4)), P(0.8, DOS(90), col(0, -6, -4)), P(0.95, DOS(80))],
    { p: ["pectoraux", "deltoides"], s: ["biceps"] }, [[0, "Tenir le bâton derrière le dos, bras tendus"], [0.3, "Éloigner le bâton du dos, poitrine ouverte · respirer"], [0.85, "Redescendre"]], { vue: "profil" });
  // Bâton posé sur le haut du dos, rotation du buste d'un côté puis de l'autre, bassin de face
  const NUQUE = copie(EXERCICES["squat-barre"].cles[0].bras);
  for (const c of ["G", "D"]) { NUQUE[c].fk.abd = 58; delete NUQUE[c].paume; }   // abd 70 : bâton 1 cm dans la tête
  ex("baton-rotation", "Rotation du buste, bâton sur les épaules", [P(0, NUQUE, col(0, 0, 8)), P(0.2, NUQUE, col(0, 0, 8, 60)), P(0.4, NUQUE, col(0, 0, 8, 60)), P(0.5, NUQUE, col(0, 0, 8)), P(0.7, NUQUE, col(0, 0, 8, -60)), P(0.9, NUQUE, col(0, 0, 8, -60)), P(0.97, NUQUE, col(0, 0, 8))],
    { p: ["obliques"], s: ["lombaires", "dorsaux"] }, [[0, "Bâton sur le haut du dos, hanches de face"], [0.2, "Tourner le haut du corps · tenir"], [0.7, "Puis de l'autre côté"]], { vue: "face", camera: { cible: [0, 125, 0], dist: 440, el: 14 } });
  // Passage du bâton par-dessus la tête : prise très large, bras tendus, de devant les cuisses jusque derrière le dos
  // Mains sur un cercle autour des épaules (bras tendus, prise large) : angle 0 = devant à hauteur d'épaules, 90 = au-dessus, 200 = derrière
  const ARC = a => { const r = a * Math.PI / 180, y = 142 + 58 * Math.sin(r), z = 58 * Math.cos(r);
    return { G: { ik: [52, y, z], pole: [1, 0, -0.3], doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-52, y, z], pole: [-1, 0, -0.3], doigts: 88, phal: 95, pouce: 80 } }; };
  ex("baton-passe-dessus", "Passage du bâton par-dessus la tête (prise large)", [-70, 0, 60, 90, 130, 180, 130, 90, 60, 0, -70].map((a, i) => P(0.03 + i * 0.094, ARC(a))),
    { p: ["deltoides", "pectoraux"], s: ["trapezes"] }, [[0, "Prise très large, bâton devant les cuisses"], [0.2, "Monter bras tendus au-dessus de la tête"], [0.5, "Passer derrière si les épaules le permettent"], [0.6, "Revenir devant"]], { vue: "profil" });
}

/* ---------- LOT 79 pour l'appli : haussements d'épaules (shrugs) aux haltères et à la barre ---------- */
{ // Debout, bras tendus qui pendent ; seules les épaules montent vers les oreilles (bras.hausse, en cm) puis redescendent
  const P = (t, h, x, z, lourd) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), jambes: DEBOUT,
    bras: { G: { ik: [x, 76 + h, z], pole: [0.2, 0, -1], hausse: h, doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-x, 76 + h, z], pole: [-0.2, 0, -1], hausse: h, doigts: 88, phal: 95, pouce: 80 } } });
  const ex = (id, nom, x, z, acc) => E(id, { nom, duree: 2.5, reps: 12, affiche: 0.5, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 120, 0], dist: 420, el: 6 }, ombre: [0, 0, 80, 80], accessoires: acc, muscles: { p: ["trapezes"], s: ["avant-bras"] },
    tempo: [[0, "Bras tendus, charge qui pend"], [0.3, "Monter les épaules vers les oreilles"], [0.5, "Marquer un temps en haut"], [0.6, "Redescendre lentement"]],
    cles: [P(0, 0, x, z), P(0.3, 7, x, z), P(0.5, 7, x, z), P(0.85, 0, x, z)] });
  ex("haussement-halteres", "Haussements d'épaules aux haltères", 26, 4, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]);
  ex("haussement-barre", "Haussements d'épaules à la barre", 24, 16.5, [{ type: "barre-olympique", main: "2" }]);
  ex("haussement-barre-large", "Haussements d'épaules à la barre, prise large", 36, 16.5, [{ type: "barre-olympique", main: "2" }]);
  ex("haussement-barre-dos", "Haussements d'épaules, barre derrière le dos", 24, -14, [{ type: "barre-olympique", main: "2" }]);
  ex("haussement-smith", "Haussements d'épaules à la Smith machine", 24, 16.5, [{ type: "barre-olympique", main: "2" },
    machine([{ b: [8, 200, 8], p: [92, 100, 16.5] }, { b: [8, 200, 8], p: [-92, 100, 16.5] }, { b: [200, 8, 8], p: [0, 200, 16.5] }])]);
  ex("haussement-sans-poids", "Haussements d'épaules sans charge", 22, 2, []);
  for (const id of ["haussement-barre-dos"]) for (const k of EXERCICES[id].cles) for (const c of ["G", "D"]) k.bras[c].pole = [c === "G" ? 0.2 : -0.2, 0, 1];
}

/* ---------- LOT 80 pour l'appli : haussements d'épaules à la poulie, à l'élastique, assis aux haltères, Smith barre derrière, kettlebells ---------- */
{
  const P = (t, h, x, z, racine = { p: [0, 99, 0], r: [0, 0, 0] }, jambes = DEBOUT, bas = 76) => ({ t, racine: copie(racine), colonne: col(0, 0, 0), jambes: copie(jambes),
    bras: { G: { ik: [x, bas + h, z], pole: [0.2, 0, -1], hausse: h, doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-x, bas + h, z], pole: [-0.2, 0, -1], hausse: h, doigts: 88, phal: 95, pouce: 80 } } });
  const ex = (id, nom, x, z, acc, o = {}) => E(id, { nom, duree: 2.5, reps: 12, affiche: 0.5, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 115, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80], accessoires: acc, muscles: { p: ["trapezes"], s: ["avant-bras"] },
    tempo: [[0, "Bras tendus, charge qui pend"], [0.3, "Monter les épaules vers les oreilles"], [0.5, "Marquer un temps en haut"], [0.6, "Redescendre lentement"]],
    cles: [0, 7, 7, 0].map((h, i) => P([0, 0.3, 0.5, 0.85][i], h, x, z, o.racine, o.jambes, o.bas)) });
  const poulies = EXERCICES["mollets-poulie"].accessoires.filter(a => a.type !== "marche").map(copie);
  ex("haussement-poulie", "Haussements d'épaules à la poulie basse", 26, 4, poulies);
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 10 });
  ex("haussement-elastique", "Haussements d'épaules à l'élastique", 24, 6, [brin([16, 1, 6], "G"), brin([-16, 1, 6], "D")]);
  const assis = EXERCICES["developpe-epaules-assis"], k0 = assis.cles[0];
  ex("haussement-assis-halteres", "Haussements d'épaules assis aux haltères", 27, 4, [copie(assis.accessoires[0]), { type: "haltere", main: "G" }, { type: "haltere", main: "D" }],
    { racine: k0.racine, jambes: k0.jambes, bas: k0.racine.p[1] - 23 });
  ex("haussement-smith-dos", "Haussements d'épaules à la Smith, barre derrière", 24, -14, [{ type: "barre-olympique", main: "2" },
    machine([{ b: [8, 200, 8], p: [92, 100, -14] }, { b: [8, 200, 8], p: [-92, 100, -14] }, { b: [200, 8, 8], p: [0, 200, -14] }])]);
  for (const k of EXERCICES["haussement-smith-dos"].cles) for (const c of ["G", "D"]) k.bras[c].pole = [c === "G" ? 0.2 : -0.2, 0, 1];
  const kettle = c => ({ ...copie(EXERCICES["rowing-kettlebell"].accessoires[1]), main: c });
  ex("haussement-kettlebells", "Haussements d'épaules aux kettlebells", 30, 4, [kettle("G"), kettle("D")]);
}

/* ---------- LOT 82 pour l'appli : élastiques (pull-through accroché, curl des poignets inversé, presse Pallof, rotations d'épaule) ---------- */
{
  const BANDE = 0xd04a3a, brin = (de, main, poignee = 10) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee });
  const POTEAU = (x, z, h = 230) => machine([{ b: [7, h, 7], p: [x, h / 2, z] }, { b: [30, 2, 30], p: [x, 1, z] }]);
  // Pull-through : poteau derrière, l'élastique part du point d'accroche bas de la poulie
  const pt = EXERCICES["pull-through-poulie"];
  E("pull-through-elastique", { ...copie(pt), recalageDe: pt.recalageDe || "pull-through-poulie", nom: "Pull-through à l'élastique",
    accessoires: [POTEAU(0, -95), brin([2, 20, -89], "G"), brin([-2, 20, -89], "D")] });
  // Curl des poignets inversé assis : l'élastique passe sous l'avant des pieds et remonte aux mains
  const cp = EXERCICES["curl-poignets-inverse-barre"];
  E("curl-poignets-inverse-elastique", { ...copie(cp), recalageDe: cp.recalageDe || "curl-poignets-inverse-barre", nom: "Curl des poignets inversé à l'élastique",
    accessoires: [...cp.accessoires.filter(a => a.type !== "barre-olympique"), brin([16, 1, 56], "G"), brin([-16, 1, 56], "D")] });
  // Debout, de profil par rapport au poteau (à droite) : bras à hauteur de poitrine
  const P = (t, bras) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), jambes: jambes2({ ik: [16, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }), bras: copie(bras) });
  const ex = (id, nom, cles, acc, muscles, tempo) => E(id, { nom, duree: 3, reps: 12, affiche: 0.5, vue: "face", recalageDe: id,
    camera: { cible: [0, 115, 0], dist: 470, el: 8 }, ombre: [0, 0, 80, 80], accessoires: acc, muscles, tempo, cles });
  // Presse Pallof : mains jointes contre le sternum, on tend les bras devant sans laisser le buste tourner vers le poteau
  const MAINS = z => ({ G: { ik: [2, 122, z], pole: [1, -1, 0], doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-2, 122, z], pole: [-1, -1, 0], doigts: 88, phal: 95, pouce: 80 } });
  ex("pallof-elastique", "Presse Pallof à l'élastique", [P(0, MAINS(16)), P(0.35, MAINS(50)), P(0.6, MAINS(50)), P(0.9, MAINS(16))],
    [POTEAU(-75, 20, 160), brin([-72, 122, 20], "G", 0), brin([-72, 122, 20], "D", 0)],
    { p: ["abdominaux", "obliques"], s: ["pectoraux", "deltoides"] }, [[0, "De profil par rapport à l'accroche, mains contre le sternum"], [0.35, "Tendre les bras devant, sans tourner"], [0.6, "Revenir lentement"]]);
  // Rotations d'épaule, coude au corps plié à 90° : l'avant-bras s'ouvre vers l'extérieur ou se ferme vers le ventre
  const ROT = r => ({ G: { fk: { flex: 0, abd: 8, rot: r }, coude: 90, doigts: 88, phal: 95, pouce: 80 }, D: { fk: { flex: 3, abd: 8 }, coude: 8 } });
  ex("rotation-externe-elastique", "Rotation externe de l'épaule à l'élastique", [P(0, ROT(-60)), P(0.4, ROT(40)), P(0.55, ROT(40)), P(0.9, ROT(-60))],
    [POTEAU(-75, 30, 160), brin([-72, 104, 30], "G")], { p: ["deltoides"], s: ["trapezes"] },
    [[0, "Coude collé au corps, plié à 90°, avant-bras devant le ventre"], [0.4, "Ouvrir l'avant-bras vers l'extérieur"], [0.55, "Revenir lentement"]]);
  ex("rotation-interne-elastique", "Rotation interne de l'épaule à l'élastique", [P(0, ROT(40)), P(0.4, ROT(-60)), P(0.55, ROT(-60)), P(0.9, ROT(40))],
    [POTEAU(75, 30, 160), brin([72, 104, 30], "G")], { p: ["deltoides", "pectoraux"], s: [] },
    [[0, "Coude collé au corps, plié à 90°, avant-bras ouvert vers l'extérieur"], [0.4, "Ramener l'avant-bras devant le ventre"], [0.55, "Revenir lentement"]]);
}

/* ---------- LOT 83 pour l'appli : presse Pallof en squat, en fente, et verticale ---------- */
{
  const BANDE = 0xd04a3a, brin = (de, main) => ({ type: "cable", de, main, r: 0.9, couleur: BANDE, poignee: 0 });
  const POTEAU = (x, z, h = 160) => machine([{ b: [7, h, 7], p: [x, h / 2, z] }, { b: [30, 2, 30], p: [x, 1, z] }]);
  const ACC = () => [POTEAU(-75, 20), brin([-72, 122, 20], "G"), brin([-72, 122, 20], "D")];
  const MAINS = (y, z, x = y > 150 ? 6 : 2) => ({ G: { ik: [x, y, z], pole: [1, -1, 0], doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-x, y, z], pole: [-1, -1, 0], doigts: 88, phal: 95, pouce: 80 } });   // au-dessus de la tête : mains un peu écartées, sinon les poignets se croisent
  const LARGE = jambes2({ ik: [17, 8, 4], pole: [0.35, 0, 1], pied: PIED_PLAT(10) });
  const P = (t, rac, jambes, bras, colonne = col(0, 0, 0)) => ({ t, racine: copie(rac), colonne, jambes: copie(jambes), bras: copie(bras) });
  const ex = (id, nom, cles, tempo, muscles = { p: ["abdominaux", "obliques"], s: ["quadriceps", "fessiers"] }) => E(id, { nom, duree: 4, reps: 10, affiche: 0.45, vue: "face", recalageDe: id,
    camera: { cible: [0, 105, 0], dist: 480, el: 8 }, ombre: [0, 0, 80, 90], accessoires: ACC(), muscles, tempo, cles });
  const HAUT = { p: [0, 97, 0], r: [0, 0, 0] }, BAS = { p: [0, 66, -8], r: [16, 0, 0] };
  // Squat bras tendus : l'élastique tire sur le côté pendant toute la descente
  ex("pallof-squat-elastique", "Squat en tenant la presse Pallof", [P(0, HAUT, LARGE, MAINS(122, 50)), P(0.4, BAS, LARGE, MAINS(90, 46), col(6, 0, -4)), P(0.55, BAS, LARGE, MAINS(90, 46), col(6, 0, -4)), P(0.95, HAUT, LARGE, MAINS(122, 50))],
    [[0, "De profil par rapport à l'accroche, bras tendus devant"], [0.4, "Descendre en squat sans laisser les bras tourner"], [0.55, "Remonter"]]);
  // Fente sur place, bras tendus
  const FENTE = { G: { ik: [15, 8, 32], pole: [0.2, 0, 1], pied: PIED_PLAT(4) }, D: { ik: [-15, 17, -44], pole: [0, 0, 1], pied: [42, 0, 0] } };
  const F_HAUT = { p: [0, 92, -6], r: [0, 0, 0] }, F_BAS = { p: [0, 62, -6], r: [0, 0, 0] };
  ex("pallof-fente-elastique", "Fente sur place en tenant la presse Pallof", [P(0, F_HAUT, FENTE, MAINS(118, 46)), P(0.4, F_BAS, FENTE, MAINS(88, 44)), P(0.55, F_BAS, FENTE, MAINS(88, 44)), P(0.95, F_HAUT, FENTE, MAINS(118, 46))],
    [[0, "Fente, de profil par rapport à l'accroche, bras tendus"], [0.4, "Descendre le genou arrière, buste droit, sans tourner"], [0.55, "Remonter"]]);
  // Presse Pallof verticale : des mains contre la poitrine jusqu'au-dessus de la tête
  ex("pallof-verticale-elastique", "Presse Pallof verticale à l'élastique", [P(0, HAUT, LARGE, MAINS(122, 16)), P(0.4, HAUT, LARGE, MAINS(186, 8)), P(0.55, HAUT, LARGE, MAINS(186, 8)), P(0.95, HAUT, LARGE, MAINS(122, 16))],
    [[0, "De profil par rapport à l'accroche, mains contre la poitrine"], [0.4, "Pousser les mains au-dessus de la tête sans pencher"], [0.55, "Redescendre"]], { p: ["abdominaux", "obliques"], s: ["deltoides"] });
}

/* ---------- LOT 84 pour l'appli : abdos au sol (crunch croisé, vélo) ---------- */
{
  const k0 = EXERCICES["pont-fessier"].cles[0];       // allongé sur le dos, bassin au sol
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  const CAM = { cible: [0, 28, 5], dist: 320, el: 12 };
  const reach = f => bras2({ fk: { flex: f, abd: 12 }, coude: 20 });   // bras tendus vers les genoux (loin de la tête, pas de pénétration)

  // Crunch croisé : on enroule le buste en tournant d'un côté puis de l'autre
  {
    const P = (t, thorax, rot) => ({ t, racine: copie(k0.racine), colonne: col(thorax * 0.2, thorax, 14, rot), jambes: copie(k0.jambes), bras: reach(18 + thorax * 0.7) });
    const bas = P(0, 0, 0);
    E("crunch-croise", {
      nom: "Crunch croisé", duree: 3.5, reps: 12, affiche: 0.3, vue: "3/4",
      camera: CAM, ombre: [0, 0, 70, 180], accessoires: MAT,
      muscles: { p: ["obliques", "abdominaux"], s: [] },
      tempo: [[0, "Enrouler le buste en tournant d'un côté · 1 s"], [0.3, "Serrer"], [0.5, "Revenir"], [0.72, "Puis l'autre côté"]],
      cles: [bas, P(0.3, 32, 26), P(0.42, 32, 26), P(0.5, 0, 0), P(0.72, 32, -26), P(0.82, 32, -26), { ...copie(bas), t: 0.95 }],
      erreur: { texte: "le buste ne tourne pas et on tire sur la nuque : ce sont les épaules qui montent, pas les obliques.", zone: ["trapezes"],
        cles: [bas, { ...P(0.3, 30, 4), colonne: col(2, 30, 40, 4) }, P(0.5, 0, 0), { ...copie(bas), t: 0.95 }] }
    });
  }

  // Vélo (air bike) : un genou revient pendant que l'autre jambe se tend, le buste tourne vers le genou plié
  {
    const dedans = { ik: [11, 42, 20], pole: [0.2, 1, -0.5], cheville: -10 };
    const tendu = { ik: [13, 22, 72], pole: [0.2, 0.4, 1], cheville: -10 };
    const basG = { ik: [13, 8, 78], pole: [0.2, 0.2, 1], cheville: -10 };
    const RAC = d => ({ ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - d, k0.racine.p[2]] });   // dos à plat sur le tapis (le bassin féminin descend moins)
    const P = (d, t, rot, gIn) => ({ t, racine: RAC(d), colonne: col(6, 28, 12, rot),
      jambes: { G: copie(gIn ? dedans : tendu), D: copie(gIn ? tendu : dedans) }, bras: reach(30) });
    const cles = d => [P(d, 0, 26, true), P(d, 0.22, 26, true), P(d, 0.3, 26, true), P(d, 0.5, -26, false), P(d, 0.72, -26, false), P(d, 0.8, -26, false)];
    const err = d => [{ ...P(d, 0, 26, true), jambes: { G: copie(dedans), D: copie(basG) } }, { ...P(d, 0.5, -26, false), jambes: { G: copie(basG), D: copie(dedans) } }];
    E("velo-abdos", {
      nom: "Vélo (abdos)", duree: 4, reps: 20, affiche: 0.25, vue: "3/4",
      camera: { cible: [0, 32, 8], dist: 360, el: 14 }, ombre: [0, 0, 80, 180], accessoires: MAT,
      muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] },
      tempo: [[0, "Genou gauche vers la poitrine, buste tourné · pédaler"], [0.5, "Changer de côté sans poser les pieds"]],
      cles: cles(5), clesFemme: cles(3.5),
      erreur: { texte: "les pieds descendent presque au sol et le bas du dos se cambre : garder les jambes hautes et le dos plaqué.", zone: ["lombaires"],
        cles: err(5), clesFemme: err(2.5) }
    });
  }
}

/* ---------- LOT 85 pour l'appli : abdos au sol, genoux en l'air (crunch genoux levés, cocoons) ---------- */
{
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  const CAM = { cible: [0, 30, 6], dist: 330, el: 12 };
  const reach = f => bras2({ fk: { flex: f, abd: 12 }, coude: 20 });
  const RAC = d => ({ ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - d, k0.racine.p[2]] });   // dos à plat sur le tapis (le bassin féminin descend moins)

  // Crunch genoux levés : cuisses immobiles au-dessus du bassin, on enroule le haut du dos
  {
    const TABLE = jambes2({ ik: [12, 52, 42], pole: [0.1, 1, -0.5], cheville: -10 });
    const P = (d, t, thorax) => ({ t, racine: RAC(d), colonne: col(thorax * 0.2, thorax, 12), jambes: copie(TABLE), bras: reach(18 + thorax * 0.7) });
    const cles = d => [P(d, 0, 0), P(d, 0.4, 34), P(d, 0.5, 34), { ...P(d, 0.95, 0) }];
    // erreur : on tire sur la nuque (cou très fléchi) et le buste monte peu — les jambes ne bougent pas, donc l'appui au sol est le même
    const err = d => [P(d, 0, 0), { ...P(d, 0.4, 10), colonne: col(2, 10, 46) }, { ...P(d, 0.5, 10), colonne: col(2, 10, 46) }, { ...P(d, 0.95, 0) }];
    E("crunch-genoux-leves", {
      nom: "Crunch genoux levés", duree: 3, reps: 15, affiche: 0.4, vue: "profil",
      camera: CAM, ombre: [0, 0, 70, 180], accessoires: MAT,
      muscles: { p: ["abdominaux"], s: ["obliques", "flechisseurs"] },
      tempo: [[0, "Genoux au-dessus du bassin, enrouler le haut du dos · 1 s"], [0.4, "Serrer les abdos"], [0.5, "Redescendre · 1,5 s"]],
      cles: cles(5.8), clesFemme: cles(4.5),
      erreur: { texte: "on tire sur la nuque pour monter : le cou se plie et les abdominaux travaillent peu.", zone: ["trapezes"],
        cles: err(5.8), clesFemme: err(4.5) }
    });
  }

  // Cocoons : on ramène les genoux vers la poitrine en enroulant le buste, puis on déroule
  {
    const ouvert = { ik: [11, 15, 88], pole: [0.2, 1, 0.3], cheville: -10 };     // allongé, jambes tendues juste au-dessus du sol
    const tuck = { ik: [11, 44, 12], pole: [0.2, 0.6, -1], cheville: -10 };        // genoux ramenés vers la poitrine
    const P = (d, t, thorax, jambe) => ({ t, racine: RAC(d), colonne: col(thorax * 0.25, thorax, 14), jambes: jambes2(jambe), bras: jambe === tuck ? reach(28 + thorax * 0.6) : bras2({ fk: { flex: 165, abd: 8 }, coude: 4 }) });
    const cles = d => [P(d, 0, 4, ouvert), P(d, 0.4, 40, tuck), P(d, 0.5, 40, tuck), { ...P(d, 0.95, 4, ouvert) }];
    const err = d => [P(d, 0, 4, ouvert), { ...P(d, 0.4, 14, tuck), colonne: col(-6, 14, 14) }, { ...P(d, 0.5, 14, tuck), colonne: col(-6, 14, 14) }, { ...P(d, 0.95, 4, ouvert) }];
    E("cocoons", {
      nom: "Cocoons (genoux-poitrine enroulés)", duree: 3.5, reps: 12, affiche: 0.42, vue: "profil",
      camera: CAM, ombre: [0, 0, 80, 180], accessoires: MAT,
      muscles: { p: ["abdominaux"], s: ["obliques", "flechisseurs"] },
      tempo: [[0, "Allongé, bras derrière la tête, jambes tendues"], [0.4, "Ramener les genoux à la poitrine en enroulant le buste · 1 s"], [0.5, "Dérouler · 1,5 s"]],
      cles: cles(5.5), clesFemme: cles(3.6),
      erreur: { texte: "c'est l'élan des jambes qui enroule le dos, pas les abdos : le bas du dos se creuse au lieu de se plaquer.", zone: ["lombaires", "flechisseurs"],
        cles: err(5.5), clesFemme: err(3.8) }
    });
  }
}

/* ---------- LOT 86 pour l'appli : abdos au sol (crunch jambes verticales / toe touch, relevé en V) ---------- */
{
  const k0 = EXERCICES["pont-fessier"].cles[0];
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  const RAC = d => ({ ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - d, k0.racine.p[2]] });

  // Crunch jambes verticales (toe touch) : jambes tendues vers le plafond, on décolle les épaules et les mains montent vers les pieds
  {
    const VERT = jambes2({ ik: [11, 91, 6], pole: [0.1, 0.3, -1], cheville: -10 });   // jambes tendues à la verticale
    const reach = f => bras2({ fk: { flex: f, abd: 10 }, coude: 12 });                      // bras tendus vers les pieds
    const P = (d, t, thorax) => ({ t, racine: RAC(d), colonne: col(thorax * 0.15, thorax, 10), jambes: copie(VERT), bras: reach(55 + thorax) });
    const cles = d => [P(d, 0, 0), P(d, 0.4, 34), P(d, 0.5, 34), { ...P(d, 0.95, 0) }];
    const err = d => [P(d, 0, 0), { ...P(d, 0.4, 10), colonne: col(2, 10, 44) }, { ...P(d, 0.5, 10), colonne: col(2, 10, 44) }, { ...P(d, 0.95, 0) }];
    E("crunch-jambes-verticales", {
      nom: "Crunch jambes tendues (toe touch)", duree: 3, reps: 15, affiche: 0.4, vue: "profil",
      camera: { cible: [0, 48, 6], dist: 360, el: 10 }, ombre: [0, 0, 70, 180], accessoires: MAT,
      muscles: { p: ["abdominaux"], s: ["flechisseurs"] },
      tempo: [[0, "Jambes tendues vers le plafond"], [0.4, "Décoller les épaules, les mains montent vers les pieds · 1 s"], [0.5, "Redescendre · 1,5 s"]],
      cles: cles(6), clesFemme: cles(4.5),
      erreur: { texte: "on tire sur la nuque et les mains fouettent vers les pieds : le cou se plie au lieu que les abdos enroulent.", zone: ["trapezes"],
        cles: err(6), clesFemme: err(4.5) }
    });
  }

  // Relevé en V (V-up) : buste et jambes tendues montent ensemble pour former un V, les mains vers les pieds
  {
    const BRAS = f => bras2({ fk: { flex: f, abd: 6 }, coude: 10 });                        // bras tendus (derrière la tête en bas, vers les pieds en haut)
    const jambe = y => jambes2({ ik: [13, y, Math.sqrt(88 ** 2 - (y - 9) ** 2)], pole: [0.2, 1, 0.3], cheville: -10 });
    const P = (d, t, monte, thorax, y, braf) => ({ t, racine: { p: [k0.racine.p[0], k0.racine.p[1] - d, k0.racine.p[2]], r: [k0.racine.r[0] + monte, 0, 0] },
      colonne: col(thorax * 0.2, thorax, 6), jambes: jambe(y), bras: BRAS(braf) });
    // bas : à plat, jambes basses, bras derrière la tête (flex 168) ; haut : V, jambes hautes, bras vers les pieds (flex 60)
    const cles = d => [P(d, 0, 0, 2, 18, 168), P(d, 0.42, 46, 24, 62, 70), P(d, 0.52, 46, 24, 62, 70), { ...P(d, 0.95, 0, 2, 18, 168) }];
    const err = d => [P(d, 0, 0, 2, 18, 168), { ...P(d, 0.42, 30, 6, 30, 90), colonne: col(-8, 6, 6) }, { ...P(d, 0.52, 30, 6, 30, 90), colonne: col(-8, 6, 6) }, { ...P(d, 0.95, 0, 2, 18, 168) }];
    E("releve-v", {
      nom: "Relevé en V (V-up)", duree: 4, reps: 12, affiche: 0.42, vue: "profil",
      camera: { cible: [0, 45, 10], dist: 420, el: 8 }, ombre: [0, 0, 80, 200], accessoires: MAT,
      muscles: { p: ["abdominaux", "flechisseurs"], s: ["quadriceps"] },
      tempo: [[0, "À plat, bras tendus derrière la tête, jambes basses"], [0.42, "Monter buste et jambes ensemble en V · 1,5 s"], [0.52, "Redescendre sans poser · 2 s"]],
      cles: cles(5), clesFemme: cles(2.7),
      erreur: { texte: "le bas du dos se creuse et ce sont les cuisses qui tirent : le V vient des abdos, pas d'un coup de reins.", zone: ["lombaires", "flechisseurs"],
        cles: err(5), clesFemme: err(2.7) }
    });
  }
}

/* ---------- LOT 88 pour l'appli : relevé de jambes assis ---------- */
{
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  // Assis, buste penché en arrière, mains à plat au sol derrière les hanches ; jambes tendues qui montent et descendent
  const MAINS = bras2({ ik: [19, 3, -22], pole: [0.1, 1, 0.4], main: MAIN_SOL });
  const P = (t, y) => ({ t, racine: { p: [0, 15, 2], r: [-42, 0, 0] }, colonne: col(6, 6, 4),
    bras: copie(MAINS), jambes: jambes2({ ik: [12, y, 2 + Math.sqrt(88 ** 2 - (y - 15) ** 2)], pole: [0.2, 1, 0.3], cheville: -10 }) });
  E("releve-jambes-assis", {
    nom: "Relevé de jambes assis", duree: 3.5, reps: 12, affiche: 0.42, vue: "profil", recalageDe: "releve-jambes-assis",
    camera: { cible: [0, 35, 12], dist: 400, el: 8 }, ombre: [0, 0, 80, 160], accessoires: MAT,
    muscles: { p: ["abdominaux", "flechisseurs"], s: ["quadriceps"] },
    tempo: [[0, "Assis en appui sur les mains, jambes tendues basses"], [0.4, "Monter les jambes tendues · 1 s"], [0.5, "Redescendre sans poser · 1,5 s"]],
    cles: [P(0, 16), P(0.4, 46), P(0.5, 46), { ...P(0.95, 16) }],
    erreur: { texte: "les genoux se plient et le dos s'arrondit pour monter plus haut : garder les jambes tendues et le buste gainé.", zone: ["lombaires"],
      cles: [P(0, 16), { ...P(0.4, 46), jambes: jambes2({ ik: [12, 50, 36], pole: [0.2, 1, 0.7], cheville: -10 }), colonne: col(18, 10, 4) }, { ...P(0.5, 46), jambes: jambes2({ ik: [12, 50, 36], pole: [0.2, 1, 0.7], cheville: -10 }), colonne: col(18, 10, 4) }, { ...P(0.95, 16) }] }
  });
}

/* ---------- LOT 89 pour l'appli : abdos assis (flutter assis, genoux-poitrine assis) ---------- */
{
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  const MAINS = bras2({ ik: [19, 3, -22], pole: [0.1, 1, 0.4], main: MAIN_SOL });   // appui mains à plat au sol derrière les hanches
  const RAC = { p: [0, 15, 2], r: [-42, 0, 0] };
  const jambe = (y, z) => ({ ik: [12, y, z], pole: [0.2, 1, 0.3], cheville: -10 });

  // Flutter assis : jambes tendues qui montent et descendent en alternance, sans toucher le sol
  {
    const P = (t, yG, yD) => ({ t, racine: copie(RAC), colonne: col(6, 6, 4), bras: copie(MAINS),
      jambes: { G: jambe(yG, 2 + Math.sqrt(88 ** 2 - (yG - 15) ** 2)), D: jambe(yD, 2 + Math.sqrt(88 ** 2 - (yD - 15) ** 2)) } });
    E("flutter-assis", {
      nom: "Flutter kick assis", duree: 3, reps: 20, affiche: 0.25, vue: "profil", recalageDe: "flutter-assis",
      camera: { cible: [0, 32, 12], dist: 400, el: 8 }, ombre: [0, 0, 80, 160], accessoires: MAT,
      muscles: { p: ["abdominaux", "flechisseurs"], s: ["quadriceps"] },
      tempo: [[0, "Assis en appui, jambes tendues décollées"], [0.5, "Battre les jambes de haut en bas, en alternance"]],
      cles: [P(0, 40, 18), P(0.25, 18, 40), P(0.5, 40, 18), P(0.75, 18, 40), P(0.95, 40, 18)]
    });
  }

  // Genoux-poitrine assis (in & out) : jambes tendues en avant, puis genoux ramenés vers la poitrine
  {
    const tendu = jambe(22, 90), plie = { ik: [12, 40, 24], pole: [0.2, 1, 0.5], cheville: -10 };
    const P = (t, jb, buste = 0) => ({ t, racine: copie(RAC), colonne: col(6 + buste, 6, 4), bras: copie(MAINS), jambes: jambes2(jb) });
    E("genoux-poitrine-assis", {
      nom: "Genoux-poitrine assis (in & out)", duree: 3, reps: 14, affiche: 0.42, vue: "profil", recalageDe: "releve-jambes-assis",
      camera: { cible: [0, 32, 14], dist: 410, el: 8 }, ombre: [0, 0, 80, 170], accessoires: MAT,
      muscles: { p: ["abdominaux", "flechisseurs"], s: [] },
      tempo: [[0, "Assis en appui, jambes tendues en avant"], [0.4, "Ramener les genoux vers la poitrine · 1 s"], [0.5, "Retendre les jambes · 1 s"]],
      cles: [P(0, tendu), P(0.4, plie, 10), P(0.5, plie, 10), { ...P(0.95, tendu) }],
      erreur: { texte: "les mains poussent sur le sol et le dos s'arrondit : le mouvement doit venir des abdos, buste gainé.", zone: ["lombaires"],
        cles: [P(0, tendu), { ...P(0.4, plie, 22) }, { ...P(0.5, plie, 22) }, { ...P(0.95, tendu) }] }
    });
  }
}

/* ---------- LOT 94 pour l'appli : planche avec lever de jambe ---------- */
{
  const k0 = EXERCICES["planche"].cles[0];                 // planche sur avant-bras
  const bas = copie(k0.jambes.G);                          // jambe au sol (orteils derrière)
  const haut = { ik: [10, 38, -78], pole: [0, -1, 0], pied: PIED_ORTEILS };   // jambe tendue levée
  const P = (t, up) => ({ ...copie(k0), t, jambes: { G: up === "G" ? copie(haut) : copie(bas), D: up === "D" ? copie(haut) : copie(bas) } });
  E("planche-lever-jambe", {
    nom: "Planche avec lever de jambe", duree: 4, reps: 8, affiche: 0.3, vue: "profil", recalageDe: "planche-lever-jambe",
    camera: { cible: [0, 26, 0], dist: 320, el: 6 }, ombre: [0, 5, 70, 220], accessoires: [{ type: "tapis", p0: [0, 0, 5] }],
    muscles: { p: ["abdominaux", "fessiers"], s: ["obliques", "deltoides", "ischios"] },
    tempo: [[0, "En planche, lever une jambe tendue · 1 s"], [0.25, "Reposer"], [0.5, "Lever l'autre jambe"], [0.75, "Reposer"]],
    cles: [P(0, null), P(0.22, "D"), P(0.32, "D"), P(0.5, null), P(0.72, "G"), P(0.82, "G"), { ...P(0.95, null) }],
    erreur: { texte: "le bassin bascule et le bas du dos se creuse quand la jambe monte : garder les hanches à plat.", zone: ["lombaires"],
      cles: [P(0, null), { ...P(0.22, "D"), colonne: col(-16, 0, -8) }, { ...P(0.32, "D"), colonne: col(-16, 0, -8) }, { ...P(0.5, null) }, { ...P(0.72, "G"), colonne: col(-16, 0, -8) }, { ...P(0.82, "G"), colonne: col(-16, 0, -8) }, { ...P(0.95, null) }] }
  });
}

/* ---------- LOT 95 pour l'appli : planche en appui haut (tape-épaule, lever de bras) ---------- */
{
  const k0 = EXERCICES["pompe"].cles[0];                   // appui haut (bras tendus, mains sous les épaules)
  const MAT = [{ type: "tapis", p0: [0, 0, 0] }];
  const basG = copie(k0.bras.G), basD = copie(k0.bras.D);

  // Tape-épaule : en planche haute, une main vient toucher l'épaule opposée
  {
    const tapG = { ik: [-7, 40, 24], pole: [-0.3, 1, -0.2], main: k0.bras.G.main, doigts: 70, phal: 80, pouce: 60 };   // main G sur l'épaule droite
    const tapD = { ik: [7, 40, 24], pole: [0.3, 1, -0.2], main: k0.bras.D.main, doigts: 70, phal: 80, pouce: 60 };
    const P = (t, tap) => ({ ...copie(k0), t, bras: { G: tap === "G" ? copie(tapG) : copie(basG), D: tap === "D" ? copie(tapD) : copie(basD) } });
    E("planche-tape-epaule", {
      nom: "Planche tape-épaule", duree: 4, reps: 10, affiche: 0.3, vue: "3/4", recalageDe: "planche-tape-epaule",
      camera: { cible: [0, 34, 0], dist: 400, el: 14 }, ombre: [0, 0, 80, 200], accessoires: MAT,
      muscles: { p: ["abdominaux", "obliques"], s: ["deltoides", "pectoraux"] },
      tempo: [[0, "Planche haute, gainé"], [0.25, "Toucher l'épaule opposée sans tourner le bassin"], [0.5, "Reposer"], [0.75, "Changer de main"]],
      cles: [P(0, null), P(0.22, "D"), P(0.32, "D"), P(0.5, null), P(0.72, "G"), P(0.82, "G"), { ...P(0.95, null) }],
      erreur: { texte: "le bassin tourne à chaque passage de main : il doit rester face au sol, gainé.", zone: ["obliques", "lombaires"],
        cles: [P(0, null), { ...P(0.22, "D"), colonne: col(0, 0, 0, 16) }, { ...P(0.32, "D"), colonne: col(0, 0, 0, 16) }, { ...P(0.5, null) }, { ...P(0.72, "G"), colonne: col(0, 0, 0, -16) }, { ...P(0.82, "G"), colonne: col(0, 0, 0, -16) }, { ...P(0.95, null) }] }
    });
  }

  // Lever de bras : en planche haute, tendre un bras devant soi
  {
    const reachG = { ik: [16, 50, 82], pole: [0.2, 1, 0.3], main: k0.bras.G.main, doigts: 10, phal: 0, pouce: 10 };
    const reachD = { ik: [-16, 50, 82], pole: [-0.2, 1, 0.3], main: k0.bras.D.main, doigts: 10, phal: 0, pouce: 10 };
    const P = (t, up) => ({ ...copie(k0), t, bras: { G: up === "G" ? copie(reachG) : copie(basG), D: up === "D" ? copie(reachD) : copie(basD) } });
    E("planche-lever-bras", {
      nom: "Planche avec lever de bras", duree: 4, reps: 8, affiche: 0.3, vue: "3/4", recalageDe: "planche-lever-bras",
      camera: { cible: [0, 34, 10], dist: 420, el: 12 }, ombre: [0, 0, 80, 210], accessoires: MAT,
      muscles: { p: ["abdominaux", "deltoides"], s: ["obliques", "fessiers"] },
      tempo: [[0, "Planche haute, gainé"], [0.25, "Tendre un bras devant, corps immobile"], [0.5, "Reposer"], [0.75, "Changer de bras"]],
      cles: [P(0, null), P(0.22, "D"), P(0.32, "D"), P(0.5, null), P(0.72, "G"), P(0.82, "G"), { ...P(0.95, null) }],
      erreur: { texte: "le bassin bascule quand le bras se lève : garder les hanches à plat et le dos droit.", zone: ["lombaires", "obliques"],
        cles: [P(0, null), { ...P(0.22, "D"), colonne: col(-12, 0, 0, 12) }, { ...P(0.32, "D"), colonne: col(-12, 0, 0, 12) }, { ...P(0.5, null) }, { ...P(0.72, "G"), colonne: col(-12, 0, 0, -12) }, { ...P(0.82, "G"), colonne: col(-12, 0, 0, -12) }, { ...P(0.95, null) }] }
    });
  }
}

/* ---------- LOT 100 pour l'appli : abduction de hanche debout au poids du corps ---------- */
{ // Debout sur la jambe droite ; la jambe gauche s'écarte sur le côté, les deux mains sur les hanches
  const HANCHE = s => ({ ik: [22 * s, 100, 0], pole: [s, -0.3, -1] });
  const P = (t, abd) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: bras2(HANCHE(1), HANCHE(-1)),
    jambes: { G: jambes2({ fk: { flex: 0, abd }, genou: 6, cheville: 15 }).G, D: DEBOUT.D } });
  E("abduction-hanche-debout", {
    nom: "Abduction de hanche debout", duree: 3, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: "abduction-hanche-debout",
    camera: { cible: [0, 90, 0], dist: 460, el: 6 }, ombre: [0, 0, 90, 90], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers"], s: ["obliques"] },
    tempo: [[0, "Écarter la jambe sur le côté · 1 s, buste droit"], [0.4, "Tenir 1 s"], [0.5, "Revenir lentement · 2 s"]],
    cles: [P(0, 2), P(0.4, 34), P(0.5, 34), P(0.95, 2)],
    erreur: { texte: "le buste penche du côté opposé pour lever la jambe plus haut : garder le buste droit, c'est le fessier qui travaille.", zone: ["lombaires", "obliques"],
      cles: [P(0, 2), { ...P(0.4, 48), colonne: col(0, -12, 0) }, { ...P(0.5, 48), colonne: col(0, -12, 0) }, P(0.95, 2)] }
  });
}

/* ---------- LOT 101 pour l'appli : adduction, extension et flexion de hanche debout au poids du corps ---------- */
{ // Debout sur la jambe droite, mains sur les hanches ; la jambe gauche bouge seule (mêmes poses que les versions à la poulie du lot 54, sans câble)
  const HANCHE = s => ({ ik: [22 * s, 100, 0], pole: [s, -0.3, -1] });
  const P = (t, flex, abd, pitch = 0) => ({ t, racine: { p: [0, 99, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 0), bras: bras2(HANCHE(1), HANCHE(-1)),
    jambes: { G: jambes2({ fk: { flex, abd }, genou: 6, cheville: 15 }).G, D: DEBOUT.D } });
  const ex = (id, nom, muscles, repos, effort, tempo, pitch = 0) => E(id, {
    nom, duree: 3, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: id,
    camera: { cible: [0, 90, 0], dist: 460, el: 6 }, ombre: [0, 0, 90, 90], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles, tempo,
    cles: [P(0, ...repos, pitch), P(0.4, ...effort, pitch), P(0.5, ...effort, pitch), P(0.95, ...repos, pitch)],
    erreur: { texte: "le buste accompagne la jambe pour aller plus loin : garder le bassin et le buste immobiles.", zone: ["lombaires", "obliques"],
      cles: [P(0, ...repos, pitch), { ...P(0.4, effort[0] * 1.3, effort[1] * 1.3, pitch), colonne: col(0, -10, 0) }, { ...P(0.5, effort[0] * 1.3, effort[1] * 1.3, pitch), colonne: col(0, -10, 0) }, P(0.95, ...repos, pitch)] } });
  ex("adduction-hanche-debout", "Adduction de hanche debout", { p: ["adducteurs"], s: ["abdominaux"] }, [8, 0], [8, -12],
    [[0, "Jambe légèrement devant"], [0.4, "La ramener vers l'intérieur, devant la jambe d'appui · 1 s"], [0.5, "Revenir · 2 s"]]);
  ex("extension-hanche-debout", "Extension de hanche debout (kickback)", { p: ["fessiers"], s: ["ischios", "lombaires"] }, [6, 4], [-30, 4],
    [[0, "Debout, buste légèrement penché"], [0.4, "Pousser la jambe tendue vers l'arrière · 1 s"], [0.5, "Revenir · 2 s"]], 8);
  ex("flexion-hanche-debout", "Flexion de hanche debout", { p: ["flechisseurs"], s: ["quadriceps", "abdominaux"] }, [-6, 4], [50, 4],
    [[0, "Debout, jambe sous le bassin"], [0.4, "Monter le genou devant soi · 1 s"], [0.5, "Redescendre · 2 s"]]);
}

/* ---------- LOT 103 pour l'appli : soulevé de terre une jambe (single-leg RDL) au poids du corps ---------- */
{ // Appui sur la jambe droite ; le buste bascule vers l'avant pendant que la jambe gauche monte derrière, alignée avec le dos
  const P = (t, y, z, pitch, legFlex, mains) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ ik: mains, pole: [0.3, 0, -1], main: [0, 180, 0] }),
    jambes: { G: jambes2({ fk: { flex: legFlex, abd: 0 }, genou: 4, cheville: 10 }).G, D: { ik: [0, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(0) } } });
  const haut = P(0, 99, 0, 0, -16, [12, 72, 10]);
  const bas = P(0.45, 94, -8, 70, -74, [12, 42, 34]);
  E("souleve-roumain-une-jambe", {
    nom: "Soulevé de terre une jambe", duree: 4, reps: 10, affiche: 0.47, vue: "profil", recalageDe: "souleve-roumain-une-jambe",
    camera: { cible: [0, 80, 0], dist: 470, el: 6 }, ombre: [0, 0, 90, 120], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["ischios", "fessiers"], s: ["lombaires", "obliques"] },
    tempo: [[0, "Debout sur une jambe, dos droit"], [0.45, "Basculer le buste, la jambe libre monte derrière · 2 s"], [0.55, "Revenir en poussant la hanche · 1,5 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "le dos s'arrondit au lieu de garder la ligne tête-talon : ce sont les lombaires qui encaissent.", zone: ["lombaires"],
      cles: [haut, { ...P(0.45, 94, -8, 66, -60, [12, 40, 30]), colonne: col(28, 16, 0) }, { ...P(0.55, 94, -8, 66, -60, [12, 40, 30]), colonne: col(28, 16, 0) }, { ...copie(haut), t: 0.95 }] }
  });
}

/* ---------- LOT 104 pour l'appli : leg curl debout une jambe au poids du corps ---------- */
{ // Debout sur la jambe droite, mains sur les hanches ; la jambe gauche plie le genou, le talon monte vers la fesse (cuisse immobile)
  const HANCHE = s => ({ ik: [22 * s, 100, 0], pole: [s, -0.3, -1] });
  const P = (t, genou) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: bras2(HANCHE(1), HANCHE(-1)),
    jambes: { G: jambes2({ fk: { flex: -18, abd: 0 }, genou, cheville: 0 }).G, D: DEBOUT.D } });
  E("leg-curl-debout", {
    nom: "Leg curl debout (une jambe)", duree: 3, reps: 12, affiche: 0.42, vue: "profil", recalageDe: "leg-curl-debout",
    camera: { cible: [0, 70, 0], dist: 440, el: 6 }, ombre: [0, 0, 90, 150], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["ischios"], s: ["mollets"] },
    tempo: [[0, "Debout sur une jambe, l'autre pied derrière"], [0.4, "Plier le genou, le talon monte vers la fesse · 1 s"], [0.5, "Redescendre · 1,5 s"]],
    cles: [P(0, 8), P(0.4, 132), P(0.5, 132), P(0.95, 8)],
    erreur: { texte: "la cuisse avance pour aider le talon à monter : elle doit rester verticale, seul le genou plie.", zone: ["flechisseurs"],
      cles: [P(0, 8), { ...P(0.4, 128), jambes: { G: jambes2({ fk: { flex: 30, abd: 0 }, genou: 128, cheville: 0 }).G, D: DEBOUT.D } }, { ...P(0.5, 128), jambes: { G: jambes2({ fk: { flex: 30, abd: 0 }, genou: 128, cheville: 0 }).G, D: DEBOUT.D } }, P(0.95, 8)] }
  });
}

/* ---------- LOT 106 pour l'appli : pistol squat (squat profond sur une jambe) au poids du corps ---------- */
{ // Appui sur la jambe droite ; on descend en squat profond pendant que la jambe gauche se tend devant, bras tendus devant pour l'équilibre
  const P = (t, y, pitch, gFlex, mains) => ({ t, racine: { p: [0, y, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ ik: mains, pole: [0.3, 0.2, 1], main: [0, 180, 0] }),
    jambes: { G: jambes2({ fk: { flex: gFlex, abd: 3 }, genou: 6, cheville: 8 }).G, D: { ik: [0, 8, 10], pole: [0.3, 0, 1], pied: PIED_PLAT(0) } } });
  const haut = P(0, 97, 4, 34, [14, 116, 36]);
  const bas = P(0.45, 54, 40, 92, [16, 86, 58]);
  E("pistol-squat", {
    nom: "Pistol squat (squat sur une jambe)", duree: 4, reps: 8, affiche: 0.47, vue: "profil", recalageDe: "pistol-squat",
    camera: { cible: [0, 60, 10], dist: 480, el: 6 }, ombre: [0, 0, 90, 150], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "abdominaux", "mollets"] },
    tempo: [[0, "Debout sur une jambe, l'autre tendue devant"], [0.45, "Descendre en squat profond, bras devant · 2 s"], [0.55, "Remonter · 2 s"]],
    cles: [haut, bas, { ...copie(bas), t: 0.55 }, { ...copie(haut), t: 0.95 }],
    erreur: { texte: "le talon d'appui décolle pour descendre plus bas : garder le talon au sol et le poids sur tout le pied.", zone: ["quadriceps", "mollets"],
      cles: [haut, { ...copie(bas), jambes: { G: copie(bas.jambes.G), D: { ...copie(bas.jambes.D), pied: [20, 0, 0] } } }, { ...copie(bas), t: 0.55, jambes: { G: copie(bas.jambes.G), D: { ...copie(bas.jambes.D), pied: [20, 0, 0] } } }, { ...copie(haut), t: 0.95 }] }
  });
}

/* ---------- LOT 128 pour l'appli : saut groupé (tuck jump) ---------- */
{ // Demi-squat, impulsion, puis en l'air les genoux montent vers la poitrine ; réception souple
  const sq = EXERCICES["squat"].cles, debout = sq[0], bas = sq.reduce((a, k) => (k.racine.p[1] < a.racine.p[1] ? k : a));
  const K = (k, t) => ({ ...copie(k), t });
  const tuck = { ...copie(debout), t: 0.55, racine: { p: [0, 86, 2], r: [8, 0, 0] },
    bras: bras2({ fk: { flex: 70, abd: 10 }, coude: 60 }), jambes: jambes2({ fk: { flex: 95, abd: 6 }, genou: 95, cheville: 20 }) };   // genoux ramenés à la poitrine
  const pointes = t => ({ ...copie(debout), t, racine: { p: [0, 104, 1], r: [0, 0, 0] }, bras: bras2({ fk: { flex: 40, abd: 10 }, coude: 20 }),
    jambes: jambes2({ ik: [13, 17, 4], pole: [0.3, 0, 1], pied: [35, 14, 0] }) });
  const reception = { ...K(bas, 0.75), racine: { ...copie(bas.racine), p: [bas.racine.p[0], bas.racine.p[1] + 12, bas.racine.p[2] * 0.6] } };
  E("tuck-jump", {
    nom: "Saut groupé (tuck jump)", duree: 2, reps: 10, affiche: 0.55, vue: "3/4", recalageDe: "tuck-jump",
    camera: { cible: [0, 95, 0], dist: 450, el: 6 }, ombre: [0, 0, 80, 90], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "abdominaux", "ischios"] },
    tempo: [[0, "Descendre en demi-squat"], [0.35, "Pousser fort dans le sol"], [0.55, "En l'air, genoux à la poitrine"], [0.75, "Réception souple"]],
    cles: [K(debout, 0), K(bas, 0.35), pointes(0.46), tuck, pointes(0.64), reception, K(debout, 0.95)],
    erreur: { texte: "se réceptionner jambes tendues : le choc remonte dans les genoux et le dos.", zone: ["quadriceps", "lombaires"],
      cles: [K(debout, 0), K(bas, 0.35), pointes(0.46), tuck, pointes(0.64), K(debout, 0.72), K(debout, 0.95)] }
  });
}

/* ---------- LOT 129 pour l'appli : bear crawl (marche de l'ours, quatre pattes genoux décollés) ---------- */
{ // Appui sur les mains et la pointe des pieds, genoux fléchis décollés du sol, dos à l'horizontale
  const k0 = EXERCICES["pompe"].cles[0];
  const P = t => ({ t, racine: { p: [0, 48, 2], r: [60, 0, 0] }, colonne: col(0, 0, 10),
    bras: { G: copie(k0.bras.G), D: copie(k0.bras.D) },
    jambes: jambes2({ ik: [11, 4, -44], pole: [0.2, -1, 0.6], pied: PIED_PLAT(0) }) });   // pointe des pieds au sol, genoux sous les hanches
  E("bear-crawl", {
    nom: "Bear crawl (marche de l'ours)", duree: 4, reps: 1, affiche: 0.4, vue: "3/4", recalageDe: "bear-crawl",
    camera: { cible: [0, 35, -10], dist: 440, el: 10 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "deltoides"], s: ["quadriceps", "pectoraux", "fessiers"] },
    tempo: [[0, "À quatre pattes, genoux juste décollés du sol, dos plat"]],
    cles: [P(0), P(0.5)],
    erreur: { texte: "les hanches montent trop haut et le dos s'arrondit : garder le dos plat, parallèle au sol.", zone: ["lombaires"],
      cles: [{ ...P(0), racine: { p: [0, 66, 2], r: [44, 0, 0] }, colonne: col(-16, 0, 10) }, { ...P(0.5), racine: { p: [0, 66, 2], r: [44, 0, 0] }, colonne: col(-16, 0, 10) }] }
  });
}

/* ---------- LOT 130 pour l'appli : crab (position du crabe) ---------- */
{ // Assis en appui sur les mains derrière soi (doigts vers les pieds) et les pieds à plat, genoux pliés, fesses décollées du sol
  const P = (t, y, pitch) => ({ t, racine: { p: [0, y, -6], r: [pitch, 0, 0] }, colonne: col(0, 0, 8),
    bras: bras2({ ik: [17, 3, -46], pole: [0.1, 1, 0.4], main: MAIN_SOL }),
    jambes: jambes2({ ik: [13, 4, 44], pole: [0, 1, 1], pied: PIED_PLAT(0) }) });
  E("crab", {
    nom: "Position du crabe", duree: 4, reps: 1, affiche: 0.4, vue: "3/4", recalageDe: "crab",
    camera: { cible: [0, 30, 0], dist: 420, el: 10 }, ombre: [0, 0, 80, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["triceps", "fessiers"], s: ["deltoides", "ischios", "abdominaux"] },
    tempo: [[0, "Fesses décollées, poitrine ouverte, appui mains et pieds"]],
    cles: [P(0, 30, -62), P(0.5, 30, -62)],
    erreur: { texte: "les fesses retombent au sol et les épaules s'enroulent : pousser dans les mains et ouvrir la poitrine.", zone: ["fessiers", "deltoides"],
      cles: [P(0, 20, -55), P(0.5, 20, -55)] }
  });
}

/* ---------- LOT 131 pour l'appli : inchworm (chenille) ---------- */
{ // Pieds fixes (cibles en coordonnées du monde) : pince mains au sol près des pieds -> chien tête en bas -> planche, puis retour
  const pk = EXERCICES["pompe"].cles[0], dz = -50 - pk.jambes.G.ik[2];
  const plie = (y, z, pitch, lomb, hz) => ({ racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(lomb, lomb * 0.6, 0),
    bras: bras2({ ik: [20, 3, hz], pole: [0.3, 0, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [12, 6, -50], pole: [0, 0, 1], pied: PIED_PLAT(4) }) });
  const planche = { racine: { p: [0, pk.racine.p[1], pk.racine.p[2] + dz], r: copie(pk.racine.r) }, colonne: copie(pk.colonne),
    bras: { G: { ...copie(pk.bras.G), ik: [pk.bras.G.ik[0], pk.bras.G.ik[1], pk.bras.G.ik[2] + dz] }, D: { ...copie(pk.bras.D), ik: [pk.bras.D.ik[0], pk.bras.D.ik[1], pk.bras.D.ik[2] + dz] } },
    jambes: { G: { ...copie(pk.jambes.G), ik: [pk.jambes.G.ik[0], pk.jambes.G.ik[1], -50] }, D: { ...copie(pk.jambes.D), ik: [pk.jambes.D.ik[0], pk.jambes.D.ik[1], -50] } } };
  const pince = plie(86, -42, 122, 12, 8), chien = plie(80, -4, 132, 0, 60);
  chien.jambes = jambes2({ ik: [12, 12, -50], pole: [0, -1, 1], pied: [35, 0, 0] });   // talons levés : passage plus doux vers la pointe des pieds de la planche
  const moy = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const mi = C => ({ racine: { p: moy(chien.racine.p, C.racine.p), r: moy(chien.racine.r, C.racine.r) }, colonne: col(0, 0, 0),   // mi-chemin : mains et pieds un peu plus hauts
    bras: { G: { ...copie(C.bras.G), ik: moy(chien.bras.G.ik, C.bras.G.ik).map((v, i) => i === 1 ? v + 6 : v) }, D: { ...copie(C.bras.D), ik: moy(chien.bras.D.ik, C.bras.D.ik).map((v, i) => i === 1 ? v + 6 : v) } },
    jambes: jambes2({ ik: [11, 16, -50], pole: [0, -1, 1], pied: [70, 0, 0] }) });
  const K = (A, B, C) => [{ ...copie(A), t: 0 }, { ...copie(B), t: 0.25 }, { ...mi(C), t: 0.375 }, { ...copie(C), t: 0.5 }, { ...mi(C), t: 0.625 }, { ...copie(B), t: 0.75 }, { ...copie(A), t: 0.98 }];
  E("inchworm", {
    nom: "Inchworm (chenille)", duree: 6, reps: 6, affiche: 0.02, vue: "profil", recalageDe: "inchworm",
    camera: { cible: [0, 45, 5], dist: 460, el: 8 }, ombre: [0, 5, 70, 190], accessoires: [{ type: "tapis", p0: [0, 0, 10] }],
    muscles: { p: ["abdominaux", "ischios"], s: ["deltoides", "pectoraux", "triceps"] },
    tempo: [[0, "Mains au sol près des pieds, jambes tendues"], [0.25, "Les mains avancent"], [0.5, "Planche, corps aligné"], [0.75, "Les mains reviennent vers les pieds"]],
    cles: K(pince, chien, planche),
    erreur: { texte: "le bassin s'affaisse en planche et le dos se creuse : gainer les abdominaux à chaque pas des mains.", zone: ["lombaires"],
      cles: K(pince, chien, { ...copie(planche), racine: { p: [0, planche.racine.p[1] - 8, planche.racine.p[2]], r: [planche.racine.r[0] + 8, 0, 0] }, colonne: col(-14, -6, 0) }) }
  });
}

/* ---------- LOT 132 pour l'appli : plank jack (planche, pieds écartés puis serrés) ---------- */
{ // Planche bras tendus de la pompe ; les pieds sautent sur les côtés puis reviennent (cibles des pieds en coordonnées du monde)
  const pk = EXERCICES["pompe"].cles[0];
  const P = (t, x, y = 0) => ({ t, racine: copie(pk.racine), colonne: copie(pk.colonne), bras: copie(pk.bras),
    jambes: { G: { ...copie(pk.jambes.G), ik: [x, pk.jambes.G.ik[1] + y, pk.jambes.G.ik[2]] }, D: { ...copie(pk.jambes.D), ik: [-x, pk.jambes.D.ik[1] + y, pk.jambes.D.ik[2]] } } });
  const x0 = Math.abs(pk.jambes.G.ik[0]);
  E("plank-jack", {
    nom: "Plank jack (planche jambes écartées)", duree: 1.2, reps: 20, affiche: 0.5, vue: "dos", recalageDe: "plank-jack",   // vue de dos : on voit les pieds s'écarter
    camera: { cible: [0, 30, -10], dist: 440, el: 20 }, ombre: [0, -10, 80, 190], accessoires: [{ type: "tapis", p0: [0, 0, -10] }],
    muscles: { p: ["abdominaux", "deltoides"], s: ["fessiers", "adducteurs", "pectoraux"] },
    tempo: [[0, "Planche, pieds serrés"], [0.5, "Les pieds sautent sur les côtés"]],
    cles: [P(0, x0), P(0.25, (x0 + 30) / 2, 3), P(0.5, 30), P(0.75, (x0 + 30) / 2, 3), P(0.98, x0)],
    erreur: { texte: "les fesses montent à chaque saut : le corps n'est plus aligné et les abdominaux ne travaillent plus.", zone: ["abdominaux"],
      cles: [P(0, x0), { ...P(0.5, 30), racine: { p: [0, pk.racine.p[1] + 10, pk.racine.p[2]], r: [pk.racine.r[0] + 12, 0, 0] }, colonne: col(14, 6, 0) }, P(0.98, x0)] }
  });
}

/* ---------- LOT 133 pour l'appli : tape-épaule à genoux, mains surélevées, pieds surélevés ---------- */
{ // La cible de la main (épaule opposée) suit le buste : même décalage, dans le repère du bassin, que la planche tape-épaule
  const ref = EXERCICES["pompe"].cles[0], tap = EXERCICES["planche-tape-epaule"].cles[1].bras.D;   // main D sur l'épaule G
  const D2R = Math.PI / 180, axes = r => { const a = r.r[0] * D2R; return [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]]; };
  const [d0, n0] = axes(ref.racine), rel = [tap.ik[1] - ref.racine.p[1], tap.ik[2] - ref.racine.p[2]];
  const A = rel[0] * d0[0] + rel[1] * d0[1], B = rel[0] * n0[0] + rel[1] * n0[1];
  for (const [id, base, nom, ids] of [["tape-epaule-genoux", "pompe-genoux", "Tape-épaule à genoux"],
    ["tape-epaule-inclinee", "pompe-inclinee", "Tape-épaule mains surélevées"], ["tape-epaule-declinee", "pompe-declinee", "Tape-épaule pieds surélevés"]]) {
    const k0 = EXERCICES[base].cles[0], [d, n] = axes(k0.racine);
    const y = k0.racine.p[1] + A * d[0] + B * n[0], z = k0.racine.p[2] + A * d[1] + B * n[1];
    const tapG = { ...copie(tap), ik: [-tap.ik[0], y, z], pole: [-tap.pole[0], tap.pole[1], tap.pole[2]], main: k0.bras.G.main };
    const tapD = { ...copie(tap), ik: [tap.ik[0], y, z], main: k0.bras.D.main };
    const P = (t, c) => ({ ...copie(k0), t, bras: { G: c === "G" ? copie(tapG) : copie(k0.bras.G), D: c === "D" ? copie(tapD) : copie(k0.bras.D) } });
    const src = EXERCICES["planche-tape-epaule"], b = EXERCICES[base];
    E(id, { ...copie(src), nom, recalageDe: id, camera: copie(b.camera || src.camera), ombre: copie(b.ombre || src.ombre), accessoires: copie(b.accessoires),
      cles: [P(0, null), P(0.22, "D"), P(0.32, "D"), P(0.5, null), P(0.72, "G"), P(0.82, "G"), P(0.95, null)],
      erreur: { ...copie(src.erreur), cles: [P(0, null), { ...P(0.22, "D"), colonne: col(0, 0, 0, 16) }, { ...P(0.32, "D"), colonne: col(0, 0, 0, 16) }, P(0.5, null),
        { ...P(0.72, "G"), colonne: col(0, 0, 0, -16) }, { ...P(0.82, "G"), colonne: col(0, 0, 0, -16) }, P(0.95, null)] } });
  }
}

/* ---------- LOT 134 pour l'appli : posture du lézard ---------- */
{ // Fente basse genou arrière au sol, pied avant au bord extérieur, les deux mains au sol à l'intérieur du pied avant ; le bassin descend
  const avant = { ik: [24, 8, 30], pole: [0.6, 0, 1], pied: PIED_PLAT(14) }, genou = { ik: [-12, 7, -80], pole: [0, -1, 0.3], pied: [-30, -4, 0] };
  const P = (y, pitch, lomb, hy = 3) => ({ racine: { p: [0, y, -10], r: [pitch, 0, 0] }, colonne: col(lomb, lomb * 0.7, 4),
    bras: { G: { ik: [7, hy, 34], pole: [0.3, 0, -1], main: MAIN_SOL }, D: { ik: [-14, hy, 34], pole: [-0.3, 0, -1], main: MAIN_SOL } },
    jambes: { G: copie(avant), D: copie(genou) } });
  E("lezard", { nom: "Posture du lézard (fente basse, mains au sol)", vue: "profil", camera: { cible: [0, 30, -10], dist: 440, el: 10 }, ombre: [0, -20, 90, 190],
    accessoires: [{ type: "tapis", p0: [0, 0, -20] }], recalageDe: "lezard",
    muscles: { p: ["flechisseurs", "adducteurs"], s: ["fessiers", "ischios"] }, ...tenue(P(42, 66, 4, 6), P(36, 72, 8)),
    erreur: { texte: "le dos s'arrondit et les épaules tombent : garder la poitrine ouverte, le dos long, et laisser descendre le bassin.", zone: ["lombaires"],
      ...tenue(P(42, 66, 4, 6), P(42, 80, 28)) } });
}

/* ---------- LOT 135 pour l'appli : posture de la grenouille ---------- */
{ // À genoux, genoux très écartés et tibias parallèles vers l'arrière, appui sur les avant-bras ; le bassin recule pour ouvrir les hanches
  const pl = EXERCICES["planche"].cles[0];
  const P = (y, z, pitch) => ({ racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, -8),
    bras: { G: { ...copie(pl.bras.G), ik: [15, pl.bras.G.ik[1], pl.bras.G.ik[2] + z - pl.racine.p[2]] }, D: { ...copie(pl.bras.D), ik: [-15, pl.bras.D.ik[1], pl.bras.D.ik[2] + z - pl.racine.p[2]] } },
    jambes: { G: { ik: [36, 6, z - 40], pole: [1, -1, 0], pied: [-30, -40, 0] }, D: { ik: [-36, 6, z - 40], pole: [-1, -1, 0], pied: [-30, 40, 0] } } });
  E("grenouille", { nom: "Posture de la grenouille (genoux écartés, sur les avant-bras)", vue: "dos", camera: { cible: [0, 25, 5], dist: 420, el: 22 }, ombre: [0, 0, 110, 170],
    accessoires: [{ type: "tapis", p0: [0, 0, 0] }], recalageDe: "grenouille",
    muscles: { p: ["adducteurs"], s: ["flechisseurs", "fessiers"] }, ...tenue(P(37, 4, 82), P(34, -6, 88)),
    erreur: { texte: "le bas du dos se creuse fort pour descendre plus bas : garder le ventre légèrement rentré, le bassin recule doucement.", zone: ["lombaires"],
      ...tenue(P(37, 4, 82), { ...P(33, -6, 96), colonne: col(-18, -8, -8) }) } });
}

/* ---------- LOT 136 pour l'appli : étirement du scorpion ---------- */
{ // À plat ventre, bras en croix ; la jambe droite pliée passe par-dessus vers la main gauche, le bassin roule, les épaules restent au sol
  const sm = EXERCICES["superman"].cles[0], BRAS = bras2({ fk: { flex: 0, abd: 86 }, coude: 4 });
  const P = (tour, pied) => ({ racine: { p: [0, 17, 0], r: copie(sm.racine.r), tour }, colonne: col(0, 0, -4, -tour), bras: copie(BRAS),
    jambes: { G: copie(sm.jambes.G), D: pied ? { ik: pied, pole: [0, 1, -0.4], pied: [0, 0, 0] } : copie(sm.jambes.D) } });
  E("scorpion", { nom: "Étirement du scorpion (à plat ventre)", vue: "3/4", camera: { cible: [0, 20, -10], dist: 420, el: 30 }, ombre: [0, -10, 160, 190],
    accessoires: [{ type: "tapis", p0: [0, 0, -10] }], recalageDe: "scorpion",
    muscles: { p: ["flechisseurs", "obliques"], s: ["quadriceps", "pectoraux"] }, ...tenue(P(0, null), P(35, [34, 14, -30])),
    erreur: { texte: "les épaules décollent et suivent la jambe : garder la poitrine et les bras au sol, seul le bassin tourne.", zone: ["obliques", "pectoraux"],
      ...tenue(P(0, null), { ...P(35, [34, 14, -30]), colonne: col(0, 0, -4, -24) }) } });
}

/* ---------- LOT 137 pour l'appli : T au sol (à plat ventre), pont jambes tendues ---------- */
{ // T au sol : à plat ventre, bras en croix, pouces vers le haut ; on serre les omoplates pour décoller les bras
  const sm = EXERCICES["superman"].cles[0];
  const P = (t, flex) => ({ t, racine: copie(sm.racine), colonne: col(0, 0, -4), bras: bras2({ fk: { flex, abd: 86 }, coude: 4, prono: 90 }), jambes: copie(sm.jambes) });
  E("t-sol", { nom: "T au sol (bras en croix, à plat ventre)", duree: 3, reps: 12, affiche: 0.45, vue: "3/4", recalageDe: "t-sol",
    camera: { cible: [0, 20, 0], dist: 400, el: 26 }, ombre: [0, 0, 170, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["trapezes", "deltoides"], s: ["dorsaux", "lombaires"] },
    tempo: [[0, "Front près du sol, pouces vers le haut"], [0.3, "Serrer les omoplates, décoller les bras"], [0.7, "Reposer doucement"]],
    cles: [P(0, 0), P(0.3, -22), P(0.55, -22), P(0.9, 0)],
    erreur: { texte: "la tête et le buste se relèvent pour monter les bras : ce sont les lombaires qui travaillent, pas le haut du dos.", zone: ["lombaires", "trapezes"],
      cles: [P(0, 0), { ...P(0.3, -22), colonne: col(-14, -10, -20) }, { ...P(0.55, -22), colonne: col(-14, -10, -20) }, P(0.9, 0)] } });
}
{ // Pont jambes tendues : sur le dos, talons au sol jambes tendues, bras le long du corps ; le bassin monte jusqu'à l'alignement épaules-talons
  const P = (t, y, pitch) => ({ t, racine: { p: [0, y, 0], r: [pitch, 0, 0] }, colonne: col(0, 0, 0),
    bras: bras2({ ik: [22, 3, -24], pole: [1, 0, 0], main: MAIN_SOL }), jambes: jambes2({ ik: [12, 6, 84], pole: [0, 1, 0], pied: [-20, 0, 0] }) });
  E("pont-jambes-tendues", { nom: "Pont fessier jambes tendues", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "pont-jambes-tendues",
    camera: { cible: [0, 20, 15], dist: 400, el: 8 }, ombre: [0, 10, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 10] }],
    muscles: { p: ["fessiers", "ischios"], s: ["lombaires", "mollets"] },
    tempo: [[0, "Talons au sol, jambes tendues"], [0.3, "Pousser dans les talons, monter le bassin"], [0.7, "Redescendre lentement"]],
    cles: [P(0, 13.5, -95), P(0.3, 28, -112), P(0.55, 28, -112), P(0.9, 13.5, -95)],
    erreur: { texte: "le bassin monte trop haut et le bas du dos se cambre : s'arrêter à l'alignement épaules-hanches-talons.", zone: ["lombaires"],
      cles: [P(0, 13.5, -95), { ...P(0.3, 32, -108), colonne: col(-18, -6, 0) }, { ...P(0.55, 32, -108), colonne: col(-18, -6, 0) }, P(0.9, 13.5, -95)] } });
}

/* ---------- LOT 138 pour l'appli : montées de jambe tendue alternées (sur le dos), planche sur un bras ---------- */
{ // Sur le dos, bras le long du corps, bas du dos plaqué : une jambe tendue monte vers la verticale pendant que l'autre descend
  const c0 = EXERCICES["ciseaux-allonge"].cles[0];
  const J = (f, sol) => ({ fk: { flex: f, abd: 4 }, genou: 2, cheville: 25 });
  const P = (t, g, d) => ({ t, racine: copie(c0.racine), colonne: col(0, 0, 8), bras: copie(c0.bras), jambes: { G: J(g), D: J(d) } });
  for (const [id, nom, bas] of [["marche-jambes-tendues", "Montées de jambe tendue alternées (sur le dos)", 0], ["releve-jambes-alterne", "Relevés de jambes alternés en suspension (sur le dos)", 12]]) {
    E(id, { nom, duree: 3, reps: 10, affiche: 0.25, vue: "profil", recalageDe: id,
      camera: { cible: [0, 30, 20], dist: 400, el: 8 }, ombre: [0, 10, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 10] }],
      muscles: { p: ["abdominaux", "flechisseurs"], s: ["ischios"] },
      tempo: [[0, "Bas du dos plaqué au sol"], [0.25, "Une jambe tendue monte, l'autre descend"], [0.75, "Changer de jambe"]],
      cles: [P(0, bas + 2, bas + 2), P(0.25, 80, bas), P(0.5, bas + 2, bas + 2), P(0.75, bas, 80), P(0.98, bas + 2, bas + 2)],
      erreur: { texte: "le bas du dos se décolle du sol quand la jambe descend : réduire l'amplitude et garder le ventre rentré.", zone: ["lombaires"],
        cles: [P(0, bas + 2, bas + 2), { ...P(0.25, 80, bas), colonne: col(-14, 0, 8) }, P(0.5, bas + 2, bas + 2), { ...P(0.75, bas, 80), colonne: col(-14, 0, 8) }, P(0.98, bas + 2, bas + 2)] } });
  }
}
{ // Planche sur un bras : planche haute pieds écartés, une main quitte le sol et vient le long du corps, le bassin reste immobile
  const pk = EXERCICES["pompe"].cles[0];
  const pieds = { G: { ...copie(pk.jambes.G), ik: [24, pk.jambes.G.ik[1], pk.jambes.G.ik[2]] }, D: { ...copie(pk.jambes.D), ik: [-24, pk.jambes.D.ik[1], pk.jambes.D.ik[2]] } };
  const LIBRE = s => ({ ik: [s * 24, 40, 4], pole: [s, 0.3, 0], main: [0, 0, 0] });   // main posée près de la hanche (cible : le trajet passe au-dessus du sol)
  const P = (t, leve) => ({ t, racine: copie(pk.racine), colonne: copie(pk.colonne), jambes: copie(pieds),
    bras: { G: leve === "G" ? LIBRE(1) : copie(pk.bras.G), D: leve === "D" ? LIBRE(-1) : copie(pk.bras.D) } });
  E("planche-un-bras", { nom: "Planche sur un bras (pieds écartés)", duree: 6, reps: 2, affiche: 0.3, vue: "3/4", recalageDe: "planche-un-bras",
    camera: { cible: [0, 34, 0], dist: 400, el: 14 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["abdominaux", "obliques"], s: ["deltoides", "pectoraux", "fessiers"] },
    tempo: [[0, "Planche haute, pieds écartés"], [0.15, "Lever une main, bassin immobile"], [0.5, "Changer de bras"]],
    cles: [P(0, null), P(0.12, "D"), P(0.38, "D"), P(0.5, null), P(0.62, "G"), P(0.88, "G"), P(0.98, null)],
    erreur: { texte: "le bassin tourne et monte quand la main quitte le sol : écarter un peu plus les pieds et serrer les abdominaux.", zone: ["obliques"],
      cles: [P(0, null), { ...P(0.12, "D"), colonne: col(6, 0, 0, 18) }, { ...P(0.38, "D"), colonne: col(6, 0, 0, 18) }, P(0.5, null),
        { ...P(0.62, "G"), colonne: col(6, 0, 0, -18) }, { ...P(0.88, "G"), colonne: col(6, 0, 0, -18) }, P(0.98, null)] } });
}

/* ---------- LOT 139 pour l'appli : low jacks, pas de côté alternés, extension du dos bras le long du corps ---------- */
{ // Low jacks : en demi-squat, mains devant la poitrine, les pieds s'écartent puis se resserrent sans remonter
  const sq = EXERCICES["squat"].cles[3], MAINS = bras2({ fk: { flex: 32, abd: 16 }, coude: 100 });
  const P = (t, x, dy = 0) => ({ t, racine: { p: [0, sq.racine.p[1] - dy, sq.racine.p[2]], r: copie(sq.racine.r) }, colonne: copie(sq.colonne), bras: copie(MAINS),
    jambes: jambes2({ ik: [x, 8, 3], pole: [0.35 + x / 60, 0, 1], pied: [0, 14 + x / 2, 0] }) });
  E("low-jacks", { nom: "Low jacks (écarts en demi-squat)", duree: 1.2, reps: 20, affiche: 0.5, vue: "face", recalageDe: "low-jacks",
    camera: { cible: [0, 70, 0], dist: 400, el: 6 }, muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "mollets"] },
    tempo: [[0, "Demi-squat, pieds serrés"], [0.5, "Pieds écartés, on reste bas"]],
    cles: [P(0, 13), P(0.5, 34, 6), P(0.98, 13)],
    erreur: { texte: "on se redresse à chaque écart : rester en demi-squat du début à la fin.", zone: ["quadriceps"],
      cles: [P(0, 13), { ...P(0.5, 34), racine: { p: [0, 96, 0], r: [4, 0, 0] }, jambes: jambes2({ ik: [34, 8, 3], pole: [0.9, 0, 1], pied: [0, 30, 0] }) }, P(0.98, 13)] } });
}
{ // Pas de côté alternés : debout genoux légèrement fléchis, un pied s'écarte sur le côté puis revient, puis l'autre
  const k0 = EXERCICES["squat"].cles[0], MAINS = bras2({ fk: { flex: 32, abd: 16 }, coude: 100 });
  const PIED = (s, x) => ({ ik: [s * x, 8, 3], pole: [s * (0.35 + (x - 13) / 50), 0, 1], pied: [0, s * 14, 0] });
  const P = (t, xg, xd) => ({ t, racine: { p: [0, k0.racine.p[1] - 4, 0], r: [4, 0, 0] }, colonne: col(0, 0, 0), bras: copie(MAINS),
    jambes: { G: PIED(1, xg), D: PIED(-1, xd) } });
  E("pas-cote-alterne", { nom: "Pas de côté alternés", duree: 2, reps: 15, affiche: 0.25, vue: "face", recalageDe: "pas-cote-alterne",
    camera: { cible: [0, 84, 0], dist: 400, el: 6 }, muscles: { p: ["fessiers", "adducteurs"], s: ["quadriceps", "mollets"] },
    tempo: [[0, "Pieds serrés, genoux souples"], [0.25, "Un pied sur le côté"], [0.75, "L'autre pied"]],
    cles: [P(0, 11, 11), P(0.12, 22, 11), P(0.25, 36, 11), P(0.5, 11, 11), P(0.62, 11, 22), P(0.75, 11, 36), P(0.98, 11, 11)].map((k, i) => (i === 1 || i === 4) ? { ...k, jambes: { G: { ...k.jambes.G, ik: [k.jambes.G.ik[0], i === 1 ? 14 : 8, 3] }, D: { ...k.jambes.D, ik: [k.jambes.D.ik[0], i === 4 ? 14 : 8, 3] } } } : k),
    erreur: { texte: "le buste penche du côté du pied qui part : garder le buste droit, seul le pied se déplace.", zone: ["obliques"],
      cles: [P(0, 11, 11), { ...P(0.25, 36, 11), racine: { p: [0, k0.racine.p[1] - 4, 0], r: [4, 0, -10] } }, P(0.5, 11, 11), { ...P(0.75, 11, 36), racine: { p: [0, k0.racine.p[1] - 4, 0], r: [4, 0, 10] } }, P(0.98, 11, 11)] } });
}
{ // Extension du dos au sol : à plat ventre, bras le long du corps, on décolle le buste en contractant fessiers et lombaires
  const sm = EXERCICES["superman"].cles[0], BRAS = bras2({ fk: { flex: 0, abd: 10 }, coude: 2, prono: 90 });
  const P = (t, l, th, c) => ({ t, racine: copie(sm.racine), colonne: col(l, th, c), bras: copie(BRAS), jambes: copie(sm.jambes) });
  E("extension-dos-sol", { nom: "Extension du dos au sol (bras le long du corps)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "extension-dos-sol",
    camera: { cible: [0, 22, 0], dist: 360, el: 10 }, ombre: [0, 0, 70, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["lombaires", "fessiers"], s: ["ischios", "trapezes"] },
    tempo: [[0, "À plat ventre, bras le long du corps"], [0.3, "Décoller le buste, regard vers le sol"], [0.7, "Redescendre lentement"]],
    cles: [P(0, 0, 0, -4), P(0.3, -14, -10, 0), P(0.55, -14, -10, 0), P(0.9, 0, 0, -4)],
    erreur: { texte: "la tête part en arrière et la nuque se casse : garder le regard vers le sol, la nuque dans l'axe.", zone: ["trapezes"],
      cles: [P(0, 0, 0, -4), P(0.3, -14, -10, -30), P(0.55, -14, -10, -30), P(0.9, 0, 0, -4)] } });
}

/* ---------- LOT 140 pour l'appli : squat + montée de genou alternée ---------- */
{ // Squat, puis en remontant un genou monte vers la poitrine ; on alterne les jambes à chaque répétition
  const sq = EXERCICES["squat"], debout = sq.cles[0], bas = sq.cles[7], MAINS = bras2({ fk: { flex: 32, abd: 16 }, coude: 100 });
  const GENOU = { fk: { flex: 95, abd: 4 }, genou: 100, cheville: 10 };
  const K = (t, k, genou) => ({ ...copie(k), t, bras: copie(MAINS), ...(genou ? { jambes: { ...copie(k.jambes), [genou]: copie(GENOU) } } : {}) });
  E("squat-genou", { nom: "Squat + montée de genou alternée", duree: 4, reps: 6, affiche: 0.38, vue: "3/4", recalageDe: "squat-genou",
    camera: copie(sq.camera), muscles: { p: ["quadriceps", "fessiers"], s: ["flechisseurs", "abdominaux"] },
    tempo: [[0, "Descendre en squat"], [0.2, "Remonter et lever le genou droit"], [0.5, "Squat"], [0.7, "Remonter et lever le genou gauche"]],
    cles: [K(0, debout), K(0.15, bas), K(0.28, debout), K(0.38, debout, "D"), K(0.48, debout), K(0.63, bas), K(0.76, debout), K(0.86, debout, "G"), K(0.96, debout)],
    erreur: { texte: "le buste s'enroule vers le genou au lieu de rester droit : c'est le genou qui monte, pas les épaules qui descendent.", zone: ["lombaires"],
      cles: [K(0, debout), K(0.15, bas), K(0.28, debout), { ...K(0.38, debout, "D"), colonne: col(20, 14, 10) }, K(0.48, debout), K(0.63, bas), K(0.76, debout), { ...K(0.86, debout, "G"), colonne: col(20, 14, 10) }, K(0.96, debout)] } });
}

/* ---------- LOT 141 pour l'appli : sissy squat à genoux ---------- */
{ // À genoux, corps aligné des genoux à la tête, bras tendus devant ; on bascule vers l'arrière en pivotant sur les genoux puis on revient
  const D2R = Math.PI / 180, BRAS = bras2({ fk: { flex: 85, abd: 10 }, coude: 4 });
  const P = (t, a, plie = 0) => ({ t, racine: { p: [0, 8 + 46 * Math.cos(a * D2R), -46 * Math.sin(a * D2R)], r: [-a + plie, 0, 0] }, colonne: col(plie ? -plie : 0, 0, 0), bras: copie(BRAS),
    jambes: jambes2({ ik: [12, 6, -42], pole: [0, -1, 1], pied: [-30, -4, 0] }) });
  E("sissy-squat-genoux", { nom: "Sissy squat à genoux", duree: 4, reps: 10, affiche: 0.4, vue: "profil", recalageDe: "sissy-squat-genoux",
    camera: { cible: [0, 50, -10], dist: 420, el: 6 }, ombre: [0, -15, 70, 130], accessoires: [{ type: "tapis", p0: [0, 0, -15] }],
    muscles: { p: ["quadriceps"], s: ["abdominaux", "fessiers"] },
    tempo: [[0, "À genoux, corps aligné, bras devant"], [0.4, "Basculer en arrière, hanches tendues"], [0.75, "Revenir avec les quadriceps"]],
    cles: [P(0, 0), P(0.4, 30), P(0.55, 30), P(0.95, 0)],
    erreur: { texte: "les fesses partent vers les talons : on s'assoit au lieu de basculer, les quadriceps ne travaillent plus en longueur.", zone: ["quadriceps", "fessiers"],
      cles: [P(0, 0), P(0.4, 30, 50), P(0.55, 30, 50), P(0.95, 0)] } });
}

/* ---------- LOT 142 pour l'appli : rotation en planche latérale (bras qui passe sous le corps) ---------- */
{ // Planche latérale sur la main ; le bras du dessus monte vers le plafond puis passe sous le buste en tournant les épaules vers le sol
  const pl = EXERCICES["planche-laterale"], k0 = pl.cles[0];
  const P = (t, tour, mainD) => ({ ...copie(k0), t, racine: { ...copie(k0.racine), tour }, colonne: col(0, 0, 0, tour * 0.6),
    bras: { G: copie(k0.bras.G), D: mainD ? { ik: mainD, pole: [0, 1, 0], main: [0, 0, 0] } : copie(k0.bras.D) } });
  const SOUS = [30, 14, -18];
  E("planche-laterale-rotation", { nom: "Planche latérale avec rotation (bras sous le corps)", duree: 3, reps: 10, affiche: 0.5, vue: "face", recalageDe: "planche-laterale-rotation",
    camera: copie(pl.camera), ombre: copie(pl.ombre), accessoires: copie(pl.accessoires),
    muscles: { p: ["obliques", "abdominaux"], s: ["deltoides", "fessiers"] },
    tempo: [[0, "Planche latérale, bras vers le plafond"], [0.5, "Passer le bras sous le corps en tournant les épaules"], [0.8, "Rouvrir vers le plafond"]],
    cles: [P(0, 0), P(0.5, 35, SOUS), P(0.95, 0)],
    erreur: { texte: "le bassin tombe pendant la rotation : garder les hanches hautes, seules les épaules tournent.", zone: ["obliques"],
      cles: [P(0, 0), { ...P(0.5, 35, SOUS), racine: { ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - 8, k0.racine.p[2]], tour: 35 } }, P(0.95, 0)] } });
}

/* ---------- LOT 143 pour l'appli : planche latérale jambe levée ---------- */
{ // Planche latérale ; la jambe du dessus monte vers le plafond, tendue, puis redescend sans que le bassin bouge
  const pl = EXERCICES["planche-laterale"], k0 = pl.cles[0];
  const P = (t, abd) => ({ ...copie(k0), t, jambes: { G: copie(k0.jambes.G), D: { fk: { abd }, genou: 0 } } });
  E("planche-laterale-jambe", { nom: "Planche latérale jambe levée", duree: 3, reps: 10, affiche: 0.4, vue: "face", recalageDe: "planche-laterale-jambe",
    camera: copie(pl.camera), ombre: copie(pl.ombre), accessoires: copie(pl.accessoires),
    muscles: { p: ["obliques", "fessiers"], s: ["abdominaux", "deltoides"] },
    tempo: [[0, "Planche latérale, corps aligné"], [0.3, "Lever la jambe du dessus, tendue"], [0.7, "Redescendre lentement"]],
    cles: [P(0, 0), P(0.3, 38), P(0.55, 38), P(0.9, 0)],
    erreur: { texte: "le bassin s'affaisse quand la jambe monte : pousser la hanche du bas vers le haut pendant tout le mouvement.", zone: ["obliques"],
      cles: [P(0, 0), { ...P(0.3, 38), racine: { ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - 9, k0.racine.p[2]] } }, { ...P(0.55, 38), racine: { ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - 9, k0.racine.p[2]] } }, P(0.9, 0)] } });
}

/* ---------- LOT 144 pour l'appli : planche latérale coude-genou ---------- */
{ // Planche latérale, main du dessus derrière la tête ; le coude et le genou du dessus se rejoignent devant le ventre
  const pl = EXERCICES["planche-laterale"], k0 = pl.cles[0];
  const TETE = { fk: { flex: 10, abd: 125, rot: 30 }, coude: 140, doigts: 20 }, CRUNCH = { fk: { flex: 50, abd: 28, rot: 20 }, coude: 140, doigts: 20 };
  const P = (t, c) => ({ ...copie(k0), t, colonne: c ? col(20, 14, 6) : copie(k0.colonne),
    bras: { G: copie(k0.bras.G), D: copie(c ? CRUNCH : TETE) }, jambes: { G: copie(k0.jambes.G), D: c ? { fk: { flex: 75, abd: 8 }, genou: 95 } : { fk: { flex: 0, abd: 0 }, genou: 0 } } });   // flex explicite : une clé sans flex prendrait celle de la suivante
  E("planche-laterale-coude-genou", { nom: "Planche latérale coude au genou", duree: 2.5, reps: 12, affiche: 0.4, vue: "face", recalageDe: "planche-laterale-coude-genou",
    camera: copie(pl.camera), ombre: copie(pl.ombre), accessoires: copie(pl.accessoires),
    muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs", "deltoides"] },
    tempo: [[0, "Planche latérale, main derrière la tête"], [0.4, "Coude et genou se rejoignent"], [0.75, "Tendre à nouveau"]],
    cles: [P(0, false), P(0.4, true), P(0.9, false)],
    erreur: { texte: "le bassin tombe à chaque répétition : garder les hanches hautes, c'est le buste qui s'enroule.", zone: ["obliques"],
      cles: [P(0, false), { ...P(0.4, true), racine: { ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - 9, k0.racine.p[2]] } }, P(0.9, false)] } });
}

/* ---------- LOT 145 pour l'appli : planche latérale, genou du dessus plié qui monte ---------- */
{ // Planche latérale jambes tendues ; la jambe du dessus se plie et le genou monte vers le plafond, puis elle se tend à nouveau
  const pl = EXERCICES["planche-laterale"], k0 = pl.cles[0];
  const D = (flex, abd, genou) => ({ fk: { flex, abd }, genou });   // tous les champs à chaque clé (sinon la clé prend la valeur de la suivante)
  const P = (t, d, dy = 0) => ({ ...copie(k0), t, racine: { ...copie(k0.racine), p: [k0.racine.p[0], k0.racine.p[1] - dy, k0.racine.p[2]] }, jambes: { G: copie(k0.jambes.G), D: d } });
  E("planche-laterale-genou-leve", { nom: "Planche latérale, genou du dessus levé", duree: 3, reps: 12, affiche: 0.4, vue: "face", recalageDe: "planche-laterale-genou-leve",
    camera: copie(pl.camera), ombre: copie(pl.ombre), accessoires: copie(pl.accessoires),
    muscles: { p: ["obliques", "fessiers"], s: ["flechisseurs", "abdominaux"] },
    tempo: [[0, "Planche latérale, corps aligné"], [0.3, "Plier la jambe du dessus, genou vers le plafond"], [0.7, "Tendre et reposer"]],
    cles: [P(0, D(0, 0, 0)), P(0.3, D(40, 32, 95)), P(0.55, D(40, 32, 95)), P(0.9, D(0, 0, 0))],
    erreur: { texte: "le bassin tombe quand le genou monte : garder la hanche du bas poussée vers le haut.", zone: ["obliques"],
      cles: [P(0, D(0, 0, 0)), P(0.3, D(40, 32, 95), 9), P(0.55, D(40, 32, 95), 9), P(0.9, D(0, 0, 0))] } });
}

/* ---------- LOT 146 pour l'appli : planche → planche latérale (rotation), pompe + rotation ---------- */
{ // Planche haute ; on roule sur une main jusqu'à la planche latérale, bras du dessus vers le plafond, puis retour (cibles en coordonnées du monde)
  const pk = EXERCICES["pompe"].cles[0], bas = EXERCICES["pompe"].cles.reduce((a, c) => c.racine.p[1] < a.racine.p[1] ? c : a);
  const HAUT = s => ({ fk: { flex: 0, abd: 92 }, coude: 4, doigts: 10 });
  const LAT = s => ({ t: 0, racine: { ...copie(pk.racine), p: [pk.racine.p[0] - s * 6, pk.racine.p[1] + 4, pk.racine.p[2]], tour: -s * 80 }, colonne: col(0, 0, 0),
    bras: s > 0 ? { G: { ...copie(pk.bras.G), ik: [8, 5.5, 42] }, D: HAUT(-1) } : { G: HAUT(1), D: { ...copie(pk.bras.D), ik: [-8, 5.5, 42] } },
    jambes: { G: { ik: [s * 4 + 2, s > 0 ? 13 : 22, -84], pole: [0, 0, 1], pied: [80, 0, s * 80] }, D: { ik: [s * 4 - 2, s > 0 ? 22 : 13, -84], pole: [0, 0, 1], pied: [80, 0, s * 80] } } });
  const at = (k, t) => ({ ...copie(k), t });
  const MI = s => { const L = LAT(s); return { ...L, racine: { ...L.racine, p: [pk.racine.p[0] - s * 3, pk.racine.p[1] + 3, pk.racine.p[2]], tour: -s * 40 },   // mi-rotation : pieds plus hauts
    jambes: { G: { ik: [s * 6 + 8, 20, -84], pole: [0, -1, 0], pied: [110, 0, s * 40] }, D: { ik: [s * 6 - 8, 20, -84], pole: [0, -1, 0], pied: [110, 0, s * 40] } } }; };
  E("planche-vers-laterale", { nom: "Planche puis planche latérale (rotation alternée)", duree: 5, reps: 6, affiche: 0.3, vue: "3/4", recalageDe: "planche-vers-laterale",
    camera: { cible: [0, 34, -10], dist: 440, el: 16 }, ombre: [0, -10, 90, 200], accessoires: [{ type: "tapis", p0: [0, 0, -10] }],
    muscles: { p: ["obliques", "abdominaux"], s: ["deltoides", "pectoraux"] },
    tempo: [[0, "Planche haute"], [0.25, "Rouler en planche latérale, bras vers le plafond"], [0.5, "Revenir"], [0.75, "Autre côté"]],
    cles: [at(pk, 0), at(MI(1), 0.11), at(LAT(1), 0.22), at(LAT(1), 0.32), at(MI(1), 0.41), at(pk, 0.5), at(MI(-1), 0.61), at(LAT(-1), 0.72), at(LAT(-1), 0.82), at(MI(-1), 0.91), at(pk, 0.98)],
    erreur: { texte: "le bassin tombe pendant la rotation : garder le corps gainé comme une planche du début à la fin.", zone: ["obliques"],
      cles: [at(pk, 0), at(MI(1), 0.11), { ...at(LAT(1), 0.22), colonne: col(16, 0, 0) }, { ...at(LAT(1), 0.32), colonne: col(16, 0, 0) }, at(MI(1), 0.41), at(pk, 0.5), at(MI(-1), 0.61), { ...at(LAT(-1), 0.72), colonne: col(16, 0, 0) }, { ...at(LAT(-1), 0.82), colonne: col(16, 0, 0) }, at(MI(-1), 0.91), at(pk, 0.98)] } });
  // LOT 147 : pompe puis rotation en planche latérale, un côté puis l'autre
  const seq = []; [[0, pk], [0.08, bas], [0.17, pk], [0.23, MI(1)], [0.29, LAT(1)], [0.37, LAT(1)], [0.43, MI(1)], [0.5, pk],
    [0.58, bas], [0.67, pk], [0.73, MI(-1)], [0.79, LAT(-1)], [0.87, LAT(-1)], [0.93, MI(-1)], [0.99, pk]].forEach(([t, k]) => seq.push(at(k, t)));
  E("pompe-rotation", { nom: "Pompe + rotation en planche latérale", duree: 7, reps: 4, affiche: 0.33, vue: "3/4", recalageDe: "pompe-rotation",
    camera: { cible: [0, 34, -10], dist: 440, el: 16 }, ombre: [0, -10, 90, 200], accessoires: [{ type: "tapis", p0: [0, 0, -10] }],
    muscles: { p: ["pectoraux", "obliques"], s: ["triceps", "deltoides", "abdominaux"] },
    tempo: [[0, "Descendre en pompe"], [0.17, "Remonter et tourner en planche latérale"], [0.5, "Pompe"], [0.67, "Tourner de l'autre côté"]],
    cles: seq,
    erreur: { texte: "le bassin s'affaisse pendant la pompe et la rotation : rester gainé, corps droit comme une planche.", zone: ["lombaires", "obliques"],
      cles: seq.map(k => ({ ...copie(k), colonne: col(16, 0, 0) })) } });
}

/* ---------- LOT 148 pour l'appli : crunch sur le côté ---------- */
{ // Allongé sur le côté gauche, genoux pliés, main droite derrière la tête ; le buste et les jambes se rapprochent par une flexion latérale
  const lat = (l) => ({ lomb: { flex: 0, lat: -l * 0.5 }, thorax: { flex: 0, lat: -l * 0.5 }, cou: { flex: 0, lat: -l * 0.3 } });
  const TETE = { fk: { flex: 10, abd: 125, rot: 30 }, coude: 140, doigts: 20 }, DEVANT = { fk: { flex: 80, abd: 10 }, coude: 30 };
  const J = (abd) => ({ fk: { flex: 40, abd }, genou: 80, cheville: 10 });
  const P = (t, l, a) => ({ t, racine: { p: [0, 23 - l * 0.28, 0], r: [0, 0, -90] }, colonne: lat(l), bras: { G: copie(DEVANT), D: copie(TETE) }, jambes: { G: J(-a), D: J(a) } });
  E("crunch-cote", { nom: "Crunch sur le côté (allongé)", duree: 3, reps: 12, affiche: 0.4, vue: "face", recalageDe: "crunch-cote",
    camera: { cible: [-10, 20, 0], dist: 400, el: 18 }, ombre: [-10, 0, 200, 80], accessoires: [{ type: "tapis", p0: [-10, 0, 0], ry: 90 }],
    muscles: { p: ["obliques"], s: ["abdominaux"] },
    tempo: [[0, "Sur le côté, genoux pliés"], [0.4, "Rapprocher épaules et jambes"], [0.75, "Redescendre lentement"]],
    cles: [P(0, 0, 0), P(0.4, 24, 16), P(0.55, 24, 16), P(0.9, 0, 0)],
    erreur: { texte: "on tire sur la nuque avec la main : la tête part en avant au lieu que le côté du ventre travaille.", zone: ["trapezes"],
      cles: [P(0, 0, 0), { ...P(0.4, 8, 6), colonne: { ...lat(8), cou: { flex: 30, lat: 2 } } }, { ...P(0.55, 8, 6), colonne: { ...lat(8), cou: { flex: 30, lat: 2 } } }, P(0.9, 0, 0)] } });
}

/* ---------- LOT 149 pour l'appli : crunch jambe tendue levée, crunch + relevé des deux jambes ---------- */
{ // Mains derrière la tête ; 1) une jambe tendue décollée du sol pendant le crunch, 2) les jambes tendues montent en même temps que les épaules
  const cr = EXERCICES["crunch"], k = cr.cles, c0 = EXERCICES["ciseaux-allonge"].cles[0];
  const BRAS = th => bras2({ fk: { flex: 20 + th * 0.8, abd: 10 }, coude: 8 });   // bras tendus vers les genoux, comme le crunch (mains derrière la tête : coudes dans le sol à plat)
  const base = { camera: copie(cr.camera), ombre: copie(cr.ombre), accessoires: copie(cr.accessoires), vue: "3/4", muscles: { p: ["abdominaux"], s: ["flechisseurs", "obliques"] } };
  const tendue = { ik: [-12, 16, 86], pole: [0, 1, 0], pied: [0, 0, 0] };
  const P1 = (i, t) => ({ ...copie(k[i]), t, jambes: { G: copie(k[i].jambes.G), D: copie(tendue) } });
  E("crunch-jambe-tendue", { ...base, nom: "Crunch avec une jambe tendue levée", duree: 3, reps: 12, affiche: 0.45, recalageDe: "crunch-jambe-tendue",
    tempo: [[0, "Une jambe tendue décollée du sol"], [0.4, "Enrouler les épaules"], [0.75, "Redescendre, la jambe reste en l'air"]],
    cles: [P1(0, 0), P1(1, 0.4), P1(2, 0.5), P1(3, 0.95)],
    erreur: { texte: "la nuque se casse en avant : le menton reste loin de la poitrine, c'est le ventre qui enroule le buste.", zone: ["trapezes"],
      cles: [P1(0, 0), { ...P1(1, 0.4), colonne: col(4, 14, 40) }, { ...P1(2, 0.5), colonne: col(4, 14, 40) }, P1(3, 0.95)] } });
  const J = f => ({ fk: { flex: f, abd: 4 }, genou: 2, cheville: 25 });
  const P2 = (t, th, f) => ({ t, racine: { ...copie(k[0].racine), p: [0, k[0].racine.p[1] - Math.min(th, 12) / 2.4, k[0].racine.p[2]] }, colonne: col(th * 0.25, th, th * 0.4), bras: BRAS(th), jambes: { G: J(f), D: J(f) } });
  E("crunch-releve-jambes", { ...base, nom: "Crunch avec relevé des jambes tendues", duree: 3, reps: 12, affiche: 0.45, recalageDe: "crunch-releve-jambes",
    muscles: { p: ["abdominaux"], s: ["flechisseurs"] },
    tempo: [[0, "Allongé, jambes tendues"], [0.4, "Épaules et jambes montent ensemble"], [0.75, "Redescendre lentement"]],
    cles: [P2(0, 0, 10), P2(0.2, 15, 30), P2(0.4, 30, 50), P2(0.5, 30, 50), P2(0.72, 15, 30), P2(0.95, 0, 10)],
    erreur: { texte: "le bas du dos se cambre en redescendant les jambes : plaquer les lombaires au sol, réduire l'amplitude.", zone: ["lombaires"],
      cles: [P2(0, 0, 10), P2(0.2, 15, 30), P2(0.4, 30, 50), P2(0.5, 30, 50), P2(0.68, 15, 30), { ...P2(0.82, 0, 20), colonne: col(-8, 0, 0) }, P2(0.95, 0, 10)] } });
}

/* ---------- LOT 150 pour l'appli : pompes sur les genoux mains larges / serrées / diamant ---------- */
{ // Même transformation des mains que pompe-large / pompe-diamant, appliquée à la pompe sur les genoux
  const tr = f => cles => cles && cles.map(k => { const n = copie(k); for (const c of ["G", "D"]) n.bras[c] = f(n.bras[c], c === "G" ? 1 : -1); return n; });
  const V = (id, nom, muscles, f) => { const b = EXERCICES["pompe-genoux"];
    E(id, { ...copie(b), nom, muscles, recalageDe: id, cles: tr(f)(b.cles), erreur: b.erreur && { ...copie(b.erreur), cles: tr(f)(b.erreur.cles) } });
    delete EXERCICES[id].clesFemme; if (EXERCICES[id].erreur) delete EXERCICES[id].erreur.clesFemme; };
  V("pompe-genoux-large", "Pompe sur les genoux mains larges", { p: ["pectoraux"], s: ["triceps", "deltoides", "abdominaux"] },
    (b, s) => ({ ...b, ik: [38 * s, b.ik[1] + 1.5, b.ik[2]], pole: [b.pole[0] * 1.6, b.pole[1], b.pole[2]] }));
  V("pompe-genoux-serree", "Pompe sur les genoux mains serrées", { p: ["triceps", "pectoraux"], s: ["deltoides", "abdominaux"] },
    (b, s) => ({ ...b, ik: [14 * s, b.ik[1], b.ik[2]], pole: [b.pole[0] * 0.5, b.pole[1], b.pole[2]] }));
  V("pompe-genoux-diamant", "Pompe diamant sur les genoux", { p: ["triceps", "pectoraux"], s: ["deltoides", "abdominaux", "avant-bras"] },
    (b, s) => ({ ...b, ik: [7 * s, b.ik[1], b.ik[2]], pole: [b.pole[0] * 0.4, b.pole[1], b.pole[2]] }));
}

/* ---------- LOT 151 pour l'appli : pompe archer, pompe à genoux mains décalées ---------- */
{ // Archer : mains très écartées ; on descend vers une main (coude plié) pendant que l'autre bras reste tendu sur le côté
  const pl = EXERCICES["pompe-large"], haut = pl.cles[0], bas = pl.cles[1];
  const MAINS = k => ({ G: { ...copie(k.bras.G), ik: [50, k.bras.G.ik[1], k.bras.G.ik[2]], pole: [1, 0.15, -1] }, D: { ...copie(k.bras.D), ik: [-50, k.bras.D.ik[1], k.bras.D.ik[2]], pole: [-1, 0.15, -1] } });
  const K = (t, k, x = 0, dy = 0) => ({ ...copie(k), t, racine: { ...copie(k.racine), p: [x, k.racine.p[1] + dy, k.racine.p[2]] }, bras: MAINS(k) });
  E("pompe-archer", { ...copie(pl), nom: "Pompe archer (une main puis l'autre)", duree: 5, reps: 6, affiche: 0.25, vue: "face", recalageDe: "pompe-archer",
    camera: { cible: [0, 25, 10], dist: 420, el: 16 }, muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux"] },
    tempo: [[0, "Mains très écartées"], [0.25, "Descendre vers la main gauche, bras droit tendu"], [0.5, "Remonter"], [0.75, "Vers la main droite"]],
    cles: [K(0, haut), K(0.25, bas, 18, 4), K(0.33, bas, 18, 4), K(0.5, haut), K(0.75, bas, -18, 4), K(0.83, bas, -18, 4), K(0.98, haut)],
    erreur: { texte: "le bassin s'affaisse et tourne vers le bras plié : garder le corps gainé et face au sol.", zone: ["lombaires"],
      cles: [K(0, haut), { ...K(0.25, bas, 18, 0), colonne: col(-12, 0, -10, 12) }, { ...K(0.33, bas, 18, 0), colonne: col(-12, 0, -10, 12) }, K(0.5, haut), { ...K(0.75, bas, -18, 0), colonne: col(-12, 0, -10, -12) }, { ...K(0.83, bas, -18, 0), colonne: col(-12, 0, -10, -12) }, K(0.98, haut)] } });
  delete EXERCICES["pompe-archer"].clesFemme; if (EXERCICES["pompe-archer"].erreur) delete EXERCICES["pompe-archer"].erreur.clesFemme;
}
{ // Pompe à genoux mains décalées : une main plus en avant que l'autre
  const b = EXERCICES["pompe-genoux"];
  const dec = cles => cles.map(k => { const n = copie(k); n.bras.G.ik = [n.bras.G.ik[0], n.bras.G.ik[1], n.bras.G.ik[2] + 12]; n.bras.D.ik = [n.bras.D.ik[0], n.bras.D.ik[1], n.bras.D.ik[2] - 8]; return n; });
  E("pompe-genoux-decalee", { ...copie(b), nom: "Pompe sur les genoux mains décalées", recalageDe: "pompe-genoux-decalee", cles: dec(b.cles), erreur: b.erreur && { ...copie(b.erreur), cles: dec(b.erreur.cles) } });
  delete EXERCICES["pompe-genoux-decalee"].clesFemme; if (EXERCICES["pompe-genoux-decalee"].erreur) delete EXERCICES["pompe-genoux-decalee"].erreur.clesFemme;
}

/* ---------- LOT 152 pour l'appli : pompe + genou vers la poitrine (alterné) ---------- */
{ // Pompe, puis en haut un genou monte vers la poitrine (jambe du mountain climber), on alterne les jambes
  const pk = EXERCICES["pompe"].cles[0], bas = EXERCICES["pompe"].cles.reduce((a, c) => c.racine.p[1] < a.racine.p[1] ? c : a), mc = EXERCICES["mountain-climber"].cles[1];
  const genou = c => { const k = copie(mc); if (c === "D") { k.jambes = { G: copie(pk.jambes.G), D: { ...copie(mc.jambes.G), ik: [-mc.jambes.G.ik[0], mc.jambes.G.ik[1], mc.jambes.G.ik[2]] } }; } return k; };
  const at = (k, t) => ({ ...copie(k), t });
  const seq = [[0, pk], [0.12, bas], [0.25, pk], [0.35, genou("G")], [0.45, pk], [0.57, bas], [0.7, pk], [0.8, genou("D")], [0.92, pk]].map(([t, k]) => at(k, t));
  E("pompe-genou", { nom: "Pompe + genou vers la poitrine (alterné)", duree: 5, reps: 6, affiche: 0.35, vue: "3/4", recalageDe: "pompe-genou",
    camera: { cible: [0, 30, 0], dist: 400, el: 16 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["pectoraux", "abdominaux"], s: ["triceps", "flechisseurs", "deltoides"] },
    tempo: [[0, "Descendre en pompe"], [0.25, "Remonter, genou gauche vers la poitrine"], [0.45, "Pompe"], [0.7, "Genou droit"]],
    cles: seq,
    erreur: { texte: "le bassin monte très haut quand le genou avance : garder le dos plat, comme en planche.", zone: ["abdominaux"],
      cles: seq.map((k, i) => (i === 3 || i === 7) ? { ...k, racine: { ...k.racine, p: [0, k.racine.p[1] + 10, k.racine.p[2]], r: [k.racine.r[0] + 10, 0, 0] } } : k) } });
}

/* ---------- LOT 153 pour l'appli : planche spiderman, pompe spiderman ---------- */
{ // En planche, un genou passe par l'extérieur vers le coude du même côté (cibles du pied en coordonnées du monde)
  const pk = EXERCICES["pompe"].cles[0], bas = EXERCICES["pompe"].cles.reduce((a, c) => c.racine.p[1] < a.racine.p[1] ? c : a);
  const spider = c => { const s = c === "G" ? 1 : -1, k = copie(pk);
    k.racine = { ...k.racine, p: [s * 3, k.racine.p[1] + 3, k.racine.p[2]], r: [k.racine.r[0] + 2, 0, 0] };
    k.jambes[c] = { ik: [s * 36, 32, -14], pole: [s, 0.4, 0.2], pied: [80, 0, s * 40] }; return k; };
  const at = (k, t) => ({ ...copie(k), t });
  const base = { vue: "dos", camera: { cible: [0, 30, 0], dist: 400, el: 24 }, ombre: [0, 0, 100, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }] };
  const err = seq => seq.map(k => k.jambes.G.ik[0] > 30 || k.jambes.D.ik[0] < -30 ? { ...k, racine: { ...k.racine, p: [k.racine.p[0], k.racine.p[1] + 10, k.racine.p[2]], r: [k.racine.r[0] + 10, 0, 0] } } : k);
  const s1 = [[0, pk], [0.2, spider("G")], [0.32, spider("G")], [0.5, pk], [0.7, spider("D")], [0.82, spider("D")], [0.98, pk]].map(([t, k]) => at(k, t));
  E("planche-spiderman", { ...base, nom: "Planche spiderman (genou vers le coude)", duree: 3, reps: 10, affiche: 0.26, recalageDe: "planche-spiderman",
    muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs", "deltoides"] },
    tempo: [[0, "Planche haute"], [0.2, "Genou gauche vers le coude gauche, par l'extérieur"], [0.5, "Reposer"], [0.7, "Genou droit"]],
    cles: s1, erreur: { texte: "les fesses montent quand le genou avance : garder le bassin bas, à hauteur des épaules.", zone: ["abdominaux"], cles: err(s1) } });
  const s2 = [[0, pk], [0.12, bas], [0.25, pk], [0.35, spider("G")], [0.45, pk], [0.57, bas], [0.7, pk], [0.8, spider("D")], [0.92, pk]].map(([t, k]) => at(k, t));
  E("pompe-spiderman", { ...base, nom: "Pompe spiderman (pompe + genou vers le coude)", duree: 5, reps: 6, affiche: 0.35, recalageDe: "pompe-spiderman",
    muscles: { p: ["pectoraux", "obliques"], s: ["triceps", "flechisseurs", "abdominaux"] },
    tempo: [[0, "Descendre en pompe"], [0.25, "Remonter, genou gauche vers le coude"], [0.45, "Pompe"], [0.7, "Genou droit"]],
    cles: s2, erreur: { texte: "les fesses montent quand le genou avance : garder le corps gainé, bassin bas.", zone: ["abdominaux"], cles: err(s2) } });
}

/* ---------- LOT 154 pour l'appli : pompe hindoue ---------- */
{ // Mains et pieds fixes (coordonnées du monde) : chien tête en bas → plongée poitrine près du sol → chien tête en haut → retour
  const MAINS = pole => bras2({ ik: [20, 3, 64], pole, main: MAIN_SOL });
  const PIEDS = (y, pied, pole) => jambes2({ ik: [12, y, -70], pole, pied });
  const K = (t, y, z, pitch, c, bras, jambes) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: c, bras, jambes });
  const chien = t => K(t, 75, -8, 130, col(0, 0, 0), MAINS([0.3, 0, -1]), PIEDS(8, PIED_PLAT(4), [0, 0, 1]));
  const plonge = t => K(t, 44, 8, 102, col(0, 0, -10), MAINS([0.8, 0.3, -1]), PIEDS(15, [85, 0, 0], [0, -1, 0.3]));
  const cobra = t => K(t, 26, 20, 64, col(-18, -10, -8), MAINS([0.3, 0, -1]), PIEDS(13, [95, 0, 0], [0, -1, 0.2]));
  const vers = t => K(t, 62, -2, 118, col(0, 0, -5), MAINS([0.5, 0.1, -1]), PIEDS(16, [45, 0, 0], [0, -0.5, 1]));   // talons qui se lèvent
  E("pompe-hindoue", { nom: "Pompe hindoue (chien tête en bas → chien tête en haut)", duree: 5, reps: 8, affiche: 0.42, vue: "profil", recalageDe: "pompe-hindoue",
    camera: { cible: [0, 40, 5], dist: 440, el: 8 }, ombre: [0, 5, 70, 170], accessoires: [{ type: "tapis", p0: [0, 0, 5] }],
    muscles: { p: ["pectoraux", "deltoides", "triceps"], s: ["lombaires", "abdominaux", "ischios"] },
    tempo: [[0, "Chien tête en bas"], [0.2, "Plonger, poitrine près du sol"], [0.4, "Remonter en chien tête en haut"], [0.7, "Repousser les hanches en arrière"]],
    cles: [chien(0), vers(0.1), plonge(0.2), cobra(0.4), cobra(0.5), plonge(0.7), vers(0.83), chien(0.95)],
    erreur: { texte: "les épaules remontent vers les oreilles en chien tête en haut : pousser le sol loin de soi, épaules basses.", zone: ["trapezes"],
      cles: [chien(0), vers(0.1), plonge(0.2), { ...cobra(0.4), colonne: col(-30, -14, -30) }, { ...cobra(0.5), colonne: col(-30, -14, -30) }, plonge(0.7), vers(0.83), chien(0.95)] } });
}

/* ---------- LOT 156 pour l'appli : pont fessier avec marche, pont jambe tendue vers le plafond ---------- */
{ // Bassin tenu en haut du pont ; une jambe quitte le sol (genou plié vers la poitrine, ou jambe tendue vers le plafond), puis l'autre
  const pf = EXERCICES["pont-fessier"], bas = pf.cles[0], haut = pf.cles[1];
  const LEVE = { genou: { fk: { flex: 28, abd: 4 }, genou: 100, cheville: 15 }, tendue: { fk: { flex: 42, abd: 4 }, genou: 2, cheville: 15 } };   // angles par rapport au bassin incliné du pont
  const K = (t, k, c, type) => { const n = { ...copie(k), t }; if (c) n.jambes = { ...copie(k.jambes), [c]: copie(LEVE[type]) }; return n; };
  const base = { camera: copie(pf.camera), ombre: copie(pf.ombre), accessoires: copie(pf.accessoires), vue: "3/4" };
  for (const [id, nom, type, tempo] of [["pont-marche", "Pont fessier avec marche (genoux alternés)", "genou", "Un genou monte, le bassin reste haut"],
    ["pont-jambe-verticale", "Pont fessier, jambe tendue vers le plafond (alternée)", "tendue", "Tendre une jambe vers le plafond, bassin immobile"]]) {
    const seq = [K(0, bas), K(0.15, haut), K(0.28, haut, "D", type), K(0.42, haut), K(0.56, haut, "G", type), K(0.7, haut), K(0.9, bas)];
    E(id, { ...base, nom, duree: 5, reps: 6, affiche: 0.3, recalageDe: id,
      muscles: { p: ["fessiers", "ischios"], s: ["abdominaux", "lombaires"] },
      tempo: [[0, "Monter le bassin"], [0.2, tempo], [0.45, "Changer de jambe"], [0.75, "Redescendre"]],
      cles: seq,
      erreur: { texte: "le bassin penche du côté de la jambe levée : serrer la fesse d'appui pour garder les hanches à la même hauteur.", zone: ["fessiers"],
        cles: seq.map((k, i) => (i === 2 || i === 4) ? { ...k, racine: { ...k.racine, p: [k.racine.p[0], k.racine.p[1] - 6, k.racine.p[2]], r: [k.racine.r[0] + 8, 0, i === 2 ? 8 : -8] } } : k) } });
  }
}

/* ---------- LOT 157 pour l'appli : pont en table ---------- */
{ // Assis, mains derrière (doigts vers les pieds), pieds à plat : le bassin monte jusqu'à un buste horizontal, genoux à 90°
  const P = (t, y, z, pitch, c = col(0, 0, 8)) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: c,
    bras: bras2({ ik: [17, 3, -44], pole: [0.1, 1, 0.4], main: MAIN_SOL }), jambes: jambes2({ ik: [13, 5, 42], pole: [0, 1, 1], pied: PIED_PLAT(0) }) });
  const assis = t => P(t, 24, -6, -58), table = t => P(t, 52, 0, -86);
  E("pont-table", { nom: "Pont en table (table top bridge)", duree: 3.5, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "pont-table",
    camera: { cible: [0, 30, 0], dist: 420, el: 8 }, ombre: [0, 0, 80, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers", "triceps"], s: ["ischios", "deltoides", "abdominaux"] },
    tempo: [[0, "Assis, mains derrière, pieds à plat"], [0.35, "Pousser dans les mains et les talons, bassin haut"], [0.7, "Redescendre sans s'asseoir"]],
    cles: [assis(0), table(0.35), table(0.55), assis(0.9)],
    erreur: { texte: "la tête part en arrière et le bassin reste bas : regarder le plafond, pousser les hanches jusqu'à l'horizontale.", zone: ["fessiers", "trapezes"],
      cles: [assis(0), P(0.35, 36, -3, -74, col(0, 0, -20)), P(0.55, 36, -3, -74, col(0, 0, -20)), assis(0.9)] } });
  // LOT 158 : pont en table avec écart des pieds (petits sauts)
  const PJ = (t, x, dy = 0) => { const k = table(t); k.jambes = jambes2({ ik: [x, 5 + dy, 42], pole: [x / 40, 1, 1], pied: PIED_PLAT(0) }); return k; };
  E("pont-table-jack", { nom: "Pont en table avec écart des pieds", duree: 1.6, reps: 16, affiche: 0.5, vue: "face", recalageDe: "pont-table-jack",
    camera: { cible: [0, 30, 10], dist: 420, el: 10 }, ombre: [0, 0, 90, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
    muscles: { p: ["fessiers", "triceps"], s: ["adducteurs", "deltoides", "abdominaux"] },
    tempo: [[0, "Bassin haut, pieds serrés"], [0.5, "Les pieds s'écartent, le bassin reste haut"]],
    cles: [PJ(0, 13), PJ(0.25, 22, 4), PJ(0.5, 32), PJ(0.75, 22, 4), PJ(0.98, 13)],
    erreur: { texte: "le bassin retombe à chaque écart : serrer les fessiers pour garder la table.", zone: ["fessiers"],
      cles: [PJ(0, 13), { ...PJ(0.5, 32), racine: { p: [0, 40, -2], r: [-76, 0, 0] } }, PJ(0.98, 13)] } });
}

/* ---------- LOT 158 pour l'appli : fente basse bras levés (genou arrière au sol) ---------- */
{ // Comme l'étirement des fléchisseurs (genou au sol), bras tendus au-dessus de la tête ; le bassin avance doucement
  const ef = EXERCICES["etirement-flechisseurs"];
  const HAUT = bras2({ fk: { flex: 170, abd: 12 }, coude: 4 });
  const up = cles => cles.map(k => ({ ...copie(k), bras: copie(HAUT), colonne: col(-8, -4, -4) }));
  E("fente-basse-bras-haut", { ...copie(ef), nom: "Fente basse bras levés (genou arrière au sol)", recalageDe: "fente-basse-bras-haut",
    muscles: { p: ["flechisseurs"], s: ["quadriceps", "fessiers", "deltoides"] },
    tempo: [[0, "Genou arrière au sol, bras au-dessus de la tête"], [0.4, "Avancer le bassin, poitrine haute · tenir"], [0.75, "Revenir doucement"]],
    cles: up(ef.cles), erreur: ef.erreur && { ...copie(ef.erreur), cles: up(ef.erreur.cles) } });
  delete EXERCICES["fente-basse-bras-haut"].clesFemme; if (EXERCICES["fente-basse-bras-haut"].erreur) delete EXERCICES["fente-basse-bras-haut"].erreur.clesFemme;
  // LOT 159 : fentes avant / arrière bras tendus au-dessus de la tête (mêmes jambes et bassin)
  for (const [id, base, nom] of [["fente-avant-bras-haut", "fente-avant", "Fente avant bras tendus au-dessus de la tête"], ["fente-arriere-bras-haut", "fente-arriere", "Fente arrière bras tendus au-dessus de la tête"]]) {
    const b = EXERCICES[base], hb = cles => cles.map(k => ({ ...copie(k), bras: copie(HAUT) }));
    E(id, { ...copie(b), nom, recalageDe: id, muscles: { p: ["quadriceps", "fessiers"], s: ["deltoides", "abdominaux", "ischios"] },
      cles: hb(b.cles), erreur: b.erreur && { ...copie(b.erreur), cles: hb(b.erreur.cles) } });
    delete EXERCICES[id].clesFemme; if (EXERCICES[id].erreur) delete EXERCICES[id].erreur.clesFemme;
  }
  // LOT 160 : fente arrière puis la jambe arrière revient en genou haut / en coup de pied tendu (cibles du pied en coordonnées du monde)
  { const fa = EXERCICES["fente-arriere"], c = fa.cles;
    const LEVE = { genou: s => ({ ik: [s * 13, 44, 24], pole: [0, 0.3, 1], pied: [20, s * 6, 0] }), pied: s => ({ ik: [s * 13, 62, 78], pole: [0, 1, 0.2], pied: [-20, s * 6, 0] }) };
    const avec = (k, t, cote, type) => ({ ...copie(k), t, bras: copie(k.bras), jambes: { ...copie(k.jambes), [cote]: LEVE[type](cote === "G" ? 1 : -1) } });
    const debout = c[0];
    for (const [id, nom, type, ids] of [["fente-arriere-genou", "Fente arrière + genou haut", "genou"], ["fente-arriere-coup-pied", "Fente arrière + coup de pied avant", "pied"]]) {
      const cles = [...c.slice(0, 13).map(copie), avec(debout, 0.455, "D", type), ...c.slice(13).map(copie), avec(debout, 0.955, "G", type)];
      cles.sort((a, b) => a.t - b.t);
      E(id, { ...copie(fa), nom, recalageDe: id, affiche: 0.455, cles, muscles: { p: ["quadriceps", "fessiers"], s: ["flechisseurs", "ischios", "abdominaux"] },
        tempo: [[0, "Reculer une jambe, descendre"], [0.36, "Remonter et ramener la jambe devant"], [0.5, "Autre jambe"], [0.86, "Remonter et ramener la jambe devant"]],
        erreur: undefined });
      delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur;
    }
  }
  // LOT 161 : fente sprinter — fente arrière, bras qui balancent comme en course (bras opposé à la jambe avant devant), selon la profondeur
  { const fa = EXERCICES["fente-arriere"], y0 = fa.cles[0].racine.p[1], yb = Math.min(...fa.cles.map(k => k.racine.p[1]));
    const B = (f, avant) => avant ? { fk: { flex: 8 + 62 * f, abd: 12 }, coude: 25 + 65 * f } : { fk: { flex: 8 - 48 * f, abd: 12 }, coude: 25 + 60 * f };
    const sprint = cles => cles.map(k => { const n = copie(k), f = Math.max(0, Math.min(1, (y0 - k.racine.p[1]) / (y0 - yb))), dDerriere = k.t < 0.5;
      n.bras = { G: B(f, !dDerriere), D: B(f, dDerriere) }; return n; });
    E("fente-sprinter", { ...copie(fa), nom: "Fente sprinter (bras de course)", recalageDe: "fente-sprinter", cles: sprint(fa.cles),
      muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "deltoides", "mollets"] }, erreur: fa.erreur && { ...copie(fa.erreur), cles: sprint(fa.erreur.cles) } });
    delete EXERCICES["fente-sprinter"].clesFemme; if (EXERCICES["fente-sprinter"].erreur) delete EXERCICES["fente-sprinter"].erreur.clesFemme;
  }
  // LOT 162 : fente en diagonale (pied avant à 45°) et fente avec jambe arrière levée en remontant
  { const fv = EXERCICES["fente-avant"], c = fv.cles;
    const diag = cles => cles.map(k => { const n = copie(k), g = n.jambes.G, dz = g.ik[2] - 6;
      n.jambes.G = { ...g, ik: [13 + dz * 0.55, g.ik[1], 6 + dz * 0.8], pole: [g.pole[0] + dz / 120, g.pole[1], g.pole[2]], pied: [g.pied[0], g.pied[1] + dz / 3, g.pied[2]] };
      n.racine = { ...n.racine, p: [n.racine.p[0] + dz * 0.25, n.racine.p[1], n.racine.p[2] * 0.8] }; return n; });
    E("fente-diagonale", { ...copie(fv), nom: "Fente en diagonale (pied avant à 45°)", recalageDe: "fente-diagonale", vue: "face", cles: diag(c),
      erreur: fv.erreur && { ...copie(fv.erreur), cles: diag(fv.erreur.cles) } });
    delete EXERCICES["fente-diagonale"].clesFemme; if (EXERCICES["fente-diagonale"].erreur) delete EXERCICES["fente-diagonale"].erreur.clesFemme;
    const leve = { ...copie(c[7]), t: 0.68, racine: { p: [4, 96, 72], r: [10, 0, 0] }, colonne: col(4, 2, 0),
      jambes: { G: { ik: [13, 8, 78.5], pole: [0.2, 0, 1], pied: [0, 10, 0] }, D: { ik: [-13, 40, 22], pole: [0, -1, -0.3], pied: [40, -4, 0] } } };
    const cl = [...c.slice(0, 8).map(copie), leve, { ...copie(c[7]), t: 0.75 }, { ...copie(c[9]), t: 0.78 }, { ...copie(c[10]), t: 0.81 }, { ...copie(c[11]), t: 0.84 }, { ...copie(c[12]), t: 0.9 }, { ...copie(c[13]) }];
    E("fente-jambe-levee", { ...copie(fv), nom: "Fente avec jambe arrière levée", recalageDe: "fente-jambe-levee", affiche: 0.68, cles: cl,
      muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "lombaires", "mollets"] },
      tempo: [[0, "Grand pas en avant, descendre"], [0.58, "Remonter sur la jambe avant, lever la jambe arrière"], [0.76, "Redescendre en fente"], [0.85, "Revenir debout"]] });
    delete EXERCICES["fente-jambe-levee"].clesFemme; delete EXERCICES["fente-jambe-levee"].erreur;
  }
  // LOT 163 : squat bras tendus au-dessus de la tête
  { const sq = EXERCICES["squat"], hb = cles => cles.map(k => ({ ...copie(k), bras: copie(HAUT) }));
    E("squat-bras-haut", { ...copie(sq), nom: "Squat bras tendus au-dessus de la tête", recalageDe: "squat-bras-haut",
      muscles: { p: ["quadriceps", "fessiers"], s: ["deltoides", "lombaires", "abdominaux"] }, cles: hb(sq.cles), erreur: sq.erreur && { ...copie(sq.erreur), cles: hb(sq.erreur.cles) } });
    delete EXERCICES["squat-bras-haut"].clesFemme; if (EXERCICES["squat-bras-haut"].erreur) delete EXERCICES["squat-bras-haut"].erreur.clesFemme;
  }
}

/* ---------- LOT 164 pour l'appli : squat cosaque ---------- */
{ // Pieds très écartés (cibles fixes) ; on descend sur une jambe, l'autre reste tendue pointe vers le haut, puis de l'autre côté
  const BRAS = bras2({ fk: { flex: 80, abd: 10 }, coude: 10 });
  const pied = (s, plie) => ({ ik: [s * 42, 8, 4], pole: plie ? [s, 0, 1] : [s * 0.3, 0, 1], pied: plie ? [0, s * 25, 0] : [-25, s * 25, 0] });
  const P = (t, x, y, pitch, cote) => ({ t, racine: { p: [x, y, -4], r: [pitch, 0, 0] }, colonne: col(4, 2, 0), bras: copie(BRAS),
    jambes: { G: pied(1, cote !== "D"), D: pied(-1, cote !== "G") } });
  E("squat-cosaque", { nom: "Squat cosaque (d'un côté puis de l'autre)", duree: 5, reps: 6, affiche: 0.25, vue: "face", recalageDe: "squat-cosaque",
    camera: { cible: [0, 70, 0], dist: 440, el: 6 }, ombre: [0, 0, 120, 80],
    muscles: { p: ["quadriceps", "adducteurs", "fessiers"], s: ["ischios", "mollets"] },
    tempo: [[0, "Pieds très écartés"], [0.25, "Descendre sur la jambe gauche, jambe droite tendue"], [0.5, "Revenir au centre"], [0.75, "De l'autre côté"]],
    cles: [P(0, 0, 90, 4, null), P(0.25, 26, 52, 28, "G"), P(0.32, 26, 52, 28, "G"), P(0.5, 0, 90, 4, null), P(0.75, -26, 52, 28, "D"), P(0.82, -26, 52, 28, "D"), P(0.98, 0, 90, 4, null)],
    erreur: { texte: "le talon de la jambe pliée décolle et le dos s'arrondit : descendre moins bas, poitrine haute.", zone: ["lombaires"],
      cles: [P(0, 0, 90, 4, null), { ...P(0.25, 26, 52, 40, "G"), colonne: col(28, 14, 0) }, { ...P(0.32, 26, 52, 40, "G"), colonne: col(28, 14, 0) }, P(0.5, 0, 90, 4, null),
        { ...P(0.75, -26, 52, 40, "D"), colonne: col(28, 14, 0) }, { ...P(0.82, -26, 52, 40, "D"), colonne: col(28, 14, 0) }, P(0.98, 0, 90, 4, null)] } });
  // LOT 165 : sissy squat debout — sur la pointe des pieds, genoux loin devant, corps aligné genoux-épaules qui bascule en arrière
  const PS = (t, y, z, pitch) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, 4), bras: bras2({ fk: { flex: 80, abd: 10 }, coude: 10 }),
    jambes: jambes2({ ik: [11, 9, 8], pole: [0.1, 0, 1], pied: [18, 6, 0] }) });
  E("sissy-squat", { nom: "Sissy squat debout", duree: 4, reps: 10, affiche: 0.42, vue: "profil", recalageDe: "sissy-squat",
    camera: { cible: [0, 70, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 90],
    muscles: { p: ["quadriceps"], s: ["abdominaux", "fessiers"] },
    tempo: [[0, "Sur la pointe des pieds"], [0.42, "Genoux devant, buste en arrière, hanches tendues"], [0.75, "Remonter avec les quadriceps"]],
    cles: [PS(0, 95, 2, 0), PS(0.42, 70, 6, -38), PS(0.55, 70, 6, -38), PS(0.95, 95, 2, 0)],
    erreur: { texte: "les fesses partent en arrière : c'est un squat classique, les quadriceps travaillent moins en longueur.", zone: ["quadriceps"],
      cles: [PS(0, 95, 2, 0), { ...PS(0.42, 62, -14, 30), colonne: col(10, 4, 4) }, { ...PS(0.55, 62, -14, 30), colonne: col(10, 4, 4) }, PS(0.95, 95, 2, 0)] } });
  // LOT 166 : skater squat (une jambe, genou arrière plié qui descend vers le sol) et squat sumo doigts au sol
  const PK = (t, y, z, pitch, f, g) => ({ t, racine: { p: [4, y, z], r: [pitch, 0, 0] }, colonne: col(f * 0.2, f * 0.1, 0), bras: bras2({ fk: { flex: 70 + f, abd: 10 }, coude: 10 }),
    jambes: { G: { ik: [12, 8, 4], pole: [0.2, 0, 1], pied: [0, 8, 0] }, D: { fk: { flex: g, abd: 2 }, genou: 95, cheville: 20 } } });
  E("skater-squat", { nom: "Skater squat (squat sur une jambe, genou arrière plié)", duree: 3.5, reps: 8, affiche: 0.45, vue: "profil", recalageDe: "skater-squat",
    camera: { cible: [0, 65, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 90], muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "abdominaux"] },
    tempo: [[0, "Sur une jambe, l'autre pliée derrière"], [0.45, "Descendre, le genou arrière frôle le sol"], [0.75, "Remonter"]],
    cles: [PK(0, 94, 0, 4, 0, -12), PK(0.45, 60, -10, 34, 10, -5), PK(0.55, 60, -10, 34, 10, -5), PK(0.95, 94, 0, 4, 0, -12)],
    erreur: { texte: "le genou d'appui rentre vers l'intérieur : le pousser dans l'axe du pied.", zone: ["adducteurs"],
      cles: [PK(0, 94, 0, 4, 0, -12), { ...PK(0.45, 60, -10, 34, 10, -5), jambes: { G: { ik: [12, 8, 4], pole: [-0.6, 0, 1], pied: [0, 8, 0] }, D: { fk: { flex: -5, abd: 2 }, genou: 95, cheville: 20 } } },
        { ...PK(0.55, 60, -10, 34, 10, -5), jambes: { G: { ik: [12, 8, 4], pole: [-0.6, 0, 1], pied: [0, 8, 0] }, D: { fk: { flex: -5, abd: 2 }, genou: 95, cheville: 20 } } }, PK(0.95, 94, 0, 4, 0, -12)] } });
  { const sm = EXERCICES["squat-sumo"], y0 = sm.cles[0].racine.p[1], yb = Math.min(...sm.cles.map(k => k.racine.p[1]));
    const touche = cles => cles.map(k => { const n = copie(k), f = (y0 - k.racine.p[1]) / (y0 - yb);
      n.racine = { ...n.racine, r: [n.racine.r[0] + 22 * f, 0, 0] }; n.bras = bras2({ fk: { flex: 85 - 70 * f, abd: 8 }, coude: 8 }); return n; });
    E("squat-sumo-sol", { ...copie(sm), nom: "Squat sumo, doigts au sol", recalageDe: "squat-sumo-sol", cles: touche(sm.cles), erreur: sm.erreur && { ...copie(sm.erreur), cles: touche(sm.erreur.cles) } });
    delete EXERCICES["squat-sumo-sol"].clesFemme; if (EXERCICES["squat-sumo-sol"].erreur) delete EXERCICES["squat-sumo-sol"].erreur.clesFemme;
  }
  // LOT 167 : squat + développé (mains aux épaules en bas, bras tendus en haut) ; squat + coup de pied latéral alterné
  { const sq = EXERCICES["squat"], y0 = sq.cles[0].racine.p[1], yb = Math.min(...sq.cles.map(k => k.racine.p[1]));
    const press = cles => cles.map(k => { const n = copie(k), f = (y0 - k.racine.p[1]) / (y0 - yb);
      n.bras = bras2({ fk: { flex: 170 - 160 * f, abd: 12 + 68 * f, rot: 80 * f }, coude: 4 + 126 * f }); return n; });   // en bas : mains aux épaules (rotation externe, comme curl-poulie-haute)
    E("squat-developpe", { ...copie(sq), nom: "Squat + développé bras au-dessus de la tête", recalageDe: "squat-developpe",
      muscles: { p: ["quadriceps", "fessiers", "deltoides"], s: ["triceps", "abdominaux"] }, cles: press(sq.cles), erreur: sq.erreur && { ...copie(sq.erreur), cles: press(sq.erreur.cles) } });
    delete EXERCICES["squat-developpe"].clesFemme; if (EXERCICES["squat-developpe"].erreur) delete EXERCICES["squat-developpe"].erreur.clesFemme;
    const debout = sq.cles[0], bas = sq.cles[7], MAINS = bras2({ fk: { flex: 32, abd: 16 }, coude: 100 });
    const K = (t, k, c) => { const n = { ...copie(k), t, bras: copie(MAINS) }; if (c) n.jambes = { ...copie(k.jambes), [c]: { fk: { flex: 4, abd: 48 }, genou: 4, cheville: 10 } }; return n; };
    E("squat-coup-pied-cote", { ...copie(sq), nom: "Squat + coup de pied sur le côté (alterné)", recalageDe: "squat-coup-pied-cote", duree: 4, reps: 6, affiche: 0.38,
      muscles: { p: ["quadriceps", "fessiers"], s: ["abducteurs", "abdominaux"] },
      tempo: [[0, "Squat"], [0.28, "Remonter et donner un coup de pied sur le côté"], [0.5, "Squat"], [0.78, "Autre jambe"]],
      cles: [K(0, debout), K(0.15, bas), K(0.28, debout), K(0.38, debout, "D"), K(0.48, debout), K(0.63, bas), K(0.76, debout), K(0.86, debout, "G"), K(0.96, debout)], erreur: undefined });
    delete EXERCICES["squat-coup-pied-cote"].clesFemme; delete EXERCICES["squat-coup-pied-cote"].erreur;
  }
  // LOT 168 : squat sur banc au poids du corps (bras devant), squat + rotation du buste en remontant
  { const sb = EXERCICES["squat-banc-goblet"], DEVANT = bras2({ fk: { flex: 85, abd: 8 }, coude: 5 }), dv = cles => cles.map(k => ({ ...copie(k), bras: copie(DEVANT) }));
    E("squat-banc", { ...copie(sb), nom: "Squat sur banc (poids du corps)", recalageDe: "squat-banc", accessoires: [copie(sb.accessoires[0])],
      muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "abdominaux"] }, cles: dv(sb.cles), erreur: sb.erreur && { ...copie(sb.erreur), cles: dv(sb.erreur.cles) } });
    delete EXERCICES["squat-banc"].clesFemme; if (EXERCICES["squat-banc"].erreur) delete EXERCICES["squat-banc"].erreur.clesFemme;
    const sq = EXERCICES["squat"], debout = sq.cles[0], bas = sq.cles[7], MAINS = bras2({ fk: { flex: 32, abd: 16 }, coude: 100 });
    const K = (t, k, rot = 0) => ({ ...copie(k), t, bras: copie(MAINS), colonne: rot ? col(0, 0, 0, rot) : copie(k.colonne) });
    E("squat-torsion", { ...copie(sq), nom: "Squat + rotation du buste (alternée)", recalageDe: "squat-torsion", vue: "face", duree: 4, reps: 6, affiche: 0.38,
      muscles: { p: ["quadriceps", "fessiers"], s: ["obliques", "abdominaux"] },
      tempo: [[0, "Squat, mains à la poitrine"], [0.28, "Remonter en tournant le buste"], [0.5, "Squat"], [0.78, "Tourner de l'autre côté"]],
      cles: [K(0, debout), K(0.15, bas), K(0.28, debout), K(0.38, debout, 40), K(0.48, debout), K(0.63, bas), K(0.76, debout), K(0.86, debout, -40), K(0.96, debout)], erreur: undefined });
    delete EXERCICES["squat-torsion"].clesFemme; delete EXERCICES["squat-torsion"].erreur;
  }
  // LOT 169 : squat thrust (burpee sans le saut) ; demi-squat tenu + montée sur la pointe des pieds
  { const bp = EXERCICES["burpee"], c = bp.cles;
    const sans = cl => cl && [...cl.slice(0, 7).map(copie), { ...copie(cl[0]), t: 0.8 }, copie(cl[9])];   // mêmes indices que le burpee : on garde son recalage
    E("squat-thrust", { ...copie(bp), nom: "Squat thrust (burpee sans saut)", recalageDe: "burpee", clesFemme: sans(bp.clesFemme),
      tempo: [[0, "S'accroupir, mains au sol"], [0.24, "Pieds en arrière : planche"], [0.5, "Pieds sous les mains"], [0.68, "Se relever"]],
      cles: sans(c), erreur: undefined });
    delete EXERCICES["squat-thrust"].erreur;
    const sq = EXERCICES["squat"], k3 = sq.cles[3], MAINS = bras2({ fk: { flex: 80, abd: 10 }, coude: 10 });
    const pointes = (t, h) => { const n = { ...copie(k3), t, bras: copie(MAINS) }; n.racine = { ...n.racine, p: [n.racine.p[0], k3.racine.p[1] + h, n.racine.p[2]] };
      for (const c2 of ["G", "D"]) { const j2 = n.jambes[c2]; n.jambes[c2] = { ...j2, ik: [j2.ik[0], j2.ik[1] + h, j2.ik[2]], pied: [j2.pied[0] + h * 5, j2.pied[1], j2.pied[2]] }; } return n; };
    E("squat-mollets", { ...copie(sq), nom: "Demi-squat tenu + montée sur la pointe des pieds", recalageDe: "squat-mollets", duree: 2.5, reps: 15, affiche: 0.4,
      muscles: { p: ["mollets", "quadriceps"], s: ["fessiers"] }, tempo: [[0, "Demi-squat tenu"], [0.4, "Monter sur la pointe des pieds"], [0.7, "Redescendre lentement"]],
      cles: [pointes(0, 0), pointes(0.4, 6), pointes(0.55, 6), pointes(0.95, 0)], erreur: undefined });
    delete EXERCICES["squat-mollets"].clesFemme; delete EXERCICES["squat-mollets"].erreur;
  }
  // LOT 170 : kickback jambe tendue à quatre pattes ; coup de pied avant debout jambe tendue (alterné)
  { const dk = EXERCICES["donkey-kick"], TENDUE = { fk: { flex: -6, abd: 2 }, genou: 3, cheville: 20 };
    const tend = cl => cl && cl.map(k => k.jambes.D.fk ? { ...copie(k), jambes: { ...copie(k.jambes), D: copie(TENDUE) } } : copie(k));
    E("kickback-jambe-tendue", { ...copie(dk), nom: "Kickback jambe tendue (à quatre pattes)", recalageDe: "kickback-jambe-tendue", cles: tend(dk.cles), clesFemme: tend(dk.clesFemme),
      erreur: dk.erreur && { ...copie(dk.erreur), cles: tend(dk.erreur.cles), clesFemme: tend(dk.erreur.clesFemme) } });
    const sq = EXERCICES["squat"], debout = sq.cles[0], BRAS = bras2({ fk: { flex: 0, abd: 70 }, coude: 8 });
    const K = (t, c) => { const n = { ...copie(debout), t, bras: copie(BRAS) }; if (c) n.jambes = { ...copie(debout.jambes), [c]: { fk: { flex: 78, abd: 2 }, genou: 3, cheville: 10 } }; return n; };
    E("coup-pied-avant", { ...copie(sq), nom: "Coup de pied avant, jambe tendue (alterné)", recalageDe: "coup-pied-avant", duree: 2.5, reps: 12, affiche: 0.25, vue: "profil",
      muscles: { p: ["flechisseurs", "quadriceps"], s: ["abdominaux", "ischios"] },
      tempo: [[0, "Debout, bras écartés"], [0.25, "Lancer une jambe tendue vers l'avant"], [0.5, "Autre jambe"]],
      cles: [K(0), K(0.25, "D"), K(0.5), K(0.75, "G"), K(0.98)], erreur: undefined });
    delete EXERCICES["coup-pied-avant"].clesFemme; delete EXERCICES["coup-pied-avant"].erreur;
  }
  // LOT 171 : à quatre pattes, la jambe monte sur le côté genou plié (fire hydrant) ou tendue
  { const dk = EXERCICES["donkey-kick"];
    // cibles du pied en coordonnées du monde (hanche droite vers [-9, 48, -2]) : l'abduction seule ferait glisser la jambe le long du sol
    for (const [id, nom, haut] of [["quadrupede-cote-plie", "À quatre pattes, genou plié levé sur le côté", { ik: [-50, 44, -46], pole: [-1, 1, 0], pied: [170, 0, 0] }],
      ["quadrupede-cote-tendu", "À quatre pattes, jambe tendue levée sur le côté", { ik: [-86, 40, -6], pole: [0, 1, 0], pied: [90, 0, -90] }]]) {
      const rep = cl => cl && cl.map(k => k.jambes.D.fk ? { ...copie(k), jambes: { ...copie(k.jambes), D: copie(haut) } } : copie(k));
      E(id, { ...copie(dk), nom, recalageDe: id, vue: "dos", muscles: { p: ["fessiers", "abducteurs"], s: ["abdominaux", "obliques"] },
        tempo: [[0, "À quatre pattes, dos plat"], [0.4, "Lever la jambe sur le côté, bassin immobile"], [0.75, "Redescendre lentement"]],
        cles: rep(dk.cles), clesFemme: rep(dk.clesFemme), erreur: dk.erreur && { ...copie(dk.erreur), texte: "le bassin bascule du côté de la jambe levée : garder les hanches à la même hauteur.", cles: rep(dk.erreur.cles), clesFemme: rep(dk.erreur.clesFemme) } });
    }
  }
  // LOT 172 : coups de pied d'arts martiaux en garde — latéral et front snap (genou armé puis détente)
  { const sq = EXERCICES["squat"], debout = sq.cles[0], GARDE = bras2({ fk: { flex: 35, abd: 18 }, coude: 128 });
    const K = (t, jD, rz = 0) => { const n = { ...copie(debout), t, bras: copie(GARDE), racine: { ...copie(debout.racine), r: [0, 0, rz] } }; if (jD) n.jambes = { ...copie(debout.jambes), D: jD }; return n; };
    const ARME_L = { fk: { flex: 70, abd: 30 }, genou: 110, cheville: 10 }, LAT = { fk: { flex: 10, abd: 88 }, genou: 4, cheville: 10 };
    const ARME_F = { fk: { flex: 85, abd: 4 }, genou: 115, cheville: 10 }, FRONT = { fk: { flex: 80, abd: 4 }, genou: 4, cheville: -20 };
    const base = { ...copie(sq), duree: 2.5, reps: 10, erreur: undefined, muscles: { p: ["fessiers", "abducteurs", "flechisseurs"], s: ["abdominaux", "quadriceps"] } };
    E("coup-pied-lateral", { ...base, nom: "Coup de pied latéral (en garde)", recalageDe: "coup-pied-lateral", vue: "face", affiche: 0.4,
      tempo: [[0, "En garde"], [0.25, "Armer le genou"], [0.4, "Détendre la jambe sur le côté, talon en avant"], [0.6, "Réarmer puis reposer"]],
      cles: [K(0), K(0.25, copie(ARME_L), -8), K(0.4, copie(LAT), -18), K(0.5, copie(LAT), -18), K(0.65, copie(ARME_L), -8), K(0.95)] });
    E("coup-pied-front", { ...base, nom: "Coup de pied avant fouetté (front snap kick)", recalageDe: "coup-pied-front", vue: "profil", affiche: 0.4,
      tempo: [[0, "En garde"], [0.25, "Monter le genou"], [0.4, "Détendre la jambe vers l'avant"], [0.6, "Ramener le pied, reposer"]],
      cles: [K(0), K(0.25, copie(ARME_F)), K(0.4, copie(FRONT)), K(0.5, copie(FRONT)), K(0.65, copie(ARME_F)), K(0.95)] });
        // LOT 173 : coup de pied circulaire (roundhouse) — genou armé sur le côté, bassin qui pivote, tibia qui fouette
    const KR = (t, jD, yaw = 0, rz = 0) => { const n = K(t, jD, rz); n.racine = { ...n.racine, r: [0, yaw, rz] }; n.colonne = col(0, 0, 0, -yaw * 0.5); return n; };
    const ARME_R = { fk: { flex: 60, abd: 62 }, genou: 120, cheville: 10 }, ROND = { fk: { flex: 55, abd: 70 }, genou: 8, cheville: 10 };
    E("coup-pied-circulaire", { ...base, nom: "Coup de pied circulaire (roundhouse)", recalageDe: "coup-pied-circulaire", vue: "face", affiche: 0.42,
      tempo: [[0, "En garde"], [0.25, "Armer le genou sur le côté, pivoter sur le pied d'appui"], [0.42, "Fouetter le tibia"], [0.65, "Réarmer puis reposer"]],
      cles: [KR(0), KR(0.25, copie(ARME_R), -25, -6), KR(0.42, copie(ROND), -40, -12), KR(0.5, copie(ROND), -40, -12), KR(0.65, copie(ARME_R), -25, -6), KR(0.95)] });
    delete EXERCICES["coup-pied-circulaire"].clesFemme; delete EXERCICES["coup-pied-circulaire"].erreur;
    for (const id of ["coup-pied-lateral", "coup-pied-front"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 174 : battements de jambes à plat ventre (swimmer kicks) ; genou haut puis talon-fesse, même jambe, en alternance
  { const sm = EXERCICES["superman"], k0 = sm.cles[0], HAUT = bras2({ fk: { flex: 172, abd: 10 }, coude: 4 });
    const J = f => ({ fk: { flex: f, abd: 4 }, genou: 2, cheville: -40 });
    const P = (t, g, d) => ({ t, racine: copie(k0.racine), colonne: col(-6, -6, -4), bras: copie(HAUT), jambes: { G: J(g), D: J(d) } });
    E("battements-ventre", { ...copie(sm), nom: "Battements de jambes à plat ventre (swimmer kicks)", recalageDe: "battements-ventre", duree: 1.2, reps: 20, affiche: 0.25,
      muscles: { p: ["fessiers", "lombaires"], s: ["ischios", "trapezes"] }, tempo: [[0, "Poitrine et jambes décollées"], [0.25, "Petits battements rapides"]],
      cles: [P(0, -4, -4), P(0.25, -14, 2), P(0.5, -4, -4), P(0.75, 2, -14), P(0.98, -4, -4)], erreur: undefined });
    delete EXERCICES["battements-ventre"].clesFemme; delete EXERCICES["battements-ventre"].erreur;
    const sq = EXERCICES["squat"], debout = sq.cles[0], BRAS = bras2({ fk: { flex: 30, abd: 12 }, coude: 90 });
    const GEN = { fk: { flex: 88, abd: 4 }, genou: 92, cheville: 10 }, TAL = { fk: { flex: -8, abd: 2 }, genou: 120, cheville: -20 }, MI = s => ({ ik: [s * 12, 22, -10], pole: [0, 0, 1], pied: [30, 0, 0] });   // pied levé juste derrière (cible) : la descente ne traverse plus le sol
    const K = (t, c, jj) => { const n = { ...copie(debout), t, bras: copie(BRAS) }; if (c) n.jambes = { ...copie(debout.jambes), [c]: copie(jj) }; return n; };
    E("genou-talon", { ...copie(sq), nom: "Genou haut puis talon-fesse (même jambe, alterné)", recalageDe: "genou-talon", duree: 2.4, reps: 12, affiche: 0.12, vue: "profil",
      muscles: { p: ["flechisseurs", "ischios"], s: ["quadriceps", "mollets"] }, tempo: [[0, "Genou haut"], [0.25, "Talon vers la fesse"], [0.5, "Autre jambe"]],
      cles: [K(0), K(0.12, "D", GEN), K(0.25, "D", TAL), K(0.32, "D", MI(-1)), K(0.39), K(0.5), K(0.62, "G", GEN), K(0.75, "G", TAL), K(0.82, "G", MI(1)), K(0.89), K(0.98)], erreur: undefined });
    delete EXERCICES["genou-talon"].clesFemme; delete EXERCICES["genou-talon"].erreur;
  }
  // LOT 175 : fente sautée — fente basse, saut, les jambes s'inversent en l'air, réception en fente de l'autre côté (cibles des pieds en coordonnées du monde)
  { const BRAS = (g) => ({ G: { fk: { flex: g ? 40 : -20, abd: 12 }, coude: 70 }, D: { fk: { flex: g ? -20 : 40, abd: 12 }, coude: 70 } });
    const avant = s => ({ ik: [s * 12, 8, 34], pole: [s * 0.2, 0, 1], pied: [0, s * 6, 0] }), arriere = s => ({ ik: [s * 12, 17, -42], pole: [0, -0.2, 1], pied: [70, s * 4, 0] });
    const bas = (t, gAvant) => ({ t, racine: { p: [0, 62, -2], r: [6, 0, 0] }, colonne: col(0, 0, 0), bras: BRAS(!gAvant),
      jambes: { G: gAvant ? avant(1) : arriere(1), D: gAvant ? arriere(-1) : avant(-1) } });
    const air = t => ({ t, racine: { p: [0, 104, 0], r: [2, 0, 0] }, colonne: col(0, 0, 0), bras: BRAS(true),
      jambes: { G: { ik: [12, 30, 6], pole: [0.2, 0, 1], pied: [30, 6, 0] }, D: { ik: [-12, 30, -6], pole: [-0.2, 0, 1], pied: [30, -6, 0] } } });
    E("fente-sautee", { nom: "Fente sautée (changement de jambe en l'air)", duree: 1.8, reps: 12, affiche: 0.02, vue: "profil", recalageDe: "fente-sautee",
      camera: { cible: [0, 75, 0], dist: 460, el: 6 }, ombre: [0, 0, 80, 120], muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "mollets"] },
      tempo: [[0, "Fente basse"], [0.25, "Sauter, inverser les jambes"], [0.5, "Réception en fente, autre jambe devant"]],
      cles: [bas(0, true), air(0.25), bas(0.5, false), air(0.75), bas(0.98, true)] });
  }
  // LOT 176 : sauts du patineur — saut latéral, réception sur une jambe (genou fléchi), l'autre jambe croisée derrière ; bras qui balancent
  { const pose = (t, s) => { // s = +1 : réception sur la jambe gauche, côté +x
      const appui = s > 0 ? "G" : "D", libre = s > 0 ? "D" : "G";
      const j = { [appui]: { ik: [s * 44, 8, 4], pole: [s * 0.2, 0, 1], pied: [0, s * 8, 0] }, [libre]: { fk: { flex: -18, abd: -14 }, genou: 70, cheville: -10 } };
      return { t, racine: { p: [s * 32, 80, -4], r: [22, 0, -s * 6] }, colonne: col(6, 4, 0), jambes: j,
        bras: { G: { fk: { flex: s > 0 ? -25 : 55, abd: 12 }, coude: 30 }, D: { fk: { flex: s > 0 ? 55 : -25, abd: 12 }, coude: 30 } } }; };
    const air = t => ({ t, racine: { p: [0, 100, 0], r: [8, 0, 0] }, colonne: col(0, 0, 0), bras: bras2({ fk: { flex: 15, abd: 20 }, coude: 30 }),
      jambes: { G: { ik: [12, 24, 4], pole: [0.2, 0, 1], pied: [30, 6, 0] }, D: { ik: [-12, 24, 4], pole: [-0.2, 0, 1], pied: [30, -6, 0] } } });
    E("sauts-patineur", { nom: "Sauts du patineur (skater hops)", duree: 2, reps: 12, affiche: 0.02, vue: "face", recalageDe: "sauts-patineur",
      camera: { cible: [0, 70, 0], dist: 520, el: 6 }, ombre: [0, 0, 160, 90], muscles: { p: ["fessiers", "quadriceps"], s: ["abducteurs", "mollets"] },
      tempo: [[0, "Réception sur la jambe gauche, l'autre croisée derrière"], [0.25, "Sauter sur le côté"], [0.5, "Réception sur la jambe droite"]],
      cles: [pose(0, 1), air(0.25), pose(0.5, -1), air(0.75), pose(0.98, 1)] });
  }
  // LOT 177 : skip (saut sur un pied, genou opposé haut, bras opposé) ; petits sauts sur une jambe
  { const sq = EXERCICES["squat"], debout = sq.cles[0];
    const BR = (gAvant) => ({ G: { fk: { flex: gAvant ? 55 : -25, abd: 10 }, coude: 80 }, D: { fk: { flex: gAvant ? -25 : 55, abd: 10 }, coude: 80 } });
    const GEN = { fk: { flex: 85, abd: 4 }, genou: 95, cheville: 10 };
    const K = (t, dy, genou, bras) => { const n = { ...copie(debout), t, bras: bras ? BR(bras === "G") : bras2({ fk: { flex: 10, abd: 10 }, coude: 60 }) };
      n.racine = { ...n.racine, p: [n.racine.p[0], debout.racine.p[1] + dy, n.racine.p[2]] };
      if (dy > 0) for (const c of ["G", "D"]) n.jambes[c] = { ...n.jambes[c], ik: [n.jambes[c].ik[0], n.jambes[c].ik[1] + dy, n.jambes[c].ik[2]], pied: [25, n.jambes[c].pied[1], 0] };
      if (genou) n.jambes[genou] = copie(GEN); return n; };
    E("skip", { ...copie(sq), nom: "Skip (saut sur un pied, genou opposé haut)", recalageDe: "skip", duree: 1.4, reps: 20, affiche: 0.18, vue: "profil",
      muscles: { p: ["flechisseurs", "mollets"], s: ["quadriceps", "fessiers"] }, tempo: [[0, "Sauter sur un pied, l'autre genou monte"], [0.5, "Changer"]],
      cles: [K(0, 0), K(0.18, 6, "D", "G"), K(0.36, 0, "D", "G"), K(0.5, 0), K(0.68, 6, "G", "D"), K(0.86, 0, "G", "D"), K(0.98, 0)], erreur: undefined });
    const PLIEE = { fk: { flex: -10, abd: 2 }, genou: 80, cheville: -10 };
    const H = (t, dy) => { const n = K(t, dy, null, null); n.jambes.D = copie(PLIEE); n.bras = bras2({ fk: { flex: 20, abd: 14 }, coude: 70 }); return n; };
    E("sauts-une-jambe", { ...copie(sq), nom: "Petits sauts sur une jambe", recalageDe: "sauts-une-jambe", duree: 1, reps: 15, affiche: 0.5, vue: "profil",
      muscles: { p: ["mollets", "quadriceps"], s: ["fessiers"] }, tempo: [[0, "Sur une jambe, genou souple"], [0.5, "Rebondir sur l'avant du pied"]],
      cles: [H(0, 0), H(0.5, 6), H(0.98, 0)], erreur: undefined });
    for (const id of ["skip", "sauts-une-jambe"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 178 : saut avec torsion — hanches et pieds tournent d'un côté puis de l'autre, épaules face à l'avant (pieds en coordonnées du monde)
  { const R = Math.PI / 180, BR = bras2({ fk: { flex: 40, abd: 14 }, coude: 90 });
    const P = (t, yaw, y) => { const c = Math.cos(yaw * R), sn = Math.sin(yaw * R), h = y > 95 ? 18 : 8;
      const pied = s => ({ ik: [s * 11 * c, h, -s * 11 * sn + 3], pole: [s * 0.2 * c + sn, 0, c], pied: [y > 95 ? 25 : 0, yaw + s * 6, 0] });
      return { t, racine: { p: [0, y, 0], r: [8, yaw, 0] }, colonne: col(0, 0, 0, -yaw * 0.9), bras: copie(BR), jambes: { G: pied(1), D: pied(-1) } }; };
    E("saut-torsion", { nom: "Saut avec torsion des hanches", duree: 1.2, reps: 16, affiche: 0.02, vue: "face", recalageDe: "saut-torsion",
      camera: { cible: [0, 80, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 70], muscles: { p: ["obliques", "mollets"], s: ["quadriceps", "abdominaux"] },
      tempo: [[0, "Réception hanches tournées, épaules face"], [0.25, "Sauter"], [0.5, "Tourner de l'autre côté"]],
      cles: [P(0, 35, 90), P(0.25, 0, 102), P(0.5, -35, 90), P(0.75, 0, 102), P(0.98, 35, 90)] });
  }
  // LOT 179 : saut de grenouille — squat large doigts au sol, détente verticale bras en l'air, réception basse
  { const ss = EXERCICES["squat-sumo-sol"], bas = ss.cles.reduce((a, c) => c.racine.p[1] < a.racine.p[1] ? c : a), haut = ss.cles[0];
    const air = t => { const n = { ...copie(haut), t, bras: bras2({ fk: { flex: 165, abd: 20 }, coude: 6 }) };
      n.racine = { ...n.racine, p: [n.racine.p[0], haut.racine.p[1] + 10, n.racine.p[2]] };
      for (const c of ["G", "D"]) n.jambes[c] = { ...n.jambes[c], ik: [n.jambes[c].ik[0] * 0.8, n.jambes[c].ik[1] + 10, n.jambes[c].ik[2]], pied: [30, n.jambes[c].pied[1], 0] }; return n; };
    E("saut-grenouille", { ...copie(ss), nom: "Saut de grenouille (squat large → détente)", recalageDe: "saut-grenouille", duree: 2, reps: 10, affiche: 0.05,
      muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "mollets"] },
      tempo: [[0, "Squat large, doigts au sol"], [0.4, "Sauter, bras vers le ciel"], [0.7, "Réception souple, redescendre"]],
      cles: [{ ...copie(bas), t: 0 }, air(0.4), { ...copie(bas), t: 0.75 }, { ...copie(bas), t: 0.98 }], erreur: undefined });
    delete EXERCICES["saut-grenouille"].clesFemme; delete EXERCICES["saut-grenouille"].erreur;
  }
  // LOT 180 : allongé sur le côté — clamshell (genou du dessus s'ouvre, pieds joints) ; adduction (jambe du dessous qui monte)
  { const base = { racine: { p: [0, 22, 0], r: [0, 0, -90] }, colonne: { lomb: { flex: 0, lat: 0 }, thorax: { flex: 0, lat: 0 }, cou: { flex: 0, lat: -10 } },
      bras: { G: { fk: { flex: 160, abd: 10 }, coude: 120 }, D: { fk: { flex: 60, abd: 10 }, coude: 60 } } };
    // cibles des pieds en coordonnées du monde (corps couché selon x, tête vers +x, ventre vers +z) : genoux pliés devant, pieds empilés derrière
    const C = (t, a) => ({ t, ...copie(base), jambes: { G: { ik: [-52, 8, 6], pole: [0, -0.3, 1], pied: [0, 0, 0] },
      D: { ik: [-52, 19, 6], pole: [0, a / 40, 1 - a / 80], pied: [0, 0, 0] } } });
    const cam = { camera: { cible: [-10, 25, 0], dist: 400, el: 20 }, ombre: [-10, 0, 200, 80], accessoires: [{ type: "tapis", p0: [-10, 0, 0], ry: 90 }], vue: "face" };
    E("clamshell", { ...cam, nom: "Clamshell (allongé sur le côté, genou qui s'ouvre)", duree: 2.5, reps: 15, affiche: 0.4, recalageDe: "clamshell",
      muscles: { p: ["fessiers", "abducteurs"], s: [] }, tempo: [[0, "Genoux pliés, pieds joints"], [0.4, "Ouvrir le genou du dessus, pieds collés"], [0.75, "Refermer lentement"]],
      cles: [C(0, 0), C(0.4, 38), C(0.55, 38), C(0.9, 0)],
      erreur: { texte: "le bassin roule vers l'arrière pour ouvrir plus grand : garder les hanches empilées.", zone: ["fessiers"],
        cles: [C(0, 0), { ...C(0.4, 38), racine: { p: [0, 22, 0], r: [0, 0, -72] } }, { ...C(0.55, 38), racine: { p: [0, 22, 0], r: [0, 0, -72] } }, C(0.9, 0)] } });
    const TEND = abd => ({ fk: { flex: 0, abd }, genou: 2, cheville: 10 });
    const A = (t, a) => ({ t, ...copie(base), jambes: { G: TEND(-a), D: { ik: [-30, 5, 42], pole: [0, 1, 0.3], pied: [0, 0, 0] } } });   // jambe du dessus pliée devant, pied posé
    E("adduction-allonge", { ...cam, nom: "Adduction allongé sur le côté (jambe du dessous qui monte)", duree: 2.5, reps: 15, affiche: 0.4, recalageDe: "adduction-allonge",
      muscles: { p: ["adducteurs"], s: ["abdominaux"] }, tempo: [[0, "Jambe du dessous tendue"], [0.4, "La monter de quelques centimètres"], [0.75, "Redescendre sans poser"]],
      cles: [A(0, 0), A(0.4, 22), A(0.55, 22), A(0.9, 0)], erreur: undefined });
    delete EXERCICES["adduction-allonge"].erreur;
  }
  // LOT 181 : pont grenouille (plantes des pieds jointes, genoux ouverts) ; hip thrust à genoux
  { const pf = EXERCICES["pont-fessier"];
    const gren = cl => cl && cl.map(k => ({ ...copie(k), jambes: { G: { ik: [5, 7, 40], pole: [1, 0.5, 0], pied: [0, 0, 55] }, D: { ik: [-5, 7, 40], pole: [-1, 0.5, 0], pied: [0, 0, -55] } } }));
    E("pont-grenouille", { ...copie(pf), nom: "Pont grenouille (plantes des pieds jointes)", recalageDe: "pont-grenouille", vue: "face",
      muscles: { p: ["fessiers"], s: ["adducteurs", "ischios"] }, cles: gren(pf.cles), erreur: pf.erreur && { ...copie(pf.erreur), cles: gren(pf.erreur.cles) } });
    delete EXERCICES["pont-grenouille"].clesFemme; if (EXERCICES["pont-grenouille"].erreur) delete EXERCICES["pont-grenouille"].erreur.clesFemme;
    const JG = jambes2({ ik: [12, 6, -42], pole: [0, -1, 1], pied: [-30, -4, 0] }), BR = bras2({ fk: { flex: 4, abd: 10 }, coude: 10 });
    const K = (t, y, z, pitch) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, 0), bras: copie(BR), jambes: copie(JG) });
    E("hip-thrust-genoux", { nom: "Hip thrust à genoux", duree: 3, reps: 12, affiche: 0.02, vue: "profil", recalageDe: "hip-thrust-genoux",
      camera: { cible: [0, 45, -10], dist: 420, el: 6 }, ombre: [0, -15, 70, 130], accessoires: [{ type: "tapis", p0: [0, 0, -15] }],
      muscles: { p: ["fessiers"], s: ["ischios", "abdominaux"] }, tempo: [[0, "Assis en arrière vers les talons"], [0.4, "Pousser les hanches vers l'avant, serrer les fessiers"], [0.75, "Revenir en arrière"]],
      cles: [K(0, 42, -14, 22), K(0.4, 54, 0, -4), K(0.55, 54, 0, -4), K(0.95, 42, -14, 22)],
      erreur: { texte: "le bas du dos se cambre au lieu des hanches qui avancent : garder les côtes basses, serrer les fessiers.", zone: ["lombaires"],
        cles: [K(0, 42, -14, 22), { ...K(0.4, 52, -4, -14), colonne: col(-20, -8, 0) }, { ...K(0.55, 52, -4, -14), colonne: col(-20, -8, 0) }, K(0.95, 42, -14, 22)] } });
  }
  // LOT 182 : extension de hanche à plat ventre (jambe tendue alternée) ; abduction allongé sur le côté (jambe du dessus tendue)
  { const sm = EXERCICES["superman"], k0 = sm.cles[0], FRONT = bras2({ fk: { flex: 0, abd: 10 }, coude: 2, prono: 90 });   // bras le long du corps
    const J = f => ({ fk: { flex: f, abd: 4 }, genou: 2, cheville: -40 });
    const P = (t, g, d) => ({ t, racine: copie(k0.racine), colonne: col(0, 0, -6), bras: copie(FRONT), jambes: { G: J(g), D: J(d) } });
    E("extension-hanche-ventre", { ...copie(sm), nom: "Extension de hanche à plat ventre (jambe tendue alternée)", recalageDe: "extension-hanche-ventre", duree: 3, reps: 12, affiche: 0.25,
      muscles: { p: ["fessiers"], s: ["ischios", "lombaires"] }, tempo: [[0, "À plat ventre, bras le long du corps"], [0.25, "Lever une jambe tendue, bassin au sol"], [0.5, "Changer de jambe"]],
      cles: [P(0, 0, 0), P(0.25, -14, 0), P(0.42, 0, 0), P(0.6, 0, -14), P(0.85, 0, 0)],
      erreur: { texte: "le bassin se décolle et tourne pour monter plus haut : garder les deux hanches au sol.", zone: ["lombaires"],
        cles: [P(0, 0, 0), { ...P(0.25, -26, 0), racine: { ...copie(k0.racine), r: [k0.racine.r[0], 0, 10] } }, P(0.42, 0, 0), { ...P(0.6, 0, -26), racine: { ...copie(k0.racine), r: [k0.racine.r[0], 0, -10] } }, P(0.85, 0, 0)] } });
    delete EXERCICES["extension-hanche-ventre"].clesFemme; if (EXERCICES["extension-hanche-ventre"].erreur) delete EXERCICES["extension-hanche-ventre"].erreur.clesFemme;
    const ad = EXERCICES["adduction-allonge"], base = ad.cles[0];
    const T = (t, a) => ({ ...copie(base), t, jambes: { G: { fk: { flex: 0, abd: 0 }, genou: 2, cheville: 10 }, D: { fk: { flex: 0, abd: a }, genou: 2, cheville: 10 } } });
    E("abduction-allonge", { ...copie(ad), nom: "Abduction allongé sur le côté (jambe du dessus tendue)", recalageDe: "abduction-allonge",
      muscles: { p: ["abducteurs", "fessiers"], s: ["obliques"] }, tempo: [[0, "Jambes tendues, empilées"], [0.4, "Monter la jambe du dessus"], [0.75, "Redescendre lentement"]],
      cles: [T(0, 0), T(0.4, 38), T(0.55, 38), T(0.9, 0)], erreur: undefined });
    delete EXERCICES["abduction-allonge"].erreur;
  }
  // LOT 183 : moulin (jambes écartées, un bras au ciel, l'autre main vers le pied opposé) ; coude au genou debout
  { const pied = s => ({ ik: [s * 32, 8, 4], pole: [s * 0.4, 0, 1], pied: [0, s * 20, 0] });
    const M = (t, y, pitch, rot, f) => ({ t, racine: { p: [0, y, -4], r: [pitch, 0, 0] }, colonne: col(f * 10, f * 6, 0, rot),
      bras: { G: { ik: [16 + f * 6, 190 - f * 40, 0], pole: [1, 0, 0] }, D: { ik: [-22 + f * 48, 70 - f * 54, 6 + f * 6], pole: [-0.3, 0, -1] } }, jambes: { G: pied(1), D: pied(-1) } });   // mains en cibles : bras gauche au ciel, main droite vers le pied gauche
    E("moulin", { nom: "Moulin (windmill) au poids du corps", duree: 4, reps: 8, affiche: 0.45, vue: "face", recalageDe: "moulin",
      camera: { cible: [0, 75, 0], dist: 460, el: 8 }, ombre: [0, 0, 110, 80], muscles: { p: ["obliques", "ischios"], s: ["fessiers", "deltoides"] },
      tempo: [[0, "Jambes écartées, bras gauche au ciel"], [0.45, "Pencher et tourner, main droite vers le pied gauche"], [0.75, "Remonter"]],
      cles: [M(0, 94, 0, 0, 0), M(0.45, 82, 58, -35, 1), M(0.55, 82, 58, -35, 1), M(0.95, 94, 0, 0, 0)], erreur: undefined });
    const sq = EXERCICES["squat"], debout = sq.cles[0], TETE = bras2({ fk: { flex: 10, abd: 125, rot: 30 }, coude: 140, doigts: 20 });
    const K = (t, c) => { const n = { ...copie(debout), t, bras: copie(TETE) }; if (c) { const sgn = c === "D" ? 1 : -1;
      n.jambes = { ...copie(debout.jambes), [c]: { fk: { flex: 80, abd: -14 }, genou: 95, cheville: 10 } }; n.colonne = col(14, 8, 0, sgn * 28); } return n; };
    E("coude-genou-debout", { ...copie(sq), nom: "Coude au genou debout (rotation)", recalageDe: "coude-genou-debout", duree: 2.4, reps: 16, affiche: 0.25, vue: "face",
      muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] }, tempo: [[0, "Debout, mains derrière la tête"], [0.25, "Genou en travers, coude opposé vers le genou"], [0.5, "Autre côté"]],
      cles: [K(0), K(0.25, "D"), K(0.5), K(0.75, "G"), K(0.98)], erreur: undefined });
    for (const id of ["moulin", "coude-genou-debout"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 184 : essuie-glaces — sur le dos, bras en croix, jambes à la verticale qui basculent d'un côté puis de l'autre (le bassin roule, épaules au sol)
  { const c0 = EXERCICES["ciseaux-allonge"].cles[0], T = bras2({ fk: { flex: 0, abd: 86 }, coude: 4 });
    for (const [id, nom, J] of [["essuie-glace", "Essuie-glaces jambes tendues", { fk: { flex: 78, abd: 4 }, genou: 2, cheville: 20 }],
      ["essuie-glace-plie", "Essuie-glaces genoux pliés", { fk: { flex: 82, abd: 4 }, genou: 90, cheville: 10 }]]) {
      const P = (t, tour) => ({ t, racine: { ...copie(c0.racine), tour }, colonne: col(0, 0, 0, -tour * 0.9), bras: copie(T), jambes: { G: copie(J), D: copie(J) } });
      E(id, { nom, duree: 4, reps: 10, affiche: 0.25, vue: "3/4", recalageDe: id, camera: { cible: [0, 25, 10], dist: 420, el: 26 }, ombre: [0, 0, 170, 200],
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] },
        tempo: [[0, "Jambes à la verticale, bras en croix"], [0.25, "Descendre les jambes d'un côté, épaules au sol"], [0.5, "Revenir au centre"], [0.75, "De l'autre côté"]],
        cles: [P(0, 0), P(0.12, 25), P(0.25, 50), P(0.38, 25), P(0.5, 0), P(0.62, -25), P(0.75, -50), P(0.88, -25), P(0.98, 0)],
        erreur: { texte: "l'épaule opposée décolle du sol : descendre moins bas, les deux épaules restent plaquées.", zone: ["obliques"],
          cles: [P(0, 0), P(0.12, 25), { ...P(0.25, 50), colonne: col(0, 0, 0, -32) }, P(0.38, 25), P(0.5, 0), P(0.62, -25), { ...P(0.75, -50), colonne: col(0, 0, 0, 32) }, P(0.88, -25), P(0.98, 0)] } });
    }
  }
  // LOT 185 : torsion assis au sol, buste droit, genoux pliés — mains derrière la tête / bras tendus devant
  { const JB = { G: { ik: [12, 8, 42], pole: [0.2, 1, 0.2], pied: [0, 6, 0] }, D: { ik: [-12, 8, 42], pole: [-0.2, 1, 0.2], pied: [0, -6, 0] } };
    const TETE = bras2({ fk: { flex: 10, abd: 80, rot: 85 }, coude: 140, doigts: 20 }), DEVANT = bras2({ fk: { flex: 88, abd: 10 }, coude: 4 });   // mains près des oreilles, coudes ouverts
    for (const [id, nom, BR] of [["torsion-assise-tete", "Torsion assis, mains derrière la tête", TETE], ["torsion-assise-bras", "Torsion assis, bras tendus devant", DEVANT]]) {
      const P = (t, rot, plie = 0) => ({ t, racine: { p: [0, 14, 0], r: [-8 + plie, 0, 0] }, colonne: col(4 + plie, plie * 0.6, 4, rot), bras: copie(BR), jambes: copie(JB) });
      E(id, { nom, duree: 4, reps: 8, affiche: 0.25, vue: "face", recalageDe: id, camera: { cible: [0, 40, 15], dist: 400, el: 10 }, ombre: [0, 0, 80, 120],
        accessoires: [{ type: "tapis", p0: [0, 0, 10] }], muscles: { p: ["obliques"], s: ["abdominaux", "lombaires"] },
        tempo: [[0, "Assis, dos long"], [0.25, "Tourner le buste d'un côté"], [0.5, "Revenir au centre"], [0.75, "De l'autre côté"]],
        cles: [P(0, 0), P(0.25, 50), P(0.5, 0), P(0.75, -50), P(0.98, 0)],
        erreur: { texte: "le dos s'arrondit en tournant : grandir le dos avant chaque rotation, la poitrine ouverte.", zone: ["lombaires"],
          cles: [P(0, 0), P(0.25, 50, 22), P(0.5, 0), P(0.75, -50, 22), P(0.98, 0)] } });
    }
  }
  // LOT 186 : de genoux à debout — à genoux, un pied devant (fente genou au sol), se relever, puis redescendre (pieds en coordonnées du monde)
  { const BR = bras2({ fk: { flex: 60, abd: 10 }, coude: 20 }), sq = EXERCICES["squat"].cles[0];
    const kneel = s => ({ ik: [s * 12, 6, -42], pole: [0, -1, 1], pied: [-30, s * -4, 0] });
    const K = (t, y, z, g, d) => ({ t, racine: { p: [0, y, z], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: copie(BR), jambes: { G: g, D: d } });
    const avant = { ik: [12, 8, 44], pole: [0.2, 0, 1], pied: [0, 6, 0] }, leve = { ik: [12, 30, 6], pole: [0.2, 0, 1], pied: [30, 6, 0] };
    const genoux = t => K(t, 54, 0, kneel(1), kneel(-1)), lev = t => K(t, 54, 0, copie(leve), kneel(-1)), demi = t => K(t, 52, 2, copie(avant), kneel(-1));
    const debout = t => ({ ...copie(sq), t, bras: copie(BR), jambes: { G: { ...copie(avant), ik: [12, 8, 20] }, D: { ik: [-13, 8, 3], pole: [-0.2, 0, 1], pied: [0, -10, 0] } } });
    E("genoux-debout", { nom: "De genoux à debout (et retour)", duree: 6, reps: 6, affiche: 0.3, vue: "profil", recalageDe: "genoux-debout",
      camera: { cible: [0, 60, 0], dist: 460, el: 6 }, ombre: [0, 0, 80, 130], accessoires: [{ type: "tapis", p0: [0, 0, -10] }],
      muscles: { p: ["quadriceps", "fessiers"], s: ["abdominaux", "mollets"] },
      tempo: [[0, "À genoux, buste droit"], [0.15, "Avancer un pied"], [0.3, "Pousser dans le pied avant pour se lever"], [0.55, "Debout"], [0.75, "Redescendre genou au sol"]],
      cles: [genoux(0), lev(0.13), demi(0.28), debout(0.55), demi(0.78), lev(0.88), genoux(0.98)], erreur: undefined });
  }
  // LOT 187 : suspendu à la barre — relevé de genou alterné ; relevé de genoux en oblique (d'un côté puis de l'autre)
  { const rg = EXERCICES["releve-genoux-suspendu"], bas = rg.cles[0], haut = rg.cles[1];
    const BAS = copie(bas.jambes.G), HAUT = copie(haut.jambes.G);
    const K = (t, k, g, d, extra = {}) => ({ ...copie(k), t, jambes: { G: copie(g), D: copie(d) }, ...extra });
    E("releve-genou-alterne-suspendu", { ...copie(rg), nom: "Relevé de genou alterné, suspendu", recalageDe: "releve-genou-alterne-suspendu", affiche: 0.25,
      tempo: [[0, "Suspendu, corps immobile"], [0.25, "Monter un genou vers la poitrine"], [0.5, "Changer de jambe"]],
      cles: [K(0, bas, BAS, BAS), K(0.25, bas, HAUT, BAS), K(0.5, bas, BAS, BAS), K(0.75, bas, BAS, HAUT), K(0.98, bas, BAS, BAS)], erreur: undefined });
    const OBL = s => ({ fk: { flex: 95, abd: 2 + s * 0 }, genou: 105, cheville: -20 });
    const O = (t, s) => K(t, haut, OBL(s), OBL(s), { racine: { ...copie(haut.racine), tour: s * 35 }, colonne: { ...copie(haut.colonne), lomb: { flex: 0, rot: -s * 20 }, thorax: { flex: -6, rot: -s * 10 } } });
    E("releve-genoux-oblique-suspendu", { ...copie(rg), nom: "Relevé de genoux en oblique, suspendu", recalageDe: "releve-genoux-oblique-suspendu", affiche: 0.25, vue: "face",
      muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs", "avant-bras"] },
      tempo: [[0, "Suspendu"], [0.25, "Monter les genoux vers une épaule"], [0.5, "Redescendre"], [0.75, "Vers l'autre épaule"]],
      cles: [K(0, bas, BAS, BAS), O(0.25, 1), K(0.5, bas, BAS, BAS), O(0.75, -1), K(0.98, bas, BAS, BAS)], erreur: undefined });
    for (const id of ["releve-genou-alterne-suspendu", "releve-genoux-oblique-suspendu"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 188 : step-up + montée de genou en haut (la jambe arrière ne se pose pas, le genou monte) ; variante avec rotation coude-genou
  { const su = EXERCICES["step-up-sans-poids"];
    const GEN = { ik: [-12, 92, 46], pole: [-0.1, 0, 1], pied: [20, -6, 0] };
    const genou = (cl, rot) => cl && cl.map((k, i) => (i === 3 || i === 4) ? { ...copie(k), jambes: { ...copie(k.jambes), D: copie(GEN) }, ...(rot ? { colonne: col(10, 6, 0, -28), bras: bras2({ fk: { flex: 10, abd: 80, rot: 85 }, coude: 140 }) } : {}) } : (rot ? { ...copie(k), bras: bras2({ fk: { flex: 10, abd: 80, rot: 85 }, coude: 140 }) } : copie(k)));
    E("step-up-genou", { ...copie(su), nom: "Step-up + montée de genou", recalageDe: "step-up-genou", cles: genou(su.cles), clesFemme: genou(su.clesFemme), affiche: 0.45,
      muscles: { p: ["quadriceps", "fessiers"], s: ["flechisseurs", "mollets"] }, erreur: su.erreur && { ...copie(su.erreur), cles: genou(su.erreur.cles), clesFemme: genou(su.erreur.clesFemme) } });
    E("step-up-coude-genou", { ...copie(su), nom: "Step-up + coude au genou opposé (rotation)", recalageDe: "step-up-coude-genou", cles: genou(su.cles, true), clesFemme: genou(su.clesFemme, true), affiche: 0.45,
      muscles: { p: ["quadriceps", "obliques"], s: ["fessiers", "flechisseurs"] }, erreur: undefined });
    delete EXERCICES["step-up-coude-genou"].erreur;
  }
  // LOT 190 : dips au sol (assis, mains derrière, bassin décollé, on plie les coudes) ; sit-up jambes tendues
  { const PD = (t, y, z, pitch) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(0, 0, 8),
      bras: bras2({ ik: [17, 3, -46], pole: [0.1, 0.2, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [13, 4, 44], pole: [0, 1, 1], pied: PIED_PLAT(0) }) });
    E("dips-sol", { nom: "Dips au sol (mains derrière, bassin décollé)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "dips-sol",
      camera: { cible: [0, 30, 0], dist: 420, el: 8 }, ombre: [0, 0, 80, 190], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
      muscles: { p: ["triceps"], s: ["deltoides", "pectoraux"] }, tempo: [[0, "Bassin décollé, bras tendus"], [0.45, "Plier les coudes vers l'arrière"], [0.75, "Pousser pour tendre les bras"]],
      cles: [PD(0, 30, -6, -62), PD(0.45, 21, -12, -66), PD(0.55, 21, -12, -66), PD(0.95, 30, -6, -62)],
      erreur: { texte: "les coudes s'écartent sur les côtés : les garder pointés vers l'arrière.", zone: ["deltoides"],
        cles: [PD(0, 30, -6, -62), { ...PD(0.45, 21, -12, -66), bras: bras2({ ik: [17, 3, -46], pole: [1, 0.2, -0.3], main: MAIN_SOL }) }, { ...PD(0.55, 21, -12, -66), bras: bras2({ ik: [17, 3, -46], pole: [1, 0.2, -0.3], main: MAIN_SOL }) }, PD(0.95, 30, -6, -62)] } });
    const su = EXERCICES["sit-up"], TEND = jambes2({ ik: [12, 6, 86], pole: [0.1, 1, 0], pied: [0, 0, 0] });
    const tend = cl => cl && cl.map(k => ({ ...copie(k), jambes: copie(TEND) }));
    E("sit-up-jambes-tendues", { ...copie(su), nom: "Sit-up jambes tendues", recalageDe: "sit-up-jambes-tendues", cles: tend(su.cles), erreur: su.erreur && { ...copie(su.erreur), cles: tend(su.erreur.cles) } });
    delete EXERCICES["sit-up-jambes-tendues"].clesFemme; if (EXERCICES["sit-up-jambes-tendues"].erreur) delete EXERCICES["sit-up-jambes-tendues"].erreur.clesFemme;
  }
  // LOT 191 : toucher du pied opposé en alternance (jambes écartées) ; planche inversée avec levée de jambe
  { const pied = s => ({ ik: [s * 32, 8, 4], pole: [s * 0.4, 0, 1], pied: [0, s * 20, 0] });
    const debout = t => ({ t, racine: { p: [0, 94, -4], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: bras2({ fk: { flex: 0, abd: 80 }, coude: 4 }), jambes: { G: pied(1), D: pied(-1) } });
    const touche = (t, s) => { // s = +1 : main droite vers le pied gauche, bras gauche au ciel
      const haut = { ik: [s * 16 + s * 6, 150, 0], pole: [s, 0, 0] }, bas = { ik: [s * 26, 16, 12], pole: [-s * 0.3, 0, -1] };
      return { t, racine: { p: [0, 82, -4], r: [58, 0, 0] }, colonne: col(10, 6, 0, -s * 35), jambes: { G: pied(1), D: pied(-1) }, bras: s > 0 ? { G: haut, D: bas } : { G: bas, D: haut } }; };
    E("toucher-pied-alterne", { nom: "Toucher du pied opposé, en alternance", duree: 4, reps: 10, affiche: 0.25, vue: "face", recalageDe: "toucher-pied-alterne",
      camera: { cible: [0, 75, 0], dist: 460, el: 8 }, ombre: [0, 0, 110, 80], muscles: { p: ["obliques", "ischios"], s: ["lombaires", "deltoides"] },
      tempo: [[0, "Jambes écartées, bras en croix"], [0.25, "Pencher et tourner, main vers le pied opposé"], [0.5, "Remonter"], [0.75, "De l'autre côté"]],
      cles: [debout(0), touche(0.25, 1), debout(0.5), touche(0.75, -1), debout(0.98)], erreur: undefined });
    const pi = EXERCICES["planche-inversee"], k = pi.cles[0];
    const L = (t, flex) => ({ ...copie(k), t, jambes: { G: copie(k.jambes.G), D: flex ? { fk: { flex, abd: 2 }, genou: 2, cheville: 10 } : copie(k.jambes.D) } });
    E("planche-inversee-jambe", { ...copie(pi), nom: "Planche inversée avec levée de jambe", recalageDe: "planche-inversee-jambe", duree: 4, reps: 8, affiche: 0.25,
      tempo: [[0, "Planche inversée, corps aligné"], [0.25, "Lever une jambe tendue"], [0.5, "Reposer, changer de jambe"]],
      cles: [L(0, 0), L(0.25, 30), L(0.45, 0), L(0.98, 0)], erreur: undefined });
    for (const id of ["toucher-pied-alterne", "planche-inversee-jambe"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 192 : planche haute, un pied va toucher le sol sur le côté puis revient, en alternance (pieds en coordonnées du monde)
  { const pk = EXERCICES["pompe"].cles[0], g0 = pk.jambes.G, d0 = pk.jambes.D;
    const P = (t, cote, x, dy) => { const n = { ...copie(pk), t }; if (cote) { const j0 = cote === "G" ? g0 : d0, s = cote === "G" ? 1 : -1;
      n.jambes = { ...copie(pk.jambes), [cote]: { ...copie(j0), ik: [s * x, j0.ik[1] + dy, j0.ik[2]] } }; } return n; };
    E("planche-toucher-pied", { ...copie(EXERCICES["plank-jack"]), nom: "Planche, toucher du pied sur le côté (alterné)", recalageDe: "planche-toucher-pied", duree: 3, reps: 10, affiche: 0.25,
      tempo: [[0, "Planche haute, bassin stable"], [0.25, "Un pied va toucher le sol sur le côté"], [0.5, "Revenir, autre pied"]],
      cles: [P(0), P(0.12, "D", 24, 6), P(0.25, "D", 38, 0), P(0.37, "D", 24, 6), P(0.5), P(0.62, "G", 24, 6), P(0.75, "G", 38, 0), P(0.87, "G", 24, 6), P(0.98)], erreur: undefined });
    delete EXERCICES["planche-toucher-pied"].clesFemme; delete EXERCICES["planche-toucher-pied"].erreur;
  }
  // LOT 193 : suspension passive à la barre (tenue) ; traction scapulaire (épaules qui descendent, corps qui monte de quelques cm)
  { const rg = EXERCICES["releve-genoux-suspendu"], b = rg.cles[0];
    const S = (t, dy, h) => { const n = { ...copie(b), t, racine: { ...copie(b.racine), p: [b.racine.p[0], b.racine.p[1] + dy, b.racine.p[2]] } };
      for (const c of ["G", "D"]) n.bras[c] = { ...n.bras[c], hausse: h }; return n; };
    E("suspension-barre", { ...copie(rg), nom: "Suspension à la barre (bras tendus)", recalageDe: "suspension-barre", vue: "face", duree: 8, reps: 1, affiche: 0.5,
      muscles: { p: ["avant-bras", "dorsaux"], s: ["deltoides"] }, tempo: [[0, "Suspendu, bras tendus, corps relâché"]],
      cles: [S(0, 0, 6), S(0.5, -0.5, 6), S(0.98, 0, 6)], erreur: undefined });
    E("traction-scapulaire", { ...copie(rg), nom: "Traction scapulaire (épaules qui descendent)", recalageDe: "traction-scapulaire", vue: "face", duree: 2.5, reps: 12, affiche: 0.45,
      muscles: { p: ["dorsaux", "trapezes"], s: ["avant-bras"] }, tempo: [[0, "Suspendu, épaules aux oreilles"], [0.45, "Tirer les épaules vers le bas, bras tendus"], [0.75, "Relâcher"]],
      cles: [S(0, -4, 7), S(0.45, 2, 0), S(0.55, 2, 0), S(0.95, -4, 7)], erreur: undefined });
    for (const id of ["suspension-barre", "traction-scapulaire"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 194 : suspendu — équerre (L-sit) tenue ; battements de jambes ; tenue creuse (jambes un peu devant)
  { const rj = EXERCICES["releve-jambes-suspendu"], bas = rj.cles[0], haut = rj.cles[1];
    const J = f => ({ fk: { flex: f, abd: 2 }, genou: 4, cheville: -20 });
    const K = (t, k, g, d, pitch) => ({ ...copie(k), t, racine: { ...copie(k.racine), r: [pitch, 0, 0] }, jambes: { G: J(g), D: J(d) } });
    const base = { ...copie(rj), vue: "profil", erreur: undefined };
    E("equerre-suspendu", { ...base, nom: "Équerre suspendu (L-sit à la barre)", recalageDe: "equerre-suspendu", duree: 8, reps: 1, affiche: 0.5,
      tempo: [[0, "Monter les jambes tendues à l'horizontale"], [0.25, "Tenir"], [0.9, "Redescendre"]],
      cles: [K(0, bas, 6, 6, 0), K(0.25, haut, 88, 88, -8), K(0.85, haut, 88, 88, -8), K(0.98, bas, 6, 6, 0)] });
    E("battements-suspendu", { ...base, nom: "Battements de jambes suspendu", recalageDe: "battements-suspendu", duree: 1.4, reps: 20, affiche: 0.25,
      tempo: [[0, "Jambes un peu devant"], [0.25, "Petits battements alternés"]],
      cles: [K(0, bas, 30, 30, -3), K(0.25, bas, 45, 18, -3), K(0.5, bas, 30, 30, -3), K(0.75, bas, 18, 45, -3), K(0.98, bas, 30, 30, -3)] });
    E("creux-suspendu", { ...base, nom: "Tenue creuse suspendu (hollow hold)", recalageDe: "creux-suspendu", duree: 8, reps: 1, affiche: 0.5,
      tempo: [[0, "Bassin rentré, jambes un peu devant · tenir"]],
      cles: [K(0, bas, 6, 6, 0), K(0.25, bas, 32, 32, -6), K(0.85, bas, 32, 32, -6), K(0.98, bas, 6, 6, 0)] });
    for (const id of ["equerre-suspendu", "battements-suspendu", "creux-suspendu"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 195 : suspendu — pieds à la barre ; front lever groupé / complet (corps horizontal, mains fixes sur la barre)
  { const rj = EXERCICES["releve-jambes-suspendu"], bas = rj.cles[0], haut = rj.cles[1];
    const J = (f, g = 4) => ({ fk: { flex: f, abd: 2 }, genou: g, cheville: -20 });
    const T = (t, k, f, pitch, lomb = 0) => ({ ...copie(k), t, racine: { ...copie(k.racine), r: [pitch, 0, 0] }, colonne: col(lomb, lomb * 0.5, -8), jambes: { G: J(f), D: J(f) } });
    E("pieds-barre", { ...copie(rj), nom: "Pieds à la barre (toes to bar)", recalageDe: "pieds-barre", affiche: 0.45, erreur: undefined,
      tempo: [[0, "Suspendu"], [0.45, "Monter les pieds tendus jusqu'à la barre"], [0.75, "Redescendre lentement"]],
      cles: [T(0, bas, 6, 0), T(0.45, haut, 150, -30, 22), T(0.55, haut, 150, -30, 22), T(0.95, bas, 6, 0)] });
    const BAR = copie(bas.bras);   // mains en cibles fixes sur la barre
    const L = (t, groupe) => ({ t, racine: { p: [0, 152, 44], r: [-90, 0, 0] }, colonne: col(0, 0, -10), bras: copie(BAR),
      jambes: groupe ? { G: { fk: { flex: 100, abd: 2 }, genou: 120, cheville: -20 }, D: { fk: { flex: 100, abd: 2 }, genou: 120, cheville: -20 } } : { G: J(0), D: J(0) } });
    for (const [id, nom, g] of [["front-lever-groupe", "Front lever groupé (genoux à la poitrine)", true], ["front-lever", "Front lever (corps horizontal sous la barre)", false]]) {
      E(id, { ...copie(rj), nom, recalageDe: id, duree: 8, reps: 1, affiche: 0.5, erreur: undefined, tempo: [[0, "Corps horizontal sous la barre, bras tendus · tenir"]],
        cles: [L(0, g), L(0.5, g), L(0.98, g)] });
    }
    for (const id of ["pieds-barre", "front-lever-groupe", "front-lever"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 196 : traction en équerre (jambes tendues à l'horizontale) ; traction archer (prise large, on monte vers une main, l'autre bras presque tendu)
  { const tr = EXERCICES["traction"];
    const L = cl => cl && cl.map(k => ({ ...copie(k), jambes: { G: { fk: { flex: 86, abd: 2 }, genou: 4, cheville: -20 }, D: { fk: { flex: 86, abd: 2 }, genou: 4, cheville: -20 } } }));
    E("traction-equerre", { ...copie(tr), nom: "Traction en équerre (L-sit pull-up)", recalageDe: "traction-equerre", cles: L(tr.cles), clesFemme: L(tr.clesFemme), erreur: undefined,
      muscles: { p: ["dorsaux", "abdominaux"], s: ["biceps", "flechisseurs"] } });
    const large = (k, x) => { const n = copie(k); n.bras.G.ik = [46, k.bras.G.ik[1], k.bras.G.ik[2]]; n.bras.D.ik = [-46, k.bras.D.ik[1], k.bras.D.ik[2]];
      n.racine = { ...n.racine, p: [x, k.racine.p[1], k.racine.p[2]] }; return n; };
    const [b0, h] = [tr.cles[0], tr.cles[1]];
    E("traction-archer", { ...copie(tr), nom: "Traction archer (vers une main puis l'autre)", recalageDe: "traction-archer", vue: "face", duree: 5, reps: 6, affiche: 0.25, erreur: undefined,
      tempo: [[0, "Suspendu, prise très large"], [0.25, "Monter vers la main gauche, bras droit tendu"], [0.5, "Redescendre"], [0.75, "Vers la main droite"]],
      cles: [{ ...large(b0, 0), t: 0 }, { ...large(h, 30), t: 0.25 }, { ...large(h, 30), t: 0.32 }, { ...large(b0, 0), t: 0.5 }, { ...large(h, -30), t: 0.75 }, { ...large(h, -30), t: 0.82 }, { ...large(b0, 0), t: 0.98 }] });
    for (const id of ["traction-equerre", "traction-archer"]) { delete EXERCICES[id].erreur; }
    delete EXERCICES["traction-archer"].clesFemme;
  }
  // LOT 197 : Y à plat ventre (bras en Y qui décollent, jambes au sol) ; toucher de talons alterné (sur le dos, flexion latérale)
  { const sm = EXERCICES["superman"];
    const Y = cl => cl && cl.map(k => ({ ...copie(k), bras: { G: { ...copie(k.bras.G), fk: { ...k.bras.G.fk, abd: 38 } }, D: { ...copie(k.bras.D), fk: { ...k.bras.D.fk, abd: 38 } } },
      jambes: { G: { ...copie(k.jambes.G), fk: { flex: 0, abd: 4 } }, D: { ...copie(k.jambes.D), fk: { flex: 0, abd: 4 } } } }));
    E("y-sol", { ...copie(sm), nom: "Y à plat ventre (bras en Y)", recalageDe: "y-sol", muscles: { p: ["trapezes", "deltoides"], s: ["lombaires"] },
      tempo: [[0, "À plat ventre, bras en Y"], [0.3, "Décoller les bras et la poitrine"], [0.75, "Reposer"]], cles: Y(sm.cles), clesFemme: Y(sm.clesFemme), erreur: undefined });
    delete EXERCICES["y-sol"].erreur;
    const cr = EXERCICES["crunch"], k1 = cr.cles[1], BR = bras2({ fk: { flex: 12, abd: 6 }, coude: 4 });
    const lat = l => ({ lomb: { flex: 4, lat: -l * 0.5 }, thorax: { flex: 18, lat: -l * 0.5 }, cou: { flex: 10, lat: 0 } });
    const H = (t, l) => ({ ...copie(k1), t, colonne: lat(l), bras: copie(BR) });
    E("toucher-talons", { ...copie(cr), nom: "Toucher de talons alterné (sur le dos)", recalageDe: "toucher-talons", duree: 1.6, reps: 20, affiche: 0.25,
      muscles: { p: ["obliques"], s: ["abdominaux"] }, tempo: [[0, "Épaules décollées, bras le long du corps"], [0.25, "Main droite vers le talon droit"], [0.75, "Main gauche vers le talon gauche"]],
      cles: [H(0, 0), H(0.25, 18), H(0.5, 0), H(0.75, -18), H(0.98, 0)], erreur: undefined });
    delete EXERCICES["toucher-talons"].clesFemme; delete EXERCICES["toucher-talons"].erreur;
  }
  // LOT 198 : boxe dans le vide — garde (pied gauche devant, poings au menton) et coups : jab, direct, crochets, uppercuts, jab-direct (poings en cibles)
  { const PIEDS = { G: { ik: [12, 8, 14], pole: [0.2, 0, 1], pied: [0, 12, 0] }, D: { ik: [-14, 8, -16], pole: [-0.2, 0, 1], pied: [20, -20, 0] } };
    const POING = { doigts: 90, phal: 100, pouce: 80 };
    const gG = { ik: [11, 146, 24], pole: [0.6, -1, -0.2], ...POING }, gD = { ik: [-9, 144, 20], pole: [-0.6, -1, -0.2], ...POING };
    const P = (t, G, D, rot = 0, dz = 0) => ({ t, racine: { p: [0, 92, 0 + dz], r: [4, 0, 0] }, colonne: col(0, 2, 0, rot), bras: { G: { ...copie(gG), ...G }, D: { ...copie(gD), ...D } }, jambes: copie(PIEDS) });
    const coups = {
      jab: [P(0, {}, {}), P(0.18, { ik: [10, 146, 64], pole: [0.3, -1, 0] }, {}, -8, 3), P(0.36, {}, {}), P(0.98, {}, {})],
      direct: [P(0, {}, {}), P(0.2, {}, { ik: [2, 146, 66], pole: [-0.3, -1, 0] }, 28, 4), P(0.4, {}, {}), P(0.98, {}, {})],
      "crochet-gauche": [P(0, {}, {}), P(0.2, { ik: [-2, 142, 46], pole: [1, 0.15, -0.3] }, {}, -30), P(0.4, {}, {}), P(0.98, {}, {})],
      "crochet-droit": [P(0, {}, {}), P(0.2, {}, { ik: [4, 142, 46], pole: [-1, 0.15, -0.3] }, 30), P(0.4, {}, {}), P(0.98, {}, {})],
      "uppercut-droit": [P(0, {}, {}), P(0.12, {}, { ik: [-8, 118, 26], pole: [-0.5, -1, 0] }, 10), P(0.26, {}, { ik: [-2, 150, 38], pole: [-0.5, -1, 0] }, 24), P(0.42, {}, {}), P(0.98, {}, {})],
      "uppercut-gauche": [P(0, {}, {}), P(0.12, { ik: [8, 118, 28], pole: [0.5, -1, 0] }, {}, -10), P(0.26, { ik: [2, 150, 40], pole: [0.5, -1, 0] }, {}, -24), P(0.42, {}, {}), P(0.98, {}, {})],
      "jab-direct": [P(0, {}, {}), P(0.15, { ik: [10, 146, 64], pole: [0.3, -1, 0] }, {}, -8, 3), P(0.3, {}, {}), P(0.45, {}, { ik: [2, 146, 66], pole: [-0.3, -1, 0] }, 28, 4), P(0.6, {}, {}), P(0.98, {}, {})] };
    const noms = { jab: "Boxe : jab (bras avant)", direct: "Boxe : direct du bras arrière (cross)", "crochet-gauche": "Boxe : crochet gauche", "crochet-droit": "Boxe : crochet droit",
      "uppercut-droit": "Boxe : uppercut droit", "uppercut-gauche": "Boxe : uppercut gauche", "jab-direct": "Boxe : jab + direct (enchaînement)" };
    for (const [k, cles] of Object.entries(coups)) {
      const id = "boxe-" + k;
      const frappe = k.startsWith("uppercut") ? cles[2].t : cles[1].t;
      E(id, { nom: noms[k], duree: 1.6, reps: 20, affiche: frappe, vue: "3/4", recalageDe: id, camera: { cible: [0, 110, 10], dist: 420, el: 6 }, ombre: [0, 0, 70, 80],
        muscles: { p: ["deltoides", "obliques"], s: ["pectoraux", "triceps", "mollets"] }, tempo: [[0, "En garde, poings au menton"], [cles[1].t, "Frapper, puis revenir en garde"]], cles });
    }
  }
  // LOT 199 : boxe — blocage (avant-bras devant le visage) ; sautillement en garde ; coups croisés en demi-squat ; pas avant + jab
  { const g0 = EXERCICES["boxe-jab"].cles[0], base = EXERCICES["boxe-jab"];
    const K = (t, o = {}) => { const k = { ...copie(g0), t }; if (o.G) k.bras.G = { ...k.bras.G, ...o.G }; if (o.D) k.bras.D = { ...k.bras.D, ...o.D };
      if (o.y != null || o.z != null) k.racine = { ...k.racine, p: [o.x ?? 0, o.y ?? k.racine.p[1], o.z ?? k.racine.p[2]] };
      if (o.rot != null) k.colonne = col(0, 2, 0, o.rot); if (o.jambes) k.jambes = o.jambes; return k; };
    const opts = (id, nom, cles, tempo, extra = {}) => E(id, { ...copie(base), nom, recalageDe: id, affiche: extra.affiche ?? cles[1].t, tempo, cles, ...extra });
    const BLOC = { G: { ik: [7, 152, 30], pole: [0.5, -1, -0.2] }, D: { ik: [-5, 152, 28], pole: [-0.5, -1, -0.2] } };
    opts("boxe-blocage", "Boxe : blocage (garde haute)", [K(0), K(0.2, BLOC), K(0.45, BLOC), K(0.65), K(0.98)],
      [[0, "En garde"], [0.2, "Monter les avant-bras devant le visage, coudes serrés"], [0.65, "Revenir en garde"]], { duree: 2 });
    const PJ = g0.jambes, sh = (dx, dy) => ({ G: { ...copie(PJ.G), ik: [PJ.G.ik[0] + dx, PJ.G.ik[1] + dy, PJ.G.ik[2]] }, D: { ...copie(PJ.D), ik: [PJ.D.ik[0] + dx, PJ.D.ik[1], PJ.D.ik[2]] } });
    const sh2 = (dx) => ({ G: { ...copie(PJ.G), ik: [PJ.G.ik[0] + dx, PJ.G.ik[1], PJ.G.ik[2]] }, D: { ...copie(PJ.D), ik: [PJ.D.ik[0] + dx, PJ.D.ik[1] + 4, PJ.D.ik[2]] } });
    opts("boxe-sautillement", "Boxe : sautillement en garde (boxer shuffle)", [K(0, { x: 0, y: 92 }), K(0.25, { x: 4, y: 91, jambes: sh(4, 4) }), K(0.5, { x: 0, y: 92 }), K(0.75, { x: -4, y: 91, jambes: sh2(-4) }), K(0.98, { x: 0, y: 92 })],
      [[0, "En garde, sur l'avant des pieds"], [0.25, "Passer le poids d'un pied sur l'autre en rebondissant"]], { duree: 1, reps: 30, affiche: 0.25 });
    const LARGE = { G: { ik: [24, 8, 2], pole: [0.4, 0, 1], pied: [0, 20, 0] }, D: { ik: [-24, 8, 2], pole: [-0.4, 0, 1], pied: [0, -20, 0] } };
    const SQ = (t, o = {}) => { const bas = c => ({ ...copie(c), ik: [c.ik[0], c.ik[1] - 18, c.ik[2]] });
      const k = K(t, { G: bas(g0.bras.G), D: bas(g0.bras.D), ...o, y: 74, z: -6, jambes: copie(LARGE) }); k.racine.r = [14, 0, 0]; k.colonne = col(-6, -4, 6, o.rot ?? 0); return k; };
    opts("boxe-squat-croise", "Boxe : coups croisés en demi-squat", [SQ(0), SQ(0.2, { D: { ik: [10, 128, 60], pole: [-0.3, -1, 0] }, rot: 26 }), SQ(0.4), SQ(0.6, { G: { ik: [-10, 128, 60], pole: [0.3, -1, 0] }, rot: -26 }), SQ(0.8), SQ(0.98)],
      [[0, "Demi-squat pieds larges, poings au menton"], [0.2, "Frapper en travers du corps"], [0.6, "Puis de l'autre bras"]], { duree: 1.8 });
    const PAS = { G: { ...copie(PJ.G), ik: [PJ.G.ik[0], PJ.G.ik[1], PJ.G.ik[2] + 24] }, D: copie(PJ.D) };
    const LEVE = { G: { ...copie(PJ.G), ik: [PJ.G.ik[0], PJ.G.ik[1] + 8, PJ.G.ik[2] + 12] }, D: copie(PJ.D) };
    const JAB = { G: { ik: [10, 146, 76], pole: [0.3, -1, 0] } };
    opts("boxe-pas-jab", "Boxe : pas en avant + jab", [K(0), K(0.15, { jambes: LEVE, z: 4 }), K(0.3, { ...JAB, jambes: PAS, z: 10, rot: -8 }), K(0.45, { jambes: PAS, z: 10 }), K(0.6, { jambes: LEVE, z: 4 }), K(0.75), K(0.98)],
      [[0, "En garde"], [0.15, "Avancer le pied avant"], [0.3, "Jab en posant le pied"], [0.6, "Revenir en garde"]], { duree: 2, affiche: 0.3 });
  }
  // LOT 200 : à plat ventre — A (bras à 45°), nage (bras/jambes alternés), superman alterné. W et enchaînements W/T/Y reportés : abd > 90 asymétrique G/D dans le rig
  { const sm = EXERCICES["superman"], bas = sm.cles[0], haut = sm.cles[2];
    const BR = { A: [166, 50, 4] };
    const arm = ([f, a, c, r = 0, pr], lift = 0) => ({ fk: { flex: f - lift * (r || pr ? 2.5 : 1), abd: a, rot: r }, coude: c, poignet: 0, ...(pr != null ? { prono: pr } : {}) });
    const JB = (fg = 0, fd = 0) => ({ G: { ...copie(bas.jambes.G), fk: { flex: fg, abd: 4 } }, D: { ...copie(bas.jambes.D), fk: { flex: fd, abd: 4 } } });
    const K = (t, up, g, d = g, jb = JB(), lift = up ? 8 : 0) => ({ ...copie(up ? haut : bas), t, bras: { G: arm(BR[g] || g, lift), D: arm(BR[d] || d, lift) }, jambes: jb });
    const mk = (id, nom, cles, tempo, extra = {}) => { E(id, { ...copie(sm), nom, recalageDe: id, cles, tempo, erreur: undefined, muscles: { p: ["trapezes", "deltoides"], s: ["lombaires", "rhomboides"] }, vue: "3/4", camera: { cible: [0, 20, 0], dist: 400, el: 26 }, ...extra }); delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; };
    for (const [L, nom] of [["A", "A à plat ventre (bras à 45°)"]])
      mk(L.toLowerCase() + "-sol", nom, [K(0, 0, L), K(0.3, 1, L), K(0.7, 1, L), K(0.92, 0, L)], [[0, "À plat ventre, bras en " + L], [0.3, "Décoller bras et poitrine, serrer les omoplates"], [0.7, "Reposer"]]);
    const NG = [168, 14, 4], ND = [150, 14, 4];
    mk("nage-sol", "Nage à plat ventre (swimming)", [K(0, 1, NG, ND, JB(-6, -18), 0), K(0.25, 1, ND, NG, JB(-18, -6), 0), K(0.5, 1, NG, ND, JB(-6, -18), 0), K(0.75, 1, ND, NG, JB(-18, -6), 0), K(0.98, 1, NG, ND, JB(-6, -18), 0)],
      [[0, "Bras, poitrine et jambes décollés"], [0.25, "Battre bras et jambe opposés, petits mouvements rapides"]], { duree: 1.4, reps: 20, affiche: 0.25 });
    const S = [172, 10, 4], SH = [188, 10, 4];   // à plat (up = 0), lever le bras = flex > 180 ; à 154 la main entrait de 24 cm dans le sol
    mk("superman-alterne", "Superman alterné (bras et jambe opposés)", [K(0, 0, S, S, JB()), K(0.2, 0, SH, S, JB(0, -16), 0), K(0.35, 0, SH, S, JB(0, -16), 0), K(0.5, 0, S, S, JB()), K(0.7, 0, S, SH, JB(-16, 0), 0), K(0.85, 0, S, SH, JB(-16, 0), 0), K(0.98, 0, S, S, JB())],
      [[0, "À plat ventre, bras tendus devant"], [0.2, "Lever un bras et la jambe opposée"], [0.7, "Puis l'autre côté"]], { duree: 3, affiche: 0.25 });
  }
  // LOT 201 : à plat ventre — cobra bras le long du corps (mains vers les pieds) ; relevé de tête (extension cervicale) ; superman avec torsion
  { const sm = EXERCICES["superman"], bas = sm.cles[0], haut = sm.cles[2];
    const LONG = l => ({ fk: { flex: -l, abd: 8 }, coude: 4, poignet: 0, prono: 90 });
    const J0 = { G: { ...copie(bas.jambes.G), fk: { flex: 0, abd: 4 } }, D: { ...copie(bas.jambes.D), fk: { flex: 0, abd: 4 } } };
    const mk = (id, nom, cles, tempo, extra = {}) => { E(id, { ...copie(sm), nom, recalageDe: id, cles, tempo, erreur: undefined, vue: "3/4", camera: { cible: [0, 20, 0], dist: 400, el: 26 }, ...extra }); delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; };
    const C = (t, up) => ({ ...copie(up ? haut : bas), t, bras: { G: LONG(up ? 28 : 4), D: LONG(up ? 28 : 4) }, jambes: copie(J0) });
    mk("cobra-dos", "Cobra à plat ventre (bras le long du corps)", [C(0, 0), C(0.3, 1), C(0.7, 1), C(0.92, 0)],
      [[0, "À plat ventre, bras le long du corps"], [0.3, "Décoller la poitrine, mains vers les pieds, serrer les omoplates"], [0.7, "Reposer"]], { muscles: { p: ["lombaires", "trapezes"], s: ["fessiers", "rhomboides"] } });
    const T = (t, cou) => ({ ...copie(bas), t, colonne: col(0, 0, cou), bras: { G: LONG(2), D: LONG(2) }, jambes: copie(J0) });
    mk("tete-ventre", "Relevé de tête à plat ventre (extension du cou)", [T(0, 6), T(0.3, -22), T(0.7, -22), T(0.92, 6)],
      [[0, "Front au sol, bras le long du corps"], [0.3, "Décoller la tête de quelques centimètres, menton rentré"], [0.7, "Reposer"]], { muscles: { p: ["cou"], s: ["trapezes"] }, camera: { cible: [0, 20, 40], dist: 300, el: 18 } });
    const S = (t, rot) => ({ ...copie(haut), t, colonne: { ...copie(haut.colonne), lomb: { ...copie(haut.colonne.lomb), rot: rot * 0.4 }, thorax: { ...copie(haut.colonne.thorax), rot } } });
    mk("superman-torsion", "Superman avec torsion du buste", [{ ...copie(bas), t: 0 }, S(0.2, 0), S(0.38, 30), S(0.56, 0), S(0.74, -30), S(0.86, 0), { ...copie(bas), t: 0.98 }],
      [[0, "À plat ventre, bras devant"], [0.2, "Décoller bras, poitrine et jambes"], [0.38, "Tourner le buste d'un côté"], [0.74, "Puis de l'autre"]], { duree: 4, affiche: 0.38, muscles: { p: ["lombaires", "obliques"], s: ["fessiers", "deltoides"] } });
  }
  // LOT 202 : squat sur la pointe des pieds ; squat bûcheron (mains d'une épaule vers le genou opposé) ; sit-up coude vers genou opposé (alterné)
  { const sq = EXERCICES["squat"], H = 7, ymin = Math.min(...sq.cles.map(k => k.racine.p[1]));
    const BRAS = bras2({ fk: { flex: 85, abd: 10 }, coude: 8 });
    const pointe = k => { const n = { ...copie(k), bras: copie(BRAS) }; n.racine = { ...n.racine, p: [n.racine.p[0], k.racine.p[1] + H, n.racine.p[2]] };
      for (const c of ["G", "D"]) { const j2 = n.jambes[c]; n.jambes[c] = { ...j2, ik: [j2.ik[0], j2.ik[1] + H, j2.ik[2]], pied: [j2.pied[0] + H * 5, j2.pied[1], j2.pied[2]] }; } return n; };
    E("squat-pointes", { ...copie(sq), nom: "Squat sur la pointe des pieds", recalageDe: "squat-pointes", cles: sq.cles.map(pointe), erreur: undefined,
      muscles: { p: ["quadriceps", "mollets"], s: ["fessiers"] }, tempo: [[0, "Monter sur la pointe des pieds, bras devant"], [0.2, "Descendre en restant sur les pointes"], [0.6, "Remonter"]] });
    const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    const chop = k => { const u = (99 - k.racine.p[1]) / (99 - ymin), n = copie(k), y = k.racine.p[1], z = k.racine.p[2];
      const cible = lerp([16, y + 66, z + 8], [-20, y - 12, z + 36], u);
      n.bras = { G: { ik: [cible[0] + 4, cible[1], cible[2]], pole: [1, -0.3, -0.6], main: [0, 0, 0] }, D: { ik: [cible[0] - 4, cible[1], cible[2]], pole: [-1, -0.3, -0.6], main: [0, 0, 0] } };
      n.colonne = { ...n.colonne, thorax: { ...n.colonne.thorax, rot: 22 - 44 * u }, lomb: { ...n.colonne.lomb, rot: 8 - 16 * u } }; return n; };
    E("squat-bucheron", { ...copie(sq), nom: "Squat bûcheron (mains de l'épaule vers le genou opposé)", recalageDe: "squat-bucheron", cles: sq.cles.map(chop), erreur: undefined,
      muscles: { p: ["quadriceps", "obliques"], s: ["fessiers", "deltoides"] }, tempo: [[0, "Mains jointes au-dessus de l'épaule gauche"], [0.2, "Descendre en squat en ramenant les mains vers le genou droit"], [0.6, "Remonter en ramenant les mains à l'épaule"]] });
    for (const id of ["squat-pointes", "squat-bucheron"]) { delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
    const su = EXERCICES["sit-up"], fmax = 12;
    const tw = (k, t, sgn) => { const n = { ...copie(k), t }; const u = Math.max(0, Math.min(1, (90 + k.racine.r[0]) / 62));
      n.colonne = { ...n.colonne, thorax: { ...n.colonne.thorax, rot: sgn * 28 * u }, lomb: { ...n.colonne.lomb, rot: sgn * 10 * u } }; return n; };
    const c1 = su.cles.map(k => tw(k, k.t / 2, 1)), c2 = su.cles.map(k => tw(k, 0.5 + k.t / 2, -1));
    E("sit-up-croise", { ...copie(su), nom: "Sit-up coude vers genou opposé (alterné)", recalageDe: "sit-up-croise", duree: 7, reps: 10, affiche: 0.24, erreur: undefined,
      muscles: { p: ["abdominaux", "obliques"], s: ["flechisseurs-hanche"] }, cles: [...c1, ...c2.slice(1)],
      tempo: [[0, "Sur le dos, mains derrière la tête"], [0.1, "Monter en amenant le coude droit vers le genou gauche"], [0.5, "Puis le coude gauche vers le genou droit"]] });
    delete EXERCICES["sit-up-croise"].clesFemme; delete EXERCICES["sit-up-croise"].erreur;
  }
  // LOT 203 : mollets en appui penché (donkey calf raise) — buste à l'horizontale, mains sur une table, montée sur la pointe des pieds ; version une jambe
  { const MAINS = { G: { ik: [20, 77, 60], pole: [1, 0, -0.3], main: MAIN_SOL }, D: { ik: [-20, 77, 60], pole: [-1, 0, -0.3], main: MAIN_SOL } };
    const JB = (ch, une) => ({ G: { fk: { flex: 82, abd: 3 }, genou: 2, cheville: ch }, D: une ? { fk: { flex: 92, abd: 3 }, genou: 95, cheville: -10 } : { fk: { flex: 82, abd: 3 }, genou: 2, cheville: ch } });
    const K = (t, haut, une) => ({ t, racine: { p: [0, haut ? 103 : 97, 0], r: [80, 0, 0] }, colonne: col(0, 0, -16), bras: copie(MAINS), jambes: JB(haut ? -28 : 0, une) });
    const base = { duree: 2.5, reps: 15, affiche: 0.4, vue: "profil", camera: { cible: [0, 80, 30], dist: 460, el: 6 }, ombre: [0, 20, 80, 160],
      accessoires: [{ type: "table", p0: [0, 0, 82], l: 110, p: 70 }], muscles: { p: ["mollets"], s: ["ischios"] },
      tempo: [[0, "Buste penché à l'horizontale, mains sur la table"], [0.3, "Monter sur la pointe des pieds"], [0.65, "Redescendre lentement"]] };
    E("mollets-ane", { ...base, nom: "Mollets en appui penché (donkey calf raise)", recalageDe: "mollets-ane", cles: [K(0, 0), K(0.3, 1), K(0.5, 1), K(0.8, 0), K(0.98, 0)] });
    E("mollets-ane-une-jambe", { ...base, nom: "Mollets en appui penché, une jambe", recalageDe: "mollets-ane-une-jambe", cles: [K(0, 0, 1), K(0.3, 1, 1), K(0.5, 1, 1), K(0.8, 0, 1), K(0.98, 0, 1)] });
  }
  // LOT 206 : marches chargées sur place (farmer's walk) — poids le long du corps, valise (un côté), au-dessus de la tête (deux bras / un bras), goblet
  { const MAIN = { doigts: 88, phal: 95, pouce: 80 };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const pied = (x, up) => ({ ik: [x, up ? 30 : 8, up ? 20 : 3], pole: [Math.sign(x) * 0.2, 0, 1], pied: [up ? -10 : 0, Math.sign(x) * 6, 0] });
    const COTE = c => ({ ik: [c * 30, 78, 2], pole: [c * 0.2, 0, -1], hausse: 0, ...MAIN }), HAUT = c => ({ ik: [c * 18, 200, 2], pole: [c, 0, 0], ...MAIN });
    const LIBRE = c => ({ fk: { flex: 4, abd: 12 }, coude: 8 }), GOB = c => ({ ik: [c * 6, 128, 32], pole: [c, -1, 0.2], ...MAIN, paume: [-c, 0, 0] });
    const K = (t, phase, G, D, lat = 0) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: { lomb: { flex: 0, lat, rot: 0 }, thorax: { flex: 0, lat, rot: 0 }, cou: { flex: 0 } },
      bras: { G: G(1), D: D(-1) }, jambes: { G: pied(12, phase === 1), D: pied(-12, phase === 2) } });
    const cycle = (G, D, lat) => [K(0, 0, G, D, lat), K(0.25, 1, G, D, lat), K(0.5, 0, G, D, lat), K(0.75, 2, G, D, lat), K(0.98, 0, G, D, lat)];
    const base = { duree: 1.2, reps: 30, affiche: 0.25, vue: "3/4", camera: { cible: [0, 110, 0], dist: 480, el: 6 }, ombre: [0, 0, 60, 60],
      tempo: [[0, "Debout, gainé, épaules basses"], [0.25, "Marcher à petits pas sans se pencher"]] };
    const V = [
      ["marche-fermier", "Marche du fermier (haltères le long du corps)", COTE, COTE, 0, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }], ["trapezes", "avant-bras"]],
      ["marche-fermier-kettlebells", "Marche du fermier (kettlebells)", COTE, COTE, 0, [KB("G"), KB("D")], ["trapezes", "avant-bras"]],
      ["marche-valise", "Marche valise (un seul poids, d'un côté)", COTE, LIBRE, 4, [{ type: "haltere", main: "G" }], ["obliques", "avant-bras"]],
      ["marche-bras-tete", "Marche bras tendus au-dessus de la tête", HAUT, HAUT, 0, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }], ["deltoides", "trapezes"]],
      ["marche-un-bras-tete", "Marche un bras tendu au-dessus de la tête", HAUT, LIBRE, -3, [{ type: "haltere", main: "G" }], ["deltoides", "obliques"]],
      ["marche-goblet", "Marche goblet (kettlebell contre la poitrine)", GOB, GOB, 0, [KB("2")], ["abdominaux", "biceps"]] ];
    for (const [id, nom, G, D, lat, acc, p] of V) E(id, { ...base, nom, recalageDe: id, accessoires: acc, muscles: { p, s: ["abdominaux", "mollets"] }, cles: cycle(G, D, lat) });
  }
  // LOT 207 : marches chargées (suite) — barre au-dessus de la tête, trap bar, un haltère en haut et un en bas
  { const mf = EXERCICES["marche-fermier"], MAIN = { doigts: 88, phal: 95, pouce: 80 };
    const avecBras = (G, D) => mf.cles.map(k => ({ ...copie(k), bras: { G: { ...copie(G), ...MAIN }, D: { ...copie(D), ...MAIN } } }));
    const v = (id, nom, cles, acc, p) => E(id, { ...copie(mf), nom, recalageDe: id, cles, accessoires: acc, muscles: { p, s: ["abdominaux", "mollets"] } });
    v("marche-barre-tete", "Marche barre tenue au-dessus de la tête", avecBras({ ik: [30, 198, 2], pole: [1, 0, 0], paume: [0, 0, 1] }, { ik: [-30, 198, 2], pole: [-1, 0, 0], paume: [0, 0, 1] }),
      [{ type: "barre-olympique", main: "2" }], ["deltoides", "trapezes"]);
    v("marche-trap-bar", "Marche du fermier à la trap bar", avecBras({ ik: [29, 78, 2], pole: [0.2, 0, -1], paume: [-1, 0, 0] }, { ik: [-29, 78, 2], pole: [-0.2, 0, -1], paume: [1, 0, 0] }),
      [{ type: "barre-olympique", main: "2", hex: true }], ["trapezes", "avant-bras"]);
    v("marche-haut-bas", "Marche un haltère en haut, un en bas", avecBras({ ik: [18, 200, 2], pole: [1, 0, 0] }, { ik: [-30, 78, 2], pole: [-0.2, 0, -1], hausse: 0 }),
      [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }], ["deltoides", "obliques"]);
  }
  // LOT 208 : thruster — squat avant charges aux épaules, puis on remonte en poussant les charges au-dessus de la tête (haltères, kettlebells, un bras)
  { const sq = EXERCICES["squat"], MAIN = { doigts: 88, phal: 95, pouce: 80 };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const rack = (k, c) => ({ ik: [c * 22, k.racine.p[1] + 44, k.racine.p[2] + 23], pole: [c, -1, 0.3], ...MAIN });
    const haut = (k, c) => ({ ik: [c * 18, k.racine.p[1] + 101, k.racine.p[2] + 2], pole: [c, 0, 0], ...MAIN });
    const LIBRE = { fk: { flex: 6, abd: 14 }, coude: 10 };
    const cles = un => { const B = (k, f) => ({ G: f(k, 1), D: un ? copie(LIBRE) : f(k, -1) });
      const sc = sq.cles.map(k => ({ ...copie(k), t: k.t * 0.7, bras: B(k, rack) })), k0 = sq.cles[0];
      return [...sc, { ...copie(k0), t: 0.8, bras: B(k0, haut) }, { ...copie(k0), t: 0.86, bras: B(k0, haut) }, { ...copie(k0), t: 0.98, bras: B(k0, rack) }]; };
    const base = { ...copie(sq), duree: 4, reps: 10, affiche: 0.82, erreur: undefined, vue: "3/4", camera: { cible: [0, 120, 0], dist: 540, el: 6 }, muscles: { p: ["quadriceps", "deltoides"], s: ["fessiers", "triceps"] },
      tempo: [[0, "Charges sur les épaules"], [0.1, "Descendre en squat"], [0.4, "Remonter avec force"], [0.66, "Pousser les charges au-dessus de la tête"], [0.88, "Redescendre aux épaules"]] };
    for (const [id, nom, un, acc] of [["thruster-halteres", "Thruster aux haltères", 0, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]],
      ["thruster-kettlebells", "Thruster aux kettlebells", 0, [KB("G"), KB("D")]], ["thruster-un-bras", "Thruster un bras (haltère)", 1, [{ type: "haltere", main: "G" }]],
      ["thruster-un-bras-kettlebell", "Thruster un bras (kettlebell)", 1, [KB("G")]]]) {
      E(id, { ...base, nom, recalageDe: id, cles: cles(un), accessoires: acc }); delete EXERCICES[id].clesFemme; delete EXERCICES[id].erreur; }
  }
  // LOT 209 : épaulé (clean) — suspension mi-cuisse, extension explosive, réception en quart de squat, charge aux épaules ; variante épaulé + développé ; deux bras / un bras ; haltères / kettlebell
  { const MAIN = { doigts: 88, phal: 95, pouce: 80 }, PIEDS = { G: { ik: [13, 8, 3], pole: [0.3, 0, 1], pied: [0, 10, 0] }, D: { ik: [-13, 8, 3], pole: [-0.3, 0, 1], pied: [0, -10, 0] } };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const LIBRE = { fk: { flex: 6, abd: 14 }, coude: 10 };
    const POS = { cote: (c, y, z) => ({ ik: [c * 29, 78, 3], pole: [c * 0.2, 0, -1] }), hang: (c, y, z) => ({ ik: [c * 23, y - 30, z + 27], pole: [c * 0.3, 0, -1] }),
      tire: (c, y, z) => ({ ik: [c * 25, y + 4, z + 19], pole: [c, 1, -0.3] }), rack: (c, y, z) => ({ ik: [c * 22, y + 44, z + 23], pole: [c, -1, 0.3] }),
      haut: (c, y, z) => ({ ik: [c * 18, y + 101, z + 2], pole: [c, 0, 0] }) };
    const R = { debout: [[0, 99, 0], 0, col(0, 0, 0)], hang: [[0, 93, -9], 30, col(2, 2, -10)], ext: [[0, 100, 0], -4, col(-4, -2, 0)], recep: [[0, 86, -6], 10, col(0, 0, 0)] };
    const K = (t, r, pos, un) => { const [p, pitch, cl] = R[r]; const f = POS[pos];
      return { t, racine: { p: [...p], r: [pitch, 0, 0] }, colonne: copie(cl), bras: { G: { ...f(1, p[1], p[2]), ...MAIN }, D: un ? copie(LIBRE) : { ...f(-1, p[1], p[2]), ...MAIN } }, jambes: copie(PIEDS) }; };
    const seq = (un, dev) => dev
      ? [K(0, "debout", "cote", un), K(0.12, "hang", "hang", un), K(0.22, "ext", "tire", un), K(0.3, "recep", "rack", un), K(0.42, "debout", "rack", un), K(0.58, "debout", "haut", un), K(0.66, "debout", "haut", un), K(0.78, "debout", "rack", un), K(0.98, "debout", "cote", un)]
      : [K(0, "debout", "cote", un), K(0.18, "hang", "hang", un), K(0.32, "ext", "tire", un), K(0.44, "recep", "rack", un), K(0.6, "debout", "rack", un), K(0.72, "debout", "rack", un), K(0.98, "debout", "cote", un)];
    const H2 = [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }], H1 = [{ type: "haltere", main: "G" }];
    const V = [["clean-halteres", "Épaulé aux haltères (clean)", 0, 0, H2], ["clean-un-bras", "Épaulé un bras (haltère)", 1, 0, H1], ["clean-kettlebells", "Épaulé aux kettlebells", 0, 0, [KB("G"), KB("D")]],
      ["clean-kettlebell-un-bras", "Épaulé un bras au kettlebell", 1, 0, [KB("G")]], ["clean-developpe-halteres", "Épaulé + développé aux haltères (clean and press)", 0, 1, H2],
      ["clean-developpe-un-bras", "Épaulé + développé un bras (haltère)", 1, 1, H1], ["clean-developpe-kettlebell-un-bras", "Épaulé + développé un bras au kettlebell", 1, 1, [KB("G")]]];
    for (const [id, nom, un, dev, acc] of V) {
      const cl = seq(un, dev);
      E(id, { nom, duree: dev ? 4 : 3, reps: 10, affiche: dev ? 0.6 : 0.44, vue: "3/4", recalageDe: id, camera: { cible: [0, 120, 0], dist: 540, el: 6 }, ombre: [0, 0, 60, 60], accessoires: acc,
        muscles: { p: ["fessiers", "trapezes", "deltoides"], s: ["quadriceps", "lombaires"] },
        tempo: dev ? [[0, "Debout, charges le long du corps"], [0.12, "Pencher, charges à mi-cuisse"], [0.22, "Extension explosive"], [0.3, "Réception aux épaules"], [0.5, "Pousser au-dessus de la tête"], [0.78, "Redescendre"]]
          : [[0, "Debout, charges le long du corps"], [0.18, "Pencher, charges à mi-cuisse"], [0.32, "Extension explosive des hanches"], [0.44, "Réception aux épaules en fléchissant"], [0.72, "Redescendre les charges"]], cles: cl });
    }
  }
  // LOT 210 : arraché (snatch) — même départ que l'épaulé mais la charge part directement au-dessus de la tête ; swing kettlebell à un bras
  { const haut = (k, c) => ({ ...copie(k.bras[c > 0 ? "G" : "D"]), ik: [c * 18, k.racine.p[1] + 101, k.racine.p[2] + 2], pole: [c, 0, 0] });
    const arr = src => EXERCICES[src].cles.map((k, i) => { const n = copie(k); if (i >= 3 && i <= 5) { n.bras.G = haut(k, 1); if (n.bras.D.ik) n.bras.D = haut(k, -1); } return n; });
    const T = [[0, "Debout, charges le long du corps"], [0.18, "Pencher, charges à mi-cuisse"], [0.32, "Extension explosive, tirer haut"], [0.44, "Recevoir bras tendu au-dessus de la tête"], [0.72, "Redescendre"]];
    for (const [id, src, nom] of [["snatch-halteres", "clean-halteres", "Arraché aux haltères (snatch)"], ["snatch-un-bras", "clean-un-bras", "Arraché un bras (haltère)"],
      ["snatch-kettlebells", "clean-kettlebells", "Arraché aux kettlebells"], ["snatch-kettlebell-un-bras", "clean-kettlebell-un-bras", "Arraché un bras au kettlebell"]])
      E(id, { ...copie(EXERCICES[src]), nom, recalageDe: id, cles: arr(src), tempo: T, affiche: 0.6 });
    const sw = EXERCICES["swing-kettlebell"], LIBRE = { fk: { flex: 6, abd: 14 }, coude: 10 };
    const KB1 = { ...copie(sw.accessoires[0]), main: "G" };
    const un = cl => cl && cl.map(k => { const n = copie(k); n.bras.G = { ...n.bras.G, ik: [2, n.bras.G.ik[1], n.bras.G.ik[2]] }; n.bras.D = copie(LIBRE); return n; });
    E("swing-kettlebell-un-bras", { ...copie(sw), nom: "Swing kettlebell à un bras", recalageDe: "swing-kettlebell-un-bras", accessoires: [KB1], cles: un(sw.cles), clesFemme: un(sw.clesFemme), erreur: undefined });
    delete EXERCICES["swing-kettlebell-un-bras"].erreur; if (!EXERCICES["swing-kettlebell-un-bras"].clesFemme) delete EXERCICES["swing-kettlebell-un-bras"].clesFemme;
  }
  // LOT 211 : moulin chargé — haltère / kettlebell tenu bras tendu au-dessus de la tête ; double (une charge en haut, une en bas) ; moulin bas (charge dans la main basse)
  { const mo = EXERCICES["moulin"], MAIN = { doigts: 88, phal: 95, pouce: 80 };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const tient = (cl, G, D) => cl && cl.map(k => { const n = copie(k); if (G) n.bras.G = { ...n.bras.G, ...MAIN }; if (D) n.bras.D = { ...n.bras.D, ...MAIN }; return n; });
    for (const [id, nom, G, D, acc] of [["moulin-haltere", "Moulin (windmill) haltère au-dessus de la tête", 1, 0, [{ type: "haltere", main: "G" }]],
      ["moulin-kettlebell", "Moulin (windmill) au kettlebell", 1, 0, [KB("G")]], ["moulin-double-kettlebell", "Moulin double (un kettlebell en haut, un en bas)", 1, 1, [KB("G"), KB("D")]],
      ["moulin-bas-haltere", "Moulin bas (haltère dans la main basse)", 0, 1, [{ type: "haltere", main: "D" }]]]) {
      E(id, { ...copie(mo), nom, recalageDe: id, accessoires: acc, cles: tient(mo.cles, G, D), clesFemme: tient(mo.clesFemme, G, D), erreur: undefined });
      delete EXERCICES[id].erreur; if (!EXERCICES[id].clesFemme) delete EXERCICES[id].clesFemme; }
  }
  // LOT 212 : relevé turc partiel (half turkish get-up) — allongé, kettlebell bras tendu vers le plafond, on roule sur le coude opposé puis sur la main jusqu'à l'assis
  { const MAIN = { doigts: 88, phal: 95, pouce: 80 };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const JB = { G: { ik: [14, 8, 40], pole: [0.15, 1, 0], pied: [0, 0, 0] }, D: { ik: [-16, 6, 86], pole: [-0.1, 1, 0], pied: [-20, 0, 0] } };
    const K = (t, pitch, flexD, D, rot) => ({ t, racine: { p: [0, 13.5, 0], r: [pitch, 0, 0] }, colonne: col(flexD, flexD, 4, rot),
      bras: { G: { fk: { flex: 180 + pitch - flexD * 2, abd: 6 }, coude: 3, ...MAIN }, D }, jambes: copie(JB) });
    const SOL = { ik: [-46, 4, -22], pole: [-1, 0, 0.3], main: MAIN_SOL }, COUDE = { ik: [-30, 3, -28], pole: [-0.6, 1, 0.4], main: MAIN_SOL }, MAIN_D = { ik: [-36, 3, -24], pole: [-1, 0, 0], main: MAIN_SOL };
    const cles = [K(0, -90, 0, SOL, 0), K(0.25, -62, 6, COUDE, -14), K(0.45, -30, 6, MAIN_D, -10), K(0.6, -30, 6, MAIN_D, -10), K(0.78, -62, 6, COUDE, -14), K(0.96, -90, 0, SOL, 0)];
    E("releve-turc-partiel", { nom: "Relevé turc partiel (half turkish get-up)", duree: 6, reps: 5, affiche: 0.5, vue: "3/4", recalageDe: "releve-turc-partiel",
      camera: { cible: [0, 40, 10], dist: 380, el: 14 }, ombre: [0, 10, 90, 200], accessoires: [{ type: "tapis", p0: [0, 0, 10] }, KB("G")],
      muscles: { p: ["abdominaux", "deltoides"], s: ["obliques", "triceps"] },
      tempo: [[0, "Allongé, kettlebell bras tendu vers le plafond, genou du même côté plié"], [0.25, "Rouler sur le coude opposé"], [0.45, "Pousser sur la main, s'asseoir grand"], [0.78, "Redescendre dans l'ordre inverse"]], cles });
  }
  // LOT 213 : push press — charge aux épaules, petite flexion des jambes, impulsion, on pousse au-dessus de la tête ; barre, haltères, kettlebells, kettlebell un bras
  { const MAIN = { doigts: 88, phal: 95, pouce: 80 }, PIEDS = { G: { ik: [13, 8, 3], pole: [0.3, 0, 1], pied: [0, 10, 0] }, D: { ik: [-13, 8, 3], pole: [-0.3, 0, 1], pied: [0, -10, 0] } };
    const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const LIBRE = { fk: { flex: 6, abd: 14 }, coude: 10 };
    const PH = { rack: (c, y, z, l) => ({ ik: [c * l, y + 45, z + 21], pole: [c, -1, 0.3] }), mi: (c, y, z, l) => ({ ik: [c * l, y + 74, z + 21], pole: [c, -0.3, 0] }), haut: (c, y, z, l) => ({ ik: [c * (l - 4), y + 101, z + 2], pole: [c, 0, 0] }) };
    const R = { debout: [0, 99, 0], dip: [0, 91, -3], drive: [0, 100, 1] };
    const K = (t, r, ph, un, l, paume) => { const p = R[r], f = PH[ph]; const b = c => ({ ...f(c, p[1], p[2], l), ...MAIN, ...(paume ? { paume: [0, 0, 1] } : {}) });
      return { t, racine: { p: [...p], r: [r === "dip" ? 6 : 0, 0, 0] }, colonne: col(0, 0, 0), bras: { G: b(1), D: un ? copie(LIBRE) : b(-1) }, jambes: copie(PIEDS) }; };
    const cles = (un, l, paume) => [K(0, "debout", "rack", un, l, paume), K(0.18, "dip", "rack", un, l, paume), K(0.3, "drive", "mi", un, l, paume), K(0.42, "debout", "haut", un, l, paume),
      K(0.58, "debout", "haut", un, l, paume), K(0.69, "debout", "mi", un, l, paume), K(0.8, "debout", "rack", un, l, paume), K(0.98, "debout", "rack", un, l, paume)];
    const V = [["push-press-barre", "Push press à la barre", 0, 24, 1, [{ type: "barre-olympique", main: "2" }]], ["push-press-halteres", "Push press aux haltères", 0, 22, 0, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]],
      ["push-press-kettlebells", "Push press aux kettlebells", 0, 22, 0, [KB("G"), KB("D")]], ["push-press-kettlebell-un-bras", "Push press un bras au kettlebell", 1, 22, 0, [KB("G")]]];
    for (const [id, nom, un, l, paume, acc] of V)
      E(id, { nom, duree: 2.6, reps: 10, affiche: 0.5, vue: "3/4", recalageDe: id, camera: { cible: [0, 120, 0], dist: 540, el: 6 }, ombre: [0, 0, 60, 60], accessoires: acc,
        muscles: { p: ["deltoides", "triceps"], s: ["quadriceps", "trapezes"] },
        tempo: [[0, "Charge sur les épaules"], [0.18, "Petite flexion des genoux"], [0.3, "Impulsion des jambes, pousser"], [0.42, "Bras tendus au-dessus de la tête"], [0.8, "Redescendre aux épaules"]], cles: cles(un, l, paume) });
  }
  // LOT 214 : haltérophilie à la barre — épaulé, épaulé + développé, arraché (prise large), tirage haut ; repris des versions haltères avec la barre devant les cuisses
  { const BAR = [{ type: "barre-olympique", main: "2" }];
    const barre = (src, x, hautX) => EXERCICES[src].cles.map(k => { const n = copie(k);
      for (const [c, s] of [["G", 1], ["D", -1]]) { const b = n.bras[c], ik = b.ik; if (!ik) continue;
        const bas = ik[1] < 82 && Math.abs(ik[0]) > 26;            // bras le long du corps → barre devant les cuisses
        const tete = ik[1] > k.racine.p[1] + 80;
        n.bras[c] = { ...b, ik: [s * (tete ? hautX : x), ik[1] - (bas ? 2 : 0), bas ? ik[2] + 12 : ik[2]], paume: [0, 0, tete ? 1 : -1] }; } return n; });
    const V = [["clean-barre", "Épaulé à la barre (power clean)", "clean-halteres", 22, 24], ["clean-developpe-barre", "Épaulé + développé à la barre", "clean-developpe-halteres", 22, 24],
      ["snatch-barre", "Arraché à la barre (prise large)", "snatch-halteres", 36, 38]];
    for (const [id, nom, src, x, hx] of V) { E(id, { ...copie(EXERCICES[src]), nom, recalageDe: id, accessoires: BAR, cles: barre(src, x, hx) }); }
    const cb = barre("clean-halteres", 22, 24), PULL = (k, t) => ({ ...copie(k), t });
    const hp = [PULL(cb[0], 0), PULL(cb[1], 0.22), { ...copie(cb[2]), t: 0.4, bras: { G: { ...cb[2].bras.G, ik: [26, 128, 18], pole: [1, 1, -0.3] }, D: { ...cb[2].bras.D, ik: [-26, 128, 18], pole: [-1, 1, -0.3] } } },
      PULL(cb[1], 0.62), PULL(cb[0], 0.84), PULL(cb[0], 0.98)];
    E("tirage-haut-barre", { ...copie(EXERCICES["clean-halteres"]), nom: "Tirage haut à la barre (high pull)", recalageDe: "tirage-haut-barre", accessoires: BAR, cles: hp, affiche: 0.4,
      tempo: [[0, "Debout, barre devant les cuisses"], [0.22, "Pencher, barre à mi-cuisse"], [0.4, "Extension explosive, tirer la barre à la poitrine, coudes hauts"], [0.62, "Redescendre"]],
      muscles: { p: ["trapezes", "fessiers"], s: ["deltoides", "lombaires"] } });
  }
  // LOT 215 : tirages d'haltérophilie (sans réception) — tirage d'épaulé et tirage d'arraché (prise large) : extension complète + haussement d'épaules, sur la pointe des pieds
  { const src = (id) => EXERCICES[id].cles;
    const pull = (id, nom, base, x) => { const c = src(base), hi = copie(c[2]);
      for (const [s, b] of [[1, "G"], [-1, "D"]]) hi.bras[b] = { ...hi.bras[b], ik: [s * x, hi.racine.p[1] - 14, hi.racine.p[2] + 14], pole: [s * 0.3, 0, -1] };
      hi.colonne = col(-4, -4, 0); hi.racine = { ...hi.racine, p: [hi.racine.p[0], hi.racine.p[1] - 1, hi.racine.p[2]] };
      const cles = [{ ...copie(c[0]), t: 0 }, { ...copie(c[1]), t: 0.25 }, { ...hi, t: 0.42 }, { ...copie(hi), t: 0.5 }, { ...copie(c[1]), t: 0.7 }, { ...copie(c[0]), t: 0.98 }];
      E(id, { ...copie(EXERCICES[base]), nom, recalageDe: id, cles, affiche: 0.45,
        tempo: [[0, "Debout, barre devant les cuisses"], [0.25, "Pencher, barre à mi-cuisse"], [0.42, "Extension complète, hausser les épaules"], [0.7, "Redescendre"]],
        muscles: { p: ["trapezes", "fessiers"], s: ["ischios", "lombaires"] } }); };
    pull("tirage-epaule-barre", "Tirage d'épaulé à la barre (clean pull)", "clean-barre", 22);
    pull("tirage-arrache-barre", "Tirage d'arraché à la barre (snatch pull)", "snatch-barre", 36);
  }
  // LOT 216 : rotations chargées — russian twist (haltère / kettlebell tenu à deux mains), squat bûcheron (haltère / kettlebell), halo kettlebell (la charge tourne autour de la tête)
  { const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
    const H2 = { type: "haltere", main: "2" };
    const HV = { type: "machine", pieces: [{ c: [4.5, 4], p: [0, 0, 0], m: "fonte" }, { c: [1.6, 14], p: [0, -10, 0], m: "acier" }, { c: [5.5, 5], p: [0, -19, 0], m: "fonte" }], main: "2" };   // haltère verticale tenue à deux mains par la tête du haut (bûcheron)
    for (const [id, nom, src, acc] of [["russian-twist-haltere", "Rotation russe avec haltère", "russian-twist", H2], ["russian-twist-kettlebell", "Rotation russe avec kettlebell", "russian-twist", KB("2")],
      ["squat-bucheron-haltere", "Squat bûcheron avec haltère", "squat-bucheron", HV], ["squat-bucheron-kettlebell", "Squat bûcheron avec kettlebell", "squat-bucheron", KB("2")]]) {
      const b = EXERCICES[src], loin = cl => cl && cl.map(k => { const n = copie(k); for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c] = { ...n.bras[c], ik: [n.bras[c].ik[0], n.bras[c].ik[1], n.bras[c].ik[2] + 9] }; return n; });
      E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...(b.accessoires || []).filter(a => a.type === "tapis"), acc], cles: loin(b.cles), ...(b.clesFemme ? { clesFemme: loin(b.clesFemme) } : {}) }); }
    const MAIN = { doigts: 88, phal: 95, pouce: 80 }, PIEDS = { G: { ik: [13, 8, 3], pole: [0.3, 0, 1], pied: [0, 10, 0] }, D: { ik: [-13, 8, 3], pole: [-0.3, 0, 1], pied: [0, -10, 0] } };
    const pts = [[0, 150, 34], [27, 164, 8], [0, 170, -20], [-27, 164, 8], [0, 150, 34]];
    const K = (t, [x, y, z]) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0),
      bras: { G: { ik: [x + 4, y, z], pole: [1, -0.6, -0.3], ...MAIN }, D: { ik: [x - 4, y, z], pole: [-1, -0.6, -0.3], ...MAIN } }, jambes: copie(PIEDS) });
    E("halo-kettlebell", { nom: "Halo au kettlebell (autour de la tête)", duree: 3, reps: 10, affiche: 0.5, vue: "3/4", recalageDe: "halo-kettlebell", camera: { cible: [0, 120, 0], dist: 480, el: 6 }, ombre: [0, 0, 60, 60],
      accessoires: [KB("2")], muscles: { p: ["deltoides", "trapezes"], s: ["abdominaux", "triceps"] },
      tempo: [[0, "Kettlebell tenu devant le visage, coudes fléchis"], [0.25, "Le faire passer d'un côté de la tête"], [0.5, "Derrière la nuque"], [0.75, "De l'autre côté, puis revenir devant"]],
      cles: pts.map((q, k) => K([0, 0.25, 0.5, 0.75, 0.98][k], q)) });
  }
}

/* ---------- LOT 217 pour l'appli : kettlebell contre la poitrine sur fentes / split squat / step-up, rowing aux deux kettlebells ---------- */
{
  const appl = (cles, f) => cles && cles.map((k, i) => { const n = copie(k); f(n, i); return n; });
  const KB = main => machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" },
    { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main });
  const POIDS = a => a.type === "haltere" || a.type === "barre-olympique" || (a.type === "machine" && a.main);   // la box du step-up reste
  const V = (id, base, nom, f, acc) => {
    const b = EXERCICES[base], e = b.erreur;
    E(id, { ...copie(b), recalageDe: b.recalageDe || base, nom, accessoires: [...(b.accessoires || []).filter(a => !POIDS(a)), ...acc],
      cles: appl(b.cles, f), clesFemme: appl(b.clesFemme, f), erreur: e && { ...copie(e), cles: appl(e.cles, f), clesFemme: appl(e.clesFemme, f) } });
    for (const o of [EXERCICES[id], EXERCICES[id].erreur]) if (o && !o.clesFemme) delete o.clesFemme;
  };
  // Même repère que le goblet du lot 36 : mains 38 cm au-dessus du bassin, 24 cm devant, suivant l'inclinaison du buste
  const goblet = n => { const a = ((n.racine.r[0] || 0) + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0)) * D, [, y, z] = n.racine.p;
    n.bras = bras2({ ik: [15, y + 38 * Math.cos(a), z + 24 * Math.cos(a) + 42 * Math.sin(a)], pole: [1, -1, 0.2], ...PRISE }); };
  for (const [id, base, nom] of [["fente-arriere-goblet-kettlebell", "fente-arriere", "Fente arrière, kettlebell contre la poitrine"],
    ["fente-laterale-goblet-kettlebell", "fente-laterale", "Fente latérale, kettlebell contre la poitrine"],
    ["split-squat-goblet-kettlebell", "split-squat", "Split squat, kettlebell contre la poitrine"],
    ["step-up-goblet-kettlebell", "step-up", "Step-up, kettlebell contre la poitrine"]]) V(id, base, nom, goblet, [KB("2")]);
  V("rowing-kettlebells", "rowing-halteres", "Rowing buste penché aux deux kettlebells",
    n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[2] += 4; },   // kettlebells plus basses que les haltères : un peu plus devant les cuisses
    [KB("G"), KB("D")]);
  // LOT 218 : mêmes outils — extension à la nuque, squat sur box et pistol avec la kettlebell contre la poitrine
  V("extension-nuque-kettlebell", "extension-triceps-nuque", "Extension des triceps à la nuque (kettlebell)", () => {}, [KB("2")]);
  V("squat-banc-goblet-kettlebell", "squat-banc-goblet", "Squat sur box, kettlebell contre la poitrine", () => {}, [KB("2")]);
  V("pistol-squat-kettlebell", "pistol-squat", "Pistol squat, kettlebell contre la poitrine", goblet, [KB("2")]);
  // LOT 220 : floor press — le développé couché aux haltères, allongé au sol (genoux pliés, les coudes touchent le sol en bas)
  { const DY = 48, H = [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }];
    const sol = cl => cl && cl.map(k => { const n = copie(k); n.racine.p[1] -= DY; for (const c of ["G", "D"]) n.bras[c].ik[1] -= DY; return n; });
    const SOL = (id, base, nom, acc = H) => { const b = EXERCICES[base];
      E(id, { ...copie(b), nom, recalageDe: id, camera: { ...b.camera, cible: [b.camera.cible[0], b.camera.cible[1] - 40, b.camera.cible[2]] },
        accessoires: [{ type: "tapis", p0: [0, 0, -20] }, ...acc], cles: sol(b.cles), erreur: b.erreur && { ...copie(b.erreur), cles: sol(b.erreur.cles) } }); };
    SOL("floor-press-halteres", "developpe-couche-halteres", "Floor press aux haltères (développé allongé au sol)");
    // LOT 221 : écarté et extension triceps allongé au sol
    SOL("ecarte-sol-halteres", "ecarte-halteres", "Écarté allongé au sol aux haltères");
    SOL("extension-triceps-sol-halteres", "extension-triceps-halteres", "Extension des triceps allongé au sol aux haltères");
    // LOT 222 : floor press à la barre (prise normale et prise inversée)
    const BARRE = [{ type: "barre-olympique", main: "2" }];
    SOL("floor-press-barre", "developpe-couche", "Floor press à la barre (développé allongé au sol)", BARRE);
    SOL("floor-press-inverse-barre", "developpe-couche", "Floor press à la barre, prise inversée", BARRE); }
  // LOT 223 : thruster à la barre (mêmes positions que le thruster aux haltères, barre en front rack puis au-dessus de la tête)
  V("thruster-barre", "thruster-halteres", "Thruster à la barre", n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[2] += 2; },   // la barre passe 2 cm plus devant le visage
    [{ type: "barre-olympique", main: "2" }]);
  // LOT 224 : rowing buste penché à la poulie basse (barre droite, poulie devant les pieds)
  V("rowing-penche-poulie", "rowing-barre", "Rowing buste penché à la poulie basse", () => {},
    [machine(PILE(0, 80)), { type: "cable", de: [0, 22, 74], main: "2", poignee: 40 }]);
  // LOT 225 : squat et fente latérale à la poulie basse (poignée tenue contre la poitrine, poulie devant)
  const CABLE_DEVANT = [machine(PILE(0, 90)), { type: "cable", de: [0, 22, 84], main: "2", poignee: 30 }];
  V("squat-poulie", "goblet-squat", "Squat à la poulie basse (poignée contre la poitrine)", () => {}, CABLE_DEVANT);
  V("fente-laterale-poulie", "fente-laterale-goblet-kettlebell", "Fente latérale à la poulie basse", () => {}, CABLE_DEVANT);
  EXERCICES["fente-laterale-poulie"].vue = "3/4";   // de face, la colonne de la poulie cache le corps
  // LOT 219 : split squat aux haltères (bras pendants, une dans chaque main)
  { const BAS = bras2({ fk: { flex: 2, abd: 9 }, coude: 4, prono: -85, ...PRISE });
    V("split-squat-halteres", "split-squat", "Split squat aux haltères", n => { n.bras = copie(BAS); }, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]); }
  // LOT 226 : élastique sous les pieds (même principe que le lot 61) sur squat, split squat et thruster
  const ELAST = (base, cotes = ["G", "D"]) => { const ik = EXERCICES[base].cles[0].jambes?.G?.ik || [12, 8, 3];
    return cotes.map(c => ({ type: "cable", de: [(c === "G" ? 1 : -1) * ik[0], 1, ik[2] + 8], main: c, r: 0.9, couleur: 0xd04a3a, poignee: 10 })); };
  for (const [id, base, nom] of [["squat-elastique", "squat-halteres", "Squat à l'élastique"], ["split-squat-elastique", "split-squat-halteres", "Split squat à l'élastique"],
    ["thruster-elastique", "thruster-halteres", "Thruster à l'élastique"]]) V(id, base, nom, () => {}, ELAST(base));
  // LOT 227 : fentes et squat sauté à l'élastique, rowing debout et développé à un bras (un seul élastique, côté gauche)
  for (const [id, base, nom, cotes] of [["fentes-elastique", "fentes-halteres", "Fentes arrière à l'élastique"], ["squat-saute-elastique", "squat-saute-halteres", "Squat sauté à l'élastique"],
    ["rowing-debout-un-bras-elastique", "rowing-debout-un-bras", "Rowing debout à un bras à l'élastique", ["G"]],
    ["developpe-un-bras-elastique", "developpe-militaire-un-bras", "Développé épaule à un bras à l'élastique", ["G"]]]) V(id, base, nom, () => {}, ELAST(base, cotes));
  for (const c of EXERCICES["developpe-un-bras-elastique"].accessoires) if (c.type === "cable") c.de[2] += 12;   // attache plus devant : l'élastique ne traverse pas l'épaule
  // LOT 250 : rowing buste penché à un bras à l'élastique (sous le pied gauche) — même buste que le rowing aux haltères, le bras droit reste pendu
  { const b = EXERCICES["rowing-halteres"], pendu = copie(b.cles[0].bras.D);
    V("rowing-un-bras-elastique", "rowing-halteres", "Rowing buste penché à un bras à l'élastique", n => { n.bras.D = copie(pendu); }, ELAST("rowing-halteres", ["G"])); }
  // LOT 251 : renegade row — planche bras tendus, mains sur les haltères, un coude remonte le long du corps puis l'autre
  { const b = EXERCICES["pompe"], haut = copie(b.cles.reduce((m, k) => k.racine.p[1] > m.racine.p[1] ? k : m));
    const tire = c => { const k = copie(haut), m = k.bras[c]; k.bras[c] = { ...m, ik: [m.ik[0] * 0.9, m.ik[1] + 26, m.ik[2] - 16], pole: [Math.sign(m.ik[0]), 1, -0.3], main: undefined, ...PRISE }; return k; };
    const T = (k, t) => ({ ...copie(k), t });
    for (const [id, nom, acc] of [["renegade-row-halteres", "Renegade row aux haltères", [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]], ["renegade-row-kettlebells", "Renegade row aux kettlebells", [KB("G"), KB("D")]]])
      E(id, { ...copie(b), nom, recalageDe: id, erreur: undefined, affiche: 0.25, duree: 3, accessoires: [...b.accessoires.filter(a => a.type === "tapis"), ...acc],
        muscles: { p: ["dorsaux", "abdominaux"], s: ["biceps", "deltoides", "obliques"] },
        tempo: [[0, "Planche bras tendus, mains sur les poids"], [0.25, "Tirer un coude vers la hanche, bassin immobile"], [0.5, "Reposer, puis l'autre bras"]],
        cles: [T(haut, 0), T(tire("G"), 0.25), T(haut, 0.5), T(tire("D"), 0.75), T(haut, 0.98)] }); }
  // LOT 254 : rowing buste appuyé sur banc incliné à la barre (prise normale) — même corps que la version aux haltères
  V("rowing-incline-barre", "rowing-incline-halteres", "Rowing buste appuyé sur banc incliné à la barre", n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 24; }, [{ type: "barre-olympique", main: "2" }]);
  // LOT 255 : squat Zercher — barre posée dans le creux des coudes (elle suit les coudes), avant-bras relevés, poings devant la poitrine
  { const BARRE_COUDES = { type: "machine", pieces: [{ c: [1.4, 210], r: [0, 0, 90], m: "acier" }, { c: [22, 5], r: [0, 0, 90], p: [80, 0, 0], m: "fonte" }, { c: [22, 5], r: [0, 0, 90], p: [-80, 0, 0], m: "fonte" }],
      suit: ["coudeG", "coudeD"], decal: [0, 3, 0] };
    V("squat-zercher", "squat", "Squat Zercher (barre dans le creux des coudes)", n => { n.bras = bras2({ fk: { flex: 62, abd: 14 }, coude: 128, prono: 0, ...PRISE }); }, [BARRE_COUDES]);
    // LOT 256 : marche Zercher (même prise, sur la marche sur place des portés)
    V("marche-zercher", "marche-fermier", "Marche avec barre en position Zercher", n => { n.bras = bras2({ fk: { flex: 62, abd: 14 }, coude: 128, prono: 0, ...PRISE }); }, [BARRE_COUDES]); }
    // LOT 257 : marche valise à la barre (une barre tenue en son milieu, d'une main, le long du corps)
    V("marche-valise-barre", "marche-valise", "Marche valise avec une barre", () => {}, [{ type: "barre-olympique", main: "G" }]);
    V("marche-fermier-barres", "marche-fermier", "Marche du fermier avec deux barres", () => {}, [{ type: "barre-olympique", main: "G" }, { type: "barre-olympique", main: "D" }]);
  // LOT 260 : crunch debout à la poulie haute (corde tenue de chaque côté de la tête, on enroule le buste vers le bas)
  { const MAINS = bras2({ fk: { flex: 115, abd: 22 }, coude: 150, prono: 60, ...PRISE });   // poings près des tempes
    const P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 99 - pitch * 0.15, 0], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou), bras: copie(MAINS), jambes: copie(DEBOUT) });
    const haut = P(0, 4, 0, 0, 0), bas = P(0.4, 14, 26, 34, 14);
    E("crunch-poulie-debout", { nom: "Crunch debout à la poulie haute (corde)", duree: 3, reps: 15, affiche: 0.4, vue: "profil", recalageDe: "crunch-poulie-debout",
      camera: { cible: [0, 120, 20], dist: 470, el: 6 }, ombre: [0, 0, 70, 120],
      accessoires: [machine(PILE(0, 92)), { type: "cable", de: [0, 212, 86], main: "2", poignee: 14 }],
      muscles: { p: ["abdominaux"], s: ["obliques"] },
      tempo: [[0, "Debout face à la poulie, corde près des oreilles"], [0.4, "Enrouler le buste vers le bas · 1 s"], [0.5, "Remonter en 2 s"]],
      cles: [haut, bas, { ...copie(bas), t: 0.5 }, { ...copie(haut), t: 0.95 }] }); }
  // LOT 263 : rowing debout à la poulie (câble à hauteur de taille devant), puis le même à l'élastique
  { const P = (t, z, coude) => ({ t, racine: { p: [0, 97, 0], r: [6, 0, 0] }, colonne: col(0, 0, 0),
      bras: bras2({ ik: [14, 102, z], pole: [1, -0.2, -1], prono: -85, ...PRISE }), jambes: jambes2({ ik: [14, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) });
    const loin = P(0, 46), pres = P(0.4, 9);
    E("rowing-debout-devant-poulie", { nom: "Rowing debout à la poulie (câble devant à hauteur de taille)", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "rowing-debout-devant-poulie",
      camera: { cible: [0, 105, 30], dist: 470, el: 6 }, ombre: [0, 0, 70, 120], accessoires: [machine(PILE(0, 120)), { type: "cable", de: [0, 102, 114], main: "2", poignee: 30 }],
      muscles: { p: ["dorsaux"], s: ["biceps", "trapezes", "deltoides"] },
      tempo: [[0, "Debout, bras tendus vers la poulie"], [0.4, "Tirer les coudes en arrière, serrer les omoplates · 1 s"], [0.5, "Rendre en 2 s"]],
      cles: [loin, pres, { ...copie(pres), t: 0.5 }, { ...copie(loin), t: 0.95 }] }); }
  // LOT 267 : rowing aux sangles de suspension (TRX) — corps gainé incliné en arrière, pieds au sol, on tire la poitrine vers les poignées
  { const ANCRE = [0, 232, 34], D_ = Math.PI / 180;
    const P = (t, a, plie) => { const c = Math.cos(a * D_), sn = Math.sin(a * D_), bassin = [0, 8 + 92 * c, -92 * sn], ep = [0, 8 + 142 * c, -142 * sn];
      const v = ANCRE.map((x, i) => x - ep[i]), n = Math.hypot(...v), u = v.map(x => x / n), L = plie ? 20 : 56;
      const main = x => [x, ep[1] + u[1] * L, ep[2] + u[2] * L];
      return { t, racine: { p: bassin, r: [-a, 0, 0] }, colonne: col(0, 0, 0), bras: { G: { ik: main(16), pole: [1, -1, -0.5], prono: plie ? -85 : -80, ...PRISE }, D: { ik: main(-16), pole: [-1, -1, -0.5], prono: plie ? -85 : -80, ...PRISE } },
        jambes: jambes2({ ik: [12, 8, 0], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) }; };
    const SANGLE = c => ({ type: "cable", de: [c === "G" ? 6 : -6, ANCRE[1], ANCRE[2]], main: c, r: 1.3, couleur: 0xe8b13a, poignee: 10 });
    const bas = P(0, 38, false), haut = P(0.4, 26, true);
    E("rowing-sangles", { nom: "Rowing aux sangles de suspension", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "rowing-sangles",
      camera: { cible: [0, 115, -20], dist: 520, el: 6 }, ombre: [0, -30, 70, 160], accessoires: [SANGLE("G"), SANGLE("D")],
      muscles: { p: ["dorsaux"], s: ["biceps", "trapezes", "abdominaux"] },
      tempo: [[0, "Corps gainé, penché en arrière, bras tendus"], [0.4, "Tirer la poitrine vers les poignées · 1 s"], [0.5, "Redescendre en 2 s"]],
      cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }] }); }
  // LOT 268 : sangles de suspension — développé (penché en avant, sangles derrière) et curl (penché en arrière, mains vers le front)
  { const D_ = Math.PI / 180, SANGLE = (c, z) => ({ type: "cable", de: [c === "G" ? 6 : -6, 232, z], main: c, r: 1.3, couleur: 0xe8b13a, poignee: 10 });
    const corps = (a, avant) => { const c = Math.cos(a * D_), sn = Math.sin(a * D_), k = avant ? 1 : -1;
      return { bassin: [0, 8 + 92 * c, k * 92 * sn], ep: [0, 8 + 142 * c, k * 142 * sn], r: [k * a, 0, 0], c, sn, k }; };
    const base = (t, g, bras) => ({ t, racine: { p: g.bassin, r: g.r }, colonne: col(0, 0, 0), bras, jambes: jambes2({ ik: [12, 16, 0], pole: [0.2, 0, 1], pied: PIED_ORTEILS }) });
    // développé : bras perpendiculaires au corps, vers l'avant-bas ; poussée L 54, bas L 14 (mains au bord de la poitrine)
    const DEV = (t, a, L) => { const g = corps(a, true), d = [0, -g.sn, g.c], m = x => [x, g.ep[1] + d[1] * L, g.ep[2] + d[2] * L];
      return base(t, g, { G: { ik: m(20), pole: [1, 0.3, -0.6], ...PRISE }, D: { ik: m(-20), pole: [-1, 0.3, -0.6], ...PRISE } }); };
    const dHaut = DEV(0, 30, 54), dBas = DEV(0.45, 40, 14);
    E("developpe-sangles", { nom: "Développé aux sangles de suspension", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "developpe-sangles",
      camera: { cible: [0, 110, 20], dist: 520, el: 6 }, ombre: [0, 30, 70, 160], accessoires: [SANGLE("G", -30), SANGLE("D", -30)],
      muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux"] },
      tempo: [[0, "Penché en avant, bras tendus, corps gainé"], [0.45, "Descendre la poitrine entre les poignées · 2 s"], [0.55, "Pousser · 1 s"]],
      cles: [dHaut, dBas, { ...copie(dBas), t: 0.55 }, { ...copie(dHaut), t: 0.95 }] });
    // curl : penché en arrière, bras tendus vers l'ancre puis mains vers le front, coudes hauts et fixes
    const ANCRE = [0, 232, 34];
    const CURL = (t, a, plie) => { const g = corps(a, false), v = ANCRE.map((x, i) => x - g.ep[i]), n = Math.hypot(...v), u = v.map(x => x / n);
      const m = x => plie ? [x * 0.6, g.ep[1] + 16, g.ep[2] + 10] : [x, g.ep[1] + u[1] * 56, g.ep[2] + u[2] * 56];
      return { ...base(t, g, { G: { ik: m(16), pole: [0.6, 1, 0.4], prono: 60, ...PRISE }, D: { ik: m(-16), pole: [-0.6, 1, 0.4], prono: 60, ...PRISE } }), jambes: jambes2({ ik: [12, 8, 0], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) }; };
    const cBas = CURL(0, 34, false), cHaut = CURL(0.4, 24, true);
    E("curl-sangles", { nom: "Curl biceps aux sangles de suspension", duree: 3, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "curl-sangles",
      camera: { cible: [0, 115, -20], dist: 520, el: 6 }, ombre: [0, -30, 70, 160], accessoires: [SANGLE("G", 34), SANGLE("D", 34)],
      muscles: { p: ["biceps"], s: ["avant-bras", "abdominaux"] },
      tempo: [[0, "Penché en arrière, bras tendus, paumes vers le haut"], [0.4, "Plier les coudes, mains vers le front · 1 s"], [0.5, "Rendre en 2 s"]],
      cles: [cBas, cHaut, { ...copie(cHaut), t: 0.5 }, { ...copie(cBas), t: 0.95 }] });
    // LOT 269 : oiseau et Y (penché en arrière, bras tendus qui s'ouvrent), écarté (penché en avant)
    const TENDU = { coude: 6, ...PRISE };
    const ARR = (t, a, f) => { const g = corps(a, false), v = ANCRE.map((x, i) => x - g.ep[i]), n = Math.hypot(...v), u = v.map(x => x / n);
      const [G, D] = f(g, u); return { ...base(t, g, { G: { ik: G, pole: [1, -0.4, -0.2], ...TENDU }, D: { ik: D, pole: [-1, -0.4, -0.2], ...TENDU } }), jambes: jambes2({ ik: [12, 8, 0], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) }; };
    const joint = (g, u) => [[5, g.ep[1] + u[1] * 58, g.ep[2] + u[2] * 58], [-5, g.ep[1] + u[1] * 58, g.ep[2] + u[2] * 58]];
    const ouvert = (g) => [[62, g.ep[1] + 2, g.ep[2] + 12], [-62, g.ep[1] + 2, g.ep[2] + 12]];
    const enY = (g) => [[42, g.ep[1] + 46, g.ep[2] + 24], [-42, g.ep[1] + 46, g.ep[2] + 24]];
    for (const [id, nom, fin, musc] of [["oiseau-sangles", "Oiseau aux sangles de suspension", ouvert, { p: ["deltoides", "trapezes"], s: ["dorsaux"] }], ["y-sangles", "Élévation en Y aux sangles de suspension", enY, { p: ["deltoides", "trapezes"], s: ["dorsaux"] }]]) {
      const d = ARR(0, 32, joint), f = ARR(0.4, 22, fin);
      E(id, { nom, duree: 3, reps: 12, affiche: 0.4, vue: "3/4", recalageDe: id, camera: { cible: [0, 120, -20], dist: 540, el: 8 }, ombre: [0, -30, 80, 160],
        accessoires: [SANGLE("G", 34), SANGLE("D", 34)], muscles: musc,
        tempo: [[0, "Penché en arrière, bras tendus vers l'ancrage"], [0.4, "Ouvrir les bras, poitrine vers l'avant · 1 s"], [0.5, "Revenir en 2 s"]],
        cles: [d, f, { ...copie(f), t: 0.5 }, { ...copie(d), t: 0.95 }] }); }
    const AV = (t, a, x, L) => { const g = corps(a, true), dd = [0, -g.sn, g.c], m = s => [s * x, g.ep[1] + dd[1] * L, g.ep[2] + dd[2] * L];
      return base(t, g, { G: { ik: m(1), pole: [1, 0.5, -0.4], ...TENDU }, D: { ik: m(-1), pole: [-1, 0.5, -0.4], ...TENDU } }); };
    const eH = AV(0, 28, 10, 56), eB = AV(0.45, 38, 60, 22);
    E("ecarte-sangles", { nom: "Écarté aux sangles de suspension", duree: 3.5, reps: 10, affiche: 0.45, vue: "3/4", recalageDe: "ecarte-sangles",
      camera: { cible: [0, 110, 20], dist: 540, el: 8 }, ombre: [0, 30, 80, 160], accessoires: [SANGLE("G", -30), SANGLE("D", -30)],
      muscles: { p: ["pectoraux"], s: ["deltoides", "abdominaux"] },
      tempo: [[0, "Penché en avant, bras tendus devant"], [0.45, "Ouvrir les bras, la poitrine descend · 2 s"], [0.55, "Refermer · 1 s"]],
      cles: [eH, eB, { ...copie(eB), t: 0.55 }, { ...copie(eH), t: 0.95 }] });
    // LOT 273 : extension des triceps aux sangles — penché en avant, bras tendus devant et en haut, puis mains au front (coudes fixes)
    const TRI = (t, a, plie) => { const g = corps(a, true), d = [0, -g.sn, g.c], up = [0, g.c, g.sn];
      const dir = d.map((x, i) => x * 0.5 + up[i] * 0.87), m = s => plie ? [s * 8, g.ep[1] + up[1] * 24 + d[1] * 14, g.ep[2] + up[2] * 24 + d[2] * 14] : [s * 12, g.ep[1] + dir[1] * 58, g.ep[2] + dir[2] * 58];
      return base(t, g, { G: { ik: m(1), pole: [0.4, 1, 0.6], ...PRISE }, D: { ik: m(-1), pole: [-0.4, 1, 0.6], ...PRISE } }); };
    const tH = TRI(0, 26, false), tB = TRI(0.45, 36, true);
    E("extension-triceps-sangles", { nom: "Extension des triceps aux sangles de suspension", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "extension-triceps-sangles",
      camera: { cible: [0, 115, 20], dist: 520, el: 6 }, ombre: [0, 30, 70, 160], accessoires: [SANGLE("G", -30), SANGLE("D", -30)],
      muscles: { p: ["triceps"], s: ["abdominaux", "deltoides"] },
      tempo: [[0, "Penché en avant, bras tendus devant et en haut"], [0.45, "Plier les coudes, mains vers le front · 2 s"], [0.55, "Tendre les bras · 1 s"]],
      cles: [tH, tB, { ...copie(tB), t: 0.55 }, { ...copie(tH), t: 0.95 }] });
    // LOT 278 : rollout aux sangles — penché en avant, bras tendus qui passent de devant les hanches à au-dessus de la tête pendant que le corps s'allonge
    const ROLL = (t, a, w) => { const g = corps(a, true), d = [0, -g.sn, g.c], up = [0, g.c, g.sn], dir = d.map((x, i) => x * Math.cos(w * D_) + up[i] * Math.sin(w * D_));
      const m = s => [s * 14, g.ep[1] + dir[1] * 60, g.ep[2] + dir[2] * 60];
      return base(t, g, { G: { ik: m(1), pole: [1, -0.5, 0], ...TENDU }, D: { ik: m(-1), pole: [-1, -0.5, 0], ...TENDU } }); };
    const rD = ROLL(0, 18, -50), rF = ROLL(0.45, 42, 75);
    E("rollout-sangles", { nom: "Rollout aux sangles de suspension", duree: 3.5, reps: 10, affiche: 0.45, vue: "profil", recalageDe: "rollout-sangles",
      camera: { cible: [0, 110, 30], dist: 540, el: 6 }, ombre: [0, 30, 70, 180], accessoires: [SANGLE("G", -30), SANGLE("D", -30)],
      muscles: { p: ["abdominaux"], s: ["dorsaux", "deltoides"] },
      tempo: [[0, "Penché en avant, bras tendus devant les hanches"], [0.45, "Monter les bras au-dessus de la tête, le corps s'allonge · 2 s"], [0.55, "Revenir en serrant les abdos · 2 s"]],
      cles: [rD, rF, { ...copie(rF), t: 0.55 }, { ...copie(rD), t: 0.95 }] }); }
  // LOT 261 : mêmes crunchs avec un élastique accroché en hauteur (porte) au lieu de la poulie
  for (const [id, base, nom] of [["crunch-elastique-debout", "crunch-poulie-debout", "Crunch debout à l'élastique"], ["crunch-elastique-genoux", "crunch-poulie-genoux", "Crunch à genoux à l'élastique"],
    // LOT 262 : extension nuque un bras et curl bras à l'horizontale — élastique à la place du câble
    ["rowing-debout-devant-elastique", "rowing-debout-devant-poulie", "Rowing debout à l'élastique (accroché devant)"],
    ["extension-nuque-elastique-un-bras", "extension-nuque-poulie-un-bras", "Extension des triceps à la nuque, un bras, à l'élastique"], ["curl-haut-elastique", "curl-poulie-haute", "Curl biceps bras à l'horizontale à l'élastique"]]) {
    const b = EXERCICES[base];
    E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: b.accessoires.filter(a => a.type !== "machine" || a.main).map(a => a.type === "cable" ? { ...copie(a), r: 0.9, couleur: 0xd04a3a } : copie(a)) }); }
  // LOT 228 : disque de fonte tenu à deux mains (cylindre plat, face vers l'avant) — élévation frontale, curl, rowing penché
  const DISQUE = { type: "machine", pieces: [{ c: [17, 3], r: [90, 0, 0], m: "fonte" }, { c: [3, 4], r: [90, 0, 0], p: [0, 0, 0], m: "cadre" }], main: "2" };
  const serre = n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 15; };   // mains sur le bord du disque
  V("elevation-frontale-disque", "elevation-frontale-barre", "Élévation frontale avec un disque", serre, [DISQUE]);
  V("curl-disque", "curl-barre", "Curl biceps avec un disque", serre, [DISQUE]);
  V("rowing-disque", "rowing-barre", "Rowing buste penché avec un disque", n => { serre(n); for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[2] += 3; }, [DISQUE]);
  // LOT 229 : disque tenu au-dessus de la tête — marche sur place, fente arrière, fente avant
  for (const [id, base, nom] of [["marche-disque-tete", "marche-bras-tete", "Marche sur place, disque au-dessus de la tête"],
    ["fente-arriere-disque-tete", "fente-arriere-bras-haut", "Fente arrière, disque au-dessus de la tête"], ["fente-avant-disque-tete", "fente-avant-bras-haut", "Fente avant, disque au-dessus de la tête"]]) V(id, base, nom, serre, [DISQUE]);
  for (const id of ["fente-arriere-disque-tete", "fente-avant-disque-tete"]) { const c = EXERCICES[id].camera;   // le disque sortait du cadre
    EXERCICES[id].camera = { ...c, cible: [c.cible[0], c.cible[1] + 20, c.cible[2]], dist: c.dist + 70 }; }
  // LOT 231 : ballon lesté (boule de 12 cm de rayon) tenu à deux mains — rotation russe, wall ball (montré comme un thruster)
  const BALLE = { type: "machine", pieces: [{ s: 12, m: "cuir" }], main: "2" };
  const autourBalle = n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 13; };   // mains de chaque côté du ballon
  V("russian-twist-medecine", "russian-twist", "Rotation russe avec ballon lesté", n => { for (const c of ["G", "D"]) if (n.bras[c].fk) Object.assign(n.bras[c], { fk: { ...n.bras[c].fk, abd: -40 }, coude: 70, doigts: 30, phal: 30 }); }, [BALLE]);   // mains plus serrées, ouvertes sur le ballon
  V("wall-ball", "thruster-halteres", "Wall ball (squat puis lancer du ballon au-dessus de la tête)", autourBalle, [BALLE]);
  // LOT 232 : ballon lesté — fente avant bras tendus au-dessus de la tête, squat bûcheron, halo autour de la tête
  for (const [id, base, nom] of [["fente-avant-medecine-tete", "fente-avant-bras-haut", "Fente avant, ballon lesté au-dessus de la tête"],
    ["squat-bucheron-medecine", "squat-bucheron", "Squat bûcheron avec ballon lesté"], ["halo-medecine", "halo-kettlebell", "Ballon lesté autour de la tête"]]) V(id, base, nom, autourBalle, [BALLE]);
  { const c = EXERCICES["fente-avant-medecine-tete"].camera; EXERCICES["fente-avant-medecine-tete"].camera = { ...c, cible: [c.cible[0], c.cible[1] + 20, c.cible[2]], dist: c.dist + 70 }; }
  // LOT 258 : fentes charges au-dessus de la tête — barre (mains écartées) et deux haltères
  { const large = n => { for (const c of ["G", "D"]) { const b = n.bras[c]; if (b.ik) b.ik[0] = Math.sign(b.ik[0]) * 32; else if (b.fk) b.fk.abd = (b.fk.abd || 0) + 16; Object.assign(b, PRISE); } };
    const tenu = n => { for (const c of ["G", "D"]) Object.assign(n.bras[c], PRISE); };
    for (const [id, base, nom, f, acc] of [["fente-arriere-barre-tete", "fente-arriere-bras-haut", "Fente arrière, barre au-dessus de la tête", large, [{ type: "barre-olympique", main: "2" }]],
      ["fente-avant-halteres-tete", "fente-avant-bras-haut", "Fente avant, haltères au-dessus de la tête", tenu, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]]]) {
      V(id, base, nom, f, acc); const c = EXERCICES[id].camera; EXERCICES[id].camera = { ...c, cible: [c.cible[0], c.cible[1] + 20, c.cible[2]], dist: c.dist + 90 }; } }
  // LOT 259 : fente avant, une kettlebell tenue bras tendu au-dessus de la tête (boule derrière le poignet, comme au développé à un bras)
  { const kbDos = EXERCICES["developpe-kettlebell-un-bras"].accessoires.filter(a => a.main).map(copie);
    V("fente-avant-kettlebell-tete", "fente-avant-bras-haut", "Fente avant, kettlebell au-dessus de la tête (un bras)", n => { Object.assign(n.bras.G, PRISE); for (const c of ["G", "D"]) { const b = n.bras[c]; if (b.fk) b.fk.abd = (b.fk.abd || 0) + 22; else if (b.ik) b.ik[0] = Math.sign(b.ik[0]) * 34; } }, kbDos);   // bras écartés : la boule ne touche pas l'autre avant-bras
    const c = EXERCICES["fente-avant-kettlebell-tete"].camera; EXERCICES["fente-avant-kettlebell-tete"].camera = { ...c, cible: [c.cible[0], c.cible[1] + 20, c.cible[2]], dist: c.dist + 90 }; }
  // LOT 233 : leg curl sur swiss ball — épaules au sol, talons sur le ballon (rayon 30) qui roule vers les fesses
  { const R = 30, BALLON = { type: "machine", pieces: [{ s: R, m: "cuir" }], suit: ["chevilleG", "chevilleD"], decal: [0, -(R + 6), -3] };
    const P = (t, ang, z) => { const S = [13.5, -43], phi = -90 - ang, y = S[0] - 38 * Math.cos(phi * D) - 5 * Math.cos(phi * D), zz = S[1] - 43 * Math.sin(phi * D);
      return { t, racine: { p: [0, y, zz], r: [phi, 0, 0] }, colonne: col(0, 0, 10 + ang * 0.5), bras: bras2({ fk: { flex: -ang - 7, abd: 14 }, coude: 0, poignet: 0 }),
        jambes: jambes2({ ik: [12, 2 * R + 6, z], pole: [0.15, 1, 0] }) }; };
    E("leg-curl-ballon", { nom: "Leg curl sur swiss ball", duree: 3.5, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "leg-curl-ballon",
      camera: { cible: [0, 35, 20], dist: 340, el: 10 }, ombre: [0, 10, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }, BALLON],
      muscles: { p: ["ischios"], s: ["fessiers", "mollets", "abdominaux"] },
      tempo: [[0, "Bassin levé, jambes tendues, talons sur le ballon"], [0.4, "Ramener le ballon vers les fesses · 1 s"], [0.55, "Dérouler les jambes en 2 s"]],
      cles: [P(0, 18, 78), P(0.4, 46, 48), P(0.55, 46, 48), P(0.95, 18, 78)] }); }
  // LOT 234 : crunch sur swiss ball — bas du dos posé sur le ballon (fixe), pieds au sol, le buste s'enroule depuis l'extension
  { const R = 30, Y = 52, Z = 4;
    const P = (t, lomb, thorax, cou, flex) => ({ t, racine: { p: [0, Y, Z], r: [-80, 0, 0] }, colonne: col(lomb, thorax, cou),
      bras: bras2({ fk: { flex, abd: 10 }, coude: 8 }), jambes: jambes2({ ik: [16, 8, 52], pole: [0.15, 1, 0], pied: PIED_PLAT(6) }) });
    const bas = P(0, -14, -10, 0, 20), haut = P(0.4, 6, 30, 12, 45);
    E("crunch-ballon", { nom: "Crunch sur swiss ball", duree: 3, reps: 15, affiche: 0.4, vue: "profil", recalageDe: "crunch-ballon",
      camera: { cible: [0, 45, 0], dist: 330, el: 8 }, ombre: [0, 0, 70, 160],
      accessoires: [{ type: "machine", pieces: [{ s: R, p: [0, R, Z - 14], m: "cuir" }] }],
      muscles: { p: ["abdominaux"], s: ["obliques"] },
      tempo: [[0, "Dos posé sur le ballon, buste en extension"], [0.4, "Enrouler le haut du dos · 1 s"], [0.5, "Redescendre en 2 s"]],
      cles: [bas, haut, { ...copie(haut), t: 0.5 }, { ...copie(bas), t: 0.95 }] }); }
  // LOT 235 : pont des hanches, haut du dos sur le swiss ball (même mouvement que le hip thrust, sans barre, bras ouverts)
  { const b = EXERCICES["hip-thrust"], R = 26, BRAS = bras2({ fk: { flex: 10, abd: 55 }, coude: 10 });
    const sans = cl => cl && cl.map(k => ({ ...copie(k), bras: copie(BRAS) }));
    E("pont-hanches-ballon", { ...copie(b), nom: "Pont des hanches, dos sur le swiss ball", recalageDe: "hip-thrust",
      accessoires: [{ type: "machine", pieces: [{ s: R, p: [0, R, -60], m: "cuir" }] }], cles: sans(b.cles), clesFemme: sans(b.clesFemme),
      erreur: b.erreur && { ...copie(b.erreur), cles: sans(b.erreur.cles), clesFemme: sans(b.erreur.clesFemme) } });
    for (const o of [EXERCICES["pont-hanches-ballon"], EXERCICES["pont-hanches-ballon"].erreur]) if (o && !o.clesFemme) delete o.clesFemme; }
  // LOT 236 : extension du dos sur swiss ball — à plat ventre sur le ballon, pointes de pieds au sol derrière, le buste remonte dans l'alignement
  { const R = 30, P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 57, -4], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou),
      bras: bras2({ fk: { flex: 20, abd: 12 }, coude: 125, doigts: 30 }), jambes: jambes2({ ik: [14, 6, -88], pole: [0.1, -1, 0], pied: [0, 0, 0] }) });
    const bas = P(0, 70, 22, 18, 10), haut = P(0.4, 70, -8, -6, -8);
    E("extension-dos-ballon", { nom: "Extension du dos sur swiss ball", duree: 3.5, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "extension-dos-ballon",
      camera: { cible: [0, 50, -5], dist: 360, el: 8 }, ombre: [0, -20, 70, 200], accessoires: [{ type: "machine", pieces: [{ s: R, p: [0, R, 0], m: "cuir" }] }],
      muscles: { p: ["lombaires"], s: ["fessiers", "ischios"] },
      tempo: [[0, "Ventre sur le ballon, buste enroulé vers le sol"], [0.4, "Remonter jusqu'à l'alignement · 1 s"], [0.55, "Redescendre en 2 s"]],
      cles: [bas, haut, { ...copie(haut), t: 0.55 }, { ...copie(bas), t: 0.95 }] }); }
  // LOT 237 : genoux à la poitrine, tibias sur le swiss ball (pull-in) — appui sur les mains, le ballon roule sous les chevilles
  { const R = 30, BALLON = { type: "machine", pieces: [{ s: R, m: "cuir" }], suit: ["chevilleG", "chevilleD"], decal: [0, -(R + 5), 0] };
    const P = (t, y, pitch, lomb, zf) => ({ t, racine: { p: [0, y, 0], r: [pitch, 0, 0] }, colonne: col(lomb, 0, -10),
      bras: bras2({ ik: [20, 6, 50], pole: [0.3, 0, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [10, 2 * R + 6, zf], pole: [0.1, -1, 0.3] }) });
    E("pull-in-ballon", { nom: "Genoux à la poitrine sur swiss ball (pull-in)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "pull-in-ballon",
      camera: { cible: [0, 45, -10], dist: 380, el: 8 }, ombre: [0, -10, 70, 220], accessoires: [{ type: "tapis", p0: [0, 0, 10] }, BALLON],
      muscles: { p: ["abdominaux"], s: ["flechisseurs", "deltoides"] },
      tempo: [[0, "Planche bras tendus, tibias sur le ballon"], [0.45, "Ramener les genoux vers la poitrine · 1 s"], [0.55, "Repousser le ballon, corps gainé · 2 s"]],
      cles: [P(0, 59, 90, 0, -88), P(0.45, 82, 100, 30, -40), P(0.55, 82, 100, 30, -40), P(0.95, 59, 90, 0, -88)] }); }
  // LOT 238 : pompes avec swiss ball — pieds sur le ballon (déclinée) et mains sur le ballon (inclinée, mains rapprochées sur le dessus)
  { const balle = (R, p) => ({ type: "machine", pieces: [{ s: R, p, m: "cuir" }] });
    const sans = (id, acc) => { const e = EXERCICES[id]; e.accessoires = [...e.accessoires.filter(a => a.type !== "marche"), acc]; };
    V("pompe-declinee-ballon", "pompe-declinee", "Pompe déclinée, pieds sur le swiss ball", () => {}, []); sans("pompe-declinee-ballon", balle(30, [0, 30, -86]));
    V("pompe-mains-ballon", "pompe-inclinee", "Pompe mains sur le swiss ball", n => { for (const c of ["G", "D"]) n.bras[c] = { ...n.bras[c], ik: [Math.sign(n.bras[c].ik[0]) * 14, 51, 40] }; }, []);
    sans("pompe-mains-ballon", balle(26, [0, 26, 40])); }
  // LOT 239 : assis sur le swiss ball au lieu du banc (curl, curl marteau, développé épaules, élévations latérales)
  { const BALLE_ASSISE = { type: "machine", pieces: [{ s: 24, p: [0, 24, -4], m: "cuir" }] };
    for (const [id, base, nom] of [["curl-assis-ballon", "curl-assis", "Curl biceps assis sur swiss ball"], ["curl-assis-alterne-ballon", "curl-assis-alterne", "Curl alterné assis sur swiss ball"],
      ["developpe-epaules-ballon", "developpe-epaules-assis", "Développé épaules assis sur swiss ball"], ["elevations-laterales-ballon", "elevations-laterales-assis", "Élévations latérales assis sur swiss ball"]]) {
      const b = EXERCICES[base]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: [...b.accessoires.filter(a => a.type !== "banc"), BALLE_ASSISE] }); } }
  // LOT 240 : haut du dos sur le swiss ball au lieu du banc plat (bassin gainé à la même hauteur) — développé, écarté, pull-over aux haltères
  { const BALLE_DOS = { type: "machine", pieces: [{ s: 25, p: [0, 25, -38], m: "cuir" }] };
    for (const [id, base, nom] of [["developpe-ballon", "developpe-couche-halteres", "Développé couché aux haltères sur swiss ball"], ["ecarte-ballon", "ecarte-halteres", "Écarté aux haltères sur swiss ball"],
      ["pullover-ballon", "pullover-haltere", "Pull-over à l'haltère sur swiss ball"]]) {
      const b = EXERCICES[base]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: [...b.accessoires.filter(a => a.type !== "banc"), BALLE_DOS] }); } }
  // LOT 241 : mêmes échanges banc → swiss ball — kickback et extension nuque assis, développé à un bras le dos sur le ballon
  { const SUR = (id, base, nom, balle) => { const b = EXERCICES[base]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: [...b.accessoires.filter(a => a.type !== "banc"), balle] }); };
    SUR("kickback-ballon", "kickback-assis", "Kickback assis sur swiss ball", { type: "machine", pieces: [{ s: 24, p: [0, 24, -4], m: "cuir" }] });
    SUR("extension-nuque-ballon", "extension-nuque-assis", "Extension des triceps à la nuque, assis sur swiss ball", { type: "machine", pieces: [{ s: 24, p: [0, 24, -4], m: "cuir" }] });
    SUR("developpe-un-bras-ballon", "developpe-couche-un-bras", "Développé à un bras, dos sur swiss ball", { type: "machine", pieces: [{ s: 25, p: [0, 25, -38], m: "cuir" }] }); }
  // LOT 242 : hyperextension inversée sur swiss ball — ventre sur le ballon, mains au sol devant, les jambes tendues montent jusqu'à l'horizontale
  { const R = 30, P = (t, fy, fz) => ({ t, racine: { p: [0, 60, -6], r: [100, 0, 0] }, colonne: col(10, 6, -12),
      bras: bras2({ ik: [20, 4, 48], pole: [0.4, 0, -1], main: MAIN_SOL }), jambes: jambes2({ ik: [11, fy, fz], pole: [0.1, -1, 0], pied: PIED_ORTEILS }) });
    const bas = P(0, 15, -84), haut = P(0.4, 64, -96);
    E("hyper-inverse-ballon", { nom: "Hyperextension inversée sur swiss ball", duree: 3.5, reps: 12, affiche: 0.4, vue: "profil", recalageDe: "hyper-inverse-ballon",
      camera: { cible: [0, 45, -15], dist: 380, el: 8 }, ombre: [0, -15, 70, 220], accessoires: [{ type: "machine", pieces: [{ s: R, p: [0, R, 4], m: "cuir" }] }],
      muscles: { p: ["fessiers", "lombaires"], s: ["ischios"] },
      tempo: [[0, "Ventre sur le ballon, pointes de pieds au sol"], [0.4, "Monter les jambes tendues à l'horizontale · 1 s"], [0.55, "Redescendre en 2 s"]],
      cles: [bas, haut, { ...copie(haut), t: 0.55 }, { ...copie(bas), t: 0.95 }] }); }
  // LOT 243 : slam au ballon lesté — ballon au-dessus de la tête (haut du wall ball), puis on le frappe au sol en pliant les hanches (bas du soulevé roumain)
  { const wb = EXERCICES["wall-ball"], sr = EXERCICES["souleve-roumain-halteres"];
    const haut = copie(wb.cles.reduce((m, k) => (k.bras.G.ik && (!m.bras.G.ik || k.bras.G.ik[1] > m.bras.G.ik[1]) ? k : m), wb.cles[0]));
    const bas = copie(sr.cles.reduce((m, k) => (k.bras.G.ik && k.bras.G.ik[1] < m.bras.G.ik[1] ? k : m), sr.cles[0]));
    for (const k of [haut, bas]) for (const c of ["G", "D"]) if (k.bras[c].ik) k.bras[c].ik[0] = Math.sign(k.bras[c].ik[0]) * 13;
    const T = (k, t) => ({ ...copie(k), t });
    const devant = copie(haut); for (const c of ["G", "D"]) if (devant.bras[c].ik) devant.bras[c].ik = [devant.bras[c].ik[0], 150, 45];   // passage bras tendus devant : sinon le ballon traverse la tête
    E("slam-medecine", { nom: "Slam au ballon lesté", duree: 2, reps: 12, affiche: 0.02, vue: "3/4", recalageDe: "slam-medecine",
      camera: { cible: [0, 110, 0], dist: 520, el: 6 }, ombre: [0, 0, 70, 90], accessoires: [BALLE], muscles: { p: ["dorsaux", "abdominaux"], s: ["deltoides", "fessiers"] },
      tempo: [[0, "Ballon tendu au-dessus de la tête"], [0.35, "Le frapper au sol en pliant les hanches"], [0.6, "Le reprendre et remonter"]],
      cles: [T(haut, 0), T(devant, 0.15), T(bas, 0.35), T(bas, 0.55), T(devant, 0.75), T(haut, 0.95)] }); }
  // LOT 244 : disque tenu à deux mains qui tourne autour de la tête (halo)
  V("halo-disque", "halo-kettlebell", "Disque autour de la tête (halo)", serre, [DISQUE]);
  // LOT 245 : soulevé de terre sur une jambe avec charge — bras pendus à la verticale (flex = inclinaison du buste), kettlebell ou haltères
  { const pendus = n => { const f = (n.racine.r[0] || 0) + (n.colonne.lomb?.flex || 0) + (n.colonne.thorax?.flex || 0);
      n.bras = bras2({ fk: { flex: f, abd: 9 }, coude: 4, prono: -85, ...PRISE }); };
    V("souleve-une-jambe-kettlebell", "souleve-roumain-une-jambe", "Soulevé de terre sur une jambe, kettlebell à la main", pendus, [KB("G")]);
    V("souleve-une-jambe-halteres", "souleve-roumain-une-jambe", "Soulevé de terre sur une jambe aux haltères", pendus, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]); }
  // LOT 246 : soulevé roumain en appui décalé (pied droit reculé sur la pointe) — haltères, barre ; soulevé valise à une kettlebell
  { const decale = n => { const J = n.jambes.D; if (J.ik) n.jambes.D = { ...J, ik: [J.ik[0], J.ik[1] + 9, J.ik[2] - 30], pied: PIED_ORTEILS }; };
    V("souleve-decale-halteres", "souleve-roumain-halteres", "Soulevé roumain en appui décalé aux haltères", decale, [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]);
    V("souleve-decale-barre", "souleve-roumain-barre", "Soulevé roumain en appui décalé à la barre", decale, [{ type: "barre-olympique", main: "2" }]);
    V("souleve-valise-kettlebell", "souleve-terre-halteres", "Soulevé de terre valise (une kettlebell sur le côté)", n => { const b = n.bras.G; if (b.ik) b.ik[0] += 7; else if (b.fk) b.fk.abd = (b.fk.abd || 0) + 8; }, [KB("G")]); }   // kettlebell écartée de la jambe
  // LOT 247 : soulevé sumo + tirage menton (high pull) — kettlebell et barre : bas, debout, puis coudes hauts, mains sous le menton
  for (const [id, base, nom, x] of [["tirage-haut-sumo-kettlebell", "souleve-terre-sumo-kettlebell", "Soulevé sumo et tirage menton à la kettlebell", 6], ["tirage-haut-sumo-barre", "souleve-terre-sumo", "Soulevé sumo et tirage menton à la barre", 10]]) {
    const b = EXERCICES[base], y = k => k.racine.p[1];
    const bas = b.cles.reduce((m, k) => y(k) < y(m) ? k : m), debout = b.cles.reduce((m, k) => y(k) > y(m) ? k : m);
    const tire = copie(debout); for (const c of ["G", "D"]) tire.bras[c] = { ...tire.bras[c], fk: undefined, ik: [(c === "G" ? 1 : -1) * x, 146, x < 8 ? 24 : 14], pole: [c === "G" ? 1 : -1, 0.8, -0.3] };
    const T = (k, t) => ({ ...copie(k), t });
    E(id, { ...copie(b), nom, recalageDe: id, affiche: 0.5, erreur: undefined, tempo: [[0, "Hanches basses, dos plat"], [0.3, "Se redresser en poussant dans le sol"], [0.45, "Tirer, coudes hauts, jusqu'au menton"], [0.6, "Redescendre"]],
      muscles: { p: ["trapezes", "fessiers"], s: ["deltoides", "quadriceps", "ischios"] }, cles: [T(bas, 0), T(debout, 0.3), T(tire, 0.45), T(tire, 0.55), T(debout, 0.7), T(bas, 0.95)] }); }
    // LOT 271 : squat tenu aux sangles (bras tendus devant vers l'ancrage, qui aide à garder l'équilibre)
    { const tenu = n => { const [, y, z] = n.racine.p; for (const [c, x] of [["G", 16], ["D", -16]]) n.bras[c] = { ik: [x, y + 42, z + 50], pole: [Math.sign(x), -1, -0.3], coude: 8, ...PRISE }; };
      const S = (c, z) => ({ type: "cable", de: [c === "G" ? 6 : -6, 232, z], main: c, r: 1.3, couleur: 0xe8b13a, poignee: 10 });
      for (const [id, base, nom] of [["squat-sangles", "squat", "Squat tenu aux sangles de suspension"]])
        V(id, base, nom, tenu, [S("G", 110), S("D", 110)]); }
    // LOT 270 : leg curl aux sangles — même mouvement que sur le swiss ball, talons dans les sangles à 40 cm du sol (les sangles suivent les chevilles)
    { const b = EXERCICES["leg-curl-ballon"], bas = cl => cl.map(k => { const n = copie(k); for (const c of ["G", "D"]) n.jambes[c].ik[1] = 40; return n; });
      E("leg-curl-sangles", { ...copie(b), nom: "Leg curl aux sangles de suspension", recalageDe: "leg-curl-sangles",
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "cable", de: [8, 232, 64], suit: ["chevilleG"], r: 1.3, couleur: 0xe8b13a }, { type: "cable", de: [-8, 232, 64], suit: ["chevilleD"], r: 1.3, couleur: 0xe8b13a }],
        cles: bas(b.cles) }); }
    // LOT 275 : squat bulgare, pied arrière dans la sangle (au lieu de la chaise)
    { const b = EXERCICES["squat-bulgare"];
      E("squat-bulgare-sangle", { ...copie(b), nom: "Squat bulgare, pied arrière dans la sangle de suspension", recalageDe: b.recalageDe || "squat-bulgare",
        accessoires: [{ type: "cable", de: [-12, 232, -70], suit: ["chevilleD"], r: 1.3, couleur: 0xe8b13a }] }); }
    // LOT 276 : pont fessier, talons dans les sangles (pieds à 40 cm du sol)
    { const b = EXERCICES["pont-fessier"], haut = cl => cl && cl.map(k => { const n = copie(k); for (const c of ["G", "D"]) n.jambes[c] = { ...n.jambes[c], ik: [n.jambes[c].ik[0], 40, 64], pied: undefined }; return n; });
      E("pont-fessier-sangles", { ...copie(b), nom: "Pont fessier, talons dans les sangles de suspension", recalageDe: "pont-fessier-sangles",
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "cable", de: [10, 232, 72], suit: ["chevilleG"], r: 1.3, couleur: 0xe8b13a }, { type: "cable", de: [-10, 232, 72], suit: ["chevilleD"], r: 1.3, couleur: 0xe8b13a }],
        cles: haut(b.cles), clesFemme: haut(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: haut(b.erreur.cles), clesFemme: haut(b.erreur.clesFemme) } });
      for (const o of [EXERCICES["pont-fessier-sangles"], EXERCICES["pont-fessier-sangles"].erreur]) if (o && !o.clesFemme) delete o.clesFemme; }
    // LOT 282 : poussée de traîneau — marche sur place penché à 40°, mains sur les montants du traîneau posé devant
    { const b = EXERCICES["marche-fermier"], penche = cl => cl.map(k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] - 8, n.racine.p[2] - 6]; n.racine.r = [40, 0, 0];
        n.colonne = col(2, 4, -14); n.bras = { G: { ik: [22, 98, 56], pole: [1, -1, -0.5], ...PRISE }, D: { ik: [-22, 98, 56], pole: [-1, -1, -0.5], ...PRISE } }; return n; });
      const TRAINEAU = { type: "machine", pieces: [{ b: [64, 12, 90], p: [0, 6, 92], m: "fonte" }, { b: [5, 92, 5], p: [22, 52, 60], m: "acier" }, { b: [5, 92, 5], p: [-22, 52, 60], m: "acier" }, { c: [22, 6], r: [90, 0, 0], p: [0, 26, 100], m: "fonte" }] };
      E("poussee-traineau", { ...copie(b), nom: "Poussée de traîneau", recalageDe: "poussee-traineau", erreur: undefined, vue: "profil",
        camera: { cible: [0, 80, 30], dist: 520, el: 8 }, accessoires: [TRAINEAU], muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "pectoraux", "triceps"] },
        tempo: [[0, "Penché, bras tendus sur les montants"], [0.25, "Pousser avec une jambe, puis l'autre"], [0.5, "Pas courts et puissants"]], cles: penche(b.cles) }); }
    // LOT 283 : traîneau tiré à reculons — marche sur place penché en arrière, bras tendus vers les sangles reliées au traîneau devant
    { const b = EXERCICES["marche-fermier"], recule = cl => cl.map(k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] - 6, n.racine.p[2] + 4]; n.racine.r = [-12, 0, 0];
        n.colonne = col(0, 0, 4); n.bras = { G: { ik: [16, 92, 42], pole: [1, -1, -0.3], coude: 6, ...PRISE }, D: { ik: [-16, 92, 42], pole: [-1, -1, -0.3], coude: 6, ...PRISE } }; return n; });
      const SANGLE = (c) => ({ type: "cable", de: [c === "G" ? 12 : -12, 14, 130], main: c, r: 1.3, couleur: 0x333a44, poignee: 10 });
      const TRAINEAU = { type: "machine", pieces: [{ b: [64, 12, 80], p: [0, 6, 170], m: "fonte" }, { c: [22, 6], r: [90, 0, 0], p: [0, 26, 175], m: "fonte" }] };
      E("tirage-traineau", { ...copie(b), nom: "Traîneau tiré à reculons", recalageDe: "tirage-traineau", erreur: undefined, vue: "profil",
        camera: { cible: [0, 80, 60], dist: 600, el: 8 }, accessoires: [TRAINEAU, SANGLE("G"), SANGLE("D")], muscles: { p: ["quadriceps", "dorsaux"], s: ["biceps", "mollets", "abdominaux"] },
        tempo: [[0, "Penché en arrière, bras tendus, sangles tendues"], [0.25, "Reculer une jambe après l'autre"], [0.5, "Garder le dos droit"]], cles: recule(b.cles) }); }
    // LOT 284 : rowing et curl en tirant le traîneau (sangles reliées au traîneau posé devant, au lieu de la poulie)
    { const TRAIN = { type: "machine", pieces: [{ b: [64, 12, 80], p: [0, 6, 190], m: "fonte" }, { c: [22, 6], r: [90, 0, 0], p: [0, 26, 195], m: "fonte" }] };
      for (const [id, base, nom] of [["rowing-traineau", "rowing-debout-devant-poulie", "Rowing en tirant le traîneau"], ["curl-traineau", "curl-poulie", "Curl biceps en tirant le traîneau"],
        ["tirage-menton-traineau", "rowing-debout-poulie", "Tirage menton en tirant le traîneau"]]) {   // LOT 285 : tirage menton
        const b = EXERCICES[base], cab = b.accessoires.find(a => a.type === "cable");
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, camera: { ...b.camera, dist: (b.camera?.dist || 470) + 120 },
          accessoires: [TRAIN, { ...copie(cab), de: [0, 14, 150], r: 1.3, couleur: 0x333a44 }] }); } }
    // LOT 286 : développé landmine — barre fixée au sol devant (ancrage), son bout tenu à l'épaule puis poussé vers l'avant et le haut
    { const BARRE = main => ({ type: "cable", de: [0, 4, 160], main, r: 2.6, couleur: 0xb9c0c7 });
      const DISQUE_BOUT = { type: "machine", pieces: [{ c: [17, 4], r: [0, 0, 0], p: [0, 0, 0], m: "fonte" }], main: "G" };
      const P = (t, haut, deux) => { const m = haut ? [8, 176, 46] : [14, 142, 14];
        const G = { ik: m, pole: [1, -1, -0.4], ...PRISE }, D = deux ? { ik: [-m[0] + 4, m[1] - 2, m[2] - 2], pole: [-1, -1, -0.4], ...PRISE } : { fk: { flex: 4, abd: 8 }, coude: 8 };
        return { t, racine: { p: [0, 99, 0], r: [haut ? 6 : 2, 0, 0] }, colonne: col(0, 0, 0), bras: { G, D }, jambes: jambes2({ ik: [14, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) }; };
      for (const [id, nom, deux] of [["developpe-landmine-un-bras", "Développé landmine à un bras", false], ["developpe-landmine", "Développé landmine à deux mains", true]]) {
        const b = P(0, false, deux), h = P(0.4, true, deux);
        E(id, { nom, duree: 3, reps: 10, affiche: 0.4, vue: "3/4", recalageDe: id, camera: { cible: [0, 120, 50], dist: 520, el: 8 }, ombre: [0, 40, 80, 200],
          accessoires: [BARRE(deux ? "2" : "G")], muscles: { p: ["deltoides", "pectoraux"], s: ["triceps", "abdominaux"] },
          tempo: [[0, "Bout de la barre à l'épaule"], [0.4, "Pousser vers l'avant et le haut · 1 s"], [0.5, "Redescendre à l'épaule en 2 s"]],
          cles: [b, h, { ...copie(h), t: 0.5 }, { ...copie(b), t: 0.95 }] }); } }
    // LOT 287 : landmine — squat (bout de barre contre la poitrine) et soulevé de terre roumain (bout de barre devant les cuisses, mains serrées)
    { const BARRE2 = { type: "cable", de: [0, 4, 170], main: "2", r: 2.6, couleur: 0xb9c0c7 };
      const serre = n => { for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik[0] = Math.sign(n.bras[c].ik[0]) * 6; };
      V("squat-landmine", "goblet-squat", "Squat landmine (bout de barre contre la poitrine)", () => {}, [BARRE2]);
      V("souleve-roumain-landmine", "souleve-roumain-barre", "Soulevé de terre roumain landmine", serre, [BARRE2]);
      for (const id of ["squat-landmine", "souleve-roumain-landmine"]) { const c = EXERCICES[id].camera; EXERCICES[id].camera = { ...c, dist: (c?.dist || 470) + 100 }; EXERCICES[id].vue = "3/4"; } }
    // LOT 288 : landmine — rowing un bras buste penché et fente arrière (bout de barre contre la poitrine)
    { const BAR = main => ({ type: "cable", de: [0, 4, 170], main, r: 2.6, couleur: 0xb9c0c7 });
      for (const [id, base, nom, main] of [["rowing-landmine-un-bras", "rowing-un-bras-elastique", "Rowing landmine à un bras, buste penché", "G"], ["fente-arriere-landmine", "fente-arriere-goblet-kettlebell", "Fente arrière landmine (bout de barre contre la poitrine)", "2"]]) {
        const b = EXERCICES[base]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || base, vue: "3/4", camera: { ...b.camera, dist: (b.camera?.dist || 470) + 100 }, accessoires: [BAR(main)] }); } }
    // LOT 289 : landmine — soulevé de terre sur une jambe (une main) et thruster (squat puis poussée du bout de barre vers l'avant-haut)
    { const BAR = main => ({ type: "cable", de: [0, 4, 170], main, r: 2.6, couleur: 0xb9c0c7 });
      const b1 = EXERCICES["souleve-une-jambe-kettlebell"];
      E("souleve-une-jambe-landmine", { ...copie(b1), nom: "Soulevé de terre sur une jambe landmine", recalageDe: b1.recalageDe, vue: "3/4", camera: { ...b1.camera, dist: (b1.camera?.dist || 470) + 100 }, accessoires: [BAR("G")] });
      const sq = EXERCICES["squat-landmine"], y = k => k.racine.p[1];
      const bas = sq.cles.reduce((m, k) => y(k) < y(m) ? k : m), haut = copie(sq.cles.reduce((m, k) => y(k) > y(m) ? k : m));
      const pousse = copie(haut); for (const [c, x] of [["G", 5], ["D", -5]]) pousse.bras[c] = { ik: [x, 172, 44], pole: [Math.sign(x), -1, -0.4], ...PRISE };
      const T = (k, t) => ({ ...copie(k), t });
      E("thruster-landmine", { ...copie(sq), nom: "Thruster landmine", recalageDe: "thruster-landmine", erreur: undefined, affiche: 0.6, duree: 3,
        tempo: [[0, "Debout, bout de barre contre la poitrine"], [0.3, "Descendre en squat"], [0.6, "Remonter et pousser la barre vers l'avant-haut"]],
        muscles: { p: ["quadriceps", "deltoides"], s: ["fessiers", "triceps", "pectoraux"] }, cles: [T(haut, 0), T(bas, 0.3), T(haut, 0.5), T(pousse, 0.65), T(haut, 0.9)] }); }
    // LOT 291 : cordes ondulatoires — demi-squat, buste penché, les bras montent et descendent en alternance (deux cordes fixées loin devant)
    { const CORDE = c => ({ type: "cable", de: [c === "G" ? 14 : -14, 6, 320], main: c, r: 1.9, couleur: 0x2f3a46, poignee: 8 });
      const P = (t, hg, hd) => ({ t, racine: { p: [0, 84, -8], r: [22, 0, 0] }, colonne: col(0, 0, -16),
        bras: { G: { ik: [17, hg, 40], pole: [1, -1, -0.4], ...PRISE }, D: { ik: [-17, hd, 40], pole: [-1, -1, -0.4], ...PRISE } },
        jambes: jambes2({ ik: [17, 8, 8], pole: [0.3, 0, 1], pied: PIED_PLAT(6) }) });
      E("cordes-ondulatoires", { nom: "Cordes ondulatoires (battle ropes)", duree: 1.2, reps: 30, affiche: 0.25, vue: "3/4", recalageDe: "cordes-ondulatoires",
        camera: { cible: [0, 80, 60], dist: 560, el: 10 }, ombre: [0, 40, 80, 220], accessoires: [CORDE("G"), CORDE("D")],
        muscles: { p: ["deltoides", "abdominaux"], s: ["avant-bras", "quadriceps", "fessiers"] },
        tempo: [[0, "Demi-squat, buste penché, une corde dans chaque main"], [0.25, "Un bras monte pendant que l'autre descend"], [0.5, "Alterner vite, sans s'arrêter"]],
        cles: [P(0, 112, 84), P(0.25, 98, 98), P(0.5, 84, 112), P(0.75, 98, 98), P(0.98, 112, 84)] });
      // LOT 292 : variantes — « slam » (les deux bras montent au-dessus de la tête puis frappent vers le sol) et balayage de gauche à droite
      const Q = (t, y, ry, xg, xd, yh, zh) => ({ t, racine: { p: [0, y, -8], r: [ry, 0, 0] }, colonne: col(0, 0, -12),
        bras: { G: { ik: [xg, yh, zh], pole: [1, -1, -0.4], ...PRISE }, D: { ik: [xd, yh, zh], pole: [-1, -1, -0.4], ...PRISE } },
        jambes: jambes2({ ik: [17, 8, 8], pole: [0.3, 0, 1], pied: PIED_PLAT(6) }) });
      const base2 = { duree: 1.6, reps: 20, vue: "3/4", camera: { cible: [0, 90, 60], dist: 580, el: 10 }, ombre: [0, 40, 80, 220], accessoires: [CORDE("G"), CORDE("D")],
        muscles: { p: ["deltoides", "abdominaux"], s: ["dorsaux", "quadriceps", "fessiers"] } };
      E("cordes-slam", { ...base2, nom: "Cordes ondulatoires, frappe au sol (slam)", affiche: 0.2, recalageDe: "cordes-slam",
        tempo: [[0, "Monter les deux cordes au-dessus de la tête"], [0.45, "Frapper vers le sol en pliant les jambes"], [0.6, "Remonter aussitôt"]],
        cles: [Q(0, 92, 8, 14, -14, 96, 38), Q(0.2, 98, 2, 12, -12, 178, 26), Q(0.45, 80, 26, 15, -15, 64, 46), Q(0.95, 92, 8, 14, -14, 96, 38)] });
      E("cordes-cote", { ...base2, nom: "Cordes ondulatoires, de gauche à droite", affiche: 0.25, recalageDe: "cordes-cote", duree: 1.2,
        tempo: [[0, "Demi-squat, cordes tenues devant"], [0.25, "Balayer les deux bras d'un côté"], [0.75, "Puis de l'autre côté"]],
        cles: [Q(0, 84, 22, 17, -17, 96, 40), Q(0.25, 84, 22, 40, 6, 96, 38), Q(0.5, 84, 22, 17, -17, 96, 40), Q(0.75, 84, 22, -6, -40, 96, 38), Q(0.98, 84, 22, 17, -17, 96, 40)] }); }
    // LOT 293 : traction à la corde — mêmes positions que la traction à la barre, mains l'une au-dessus de l'autre sur une corde verticale
    { const b = EXERCICES["traction"], CORDE_V = { type: "machine", pieces: [{ c: [2.2, 300], p: [0, 150, 16], m: "cuir" }] };
      const corde = cl => cl.map(k => ({ ...copie(k), bras: { G: { ik: [3, 212, 14], pole: [1, -0.3, 0.6], ...PRISE }, D: { ik: [-3, 196, 14], pole: [-1, -0.3, 0.6], ...PRISE } } }));
      E("traction-corde", { ...copie(b), nom: "Traction à la corde", recalageDe: "traction-corde", accessoires: [CORDE_V], cles: corde(b.cles),
        ...(b.clesFemme ? { clesFemme: corde(b.clesFemme) } : {}), erreur: b.erreur && { ...copie(b.erreur), cles: corde(b.erreur.cles) } }); }
    // LOT 294 : masse sur un pneu — même trajectoire que le slam au ballon (au-dessus de la tête puis frappe vers le sol), masse tenue à deux mains, pneu posé devant
    { const b = EXERCICES["slam-medecine"];
      const MASSE = { type: "machine", pieces: [{ c: [1.6, 86], r: [0, 0, 90], p: [-24, 0, 0], m: "cuir" }, { b: [12, 11, 20], p: [-66, 0, 0], m: "fonte" }], main: "2" };
      const PNEU = { type: "machine", pieces: [{ c: [42, 24], p: [0, 12, 78], m: "cuir" }] };
      E("masse-pneu", { ...copie(b), nom: "Coups de masse sur un pneu", recalageDe: b.recalageDe || "slam-medecine", accessoires: [PNEU, MASSE], camera: { ...b.camera, dist: (b.camera?.dist || 520) + 60 },
        tempo: [[0, "Masse levée au-dessus de l'épaule"], [0.35, "Frapper le pneu en pliant les hanches"], [0.6, "Remonter la masse"]], muscles: { p: ["abdominaux", "dorsaux"], s: ["deltoides", "avant-bras", "fessiers"] } }); }
    // LOT 295 : bosu (dôme de 20 cm) — squat debout sur le dôme
    { const BOSU = (z) => ({ type: "machine", pieces: [{ c: [30, 4], p: [0, 2, z], m: "fonte" }, { c: [27, 10], p: [0, 9, z], m: "cuir" }, { c: [18, 6], p: [0, 16, z], m: "cuir" }] });   // dôme en marches (pas de demi-sphère)
      const hausse = (cl, f) => cl && cl.map(k => { const n = copie(k); f(n); return n; });
      const sq = EXERCICES["squat"], H = 19;
      const surDome = n => { n.racine.p[1] += H; for (const c of ["G", "D"]) if (n.jambes[c].ik) n.jambes[c].ik[1] += H; };
      E("squat-bosu", { ...copie(sq), nom: "Squat debout sur un bosu", recalageDe: "squat-bosu", accessoires: [BOSU(4)], cles: hausse(sq.cles, surDome),
        ...(sq.clesFemme ? { clesFemme: hausse(sq.clesFemme, surDome) } : {}), erreur: sq.erreur && { ...copie(sq.erreur), cles: hausse(sq.erreur.cles, surDome), ...(sq.erreur.clesFemme ? { clesFemme: hausse(sq.erreur.clesFemme, surDome) } : {}) } });
 }
    // LOT 296 : sac de sable (boudin tenu à deux mains) — marche et soulevé roumain
    { const SAC = { type: "machine", pieces: [{ c: [7, 50], r: [0, 0, 90], p: [0, -6, 0], m: "cuir" }], main: "2" };   // boudin fin, un peu sous les poings (poignées)
      for (const [id, base, nom] of [["marche-sac", "marche-goblet", "Marche avec un sac de sable serré contre la poitrine"], ["souleve-roumain-sac", "souleve-roumain-barre", "Soulevé de terre roumain au sac de sable"]]) V(id, base, nom, () => {}, [SAC]); }
    // LOT 297 : roue abdominale à genoux — la roue roule vers l'avant pendant que le corps s'allonge, puis revient sous les épaules
    { const ROUE = { type: "machine", pieces: [{ c: [10, 7], r: [0, 0, 90], m: "cuir" }, { c: [1.2, 34], r: [0, 0, 90], m: "acier" }], main: "2" };
      const P = (t, y, z, pitch, zm) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(8, 6, -10),
        bras: { G: { ik: [9, 11, zm], pole: [1, 0, -1], coude: 4, ...PRISE }, D: { ik: [-9, 11, zm], pole: [-1, 0, -1], coude: 4, ...PRISE } },
        jambes: jambes2({ ik: [11, 9, -44], pole: [0.1, -1, 0.2], pied: [0, 0, 0] }) });
      const debut = P(0, 54, 0, 40, 46), loin = P(0.45, 45, 20, 74, 104);
      E("roue-abdos", { nom: "Roue abdominale (à genoux)", duree: 3.5, reps: 10, affiche: 0.45, vue: "profil", recalageDe: "roue-abdos",
        camera: { cible: [0, 40, 30], dist: 420, el: 8 }, ombre: [0, 20, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 20] }, ROUE],
        muscles: { p: ["abdominaux"], s: ["dorsaux", "deltoides", "triceps"] },
        tempo: [[0, "À genoux, mains sur la roue sous les épaules"], [0.45, "Rouler vers l'avant, dos gainé · 2 s"], [0.55, "Revenir en serrant les abdos · 2 s"]],
        cles: [debut, loin, { ...copie(loin), t: 0.55 }, { ...copie(debut), t: 0.95 }] }); }
    // LOT 298 : vélo d'appartement — assis sur la selle, mains sur le guidon, les pieds tournent sur les pédales (en opposition)
    { const C = [0, 34, 26], R = 17, pied = a => [C[1] + R * Math.cos(a * D), C[2] + R * Math.sin(a * D)];
      const P = (t, a) => { const g = pied(a), d = pied(a + 180);
        return { t, racine: { p: [0, 103, -4], r: [24, 0, 0] }, colonne: col(4, 6, -12),
          bras: { G: { ik: [20, 112, 52], pole: [1, -1, -0.3], ...PRISE }, D: { ik: [-20, 112, 52], pole: [-1, -1, -0.3], ...PRISE } },
          jambes: { G: { ik: [12, g[0], g[1]], pole: [0.2, 0.2, 1], pied: PIED_PLAT(4) }, D: { ik: [-12, d[0], d[1]], pole: [-0.2, 0.2, 1], pied: PIED_PLAT(4) } } }; };
      const VELO = { type: "machine", pieces: [{ b: [20, 6, 30], p: [0, 92, -6], m: "cuir" }, { b: [5, 60, 5], p: [0, 62, -4], m: "cadre" }, { b: [5, 5, 60], p: [0, 34, 20], m: "cadre" },
        { b: [5, 80, 5], p: [0, 74, 48], m: "cadre" }, { b: [48, 4, 4], p: [0, 112, 52], m: "acier" }, { c: [20, 6], r: [0, 0, 90], p: [0, 34, 26], m: "fonte" }, { b: [60, 4, 70], p: [0, 2, 20], m: "cadre" }] };
      E("velo-appartement", { nom: "Vélo d'appartement", duree: 1.4, reps: 30, affiche: 0.25, vue: "profil", recalageDe: "velo-appartement",
        camera: { cible: [0, 80, 20], dist: 480, el: 6 }, ombre: [0, 20, 70, 140], accessoires: [VELO], muscles: { p: ["quadriceps", "mollets"], s: ["fessiers", "ischios"] },
        tempo: [[0, "Assis, dos droit, mains sur le guidon"], [0.25, "Pousser la pédale vers l'avant puis vers le bas"], [0.5, "Les jambes tournent en continu"]],
        cles: [P(0, 0), P(0.25, 90), P(0.5, 180), P(0.75, 270), P(0.98, 360)] }); }
    // LOT 299 : vélo elliptique — debout sur les pédales qui décrivent une ellipse, mains sur les poignées qui vont et viennent en opposition
    { const pied = a => [26 + 9 * Math.sin(a * D), 6 + 24 * Math.cos(a * D)];
      const P = (t, a) => { const g = pied(a), d = pied(a + 180), mg = 44 - 12 * Math.cos(a * D), md = 44 + 12 * Math.cos(a * D);
        return { t, racine: { p: [0, 112, -2], r: [6, 0, 0] }, colonne: col(0, 2, -6),
          bras: { G: { ik: [22, 126, mg], pole: [1, -1, -0.5], ...PRISE }, D: { ik: [-22, 126, md], pole: [-1, -1, -0.5], ...PRISE } },
          jambes: { G: { ik: [12, g[0], g[1]], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: { ik: [-12, d[0], d[1]], pole: [-0.2, 0, 1], pied: PIED_PLAT(6) } } }; };
      const ELL = { type: "machine", pieces: [{ b: [56, 6, 120], p: [0, 3, 6], m: "cadre" }, { b: [10, 110, 10], p: [0, 58, 70], m: "cadre" }, { c: [22, 10], r: [0, 0, 90], p: [0, 30, 70], m: "fonte" },
        { b: [4, 70, 4], p: [22, 92, 52], m: "acier" }, { b: [4, 70, 4], p: [-22, 92, 52], m: "acier" }] };
      E("velo-elliptique", { nom: "Vélo elliptique", duree: 1.6, reps: 30, affiche: 0.25, vue: "profil", recalageDe: "velo-elliptique",
        camera: { cible: [0, 95, 20], dist: 520, el: 6 }, ombre: [0, 10, 70, 150], accessoires: [ELL], muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios", "dorsaux"] },
        tempo: [[0, "Debout sur les pédales, mains sur les poignées"], [0.25, "Les jambes décrivent une ellipse"], [0.5, "Les bras poussent et tirent en opposition"]],
        cles: [P(0, 0), P(0.25, 90), P(0.5, 180), P(0.75, 270), P(0.98, 360)] }); }
    // LOT 300 : course sur tapis roulant — la course sur place, montée de 8 cm sur la bande du tapis
    { const b = EXERCICES["course"], H = 8, monte = cl => cl && cl.map(k => { const n = copie(k); n.racine.p[1] += H; for (const c of ["G", "D"]) if (n.jambes[c].ik) n.jambes[c].ik[1] += H; return n; });
      const TAPIS = { type: "machine", pieces: [{ b: [64, 8, 170], p: [0, 4, 10], m: "fonte" }, { b: [4, 110, 4], p: [30, 60, 88], m: "cadre" }, { b: [4, 110, 4], p: [-30, 60, 88], m: "cadre" },
        { b: [66, 18, 10], p: [0, 118, 90], m: "cadre" }] };
      E("course-tapis", { ...copie(b), nom: "Course sur tapis roulant", recalageDe: b.recalageDe || "course", accessoires: [TAPIS], cles: monte(b.cles),
        ...(b.clesFemme ? { clesFemme: monte(b.clesFemme) } : {}), erreur: b.erreur && { ...copie(b.erreur), cles: monte(b.erreur.cles) } }); }
    // LOT 301 : rameur (ergomètre) — attaque genoux pliés bras tendus, poussée des jambes, buste en arrière, poignée tirée sous les côtes
    { const P = (t, z, pitch, mains) => ({ t, racine: { p: [0, 36, z], r: [pitch, 0, 0] }, colonne: col(0, 0, -6),
        bras: { G: { ik: [11, ...mains], pole: [1, -1, -0.6], ...PRISE }, D: { ik: [-11, ...mains], pole: [-1, -1, -0.6], ...PRISE } },
        jambes: jambes2({ ik: [11, 24, 96], pole: [0.2, 1, 0.3], pied: [ -20, 0, 0] }) });
      const attaque = P(0, 36, 22, [62, 78]), fin = P(0.4, -14, -18, [68, 14]), milieu = P(0.25, 6, -6, [66, 66]);
      const RAMEUR = { type: "machine", pieces: [{ b: [16, 6, 190], p: [0, 18, 20], m: "cadre" }, { b: [34, 30, 6], p: [0, 22, 104], m: "cadre" }, { c: [24, 12], r: [0, 0, 90], p: [0, 40, 128], m: "fonte" }] };
      const SIEGE = { type: "machine", pieces: [{ b: [30, 6, 26], m: "cuir" }], suit: ["bassin"], decal: [0, -13, 0] };   // le siège glisse avec le bassin
      E("rameur", { nom: "Rameur (ergomètre)", duree: 2.5, reps: 20, affiche: 0.4, vue: "profil", recalageDe: "rameur",
        camera: { cible: [0, 50, 40], dist: 520, el: 8 }, ombre: [0, 30, 70, 220], accessoires: [RAMEUR, SIEGE, { type: "cable", de: [0, 42, 120], main: "2", poignee: 34 }],
        muscles: { p: ["dorsaux", "quadriceps"], s: ["biceps", "fessiers", "ischios", "lombaires"] },
        tempo: [[0, "Attaque : genoux pliés, bras tendus"], [0.25, "Pousser avec les jambes"], [0.4, "Buste en arrière, tirer la poignée sous les côtes"], [0.7, "Revenir : bras, buste, puis jambes"]],
        cles: [attaque, milieu, fin, { ...copie(fin), t: 0.5 }, { ...copie(milieu), t: 0.75 }, { ...copie(attaque), t: 0.98 }] }); }
    // LOT 302 : ergomètre de ski (poignées tirées du haut vers les hanches en pliant les hanches) et vélo à bras (manivelles tournées à hauteur des épaules, assis)
    { const SKI = { type: "machine", pieces: [{ b: [12, 210, 12], p: [0, 105, 84], m: "cadre" }, { b: [50, 6, 20], p: [0, 206, 80], m: "cadre" }, { b: [60, 4, 90], p: [0, 2, 20], m: "cadre" }] };
      const CAB = c => ({ type: "cable", de: [c === "G" ? 18 : -18, 204, 76], main: c, poignee: 10 });
      const S = (t, y, pitch, m) => ({ t, racine: { p: [0, y, -2], r: [pitch, 0, 0] }, colonne: col(pitch > 20 ? 10 : 0, 0, -10),
        bras: { G: { ik: [18, ...m], pole: [1, -0.5, -0.5], ...PRISE }, D: { ik: [-18, ...m], pole: [-1, -0.5, -0.5], ...PRISE } }, jambes: jambes2({ ik: [14, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }) });
      const haut = S(0, 99, 4, [176, 38]), bas = S(0.4, 90, 38, [86, 4]);
      E("ergometre-ski", { nom: "Ergomètre de ski", duree: 2, reps: 20, affiche: 0.4, vue: "profil", recalageDe: "ergometre-ski", camera: { cible: [0, 110, 30], dist: 560, el: 6 }, ombre: [0, 20, 70, 140],
        accessoires: [SKI, CAB("G"), CAB("D")], muscles: { p: ["dorsaux", "triceps"], s: ["abdominaux", "fessiers", "deltoides"] },
        tempo: [[0, "Debout, bras levés, poignées en main"], [0.4, "Tirer vers les hanches en pliant les hanches et les genoux"], [0.6, "Remonter, bras tendus vers le haut"]],
        cles: [haut, bas, { ...copie(bas), t: 0.5 }, { ...copie(haut), t: 0.95 }] });
      const C = [0, 122, 48], R = 14, mv = (a, s) => [s * 20, C[1] + R * Math.cos(a * D), C[2] + R * Math.sin(a * D)];
      const B = (t, a) => ({ t, racine: { p: [0, 58, -4], r: [-6, 0, 0] }, colonne: col(0, 0, -6),
        bras: { G: { ik: mv(a, 1), pole: [1, -1, -0.5], ...PRISE }, D: { ik: mv(a + 180, -1), pole: [-1, -1, -0.5], ...PRISE } }, jambes: jambes2({ ik: [16, 8, 40], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }) });
      const MANIV = { type: "machine", pieces: [{ b: [36, 6, 36], p: [0, 50, -6], m: "cuir" }, { b: [6, 50, 6], p: [0, 25, -6], m: "cadre" }, { b: [8, 120, 8], p: [0, 62, 62], m: "cadre" }, { c: [10, 8], r: [0, 0, 90], p: [0, 122, 56], m: "fonte" }] };
      E("velo-bras", { nom: "Vélo à bras (manivelles)", duree: 1.6, reps: 30, affiche: 0.25, vue: "profil", recalageDe: "velo-bras", camera: { cible: [0, 90, 20], dist: 480, el: 6 }, ombre: [0, 10, 70, 120],
        accessoires: [MANIV], muscles: { p: ["deltoides"], s: ["biceps", "triceps", "pectoraux"] },
        tempo: [[0, "Assis, mains sur les manivelles"], [0.25, "Tourner en continu, bras en opposition"], [0.5, "Garder le dos droit"]],
        cles: [B(0, 0), B(0.25, 90), B(0.5, 180), B(0.75, 270), B(0.98, 360)] }); }
    // LOT 323 : rowing debout au montant (porte, poteau) — pieds près du poteau, corps penché en arrière bras tendus, on se tire vers les mains
    { const R = (t, z, y, pitch, lomb) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(lomb, 0, -4),
        bras: { G: { ik: [6, 112, 30], pole: [1, -1, -0.3], ...PRISE }, D: { ik: [-6, 112, 30], pole: [-1, -1, -0.3], ...PRISE } },
        jambes: jambes2({ ik: [11, 8, 14], pole: [0.1, 0, 1], pied: PIED_PLAT(14) }) });
      const loin = R(0, -16, 90, -22, 0), pres = R(0.45, -2, 95, -6, 0);
      const POTEAU = { type: "machine", pieces: [{ c: [3, 220], p: [0, 110, 34], m: "cadre" }] };
      E("rowing-poteau", { nom: "Rowing debout au poteau (poids du corps)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "rowing-poteau",
        camera: { cible: [0, 100, 0], dist: 470, el: 6 }, ombre: [0, 0, 70, 110], accessoires: [POTEAU],
        muscles: { p: ["dorsaux", "trapezes"], s: ["biceps", "deltoides"] },
        tempo: [[0, "Pieds près du poteau, corps penché en arrière, bras tendus"], [0.45, "Se tirer vers les mains, omoplates serrées"], [0.6, "Redescendre lentement"]],
        cles: [loin, pres, { ...copie(pres), t: 0.55 }, { ...copie(loin), t: 0.95 }] }); }
    // LOT 324 : rouleau de massage sous le haut du dos — même géométrie que le pont fessier, épaules relevées de 14 cm sur le rouleau, le corps roule d'avant en arrière
    { const pieds = jambes2({ ik: [15, 8, 50], pole: [0.15, 1, 0], pied: PIED_PLAT(0) });
      const P = (t, ang, sz) => { const S = [27.5, -43 + sz], phi = -90 - ang;
        const y = S[0] - 43 * Math.cos(phi * D), z = S[1] - 43 * Math.sin(phi * D);
        return { t, racine: { p: [0, y, z], r: [phi, 0, 0] }, colonne: col(0, 0, 20), bras: bras2({ fk: { flex: 70, abd: 12 }, coude: 125, poignet: 0 }), jambes: copie(pieds) }; };
      const ROULEAU = { type: "machine", pieces: [{ c: [7, 44], r: [0, 0, 90], p: [0, 7, -43], m: "cuir" }] };
      E("rouleau-dos", { nom: "Rouleau de massage sous le haut du dos", duree: 3, reps: 10, affiche: 0.25, vue: "profil", recalageDe: "rouleau-dos",
        camera: { cible: [0, 25, 5], dist: 320, el: 10 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 0] }, ROULEAU],
        muscles: { p: ["lombaires", "trapezes"], s: ["dorsaux"] },
        tempo: [[0, "Rouleau sous les omoplates, bras croisés sur la poitrine, fesses levées"], [0.5, "Rouler doucement vers le milieu du dos, puis revenir"]],
        cles: [P(0, 18, 0), P(0.5, 26, 8), P(0.98, 18, 0)] }); }
    // LOT 325 : rouleau de massage sous les quadriceps — appui sur les avant-bras, cuisses sur le rouleau, le corps glisse des hanches aux genoux
    { const ZR = -40, mainsZ = appui(33, 23, 43, 28, ZR).zs + 23;
      const P = (t, L) => { const a = appui(33, 23, 43, L, ZR);
        return { t, racine: { p: [0, a.y, a.z], r: [a.pitch, 0, 0] }, colonne: col(0, 0, -10),
          bras: bras2({ ik: [15, 4, mainsZ], pole: [0.1, -1, -0.4], main: MAIN_SOL }), jambes: { G: { fk: { flex: -11, abd: 3 }, genou: 0, cheville: 35 }, D: { fk: { flex: -11, abd: 3 }, genou: 0, cheville: 35 } } }; };
      const ROULEAU = { type: "machine", pieces: [{ c: [7, 44], r: [0, 0, 90], p: [0, 7, ZR], m: "cuir" }] };
      E("rouleau-quadriceps", { nom: "Rouleau de massage sous les quadriceps", duree: 3, reps: 10, affiche: 0.5, vue: "profil", recalageDe: "rouleau-quadriceps",
        camera: { cible: [0, 25, 0], dist: 320, el: 10 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }, ROULEAU],
        muscles: { p: ["quadriceps"], s: ["flechisseurs"] },
        tempo: [[0, "En appui sur les avant-bras, rouleau sous le haut des cuisses"], [0.5, "Rouler jusqu'au-dessus des genoux, puis revenir"]],
        cles: [P(0, 12), P(0.5, 38), P(0.98, 12)] }); }
    // LOT 326 : rouleau de massage sous les fessiers — assis sur le rouleau, mains au sol derrière, pieds à plat, le bassin roule d'avant en arrière
    { const P = (t, z) => ({ t, racine: { p: [0, 27, z], r: [-22, 0, 0] }, colonne: col(0, 6, 4),
        bras: bras2({ ik: [20, 9, -34], pole: [0.3, 0, -1] }), jambes: jambes2({ ik: [13, 8, 46], pole: [0.15, 1, 0.2], pied: PIED_PLAT(6) }) });
      const ROULEAU = { type: "machine", pieces: [{ c: [7, 44], r: [0, 0, 90], p: [0, 7, 0], m: "cuir" }] };
      E("rouleau-fessiers", { nom: "Rouleau de massage sous les fessiers", duree: 3, reps: 10, affiche: 0.25, vue: "profil", recalageDe: "rouleau-fessiers",
        camera: { cible: [0, 30, 10], dist: 320, el: 10 }, ombre: [0, 0, 70, 160], accessoires: [{ type: "tapis", p0: [0, 0, 0] }, ROULEAU],
        muscles: { p: ["fessiers"], s: ["ischios"] },
        tempo: [[0, "Assis sur le rouleau, mains au sol derrière, pieds à plat"], [0.5, "Rouler doucement d'avant en arrière sous les fessiers"]],
        cles: [P(0, -4), P(0.5, 5), P(0.98, -4)] }); }
    // LOT 327 : rouleau de massage sous les mollets — assis, mains au sol derrière, bassin décollé, mollets sur le rouleau, le corps avance et recule
    { const P = (t, z) => ({ t, racine: { p: [0, 24, z], r: [-30, 0, 0] }, colonne: col(0, 8, 6),
        bras: bras2({ ik: [20, 21, -26], pole: [0.3, 0, -1] }), jambes: jambes2({ ik: [11, 15, z + 86], pole: [0, 1, 0], pied: [20, 0, 0] }) });
      const ROULEAU = { type: "machine", pieces: [{ c: [7, 44], r: [0, 0, 90], p: [0, 7, 62], m: "cuir" }] };
      E("rouleau-mollets", { nom: "Rouleau de massage sous les mollets", duree: 3, reps: 10, affiche: 0.25, vue: "profil", recalageDe: "rouleau-mollets",
        camera: { cible: [0, 25, 30], dist: 340, el: 10 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 20] }, ROULEAU],
        muscles: { p: ["mollets"], s: [] },
        tempo: [[0, "Assis, mains derrière, bassin décollé, mollets sur le rouleau"], [0.5, "Avancer et reculer pour masser du genou à la cheville"]],
        cles: [P(0, -6), P(0.5, 12), P(0.98, -6)] }); }
    // LOT 328 : glissements au mur — dos contre le mur, bras en W (coudes pliés), on glisse les mains vers le haut en Y en gardant les avant-bras au mur
    { const P = (t, mx, my, ex) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, -4),
        bras: { G: { ik: [mx, my, -6], pole: [1, -ex, -0.3] }, D: { ik: [-mx, my, -6], pole: [-1, -ex, -0.3] } }, jambes: copie(DEBOUT) });
      const MUR = { type: "machine", pieces: [{ b: [140, 230, 4], p: [0, 115, -19], m: "cadre" }] };
      E("glissement-mur", { nom: "Glissements des bras au mur (W vers Y)", duree: 3, reps: 10, affiche: 0, vue: "face", recalageDe: "glissement-mur",
        camera: { cible: [0, 130, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 70], accessoires: [MUR],
        muscles: { p: ["trapezes", "deltoides"], s: ["dorsaux"] },
        tempo: [[0, "Dos, tête et bras contre le mur, coudes pliés en W"], [0.45, "Glisser les mains vers le haut en Y sans décoller les bras"], [0.6, "Redescendre en W"]],
        cles: [P(0, 34, 152, 0.3), P(0.45, 30, 198, 1), P(0.55, 30, 198, 1), P(0.95, 34, 152, 0.3)] }); }
    // LOT 329 : extension du genou assis (sans machine) — assis au bord d'un siège, on tend une jambe devant soi puis on la repose
    { const P = (t, genou) => ({ t, racine: { p: [0, 51, -4], r: [-4, 0, 0] }, colonne: col(0, 0, -6),
        bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: { G: { fk: { flex: 88, abd: 4 }, genou, cheville: genou < 30 ? -10 : 0 }, D: { ik: [-13, 8, 38], pole: [-0.15, 1, 0.2], pied: PIED_PLAT(-6) } } });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("extension-genou-assis", { nom: "Extension du genou assis (sans machine)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "extension-genou-assis",
        camera: { cible: [0, 55, 15], dist: 400, el: 6 }, ombre: [0, 0, 70, 110], accessoires: [SIEGE],
        muscles: { p: ["quadriceps"], s: [] },
        tempo: [[0, "Assis au bord du siège, mains sur les côtés"], [0.45, "Tendre la jambe devant soi, contracter la cuisse · 1 s"], [0.6, "Reposer le pied lentement"]],
        cles: [P(0, 92), P(0.45, 4), P(0.55, 4), P(0.95, 92)] }); }
    // LOT 330 : relevés des pointes de pieds (tibial antérieur) — dos appuyé au mur, pieds avancés, on relève les orteils en gardant les talons au sol
    { const P = (t, a) => ({ t, racine: { p: [0, 95, -6], r: [-6, 0, 0] }, colonne: col(0, 0, 0), bras: copie(BRAS_BAS),
        jambes: jambes2({ ik: [11, 9, 22], pole: [0.1, 0, 1], pied: [a, 0, 0] }) });
      const MUR = { type: "machine", pieces: [{ b: [140, 230, 4], p: [0, 115, -23], m: "cadre" }] };
      E("releve-tibial", { nom: "Relevés des pointes de pieds au mur (tibial antérieur)", duree: 2, reps: 15, affiche: 0.45, vue: "profil", recalageDe: "releve-tibial",
        camera: { cible: [0, 40, 10], dist: 380, el: 4 }, ombre: [0, 0, 70, 80], accessoires: [MUR],
        muscles: { p: ["tibial"], s: [] },
        tempo: [[0, "Dos au mur, pieds avancés, talons au sol"], [0.45, "Relever les orteils le plus haut possible"], [0.6, "Reposer lentement"]],
        cles: [P(0, 0), P(0.45, -30), P(0.55, -30), P(0.95, 0)] }); }
    // LOT 331 (refait au lot 332) : marche — pieds pilotés en IK : l'appui glisse au sol de l'avant vers l'arrière (comme sur un tapis), la jambe libre revient en l'air ; bassin à hauteur fixe, pas de rebond
    { const N = 12, PAS = 24, pied = ph => { ph = ((ph % 1) + 1) % 1;
        if (ph < 0.6) { const u = ph / 0.6; return { z: PAS * (1 - 2 * u), y: 8 + (u > 0.8 ? 7 * (u - 0.8) / 0.2 : 0), a: u > 0.8 ? 22 * (u - 0.8) / 0.2 : 0 }; }   // talon qui se décolle en fin d'appui
        const u = (ph - 0.6) / 0.4; return { z: PAS * (-1 + 2 * u), y: 8 + 7 * (1 - u) + 10 * Math.sin(Math.PI * u), a: 22 * (1 - u) }; };
      const cles = [];
      for (let i = 0; i <= N; i++) { const t = i / N, g = pied(t), d = pied(t + 0.5), bal = 18 * Math.sin(2 * Math.PI * t);
        cles.push({ t: Math.min(t, 0.99), racine: { p: [0, 97.5 + 1 * Math.cos(4 * Math.PI * t), 0], r: [2, 4 * Math.sin(2 * Math.PI * t), 0] }, colonne: col(0, 0, -4, -5 * Math.sin(2 * Math.PI * t)),
          bras: { G: { fk: { flex: -bal, abd: 8 }, coude: 14 }, D: { fk: { flex: bal, abd: 8 }, coude: 14 } },
          jambes: { G: { ik: [10, g.y, g.z], pole: [0, 0, 1], pied: [g.a, 0, 0] }, D: { ik: [-10, d.y, d.z], pole: [0, 0, 1], pied: [d.a, 0, 0] } } }); }
      E("marche", { nom: "Marche", duree: 1.1, reps: 30, affiche: 0, vue: "profil", recalageDe: "marche",
        camera: { cible: [0, 90, 0], dist: 470, el: 4 }, ombre: [0, 0, 70, 120],
        muscles: { p: ["quadriceps", "fessiers", "mollets"], s: ["ischios", "tibial"] },
        tempo: [[0, "Attaque du talon"], [0.25, "Déroulé du pied"], [0.5, "Pas de l'autre jambe"]], cles }); }
    // relevé tibial : orteils plus relevés pour que le mouvement se voie
    EXERCICES["releve-tibial"].cles.forEach(k => { if (k.jambes.G.pied[0] < 0) for (const c of ["G", "D"]) k.jambes[c].pied[0] = -42; });
    // LOT 333 : Y-T-W debout penché (poids du corps) — buste incliné à 40°, bras qui montent en Y, redescendent, s'ouvrent en T, puis coudes pliés en W
    { const P = (t, m, ex = 0.2) => ({ t, racine: { p: [0, 92, -6], r: [40, 0, 0] }, colonne: col(0, 0, -20),
        bras: { G: { ik: [m[0], m[1], m[2]], pole: [1, -ex, -0.3], ...PRISE }, D: { ik: [-m[0], m[1], m[2]], pole: [-1, -ex, -0.3], ...PRISE } },
        jambes: jambes2({ ik: [12, 8, 2], pole: [0.1, 0, 1], pied: PIED_PLAT(6) }) });
      const BAS = [16, 72, 34], Y = [40, 168, 66], T = [72, 126, 30], W = [40, 128, 16];
      E("ytw-debout", { nom: "Y-T-W debout penché (poids du corps)", duree: 6, reps: 6, affiche: 0.5, vue: "face", recalageDe: "ytw-debout",
        camera: { cible: [0, 110, 10], dist: 460, el: 8 }, ombre: [0, 0, 70, 90],
        muscles: { p: ["trapezes", "deltoides"], s: ["dorsaux", "lombaires"] },
        tempo: [[0, "Buste penché, dos plat, bras pendants"], [0.2, "Lever les bras en Y, pouces vers le haut"], [0.5, "Ouvrir en T"], [0.8, "Coudes pliés en W, serrer les omoplates"]],
        cles: [P(0, BAS), P(0.2, Y), P(0.33, BAS), P(0.5, T), P(0.66, BAS), P(0.82, W, 1), P(0.97, BAS)] }); }
    // LOT 335 : abduction des genoux assis — assis au bord du siège, pieds au sol, on écarte les genoux puis on les ramène (moyen fessier)
    { const P = (t, abd) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: col(0, 0, -6), bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: { G: { fk: { flex: 86, abd }, genou: 86, cheville: 4 }, D: { fk: { flex: 86, abd }, genou: 86, cheville: 4 } } });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("abduction-assis", { nom: "Abduction des genoux assis", duree: 2.5, reps: 15, affiche: 0.45, vue: "face", recalageDe: "abduction-assis",
        camera: { cible: [0, 50, 0], dist: 400, el: 8 }, ombre: [0, 0, 70, 90], accessoires: [SIEGE],
        muscles: { p: ["fessiers"], s: ["abducteurs"] },
        tempo: [[0, "Assis, genoux et pieds serrés"], [0.45, "Écarter les genoux le plus possible"], [0.6, "Ramener lentement"]],
        cles: [P(0, 2), P(0.45, 34), P(0.55, 34), P(0.95, 2)] }); }
    // LOT 336 : rotations de hanche assis — genou fixe, le pied part vers l'intérieur (rot > 0 = rotation externe) puis vers l'extérieur (rotation interne / externe de la hanche)
    { const P = (t, rot) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: col(0, 0, -6), bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: { G: { fk: { flex: 86, abd: 6, rot }, genou: 88, cheville: 0 }, D: { ik: [-14, 8, 34], pole: [-0.15, 1, 0.2], pied: PIED_PLAT(-6) } } });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("rotation-hanche-assis", { nom: "Rotations de hanche assis", duree: 3, reps: 12, affiche: 0.25, vue: "face", recalageDe: "rotation-hanche-assis",
        camera: { cible: [0, 50, 0], dist: 400, el: 8 }, ombre: [0, 0, 70, 90], accessoires: [SIEGE],
        muscles: { p: ["fessiers"], s: ["adducteurs"] },
        tempo: [[0, "Assis, genou immobile"], [0.25, "Le pied part vers l'intérieur (rotation externe)"], [0.75, "Puis vers l'extérieur (rotation interne)"]],
        cles: [P(0, 0), P(0.25, 32), P(0.5, 0), P(0.75, -32), P(0.98, 0)] }); }
    // LOT 337 : flexion du genou assis — assis, le talon glisse au sol vers l'arrière sous le siège puis revient devant
    { const P = (t, z, a) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: col(0, 0, -6), bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: { G: { ik: [12, 8 + a * 0.32, z], pole: [0.1, 1, 0.2], pied: [a, 0, 0] }, D: { ik: [-13, 8, 36], pole: [-0.15, 1, 0.2], pied: PIED_PLAT(-6) } } });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("flexion-genou-assis", { nom: "Flexion du genou assis (talon qui glisse)", duree: 3, reps: 12, affiche: 0.45, vue: "profil", recalageDe: "flexion-genou-assis",
        camera: { cible: [0, 50, 10], dist: 400, el: 6 }, ombre: [0, 0, 70, 110], accessoires: [SIEGE],
        muscles: { p: ["ischios"], s: ["mollets"] },
        tempo: [[0, "Assis, pied posé devant"], [0.45, "Glisser le talon vers l'arrière, le plus loin possible sous le siège"], [0.6, "Revenir devant"]],
        cles: [P(0, 40, 0), P(0.45, 6, 25), P(0.55, 6, 25), P(0.95, 40, 0)] }); }
    // LOT 338 : rotation externe de l'épaule avec un haltère léger — même geste que la version à l'élastique, haltère à la place du câble
    { const b = EXERCICES["rotation-externe-elastique"];
      E("rotation-externe-haltere", { ...copie(b), nom: "Rotation externe de l'épaule avec haltère", recalageDe: b.recalageDe || "rotation-externe-elastique",
        accessoires: [{ type: "haltere", main: "G" }] });
      for (const k of EXERCICES["rotation-externe-haltere"].cles) k.bras.G.fk.rot = Math.max(k.bras.G.fk.rot, -40); }   // l'haltère traverserait le ventre à −60°
    // LOT 339 : rotation interne avec haltère (geste inverse de la rotation externe)
    { const b = EXERCICES["rotation-externe-haltere"];
      E("rotation-interne-haltere", { ...copie(b), nom: "Rotation interne de l'épaule avec haltère",
        tempo: [[0, "Coude collé au corps, avant-bras ouvert vers l'extérieur"], [0.4, "Ramener l'avant-bras devant le ventre"], [0.55, "Revenir lentement"]],
        cles: copie(b.cles).map(k => { k.bras.G.fk.rot = -k.bras.G.fk.rot; return k; }) });
      // LOT 340 : prono-supination — « prono » va de −30 (paume en haut) à 180 (paume en bas), 90 = prise neutre ; paume en haut et paume en bas donnent toutes deux une poignée horizontale
      const PS = (t, prono) => { const k = copie(b.cles[0]); k.t = t; k.bras.G.fk.rot = 10; k.bras.G.prono = prono; return k; };
      E("prono-supination-haltere", { ...copie(b), nom: "Prono-supination de l'avant-bras avec haltère", affiche: 0.25,
        muscles: { p: ["avant-bras"], s: [] },
        tempo: [[0, "Coude au corps plié à 90°, paume vers le haut"], [0.45, "Tourner l'avant-bras jusqu'à paume vers le bas"], [0.55, "Revenir paume vers le haut"]],
        cles: [PS(0, -25), PS(0.22, 80), PS(0.45, 175), PS(0.55, 175), PS(0.75, 80), PS(0.95, -25)] }); }

    // LOT 341 : mobilité de l'épaule debout — flexion (bras devant jusqu'en haut), abduction (bras sur les côtés jusqu'en haut), puis ouverture horizontale (bras devant qui s'écartent)
    { const P = (t, m, pz = -0.3) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0),
        bras: { G: { ik: [m[0], m[1], m[2]], pole: [1, -0.6, pz] }, D: { ik: [-m[0], m[1], m[2]], pole: [-1, -0.6, pz] } }, jambes: copie(DEBOUT) });
      const BAS = [18, 82, 6], HAUT = [16, 206, 10], COTE = [44, 196, 0], DEV = [18, 142, 60], OUV = [72, 142, 4];
      E("mobilite-epaule", { nom: "Mobilité de l'épaule debout (flexion, abduction, ouverture)", duree: 8, reps: 4, affiche: 0.68, vue: "face", recalageDe: "mobilite-epaule",
        camera: { cible: [0, 130, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 70],
        muscles: { p: ["deltoides"], s: ["trapezes", "pectoraux"] },
        tempo: [[0, "Lever les bras devant jusqu'en haut"], [0.33, "Lever les bras sur les côtés jusqu'en haut"], [0.62, "Bras tendus devant, les écarter puis les ramener"]],
        cles: [P(0, BAS), P(0.14, HAUT), P(0.28, BAS), P(0.42, COTE), P(0.56, BAS), P(0.64, DEV), P(0.76, OUV), P(0.86, DEV), P(0.97, BAS)] }); }
    // LOT 342 : mobilité du coude et du poignet debout — coudes qui se plient et se tendent, puis poignets qui fléchissent et s'étendent, bras devant
    { const P = (t, flex, coude, poignet) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0),
        bras: bras2({ fk: { flex, abd: 10 }, coude, poignet }), jambes: copie(DEBOUT) });
      E("mobilite-coude-poignet", { nom: "Mobilité du coude et du poignet", duree: 7, reps: 4, affiche: 0.12, vue: "profil", recalageDe: "mobilite-coude-poignet",
        camera: { cible: [0, 120, 20], dist: 420, el: 4 }, ombre: [0, 0, 70, 70],
        muscles: { p: ["biceps", "avant-bras"], s: ["triceps"] },
        tempo: [[0, "Plier et tendre les coudes, bras le long du corps"], [0.45, "Bras devant : fléchir puis étendre les poignets"]],
        cles: [P(0, 0, 5, 0), P(0.12, 0, 140, 0), P(0.24, 0, 5, 0), P(0.36, 0, 140, 0), P(0.46, 80, 5, 0), P(0.6, 80, 5, 70), P(0.74, 80, 5, -65), P(0.86, 80, 5, 70), P(0.97, 0, 5, 0)] }); }
    // LOT 343 : mobilité de la cheville assis — pied gauche décollé, la pointe du pied descend puis remonte
    { const P = (t, pied) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: col(0, 0, -6), bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: { G: { fk: { flex: 84, abd: 5 }, genou: 45, cheville: 0 }, D: { ik: [-13, 8, 36], pole: [-0.15, 1, 0.2], pied: PIED_PLAT(-6) } } });
      // la cheville n'a qu'un axe dans le moteur (flex −50…30) : on fait pointer puis relever le pied
      const cles = [[0, 28], [0.25, -42], [0.5, 28], [0.75, -42], [0.98, 28]].map(([t, f]) => { const k = P(t); k.jambes.G.cheville = f; return k; });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("mobilite-cheville", { nom: "Mobilité de la cheville assis (pointe et flexion du pied)", duree: 4, reps: 8, affiche: 0, vue: "profil", recalageDe: "mobilite-cheville",
        camera: { cible: [0, 40, 25], dist: 360, el: 6 }, ombre: [0, 0, 70, 110], accessoires: [SIEGE],
        muscles: { p: ["tibial", "mollets"], s: [] },
        tempo: [[0, "Assis, un pied décollé du sol, pointe tendue"], [0.25, "Ramener les orteils vers soi"], [0.5, "Pointer de nouveau"]], cles }); }
    // LOT 344 : flexion-extension du tronc debout — mains sur les hanches, on enroule le dos vers l'avant puis on se cambre doucement vers l'arrière
    { const P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 99, 0], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou),
        bras: bras2({ ik: [17, 100, -2], pole: [1, 0, -0.5] }), jambes: copie(DEBOUT) });
      E("flexion-extension-tronc", { nom: "Flexion et extension du tronc debout", duree: 5, reps: 6, affiche: 0.3, vue: "profil", recalageDe: "flexion-extension-tronc",
        camera: { cible: [0, 110, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 70],
        muscles: { p: ["lombaires", "abdominaux"], s: [] },
        tempo: [[0, "Debout, mains sur les hanches"], [0.3, "Enrouler le dos vers l'avant"], [0.7, "Se redresser puis se cambrer doucement vers l'arrière"]],
        cles: [P(0, 0, 0, 0, 0), P(0.3, 10, 28, 24, 20), P(0.5, 0, 0, 0, 0), P(0.7, -4, -16, -10, -14), P(0.95, 0, 0, 0, 0)] }); }
    // LOT 345 : roulade en boule (Pilates « rolling like a ball ») — assis en boule, mains sur les tibias, on roule en arrière jusqu'aux omoplates puis on revient en équilibre
    { const P = (t, y, z, pitch) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(30, 24, 26),
        bras: bras2({ fk: { flex: 48, abd: 16 }, coude: 75 }), jambes: { G: { fk: { flex: 128, abd: 6 }, genou: 140, cheville: 20 }, D: { fk: { flex: 128, abd: 6 }, genou: 140, cheville: 20 } } });
      E("roulade-boule", { nom: "Roulade en boule (Pilates)", duree: 2.4, reps: 10, affiche: 0, vue: "profil", recalageDe: "roulade-boule",
        camera: { cible: [0, 30, 0], dist: 360, el: 8 }, ombre: [0, 0, 80, 140], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["abdominaux"], s: ["lombaires"] },
        tempo: [[0, "En boule, en équilibre sur les fesses, pieds décollés"], [0.45, "Rouler en arrière jusqu'aux omoplates"], [0.6, "Revenir en équilibre sans poser les pieds"]],
        cles: [P(0, 12, 0, -28), P(0.45, 8, -14, -95), P(0.55, 8, -14, -95), P(0.95, 12, 0, -28)] }); }
    // LOT 347 : équilibre sur les mains contre le mur — corps vertical tête en bas, mains au sol, corps appuyé au mur
    { const P = (t, y) => ({ t, racine: { p: [0, y, 4], r: [180, 0, 0] }, colonne: col(0, 0, -20),
        bras: bras2({ ik: [17, 3, -6], pole: [0.2, 1, 0.4], main: MAIN_SOL }), jambes: { G: { fk: { flex: 0, abd: 3 }, genou: 0, cheville: -30 }, D: { fk: { flex: 0, abd: 3 }, genou: 0, cheville: -30 } } });
      const MUR = { type: "machine", pieces: [{ b: [140, 230, 4], p: [0, 115, 19], m: "cadre" }] };
      E("poirier-mur", { nom: "Équilibre sur les mains contre le mur", duree: 6, reps: 1, affiche: 0.5, vue: "profil", recalageDe: "poirier-mur",
        camera: { cible: [0, 90, 0], dist: 470, el: 4 }, ombre: [0, 0, 70, 90], accessoires: [{ type: "tapis", p0: [0, 0, 0] }, MUR],
        muscles: { p: ["deltoides", "triceps"], s: ["trapezes", "abdominaux"] },
        tempo: [[0, "Mains au sol, bras tendus, corps droit appuyé contre le mur · tenir"]], cles: [P(0, 100), P(0.5, 100.5), P(0.98, 100)] }); }
    // LOT 349 : planche groupée (gymnastique) — bras tendus, mains au sol, épaules en avant des mains, genoux ramenés, pieds décollés
    { const P = (t, y) => ({ t, racine: { p: [0, y, -8], r: [78, 0, 0] }, colonne: col(16, 10, -14),
        bras: bras2({ ik: [17, 3, 8], pole: [0.2, 1, 0.3], main: MAIN_SOL }), jambes: { G: { fk: { flex: 125, abd: 8 }, genou: 140, cheville: -30 }, D: { fk: { flex: 125, abd: 8 }, genou: 140, cheville: -30 } } });
      E("planche-groupee", { nom: "Planche groupée (gymnastique)", duree: 6, reps: 1, affiche: 0.5, vue: "profil", recalageDe: "planche-groupee",
        camera: { cible: [0, 45, 0], dist: 360, el: 6 }, ombre: [0, 0, 70, 110], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["deltoides", "abdominaux"], s: ["triceps", "pectoraux"] },
        tempo: [[0, "Mains au sol, bras tendus, pencher les épaules en avant, genoux ramenés, pieds décollés · tenir"]], cles: [P(0, 50), P(0.5, 50.5), P(0.98, 50)] }); }
    // LOT 350 : planche jambes écartées (gymnastique) — même appui que la planche groupée, corps à l'horizontale, jambes tendues et écartées
    { const b = EXERCICES["planche-groupee"];
      const P = t => { const k = copie(b.cles[0]); k.t = t; k.racine.r = [88, 0, 0]; k.racine.p = [0, 52, -6]; k.colonne = col(4, 2, -16);
        k.jambes = { G: { fk: { flex: -4, abd: 32 }, genou: 0, cheville: -35 }, D: { fk: { flex: -4, abd: 32 }, genou: 0, cheville: -35 } }; return k; };
      E("planche-ecartee", { ...copie(b), nom: "Planche jambes écartées (gymnastique)", recalageDe: "planche-ecartee",
        tempo: [[0, "Mains au sol, bras tendus, épaules en avant, corps horizontal, jambes tendues écartées · tenir"]], cles: [P(0), P(0.5), P(0.98)] }); }
    // LOT 351 : planche complète — comme la planche écartée, jambes serrées
    { const b = EXERCICES["planche-ecartee"];
      E("planche-complete", { ...copie(b), nom: "Planche complète (gymnastique)", recalageDe: "planche-complete",
        tempo: [[0, "Mains au sol, bras tendus, épaules en avant, corps horizontal, jambes serrées · tenir"]],
        cles: copie(b.cles).map(k => { for (const c of ["G", "D"]) k.jambes[c].fk.abd = 3; return k; }) }); }
    // LOT 352 : planche penchée (lean planche) — position haute de pompe, pieds sur les pointes, épaules avancées loin devant les mains
    { const b = EXERCICES["pompe"], H = b.cles[0];
      const P = t => { const k = copie(H); k.t = t; k.racine.p[2] += 13; k.racine.p[1] += 1; return k; };
      E("planche-penchee", { ...copie(b), nom: "Planche penchée (lean planche)", recalageDe: "planche-penchee", duree: 6, reps: 1, affiche: 0.5, erreur: undefined,
        tempo: [[0, "Position haute de pompe, avancer les épaules loin devant les mains, bras tendus · tenir"]], cles: [P(0), P(0.5), P(0.98)] });
      delete EXERCICES["planche-penchee"].clesFemme; }
    // LOT 354 : Jefferson curl — debout jambes tendues, on enroule la colonne vertèbre par vertèbre jusqu'en bas, bras pendants, puis on se déroule
    { const P = (t, pitch, lomb, thorax, cou) => ({ t, racine: { p: [0, 99 - pitch * 0.04, -pitch * 0.12], r: [pitch, 0, 0] }, colonne: col(lomb, thorax, cou),
        bras: bras2({ fk: { flex: pitch + lomb + thorax, abd: 6 }, coude: 5 }), jambes: copie(DEBOUT) });
      E("jefferson-curl", { nom: "Jefferson curl (enroulement de la colonne)", duree: 8, reps: 5, affiche: 0.45, vue: "profil", recalageDe: "jefferson-curl",
        camera: { cible: [0, 90, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 80],
        muscles: { p: ["lombaires", "ischios"], s: [] },
        tempo: [[0, "Debout, menton rentré"], [0.45, "Enrouler la colonne vertèbre par vertèbre jusqu'en bas, bras pendants · 4 s"], [0.55, "Se dérouler lentement, la tête en dernier · 4 s"]],
        cles: [P(0, 0, 0, 0, 0), P(0.2, 4, 10, 18, 30), P(0.45, 40, 30, 26, 30), P(0.55, 40, 30, 26, 30), P(0.8, 4, 10, 18, 30), P(0.98, 0, 0, 0, 0)] }); }
    // LOT 355 : squat crevette (shrimp squat) — sur une jambe, l'autre pliée derrière, on descend jusqu'à effleurer le sol du genou arrière
    { const P = (t, y, z, pitch, fl) => ({ t, racine: { p: [0, y, z], r: [pitch, 0, 0] }, colonne: col(4, 2, -8),
        bras: bras2({ fk: { flex: 70, abd: 10 }, coude: 10 }),
        jambes: { G: { ik: [11, 8, 4], pole: [0.1, 0, 1], pied: PIED_PLAT(6) }, D: { fk: { flex: fl, abd: 4 }, genou: 120, cheville: 30 } } });
      E("squat-crevette", { nom: "Squat crevette (shrimp squat)", duree: 4, reps: 6, affiche: 0.45, vue: "profil", recalageDe: "squat-crevette",
        camera: { cible: [0, 70, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 90],
        muscles: { p: ["quadriceps", "fessiers"], s: ["ischios", "mollets"] },
        tempo: [[0, "Sur une jambe, l'autre pliée derrière, bras devant"], [0.45, "Descendre jusqu'à effleurer le sol avec le genou arrière"], [0.55, "Remonter en poussant sur le talon"]],
        cles: [P(0, 96, -2, 4, -10), P(0.45, 56, -12, 30, 10), P(0.55, 56, -12, 30, 10), P(0.95, 96, -2, 4, -10)] }); }
    // LOT 356 : balancier de jambe avant-arrière — une main sur un appui, la jambe extérieure se balance tendue d'avant en arrière
    { const P = (t, fl) => ({ t, racine: { p: [0, 98, 0], r: [fl < 0 ? 4 : -2, 0, 0] }, colonne: col(0, 0, -4),
        bras: { G: { ik: [36, 108, 4], pole: [1, -1, 0], ...PRISE }, D: { fk: { flex: 20, abd: 25 }, coude: 20 } },
        jambes: { G: { ik: [11, 8, 2], pole: [0.1, 0, 1], pied: PIED_PLAT(6) }, D: { fk: { flex: fl, abd: 3 }, genou: 6, cheville: 10 } } });
      const APPUI = { type: "machine", pieces: [{ c: [3, 110], p: [42, 55, 4], m: "cadre" }] };
      E("balancier-jambe", { nom: "Balancier de jambe avant-arrière", duree: 2, reps: 15, affiche: 0.25, vue: "profil", recalageDe: "balancier-jambe",
        camera: { cible: [0, 85, 0], dist: 440, el: 4 }, ombre: [0, 0, 70, 90], accessoires: [APPUI],
        muscles: { p: ["flechisseurs", "ischios"], s: ["fessiers"] },
        tempo: [[0, "Une main sur l'appui, debout sur la jambe intérieure"], [0.25, "Balancer la jambe tendue vers l'avant"], [0.75, "Puis vers l'arrière, sans cambrer"]],
        cles: [P(0, 0), P(0.25, 62), P(0.5, 0), P(0.75, -28), P(0.98, 0)] }); }
    // LOT 357 : balancier de jambe latéral — même appui que le balancier avant-arrière, la jambe s'écarte sur le côté puis croise devant
    { const b = EXERCICES["balancier-jambe"];
      const P = (t, abd) => { const k = copie(b.cles[0]); k.t = t; k.racine.r = [0, 0, 0]; k.jambes.D = { fk: { flex: abd < 0 ? 12 : 4, abd }, genou: 6, cheville: 10 }; return k; };
      E("balancier-jambe-lateral", { ...copie(b), nom: "Balancier de jambe latéral", recalageDe: "balancier-jambe-lateral", vue: "face",
        muscles: { p: ["abducteurs", "adducteurs"], s: ["fessiers"] },
        tempo: [[0, "Une main sur l'appui, debout sur la jambe intérieure"], [0.25, "Écarter la jambe tendue sur le côté"], [0.75, "Puis la balancer devant l'autre jambe"]],
        cles: [P(0, 0), P(0.25, 40), P(0.5, 0), P(0.75, -18), P(0.98, 0)] }); }
    // LOT 358 : cercles de hanche genou plié (ouverture de hanche debout) — appui à la main, genou monté devant, il s'ouvre sur le côté puis redescend
    { const b = EXERCICES["balancier-jambe"];
      const P = (t, fl, abd) => { const k = copie(b.cles[0]); k.t = t; k.racine.r = [0, 0, 0]; k.jambes.D = { fk: { flex: fl, abd, rot: abd * 0.6 }, genou: 95, cheville: 15 }; return k; };
      E("cercle-hanche-genou", { ...copie(b), nom: "Cercles de hanche genou plié (debout)", recalageDe: "cercle-hanche-genou", vue: "face", affiche: 0.25,
        muscles: { p: ["flechisseurs", "fessiers"], s: ["adducteurs"] },
        tempo: [[0, "Une main sur l'appui, monter le genou devant"], [0.25, "L'ouvrir sur le côté"], [0.5, "Le ramener derrière puis devant : un grand cercle"]],
        cles: [P(0, 75, 0), P(0.25, 55, 38), P(0.5, 15, 22), P(0.75, 45, -8), P(0.98, 75, 0)] }); }
    // LOT 359 : fire hydrant (à quatre pattes) — le genou droit plié s'écarte sur le côté jusqu'à la hauteur de la hanche
    { const b = EXERCICES["donkey-kick"], k0 = b.cles[0];
      const P = (t, abd) => { const k = copie(k0); k.t = t; k.jambes.D = abd ? { fk: { flex: 72, abd, rot: -15 }, genou: 92, cheville: 5 } : copie(k0.jambes.D); return k; };
      E("fire-hydrant", { ...copie(b), nom: "Fire hydrant (à quatre pattes)", recalageDe: "fire-hydrant", vue: "face", erreur: undefined,
        muscles: { p: ["fessiers"], s: ["abducteurs"] },
        tempo: [[0, "À quatre pattes, dos plat"], [0.4, "Écarter le genou plié sur le côté, à hauteur de hanche"], [0.55, "Revenir sans poser le genou"]],
        cles: [P(0, 0), P(0.4, 55), P(0.55, 55), P(0.95, 0)] });
      delete EXERCICES["fire-hydrant"].erreur; delete EXERCICES["fire-hydrant"].clesFemme; }
    // LOT 361 : talons-fesses allongé sur le ventre (Pilates « single leg kick ») — sur les avant-bras, une jambe puis l'autre ramène le talon vers la fesse
    { const b = EXERCICES["superman"], k0 = b.cles[0];
      const J = g => ({ fk: { flex: -6, abd: 3 }, genou: g, cheville: g > 60 ? -20 : 30 });
      const P = (t, gG, gD) => { const k = copie(k0); k.t = t; k.jambes = { G: J(gG), D: J(gD) }; return k; };
      E("talons-fesses-allonge", { ...copie(b), nom: "Talons-fesses allongé sur le ventre", recalageDe: "talons-fesses-allonge", erreur: undefined,
        muscles: { p: ["ischios"], s: ["fessiers"] },
        tempo: [[0, "Allongé sur le ventre, jambes tendues"], [0.25, "Ramener le talon gauche vers la fesse"], [0.75, "Puis le droit, en alternance"]],
        cles: [P(0, 0, 0), P(0.25, 125, 0), P(0.5, 0, 0), P(0.75, 0, 125), P(0.98, 0, 0)] });
      delete EXERCICES["talons-fesses-allonge"].erreur; delete EXERCICES["talons-fesses-allonge"].clesFemme; }
    // LOT 362 : cercles de jambe allongé (Pilates « single leg circle ») — sur le dos, une jambe tendue levée dessine un cercle, l'autre reste au sol
    { const b = EXERCICES["releve-jambes"], k0 = b.cles[0];
      const P = (t, fl, abd) => { const k = copie(k0); k.t = t; k.jambes = { G: { fk: { flex: fl, abd }, genou: 2, cheville: 20 }, D: { fk: { flex: 0, abd: 4 }, genou: 2, cheville: 30 } }; return k; };
      E("cercles-jambe-allonge", { ...copie(b), nom: "Cercles de jambe allongé (Pilates)", recalageDe: "cercles-jambe-allonge", erreur: undefined, affiche: 0.25,
        muscles: { p: ["flechisseurs", "abdominaux"], s: ["adducteurs", "abducteurs"] },
        tempo: [[0, "Sur le dos, une jambe tendue vers le plafond"], [0.25, "Dessiner un cercle avec le pied, bassin immobile"], [0.75, "Dans un sens puis dans l'autre"]],
        cles: [P(0, 85, 0), P(0.25, 65, 28), P(0.5, 45, 0), P(0.75, 65, -16), P(0.98, 85, 0)] });
      delete EXERCICES["cercles-jambe-allonge"].erreur; delete EXERCICES["cercles-jambe-allonge"].clesFemme; }
    // LOT 363 : contraction isométrique des pectoraux — debout, paumes pressées l'une contre l'autre devant la poitrine, coudes écartés, on serre par pulsations
    { const P = (t, z) => ({ t, racine: { p: [0, 99, 0], r: [0, 0, 0] }, colonne: col(0, 0, -4),
        bras: { G: { ik: [3, 132, z], pole: [1, -0.4, -0.4], poignet: -60 }, D: { ik: [-3, 132, z], pole: [-1, -0.4, -0.4], poignet: -60 } }, jambes: copie(DEBOUT) });
      E("presse-paumes", { nom: "Contraction des pectoraux paumes pressées", duree: 4, reps: 6, affiche: 0.5, vue: "face", recalageDe: "presse-paumes",
        camera: { cible: [0, 125, 0], dist: 400, el: 4 }, ombre: [0, 0, 70, 70],
        muscles: { p: ["pectoraux"], s: ["deltoides", "biceps"] },
        tempo: [[0, "Paumes l'une contre l'autre devant la poitrine, coudes écartés"], [0.5, "Presser fort les paumes · tenir"], [0.8, "Relâcher un peu, puis recommencer"]],
        cles: [P(0, 26), P(0.5, 30), P(0.8, 26), P(0.98, 26)] }); }
    // LOT 364 : flexion-extension de la nuque assis — dos droit, on rentre le menton vers la poitrine puis on regarde vers le plafond
    { const P = (t, cou) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: col(0, 0, cou), bras: bras2({ ik: [22, 47, -6], pole: [0.4, 0, -1] }),
        jambes: jambes2({ ik: [13, 8, 36], pole: [0.15, 1, 0.2], pied: PIED_PLAT(6) }) });
      const SIEGE = { type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }] };
      E("flexion-extension-nuque", { nom: "Flexion et extension de la nuque assis", duree: 4, reps: 8, affiche: 0.25, vue: "profil", recalageDe: "flexion-extension-nuque",
        camera: { cible: [0, 100, 0], dist: 300, el: 4 }, ombre: [0, 0, 70, 110], accessoires: [SIEGE],
        muscles: { p: ["trapezes"], s: [] },
        tempo: [[0, "Assis, dos droit, regard devant"], [0.25, "Rentrer le menton vers la poitrine"], [0.65, "Puis regarder doucement vers le plafond"]],
        cles: [P(0, 0), P(0.25, 38), P(0.45, 0), P(0.65, -32), P(0.95, 0)] }); }
    // LOT 365 : flexion de la nuque allongé sur le dos — tête qui se décolle, menton vers la poitrine, puis reposée
    { const b = EXERCICES["cercles-jambe-allonge"], k0 = b.cles[0];
      const P = (t, cou) => { const k = copie(k0); k.t = t; k.colonne = { ...copie(k0.colonne), cou: { flex: cou } };
        k.jambes = { G: { fk: { flex: 0, abd: 4 }, genou: 2, cheville: 30 }, D: { fk: { flex: 0, abd: 4 }, genou: 2, cheville: 30 } }; return k; };
      E("flexion-nuque-allonge", { ...copie(b), nom: "Flexion de la nuque allongé sur le dos", recalageDe: "flexion-nuque-allonge", affiche: 0.45,
        muscles: { p: ["abdominaux"], s: [] },
        tempo: [[0, "Allongé sur le dos, bras le long du corps"], [0.45, "Décoller la tête, menton rentré vers la poitrine · 2 s"], [0.6, "Reposer la tête lentement"]],
        cles: [P(0, 0), P(0.45, 58), P(0.6, 58), P(0.95, 0)] });
      for (const k of EXERCICES["flexion-nuque-allonge"].cles) if (k.colonne.cou.flex > 0) k.colonne.thorax = { flex: 8, rot: 0 }; }
    // LOT 366 : extension de la nuque à plat ventre — front vers le sol, puis on relève la tête en regardant devant, sans décoller la poitrine
    { const b = EXERCICES["extension-hanche-ventre"], k0 = b.cles[0];
      const P = (t, cou) => { const k = copie(k0); k.t = t; k.colonne = { ...copie(k0.colonne), cou: { flex: cou } }; return k; };
      E("extension-nuque-ventre", { ...copie(b), nom: "Extension de la nuque à plat ventre", recalageDe: "extension-nuque-ventre", affiche: 0.45, erreur: undefined,
        muscles: { p: ["trapezes"], s: ["lombaires"] },
        tempo: [[0, "À plat ventre, front vers le sol"], [0.45, "Relever la tête, regard devant · 2 s"], [0.6, "Reposer lentement"]],
        cles: [P(0, -10), P(0.45, -48), P(0.6, -48), P(0.95, -10)] });
      for (const k of EXERCICES["extension-nuque-ventre"].cles) if (k.colonne.cou.flex < 0) k.colonne.thorax = { flex: -8, rot: 0 };
      delete EXERCICES["extension-nuque-ventre"].erreur; delete EXERCICES["extension-nuque-ventre"].clesFemme; }
    // LOT 367 : rotations et inclinaisons de la tête assis — tourner la tête à gauche, à droite, puis incliner l'oreille vers chaque épaule (cou : rot, lat)
    { const b = EXERCICES["flexion-extension-nuque"], k0 = b.cles[0];
      const P = (t, rot, lat) => { const k = copie(k0); k.t = t; k.colonne = { ...copie(k0.colonne), cou: { flex: 0, rot, lat } }; return k; };
      E("rotation-inclinaison-nuque", { ...copie(b), nom: "Rotations et inclinaisons de la tête assis", recalageDe: "rotation-inclinaison-nuque", vue: "face", duree: 8, affiche: 0.12,
        tempo: [[0, "Assis, dos droit"], [0.12, "Tourner la tête d'un côté, puis de l'autre"], [0.6, "Incliner l'oreille vers chaque épaule"]],
        cles: [P(0, 0, 0), P(0.12, 60, 0), P(0.24, 0, 0), P(0.36, -60, 0), P(0.48, 0, 0), P(0.62, 0, 30), P(0.76, 0, 0), P(0.88, 0, -30), P(0.98, 0, 0)] }); }
    // LOT 368 : inclinaison latérale du tronc assis — bras opposé au-dessus de la tête, le buste s'incline sur le côté (lomb/thorax : lat), puis de l'autre côté
    { const b = EXERCICES["flexion-extension-nuque"], k0 = b.cles[0];
      const P = (t, l) => { const k = copie(k0); k.t = t; k.colonne = { lomb: { flex: 0, lat: l * 0.55, rot: 0 }, thorax: { flex: 0, lat: l * 0.45, rot: 0 }, cou: { flex: 0, lat: l * 0.3 } };
        k.bras = l < 0 ? { G: { fk: { flex: 10, abd: 165 }, coude: 15 }, D: { ik: [-22, 47, -6], pole: [-0.4, 0, -1] } }
                       : l > 0 ? { G: { ik: [22, 47, -6], pole: [0.4, 0, -1] }, D: { fk: { flex: 10, abd: 165 }, coude: 15 } } : copie(k0.bras); return k; };   // le bras levé est du côté opposé à l'inclinaison
      E("inclinaison-laterale-assis", { ...copie(b), nom: "Inclinaison latérale du tronc assis", recalageDe: "inclinaison-laterale-assis", vue: "face", duree: 6, affiche: 0.25, camera: { cible: [0, 95, 0], dist: 420, el: 4 },
        muscles: { p: ["obliques"], s: ["dorsaux"] },
        tempo: [[0, "Assis, dos droit"], [0.25, "Lever un bras et incliner le buste du côté opposé"], [0.75, "Puis de l'autre côté"]],
        cles: [P(0, 0), P(0.25, -40), P(0.5, 0), P(0.75, 40), P(0.98, 0)] }); }
    // LOT 369 : inclinaison latérale debout — pieds un peu écartés, un bras tendu au-dessus de la tête, le buste s'incline du côté opposé, l'autre bras pend le long de la cuisse
    { const b = EXERCICES["bras-tendus-haut"], k0 = b.cles[0];
      const P = (t, l) => { const k = copie(k0); k.t = t; k.colonne = { lomb: { flex: 0, lat: l * 0.55, rot: 0 }, thorax: { flex: 0, lat: l * 0.45, rot: 0 }, cou: { flex: 0, lat: l * 0.3 } };
        const haut = { fk: { flex: 10, abd: 165 }, coude: 10 }, bas = { fk: { flex: 4, abd: 6 }, coude: 6 };
        if (l < 0) k.bras = { G: haut, D: bas }; else if (l > 0) k.bras = { G: bas, D: haut }; return k; };   // le bras levé est du côté opposé à l'inclinaison
      E("inclinaison-laterale-debout", { ...copie(b), nom: "Inclinaison latérale du tronc debout", recalageDe: "inclinaison-laterale-debout", vue: "face", duree: 6, affiche: 0.25, camera: { cible: [0, 110, 0], dist: 460, el: 4 },
        muscles: { p: ["obliques"], s: ["dorsaux"] },
        tempo: [[0, "Debout, pieds un peu écartés"], [0.25, "Lever un bras et incliner le buste du côté opposé"], [0.75, "Puis de l'autre côté"]],
        cles: [P(0, 0), P(0.25, -40), P(0.5, 0), P(0.75, 40), P(0.98, 0)] }); }
    // LOT 370 : crunch latéral debout — mains derrière la tête, le genou monte sur le côté et le coude descend vers lui (lat vers le genou), un côté puis l'autre
    { const b = EXERCICES["flexion-laterale-mains-nuque"], k0 = b.cles[0];
      const P = (t, c) => { const k = copie(k0); k.t = t; const l = c === "G" ? 28 : c === "D" ? -28 : 0;   // lat positif : vers la gauche
        k.colonne = { lomb: { flex: 0, lat: l * 0.55 }, thorax: { flex: 0, lat: l * 0.45 }, cou: { flex: 0, lat: -l * 0.2 } };
        if (c) k.jambes[c] = { fk: { flex: 40, abd: 50 }, genou: 95, cheville: 10 }; return k; };
      E("crunch-lateral-debout", { ...copie(b), nom: "Crunch latéral debout", recalageDe: "crunch-lateral-debout", duree: 4, reps: 10, affiche: 0.25, erreur: undefined,
        tempo: [[0, "Debout, mains derrière la tête"], [0.25, "Monter le genou sur le côté, le coude descend vers lui"], [0.75, "Puis de l'autre côté"]],
        cles: [P(0), P(0.25, "G"), P(0.5), P(0.75, "D"), P(0.98)] });
      delete EXERCICES["crunch-lateral-debout"].erreur; delete EXERCICES["crunch-lateral-debout"].clesFemme; }
    // LOT 372 : étirements assis sur une chaise — penché en avant depuis les hanches, une jambe tendue talon au sol (ischios) ou les deux pieds à plat, bras entre les genoux (bas du dos)
    { const b = EXERCICES["flexion-extension-nuque"], k0 = b.cles[0];
      const P = (t, u, tendue) => { const k = copie(k0); k.t = t; k.racine.r = [-4 + 34 * u, 0, 0]; k.colonne = col(10 * u, 14 * u, 10 * u);
        if (tendue) k.jambes.D = { ik: [-13, 7, 80], pole: [0, 1, 0.3], pied: PIED_PLAT(6) };
        k.bras = u === 0 ? bras2({ ik: [13, 59, 18], pole: [0.4, 0, -1] }) : tendue ? bras2({ ik: [-6, 32 - 6 * u, 40 + 18 * u], pole: [0.4, -0.2, -1] }) : bras2({ ik: [8, 14 + 10 * (1 - u), 36], pole: [0.4, 0, -1] }); return k; };
      for (const [id, nom, tendue, muscles, mot] of [["chaise-jambe-tendue", "Étirement assis, jambe tendue devant (chaise)", true, { p: ["ischios"], s: ["mollets", "lombaires"] }, "Pencher le buste vers la jambe tendue, dos long"],
          ["chaise-penche-avant", "Étirement du dos assis, penché en avant (chaise)", false, { p: ["lombaires"], s: ["dorsaux"] }, "Se pencher en avant, bras et tête relâchés entre les genoux"]])
        E(id, { ...copie(b), nom, recalageDe: id, vue: "profil", camera: { cible: [0, 62, 24], dist: 400, el: 8 }, duree: 8, reps: 3, affiche: 0.45, muscles,
          tempo: [[0, "Assis au bord de la chaise"], [0.2, mot], [0.8, "Remonter doucement"]],
          cles: [P(0, 0, tendue), P(0.2, 0.5, tendue), P(0.35, 1, tendue), P(0.8, 1, tendue), P(0.95, 0, tendue)] }); }
    // LOT 373 : étirement des ischios à genou — genou arrière au sol, bassin au-dessus du genou, jambe avant tendue talon au sol, on penche le buste dos plat vers la jambe
    { const b = EXERCICES["etirement-flechisseurs"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 60, -46], r: [4 + 32 * u, 0, 0] }; k.colonne = col(2 + 6 * u, 4 * u, 6 * u);
        k.jambes.G = { ik: [13, 7, 30], pole: [0.2, 1, 0.3], pied: PIED_PLAT(10) };
        k.bras = u === 0 ? bras2({ ik: [19, 66, -44], pole: [1, 0, -0.6] }) : bras2({ ik: [12 - 4 * u, 42 - 12 * u, -12 + 26 * u], pole: [0.6, -0.2, -1] }); return k; };
      E("ischios-genou-sol", { ...copie(b), nom: "Étirement des ischio-jambiers, un genou au sol", recalageDe: "ischios-genou-sol", affiche: 0.5, erreur: undefined,
        camera: { cible: [0, 50, -10], dist: 420, el: 6 }, muscles: { p: ["ischios"], s: ["mollets", "lombaires"] },
        tempo: [[0, "Un genou au sol, jambe avant tendue, talon au sol"], [0.3, "Pencher le buste en avant, dos plat · respirer"], [0.85, "Remonter doucement"]],
        cles: [P(0, 0), P(0.3, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["ischios-genou-sol"].erreur; delete EXERCICES["ischios-genou-sol"].clesFemme; }
    // LOT 374 : rotation du dos à quatre pattes — main droite derrière la tête, le coude descend vers le poignet gauche puis s'ouvre vers le plafond (thorax : rot), regard qui suit
    { const b = EXERCICES["chat-vache"], k0 = b.cles[0];
      const P = (t, r) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 55 - Math.min(1, Math.abs(r) / 25) * 2.5, 0], r: [90, 0, 0] };
        k.colonne = { lomb: { flex: 0, lat: 0, rot: r * 0.25 }, thorax: { flex: 0, lat: 0, rot: r * 0.75 }, cou: { flex: 0, lat: 0, rot: r * 0.4 } };
        k.bras = { G: copie(k0.bras.G), D: { fk: { flex: -55, abd: 85, rot: 85 }, coude: 160, doigts: 30 } }; return k; };
      E("rotation-dos-quatre-pattes", { ...copie(b), nom: "Rotation du dos à quatre pattes, main derrière la tête", recalageDe: "rotation-dos-quatre-pattes", vue: "3/4", duree: 5, reps: 8, affiche: 0.6,
        camera: { cible: [0, 50, 10], dist: 380, el: 14 }, muscles: { p: ["obliques"], s: ["dorsaux", "trapezes"] },
        tempo: [[0, "À quatre pattes, une main derrière la tête"], [0.25, "Descendre le coude vers le poignet opposé"], [0.6, "Ouvrir le coude vers le plafond, regard qui suit"]],
        cles: [P(0, 0), P(0.25, 25), P(0.6, -50), P(0.95, 0)] }); }
    // LOT 375 : torsion assise, genou croisé — jambe gauche tendue, pied droit posé à l'extérieur du genou gauche, le buste tourne vers la droite, bras gauche qui serre le genou, main droite au sol derrière
    { const P = u => ({ racine: { p: [0, 12, 0], r: [-8, 0, 0] },
        colonne: { lomb: { flex: 2, lat: 0, rot: -14 * u }, thorax: { flex: 2, lat: 0, rot: -30 * u }, cou: { flex: 4, lat: 0, rot: -22 * u } },
        bras: { G: u ? { ik: [-4, 40, 24], pole: [1, 0, -0.4] } : { ik: [6, 44, 26], pole: [1, -0.2, -0.4] }, D: { ik: [-14, 4, -24 - 4 * u], pole: [-0.3, 1, 0.2], main: MAIN_SOL } },
        jambes: { G: { fk: { flex: 85, abd: 4 }, genou: 0, cheville: -5 }, D: { ik: [20, 7, 30], pole: [0.2, 1, 0.3], pied: PIED_PLAT(6) } } });
      E("torsion-assise-genou-croise", { nom: "Torsion assise, genou croisé", vue: "face", recalageDe: "torsion-assise-genou-croise", camera: { cible: [0, 30, 15], dist: 380, el: 14 },
        ombre: [0, 15, 70, 140], accessoires: [{ type: "tapis", p0: [0, 0, 20] }],
        muscles: { p: ["obliques", "fessiers"], s: ["lombaires"] }, ...tenue(P(0), P(1)) }); }
    // LOT 376 : torsion assise, genoux sur le côté — assis, pieds à plat, mains au sol derrière ; les deux genoux tombent à gauche et le buste tourne à droite
    { const P = u => ({ racine: { p: [0, 12, 0], r: [-14, 0, 0] },
        colonne: { lomb: { flex: 0, lat: 0, rot: -12 * u }, thorax: { flex: 0, lat: 0, rot: -24 * u }, cou: { flex: 2, lat: 0, rot: -20 * u } },
        bras: bras2({ ik: [16, 4, -26], pole: [0.3, 1, 0.2], main: MAIN_SOL }),
        jambes: { G: { ik: [12 + 22 * u, 7 + 1.5 * u, 44], pole: [0.2 + 1.4 * u, 1 - 0.6 * u, 0.3], pied: PIED_PLAT(6) }, D: { ik: [-12 + 16 * u, 7, 44], pole: [-0.2 + 1.4 * u, 1 - 0.6 * u, 0.3], pied: PIED_PLAT(6) } } });
      E("torsion-assise-genoux-cote", { nom: "Torsion assise, genoux sur le côté", vue: "face", recalageDe: "torsion-assise-genoux-cote", camera: { cible: [0, 30, 15], dist: 380, el: 16 },
        ombre: [0, 15, 70, 120], accessoires: [{ type: "tapis", p0: [0, 0, 15] }],
        muscles: { p: ["fessiers", "obliques"], s: ["lombaires"] }, ...tenue(P(0), P(1)) }); }
    // LOT 377 : assis en tailleur — chaque pied sous le genou opposé ; tenue dos long (lotus, tailleur) ou mains qui avancent au sol, buste penché depuis les hanches
    { const JT = { G: { ik: [-13, 6, 20], pole: [1, 0.25, 0.2], pied: [0, 0, 60] }, D: { ik: [13, 6, 27], pole: [-1, 0.25, 0.2], pied: [0, 0, -60] } };
      const P = u => ({ racine: { p: [0, 12, 0], r: [-4 + 34 * u, 0, 0] }, colonne: col(-2 + 12 * u, 12 * u, 8 * u), jambes: copie(JT),
        bras: u ? bras2({ ik: [15, 4, 32 + 36 * u], pole: [1, 0.3, 0], main: MAIN_SOL }) : bras2({ ik: [17, 16, 28], pole: [1, -0.3, 0], ...PRISE }) });
      const base = { vue: "face", camera: { cible: [0, 30, 20], dist: 380, el: 16 }, ombre: [0, 15, 90, 100], accessoires: [{ type: "tapis", p0: [0, 0, 20] }] };
      E("tailleur-penche-avant", { nom: "Assis en tailleur, penché en avant", recalageDe: "tailleur-penche-avant", ...base, vue: "3/4",
        muscles: { p: ["lombaires", "fessiers"], s: ["dorsaux"] }, ...tenue(P(0), P(1)) });
      E("assis-tailleur", { nom: "Assis en tailleur, dos long", recalageDe: "assis-tailleur", ...base,
        muscles: { p: ["lombaires"], s: ["adducteurs"] }, ...tenue(P(0), { ...P(0), colonne: col(-6, -4, 0) }) }); }
    // LOT 378 : posture du héros — à genoux, genoux serrés, pieds écartés, les fesses descendent entre les talons, mains sur les cuisses, dos long
    { const P = (c, y) => ({ racine: { p: [0, y, -10], r: [-2, 0, 0] }, colonne: c, bras: bras2({ ik: [11, y + 6, 16], pole: [1, -0.3, 0], ...PRISE }),
        jambes: jambes2({ ik: [19, 6, -18], pole: [-0.2, 0.5, 1], pied: [165, 0, 0] }) });
      E("posture-heros", { nom: "Posture du héros (assis entre les talons)", vue: "3/4", recalageDe: "posture-heros", camera: { cible: [0, 45, 0], dist: 380, el: 12 },
        ombre: [0, 0, 70, 110], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["quadriceps"], s: ["flechisseurs"] },
        ...tenue(P(col(2, 2, 2), 28), P(col(-4, -4, 0), 22)) }); }
    // LOT 379 : étirement des abducteurs debout — la jambe droite croise derrière la gauche, les hanches glissent vers la droite, le buste penche un peu à gauche, mains sur les hanches
    { const b = EXERCICES["flexion-laterale-bras-le-long"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [-7 * u, 99 - 1.5 * u, 0], r: [0, 0, 0] };
        k.colonne = { lomb: { flex: 0, lat: 12 * u }, thorax: { flex: 0, lat: 8 * u }, cou: { flex: 0, lat: -4 * u } };
        k.jambes = { G: { ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: { ik: [-12 + 30 * u, 8, 3 - 16 * u], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) } };
        k.bras = bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }, { ik: [-19, 110, 2], pole: [-1, -0.3, -1] }); for (const c of ['G', 'D']) k.bras[c].ik[0] -= 7 * u; return k; };   // mains sur les hanches
      E("abducteurs-jambe-croisee", { ...copie(b), nom: "Étirement des abducteurs debout, jambe croisée derrière", recalageDe: "abducteurs-jambe-croisee", erreur: undefined,
        accessoires: [], duree: 8, reps: 3, affiche: 0.5, vue: "face", camera: { cible: [0, 92, 0], dist: 500, el: 6 }, muscles: { p: ["abducteurs", "fessiers"], s: [] },
        tempo: [[0, "Debout, croiser la jambe droite derrière la gauche"], [0.25, "Pousser les hanches vers la droite · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["abducteurs-jambe-croisee"].erreur; delete EXERCICES["abducteurs-jambe-croisee"].clesFemme; }
    // LOT 381 : étirement des abdominaux à genoux — à genoux, buste droit, mains sur les reins ; les hanches avancent et le buste se cambre en arrière
    { const cb = EXERCICES["cambrure-debout"], kc = cb.cles.find(k => k.colonne.lomb.flex < -10) || cb.cles[2], kv = EXERCICES["chat-vache"].cles[0];
      const P = (t, u) => ({ t, racine: { p: [0, 53.4, -2 + 6 * u], r: [0, 0, 0] }, colonne: col(-16 * u, -12 * u, -14 * u), bras: copie(kc.bras), jambes: copie(kv.jambes) });
      E("abdos-cambre-genoux", { nom: "Étirement des abdominaux à genoux, mains sur les reins", recalageDe: "abdos-cambre-genoux", vue: "profil", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 55, -10], dist: 400, el: 6 }, ombre: [0, -10, 70, 110], accessoires: [{ type: "tapis", p0: [0, 0, -15] }],
        muscles: { p: ["abdominaux", "flechisseurs"], s: [] },
        tempo: [[0, "À genoux, mains sur les reins"], [0.25, "Avancer les hanches, cambrer doucement · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 382 : genou contre la poitrine assis — jambe gauche tendue au sol, les deux mains ramènent le genou droit vers la poitrine, dos droit
    { const P = u => ({ racine: { p: [0, 12, 0], r: [-8, 0, 0] }, colonne: col(-2, -2, 4),
        bras: bras2({ ik: [-4, 38 + 4 * u, 34 - 6 * u], pole: [1, -0.4, -0.3] }), jambes: { G: { fk: { flex: 85, abd: 4 }, genou: 0, cheville: -5 }, D: { fk: { flex: 134 + 16 * u, abd: 4 }, genou: 100 - 12 * u, cheville: 15 } } });
      E("genou-poitrine-assis-une", { nom: "Genou contre la poitrine, assis (une jambe)", vue: "profil", recalageDe: "genou-poitrine-assis-une", camera: { cible: [0, 30, 20], dist: 380, el: 12 },
        ombre: [0, 20, 70, 130], accessoires: [{ type: "tapis", p0: [0, 0, 20] }], muscles: { p: ["fessiers"], s: ["lombaires"] }, ...tenue(P(0), P(1)) }); }
    // LOT 383 : rotateurs de l'épaule, main dans le dos — main droite dans le bas du dos, la main gauche tient le poignet droit et le remonte doucement vers les omoplates
    { const b = EXERCICES["flexion-laterale-bras-le-long"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.colonne = col(0, 0, 0);
        k.bras = { D: { ik: [-6 + 6 * u, 92 + 24 * u, -15], pole: [-1, -0.6, 0.1] }, G: { ik: [3 + 6 * u, 92 + 22 * u, -17], pole: [1, -0.3, 0.2] } }; return k; };
      E("main-dans-le-dos", { ...copie(b), nom: "Étirement de l'épaule, main dans le dos remontée", recalageDe: "main-dans-le-dos", erreur: undefined, accessoires: [],
        duree: 8, reps: 3, affiche: 0.5, vue: "dos", camera: { cible: [0, 110, 0], dist: 400, el: 6 }, muscles: { p: ["deltoides"], s: ["pectoraux"] },
        tempo: [[0, "Main droite dans le bas du dos, la main gauche tient le poignet"], [0.25, "Remonter doucement la main vers les omoplates"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["main-dans-le-dos"].erreur; delete EXERCICES["main-dans-le-dos"].clesFemme; }
    // LOT 384 : étirement de l'épaule, serviette dans le dos — bras droit plié au-dessus de la tête (main entre les omoplates), la main gauche monte par le bas du dos à sa rencontre
    { const b = EXERCICES["etirement-triceps"];
      const BAS = { G: { ik: [3, 112, -16], pole: [1, -0.6, 0.1] }, D: copie(b.cles[1].bras.D) };
      E("serviette-dans-le-dos", { ...copie(b), nom: "Étirement de l'épaule, serviette dans le dos", recalageDe: "serviette-dans-le-dos", vue: "dos", camera: { cible: [0, 120, 0], dist: 400, el: 6 },
        muscles: { p: ["triceps", "deltoides"], s: ["pectoraux"] },
        tempo: [[0, "Un bras plié au-dessus de la tête, l'autre derrière le dos"], [0.25, "Rapprocher les mains le long de la serviette · respirer"], [0.85, "Relâcher"]],
        cles: b.cles.map((k, i) => { const n = copie(k); if (i === 1 || i === 2) n.bras = copie(BAS); return n; }) });
      delete EXERCICES["serviette-dans-le-dos"].erreur; delete EXERCICES["serviette-dans-le-dos"].clesFemme; }
    // LOT 385 : adducteurs à quatre pattes, jambe sur le côté — la jambe droite tendue sur le côté pied à plat, puis les hanches reculent vers le talon gauche
    { const b = EXERCICES["chat-vache"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 55 - 5 * u, -12 * u], r: [90 - 22 * u, 0, 0] }; k.colonne = col(0, 0, 0);
        k.jambes.D = { ik: [-78, 6, -45 - 4 * u], pole: [0, 1, 0.3], pied: PIED_PLAT(-30) }; return k; };
      E("adducteurs-quatre-pattes", { ...copie(b), nom: "Étirement des adducteurs à quatre pattes, jambe sur le côté", recalageDe: "adducteurs-quatre-pattes", vue: "face",
        camera: { cible: [-20, 40, -10], dist: 420, el: 14 }, muscles: { p: ["adducteurs"], s: ["ischios"] }, duree: 8, reps: 3, affiche: 0.5,
        tempo: [[0, "À quatre pattes, jambe droite tendue sur le côté"], [0.25, "Reculer les hanches vers le talon · dos droit"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 386 : adducteurs debout, pied sur un banc sur le côté — jambe droite tendue posée sur le banc, mains sur les hanches, le poids glisse vers le banc
    { const b = EXERCICES["flexion-laterale-bras-le-long"], k0 = b.cles[0];
      const BANC = { type: "machine", pieces: [{ b: [40, 4, 36], p: [-100, 44, 0], m: "cuir" }, { b: [4, 42, 30], p: [-116, 21, 0], m: "cadre" }, { b: [4, 42, 30], p: [-84, 21, 0], m: "cadre" }] };
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [-2 - 10 * u, 94 - 3 * u, 0], r: [0, 0, 0] }; k.colonne = col(0, 0, 0);
        k.jambes = { G: { ik: [16, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: { ik: [-96 + 6 * u, 54, 0], pole: [0, 1, 0.2], pied: [0, 0, 0] } };
        k.bras = bras2({ ik: [22, 98, 0], pole: [1, -0.3, -1] }); for (const c of ["G", "D"]) k.bras[c].ik[0] -= 2 + 10 * u; return k; };
      E("adducteurs-pied-banc", { ...copie(b), nom: "Étirement des adducteurs debout, pied sur un banc", recalageDe: "adducteurs-pied-banc", erreur: undefined, accessoires: [BANC],
        duree: 8, reps: 3, affiche: 0.5, vue: "face", camera: { cible: [-40, 85, 0], dist: 540, el: 6 }, muscles: { p: ["adducteurs"], s: ["ischios"] },
        tempo: [[0, "Debout, jambe droite tendue posée sur le banc"], [0.25, "Glisser le poids vers le banc, buste droit"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["adducteurs-pied-banc"].erreur; delete EXERCICES["adducteurs-pied-banc"].clesFemme; }
    // LOT 387 : étirement du tibia debout — le dessus du pied droit posé au sol derrière (orteils repliés), on plie un peu la jambe d'appui pour appuyer la cheville vers le sol
    { const b = EXERCICES["flexion-laterale-bras-le-long"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 99 - 3 * u, 0], r: [0, 0, 0] }; k.colonne = col(0, 0, 0);
        k.jambes = { G: { ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: u ? { ik: [-12, 6, -30], pole: [0, 0, 1], pied: [-60, 0, 0] } : copie(k0.jambes.D) };
        k.bras = bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }, { ik: [-20, 100, 2], pole: [-1, -0.3, -1] }); return k; };
      E("tibia-debout", { ...copie(b), nom: "Étirement du tibia debout, dessus du pied au sol", recalageDe: "tibia-debout", erreur: undefined, accessoires: [],
        duree: 8, reps: 3, affiche: 0.5, vue: "profil", camera: { cible: [0, 70, -10], dist: 460, el: 6 }, muscles: { p: ["tibial"], s: ["quadriceps"] },
        tempo: [[0, "Debout, mains sur les hanches"], [0.25, "Poser le dessus du pied derrière, appuyer doucement · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["tibia-debout"].erreur; delete EXERCICES["tibia-debout"].clesFemme; }
    // LOT 388 : étirement du mollet accroupi — accroupi, mains au sol devant, le pied droit recule et le talon descend vers le sol
    { const b = EXERCICES["squat-profond-coudes"], k1 = b.cles[1];
      const P = (t, u) => { const k = copie(k1); k.t = t; k.racine = { p: [0, 38 + 8 * u, -8 + 12 * u], r: [30 + 12 * u, 0, 0] };
        k.bras = bras2({ ik: [15, 3, 42 + 4 * u], pole: [0.3, 1, -0.3], main: MAIN_SOL }); k.jambes.D.ik = [-16, 8, 4 - 70 * u]; k.jambes.D.pole = [-0.4, 0, 1]; k.jambes.D.pied = [0, -10, 0]; return k; };
      E("mollet-accroupi", { ...copie(b), nom: "Étirement du mollet accroupi, pied en arrière", recalageDe: "mollet-accroupi", vue: "profil", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 35, 0], dist: 400, el: 8 }, muscles: { p: ["mollets"], s: ["ischios"] },
        tempo: [[0, "Accroupi, mains au sol devant"], [0.25, "Reculer un pied, talon vers le sol · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      delete EXERCICES["mollet-accroupi"].erreur; delete EXERCICES["mollet-accroupi"].clesFemme; }
    // LOT 390 : étirement en banane allongé — sur le dos, bras tendus au-dessus de la tête ; le haut du corps et les jambes glissent du même côté (le corps fait un arc), puis de l'autre
    { const b = EXERCICES["flexion-nuque-allonge"], k0 = b.cles[0];
      const P = (t, l) => { const k = copie(k0); k.t = t; k.colonne = { lomb: { flex: 0, lat: l * 0.55, rot: 0 }, thorax: { flex: 0, lat: l * 0.45, rot: 0 }, cou: { flex: 0, lat: l * 0.2 } };
        k.bras = { G: { fk: { flex: 170, abd: 8 - l * 0.4 }, coude: 6 }, D: { fk: { flex: 170, abd: 8 + l * 0.4 }, coude: 6 } };
        k.jambes = { G: { fk: { flex: 0, abd: 4 + l * 0.6 }, genou: 2, cheville: 30 }, D: { fk: { flex: 0, abd: 4 - l * 0.6 }, genou: 2, cheville: 30 } }; return k; };
      E("banane-allonge", { ...copie(b), nom: "Étirement en banane, allongé sur le dos", recalageDe: "banane-allonge", vue: "face", duree: 10, reps: 2, affiche: 0.25,
        camera: { cible: [0, 10, 0], dist: 480, el: 70 }, muscles: { p: ["obliques"], s: ["dorsaux"] },
        tempo: [[0, "Allongé sur le dos, bras au-dessus de la tête"], [0.25, "Glisser le buste et les jambes du même côté · respirer"], [0.75, "Puis de l'autre côté"]],
        cles: [P(0, 0), P(0.25, 30), P(0.45, 30), P(0.55, 0), P(0.75, -30), P(0.92, -30), P(0.99, 0)] }); }
    // LOT 391 : ouverture des épaules assis — assis sur la chaise, mains posées derrière sur le siège, doigts vers l'arrière ; les épaules descendent et reculent, la poitrine s'ouvre
    { const b = EXERCICES["flexion-extension-nuque"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.colonne = col(-4 * u, -12 * u, -6 * u);
        k.bras = bras2({ ik: [17, 47, -24 - 2 * u], pole: [0.3, 0.2, -1], main: MAIN_SOL }); return k; };
      E("ouverture-epaules-assis", { ...copie(b), nom: "Ouverture des épaules assis, mains derrière sur le siège", recalageDe: "ouverture-epaules-assis", vue: "3/4", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 85, -5], dist: 360, el: 8 }, muscles: { p: ["pectoraux", "deltoides"], s: ["biceps"] },
        tempo: [[0, "Assis, mains derrière sur le siège"], [0.25, "Descendre et reculer les épaules, ouvrir la poitrine · respirer"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 392 : jambes au mur — allongé sur le dos, fesses près du mur, jambes tendues à la verticale contre le mur ; elles s'écartent lentement sur les côtés
    { const b = EXERCICES["flexion-nuque-allonge"], k0 = b.cles[0];
      const MUR = { type: "machine", pieces: [{ b: [160, 130, 4], p: [0, 65, 16], m: "cadre" }] };
      const P = (t, u) => { const k = copie(k0); k.t = t; k.bras = bras2({ fk: { flex: 0, abd: 75 }, coude: 4 });
        k.jambes = { G: { fk: { flex: 88, abd: 4 + 36 * u }, genou: 2, cheville: 10 }, D: { fk: { flex: 88, abd: 4 + 36 * u }, genou: 2, cheville: 10 } }; return k; };
      E("jambes-au-mur", { ...copie(b), nom: "Jambes au mur, écartées sur les côtés", recalageDe: "jambes-au-mur", vue: "profil", duree: 10, reps: 2, affiche: 0.5, accessoires: [{ type: "tapis", p0: [0, 0, -40] }, MUR],
        camera: { cible: [0, 40, 0], dist: 440, el: 14 }, muscles: { p: ["adducteurs"], s: ["ischios"] },
        tempo: [[0, "Allongé, jambes tendues contre le mur"], [0.3, "Laisser les jambes s'écarter doucement · respirer"], [0.85, "Les ramener"]],
        cles: [P(0, 0), P(0.3, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 393 : genou qui tombe sur le côté, allongé — sur le dos, jambe gauche tendue ; le genou droit plié tombe lentement vers l'extérieur, plante du pied contre la jambe gauche
    { const b = EXERCICES["flexion-nuque-allonge"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.bras = bras2({ fk: { flex: 0, abd: 20 }, coude: 4 });
        k.jambes.D = { fk: { flex: 48 - 8 * u, abd: 6 + 46 * u, rot: 70 * u }, genou: 95, cheville: 20 }; return k; };
      E("genou-cote-allonge", { ...copie(b), nom: "Genou qui tombe sur le côté, allongé sur le dos", recalageDe: "genou-cote-allonge", vue: "face", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 15, 0], dist: 440, el: 45 }, muscles: { p: ["adducteurs"], s: [] },
        tempo: [[0, "Sur le dos, genou droit plié"], [0.3, "Laisser le genou tomber vers l'extérieur · respirer"], [0.85, "Le ramener"]],
        cles: [P(0, 0), P(0.3, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 395 : étirement aux barres parallèles — debout derrière les barres, mains sur le bout des barres, on recule et on penche le buste bras tendus pour descendre la poitrine (épaules)
    { const b = EXERCICES["dips-barres"], kb = b.cles[0];
      const P = (t, u) => ({ t, racine: { p: [0, 96 - 4 * u, -118 - 8 * u], r: [10 + 62 * u, 0, 0] }, colonne: col(0, -6 * u, -8 * u),
        jambes: jambes2({ ik: [12, 8, -122], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }),
        bras: { G: { ...copie(kb.bras.G), ik: [24, 113, -18], pole: [0.2, -1, 0] }, D: { ...copie(kb.bras.D), ik: [-24, 113, -18], pole: [-0.2, -1, 0] } } });
      E("etirement-barres-paralleles", { nom: "Étirement des épaules aux barres parallèles", recalageDe: "etirement-barres-paralleles", vue: "profil", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 85, -55], dist: 540, el: 8 }, ombre: [0, -70, 80, 140], accessoires: copie(b.accessoires), muscles: { p: ["pectoraux", "dorsaux"], s: ["deltoides"] },
        tempo: [[0, "Debout derrière les barres, mains sur les barres"], [0.3, "Pencher le buste, bras tendus, poitrine vers le sol · respirer"], [0.85, "Remonter"]],
        cles: [P(0, 0), P(0.3, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 398 : posture du guerrier II — pieds très écartés, pied gauche tourné vers l'extérieur, genou gauche plié au-dessus de la cheville, buste droit, bras tendus à l'horizontale, regard vers la main gauche
    { const P = (t, u) => ({ t, racine: { p: [8 + 4 * u, 89.5 - 13.5 * u, 0], r: [0, 0, 0] }, colonne: { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 0, lat: 0, rot: 55 * u } },
        bras: bras2({ fk: { flex: 0, abd: 8 + 80 * u }, coude: 4 }),
        jambes: { G: { ik: [58, 8, 4], pole: [1, 0, 0.5], pied: [0, 10 + 50 * u, 0] }, D: { ik: [-44, 8, 0], pole: [-0.3, 0, 1], pied: [0, -10, 0] } } });
      E("guerrier-2", { nom: "Posture du guerrier II", recalageDe: "guerrier-2", vue: "face", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [8, 90, 0], dist: 520, el: 6 }, ombre: [8, 0, 120, 60], muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "deltoides"] },
        tempo: [[0, "Pieds très écartés, pied avant tourné vers l'extérieur"], [0.25, "Plier le genou avant, bras à l'horizontale, regard vers la main avant · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 399 : équilibre sur une jambe — debout sur la jambe gauche, mains sur les hanches ; tenue (pied droit levé, genou fléchi) ou étoile (le pied droit touche devant, sur le côté, derrière)
    { const MH = x => { const m = bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }); m.G.ik[0] = 22 + x; m.D.ik = [-20 + x, 100, 2]; m.D.pole = [-1, -0.3, -1]; return m; };   // mains sur les hanches, qui suivent le bassin
      const P = (t, d) => ({ t, racine: { p: [d ? 4 : 0, 98, 0], r: [0, 0, 0] }, colonne: col(0, 0, 0), bras: MH(d ? 4 : 0),
        jambes: { G: { ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) }, D: d || { ik: [-12, 8, 3], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) } } });
      const LEVE = { fk: { flex: 28, abd: 2 }, genou: 70, cheville: 10 };
      const TAP = (x, z) => ({ ik: [x, 9, z], pole: [-0.2, 0, 1], pied: PIED_PLAT(-6) });
      const base = { vue: "face", camera: { cible: [0, 95, 0], dist: 440, el: 6 }, ombre: [0, 0, 80, 80], accessoires: [] };
      E("equilibre-une-jambe", { nom: "Équilibre sur une jambe", recalageDe: "equilibre-une-jambe", ...base, vue: "3/4", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["fessiers"], s: ["mollets", "abdominaux"] },
        tempo: [[0, "Debout, pieds joints"], [0.2, "Lever un pied, genou fléchi, regard fixe · tenir"], [0.85, "Reposer"]],
        cles: [P(0, null), P(0.2, LEVE), P(0.85, LEVE), P(0.97, null)] });
      E("equilibre-etoile", { nom: "Équilibre en étoile (touches devant, côté, derrière)", recalageDe: "equilibre-etoile", ...base, duree: 8, reps: 4, affiche: 0.38,
        muscles: { p: ["fessiers"], s: ["mollets", "abducteurs"] },
        tempo: [[0, "Debout sur une jambe, genou souple"], [0.12, "Toucher devant"], [0.38, "Sur le côté"], [0.64, "Derrière"]],
        cles: [P(0, LEVE), P(0.12, TAP(-14, 40)), P(0.25, LEVE), P(0.38, TAP(-52, 4)), P(0.51, LEVE), P(0.64, TAP(-16, -38)), P(0.77, LEVE), P(0.97, LEVE)] }); }
    // LOT 401 : étirement du quadriceps allongé sur le côté — tête sur le bras du dessous, la main du dessus tire la cheville du dessus vers la fesse
    { const b = EXERCICES["abduction-allonge"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine.p[1] += 1;
        if (u) { k.jambes.D = { ik: [-6, 36, -20], pole: [-1, 0, 0.2], pied: [0, 0, 0] }; k.bras.D = { ik: [-4, 38, -24], pole: [0.2, 1, -0.6] }; } return k; };
      E("quadriceps-allonge-cote", { ...copie(b), nom: "Étirement du quadriceps allongé sur le côté", recalageDe: "quadriceps-allonge-cote", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["quadriceps"], s: ["psoas"] },
        tempo: [[0, "Allongé sur le côté, tête sur le bras"], [0.25, "Attraper la cheville du dessus, talon vers la fesse, hanche poussée vers l'avant · tenir"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 403 : savasana (allongé sur le dos, bras écartés paumes vers le haut, jambes relâchées, respiration lente) et posture de la montagne (debout, pieds joints, bras le long du corps, respiration)
    { const b = EXERCICES["genou-poitrine"], k0 = b.cles[0];
      const S = (t, r) => { const k = copie(k0); k.t = t; k.racine.p[1] -= 4; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: -2 * r, rot: 0 }, cou: { flex: 4 } };
        k.bras = bras2({ fk: { flex: -4, abd: 26, rot: 60 }, coude: 8, poignet: 0 }); k.jambes = jambes2({ fk: { flex: 2, abd: 8, rot: -18 }, genou: 4, cheville: 25 }); return k; };
      E("savasana", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Savasana (posture du cadavre)", recalageDe: "savasana", duree: 8, reps: 3, affiche: 0.25, vue: "3/4",
        camera: { cible: [0, 20, 10], dist: 360, el: 30 }, muscles: { p: [], s: ["diaphragme"] },
        tempo: [[0, "Allongé sur le dos, bras écartés paumes vers le haut"], [0.1, "Inspirer lentement"], [0.55, "Expirer, tout relâcher"]],
        cles: [S(0, 0), S(0.45, 1), S(0.97, 0)] });
      const M = (t, r, h) => ({ t, racine: { p: [0, 98 + 0.3 * r, 0], r: [0, 0, 0] }, colonne: { lomb: { flex: 0, rot: 0 }, thorax: { flex: -3 * r, rot: 0 }, cou: { flex: 0 } },
        bras: bras2({ fk: { flex: h ? 175 : 0, abd: h ? 5 : 6 }, coude: 4 }), jambes: jambes2({ ik: [8, 8, 3], pole: [0.1, 0, 1], pied: PIED_PLAT(2) }) });
      E("posture-montagne", { nom: "Posture de la montagne", recalageDe: "posture-montagne", vue: "face", duree: 8, reps: 2, affiche: 0.45,
        camera: { cible: [0, 95, 0], dist: 440, el: 6 }, ombre: [0, 0, 70, 70], muscles: { p: [], s: ["abdominaux", "fessiers"] },
        tempo: [[0, "Debout, pieds joints, bras le long du corps"], [0.1, "Inspirer en grandissant le dos"], [0.55, "Expirer, épaules basses"]],
        cles: [M(0, 0, 0), M(0.45, 1, 0), M(0.97, 0, 0)] }); }
    // LOT 405 : W, T, Y à plat ventre — bras décollés du sol, omoplates serrées : W (coudes pliés), T (bras en croix), Y (bras en V au-dessus de la tête)
    { const b = EXERCICES["superman"], k0 = b.cles[0];
      const W = { fk: { flex: -12, abd: 45, rot: 85 }, coude: 105, poignet: 0 }, T = { fk: { flex: -14, abd: 88, rot: 60 }, coude: 4, poignet: 0 }, Y = { fk: { flex: -12, abd: 145, rot: 30 }, coude: 4, poignet: 0 };
      const P = (t, a) => { const k = copie(k0); k.t = t; k.racine.p[1] += 2; k.colonne = { lomb: { flex: -4, rot: 0 }, thorax: { flex: -5, rot: 0 }, cou: { flex: -4 } }; k.bras = bras2(copie(a)); return k; };
      E("wty-plat-ventre", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "W, T, Y à plat ventre", recalageDe: "wty-plat-ventre", duree: 9, reps: 4, affiche: 0.25,
        vue: "face", camera: { cible: [0, 10, 20], dist: 380, el: 62 }, muscles: { p: ["trapezes", "rhomboides"], s: ["deltoides", "lombaires"] },
        tempo: [[0, "À plat ventre, bras en W, coudes décollés"], [0.2, "Ouvrir en T, pouces vers le haut"], [0.45, "Revenir en W"], [0.7, "Monter en Y"], [0.92, "Revenir en W"]],
        cles: [P(0, W), P(0.2, T), P(0.32, T), P(0.45, W), P(0.7, Y), P(0.82, Y), P(0.97, W)] }); }
    // LOT 406 : posture du chiot — à quatre pattes, les mains avancent loin devant, les hanches restent au-dessus des genoux, la poitrine descend vers le sol, front au sol
    { const b = EXERCICES["chat-vache"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 55 - 7.5 * u, 0], r: [32.4 + 62 * u, 0, 0] };
        k.colonne = { lomb: { flex: 34 - 20 * u, rot: 0 }, thorax: { flex: 30 - 28 * u, rot: 0 }, cou: { flex: 34 - 30 * u } };
        for (const [c, x] of [['G', 17], ['D', -17]]) k.bras[c] = { ik: [x, 4 + 12 * u * (1 - u), 44 + 50 * u], pole: u ? [0, 1, 0.3] : [0, 0, -1], main: [90, 180, 0] }; return k; };
      E("posture-chiot", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Posture du chiot", recalageDe: "posture-chiot", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["dorsaux", "deltoides"], s: ["lombaires"] },
        tempo: [[0, "À quatre pattes, hanches au-dessus des genoux"], [0.25, "Avancer les mains, poitrine vers le sol, front au sol · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.12, 0.5), P(0.25, 1), P(0.85, 1), P(0.91, 0.5), P(0.97, 0)] });
      EXERCICES["posture-chiot"].clesFemme = EXERCICES["posture-chiot"].cles.map(k => { const c = copie(k); if (c.t < 0.05 || c.t > 0.95) c.racine.p[1] -= 2; return c; }); }
    // LOT 407 : l'aiguille — à quatre pattes, le bras droit glisse sous le bras gauche, paume vers le haut, épaule droite et tempe vers le sol, le coude gauche se plie
    { const b = EXERCICES["chat-vache"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 55 - 6 * u, 0], r: [90 + 12 * u, 0, 0] };
        k.colonne = { lomb: { flex: 0, lat: 0, rot: 15 * u }, thorax: { flex: 0, lat: 0, rot: 55 * u }, cou: { flex: 0, lat: 0, rot: 25 * u } };
        k.bras.D = u ? { ik: [-17 + 55 * u, 5.5, 44 - 10 * u], pole: [0, 1, 0.3], main: [90, 0, 0] } : copie(k0.bras.D); return k; };
      E("aiguille-quatre-pattes", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "L'aiguille (enfiler le bras sous l'autre)", recalageDe: "aiguille-quatre-pattes", vue: "face", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 35, 20], dist: 400, el: 18 }, muscles: { p: ["trapezes", "rhomboides"], s: ["obliques", "deltoides"] },
        tempo: [[0, "À quatre pattes"], [0.25, "Glisser le bras droit sous le gauche, épaule et tempe au sol · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.12, 0.5), P(0.25, 1), P(0.85, 1), P(0.91, 0.5), P(0.97, 0)] }); }
    // LOT 408 : étirement du canapé — genou arrière au sol contre le canapé (une caisse), tibia arrière vertical contre la caisse, buste droit, bassin qui avance
    { const b = EXERCICES["fente-basse-bras-haut"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 50, -24 + 6 * u], r: [4 - 8 * u, 0, 0] };
        k.bras = bras2({ fk: { flex: 10 + 150 * u, abd: 12 }, coude: 10 });
        k.jambes.D = { fk: { flex: -38 - 6 * u, abd: 0 }, genou: 150, cheville: -40 }; return k; };
      E("etirement-canape", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Étirement du canapé (psoas, pied arrière surélevé)", recalageDe: "etirement-canape", duree: 10, reps: 2, affiche: 0.5,
        accessoires: [{ type: "tapis", p0: [0, 0, -25] }, { type: "marche", p0: [0, 0, -71], h: 45, p: 36, l: 64 }],
        camera: { cible: [0, 55, -30], dist: 460, el: 6 }, muscles: { p: ["quadriceps", "psoas"], s: ["fessiers"] },
        tempo: [[0, "Genou arrière au sol contre le canapé, tibia appuyé dessus"], [0.25, "Redresser le buste, serrer la fesse, bassin vers l'avant · respirer"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 409 : livre ouvert — allongé sur le côté, hanches et genoux pliés à 90°, bras tendus devant ; le bras du dessus s'ouvre vers l'arrière, le haut du dos tourne, regard qui suit
    { const b = EXERCICES["abduction-allonge"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t;
        k.colonne = { lomb: { flex: 0, lat: 0, rot: (-70) * 0.2 * u }, thorax: { flex: 0, lat: 0, rot: (-70) * 0.8 * u }, cou: { flex: 0, lat: -10, rot: (-70) * 0.5 * u } };
        k.jambes = jambes2({ fk: { flex: 85, abd: 0 }, genou: 95, cheville: 10 });
        k.bras.G = { fk: { flex: 85, abd: 0 }, coude: 6 }; k.bras.D = { fk: { flex: 85 * (1 - u) - 40 * u, abd: 88 * u }, coude: 6 }; k.racine.p[1] += 3 * (1 - u) - 4.5 * u; return k; };
      E("livre-ouvert", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Livre ouvert (rotation du haut du dos, allongé sur le côté)", recalageDe: "livre-ouvert", duree: 6, reps: 8, affiche: 0.45,
        vue: "face", muscles: { p: ["pectoraux", "obliques"], s: ["deltoides"] },
        tempo: [[0, "Allongé sur le côté, genoux pliés, bras tendus devant"], [0.15, "Ouvrir le bras du dessus vers l'arrière, regard qui suit · 2 s"], [0.6, "Refermer"]],
        cles: [P(0, 0), P(0.2, 0.5), P(0.4, 1), P(0.55, 1), P(0.75, 0.5), P(0.95, 0)] });
      EXERCICES["livre-ouvert"].clesFemme = EXERCICES["livre-ouvert"].cles.map(k => { const c = copie(k); c.racine.p[1] -= { 0: 2, 0.2: 1.6, 0.4: 0.8, 0.55: 0.8, 0.75: 2, 0.95: 2 }[c.t] || 0; return c; }); }
    // LOT 410 : chaturanga — depuis la planche bras tendus, descendre à mi-hauteur coudes serrés le long du corps (épaules à hauteur des coudes), tenir, remonter
    { const b = EXERCICES["pompe"], H = b.cles[0], B = b.cles[1];
      const M = copie(B); M.racine = { p: H.racine.p.map((v, i) => (v + B.racine.p[i]) / 2), r: H.racine.r.map((v, i) => (v + B.racine.r[i]) / 2) };
      const P = (t, k0, dy) => { const k = copie(k0); k.t = t; k.racine.p[1] += dy;
        for (const [c, x] of [['G', 17], ['D', -17]]) k.bras[c] = { ...k.bras[c], ik: [x, 3, 36], pole: [0.15 * Math.sign(x), 0.2, -1] }; return k; };
      E("chaturanga", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Chaturanga (planche basse, coudes serrés)", recalageDe: "chaturanga", duree: 8, reps: 3, affiche: 0.5, vue: "profil",
        muscles: { p: ["triceps", "pectoraux"], s: ["abdominaux", "deltoides"] },
        tempo: [[0, "Planche bras tendus, mains sous les épaules"], [0.2, "Descendre coudes serrés, épaules à hauteur des coudes · tenir"], [0.8, "Remonter"]],
        cles: [P(0, H, 0), P(0.1, M, 3), P(0.2, B, 5), P(0.8, B, 5), P(0.89, M, 3), P(0.97, H, 0)] }); }
    // LOT 411 : marche du canard — accroupi en squat profond, buste assez droit, bras devant ; petits pas alternés sans remonter (sur place)
    { const b = EXERCICES["squat"], k0 = b.cles[7];
      const PI = (x, z, h) => ({ ik: [x, 8 + h, z], pole: [Math.sign(x) * 0.35, 0, 1], pied: [0, Math.sign(x) * 14, 0] });
      const P = (t, g, d, gh = 0, dh = 0, sx = 0) => { const k = copie(k0); k.t = t; k.racine.p = [sx, 50, -8]; k.jambes = { G: PI(13, g, gh), D: PI(-13, d, dh) }; return k; };
      E("marche-canard", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Marche du canard (accroupi)", recalageDe: "marche-canard", duree: 2, reps: 10, affiche: 0.25, vue: "3/4",
        camera: { cible: [0, 50, 0], dist: 380, el: 8 }, muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "adducteurs"] },
        tempo: [[0, "Rester accroupi, buste droit"], [0.15, "Petit pas en avant avec un pied"], [0.65, "Puis avec l'autre, sans remonter"]],
        cles: [P(0, 14, -10, 0, 0, 2), P(0.25, 14, 2, 0, 8, 4), P(0.5, -10, 14, 0, 0, -2), P(0.75, 2, 14, 8, 0, -4), P(0.97, 14, -10, 0, 0, 2)] }); }
    // LOT 412 : figure 4 debout — sur la jambe gauche, cheville droite posée sur le genou gauche, s'asseoir en arrière (genou d'appui plié), buste penché, mains jointes devant la poitrine
    { const b = EXERCICES["equilibre-une-jambe"], k0 = b.cles[1];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [4, 98 - 16 * u, -10 * u], r: [22 * u, 0, 0] };
        k.colonne = { lomb: { flex: 4 * u, rot: 0 }, thorax: { flex: 4 * u, rot: 0 }, cou: { flex: -10 * u } };
        k.bras = u ? { G: { ik: [16, 60, 20], pole: [1, 0.2, -0.3] }, D: { ik: [-4, 62, 22], pole: [-1, 0.2, -0.3] } } : copie(k0.bras);
        k.jambes.G = { ik: [12, 8, 3], pole: [0.2, 0, 1], pied: PIED_PLAT(6) };
        k.jambes.D = u ? { ik: [9, 55, 15], pole: [-1, 0, 0.3], pied: [0, 0, 0] } : copie(k0.jambes.D); return k; };
      E("figure-4-debout", { ...copie(b), nom: "Figure 4 debout (fessier, en équilibre)", recalageDe: "figure-4-debout", duree: 10, reps: 2, affiche: 0.5, vue: "3/4",
        muscles: { p: ["fessiers"], s: ["quadriceps", "mollets"] },
        tempo: [[0, "Sur une jambe, cheville posée sur le genou d'appui"], [0.25, "S'asseoir en arrière, buste penché, mains jointes · tenir"], [0.85, "Remonter"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 413 : posture de la pyramide — pied gauche devant, pied droit derrière tourné vers l'extérieur, jambes tendues, dos long qui se plie au-dessus de la jambe avant, mains au tibia
    { const P = (t, u) => ({ t, racine: { p: [0, 92 - 6 * u, -4 - 4 * u], r: [72 * u, 0, 0] }, colonne: { lomb: { flex: 8 * u, rot: 0 }, thorax: { flex: 6 * u, rot: 0 }, cou: { flex: -6 + 10 * u } },
        bras: u ? { G: { ik: [14, 26, 36], pole: [0.3, 0, -1] }, D: { ik: [-2, 26, 36], pole: [-0.3, 0, -1] } } : bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }, { ik: [-19, 110, 2], pole: [-1, -0.3, -1] }),
        jambes: { G: { ik: [10, 8, 34], pole: [0.1, 0, 1], pied: PIED_PLAT(2) }, D: { ik: [-12, 8, -42], pole: [-0.1, 0, 1], pied: [0, -35, 0] } } });
      E("pyramide", { nom: "Posture de la pyramide", recalageDe: "pyramide", vue: "profil", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 70, -4], dist: 460, el: 6 }, ombre: [0, 0, 70, 120], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["ischios"], s: ["mollets", "lombaires"] },
        tempo: [[0, "Pied avant, pied arrière tourné vers l'extérieur, mains sur les hanches"], [0.25, "Dos long, se pencher au-dessus de la jambe avant, mains au tibia · respirer"], [0.85, "Remonter"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      EXERCICES["pyramide"].clesFemme = EXERCICES["pyramide"].cles.map(k => { const c = copie(k); if (c.t === 0 || c.t === 0.97) c.racine.p[1] -= 2.2; return c; }); }
    // LOT 414 : chaise en torsion — pieds joints, genoux pliés (chaise), buste tourné vers la droite, coude gauche à l'extérieur du genou droit, mains jointes devant la poitrine
    { const P = (t, u) => ({ t, racine: { p: [0, 98 - 32 * u, -18 * u], r: [40 * u, 0, 0] }, colonne: { lomb: { flex: 0, rot: -12 * u }, thorax: { flex: 4 * u, rot: -48 * u }, cou: { flex: -8 * u, rot: -10 * u } },
        bras: u ? { G: { ik: [-8, 78, 22], pole: [-0.3, -1, 0.3] }, D: { ik: [-11, 80, 22], pole: [0, 1, -0.5] } } : bras2({ fk: { flex: 0, abd: 6 }, coude: 6 }),
        jambes: jambes2({ ik: [8, 8, 3], pole: [0.1, 0, 1], pied: PIED_PLAT(2) }) });
      E("chaise-torsion", { nom: "Chaise en torsion", recalageDe: "chaise-torsion", vue: "3/4", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 80, 0], dist: 440, el: 8 }, ombre: [0, 0, 70, 80], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["quadriceps", "obliques"], s: ["fessiers", "dorsaux"] },
        tempo: [[0, "Debout, pieds joints"], [0.25, "S'asseoir en chaise, tourner le buste, coude à l'extérieur du genou · respirer"], [0.85, "Revenir"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 415 : triangle en torsion — position de la pyramide, main droite au sol à l'extérieur du pied avant (gauche), buste qui tourne vers la gauche, bras gauche vers le plafond, regard vers la main haute
    { const P = (t, u) => ({ t, racine: { p: [0, 92 - 6 * u, -4 - 4 * u], r: [72 * u, 0, 0] }, colonne: { lomb: { flex: 6 * u, rot: 15 * u }, thorax: { flex: 4 * u, rot: 55 * u }, cou: { flex: -6 + 6 * u, rot: 30 * u } },
        bras: u ? { G: { fk: { flex: 0, abd: 92 }, coude: 4 }, D: { ik: [22, 4, 38], pole: [-0.3, 0, -1], main: [90, 180, 0] } } : bras2({ ik: [22, 100, 0], pole: [1, -0.3, -1] }, { ik: [-19, 110, 2], pole: [-1, -0.3, -1] }),
        jambes: { G: { ik: [10, 8, 34], pole: [0.1, 0, 1], pied: PIED_PLAT(2) }, D: { ik: [-12, 8, -42], pole: [-0.1, 0, 1], pied: [0, -35, 0] } } });
      E("triangle-torsion", { nom: "Triangle en torsion", recalageDe: "triangle-torsion", vue: "3/4", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 75, 0], dist: 480, el: 8 }, ombre: [0, 0, 70, 120], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["ischios", "obliques"], s: ["fessiers", "lombaires"] },
        tempo: [[0, "Pied avant, pied arrière tourné vers l'extérieur, mains sur les hanches"], [0.25, "Main opposée au sol à l'extérieur du pied avant, tourner, l'autre bras vers le plafond · respirer"], [0.85, "Remonter"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] });
      EXERCICES["triangle-torsion"].clesFemme = EXERCICES["triangle-torsion"].cles.map(k => { const c = copie(k); if (c.t === 0 || c.t === 0.97) c.racine.p[1] -= 2.2; return c; }); }
    // LOT 416 : bébé heureux — sur le dos, genoux larges vers les aisselles, tibias verticaux, plantes de pieds vers le plafond, mains qui tiennent les pieds ; léger bercement
    { const b = EXERCICES["savasana"], k0 = b.cles[0];
      const P = (t, u, r = 0) => { const k = copie(k0); k.t = t; k.racine.r = [-90, 0, r];
        if (u === 0.5) { k.racine.p[1] -= 0.4; k.jambes = jambes2({ fk: { flex: 110, abd: 12 }, genou: 110, cheville: 0 }); k.bras = bras2({ fk: { flex: 60, abd: 20 }, coude: 30 }); } else if (u) { k.jambes = jambes2({ ik: [28, 52, 20], pole: [1, -0.6, 0.6], pied: [90, 0, 0] }); k.bras = bras2({ ik: [26, 55, 22], pole: [0.6, -0.3, -0.6] }); } return k; };
      E("bebe-heureux", { ...copie(b), clesFemme: undefined, nom: "Bébé heureux", recalageDe: "bebe-heureux", vue: "face", camera: { cible: [0, 30, 10], dist: 380, el: 14 }, duree: 8, reps: 2, affiche: 0.4,
        muscles: { p: ["adducteurs", "fessiers"], s: ["lombaires"] },
        tempo: [[0, "Sur le dos"], [0.2, "Genoux vers les aisselles, attraper les pieds, plantes vers le plafond"], [0.45, "Bercer doucement d'un côté à l'autre"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.1, 0.5), { ...P(0.16, 1), racine: { p: [k0.racine.p[0], k0.racine.p[1] - 1.6, k0.racine.p[2]], r: [-90, 0, 0] } }, P(0.2, 1), P(0.4, 1, 4), P(0.6, 1, -4), P(0.8, 1), P(0.88, 0.5), P(0.97, 0)] }); }
    // LOT 418 : étirement 90-90 — assis au sol, jambe gauche devant (cuisse en diagonale, tibia en travers), jambe droite sur le côté (tibia vers l'arrière), genoux à 90° ; buste qui se penche au-dessus du tibia avant
    { const b = EXERCICES["assis-tailleur"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 12, -4 * u], r: [-4 + 30 * u, 0, 0] };
        k.colonne = { lomb: { flex: 4 * u, rot: 0 }, thorax: { flex: 6 * u, rot: 0 }, cou: { flex: 4 * u } };
        k.jambes = { G: { ik: [4, 7.5, 54], pole: [1, 0.2, 0.6], pied: [0, 0, 60] }, D: { ik: [-56, 7.5, -12], pole: [-1, 0.2, 0.3], pied: [0, 0, -40] } };
        k.bras = u ? bras2({ ik: [16, 6, 40], pole: [1, 0, -0.3], main: [90, 180, 0] }, { ik: [-8, 6, 44], pole: [-1, 0, -0.3], main: [90, 180, 0] }) : bras2({ ik: [24, 6, -6], pole: [1, 0, -0.3], main: [90, 180, 0] }); return k; };
      E("etirement-90-90", { ...copie(b), clesFemme: undefined, nom: "Étirement 90-90 (hanches)", recalageDe: "etirement-90-90", duree: 10, reps: 2, affiche: 0.5, vue: "3/4",
        camera: { cible: [0, 25, 15], dist: 400, el: 22 }, muscles: { p: ["fessiers", "rotateurs de hanche"], s: ["adducteurs"] },
        tempo: [[0, "Assis, jambe avant et jambe arrière pliées à 90°, buste droit"], [0.25, "Se pencher, dos long, au-dessus du tibia avant · respirer"], [0.85, "Se redresser"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 419 : posture de l'aigle — sur la jambe gauche fléchie, cuisse droite croisée par-dessus la gauche, pied droit derrière le mollet gauche ; bras croisés devant le visage, coudes à hauteur des épaules
    { const b = EXERCICES["equilibre-une-jambe"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [3 * u, 98 - 14 * u, -6 * u], r: [14 * u, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: -4 * u, rot: 0 }, cou: { flex: -8 * u } };
        if (u) { k.jambes.G = { ik: [10, 8, 4], pole: [0.1, 0, 1], pied: PIED_PLAT(4) }; k.jambes.D = { ik: [8, 26, -4], pole: [0.5, 0, 1], pied: [30, 0, 0] };
          k.bras = { G: { ik: [-3, 134, 32], pole: [0.2, -1, 0.3] }, D: { ik: [3, 136, 34], pole: [-0.2, -1, 0.3] } }; }
        else k.bras = bras2({ fk: { flex: 0, abd: 6 }, coude: 6 }); return k; };
      E("aigle", { ...copie(b), nom: "Posture de l'aigle", recalageDe: "aigle", duree: 10, reps: 2, affiche: 0.5, vue: "3/4",
        muscles: { p: ["fessiers", "quadriceps"], s: ["deltoides", "rhomboides"] },
        tempo: [[0, "Debout"], [0.25, "Plier, croiser la jambe par-dessus, enrouler les bras · tenir"], [0.85, "Dérouler"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 420 : posture du danseur — sur la jambe gauche, la main droite tient le pied droit derrière, la jambe droite monte vers l'arrière pendant que le buste bascule en avant, bras gauche tendu devant
    { const b = EXERCICES["etirement-quadriceps"], H = b.cles[1];
      const P = (t, u) => { const k = copie(H); k.t = t; k.racine = { p: [2 * u, 99 - 4 * u, 4 * u], r: [38 * u, 0, 0] };
        k.colonne = { lomb: { flex: -4 * u, rot: 0 }, thorax: { flex: -6 * u, rot: 0 }, cou: { flex: -20 * u } };
        k.bras.G = { fk: { flex: 75 + 75 * u, abd: 25 - 15 * u }, coude: 6 };
        if (u) { k.jambes.D = { ik: [-12, 84 + 32 * u, -26 - 26 * u], pole: [-0.2, -1, -0.4], pied: [40, 0, 0] }; k.bras.D = { ...k.bras.D, ik: [-12, 88 + 32 * u, -24 - 26 * u], pole: [-0.5, 0, -1] }; } return k; };
      E("danseur", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Posture du danseur", recalageDe: "danseur", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["quadriceps", "psoas"], s: ["fessiers", "deltoides"] },
        tempo: [[0, "Sur une jambe, attraper le pied arrière"], [0.25, "Pousser le pied dans la main, basculer le buste, bras devant · tenir"], [0.85, "Revenir"]],
        cles: [b.cles[0], { ...copie(b.cles[0]), t: 0.1, jambes: { ...copie(b.cles[0].jambes), D: { ik: [-12, 16, -6], pole: [-0.2, 0, 1], pied: [20, -6, 0] } } }, P(0.22, 0), P(0.4, 1), P(0.8, 1), P(0.9, 0), b.cles[3]] }); }
    // LOT 421 : guerrier humble — fente large (genou avant plié, jambe arrière tendue, pied arrière tourné), mains jointes dans le dos ; le buste plonge à l'intérieur du genou avant, les bras montent derrière
    { const P = (t, u) => ({ t, racine: { p: [-2 * u, 84 - 8 * u, 2], r: [8 + 64 * u, 0, 0] }, colonne: { lomb: { flex: 6 * u, rot: 0 }, thorax: { flex: 6 * u, rot: 0 }, cou: { flex: -4 + 10 * u } },
        bras: bras2({ fk: { flex: -45 - 40 * u, abd: -20 }, coude: 6 }),
        jambes: { G: { ik: [12, 8, 46], pole: [0.25, 0, 1], pied: PIED_PLAT(4) }, D: { ik: [-12, 8, -56], pole: [-0.1, 0, 1], pied: [0, -40, 0] } } });
      E("guerrier-humble", { nom: "Guerrier humble", recalageDe: "guerrier-humble", vue: "3/4", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 70, 0], dist: 480, el: 8 }, ombre: [0, 0, 70, 130], accessoires: [{ type: "tapis", p0: [0, 0, 0] }], muscles: { p: ["quadriceps", "pectoraux"], s: ["deltoides", "fessiers"] },
        tempo: [[0, "Fente, mains jointes dans le dos"], [0.25, "Plonger le buste à l'intérieur du genou avant, bras vers le plafond · respirer"], [0.85, "Se redresser"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 422 : tête de vache — assis, genoux superposés devant, pieds de chaque côté des hanches ; bras droit levé et plié derrière la tête, bras gauche derrière le dos, les mains se rejoignent entre les omoplates
    { const b = EXERCICES["assis-tailleur"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine.r = [-2, 0, 0];
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: -4 * u, rot: 0 }, cou: { flex: 6 * u } };
        k.jambes = { G: { ik: [-22, 7, 2], pole: [-0.2, 0.6, 1], pied: [0, 0, 70] }, D: { ik: [22, 7, -2], pole: [0.2, 0.3, 1], pied: [0, 0, -70] } };
        if (u) k.bras = { D: { fk: { flex: 170, abd: 10 }, coude: 160 }, G: { fk: { flex: -35, abd: 6, rot: -85 }, coude: 130 } }; return k; };
      E("tete-de-vache", { ...copie(b), clesFemme: undefined, nom: "Tête de vache (épaules et hanches)", recalageDe: "tete-de-vache", duree: 10, reps: 2, affiche: 0.5, vue: "dos",
        camera: { cible: [0, 45, 0], dist: 400, el: 12 }, muscles: { p: ["triceps", "fessiers"], s: ["deltoides", "rotateurs de hanche"] },
        tempo: [[0, "Assis, genoux superposés"], [0.25, "Un bras au-dessus de l'épaule, l'autre dans le dos, rejoindre les mains · respirer"], [0.85, "Relâcher"]],
        cles: [P(0, 0), P(0.25, 1), P(0.85, 1), P(0.97, 0)] }); }
    // LOT 423 : battements en grenouille à plat ventre — front sur les mains, jambes légèrement décollées : genoux qui s'ouvrent et se plient (plantes de pieds rapprochées), puis jambes qui se tendent et se resserrent
    { const b = EXERCICES["superman"], k0 = b.cles[0];
      const P = (t, u, alt = 0) => { const k = copie(k0); k.t = t; k.racine.p[1] += 1;
        k.colonne = { lomb: { flex: -3, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -6 } };
        k.bras = bras2({ fk: { flex: 150, abd: 60, rot: -60 }, coude: 140 });
        const J = v => ({ fk: { flex: -8, abd: 4 + 40 * v, rot: 85 * v }, genou: 2 + 90 * v, cheville: -40 });
        k.jambes = { G: J(alt === 2 ? 0 : u), D: J(alt === 1 ? 0 : u) }; return k; };
      const base = { ...copie(b), erreur: undefined, clesFemme: undefined, vue: "3/4", camera: { cible: [0, 12, -20], dist: 380, el: 30 }, muscles: { p: ["fessiers"], s: ["ischios", "lombaires"] } };
      E("battements-grenouille", { ...base, nom: "Battements en grenouille à plat ventre", recalageDe: "battements-grenouille", duree: 2, reps: 12, affiche: 0.3,
        tempo: [[0, "À plat ventre, jambes décollées"], [0.1, "Ouvrir et plier les genoux"], [0.45, "Tendre et serrer les jambes"]],
        cles: [P(0, 0), P(0.3, 1), P(0.55, 1), P(0.9, 0)] });
      E("battements-grenouille-alternes", { ...base, nom: "Battements en grenouille alternés", recalageDe: "battements-grenouille-alternes", duree: 3, reps: 10, affiche: 0.25,
        tempo: [[0, "À plat ventre"], [0.1, "Une jambe s'ouvre et se plie"], [0.55, "Puis l'autre"]],
        cles: [P(0, 0), P(0.25, 1, 1), P(0.5, 0), P(0.75, 1, 2), P(0.97, 0)] }); }
    // LOT 424 : la roue — sur le dos, pieds au sol, mains à plat à côté des oreilles ; pousser bassin et poitrine vers le plafond jusqu'à bras et jambes tendus, dos en arche
    { const b = EXERCICES["pont-fessier"], k0 = b.cles[0];
      const P = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 13.5 + 58 * Math.sqrt(u), 4 * u], r: [-90 - 12 * u, 0, 0] };
        k.colonne = { lomb: { flex: -40 * u * u, rot: 0 }, thorax: { flex: -32 * u * u, rot: 0 }, cou: { flex: 15 - 39 * u * u } };
        k.bras = bras2({ ik: [18, 5, -50 + 4 * u], pole: [0.2, 1, 0.3], main: [90, 0, 0] });
        k.jambes = jambes2({ ik: [15, 8, 42], pole: [0.15, 1, 0], pied: [0, 0, 0] }); return k; };
      E("roue", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "La roue (pont complet)", recalageDe: "roue", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 40, -5], dist: 400, el: 8 }, muscles: { p: ["lombaires", "fessiers"], s: ["deltoides", "triceps", "quadriceps"] },
        tempo: [[0, "Sur le dos, pieds au sol, mains à côté des oreilles"], [0.25, "Pousser bassin et poitrine vers le haut, bras tendus · tenir"], [0.8, "Redescendre doucement"]],
        cles: [P(0, 0), P(0.12, 0.45), P(0.3, 1), P(0.75, 1), P(0.86, 0.45), P(0.97, 0)] }); }
    // LOT 426 : assis sur une chaise (sans charge) — base commune ; développé épaules, développé poitrine, rotations du buste
    { const CH = [{ type: "machine", pieces: [{ b: [42, 4, 40], p: [0, 44, -8], m: "cuir" }, { b: [38, 42, 4], p: [0, 21, -24], m: "cadre" }, { b: [38, 42, 4], p: [0, 21, 8], m: "cadre" }, { b: [42, 44, 4], p: [0, 68, -27], m: "cuir" }] }];
      const A = (t, bras, rot = 0) => ({ t, racine: { p: [0, 53.5, -4], r: [-4, 0, 0] }, colonne: { lomb: { flex: 0, rot: rot * 0.3 }, thorax: { flex: 0, rot: rot * 0.7 }, cou: { flex: 0, rot: rot * 0.2 } },
        bras: copie(bras), jambes: jambes2({ ik: [13, 8, 36], pole: [0.15, 1, 0.2], pied: PIED_PLAT(6) }) });
      const base = { vue: "3/4", camera: { cible: [0, 75, 0], dist: 420, el: 8 }, ombre: [0, 0, 80, 90], accessoires: CH };
      const BAS = bras2({ fk: { flex: 0, abd: 85, rot: 85 }, coude: 90 }), HAUT = bras2({ fk: { flex: 172, abd: 12 }, coude: 5 });
      E("chaise-developpe-epaules", { ...base, nom: "Développé épaules assis sur une chaise (sans charge)", recalageDe: "chaise-developpe-epaules", duree: 3, reps: 12, affiche: 0.45,
        muscles: { p: ["deltoides"], s: ["triceps", "trapezes"] }, tempo: [[0, "Coudes à hauteur d'épaules, mains vers le haut"], [0.1, "Tendre les bras au-dessus de la tête"], [0.5, "Redescendre"]],
        cles: [A(0, BAS), A(0.4, HAUT), A(0.5, HAUT), A(0.95, BAS)] });
      const POIT = bras2({ fk: { flex: 0, abd: 70, rot: 0 }, coude: 95 }), DEV = bras2({ fk: { flex: 85, abd: 12 }, coude: 5 });
      E("chaise-developpe-poitrine", { ...base, nom: "Développé poitrine assis sur une chaise (sans charge)", recalageDe: "chaise-developpe-poitrine", duree: 3, reps: 12, affiche: 0.4,
        muscles: { p: ["pectoraux"], s: ["triceps", "deltoides"] }, tempo: [[0, "Coudes en arrière, mains à hauteur de poitrine"], [0.1, "Pousser les mains devant"], [0.5, "Revenir"]],
        cles: [A(0, POIT), A(0.4, DEV), A(0.5, DEV), A(0.95, POIT)] });
      const MAINS = bras2({ ik: [6, 98, 22], pole: [1, -0.3, 0] });
      E("chaise-rotation-buste", { ...base, nom: "Rotations du buste assis sur une chaise", recalageDe: "chaise-rotation-buste", vue: "face", duree: 3, reps: 10, affiche: 0.25,
        muscles: { p: ["obliques"], s: ["lombaires"] }, tempo: [[0, "Assis droit, mains devant la poitrine"], [0.1, "Tourner le buste d'un côté"], [0.6, "Puis de l'autre"]],
        cles: [A(0, MAINS), A(0.25, MAINS, 40), A(0.5, MAINS), A(0.75, MAINS, -40), A(0.97, MAINS)] }); }
    // LOT 427 : sur la chaise (base du lot 426) — pec deck sans charge, extension des triceps derrière la nuque, bûcheron en diagonale
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, rot = 0) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.colonne = { lomb: { flex: 0, rot: rot * 0.3 }, thorax: { flex: 0, rot: rot * 0.7 }, cou: { flex: 0, rot: rot * 0.2 } }; return k; };
      const base = { vue: b.vue, camera: b.camera, ombre: b.ombre, accessoires: b.accessoires };
      const OUV = bras2({ ik: [44, 128, 4], pole: [1, -1, 0] }), FER = bras2({ ik: [8, 128, 32], pole: [0.2, -1, 0.6] });
      E("chaise-pec-deck", { ...base, nom: "Pec deck assis sur une chaise (sans charge)", recalageDe: "chaise-pec-deck", duree: 3, reps: 12, affiche: 0.4,
        muscles: { p: ["pectoraux"], s: ["deltoides"] }, tempo: [[0, "Bras ouverts, coudes à 90° à hauteur d'épaules"], [0.1, "Rapprocher les coudes devant, serrer la poitrine"], [0.5, "Rouvrir"]],
        cles: [A(0, OUV), A(0.4, FER), A(0.5, FER), A(0.95, OUV)] });
      const PLI = bras2({ fk: { flex: 165, abd: 12 }, coude: 140 }), TEN = bras2({ fk: { flex: 170, abd: 12 }, coude: 6 });
      E("chaise-triceps-nuque", { ...base, nom: "Extension des triceps derrière la nuque, assis sur une chaise", recalageDe: "chaise-triceps-nuque", vue: "profil", duree: 3, reps: 12, affiche: 0.45,
        muscles: { p: ["triceps"], s: [] }, tempo: [[0, "Bras levés, mains derrière la nuque"], [0.1, "Tendre les bras vers le plafond, coudes fixes"], [0.5, "Replier"]],
        cles: [A(0, PLI), A(0.4, TEN), A(0.5, TEN), A(0.95, PLI)] });
      const H = { G: { ik: [30, 138, 22], pole: [1, -0.3, -0.3] }, D: { ik: [26, 136, 24], pole: [-0.3, -1, 0] } }, L = { G: { ik: [-22, 62, 34], pole: [0.3, -1, 0] }, D: { ik: [-26, 60, 32], pole: [-1, -0.3, -0.3] } };
      E("chaise-bucheron", { ...base, nom: "Bûcheron assis sur une chaise (sans charge)", recalageDe: "chaise-bucheron", vue: "face", duree: 2.5, reps: 10, affiche: 0.12,
        muscles: { p: ["obliques"], s: ["deltoides", "abdominaux"] }, tempo: [[0, "Mains jointes en haut d'un côté"], [0.1, "Descendre en diagonale vers la hanche opposée en tournant le buste"], [0.55, "Remonter"]],
        cles: [A(0, H, 30), A(0.45, L, -30), A(0.55, L, -30), A(0.95, H, 30)] }); }
    // LOT 428 : sur la chaise (base du lot 426) — coups de poing croisés, étirement bras au-dessus de la tête, tapes sur l'épaule opposée
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, rot = 0, lat = 0) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.colonne = { lomb: { flex: 0, lat: lat * 0.5, rot: rot * 0.3 }, thorax: { flex: 0, lat: lat * 0.5, rot: rot * 0.7 }, cou: { flex: 0, rot: rot * 0.2 } }; return k; };
      const base = { vue: "face", camera: b.camera, ombre: b.ombre, accessoires: b.accessoires };
      const GARDE = { G: { ik: [14, 112, 22], pole: [0.5, -1, 0], doigts: 88, phal: 95, pouce: 80 }, D: { ik: [-14, 112, 22], pole: [-0.5, -1, 0], doigts: 88, phal: 95, pouce: 80 } };
      const PG = { ...copie(GARDE), G: { ...GARDE.G, ik: [-12, 114, 58], pole: [1, -0.5, 0] } }, PD = { ...copie(GARDE), D: { ...GARDE.D, ik: [12, 114, 58], pole: [-1, -0.5, 0] } };
      E("chaise-coups-poing", { ...base, nom: "Coups de poing croisés assis sur une chaise", recalageDe: "chaise-coups-poing", duree: 2, reps: 15, affiche: 0.25,
        muscles: { p: ["deltoides", "obliques"], s: ["pectoraux", "triceps"] }, tempo: [[0, "En garde, poings devant le menton"], [0.1, "Frapper en croisant, le buste tourne"], [0.5, "Puis l'autre bras"]],
        cles: [A(0, GARDE), A(0.25, PG, -25), A(0.5, GARDE), A(0.75, PD, 25), A(0.97, GARDE)] });
      const BAS = bras2({ ik: [12, 80, 22], pole: [1, -0.3, 0] }), HAUT = bras2({ fk: { flex: 175, abd: 6 }, coude: 4 });
      E("chaise-etirement-bras-haut", { ...base, nom: "Étirement bras au-dessus de la tête, assis sur une chaise", recalageDe: "chaise-etirement-bras-haut", duree: 8, reps: 3, affiche: 0.45,
        muscles: { p: ["dorsaux"], s: ["deltoides", "obliques"] }, tempo: [[0, "Assis droit"], [0.15, "Monter les bras, grandir le dos"], [0.35, "Pencher d'un côté puis de l'autre · respirer"]],
        cles: [A(0, BAS), A(0.2, HAUT), A(0.4, HAUT, 0, 14), A(0.6, HAUT, 0, -14), A(0.8, HAUT), A(0.97, BAS)] });
      const MAINS = bras2({ ik: [12, 80, 22], pole: [1, -0.3, 0] });
      const TG = { ...copie(MAINS), G: { ik: [-17, 104, 6], pole: [0.6, -1, 0.4] } }, TD = { ...copie(MAINS), D: { ik: [17, 104, 6], pole: [-0.6, -1, 0.4] } };
      E("chaise-tape-epaules", { ...base, nom: "Tapes sur l'épaule opposée, assis sur une chaise", recalageDe: "chaise-tape-epaules", duree: 2, reps: 15, affiche: 0.25,
        muscles: { p: ["deltoides"], s: ["pectoraux"] }, tempo: [[0, "Mains sur les cuisses"], [0.1, "Taper l'épaule opposée"], [0.5, "Puis l'autre main"]],
        cles: [A(0, MAINS), A(0.25, TG), A(0.5, MAINS), A(0.75, TD), A(0.97, MAINS)] }); }
    // LOT 429 : sur la chaise (base du lot 426) — extension de genou alternée, rotation externe des épaules coudes au corps, mains jointes pressées devant la poitrine
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, jg, jd) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 0 } };
        if (jg) k.jambes.G = jg; if (jd) k.jambes.D = jd; return k; };
      const base = { vue: "3/4", camera: b.camera, ombre: b.ombre, accessoires: b.accessoires };
      const CUISSES = bras2({ ik: [12, 80, 22], pole: [1, -0.3, 0] }), TEND = x => ({ ik: [x, 46, 82], pole: [0, 1, 0.2], pied: [-20, 0, 0] });
      E("chaise-extension-genou", { ...base, vue: "profil", nom: "Extension de genou alternée, assis sur une chaise", recalageDe: "chaise-extension-genou", duree: 3, reps: 10, affiche: 0.25,
        muscles: { p: ["quadriceps"], s: [] }, tempo: [[0, "Assis, mains sur les cuisses"], [0.1, "Tendre une jambe devant, serrer le quadriceps"], [0.5, "Puis l'autre"]],
        cles: [A(0, CUISSES), A(0.25, CUISSES, TEND(13)), A(0.5, CUISSES), A(0.75, CUISSES, null, TEND(-13)), A(0.97, CUISSES)] });
      const RI = bras2({ ik: [10, 84, 34], pole: [0.3, -1, -0.3] }), RE = bras2({ ik: [44, 86, 20], pole: [0.3, -1, -0.3] });
      E("chaise-rotation-externe", { ...base, vue: "face", nom: "Rotation externe des épaules, assis sur une chaise", recalageDe: "chaise-rotation-externe", duree: 3, reps: 12, affiche: 0.45,
        muscles: { p: ["coiffe des rotateurs"], s: ["rhomboides"] }, tempo: [[0, "Coudes collés au corps, avant-bras devant"], [0.1, "Ouvrir les avant-bras vers l'extérieur, coudes fixes"], [0.5, "Revenir"]],
        cles: [A(0, RI), A(0.4, RE), A(0.5, RE), A(0.95, RI)] });
      const PRI = (p) => ({ G: { ik: [6 + p, 100, 30], pole: [1, -1, 0], doigts: 0 }, D: { ik: [-6 - p, 100, 30], pole: [-1, -1, 0], doigts: 0 } });
      E("chaise-mains-jointes", { ...base, vue: "face", nom: "Mains jointes pressées devant la poitrine, assis sur une chaise", recalageDe: "chaise-mains-jointes", duree: 4, reps: 8, affiche: 0.3,
        muscles: { p: ["pectoraux"], s: ["deltoides"] }, tempo: [[0, "Paumes jointes devant la poitrine, coudes écartés"], [0.15, "Presser fort les paumes l'une contre l'autre · 2 s"], [0.65, "Relâcher"]],
        cles: [A(0, CUISSES), A(0.15, PRI(0)), A(0.3, PRI(-1)), A(0.6, PRI(-1)), A(0.7, PRI(0)), A(0.97, CUISSES)] }); }
    // LOT 430 : sur la chaise (base du lot 426) — enroulement vers l'avant, nageur (bras alternés), croisement des bras devant
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, f = 0) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.colonne = { lomb: { flex: 35 * f, rot: 0 }, thorax: { flex: 30 * f, rot: 0 }, cou: { flex: 25 * f } }; return k; };
      const base = { vue: "3/4", camera: b.camera, ombre: b.ombre, accessoires: b.accessoires };
      const CUISSES = bras2({ ik: [12, 80, 22], pole: [1, -0.3, 0] }), GENOUX = bras2({ ik: [12, 56, 36], pole: [1, -0.3, 0] }), TIBIAS = bras2({ ik: [13, 32, 40], pole: [1, -0.3, 0] });
      E("chaise-enroulement", { ...base, vue: "profil", nom: "Enroulement vers l'avant, assis sur une chaise", recalageDe: "chaise-enroulement", duree: 6, reps: 6, affiche: 0.45,
        muscles: { p: ["lombaires"], s: ["abdominaux", "ischios"] }, tempo: [[0, "Assis droit, mains sur les cuisses"], [0.1, "Enrouler le dos vers l'avant, vertèbre après vertèbre, mains vers les tibias"], [0.55, "Dérouler pour revenir droit"]],
        cles: [A(0, CUISSES), A(0.2, GENOUX, 0.5), A(0.4, TIBIAS, 1), A(0.55, TIBIAS, 1), A(0.75, GENOUX, 0.5), A(0.95, CUISSES)] });
      const HAUT = { fk: { flex: 168, abd: 10 }, coude: 6 }, AVANT = { fk: { flex: 80, abd: 10 }, coude: 6 };
      E("chaise-nageur", { ...base, nom: "Nageur assis sur une chaise (bras alternés)", recalageDe: "chaise-nageur", duree: 2, reps: 15, affiche: 0.25,
        muscles: { p: ["deltoides"], s: ["trapezes", "dorsaux"] }, tempo: [[0, "Assis droit, bras tendus devant"], [0.1, "Un bras monte pendant que l'autre descend, comme en nageant"], [0.5, "Inverser"]],
        cles: [A(0, { G: AVANT, D: AVANT }), A(0.25, { G: HAUT, D: AVANT }), A(0.5, { G: AVANT, D: AVANT }), A(0.75, { G: AVANT, D: HAUT }), A(0.97, { G: AVANT, D: AVANT })] });
      const OUV = { G: { ik: [56, 104, 12], pole: [0, -1, 0] }, D: { ik: [-56, 104, 12], pole: [0, -1, 0] } };
      const X = h => ({ G: { ik: [-14, 104 + h, 40], pole: [0, -1, 0] }, D: { ik: [14, 104 - h, 40], pole: [0, -1, 0] } });
      E("chaise-croisement-bras", { ...base, vue: "face", nom: "Croisement des bras devant, assis sur une chaise", recalageDe: "chaise-croisement-bras", duree: 2.5, reps: 12, affiche: 0.25,
        muscles: { p: ["pectoraux"], s: ["deltoides", "rhomboides"] }, tempo: [[0, "Bras tendus ouverts sur les côtés"], [0.1, "Croiser les bras devant la poitrine, un dessus un dessous"], [0.5, "Rouvrir et croiser dans l'autre sens"]],
        cles: [A(0, OUV), A(0.25, X(5)), A(0.5, OUV), A(0.75, X(-5)), A(0.97, OUV)] }); }
    // LOT 431 : sur la chaise (base du lot 426) — cercles de bras sur les côtés, roulements de boxe, se pencher en arrière bras croisés
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, rot = 0, incl = 0) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.racine.r[0] -= incl;
        k.colonne = { lomb: { flex: 0, rot: rot * 0.3 }, thorax: { flex: incl * 0.3, rot: rot * 0.7 }, cou: { flex: incl * 0.5, rot: rot * 0.2 } }; return k; };
      const base = { vue: "face", camera: b.camera, ombre: b.ombre, accessoires: b.accessoires };
      const N = 8, C = i => { const a = 2 * Math.PI * i / N; return bras2({ fk: { flex: 14 * Math.sin(a), abd: 84 + 14 * Math.cos(a), rot: 0 }, coude: 4 }); };
      E("chaise-cercles-bras", { ...base, nom: "Cercles de bras, assis sur une chaise", recalageDe: "chaise-cercles-bras", duree: 2, reps: 15, affiche: 0.2,
        muscles: { p: ["deltoides"], s: ["trapezes"] }, tempo: [[0, "Bras tendus sur les côtés à hauteur d'épaules"], [0.1, "Faire de petits cercles réguliers"]],
        cles: Array.from({ length: N + 1 }, (_, i) => A(i / N * 0.97, C(i % N))) });
      const R = i => { const a = 2 * Math.PI * i / N, P = (s, ph) => ({ ik: [s * 7, 100 + 7 * Math.sin(a + ph), 32 + 7 * Math.cos(a + ph)], pole: [s, -1, 0], doigts: 88, phal: 95, pouce: 80 });
        return { G: P(1, 0), D: P(-1, Math.PI) }; };
      E("chaise-roulements-boxe", { ...base, nom: "Roulements de boxe, assis sur une chaise", recalageDe: "chaise-roulements-boxe", duree: 1.6, reps: 15, affiche: 0.2,
        muscles: { p: ["deltoides"], s: ["obliques", "biceps"] }, tempo: [[0, "Poings devant la poitrine"], [0.1, "Faire rouler les avant-bras l'un autour de l'autre, buste qui tourne"]],
        cles: Array.from({ length: N + 1 }, (_, i) => A(i / N * 0.97, R(i % N), 15 * Math.sin(2 * Math.PI * i / N))) });
      const CR = i => ({ G: { ik: [-15, 102 - 0.15 * i, 8 - 0.75 * i], pole: [0.6, -1, 0.4] }, D: { ik: [15, 99 - 0.15 * i, 12 - 0.75 * i], pole: [-0.6, -1, 0.4] } }), CROISE = CR(0);
      E("chaise-penche-arriere", { ...base, vue: "profil", nom: "Se pencher en arrière, assis sur une chaise (bras croisés)", recalageDe: "chaise-penche-arriere", duree: 5, reps: 8, affiche: 0.45,
        muscles: { p: ["abdominaux"], s: ["flechisseurs"] }, tempo: [[0, "Assis au bord, bras croisés sur la poitrine"], [0.15, "Pencher le buste en arrière vers le dossier, dos droit · tenir"], [0.65, "Revenir droit"]],
        cles: [A(0, CROISE), A(0.35, CR(18), 0, 18), A(0.6, CR(18), 0, 18), A(0.95, CROISE)] }); }
    // LOT 433 : coude-genou alterné assis au sol (base rotation russe), coquillage en planche latérale sur les genoux
    { const b = EXERCICES["russian-twist"], k0 = b.cles[0];
      const NUQUE = bras2({ fk: { flex: 30, abd: 80, rot: 85 }, coude: 145 }), PLIE = { ik: [12, 26, 26], pole: [0.2, 1, 0.2], pied: [0, 0, 0] };
      const P = (t, cote = 0) => { const k = copie(k0); k.t = t; k.bras = copie(NUQUE); k.colonne.lomb.rot = 15 * cote; k.colonne.thorax.rot = 30 * cote;
        if (cote > 0) k.jambes.D = copie(PLIE); if (cote < 0) k.jambes.G = { ...copie(PLIE), ik: [-12, 26, 26], pole: [-0.2, 1, 0.2] }; return k; };
      E("coude-genou-assis", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Coude-genou alterné assis au sol", recalageDe: "coude-genou-assis", duree: 2.5, reps: 12, affiche: 0.25,
        muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] }, tempo: [[0, "Assis, buste penché en arrière, mains derrière la tête"], [0.1, "Ramener un genou vers le coude opposé en tournant le buste"], [0.5, "Puis l'autre côté"]],
        cles: [P(0), P(0.25, 1), P(0.5), P(0.75, -1), P(0.97)] }); }
    { const b = EXERCICES["planche-laterale-genoux"], k0 = b.cles[0];
      const P = (t, o) => { const k = copie(k0); k.t = t; k.jambes.D = { fk: { abd: 38 * o, flex: 10, rot: 40 * o }, genou: 95 }; return k; };
      E("planche-laterale-coquillage", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Coquillage en planche latérale sur les genoux", recalageDe: "planche-laterale-coquillage", duree: 2.5, reps: 12, affiche: 0.45,
        muscles: { p: ["moyen fessier"], s: ["obliques", "deltoides"] }, tempo: [[0, "Planche latérale sur les genoux, bassin haut"], [0.1, "Ouvrir le genou du dessus, pieds collés"], [0.5, "Refermer sans laisser tomber le bassin"]],
        cles: [P(0, 0), P(0.4, 1), P(0.55, 1), P(0.95, 0)] }); }
    // LOT 434 : bascule du bassin debout (mains sur les hanches), balancier des bras sur la chaise (ouvrir en haut, croiser en bas)
    { const b = EXERCICES["posture-montagne"], k0 = b.cles[0];
      const MAINS = { G: { ik: [19, 110, 2], pole: [1, -0.3, -1] }, D: { ik: [-19, 110, 2], pole: [-1, -0.3, -1] } };
      const P = (t, v) => { const k = copie(k0); k.t = t; k.racine.p[1] -= 2; k.racine.r[0] += 9 * v; k.bras = copie(MAINS);
        k.colonne = { lomb: { flex: -9 * v, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 0 } }; return k; };
      E("bascule-bassin-debout", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Bascule du bassin debout (mains sur les hanches)", recalageDe: "bascule-bassin-debout", vue: "profil", duree: 3, reps: 12, affiche: 0.25,
        camera: { cible: [0, 88, 0], dist: 440, el: 6 }, muscles: { p: ["abdominaux", "lombaires"], s: ["fessiers"] },
        tempo: [[0, "Debout, genoux souples, mains sur les hanches"], [0.1, "Basculer le bassin vers l'avant, puis vers l'arrière, le buste reste fixe"]],
        cles: [P(0, 0), P(0.25, 1), P(0.5, 0), P(0.75, -1), P(0.97, 0)] }); }
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const A = (t, bras, f = 0) => { const k = copie(k0); k.t = t; k.bras = copie(bras); k.colonne = { lomb: { flex: 15 * f, rot: 0 }, thorax: { flex: 15 * f, rot: 0 }, cou: { flex: 10 * f } }; return k; };
      const OUV = { G: { ik: [52, 118, 10], pole: [0, -1, 0] }, D: { ik: [-52, 118, 10], pole: [0, -1, 0] } }, COTE = { G: { ik: [40, 78, 24], pole: [0, -1, -0.3] }, D: { ik: [-40, 78, 24], pole: [0, -1, -0.3] } };
      const SOUS = h => ({ G: { ik: [-10, 64 + h, 42], pole: [0.5, -1, 0] }, D: { ik: [10, 64 - h, 42], pole: [-0.5, -1, 0] } });
      E("chaise-balancier-bras", { vue: "face", camera: b.camera, ombre: b.ombre, accessoires: b.accessoires, nom: "Balancier des bras, assis sur une chaise", recalageDe: "chaise-balancier-bras", duree: 2.5, reps: 12, affiche: 0.1,
        muscles: { p: ["deltoides", "pectoraux"], s: ["rhomboides"] }, tempo: [[0, "Bras ouverts en haut, poitrine ouverte"], [0.1, "Balancer les bras vers le bas et les croiser devant les genoux"], [0.5, "Remonter en ouvrant"]],
        cles: [A(0, OUV), A(0.2, COTE, 0.3), A(0.4, SOUS(3), 1), A(0.6, COTE, 0.3), A(0.8, SOUS(-3), 1), A(0.97, OUV)] }); }
    // LOT 436 : Nordic curl — à genoux, chevilles bloquées, le corps descend d'un bloc en pivotant autour des genoux, mains qui rattrapent au sol, retour
    { const b = EXERCICES["genoux-debout"], k0 = b.cles[0];
      const PRETS = bras2({ fk: { flex: 70, abd: 12 }, coude: 40 }), SOL = bras2({ ik: [18, 7, 82], pole: [0.3, 0, -1] }), AIR = bras2({ ik: [18, 22, 80], pole: [0.3, 0, -1] });
      const P = (t, deg, bras) => { const k = copie(k0); k.t = t; const a = deg * Math.PI / 180; k.racine = { p: [0, 7 + 48 * Math.cos(a), 49 * Math.sin(a)], r: [deg, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -10 * deg / 70 } }; k.bras = copie(bras); return k; };
      E("nordic-curl", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Nordic curl (ischios, chevilles bloquées)", recalageDe: "nordic-curl", duree: 6, reps: 6, affiche: 0.45, accessoires: [{ type: "tapis", p0: [0, 0, 20] }],
        camera: { cible: [0, 40, 30], dist: 460, el: 6 }, muscles: { p: ["ischios"], s: ["fessiers", "lombaires"] },
        tempo: [[0, "À genoux, chevilles bloquées, corps droit des genoux à la tête"], [0.05, "Descendre lentement vers l'avant, hanches tendues, en freinant avec les ischios"], [0.6, "Se rattraper avec les mains, pousser pour remonter"]],
        cles: [P(0, 0, PRETS), P(0.2, 25, PRETS), P(0.4, 50, PRETS), P(0.5, 60, AIR), P(0.6, 70, SOL), P(0.72, 70, SOL), P(0.8, 58, AIR), P(0.88, 40, PRETS), P(0.93, 20, PRETS), P(0.97, 0, PRETS)] }); }
    // LOT 437 : dragon flag en négatif (corps droit qui pivote sur les omoplates, mains agrippées derrière la tête) — complet, demi (genoux pliés), une jambe
    { const b = EXERCICES["releve-jambes"], k0 = b.cles[0], R = 50;
      const MAINS = bras2({ ik: [12, 7, -70], pole: [1, 0.4, 0], doigts: 80, phal: 90, pouce: 70 });
      const TENDUE = { fk: { flex: 0, abd: 2 }, genou: 2, cheville: -30 }, PLIEE = { fk: { flex: 60, abd: 4 }, genou: 100, cheville: -20 };
      const P = (t, deg, jg, jd) => { const k = copie(k0); k.t = t; const a = deg * Math.PI / 180;
        k.racine = { p: [0, 10.5 + R * Math.sin(a), -R + R * Math.cos(a)], r: [-90 - deg, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 10 + deg * 0.6 } }; k.bras = copie(MAINS); k.jambes = { G: copie(jg), D: copie(jd) }; return k; };
      const C = (jg, jd) => [P(0, 64, jg, jd), P(0.25, 44, jg, jd), P(0.5, 24, jg, jd), P(0.72, 8, jg, jd), P(0.82, 26, jg, jd), P(0.9, 46, jg, jd), P(0.97, 64, jg, jd)];
      const base = { ...copie(b), erreur: undefined, clesFemme: undefined, duree: 5, reps: 5, affiche: 0.25, camera: { cible: [0, 40, -10], dist: 460, el: 8 },
        accessoires: [{ type: "tapis", p0: [0, 0, -10] }], muscles: { p: ["abdominaux"], s: ["lombaires", "dorsaux", "flechisseurs"] },
        tempo: [[0, "Sur le dos, mains agrippées derrière la tête, corps droit en l'air sur les omoplates"], [0.05, "Descendre très lentement le corps gainé, sans casser aux hanches"], [0.75, "Remonter les jambes en haut et recommencer"]] };
      E("dragon-flag-negatif", { ...base, nom: "Dragon flag en négatif", recalageDe: "dragon-flag-negatif", cles: C(TENDUE, TENDUE) });
      E("dragon-flag-demi", { ...base, nom: "Demi dragon flag en négatif (genoux pliés)", recalageDe: "dragon-flag-demi", cles: C(PLIEE, PLIEE) });
      E("dragon-flag-une-jambe", { ...base, nom: "Dragon flag en négatif sur une jambe", recalageDe: "dragon-flag-une-jambe", cles: C(PLIEE, TENDUE) }); }
    // LOT 438 : descentes sur une jambe depuis une marche de 20 cm, genou d'appui qui avance au-dessus des orteils — Patrick step (talon libre tapé au sol devant), Poliquin step (jambe libre tendue devant)
    { const b = EXERCICES["step-up-sans-poids"], k0 = b.cles[0];
      const BOX = [{ type: "machine", pieces: [{ b: [44, 20, 40], p: [0, 10, 0] }] }];
      const P = (t, u, libre) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 119 - 24 * u, 2 + 8 * u], r: [4 + 6 * u, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -4 } }; k.bras = bras2({ fk: { flex: 20 + 40 * u, abd: 10 }, coude: 25 });
        k.jambes = { G: { ik: [11, 28, 4], pole: [0.2, 0, 1], pied: [0, 6, 0] }, D: libre(u) }; return k; };
      const TAPE = u => ({ ik: [-12, 34 - 26 * u, 28 + 2 * u], pole: [-0.2, 0, 1], pied: [-20 * u, -6, 0] });
      const TENDUE = u => ({ fk: { flex: 20 + 20 * u, abd: 4 }, genou: 4, cheville: -10 });
      const base = { vue: "profil", camera: { cible: [0, 80, 10], dist: 480, el: 6 }, accessoires: BOX, ombre: b.ombre, duree: 3, reps: 12, affiche: 0.45,
        muscles: { p: ["quadriceps"], s: ["fessiers", "mollets"] } };
      E("patrick-step", { ...base, nom: "Patrick step (descente talon devant)", recalageDe: "patrick-step",
        tempo: [[0, "Debout sur une marche sur une jambe"], [0.1, "Plier le genou vers l'avant jusqu'à toucher le sol du talon libre"], [0.5, "Remonter en poussant sur la jambe d'appui"]],
        cles: [P(0, 0, TAPE), P(0.2, 0.5, TAPE), P(0.42, 1, TAPE), P(0.5, 1, TAPE), P(0.7, 0.5, TAPE), P(0.95, 0, TAPE)] });
      E("poliquin-step", { ...base, nom: "Poliquin step (jambe libre tendue devant)", recalageDe: "poliquin-step",
        tempo: [[0, "Debout sur une marche, jambe libre tendue devant"], [0.1, "Avancer le genou d'appui au-dessus des orteils, descendre"], [0.5, "Remonter sans toucher le sol"]],
        cles: [P(0, 0, TENDUE), P(0.2, 0.5, TENDUE), P(0.42, 1, TENDUE), P(0.5, 1, TENDUE), P(0.7, 0.5, TENDUE), P(0.95, 0, TENDUE)] }); }
    // LOT 440 : saut latéral en planche — en planche mains au sol, les deux pieds sautent ensemble d'un côté puis de l'autre
    { const b = EXERCICES["plank-jack"], k0 = b.cles[0];
      const P = (t, x, h) => { const k = copie(k0); k.t = t; k.racine.p[0] += x * 0.25; k.racine.r[1] = -x * 0.3;
        k.jambes = { G: { ik: [10 + x, 14 + h, -80 + Math.abs(x) * 0.1], pole: [0, -1, 0], pied: [110, 0, 0] }, D: { ik: [-10 + x, 14 + h, -80 + Math.abs(x) * 0.1], pole: [0, -1, 0], pied: [110, 0, 0] } }; return k; };
      E("planche-saut-lateral", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Saut latéral en planche", recalageDe: "planche-saut-lateral", duree: 1.6, reps: 12, affiche: 0.25,
        muscles: { p: ["abdominaux", "obliques"], s: ["deltoides", "fessiers"] }, tempo: [[0, "En planche sur les mains, gainé"], [0.1, "Sauter les deux pieds ensemble sur le côté"], [0.5, "Puis de l'autre côté, épaules au-dessus des mains"]],
        cles: [P(0, 0, 0), P(0.12, 12, 10), P(0.25, 26, 0), P(0.37, 12, 10), P(0.5, 0, 0), P(0.62, -12, 10), P(0.75, -26, 0), P(0.87, -12, 10), P(0.98, 0, 0)] }); }
    // LOT 441 : sortie de squat en pas latéral (on reste bas, un pied sort puis revient, en alternance) ; pas chassés avant-arrière en position athlétique
    { const k0 = EXERCICES["squat"].cles[0];
      const PIED = (x, y, z, s) => ({ ik: [x, y, z], pole: [0.35 * s, 0, 1], pied: [0, 14 * s, 0] });
      const S = (t, xg, xd, hg = 0, hd = 0) => { const k = copie(k0); k.t = t; k.racine = { p: [(xg + xd) / 2, 68, -7], r: [20, 0, 0] };
        k.colonne = { lomb: { flex: 4, rot: 0 }, thorax: { flex: -3, rot: 0 }, cou: { flex: -8 } }; k.bras = bras2({ fk: { flex: 85, abd: 8 }, coude: 70 });
        k.jambes = { G: PIED(xg, 8 + hg, 3, 1), D: PIED(xd, 8 + hd, 3, -1) }; return k; };
      E("squat-pas-lateral", { nom: "Sortie de squat en pas latéral", recalageDe: "squat-pas-lateral", vue: "face", camera: { cible: [0, 70, 0], dist: 420, el: 6 }, duree: 3, reps: 10, affiche: 0.25,
        muscles: { p: ["quadriceps", "fessiers"], s: ["adducteurs", "moyen fessier"] }, tempo: [[0, "En demi-squat, pieds serrés"], [0.1, "Sortir un pied sur le côté en restant bas"], [0.25, "Le ramener, puis l'autre pied"]],
        cles: [S(0, 9, -9), S(0.12, 18, -9, 10), S(0.25, 30, -9), S(0.37, 18, -9, 10), S(0.5, 9, -9), S(0.62, 9, -18, 0, 10), S(0.75, 9, -30), S(0.87, 9, -18, 0, 10), S(0.98, 9, -9)] });
      const A = (t, zg, zd, hg = 0, hd = 0) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 84, (zg + zd) / 2 - 4], r: [14, 0, 0] };
        k.colonne = { lomb: { flex: 4, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -8 } }; k.bras = bras2({ fk: { flex: 40, abd: 12 }, coude: 80 });
        k.jambes = { G: PIED(18, 8 + hg, zg, 1), D: PIED(-18, 8 + hd, zd, -1) }; return k; };
      E("pas-chasses-avant-arriere", { nom: "Pas chassés avant-arrière", recalageDe: "pas-chasses-avant-arriere", vue: "profil", camera: { cible: [0, 80, 10], dist: 460, el: 6 }, duree: 1.6, reps: 12, affiche: 0.12,
        muscles: { p: ["quadriceps", "mollets"], s: ["fessiers"] }, tempo: [[0, "Position athlétique, genoux fléchis, sur l'avant des pieds"], [0.1, "Petits pas rapides vers l'avant, puis vers l'arrière, sans croiser les pieds"]],
        cles: [A(0, 0, 0), A(0.12, 10, 0, 8), A(0.25, 20, 0), A(0.37, 20, 10, 0, 8), A(0.5, 20, 20), A(0.62, 20, 10, 0, 8), A(0.75, 20, 0), A(0.87, 10, 0, 8), A(0.98, 0, 0)] }); }
    // LOT 443 : descente de box, réception deux pieds — debout sur une box de 40 cm, on avance un pied, on se laisse tomber, réception amortie en demi-squat, puis on remonte
    { const k0 = EXERCICES["squat"].cles[0];
      const BOX = [{ type: "machine", pieces: [{ b: [50, 40, 40], p: [0, 20, -32] }] }];
      const PD = (x, y, z, s, a = 0) => ({ ik: [x, y, z], pole: [0.3 * s, 0, 1], pied: [a, 10 * s, 0] });
      const K = (t, rp, rr, g, d, bras) => { const k = copie(k0); k.t = t; k.racine = { p: rp, r: [rr, 0, 0] }; k.colonne = { lomb: { flex: rr * 0.15, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -6 } };
        k.bras = bras2({ fk: { flex: bras, abd: 10 }, coude: 20 }); k.jambes = { G: g, D: d }; return k; };
      E("descente-box", { nom: "Descente de box, réception deux pieds", recalageDe: "descente-box", vue: "profil", camera: { cible: [0, 92, -10], dist: 580, el: 6 }, accessoires: BOX, duree: 4, reps: 6, affiche: 0.42,
        muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios"] }, tempo: [[0, "Debout au bord de la box"], [0.12, "Avancer un pied dans le vide et se laisser tomber"], [0.38, "Atterrir sur les deux pieds, amortir genoux fléchis · tenir"], [0.7, "Se relever et remonter sur la box"]],
        cles: [K(0, [0, 139, -26], 0, PD(13, 48, -22, 1), PD(-13, 48, -22, -1), 10),
               K(0.12, [0, 137, -22], 4, PD(13, 48, -22, 1), PD(-13, 56, 0, -1, -10), 30),
               K(0.24, [0, 122, -2], 2, PD(13, 46, -2, 1, -15), PD(-13, 30, 4, -1, -15), 60),
               K(0.36, [0, 76, 0], 24, PD(14, 8, 10, 1), PD(-14, 8, 10, -1), 75),
               K(0.5, [0, 72, -2], 26, PD(14, 8, 10, 1), PD(-14, 8, 10, -1), 75),
               K(0.66, [0, 99, 8], 0, PD(14, 8, 10, 1), PD(-14, 8, 10, -1), 10),
               K(0.78, [0, 104, -2], 6, PD(13, 58, -6, 1), PD(-14, 8, 10, -1), 20),
               K(0.88, [0, 132, -20], 4, PD(13, 48, -22, 1), PD(-13, 60, -8, -1), 15),
               K(0.97, [0, 139, -26], 0, PD(13, 48, -22, 1), PD(-13, 48, -22, -1), 10)] }); }
    // LOT 444 : sit-up bras tendus au-dessus de la tête, mollets posés sur un banc (hanches et genoux à 90°)
    { const b = EXERCICES["sit-up"];
      const JAMBES = jambes2({ ik: [13, 53, 42], pole: [0.1, 1, 0.3], pied: [0, 0, 0] }), BRAS = bras2({ fk: { flex: 172, abd: 8 }, coude: 4 });
      const cles = b.cles.map(k0 => { const k = copie(k0); k.jambes = copie(JAMBES); k.bras = copie(BRAS); return k; });
      E("sit-up-bras-tendus-banc", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Sit-up bras tendus, jambes sur un banc", recalageDe: "sit-up-bras-tendus-banc", camera: { cible: [0, 40, 15], dist: 400, el: 8 },
        accessoires: [{ type: "tapis", p0: [0, 0, -10] }, { type: "machine", pieces: [{ b: [50, 44, 34], p: [0, 22, 34] }] }],
        tempo: [[0, "Sur le dos, mollets sur le banc, bras tendus au-dessus de la tête"], [0.1, "Enrouler le buste jusqu'en haut, bras dans le prolongement"], [0.55, "Redescendre lentement"]], cles,
        clesFemme: cles.flatMap((k, i) => { const f = copie(k); f.racine.p[1] -= 3.5; const n = cles[i + 1]; if (!n) return [f];
          const m = copie(k), A = (x, y) => (x + y) / 2; m.t = A(k.t, n.t); m.racine.r[0] = A(k.racine.r[0], n.racine.r[0]); m.racine.p[1] -= 3;
          for (const z of ["lomb", "thorax", "cou"]) m.colonne[z].flex = A(k.colonne[z].flex, n.colonne[z].flex); return [f, m]; }) }); }
    // LOT 445 : flexion avant debout jambes tendues (pike stand)
    { const b = EXERCICES["posture-montagne"], k0 = b.cles[0];
      const PIEDS = { G: { ik: [9, 8, 3], pole: [0.1, 0, 1], pied: [0, 2, 0] }, D: { ik: [-9, 8, 3], pole: [-0.1, 0, 1], pied: [0, -2, 0] } };
      const F = (t, u, mains) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 98 - 11 * u - 9 * Math.sin(Math.PI * u), -12 * u], r: [100 * u, 0, 0] };
        k.colonne = { lomb: { flex: 18 * u, rot: 0 }, thorax: { flex: 14 * u, rot: 0 }, cou: { flex: 20 * u } }; k.jambes = copie(PIEDS);
        k.bras = mains ? bras2({ ik: [14, 4, 20], pole: [1, 0, -0.5] }) : bras2({ fk: { flex: 20 * u, abd: 6 }, coude: 4 }); return k; };
      E("flexion-avant-debout", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Flexion avant debout, jambes tendues (pike stand)", recalageDe: "flexion-avant-debout", vue: "profil", duree: 8, reps: 3, affiche: 0.5,
        camera: { cible: [0, 75, 0], dist: 460, el: 6 }, muscles: { p: ["ischios"], s: ["lombaires", "mollets"] },
        tempo: [[0, "Debout, pieds serrés"], [0.1, "Plier depuis les hanches, jambes tendues, mains au sol"], [0.35, "Ventre vers les cuisses · respirer"], [0.75, "Remonter en déroulant le dos"]],
        cles: [F(0, 0), F(0.08, 0.25), F(0.16, 0.5), F(0.23, 0.75), F(0.3, 1, true), F(0.7, 1, true), F(0.77, 0.75), F(0.84, 0.5), F(0.9, 0.25), F(0.97, 0)] });
    }
    // LOT 446 : posture de l'arbre (vrksasana) — sur une jambe, plante du pied contre l'intérieur de la cuisse, genou ouvert, mains jointes puis bras levés
    { const b = EXERCICES["posture-montagne"], k0 = b.cles[0];
      const APPUI = { ik: [7, 8, 3], pole: [0.1, 0, 1], pied: [0, 2, 0] }, POSE = { ik: [-2, 62, 4], pole: [-1, 0, 0.4], pied: [0, 60, 0] }, SOL = { ik: [-9, 8, 3], pole: [-0.1, 0, 1], pied: [0, -2, 0] };
      const COEUR = { G: { ik: [6, 118, 24], pole: [1, -1, 0], doigts: 0 }, D: { ik: [-6, 118, 24], pole: [-1, -1, 0], doigts: 0 } };
      const HAUT = { G: { ik: [10, 186, 4], pole: [1, 0, 0], doigts: 0 }, D: { ik: [-10, 186, 4], pole: [-1, 0, 0], doigts: 0 } };
      const P = (t, d, bras, x = 0) => { const k = copie(k0); k.t = t; k.racine.p[0] = 3 + x; k.jambes = { G: copie(APPUI), D: copie(d) }; k.bras = copie(bras);
        k.colonne = { lomb: { flex: 0, lat: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 0 } }; return k; };
      const BAS = bras2({ fk: { flex: 0, abd: 6 }, coude: 4 });
      E("posture-arbre", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Posture de l'arbre (vrksasana)", recalageDe: "posture-arbre", vue: "face", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 100, 0], dist: 480, el: 6 }, muscles: { p: ["moyen fessier"], s: ["mollets", "abdominaux"] },
        tempo: [[0, "Debout, poids sur une jambe"], [0.1, "Poser la plante du pied contre l'intérieur de la cuisse, genou ouvert"], [0.25, "Mains jointes devant le cœur, puis bras levés · respirer"], [0.8, "Redescendre"]],
        cles: [P(0, SOL, BAS, -3), P(0.08, SOL, BAS), P(0.18, POSE, COEUR), P(0.3, POSE, COEUR), P(0.4, POSE, HAUT), P(0.75, POSE, HAUT), P(0.85, POSE, COEUR), P(0.93, SOL, BAS), P(0.98, SOL, BAS, -3)] }); }
    // LOT 447 : chandelle (sarvangasana) et charrue (halasana) — pivot sur les épaules comme le dragon flag, mains dans le bas du dos, menton rentré
    { const b = EXERCICES["releve-jambes"], k0 = b.cles[0], R = 50;
      const SOL = bras2({ fk: { flex: 0, abd: 14 }, coude: 0 }), DOS = bras2({ ik: [13, 38, -40], pole: [0.6, -1, 0], doigts: 10 });
      const J = f => jambes2({ fk: { flex: f, abd: 2 }, genou: 2, cheville: -30 }), DERRIERE = jambes2({ ik: [12, 8, -112], pole: [0, 1, 0], pied: [0, 0, 0] });
      const P = (t, deg, jambes, bras) => { const k = copie(k0); k.t = t; const a = deg * Math.PI / 180;
        k.racine = { p: [0, 10.5 + R * Math.sin(a) - (deg < 70 ? 8.5 * Math.sin(Math.PI * deg / 70) : 0), -R + R * Math.cos(a)], r: [-90 - deg, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 10 + deg * 0.6 } }; k.bras = copie(bras); k.jambes = typeof jambes === "number" ? J(jambes) : copie(jambes); return k; };
      const ROUL = [[0, 90, SOL], [12, 78, SOL], [24, 62, SOL], [36, 46, DOS], [48, 32, DOS], [60, 18, DOS], [70, 6, DOS], [76, 0, DOS]];
      const MONTE = (t0, t1) => [P(0, 0, 0, SOL), ...ROUL.map(([d, f, b], i) => P(t0 + (t1 - t0) * i / (ROUL.length - 1), d, f, b))];
      const DESC = (t0, t1) => [...ROUL.slice().reverse().map(([d, f, b], i) => P(t0 + (t1 - t0) * i / (ROUL.length - 1), d, f, b)), P(0.97, 0, 0, SOL)];
      const base = { ...copie(b), erreur: undefined, clesFemme: undefined, duree: 12, reps: 2, affiche: 0.5, camera: { cible: [0, 70, -30], dist: 600, el: 8 },
        accessoires: [{ type: "tapis", p0: [0, 0, -40] }], muscles: { p: ["abdominaux"], s: ["lombaires", "trapezes"] } };
      E("chandelle", { ...base, nom: "Chandelle (sarvangasana)", recalageDe: "chandelle",
        tempo: [[0, "Sur le dos, monter les jambes à la verticale"], [0.12, "Décoller le bassin, mains dans le bas du dos, corps droit sur les épaules"], [0.35, "Tenir · respirer, menton rentré"], [0.7, "Redescendre vertèbre par vertèbre"]],
        cles: [...MONTE(0.06, 0.32), P(0.66, 76, 0, DOS), ...DESC(0.68, 0.92)] });
      E("charrue", { ...base, nom: "Charrue (halasana)", recalageDe: "charrue",
        tempo: [[0, "Sur le dos, monter les jambes"], [0.12, "Décoller le bassin sur les épaules"], [0.35, "Descendre les pieds au sol derrière la tête, jambes tendues · tenir"], [0.7, "Revenir doucement"]],
        cles: [...MONTE(0.06, 0.3), P(0.34, 72, 40, DOS), P(0.4, 68, DERRIERE, DOS), P(0.62, 68, DERRIERE, DOS), P(0.67, 72, 40, DOS), ...DESC(0.7, 0.92)] }); }
    // LOT 448 : triangle (trikonasana) — jambes écartées, buste incliné sur le côté au-dessus de la jambe avant, bras en T (un vers le tibia, un vers le plafond) ; flexion avant jambes écartées (prasarita)
    { const k0 = EXERCICES["posture-montagne"].cles[0];
      const PG = { ik: [46, 8, 4], pole: [1, 0, 0.3], pied: [0, 80, 0] }, PD = { ik: [-46, 8, -2], pole: [-0.2, 0, 1], pied: [0, -10, 0] };
      const T = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [-10 * u, 90 - 8 * u, 0], r: [0, 0, -70 * u] };
        k.colonne = { lomb: { flex: 0, lat: -8 * u, rot: 0 }, thorax: { flex: 0, lat: -8 * u, rot: -10 * u }, cou: { flex: 0, rot: -40 * u } };
        k.bras = bras2({ fk: { flex: 0, abd: 6 + 84 * Math.min(1, u * 2) }, coude: 4 }); k.jambes = { G: copie(PG), D: copie(PD) }; return k; };
      E("triangle", { nom: "Triangle (trikonasana)", recalageDe: "triangle", vue: "face", duree: 10, reps: 2, affiche: 0.5, camera: { cible: [0, 85, 0], dist: 500, el: 6 },
        accessoires: [{ type: "tapis", p0: [0, 0, 0], ry: 90 }], muscles: { p: ["obliques", "adducteurs"], s: ["ischios", "fessiers"] },
        tempo: [[0, "Jambes écartées, pied avant tourné vers l'extérieur, bras en T"], [0.15, "Allonger le buste au-dessus de la jambe avant, main vers le tibia, l'autre bras vers le plafond"], [0.8, "Remonter"]],
        cles: [T(0, 0), T(0.12, 0.5), T(0.25, 1), T(0.8, 1), T(0.9, 0.5), T(0.97, 0)] });
      const LG = { ik: [44, 8, 3], pole: [0.6, 0, 1], pied: [0, 4, 0] }, LD = { ik: [-44, 8, 3], pole: [-0.6, 0, 1], pied: [0, -4, 0] };
      const F = (t, u, mains) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 88 - 12 * u - 8 * Math.sin(Math.PI * u), -10 * u], r: [100 * u, 0, 0] };
        k.colonne = { lomb: { flex: 16 * u, rot: 0 }, thorax: { flex: 12 * u, rot: 0 }, cou: { flex: 20 * u } }; k.jambes = { G: copie(LG), D: copie(LD) };
        k.bras = mains ? bras2({ ik: [16, 6, 22], pole: [1, 0, -0.5], main: [90, 180, 0] }) : bras2({ ik: [19, 110, 2], pole: [1, -0.3, -1] }); return k; };
      E("flexion-jambes-ecartees", { nom: "Flexion avant jambes écartées (prasarita)", recalageDe: "flexion-jambes-ecartees", vue: "3/4", duree: 10, reps: 2, affiche: 0.5, camera: { cible: [0, 70, 0], dist: 480, el: 6 },
        accessoires: [{ type: "tapis", p0: [0, 0, 0], ry: 90 }], muscles: { p: ["ischios", "adducteurs"], s: ["lombaires", "mollets"] },
        tempo: [[0, "Jambes très écartées, mains sur les hanches"], [0.12, "Plier depuis les hanches, dos long, mains au sol entre les pieds"], [0.3, "Tête vers le sol · respirer"], [0.8, "Remonter, mains sur les hanches"]],
        cles: [F(0, 0), F(0.08, 0.25), F(0.16, 0.5), F(0.23, 0.75), F(0.3, 1, true), F(0.72, 1, true), F(0.78, 0.75), F(0.85, 0.5), F(0.91, 0.25), F(0.97, 0)] }); }
    // LOT 449 : l'arc (dhanurasana) à plat ventre — genoux pliés, mains aux chevilles, poitrine et cuisses qui décollent ; le poisson (matsyasana) sur le dos — poitrine soulevée, sommet du crâne au sol, avant-bras en appui
    { const b = EXERCICES["superman"], k0 = b.cles[0];
      const A = (t, u) => { const k = copie(k0); k.t = t; k.racine.p[1] = 9 - 1.5 * u;
        k.colonne = { lomb: { flex: -26 * u, rot: 0 }, thorax: { flex: -18 * u, rot: 0 }, cou: { flex: -4 - 16 * u } };
        k.bras = bras2({ fk: { flex: -10 - 40 * u, abd: 14 }, coude: 4 }); k.jambes = jambes2({ fk: { flex: -26 * u, abd: 12 }, genou: 20 + 95 * Math.min(1, u * 2), cheville: -20 }); return k; };
      E("arc", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "L'arc (dhanurasana)", recalageDe: "arc", duree: 10, reps: 3, affiche: 0.5, camera: { cible: [0, 25, 0], dist: 400, el: 10 },
        muscles: { p: ["lombaires", "fessiers"], s: ["ischios", "deltoides"] }, tempo: [[0, "À plat ventre, plier les genoux, attraper les chevilles"], [0.2, "Pousser les pieds dans les mains : poitrine et cuisses décollent · respirer"], [0.8, "Redescendre"]],
        cles: [A(0, 0), A(0.12, 0.45), A(0.25, 1), A(0.75, 1), A(0.87, 0.45), A(0.97, 0)] });
      const s0 = EXERCICES["savasana"].cles[0];
      const Pz = (t, u) => { const k = copie(s0); k.t = t; k.racine.p[1] = 9.5 + 2 * u; k.racine.r = [-90 + 28 * u, 0, 0];
        k.colonne = { lomb: { flex: -6 * u, rot: 0 }, thorax: { flex: -22 * u, rot: 0 }, cou: { flex: 4 - 44 * u } };
        k.bras = bras2({ fk: { flex: -6 - 20 * u, abd: 10, rot: 0 }, coude: 4 + 30 * u }); k.jambes = jambes2({ fk: { flex: 2 + 28 * u, abd: 4 }, genou: 2, cheville: 25 }); return k; };
      E("poisson", { ...copie(EXERCICES["savasana"]), erreur: undefined, clesFemme: undefined, nom: "Le poisson (matsyasana)", recalageDe: "poisson", vue: "profil", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["pectoraux"], s: ["lombaires", "cervicales"] }, tempo: [[0, "Sur le dos, mains sous les fesses"], [0.15, "Appuyer sur les avant-bras, soulever la poitrine, sommet du crâne au sol · respirer"], [0.8, "Redescendre"]],
        cles: [Pz(0, 0), Pz(0.12, 0.45), Pz(0.25, 1), Pz(0.75, 1), Pz(0.87, 0.45), Pz(0.97, 0)] }); }
    // LOT 450 : demi-lune (ardha chandrasana) — en équilibre sur une jambe, buste horizontal sur le côté, main au sol, bras du dessus vers le plafond, jambe du dessus levée ; flexion avant assise jambes écartées (upavistha konasana)
    { const k0 = EXERCICES["posture-montagne"].cles[0];
      const APPUI = { ik: [14, 8, 3], pole: [0.3, 0, 1], pied: [0, 60, 0] }; // u=0 : debout sur deux pieds
      const L = (t, u) => { const k = copie(k0); k.t = t; k.racine = { p: [14 * Math.min(1, u * 3) + 2 * u, 98 - 10 * u, 0], r: [0, 0, -82 * u] };
        k.colonne = { lomb: { flex: 0, lat: 0, rot: 0 }, thorax: { flex: 0, lat: 0, rot: -10 * u }, cou: { flex: 0, rot: -40 * u } };
        k.bras = { G: u > 0.6 ? { ik: [62, 5, 10], pole: [1, 0, -0.3], main: [90, 180, 0] } : { fk: { flex: 0, abd: 6 + 84 * u }, coude: 4 }, D: { fk: { flex: 0, abd: 6 + 84 * u }, coude: 4 } };
        k.jambes = { G: copie(APPUI), D: { fk: { flex: 0, abd: 4 + 76 * u }, genou: 2, cheville: -10 } }; return k; };
      E("demi-lune", { nom: "Demi-lune (ardha chandrasana)", recalageDe: "demi-lune", vue: "face", duree: 10, reps: 2, affiche: 0.5, camera: { cible: [20, 80, 0], dist: 520, el: 6 },
        accessoires: [{ type: "tapis", p0: [20, 0, 0], ry: 90 }], muscles: { p: ["moyen fessier", "obliques"], s: ["quadriceps", "abdominaux"] },
        tempo: [[0, "Debout, poids sur une jambe"], [0.15, "Basculer le buste sur le côté, main au sol, lever la jambe arrière à l'horizontale"], [0.3, "Ouvrir la poitrine, bras du dessus vers le plafond · tenir"], [0.8, "Revenir"]],
        cles: [L(0, 0), L(0.1, 0.3), L(0.2, 0.6), L(0.3, 1), L(0.75, 1), L(0.85, 0.6), L(0.92, 0.3), L(0.98, 0)] });
      const s0 = EXERCICES["etirement-ischios-assis"].cles[0];
      const V = (t, u) => { const k = copie(s0); k.t = t; k.racine.r = [-8 + 38 * u, 0, 0];
        k.colonne = { lomb: { flex: 12 * u, rot: 0 }, thorax: { flex: 10 * u, rot: 0 }, cou: { flex: 6 + 8 * u } };
        k.bras = bras2({ ik: [14, 6 + 10 * (1 - u), 24 + 30 * u], pole: [1, -1, 0], main: [90, 180, 0] });
        k.jambes = { G: { ik: [56, 7, 68], pole: [0.3, 1, 0], pied: [0, 0, 0] }, D: { ik: [-56, 7, 68], pole: [-0.3, 1, 0], pied: [0, 0, 0] } }; return k; };
      E("flexion-assise-jambes-ecartees", { nom: "Flexion avant assise jambes écartées (upavistha konasana)", recalageDe: "flexion-assise-jambes-ecartees", vue: "3/4", duree: 10, reps: 2, affiche: 0.5,
        camera: { cible: [0, 25, 25], dist: 420, el: 14 }, accessoires: [{ type: "tapis", p0: [0, 0, 20], ry: 90 }], muscles: { p: ["adducteurs", "ischios"], s: ["lombaires"] },
        tempo: [[0, "Assis, jambes tendues très écartées, dos droit"], [0.15, "Avancer les mains au sol et pencher le buste vers l'avant · respirer"], [0.8, "Revenir assis droit"]],
        cles: [V(0, 0), V(0.12, 0.5), V(0.25, 1), V(0.75, 1), V(0.87, 0.5), V(0.97, 0)] }); }
    // LOT 452 : salutation au soleil A et demi-salutation — enchaînement de poses existantes ; les mains restent au même endroit, les poses au sol sont décalées vers l'arrière (pas en arrière)
    { const X = n => EXERCICES[n].cles;
      const dec = (k, t, dz) => { const c = copie(k); c.t = t; c.racine.p[2] += dz;
        for (const m of [c.bras.G, c.bras.D, c.jambes.G, c.jambes.D]) if (m.ik) m.ik[2] += dz; return c; };
      const F = X("flexion-avant-debout"), DEBOUT = F[0], PLIE = F[4], MI = F[3];
      const HAUT = t => { const c = copie(DEBOUT); c.t = t; c.bras = bras2({ fk: { flex: 172, abd: 10 }, coude: 4 }); c.colonne = { lomb: { flex: -6, rot: 0 }, thorax: { flex: -6, rot: 0 }, cou: { flex: -10 } }; return c; };
      const DOS_PLAT = t => { const c = copie(MI); c.t = t; c.racine.r[0] = 62; c.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: -4, rot: 0 }, cou: { flex: -14 } };
        c.bras = bras2({ ik: [14, 42, 22], pole: [1, 0, -0.5] }); return c; };
      const PLANCHE = X("chaturanga"), COBRA = X("cobra"), CHIEN = X("chien-tete-en-bas");
      const DESCEND = (t0, t1, haut) => [1, 2, 3].map((i, n) => { const c = dec(F[i], t0 + (t1 - t0) * (n + 1) / 4, 0); if (haut && n === 0) c.bras = bras2({ fk: { flex: 120, abd: 10 }, coude: 4 }); return c; });
      const MONTE = (t0, t1) => [6, 7, 8].map((i, n) => { const c = dec(F[i], t0 + (t1 - t0) * (n + 1) / 4, 0); if (n === 2) c.bras = bras2({ fk: { flex: 120, abd: 10 }, coude: 4 }); return c; });
      const ROULE = t => { const c = dec(PLANCHE[2], t, -16); c.racine.p[1] -= 4; for (const m of [c.jambes.G, c.jambes.D]) { m.ik[1] = 9; m.pied = [160, 0, 0]; } return c; };
      const BAS = c => { c.racine.p[1] -= 2.5; return c; };
      const SAUT = t => { const c = dec(PLANCHE[0], t, -16); c.racine.p[2] += 20; c.racine.p[1] += 4; for (const m of [c.jambes.G, c.jambes.D]) { m.ik[1] = 24; m.ik[2] = -55; m.pied = [60, 0, 0]; } return c; };
      const base = { vue: "profil", camera: { cible: [0, 60, -30], dist: 560, el: 8 }, accessoires: [{ type: "tapis", p0: [0, 0, -40] }], muscles: { p: ["ischios", "pectoraux"], s: ["deltoides", "lombaires", "abdominaux"] } };
      E("salutation-soleil-a", { ...base, nom: "Salutation au soleil A", recalageDe: "salutation-soleil-a", duree: 26, reps: 2, affiche: 0.55,
        tempo: [[0, "Debout, inspirer : bras vers le ciel"], [0.1, "Expirer : flexion avant, mains au sol"], [0.2, "Inspirer : dos plat"], [0.26, "Expirer : pas en arrière, planche, descendre en chaturanga"], [0.42, "Inspirer : cobra"], [0.5, "Expirer : chien tête en bas · 5 respirations"], [0.72, "Avancer les pieds vers les mains, flexion avant"], [0.84, "Inspirer : remonter bras au ciel, puis bras le long du corps"]],
        cles: [dec(DEBOUT, 0, 0), HAUT(0.05), ...DESCEND(0.05, 0.12, true), dec(PLIE, 0.12, 0), DOS_PLAT(0.19), dec(PLIE, 0.24, 0), SAUT(0.27), dec(PLANCHE[0], 0.3, -16), dec(PLANCHE[2], 0.37, -16), ROULE(0.405), dec(COBRA[1], 0.44, -14),
               dec(CHIEN[0], 0.5, -44), BAS(dec(CHIEN[1], 0.54, -44)), BAS(dec(CHIEN[2], 0.68, -44)), dec(PLIE, 0.76, 0), DOS_PLAT(0.8), dec(PLIE, 0.84, 0), ...MONTE(0.84, 0.91), HAUT(0.91), dec(DEBOUT, 0.97, 0)] });
      E("demi-salutation-soleil", { ...base, nom: "Demi-salutation au soleil", recalageDe: "demi-salutation-soleil", duree: 14, reps: 3, affiche: 0.4, camera: { cible: [0, 80, 0], dist: 480, el: 6 }, accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        tempo: [[0, "Inspirer : bras vers le ciel"], [0.15, "Expirer : flexion avant"], [0.35, "Inspirer : dos plat, mains sur les tibias"], [0.5, "Expirer : flexion avant"], [0.7, "Inspirer : remonter bras au ciel, puis bras le long du corps"]],
        cles: [dec(DEBOUT, 0, 0), HAUT(0.12), ...DESCEND(0.12, 0.28, true), dec(PLIE, 0.28, 0), DOS_PLAT(0.4), dec(PLIE, 0.55, 0), ...MONTE(0.55, 0.8), HAUT(0.8), dec(DEBOUT, 0.97, 0)] });
      EXERCICES["demi-salutation-soleil"].clesFemme = EXERCICES["demi-salutation-soleil"].cles.map(k => { const c = copie(k); if (k.t > 0.39 && k.t < 0.41) c.racine.p[1] -= 1.8; return c; }); }
    // LOT 453 : du chien au cobra (pike to cobra) — chien tête en bas, glisser par la planche jusqu'au cobra, puis remonter les hanches
    { const X = n => EXERCICES[n].cles;
      const dec = (k, t, dz) => { const c = copie(k); c.t = t; c.racine.p[2] += dz;
        for (const m of [c.bras.G, c.bras.D, c.jambes.G, c.jambes.D]) if (m.ik) m.ik[2] += dz; return c; };
      const PL = X("chaturanga"), CO = X("cobra"), CH0 = X("chien-tete-en-bas");
      const CH = CH0.map(k => { const c = copie(k); c.racine.p[1] -= 2.5; return c; });
      const ROULE = t => { const c = dec(PL[2], t, -16); c.racine.p[1] -= 3; for (const m of [c.jambes.G, c.jambes.D]) { m.ik[1] = 12; m.pied = [160, 0, 0]; } return c; };
      const HAUT_CO = (t, h = 3) => { const c = dec(CO[1], t, -14); c.racine.p[1] += h; return c; };
      const MI = t => { const a = dec(CH[0], t, -44), c = dec(PL[0], t, -16);
        c.racine = { p: c.racine.p.map((v, i) => (v + a.racine.p[i]) / 2), r: c.racine.r.map((v, i) => (v + a.racine.r[i]) / 2) };
        for (const s of ["G", "D"]) { const m = c.jambes[s]; m.ik = m.ik.map((v, i) => (v + a.jambes[s].ik[i]) / 2); m.ik[1] = 20; m.pied = [72, 0, 0]; } return c; };
      E("chien-cobra", { nom: "Du chien au cobra", recalageDe: "chien-cobra", vue: "profil", duree: 6, reps: 8, affiche: 0.5, camera: { cible: [0, 40, -30], dist: 480, el: 8 },
        accessoires: [{ type: "tapis", p0: [0, 0, -40] }], muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "lombaires", "abdominaux"] },
        tempo: [[0, "Chien tête en bas, hanches hautes"], [0.2, "Avancer les épaules au-dessus des mains, planche"], [0.35, "Descendre les hanches et ouvrir la poitrine : cobra"], [0.6, "Repousser le sol, remonter les hanches en chien"]],
        cles: [dec(CH[1], 0, -44), dec(CH[0], 0.12, -44), MI(0.185), dec(PL[0], 0.25, -16), ROULE(0.335), HAUT_CO(0.358, 6), HAUT_CO(0.385), dec(CO[1], 0.42, -14), dec(CO[2], 0.55, -14), HAUT_CO(0.59), HAUT_CO(0.612, 6), ROULE(0.635), dec(PL[0], 0.72, -16), MI(0.79), dec(CH[0], 0.86, -44), dec(CH[1], 0.97, -44)] }); }
    // LOT 454 : world's greatest stretch — de la planche, pied à côté de la main, coude vers le cou-de-pied, rotation bras vers le ciel ; un côté puis l'autre
    { const b = EXERCICES["planche-spiderman"], P = b.cles[0];
      const W = (t, sg, ph) => { const k = copie(P); k.t = t; if (!ph) return k;
        const c = sg > 0 ? "G" : "D", o = sg > 0 ? "D" : "G";
        if (ph === 4) { k.racine.p[0] = 3 * sg; k.racine.p[1] += 3; k.jambes[c] = { ik: [36 * sg, 32, -14], pole: [sg, 0.4, 0.2], pied: [80, 0, 40 * sg] }; return k; }
        k.racine = { p: [4 * sg, 41, -6], r: [54, 0, 0] };
        k.colonne = { lomb: { flex: ph === 2 ? 10 : 0, rot: 0 }, thorax: { flex: 0, rot: ph === 3 ? 38 * sg : 0 }, cou: { flex: -8, rot: ph === 3 ? 30 * sg : 0 } };
        k.jambes[c] = { ik: [28 * sg, 8, 28], pole: [0.6 * sg, 1, 1], pied: [0, 10 * sg, 0] };
        k.jambes[o] = { ik: [-10 * sg, 13, -86], pole: [0, -1, 0], pied: [110, 0, 0] };
        k.bras[o] = { ik: [-14 * sg, 3, 40], pole: [-0.6 * sg, 0.15, -1], main: [90, 180, 0] };
        k.bras[c] = ph === 1 ? { ik: [12 * sg, 3, 42], pole: [0.6 * sg, 0.15, -1], main: [90, 180, 0] }
          : ph === 2 ? { ik: [14 * sg, 16, 30], pole: [0.3 * sg, 1, 0] }
          : { ik: [26 * sg, 118, 8], pole: [sg, 0, 0] }; return k; };
      E("world-greatest-stretch", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "World's greatest stretch", recalageDe: "world-greatest-stretch", vue: "3/4", duree: 16, reps: 3, affiche: 0.25,
        camera: { cible: [0, 50, -10], dist: 460, el: 14 }, accessoires: [{ type: "tapis", p0: [0, 0, -30] }], muscles: { p: ["fléchisseurs de hanche", "obliques"], s: ["ischios", "fessiers", "pectoraux"] },
        tempo: [[0, "Planche, poser le pied gauche à côté de la main gauche"], [0.1, "Descendre le coude gauche vers le cou-de-pied"], [0.18, "Ouvrir : bras gauche vers le ciel, regarder la main"], [0.38, "Revenir en planche"], [0.5, "Même chose côté droit"]],
        cles: [W(0, 1, 0), W(0.035, 1, 4), W(0.07, 1, 1), W(0.13, 1, 2), W(0.19, 1, 1), W(0.26, 1, 3), W(0.36, 1, 3), W(0.41, 1, 1), W(0.44, 1, 4), W(0.47, 1, 0),
               W(0.505, -1, 4), W(0.54, -1, 1), W(0.6, -1, 2), W(0.66, -1, 1), W(0.73, -1, 3), W(0.83, -1, 3), W(0.88, -1, 1), W(0.915, -1, 4), W(0.95, -1, 0)] }); }
    // LOT 456 : superman puis pompe — à plat ventre, superman, mains sous les épaules, pousser en planche, redescendre
    { const X = n => EXERCICES[n].cles;
      const dec = (k, t, dz) => { const c = copie(k); c.t = t; c.racine.p[2] += dz;
        for (const m of [c.bras.G, c.bras.D, c.jambes.G, c.jambes.D]) if (m.ik) m.ik[2] += dz; return c; };
      const SU = X("superman"), CO = X("cobra"), PL = X("chaturanga");
      const ROULE = t => { const c = dec(PL[2], t, 2); c.racine.p[1] -= 3; for (const m of [c.jambes.G, c.jambes.D]) { m.ik[1] = 12; m.pied = [160, 0, 0]; } return c; };
      const COTE = t => { const c = dec(SU[0], t, 0); c.racine.p[1] += 1; c.jambes = copie(CO[0].jambes); c.bras = bras2({ ik: [62, 5, 48], pole: [0, 1, 0], main: [90, 180, 0] }); return c; };
      const HAUT_CO = (t, h) => { const c = dec(CO[0], t, 0); c.racine.p[1] += h; return c; };
      E("superman-pompe", { nom: "Superman puis pompe", recalageDe: "superman-pompe", vue: "profil", duree: 8, reps: 8, affiche: 0.6, camera: { cible: [0, 30, -20], dist: 460, el: 8 },
        accessoires: [{ type: "tapis", p0: [0, 0, -20] }], muscles: { p: ["lombaires", "pectoraux"], s: ["fessiers", "triceps", "deltoides"] },
        tempo: [[0, "À plat ventre, bras devant"], [0.05, "Superman : décoller bras, poitrine et jambes"], [0.32, "Reposer, mains sous les épaules"], [0.45, "Pousser : planche bras tendus"], [0.75, "Redescendre au sol"]],
        cles: [dec(SU[0], 0, 0), dec(SU[2], 0.12, 0), dec(SU[3], 0.24, 0), dec(SU[5], 0.3, 0), COTE(0.345), dec(CO[0], 0.385, 0), HAUT_CO(0.41, 4), HAUT_CO(0.43, 6), ROULE(0.45), dec(PL[2], 0.5, 2), dec(PL[0], 0.6, 2), dec(PL[0], 0.68, 2),
               dec(PL[2], 0.78, 2), ROULE(0.83), HAUT_CO(0.85, 6), HAUT_CO(0.87, 4), dec(CO[0], 0.9, 0), COTE(0.935), dec(SU[5], 0.97, 0)] });
      EXERCICES["superman-pompe"].clesFemme = EXERCICES["superman-pompe"].cles.map(k => { const c = copie(k); if (k.t === 0.12) c.racine.p[1] -= 0.8; return c; }); }
    // LOT 461 : passe poitrine au médecine-ball — ballon contre la poitrine, poussée explosive bras tendus en avançant le poids du corps, retour (le ballon reste dans les mains)
    { const b = EXERCICES["slam-medecine"], k0 = b.cles[0];
      const C = (t, u, pas) => { const k = copie(k0); k.t = t;
        k.racine = { p: [0, 96 - 3 * (1 - u) * 0, 6 * u], r: [8 * u, 0, 0] };
        k.jambes = { G: { ik: [12, 8, 4], pole: [0.2, 0, 1], pied: [0, 8, 0] }, D: { ik: [-12, 8, -4], pole: [-0.2, 0, 1], pied: [0, -8, 0] } };
        const m = (x, y, z) => ({ ...copie(k0.bras.G), ik: [x, y, z], pole: [1, -0.3, -0.2] });
        const G = m(13, 128 + 4 * u, 24 + 44 * u), D = { ...m(-13, 128 + 4 * u, 24 + 44 * u), pole: [-1, -0.3, -0.2], paume: k0.bras.D.paume };
        k.bras = { G, D }; return k; };
      E("passe-poitrine-medecine", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Passe poitrine au médecine-ball", recalageDe: "passe-poitrine-medecine", vue: "profil", duree: 2.4, reps: 10, affiche: 0.4,
        camera: { cible: [0, 100, 20], dist: 480, el: 6 }, muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux"] },
        tempo: [[0, "Debout, ballon contre la poitrine, coudes ouverts"], [0.2, "Pousser fort, bras tendus, en avançant le poids du corps"], [0.55, "Ramener le ballon à la poitrine"]],
        cles: [C(0, 0), C(0.2, 0.6), C(0.32, 1), C(0.45, 1), C(0.7, 0.3), C(0.95, 0)] }); }
    // LOT 462 : lancer arrière par-dessus la tête au médecine-ball — accroupi ballon bas entre les jambes, extension explosive, ballon balancé au-dessus et derrière la tête (le ballon reste dans les mains)
    { const b = EXERCICES["slam-medecine"], HAUT = b.cles[0], BAS = b.cles[2];
      const bas = t => { const k = copie(BAS); k.t = t; k.racine.p[1] -= 12; k.racine.r[0] = 50;
        for (const s of ["G", "D"]) { k.bras[s].ik = [k.bras[s].ik[0], 42, 30]; } return k; };
      const mi = t => { const k = copie(HAUT); k.t = t; k.racine.r[0] = 10;
        for (const s of ["G", "D"]) { k.bras[s].ik = [k.bras[s].ik[0], 140, 50]; } return k; };
      const haut = t => { const k = copie(HAUT); k.t = t; k.racine.p[1] += 1; k.colonne = { lomb: { flex: -14, rot: 0 }, thorax: { flex: -10, rot: 0 }, cou: { flex: -18 } };
        for (const s of ["G", "D"]) { k.bras[s].ik = [k.bras[s].ik[0], 196, -22]; } return k; };
      E("lancer-arriere-medecine", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Lancer arrière par-dessus la tête au médecine-ball", recalageDe: "lancer-arriere-medecine", vue: "profil", duree: 3, reps: 8, affiche: 0.42,
        camera: { cible: [0, 100, 0], dist: 520, el: 6 }, muscles: { p: ["fessiers", "quadriceps", "lombaires"], s: ["deltoides", "ischios"] },
        tempo: [[0, "Debout, ballon tenu bras tendus"], [0.12, "Descendre : ballon entre les jambes, fesses en arrière"], [0.32, "Exploser : jambes, hanches, puis bras vers le ciel et derrière la tête"], [0.6, "Revenir debout"]],
        cles: [mi(0), bas(0.15), bas(0.25), mi(0.34), haut(0.42), haut(0.5), mi(0.7), mi(0.95)] });
      EXERCICES["lancer-arriere-medecine"].clesFemme = EXERCICES["lancer-arriere-medecine"].cles.map(k => { const c = copie(k); if (k.t === 0.42 || k.t === 0.5) c.racine.p[1] -= 2; return c; }); }
    // LOT 463 : au sol sur le dos avec médecine-ball — lancer poitrine (pousser le ballon vers le plafond) et pullover (ballon de derrière la tête au-dessus de la poitrine) ; genoux fléchis, pieds à plat
    { const b = EXERCICES["slam-medecine"], s0 = EXERCICES["savasana"].cles[0], tenue = b.cles[0].bras;
      const base = (t, hy, hz) => { const k = copie(s0); k.t = t;
        k.jambes = { G: { ik: [14, 8, 44], pole: [0.2, 1, 0], pied: [0, 0, 0] }, D: { ik: [-14, 8, 44], pole: [-0.2, 1, 0], pied: [0, 0, 0] } };
        k.bras = { G: { ...copie(tenue.G), ik: [13, hy, -hz], pole: [1, -0.5, 0] }, D: { ...copie(tenue.D), ik: [-13, hy, -hz], pole: [-1, -0.5, 0] } }; return k; };
      const comm = { ...copie(b), erreur: undefined, clesFemme: undefined, vue: "profil", camera: { cible: [0, 30, 0], dist: 440, el: 14 }, accessoires: [...b.accessoires, { type: "tapis", p0: [0, 0, 0] }] };
      E("lancer-poitrine-allonge-medecine", { ...comm, nom: "Lancer poitrine allongé au médecine-ball", recalageDe: "lancer-poitrine-allonge-medecine", duree: 2.4, reps: 10, affiche: 0.4,
        muscles: { p: ["pectoraux", "triceps"], s: ["deltoides"] },
        tempo: [[0, "Sur le dos, genoux fléchis, ballon sur la poitrine"], [0.2, "Pousser le ballon vers le plafond, bras tendus"], [0.55, "Le ramener à la poitrine en amortissant"]],
        cles: [base(0, 30, 30), base(0.18, 58, 30), base(0.32, 78, 30), base(0.45, 78, 30), base(0.7, 50, 30), base(0.95, 30, 30)] });
      E("pullover-allonge-medecine", { ...comm, nom: "Pullover allongé au médecine-ball", recalageDe: "pullover-allonge-medecine", duree: 3.2, reps: 10, affiche: 0.25,
        muscles: { p: ["grand dorsal", "pectoraux"], s: ["abdominaux", "triceps"] },
        tempo: [[0, "Sur le dos, ballon tenu bras tendus au-dessus de la poitrine"], [0.1, "Descendre le ballon derrière la tête, bras presque tendus"], [0.5, "Ramener au-dessus de la poitrine en serrant les abdos"]],
        cles: [base(0, 76, 32), base(0.15, 66, 64), base(0.3, 38, 90), base(0.4, 16, 100), base(0.5, 16, 100), base(0.62, 38, 90), base(0.76, 66, 64), base(0.95, 76, 32)] }); }
    // LOT 464 : planche, toucher alterné d'un médecine-ball posé devant les mains
    { const b = EXERCICES["planche-tape-epaule"];
      const cles = b.cles.map(k => { const c = copie(k); for (const s of ["G", "D"]) { const m = c.bras[s]; if (m.ik[1] > 10) { const sg = s === "G" ? 1 : -1; c.bras[s] = { ik: [-3 * sg, 27, 70], pole: [0.3 * sg, 1, 0.3], main: [90, 180, 0] }; } } return c; });
      E("planche-touche-ballon", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Planche, toucher le médecine-ball", recalageDe: "planche-touche-ballon", camera: { cible: [0, 30, 20], dist: 420, el: 16 },
        accessoires: [...b.accessoires, { type: "machine", pieces: [{ s: 12, p: [0, 12, 72], m: "cuir" }] }], muscles: { p: ["abdominaux", "obliques"], s: ["deltoides", "pectoraux"] },
        tempo: [[0, "Planche bras tendus, ballon posé devant les mains"], [0.15, "Toucher le ballon d'une main sans tourner les hanches"], [0.5, "Changer de main"]], cles }); }
    // LOT 474 : assis sur une chaise (base du lot 426), cheville gauche posée sur le genou droit, la main droite tire les orteils (fléchisseurs / extenseurs des orteils)
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0];
      const CROISE = p => ({ ik: [-8, 58, 34], pole: [1, 0.4, 0.2], pied: [p, 0, 0] });
      const A = (t, p, tire) => { const k = copie(k0); k.t = t; k.colonne = { lomb: { flex: 8, rot: 0 }, thorax: { flex: 10, rot: 0 }, cou: { flex: 18 } };
        k.jambes.G = CROISE(p); k.bras = { G: { ik: [6, 66, 34], pole: [1, -0.3, 0] }, D: { ik: [-24 - tire, 64, 36], pole: [-1, -0.3, 0] } }; return k; };
      E("etirement-orteils-assis", { vue: "3/4", camera: { cible: [0, 70, 10], dist: 360, el: 14 }, ombre: b.ombre, accessoires: b.accessoires,
        nom: "Étirement des orteils, cheville posée sur le genou (assis)", recalageDe: "etirement-orteils-assis", duree: 10, reps: 2, affiche: 0.5,
        muscles: { p: ["mollets"], s: [] }, tempo: [[0, "Assis, cheville posée sur le genou opposé, main sur les orteils"], [0.15, "Tirer doucement les orteils · tenir"], [0.85, "Relâcher, puis changer de pied"]],
        cles: [A(0, 0, 0), A(0.2, 25, 2), A(0.8, 25, 2), A(0.97, 0, 0)] }); }
    // LOT 475 : assis sur une chaise (base du lot 426) — talons levés (mollets assis, sans charge) et pointes relevées (tibial antérieur), mains sur les cuisses
    { const b = EXERCICES["chaise-developpe-epaules"], k0 = b.cles[0], D = Math.PI / 180;
      const A = (t, a) => { const k = copie(k0); k.t = t; const r = Math.max(a, 0) * D, dy = 13 * Math.sin(r) - 8 * (1 - Math.cos(r));   // talon levé : la cheville tourne autour de l'avant du pied
        k.jambes = jambes2({ ik: [13, 8 + dy, 36 + 13 * (1 - Math.cos(r))], pole: [0.15, 1, 0.2], pied: [a, 6, 0] });
        k.bras = bras2({ ik: [12, 80 + dy, 22], pole: [1, -0.3, 0] }); return k; };
      const base = { vue: "profil", camera: { cible: [0, 45, 10], dist: 380, el: 6 }, ombre: b.ombre, accessoires: b.accessoires };
      E("chaise-talons", { ...base, nom: "Mollets assis sur une chaise (talons levés, sans charge)", recalageDe: "chaise-talons", duree: 3, reps: 15, affiche: 0.4,
        muscles: { p: ["mollets"], s: [] }, tempo: [[0, "Assis, pieds à plat, mains sur les cuisses"], [0.1, "Monter les talons, l'avant du pied reste au sol"], [0.55, "Redescendre lentement"]],
        cles: [A(0, 0), A(0.4, 32), A(0.55, 32), A(0.95, 0)] });
      E("chaise-pointes", { ...base, nom: "Relevés des pointes de pieds assis sur une chaise (tibial antérieur)", recalageDe: "chaise-pointes", duree: 2, reps: 15, affiche: 0.45,
        muscles: { p: ["tibial"], s: [] }, tempo: [[0, "Assis, talons au sol"], [0.1, "Relever les orteils vers les tibias"], [0.55, "Reposer lentement"]],
        cles: [A(0, 0), A(0.4, -28), A(0.55, -28), A(0.95, 0)] }); }
    // LOT 476 : balle de massage — sous le haut du dos (géométrie du rouleau du lot 324, balle sous l'omoplate gauche) et sous la voûte du pied, debout
    { const b = EXERCICES["rouleau-dos"];
      E("balle-dos", { ...copie(b), nom: "Balle de massage sous l'omoplate", recalageDe: "rouleau-dos", accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "machine", pieces: [{ s: 14, p: [8, 14, -43], m: "cuir" }] }],
        muscles: { p: ["trapezes", "rhomboides"], s: ["deltoides"] },
        tempo: [[0, "Balle sous l'omoplate, bras croisés, fesses levées"], [0.5, "Rouler doucement sur la balle autour de l'omoplate, puis revenir"]] });
      const k0 = EXERCICES["posture-montagne"].cles[0];
      const P = (t, z) => { const k = copie(k0); k.t = t; k.racine.p = [-3, 96.5, 0]; k.bras = bras2({ fk: { flex: 4, abd: 8 }, coude: 8 });
        k.jambes = { G: { ik: [12, 14, z], pole: [0.1, 0, 1], pied: PIED_PLAT(2) }, D: { ik: [-10, 8, 3], pole: [0.1, 0, 1], pied: PIED_PLAT(2) } }; return k; };
      E("balle-pied", { nom: "Balle de massage sous le pied (debout)", recalageDe: "balle-pied", vue: "3/4", duree: 4, reps: 6, affiche: 0.3,
        camera: { cible: [0, 60, 10], dist: 420, el: 8 }, ombre: [0, 0, 70, 70], accessoires: [{ type: "machine", pieces: [{ s: 4, p: [12, 4, 6], m: "cuir" }] }],
        muscles: { p: ["mollets"], s: [] }, tempo: [[0, "Debout, balle sous la voûte du pied"], [0.1, "Rouler le pied d'avant en arrière en appuyant doucement"], [0.5, "Revenir"]],
        cles: [P(0, -6), P(0.5, 6), P(0.98, -6)] }); }
    // LOT 477 : balle de massage sous le ventre — à plat ventre sur les avant-bras (géométrie du rouleau sous les quadriceps, lot 325), la balle sous le bas du ventre, le corps roule doucement
    { const ZR = -40, mainsZ = appui(33, 23, 43, 28, ZR).zs + 23;
      const P = (t, L, fl) => { const a = appui(33, 23, 43, L, ZR);
        return { t, racine: { p: [0, a.y, a.z], r: [a.pitch, 0, 0] }, colonne: col(0, 0, -10),
          bras: bras2({ ik: [15, 4, a.zs + 23], pole: [0.1, -1, -0.4], main: MAIN_SOL }), jambes: { G: { fk: { flex: fl, abd: 4 }, genou: 0, cheville: 35 }, D: { fk: { flex: fl, abd: 4 }, genou: 0, cheville: 35 } } }; };
      E("balle-ventre", { nom: "Balle de massage sous le ventre", duree: 4, reps: 6, affiche: 0.5, vue: "profil", recalageDe: "balle-ventre",
        camera: { cible: [0, 25, -50], dist: 400, el: 10 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, -40] }, { type: "machine", pieces: [{ s: 8, p: [0, 8, ZR], m: "cuir" }] }],
        muscles: { p: ["abdominaux"], s: ["obliques"] },
        tempo: [[0, "À plat ventre sur les avant-bras, balle sous le bas du ventre"], [0.5, "Respirer lentement en laissant le ventre s'enfoncer sur la balle, rouler un peu"]],
        cles: [P(0, -6, -16), P(0.5, -9, -15), P(0.98, -6, -16)] }); }
    // LOT 478 : balle et rouleau de massage sous la poitrine — pose de la balle sous le ventre (lot 477, mêmes clés et recalage), l'objet avancé sous le haut de la poitrine
    { const b = EXERCICES["balle-ventre"], Z = -27;
      const base = { ...copie(b), recalageDe: "balle-ventre", muscles: { p: ["pectoraux"], s: ["deltoides"] } };
      E("balle-poitrine", { ...base, nom: "Balle de massage sous la poitrine",
        accessoires: [{ type: "tapis", p0: [0, 0, -40] }, { type: "machine", pieces: [{ s: 10, p: [4, 10, Z], m: "cuir" }] }],
        tempo: [[0, "À plat ventre sur les avant-bras, balle sous le haut de la poitrine"], [0.5, "Laisser le poids appuyer, rouler doucement de haut en bas"]] });
      E("rouleau-poitrine", { ...base, nom: "Rouleau de massage sous la poitrine",
        accessoires: [{ type: "tapis", p0: [0, 0, -40] }, { type: "machine", pieces: [{ c: [7, 24], r: [0, 0, 90], p: [0, 7, Z - 2], m: "cuir" }] }],
        tempo: [[0, "À plat ventre sur les avant-bras, rouleau sous la poitrine"], [0.5, "Rouler doucement de la poitrine vers l'avant des épaules, puis revenir"]] }); }
    // LOT 479 : saut sur box — face à une box de 40 cm, élan des bras, saut genoux groupés, réception amortie sur la box, se redresser, redescendre en arrière un pied après l'autre
    { const k0 = EXERCICES["squat"].cles[0];
      const BOX = [{ type: "machine", pieces: [{ b: [50, 40, 40], p: [0, 20, 48] }] }];
      const PD = (x, y, z, s, a = 0) => ({ ik: [x, y, z], pole: [0.3 * s, 0, 1], pied: [a, 10 * s, 0] });
      const K = (t, rp, rr, g, d, bras) => { const k = copie(k0); k.t = t; k.racine = { p: rp, r: [rr, 0, 0] }; k.colonne = { lomb: { flex: rr * 0.15, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: -6 } };
        k.bras = bras2({ fk: { flex: bras, abd: 10 }, coude: 20 }); k.jambes = { G: g, D: d }; return k; };
      const SOL = (z = 0) => [PD(13, 8, z, 1), PD(-13, 8, z, -1)], BOXP = (z = 46, y = 48) => [PD(13, y, z, 1), PD(-13, y, z, -1)];
      E("saut-box", { nom: "Saut sur box", recalageDe: "saut-box", vue: "profil", camera: { cible: [0, 92, 26], dist: 580, el: 6 }, accessoires: BOX, duree: 4, reps: 6, affiche: 0.55,
        muscles: { p: ["quadriceps", "fessiers"], s: ["mollets", "ischios"] }, tempo: [[0, "Debout face à la box"], [0.1, "Fléchir, bras en arrière"], [0.3, "Sauter en lançant les bras, genoux vers la poitrine"], [0.5, "Atterrir doucement sur la box, genoux fléchis"], [0.72, "Se redresser, puis redescendre en arrière un pied après l'autre"]],
        cles: [K(0, [0, 99, 0], 0, ...SOL(), 0),
               K(0.15, [0, 78, -4], 24, ...SOL(), -40),
               K(0.28, [0, 104, 6], 4, PD(13, 18, 4, 1, 30), PD(-13, 18, 4, -1, 30), 150),
               K(0.4, [0, 132, 20], 12, PD(13, 64, 16, 1), PD(-13, 64, 16, -1), 100),
               K(0.52, [0, 118, 40], 24, ...BOXP(48), 60),
               K(0.68, [0, 139, 46], 0, ...BOXP(46), 10),
               K(0.76, [0, 132, 36], 4, PD(13, 48, 46, 1), PD(-13, 60, 20, -1), 15),
               K(0.84, [0, 112, 18], 4, PD(13, 48, 40, 1), PD(-13, 8, 2, -1), 15),
               K(0.91, [0, 104, 6], 2, PD(13, 58, 18, 1, -10), PD(-13, 8, 0, -1), 10),
               K(0.98, [0, 99, 0], 0, ...SOL(), 0)] }); }
    // LOT 484 : rouleau de massage sous le côté du dos (grand dorsal) — allongé sur le côté gauche, avant-bras au sol, le flanc posé sur le rouleau, le corps glisse de l'aisselle vers la taille
    { const P = (t, x, y) => ({ t, racine: { p: [x, y, 0], r: [0, 0, -80] }, colonne: { lomb: { lat: 0 }, thorax: {}, cou: { lat: -8 } },
        bras: { G: { ik: [84 + x, 18, 2], pole: [0, 1, 0] }, D: { ik: [30 + x, 4, 34], pole: [0, 1, 1], main: MAIN_SOL } },
        jambes: { G: { fk: { abd: 0 }, genou: 0 }, D: { fk: { abd: 0 }, genou: 0 } } });
      E("rouleau-cote", { nom: "Rouleau de massage sous le côté du dos (grand dorsal)", recalageDe: "rouleau-cote", duree: 4, reps: 6, affiche: 0.3, vue: "3/4",
        camera: { cible: [-20, 28, 0], dist: 408, el: 22 }, ombre: [-20, 0, 220, 70],
        accessoires: [{ type: "tapis", p0: [-20, 0, 0], ry: 90 }, { type: "machine", pieces: [{ c: [7, 44], r: [90, 0, 0], p: [32, 7, 0], m: "cuir" }] }],
        muscles: { p: ["dorsaux"], s: ["obliques"] }, tempo: [[0, "Sur le côté, rouleau sous l'aisselle, appui sur l'avant-bras"], [0.5, "Rouler doucement vers la taille, puis revenir"]],
        cles: [P(0, 0, 30), P(0.5, 8, 28), P(0.98, 0, 30)] }); }
    { const b = EXERCICES["rouleau-cote"];
      E("balle-cote", { ...copie(b), nom: "Balle de massage sous le côté du dos (grand dorsal)", recalageDe: "rouleau-cote",
        accessoires: [b.accessoires[0], { type: "machine", pieces: [{ s: 8, p: [32, 8, 0], m: "cuir" }] }],
        tempo: [[0, "Sur le côté, balle sous le grand dorsal, bras du dessous allongé"], [0.5, "Rouler doucement sur la balle, puis revenir"]] }); }
    // LOT 485 : rouleau de massage sous les tibias (tibial antérieur) — à quatre pattes (pose du bird-dog), les tibias posés sur le rouleau, le corps avance et recule pour rouler des chevilles aux genoux
    { const MS = [MAIN_SOL[0], MAIN_SOL[1], MAIN_SOL[2]], H = 13;
      const P = (t, d) => ({ t, racine: { p: [0, 48 + H, d], r: [86, 0, 0] }, colonne: col(0, 0, -12),
        bras: { G: { ik: [17, 3, 44], pole: [0, 0, -1], main: MS }, D: { ik: [-17, 3, 44], pole: [0, 0, -1], main: MS } },
        jambes: { G: { ik: [9, 7 + H, -45 + d], pole: [0, -1, 0.2], pied: [170, 0, 0] }, D: { ik: [-9, 7 + H, -45 + d], pole: [0, -1, 0.2], pied: [170, 0, 0] } } });
      E("rouleau-tibias", { nom: "Rouleau de massage sous les tibias", recalageDe: "rouleau-tibias", duree: 4, reps: 6, affiche: 0.3, vue: "profil",
        camera: { cible: [0, 40, 0], dist: 380, el: 12 }, ombre: [0, 0, 70, 200],
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "machine", pieces: [{ c: [7, 44], r: [0, 0, 90], p: [0, 7, -24], m: "cuir" }] }],
        muscles: { p: ["tibial"], s: [] }, tempo: [[0, "À quatre pattes, tibias posés sur le rouleau"], [0.5, "Avancer et reculer doucement pour rouler des chevilles aux genoux"]],
        cles: [P(0, 0), P(0.5, 14), P(0.98, 0)] }); }
    // LOT 486 : rouleau de massage sous la nuque — allongé sur le dos genoux fléchis (pose du lot 463), la base du crâne posée sur le rouleau ; rotation lente de la tête, ou relâchement (décompression)
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, rot, fl = 0) => { const k = copie(s0); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: fl, rot } };
        k.jambes = { G: { ik: [14, 8, 44], pole: [0.2, 1, 0], pied: [0, 0, 0] }, D: { ik: [-14, 8, 44], pole: [-0.2, 1, 0], pied: [0, 0, 0] } };
        k.bras = bras2({ fk: { flex: -4, abd: 20, rot: 0 }, coude: 8, poignet: 0 }); return k; };
      const base = { vue: "3/4", camera: { cible: [0, 20, -20], dist: 380, el: 24 }, ombre: [0, 0, 70, 200], muscles: { p: ["trapezes"], s: [] },
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "machine", pieces: [{ c: [4.5, 40], r: [0, 0, 90], p: [0, 4.5, -67], m: "cuir" }] }] };
      E("rouleau-nuque-rotation", { ...base, nom: "Rouleau sous la nuque, rotation de la tête", recalageDe: "rouleau-nuque-rotation", duree: 6, reps: 4, affiche: 0.25,
        tempo: [[0, "Sur le dos, genoux fléchis, base du crâne sur le rouleau"], [0.1, "Tourner lentement la tête d'un côté"], [0.5, "Puis de l'autre"]],
        cles: [P(0, 0, 8), P(0.25, 35, 8), P(0.5, 0, 8), P(0.75, -35, 8), P(0.98, 0, 8)] });
      E("rouleau-nuque", { ...base, nom: "Rouleau sous la nuque (décompression)", recalageDe: "rouleau-nuque", duree: 8, reps: 2, affiche: 0.4,
        tempo: [[0, "Sur le dos, genoux fléchis, base du crâne sur le rouleau"], [0.1, "Laisser le poids de la tête s'enfoncer, rentrer légèrement le menton · respirer"]],
        cles: [P(0, 0, 8), P(0.45, 0, 14), P(0.98, 0, 8)] }); }
    // LOT 487 : versions assis sur swiss ball d'étirements et mobilités debout — le bas du corps et le ballon viennent du curl assis sur swiss ball, le haut du corps (colonne, bras) de l'exercice debout ; cibles des mains décalées de la hauteur du bassin
    { const kb = EXERCICES["curl-assis-ballon"].cles[0], BALLON = EXERCICES["curl-assis-ballon"].accessoires.filter(a => a.type === "machine");
      for (const [id, src, nom] of [["ballon-etirement-triceps", "etirement-triceps", "Étirement des triceps assis sur swiss ball"],
        ["ballon-flexion-laterale", "flexion-laterale-bras-leve", "Inclinaison latérale bras levé, assis sur swiss ball"],
        ["ballon-rotation-buste", "rotation-buste-debout", "Rotation du buste assis sur swiss ball"],
        ["ballon-bras-haut", "bras-tendus-haut", "Bras tendus vers le haut, assis sur swiss ball"]]) {
        const s = EXERCICES[src], r0 = s.cles[0].racine.p, dy = kb.racine.p[1] - r0[1], dz = kb.racine.p[2] - r0[2];
        const cles = s.cles.map(k => { const n = copie(k); n.racine = copie(kb.racine); n.jambes = copie(kb.jambes);
          for (const c of ["G", "D"]) { const b = n.bras[c]; if (b && b.ik) { b.ik[1] += dy; b.ik[2] += dz; } } return n; });
        E(id, { nom, recalageDe: id, vue: "3/4", camera: { cible: [0, 75, 0], dist: 420, el: 8 }, ombre: [0, 0, 80, 90], accessoires: copie(BALLON),
          duree: s.duree, reps: s.reps, affiche: s.affiche, muscles: copie(s.muscles), tempo: [[0, "Assis droit sur le swiss ball, pieds à plat"], ...s.tempo.slice(1)], cles }); } }
    // LOT 488 : versions assis sur une chaise de mouvements debout du haut du corps (même méthode que le lot 487 : bas du corps, bassin et chaise de « chaise-developpe-epaules »)
    { const ch = EXERCICES["chaise-developpe-epaules"], kb = ch.cles[0];
      for (const [id, src, nom] of [["chaise-coudes-arriere", "coudes-arriere", "Serrer les omoplates, coudes vers l'arrière, assis sur une chaise"],
        ["chaise-etirement-avant-bras", "etirement-poignet-flechisseurs", "Étirement des avant-bras assis sur une chaise"],
        ["chaise-dos-rond", "dos-rond-bras-devant", "Dos rond bras devant (rhomboïdes), assis sur une chaise"]]) {
        const s = EXERCICES[src], r0 = s.cles[0].racine.p, dy = kb.racine.p[1] - r0[1], dz = kb.racine.p[2] - r0[2];
        const cles = s.cles.map(k => { const n = copie(k); n.racine = copie(kb.racine); n.jambes = copie(kb.jambes);
          for (const c of ["G", "D"]) { const b = n.bras[c]; if (b && b.ik) { b.ik[1] += dy; b.ik[2] += dz; } } return n; });
        E(id, { nom, recalageDe: id, vue: "3/4", camera: copie(ch.camera), ombre: copie(ch.ombre), accessoires: copie(ch.accessoires),
          duree: s.duree, reps: s.reps, affiche: s.affiche, muscles: copie(s.muscles), tempo: [[0, "Assis droit sur la chaise, pieds à plat"], ...s.tempo.slice(1)], cles }); } }
    // LOT 491 : curl biceps allongé avec une serviette autour des pieds — sur le dos (base savasana), jambes levées qui résistent ; les coudes restent au sol le long du corps, les mains montent vers les épaules et les genoux suivent vers la poitrine
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, c, h, g) => { const k = copie(s0); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 10 } };
        k.bras = bras2({ fk: { flex: 8, abd: 10, rot: 0 }, coude: c, poignet: 0, doigts: 80, phal: 80, pouce: 60 });
        k.jambes = jambes2({ fk: { flex: h, abd: 4, rot: 0 }, genou: g, cheville: 0 }); return k; };
      E("curl-serviette-allonge", { nom: "Curl biceps allongé, serviette autour des pieds", recalageDe: "curl-serviette-allonge", duree: 3, reps: 10, affiche: 0.5, vue: "profil",
        camera: { cible: [0, 25, 0], dist: 380, el: 14 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["biceps"], s: ["avant-bras", "abdominaux"] },
        tempo: [[0, "Sur le dos, serviette autour des pieds, jambes levées qui résistent"], [0.1, "Plier les coudes : tirer la serviette vers la poitrine"], [0.55, "Redescendre lentement"]],
        cles: [P(0, 20, 45, 50), P(0.45, 125, 75, 95), P(0.55, 125, 75, 95), P(0.98, 20, 45, 50)] }); }
    // LOT 493 : pierre d'Atlas (strongman) — trajectoire du soulevé de terre, mais les bras enlacent une grosse boule tenue entre les deux mains, coudes ouverts ; la pierre monte du sol jusqu'à la poitrine
    { const b = EXERCICES["souleve-de-terre"], HZ = [[24, 32], [46, 33], [70, 34], [95, 34], [116, 34], [116, 34], [95, 34], [70, 34], [46, 33], [24, 32]];
      const cles = b.cles.map((k, i) => { const n = copie(k), [y, z] = HZ[i];
        n.bras = { G: { ik: [21, y, z], pole: [1, -0.3, -0.3], doigts: 30, phal: 30, pouce: 20 }, D: { ik: [-21, y, z], pole: [-1, -0.3, -0.3], doigts: 30, phal: 30, pouce: 20 } }; return n; });
      E("pierre-atlas", { nom: "Pierre d'Atlas (strongman)", recalageDe: "pierre-atlas", duree: b.duree, reps: 5, affiche: 0.5, vue: "3/4", camera: copie(b.camera), ombre: copie(b.ombre),
        accessoires: [{ type: "machine", pieces: [{ s: 20, m: "cadre" }], main: "2" }],
        muscles: { p: ["fessiers", "lombaires", "ischios"], s: ["biceps", "trapezes", "quadriceps"] },
        tempo: [[0, "Pieds de part et d'autre de la pierre, l'enlacer à deux bras"], [0.3, "Pousser des hanches : la pierre monte contre le corps"], [0.5, "Debout, pierre serrée contre la poitrine"], [0.75, "Redescendre en gardant le dos plat"]],
        cles }); }
    // LOT 494 : retournement de pneu (strongman) — le pneu posé à plat devant (même pièce que « masse-pneu », rapproché) ; accroupi, doigts sous le bord, poussée des jambes et des hanches puis poussée des bras vers l'avant et le haut. Le pneu reste dessiné à plat : seule la trajectoire du corps est montrée
    { const b = EXERCICES["souleve-de-terre"], J = i => copie(b.cles[i].jambes), col0 = copie(b.cles[0].colonne);
      const K = (t, r, rx, i, y, z, pole) => ({ t, racine: { p: r, r: [rx, 0, 0] }, colonne: col0, jambes: J(i),
        bras: { G: { ik: [22, y, z], pole, doigts: 60, phal: 60, pouce: 40 }, D: { ik: [-22, y, z], pole: [-pole[0], pole[1], pole[2]], doigts: 60, phal: 60, pouce: 40 } } });
      const BAS = [0.2, 0, -1], HAUT = [0.3, -1, 0];
      E("retournement-pneu", { nom: "Retournement de pneu (strongman)", recalageDe: "retournement-pneu", duree: 4, reps: 6, affiche: 0.6, vue: "profil",
        camera: { cible: [0, 70, 30], dist: 520, el: 10 }, ombre: [0, 0, 80, 200], accessoires: [{ type: "machine", pieces: [{ c: [42, 24], p: [0, 12, 74], m: "cuir" }] }],
        muscles: { p: ["fessiers", "quadriceps", "lombaires"], s: ["ischios", "deltoides", "triceps", "pectoraux"] },
        tempo: [[0, "Accroupi, poitrine contre le pneu, doigts sous le bord"], [0.25, "Pousser fort des jambes et des hanches"], [0.5, "Passer les mains dessous et pousser vers l'avant"], [0.75, "Revenir se placer"]],
        cles: [K(0, [0, 50, -26], 62, 0, 10, 30, BAS), K(0.25, [0, 82, -14], 34, 1, 48, 34, BAS), K(0.42, [0, 97, -2], 8, 3, 96, 36, HAUT),
          K(0.58, [0, 98, 4], 10, 4, 124, 60, HAUT), K(0.78, [0, 99, 0], 0, 4, 84, 12, BAS), K(0.98, [0, 50, -26], 62, 0, 10, 30, BAS)] }); }
    // LOT 495 : balle de massage sous l'avant-bras, sur une table — assis sur la chaise (base « chaise-developpe-epaules »), avant-bras gauche posé sur la balle sur la table, la main droite appuie dessus ; l'avant-bras glisse d'avant en arrière
    { const ch = EXERCICES["chaise-developpe-epaules"], kb = ch.cles[0];
      const P = (t, d) => { const k = copie(kb); k.t = t; k.colonne = { lomb: { flex: 4, rot: 0 }, thorax: { flex: 10, rot: 0 }, cou: { flex: 14 } };
        k.bras = { G: { ik: [16, 81, 50 + d], pole: [1, -0.4, 0], doigts: 20, phal: 20 }, D: { ik: [10, 89, 36 + d / 2], pole: [-1, -0.5, 0], doigts: 30, phal: 30, paume: [0, -1, 0] } }; return k; };
      E("balle-avant-bras-table", { nom: "Balle de massage sous l'avant-bras, sur une table", recalageDe: "balle-avant-bras-table", duree: 4, reps: 8, affiche: 0.3, vue: "3/4",
        camera: { cible: [0, 70, 20], dist: 380, el: 18 }, ombre: copie(ch.ombre),
        accessoires: [...copie(ch.accessoires), { type: "machine", pieces: [{ b: [70, 3, 46], p: [0, 72.5, 46], m: "cadre" }, { b: [4, 71, 4], p: [-32, 35.5, 66], m: "cadre" }, { b: [4, 71, 4], p: [32, 35.5, 66], m: "cadre" }, { s: 3.5, p: [15, 77.5, 36], m: "cuir" }] }],
        muscles: { p: ["avant-bras"], s: [] }, tempo: [[0, "Avant-bras posé sur la balle, sur la table"], [0.1, "Appuyer avec l'autre main et faire rouler la balle du poignet vers le coude"]],
        cles: [P(0, 0), P(0.5, 10), P(0.98, 0)] }); }
    // LOT 496 : rouleau de massage sous l'extérieur de la jambe (péroniers) — position de planche latérale sur l'avant-bras gauche (même repère que « planche-laterale »), hanche basse, l'extérieur du bas de la jambe posé sur le rouleau ; le corps glisse de la cheville au genou
    { const P = (t, x, y) => ({ t, racine: { p: [x, y, 0], r: [0, 0, -76] }, colonne: { lomb: { lat: -6 }, thorax: {}, cou: { lat: -8 } },
        bras: { G: { ik: [44, 4, 24], pole: [0, -1, -1], main: MAIN_SOL }, D: { ik: [20 + x, 4, 30], pole: [0, 1, 1], main: MAIN_SOL } },
        jambes: { G: { fk: { abd: 0 }, genou: 0 }, D: { fk: { abd: 0, flex: 30 }, genou: 60 } } });
      E("rouleau-peroniers", { nom: "Rouleau de massage sous l'extérieur de la jambe (péroniers)", recalageDe: "rouleau-peroniers", duree: 4, reps: 6, affiche: 0.3, vue: "3/4",
        camera: { cible: [-20, 28, 0], dist: 408, el: 22 }, ombre: [-20, 0, 220, 70],
        accessoires: [{ type: "tapis", p0: [-20, 0, 0], ry: 90 }, { type: "machine", pieces: [{ c: [6, 30], r: [90, 0, 0], p: [-66, 6, 0], m: "cuir" }] }],
        muscles: { p: ["mollets"], s: ["obliques"] }, tempo: [[0, "Sur le côté, appui sur l'avant-bras, l'extérieur de la jambe sur le rouleau"], [0.5, "Glisser doucement de la cheville vers le genou, puis revenir"]],
        cles: [P(0, 0, 38), P(0.5, 12, 38), P(0.98, 0, 38)] }); }
    // LOT 497 : rouleau de massage sous le triceps (sur le côté, rouleau sous le bras du dessous, même pose que « rouleau-cote ») et ouverture de la poitrine allongé sur le rouleau dans le sens de la colonne (genoux fléchis, bras ouverts qui descendent vers le sol)
    { const b = EXERCICES["rouleau-cote"];
      E("rouleau-triceps", { ...copie(b), nom: "Rouleau de massage sous le triceps (sur le côté)", recalageDe: "rouleau-triceps",
        accessoires: [b.accessoires[0], { type: "machine", pieces: [{ c: [6, 30], r: [90, 0, 0], p: [58, 6, 2], m: "cuir" }] }],
        muscles: { p: ["triceps"], s: [] }, tempo: [[0, "Sur le côté, le bras du dessous allongé, rouleau sous l'arrière du bras"], [0.5, "Glisser doucement du coude vers l'aisselle, puis revenir"]] });
      const s0 = EXERCICES["savasana"].cles[0], H = 15;
      const P = (t, ab) => { const k = copie(s0); k.t = t; k.racine.p[1] += H; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 6 } };
        k.jambes = { G: { ik: [16, 8, 40], pole: [0.2, 1, 0], pied: [0, 0, 0] }, D: { ik: [-16, 8, 40], pole: [-0.2, 1, 0], pied: [0, 0, 0] } };
        k.bras = bras2({ fk: { flex: 0, abd: ab, rot: 70 }, coude: 10, poignet: 0, doigts: 20 }); return k; };
      E("rouleau-ouverture-poitrine", { nom: "Ouverture de la poitrine allongé sur le rouleau", recalageDe: "rouleau-ouverture-poitrine", duree: 8, reps: 3, affiche: 0.4, vue: "3/4",
        camera: { cible: [0, 25, -10], dist: 380, el: 26 }, ombre: [0, 0, 70, 200],
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "machine", pieces: [{ c: [7.5, 90], r: [90, 0, 0], p: [0, 7.5, -38], m: "cuir" }] }],
        muscles: { p: ["pectoraux"], s: ["deltoides"] }, tempo: [[0, "Allongé sur le rouleau dans la longueur du dos, genoux fléchis"], [0.2, "Ouvrir les bras, paumes vers le haut, les laisser descendre vers le sol · respirer"], [0.8, "Revenir doucement"]],
        cles: [P(0, 30), P(0.25, 75), P(0.75, 75), P(0.98, 30)] }); }
    // LOT 498 : serrer un ballon entre les genoux, allongé sur le dos genoux fléchis (adducteurs, isométrique) — base savasana + jambes du lot 463, pieds rapprochés
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, x, p) => { const k = copie(s0); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 6 } };
        k.jambes = { G: { ik: [x, 8, 44], pole: [p, 1, 0], pied: [0, 0, 0] }, D: { ik: [-x, 8, 44], pole: [-p, 1, 0], pied: [0, 0, 0] } };
        k.bras = bras2({ fk: { flex: -4, abd: 14, rot: 0 }, coude: 6, poignet: 0 }); return k; };
      E("ballon-genoux-allonge", { nom: "Serrer un ballon entre les genoux, allongé", recalageDe: "ballon-genoux-allonge", duree: 5, reps: 8, affiche: 0.4, vue: "3/4",
        camera: { cible: [0, 20, 10], dist: 360, el: 26 }, ombre: [0, 0, 70, 200],
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, { type: "machine", pieces: [{ s: 9, p: [0, 40, 26], m: "cuir" }] }],
        muscles: { p: ["adducteurs"], s: ["abdominaux"] }, tempo: [[0, "Sur le dos, genoux fléchis, ballon entre les genoux"], [0.2, "Serrer le ballon · tenir"], [0.8, "Relâcher"]],
        cles: [P(0, 17, 0.35), P(0.2, 15, 0.25), P(0.8, 15, 0.25), P(0.98, 17, 0.35)] }); }
    // LOT 500 : ouvrir et fermer les mains, avant-bras posés sur une table (doigts, pouce, préhension) — chaise et table du lot 495
    { const t0 = EXERCICES["balle-avant-bras-table"], kb = EXERCICES["chaise-developpe-epaules"].cles[0];
      const M = (d, p) => ({ doigts: d, phal: d, pouce: p });
      const P = (t, d, p) => { const k = copie(kb); k.t = t; k.colonne = { lomb: { flex: 4, rot: 0 }, thorax: { flex: 8, rot: 0 }, cou: { flex: 16 } };
        k.bras = { G: { ik: [18, 78, 52], pole: [1, -0.5, 0], paume: [0, 1, 0], ...M(d, p) }, D: { ik: [-18, 78, 52], pole: [-1, -0.5, 0], paume: [0, 1, 0], ...M(d, p) } }; return k; };
      E("mains-table", { nom: "Ouvrir et fermer les mains, avant-bras sur la table", recalageDe: "mains-table", duree: 3, reps: 10, affiche: 0.5, vue: "3/4",
        camera: { cible: [0, 76, 30], dist: 260, el: 24 }, ombre: copie(t0.ombre), accessoires: [t0.accessoires[0], { type: "machine", pieces: t0.accessoires[1].pieces.slice(0, 3) }],
        muscles: { p: ["avant-bras"], s: [] }, tempo: [[0, "Avant-bras posés sur la table, mains détendues"], [0.15, "Serrer fort les doigts"], [0.5, "Ouvrir grand, écarter les doigts et le pouce"]],
        cles: [P(0, 20, 20), P(0.2, 95, 70), P(0.35, 95, 70), P(0.55, 0, -10), P(0.75, 0, -10), P(0.98, 20, 20)] }); }
    // LOT 501 : mobilisation des nerfs du bras, assis sur une chaise — bras gauche tendu sur le côté paume vers le haut, le coude se tend pendant que le poignet se relève et que la tête s'incline de l'autre côté, puis tout se relâche
    { const kb = EXERCICES["chaise-developpe-epaules"].cles[0];
      const P = (t, c, w, l) => { const k = copie(kb); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 0, rot: 0 }, cou: { flex: 0, lat: l } };
        k.bras = { G: { fk: { flex: 0, abd: 80, rot: -60 }, coude: c, poignet: w, doigts: 0, phal: 0, pouce: 0 }, D: { fk: { flex: 2, abd: 10 }, coude: 70, doigts: 30 } }; return k; };
      E("chaise-nerfs-bras", { nom: "Mobilisation des nerfs du bras, assis", recalageDe: "chaise-nerfs-bras", duree: 4, reps: 8, affiche: 0.5, vue: "face",
        camera: { cible: [0, 90, 0], dist: 380, el: 6 }, ombre: [0, 0, 80, 90], accessoires: copie(EXERCICES["chaise-developpe-epaules"].accessoires),
        muscles: { p: ["avant-bras"], s: ["trapezes"] }, tempo: [[0, "Assis droit, bras ouvert sur le côté, paume vers le haut, coude plié"], [0.15, "Tendre le coude, relever la main et pencher la tête de l'autre côté"], [0.55, "Revenir en relâchant"]],
        cles: [P(0, 70, 0, 0), P(0.4, 5, -55, -22), P(0.5, 5, -55, -22), P(0.98, 70, 0, 0)] }); }
    // LOT 503 : posture du corbeau (équilibre sur les mains) — mains à plat au sol, genoux posés sur l'arrière des bras, le poids bascule vers l'avant et les pieds décollent
    { const MS = [MAIN_SOL[0], MAIN_SOL[1], MAIN_SOL[2]];
      const P = (t, y, rx, z, fl, pz) => ({ t, racine: { p: [0, y, z], r: [rx, 0, 0] }, colonne: col(fl, 0, -20),
        bras: { G: { ik: [15, 3, 30], pole: [1, 0.2, -1], main: MS }, D: { ik: [-15, 3, 30], pole: [-1, 0.2, -1], main: MS } },
        jambes: jambes2({ fk: { flex: 120, abd: 28 }, genou: 140, cheville: pz }) });
      E("corbeau", { nom: "Posture du corbeau (bakasana)", recalageDe: "corbeau", duree: 6, reps: 3, affiche: 0.5, vue: "profil",
        camera: { cible: [0, 40, 15], dist: 360, el: 10 }, ombre: [0, 0, 70, 120], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["abdominaux", "deltoides"], s: ["triceps", "avant-bras", "pectoraux"] },
        tempo: [[0, "Accroupi, mains à plat, genoux contre l'arrière des bras"], [0.3, "Basculer vers l'avant, décoller les pieds · tenir"], [0.8, "Reposer les pieds"]],
        cles: [P(0, 44, 40, 0, 20, 20), P(0.3, 52, 58, 6, 30, 40), P(0.8, 52, 58, 6, 30, 40), P(0.98, 44, 40, 0, 20, 20)] }); }
    // LOT 504 : back lever (planche dorsale à la barre) — l'inverse du front lever : face vers le sol, le corps horizontal sous la barre, les bras tendus vers l'arrière jusqu'à la barre
    { const f = EXERCICES["front-lever"];
      const cles = f.cles.map(k => { const n = copie(k); n.racine.r[0] = 90; n.racine.p[2] = -25; n.colonne.cou.flex = 14;
        for (const c of ["G", "D"]) { n.bras[c].pole = [c === "G" ? 1 : -1, 0, -0.35]; } return n; });
      E("back-lever", { ...copie(f), erreur: undefined, clesFemme: undefined, nom: "Back lever (planche dorsale à la barre)", recalageDe: "back-lever",
        muscles: { p: ["dorsaux", "lombaires", "pectoraux"], s: ["biceps", "abdominaux", "fessiers"] },
        tempo: [[0, "Face au sol, corps horizontal sous la barre, bras tendus vers l'arrière · tenir"]], cles, clesFemme: cles.map(k => { const c = copie(k); c.racine.p[1] += 4; return c; }) }); }
    // LOT 506 : muscle-up à la barre — traction (clés de « traction »), bascule de la poitrine au-dessus de la barre, puis appui bras tendus au-dessus de la barre, et retour en suspension
    { const t = EXERCICES["traction"], H = t.cles[0], T = t.cles[1];
      const K = (t0, base, p, rx, pole, fl = 0) => { const k = copie(base); k.t = t0; k.racine = { p, r: [rx, 0, 0] }; k.colonne = { lomb: { flex: fl, rot: 0 }, thorax: { flex: fl, rot: 0 }, cou: { flex: -4 } };
        k.bras.G.pole = pole; k.bras.D.pole = [-pole[0], pole[1], pole[2]]; return k; };
      E("muscle-up", { ...copie(t), erreur: undefined, clesFemme: undefined, nom: "Muscle-up à la barre", recalageDe: "muscle-up", duree: 4.5, reps: 5, affiche: 0.6,
        camera: { cible: [0, 160, 0], dist: 640, el: 4 }, muscles: { p: ["dorsaux", "triceps", "pectoraux"], s: ["biceps", "deltoides", "abdominaux"] },
        tempo: [[0, "Suspendu, bras tendus"], [0.2, "Tirer fort, la poitrine vers la barre"], [0.4, "Basculer les épaules au-dessus de la barre"], [0.55, "Pousser jusqu'aux bras tendus · tenir"], [0.8, "Redescendre en suspension"]],
        cles: [K(0, H, [0, 115, -6], 0, [1, 0, 0.35]), K(0.25, T, [0, 160, -14], -5, [1, 0, 0.35]), K(0.4, T, [0, 182, -6], 20, [1, -0.2, -1], 10),
          K(0.55, T, [0, 213, -10], 4, [1, 0, -1]), K(0.75, T, [0, 213, -10], 4, [1, 0, -1]), K(0.98, H, [0, 115, -6], 0, [1, 0, 0.35])] }); }
    // LOT 507 : drapeau humain (human flag) — mains sur un poteau vertical, la main du haut tire, la main du bas pousse, le corps tenu à l'horizontale sur le côté
    { const P = (t, rz, x, y, ab) => ({ t, racine: { p: [x, y, 0], r: [0, 0, rz] }, colonne: { lomb: { lat: 0 }, thorax: {}, cou: { lat: 0 } },
        bras: { G: { ik: [-3, 192, 0], pole: [0, 0, -1], main: [0, 0, 90], doigts: 85, phal: 95, pouce: 100 }, D: { ik: [-3, 82, 0], pole: [0, 0, -1], main: [0, 0, 90], doigts: 85, phal: 95, pouce: 100 } },
        jambes: { G: { fk: { abd: ab }, genou: 0, cheville: -30 }, D: { fk: { abd: ab }, genou: 0, cheville: -30 } } });
      E("drapeau-humain", { nom: "Drapeau humain (human flag)", recalageDe: "drapeau-humain", duree: 6, reps: 3, affiche: 0.5, vue: "face",
        camera: { cible: [40, 120, 0], dist: 560, el: 4 }, ombre: [40, 0, 140, 60],
        accessoires: [{ type: "machine", pieces: [{ c: [3, 250], p: [-8, 125, 0], m: "cadre" }] }],
        muscles: { p: ["obliques", "dorsaux", "deltoides"], s: ["abdominaux", "triceps", "fessiers"] },
        tempo: [[0, "Mains sur le poteau, bras tendus, l'une haut l'autre bas"], [0.25, "Tirer du haut, pousser du bas : monter le corps à l'horizontale · tenir"], [0.8, "Redescendre"]],
        cles: [P(0, 25, 18, 100, 0), P(0.25, 88, 58, 128, 16), P(0.8, 88, 58, 128, 16), P(0.98, 25, 18, 100, 0)] }); }
    // LOT 508 : maltese aux anneaux (jambes écartées) — la planche écartée montée à hauteur des anneaux, bras tendus écartés sur les côtés au niveau des hanches
    { const b = EXERCICES["planche-ecartee"], Y = 96, X = 52;
      const cles = b.cles.map(k => { const n = copie(k); n.racine.p[1] = Y + 44; n.racine.p[2] = -10;
        n.bras = { G: { ik: [X, Y, 20], pole: [0, 1, 0.4], main: [90, 180, 0], doigts: 85, phal: 95, pouce: 100 }, D: { ik: [-X, Y, 20], pole: [0, 1, 0.4], main: [90, 180, 0], doigts: 85, phal: 95, pouce: 100 } }; return n; });
      const ANNEAU = x => [{ c: [1, 130], p: [x, Y + 72, 20], m: "cadre" }, { c: [7, 3], r: [0, 0, 90], p: [x, Y + 2, 20], m: "cuir" }];
      E("maltese-anneaux", { nom: "Maltese aux anneaux (jambes écartées)", recalageDe: "maltese-anneaux", duree: 5, reps: 3, affiche: 0.5, vue: "3/4",
        camera: { cible: [0, 110, 0], dist: 520, el: 8 }, ombre: [0, 0, 140, 140], accessoires: [{ type: "machine", pieces: [...ANNEAU(X), ...ANNEAU(-X)] }],
        muscles: { p: ["pectoraux", "deltoides", "dorsaux"], s: ["biceps", "abdominaux", "lombaires"] },
        tempo: [[0, "Aux anneaux, corps horizontal face au sol, bras tendus écartés · tenir"]], cles }); }
    // LOT 509 : étirement du dos en se suspendant vers l'arrière — mains sur une barre fixe à hauteur de taille, bras tendus, les hanches reculent et la poitrine descend entre les bras
    { const P = (t, y, z, rx, fl, ge) => ({ t, racine: { p: [0, y, z], r: [rx, 0, 0] }, colonne: col(0, 0, -10),
        bras: { G: { ik: [22, 100, 52], pole: [0.3, -1, 0], main: [0, 0, 180], doigts: 85, phal: 95, pouce: 100 }, D: { ik: [-22, 100, 52], pole: [-0.3, -1, 0], main: [0, 0, 180], doigts: 85, phal: 95, pouce: 100 } },
        jambes: jambes2({ fk: { flex: fl, abd: 4 }, genou: ge, cheville: 0 }) });
      E("etirement-barre-arriere", { nom: "Étirement du dos suspendu vers l'arrière à une barre", recalageDe: "etirement-barre-arriere", duree: 8, reps: 3, affiche: 0.4, vue: "profil",
        camera: { cible: [0, 80, 15], dist: 440, el: 8 }, ombre: [0, 0, 80, 160],
        accessoires: [{ type: "machine", pieces: [{ c: [1.8, 120], r: [0, 0, 90], p: [0, 100, 54], m: "cadre" }, { c: [2.5, 100], p: [55, 50, 54], m: "cadre" }, { c: [2.5, 100], p: [-55, 50, 54], m: "cadre" }] }],
        muscles: { p: ["dorsaux"], s: ["ischios", "lombaires", "deltoides"] }, tempo: [[0, "Mains sur la barre, bras tendus"], [0.2, "Reculer les hanches, laisser la poitrine descendre entre les bras · respirer"], [0.8, "Revenir debout"]],
        cles: [P(0, 99, -5, 30, 30, 8), P(0.25, 98, -22, 80, 80, 14), P(0.8, 98, -22, 80, 80, 14), P(0.98, 99, -5, 30, 30, 8)] }); }
    // LOT 512 : « hundred » de Pilates — sur le dos, tête et épaules enroulées, jambes tendues levées, bras tendus le long du corps qui battent vite de haut en bas
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, b) => { const k = copie(s0); k.t = t; k.colonne = { lomb: { flex: 6, rot: 0 }, thorax: { flex: 22, rot: 0 }, cou: { flex: 24 } };
        k.bras = bras2({ fk: { flex: 18 + b, abd: 8, rot: 0 }, coude: 0, poignet: 0, doigts: 10 }); k.jambes = jambes2({ fk: { flex: 55, abd: 4 }, genou: 0, cheville: -20 }); return k; };
      E("hundred-pilates", { nom: "Hundred (Pilates)", recalageDe: "hundred-pilates", duree: 2, reps: 10, affiche: 0.25, vue: "profil",
        camera: { cible: [0, 25, 0], dist: 380, el: 12 }, ombre: [0, 0, 70, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["abdominaux"], s: ["deltoides", "flechisseurs"] }, tempo: [[0, "Tête et épaules enroulées, jambes levées, bras tendus"], [0.1, "Battre des bras, petits mouvements rapides · inspirer 5 temps, expirer 5 temps"]],
        cles: [P(0, 0), P(0.25, 10), P(0.5, 0), P(0.75, 10), P(0.98, 0)] }); }
    // LOT 513 : kettlebell autour de la taille (« slingshot ») — base du halo kettlebell (même kettlebell tenue entre les mains), mais le tour se fait autour des hanches : devant, côté droit, derrière le dos, côté gauche
    { const h = EXERCICES["halo-kettlebell"], k0 = h.cles[0];
      const P = (t, g, d) => { const k = copie(k0); k.t = t; k.bras.G.ik = g; k.bras.D.ik = d; k.bras.G.pole = [1, 0, -0.5]; k.bras.D.pole = [-1, 0, -0.5]; return k; };
      E("kettlebell-autour-taille", { ...copie(h), erreur: undefined, clesFemme: undefined, nom: "Kettlebell autour de la taille (slingshot)", recalageDe: "kettlebell-autour-taille", duree: 3, reps: 10,
        camera: { cible: [0, 95, 0], dist: 420, el: 10 }, muscles: { p: ["obliques", "avant-bras"], s: ["abdominaux", "deltoides"] },
        tempo: [[0, "Debout, kettlebell tenue devant les hanches"], [0.1, "La faire passer autour de la taille, d'une main à l'autre derrière le dos"]],
        cles: [P(0, [5, 88, 30], [-5, 88, 30]), P(0.25, [-22, 104, 32], [-46, 104, -2]), P(0.5, [5, 100, -26], [-5, 100, -26]), P(0.75, [46, 104, -2], [22, 104, 32]), P(0.98, [5, 88, 30], [-5, 88, 30])] }); }
    // LOT 515 : ange des neiges allongé sur le dos — bras tendus qui glissent au sol du côté des hanches jusqu'au-dessus de la tête, jambes qui s'écartent en même temps
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, ab, jab) => { const k = copie(s0); k.t = t; k.bras = bras2({ fk: { flex: 0, abd: ab, rot: ab > 90 ? 90 : 0 }, coude: 0, poignet: 0, doigts: 10 });
        { const j = a => ({ fk: { flex: 0, abd: a }, genou: 0, cheville: -30 }); k.jambes = { G: j(jab), D: j(jab) }; } return k; };
      E("ange-neige-allonge", { nom: "Ange des neiges allongé sur le dos", recalageDe: "ange-neige-allonge", duree: 4, reps: 10, affiche: 0.5, vue: "dessus",
        camera: { cible: [0, 10, 0], dist: 420, el: 70 }, ombre: [0, 0, 120, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["deltoides", "trapezes"], s: ["adducteurs", "fessiers"] }, tempo: [[0, "Allongé sur le dos, bras le long du corps"], [0.1, "Glisser bras et jambes vers l'extérieur, bras au-dessus de la tête"], [0.55, "Revenir"]],
        cles: [P(0, 8, 2), P(0.5, 160, 28), P(0.98, 8, 2)] }); }
    // LOT 517 : cercles des bras allongé sur le dos (Pilates « arm circles ») — bras tendus vers le plafond, ils passent au-dessus de la tête, s'ouvrent sur les côtés, redescendent le long des hanches et remontent
    { const s0 = EXERCICES["savasana"].cles[0];
      const P = (t, fl, ab) => { const k = copie(s0); k.t = t; k.bras = bras2({ fk: { flex: fl, abd: ab, rot: 0 }, coude: 4, poignet: 0, doigts: 10 });
        const j = () => ({ fk: { flex: 50, abd: 4 }, genou: 90, cheville: 0 }); k.jambes = { G: j(), D: j() }; return k; };
      E("cercles-bras-allonge", { nom: "Cercles des bras allongé sur le dos", recalageDe: "cercles-bras-allonge", duree: 4, reps: 8, affiche: 0.25, vue: "3/4",
        camera: { cible: [0, 25, 0], dist: 380, el: 30 }, ombre: [0, 0, 90, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["deltoides"], s: ["pectoraux", "dorsaux", "abdominaux"] }, tempo: [[0, "Allongé, genoux pliés, bras tendus vers le plafond"], [0.1, "Bras au-dessus de la tête, ouvrir sur les côtés, descendre vers les hanches, remonter"]],
        cles: [P(0, 90, 0), P(0.25, 150, 8), P(0.5, 90, 70), P(0.75, 20, 25), P(0.98, 90, 0)] }); }
    // LOT 520 : étirement « front rack » au bâton — debout, bâton posé devant les épaules comme au front squat, on monte les coudes vers l'avant et on tient
    { const k0 = EXERCICES["front-squat"].cles[0];
      const P = (t, fl) => { const k = copie(k0); k.t = t; for (const c of ["G", "D"]) k.bras[c].fk.flex = fl; return k; };
      E("front-rack-etirement", { nom: "Étirement « front rack » au bâton", recalageDe: "front-rack-etirement", duree: 6, reps: 3, affiche: 0.5, vue: "3/4",
        camera: { cible: [0, 120, 0], dist: 380, el: 6 }, ombre: [0, 0, 70, 70],
        accessoires: [{ type: "machine", pieces: [{ c: [1.4, 150], r: [0, 0, 90], m: "cadre" }], main: "2" }],
        muscles: { p: ["dorsaux", "triceps"], s: ["avant-bras", "deltoides"] }, tempo: [[0, "Bâton devant les épaules, doigts sous le bâton"], [0.2, "Monter les coudes vers l'avant, poitrine haute · respirer"], [0.8, "Redescendre les coudes"]],
        cles: [P(0, 80), P(0.25, 104), P(0.8, 104), P(0.98, 80)] }); }
    // LOT 522 : tirage au sol sur serviettes — à plat ventre, mains sur des serviettes bras tendus devant, on les fait glisser en arc au sol jusqu'aux hanches puis on revient
    { const s0 = EXERCICES["superman"].cles[0];
      const P = (t, ab) => { const k = copie(s0); k.t = t; k.colonne.cou.flex = -10; k.bras = bras2({ fk: { flex: 0, abd: ab, rot: ab > 90 ? 90 : 0 }, coude: 4, poignet: 0, doigts: 10 }); return k; };
      E("tirage-sol-serviettes", { nom: "Tirage au sol sur serviettes", recalageDe: "tirage-sol-serviettes", duree: 3, reps: 10, affiche: 0.5, vue: "dessus",
        camera: { cible: [0, 10, 0], dist: 400, el: 55 }, ombre: [0, 0, 120, 200], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["dorsaux"], s: ["triceps", "deltoides", "abdominaux"] }, tempo: [[0, "À plat ventre, mains sur les serviettes, bras tendus devant"], [0.1, "Appuyer et faire glisser les bras en arc jusqu'aux hanches"], [0.55, "Revenir bras devant"]],
        cles: [P(0, 165), P(0.5, 15), P(0.98, 165)] }); }
    // LOT 523 : marche sur les fesses — assis jambes tendues, bras tendus devant, on bascule sur une fesse et on avance l'autre hanche, puis on alterne
    { const P = (t, s) => ({ t, racine: { p: [0, 12, 0], r: [-8, 12 * s, 6 * s] }, colonne: { lomb: { flex: 4, rot: -6 * s, lat: -4 * s }, thorax: { flex: 0, rot: -6 * s }, cou: { flex: 4, rot: 0 } },
        bras: { G: { fk: { flex: 88, abd: 10 }, coude: 4 }, D: { fk: { flex: 88, abd: 10 }, coude: 4 } },
        jambes: { G: { fk: { flex: 88 - 6 * s, abd: 4 }, genou: 0, cheville: -5 }, D: { fk: { flex: 88 + 6 * s, abd: 4 }, genou: 0, cheville: -5 } } });
      E("marche-fesses", { nom: "Marche sur les fesses", recalageDe: "marche-fesses", duree: 2, reps: 10, affiche: 0.25, vue: "3/4",
        camera: { cible: [0, 30, 20], dist: 360, el: 16 }, ombre: [0, 0, 90, 140], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["obliques", "abdominaux"], s: ["fessiers", "flechisseurs"] }, tempo: [[0, "Assis jambes tendues, bras devant"], [0.1, "Basculer sur une fesse, avancer l'autre hanche · alterner"]],
        cles: [P(0, 0), P(0.25, 1), P(0.5, 0), P(0.75, -1), P(0.98, 0)] }); }
    // LOT 525 (qualité) : skin the cat — suspendu, genoux groupés, on bascule à l'envers en passant les jambes entre les bras jusqu'à la suspension allemande (bras derrière le dos), puis retour
    { const b = EXERCICES["traction"].cles[0], S = [0, 162, -4], L = 48;
      // th : rotation du corps autour des épaules (0 suspendu, 180 à l'envers, ~290 suspension allemande) ; dz/dy décalent le bassin de la barre
      const P = (t, th, hf, g, dz = 0, dy = 0) => { const k = copie(b), a = th * Math.PI / 180; k.t = t;
        k.racine = { p: [0, S[1] - L * Math.cos(a) + dy, S[2] + L * Math.sin(a) + dz], r: [-th, 0, 0] };
        k.colonne = { lomb: { flex: hf > 60 ? 18 : 0, rot: 0 }, thorax: { flex: hf > 60 ? 10 : -6, rot: 0 }, cou: { flex: hf > 60 ? 20 : -8 } };
        k.jambes = jambes2({ fk: { flex: hf, abd: 4 }, genou: g, cheville: -20 }); return k; };
      E("skin-the-cat", { nom: "Skin the cat (passage à l'envers à la barre)", recalageDe: "skin-the-cat", duree: 6, reps: 3, affiche: 0.5, vue: "profil",
        camera: { cible: [0, 160, 0], dist: 600, el: 4 }, ombre: [0, 0, 90, 120], accessoires: copie(EXERCICES["traction"].accessoires),
        muscles: { p: ["dorsaux", "abdominaux", "deltoides"], s: ["biceps", "pectoraux", "avant-bras"] },
        tempo: [[0, "Suspendu, bras tendus"], [0.15, "Groupé, monter les genoux et basculer à l'envers"], [0.35, "Passer les jambes entre les bras jusqu'à la suspension allemande · tenir"], [0.65, "Revenir à l'envers puis en suspension"]],
        cles: [P(0, 0, 6, 15), P(0.15, 70, 120, 130), P(0.3, 180, 130, 140, 14), P(0.45, 320, 100, 110, -10, 8), P(0.6, 320, 100, 110, -10, 8),
          P(0.75, 180, 130, 140, 14), P(0.88, 70, 120, 130), P(0.98, 0, 6, 15)] }); }
    // LOT 526 (qualité) : pull-over inversé à la barre basse — allongé sous la barre, pieds au sol, on tire la poitrine vers la barre puis on enroule les hanches au-dessus
    { const b = EXERCICES["rowing-table"].cles[0], L = 48;
      const P = (t, th, S, hf, g, fl = 0) => { const k = copie(b), a = th * Math.PI / 180; k.t = t;
        k.racine = { p: [0, S[1] - L * Math.cos(a), S[2] + L * Math.sin(a)], r: [-th, 0, 0] };
        k.colonne = { lomb: { flex: fl, rot: 0 }, thorax: { flex: fl / 2, rot: 0 }, cou: { flex: fl ? 16 : -4 } };
        k.jambes = jambes2({ fk: { flex: hf, abd: 4 }, genou: g, cheville: -10 }); return k; };
      E("pullover-inverse-barre", { nom: "Pull-over inversé à la barre basse (pieds au sol)", recalageDe: "pullover-inverse-barre", duree: 4.5, reps: 6, affiche: 0.5, vue: "profil",
        camera: { cible: [0, 50, 30], dist: 440, el: 6 }, ombre: [0, 0, 90, 140], accessoires: [{ type: "barre", h: 75, l: 120 }],
        muscles: { p: ["dorsaux", "abdominaux"], s: ["triceps", "deltoides", "trapezes"] },
        tempo: [[0, "Allongé sous la barre, bras tendus, pieds au sol"], [0.25, "Tirer la poitrine vers la barre"], [0.45, "Enrouler les hanches au-dessus de la barre · tenir"], [0.7, "Redescendre lentement"]],
        cles: [P(0, 83.5, [0, 22, -22], 0, 0), P(0.12, 79, [0, 33, -18], 0, 0), P(0.25, 75, [0, 42, -14], 0, 0), P(0.45, 150, [0, 52, -10], 110, 100, 20), P(0.6, 150, [0, 52, -10], 110, 100, 20),
          P(0.8, 75, [0, 42, -14], 0, 0), P(0.89, 79, [0, 33, -18], 0, 0), P(0.98, 83.5, [0, 22, -22], 0, 0)] }); }
    // LOT 527 (qualité) : étirement des bras au pupitre, barre EZ — assis, le haut des bras posé sur le coussin incliné, la barre descend jusqu'aux bras tendus · tenir
    { const FL = 72;   // coussin accroché au milieu du haut des bras, 6 cm dessous (incliné comme le bras)
      const P = (t, c, pr = 0) => ({ t, racine: { p: [0, ASSIS, -4], r: [8, 0, 0] }, colonne: col(4, 0, 6),
        bras: bras2({ fk: { flex: FL, abd: 9 }, coude: c, prono: pr, doigts: 88, phal: 95, pouce: 80 }),
        jambes: jambes2({ ik: [17, 8, 40], pole: [0.2, 0, 1], pied: PIED_PLAT(8) }) });
      E("etirement-pupitre-ez", { nom: "Étirement des bras au pupitre, barre EZ", recalageDe: "etirement-pupitre-ez", duree: 6, reps: 3, affiche: 0.5, vue: "profil",
        camera: { cible: [0, 85, 10], dist: 400, el: 8 }, ombre: [0, 0, 80, 110],
        accessoires: [machine(SIEGE(-4, false)), machine([{ b: [44, 30, 7], r: [-FL + 20, 0, 0], m: "cuir" }, { b: [3, 82, 3], p: [26, -46, 0] }, { b: [3, 82, 3], p: [-26, -46, 0] }], { suit: ["epauleG", "epauleD", "coudeG", "coudeD"], perp: ["epauleG", "coudeG", -9] }),
          { type: "barre-olympique", main: "2", ez: true }],
        muscles: { p: ["biceps"], s: ["avant-bras", "deltoides"] },
        tempo: [[0, "Assis, le haut des bras posé sur le pupitre, barre EZ en main"], [0.2, "Laisser descendre la barre jusqu'aux bras tendus · tenir sans rebondir"], [0.8, "Remonter doucement"]],
        cles: [P(0, 80), P(0.25, 6), P(0.8, 6), P(0.98, 80)] });
      // LOT 528 (qualité) : curl au pupitre (barre, barre en pronation, haltères) — même pupitre, le haut des bras reste posé, seul le coude plie
      const st = EXERCICES["etirement-pupitre-ez"], cu = (id, nom, tenu, pr, mus) => E(id, { ...copie(st), nom, recalageDe: id, duree: 3.5, reps: 10, affiche: 0.45,
        accessoires: [...copie(st.accessoires.slice(0, 2)), ...tenu], muscles: mus || { p: ["biceps"], s: ["avant-bras"] },
        tempo: [[0, "Bras presque tendus sur le pupitre"], [0.05, "Monter en pliant les coudes · 1,5 s"], [0.45, "Serrer en haut"], [0.55, "Redescendre en 2 s sans tendre à fond"]],
        cles: [P(0, 12, pr), P(0.45, 108, pr), P(0.55, 108, pr), P(0.95, 12, pr)] });
      cu("curl-pupitre-barre", "Curl au pupitre, barre", [{ type: "barre-olympique", main: "2", ez: true }], 0);
      cu("curl-pupitre-inverse", "Curl inversé au pupitre (prise en pronation)", [{ type: "barre-olympique", main: "2" }], 180, { p: ["avant-bras", "biceps"], s: [] });
      cu("curl-pupitre-halteres", "Curl au pupitre, haltères", copie(HALTERES), 0);
      // LOT 534 (qualité) : curl au pupitre à genoux (poulie basse ou élastique devant) et à genoux, bras posés sur un swiss ball (haltères) — mêmes bras, buste droit à genoux
      const kb = EXERCICES["sissy-squat-genoux"].cles[0];
      const K = (t, c) => { const k = P(t, c); k.racine = { p: [0, 54, 0], r: [8, 0, 0] }; k.jambes = copie(kb.jambes); return k; };
      const coussin = st.accessoires[1], genoux = (id, nom, acc, tempo0) => E(id, { ...copie(st), nom, recalageDe: id, duree: 3.5, reps: 10, affiche: 0.45,
        camera: { cible: [0, 80, 15], dist: 420, el: 8 }, ombre: [0, 0, 80, 120], accessoires: [{ type: "tapis", p0: [0, 0, -15] }, ...acc],
        muscles: { p: ["biceps"], s: ["avant-bras"] }, tempo: [[0, tempo0], [0.05, "Monter en pliant les coudes · 1,5 s"], [0.45, "Serrer en haut"], [0.55, "Redescendre en 2 s"]],
        cles: [K(0, 12), K(0.45, 108), K(0.55, 108), K(0.95, 12)] });
      genoux("curl-pupitre-genoux-poulie", "Curl au pupitre à genoux, poulie basse", [copie(coussin), { type: "cable", de: [0, 8, 110], main: "2", poignee: 30 }],
        "À genoux, le haut des bras sur le pupitre, poignée de la poulie basse en main");
      genoux("curl-ballon-genoux", "Curl aux haltères à genoux, bras posés sur un swiss ball", [{ type: "machine", pieces: [{ s: 32, m: "cuir" }], suit: ["epauleG", "epauleD", "coudeG", "coudeD"], perp: ["epauleG", "coudeG", -36] }, ...copie(HALTERES)],
        "À genoux, le haut des bras posé sur le ballon, haltères en main"); }
    // LOT 535 (qualité) : lancer du tonneau (keg toss) — lancer arrière au médecine-ball, le tonneau tenu par ses deux bords (mains écartées de 50 cm)
    { const la = EXERCICES["lancer-arriere-medecine"], ecarte = cl => cl.map(k => { const n = copie(k); n.bras.G.ik[0] = 25; n.bras.D.ik[0] = -25;
        if (n.bras.G.ik[1] < 60) for (const c of ["G", "D"]) { n.bras[c].ik[1] = 50; n.bras[c].ik[2] = 44; } return n; });   // en bas : devant les genoux, pas entre les cuisses
      E("lancer-tonneau", { ...copie(la), nom: "Lancer du tonneau par-dessus la tête (keg toss)", recalageDe: "lancer-tonneau",
        accessoires: [{ type: "machine", pieces: [{ c: [13, 40], r: [0, 0, 90], m: "cadre" }, { c: [14, 4], r: [0, 0, 90], p: [12, 0, 0], m: "cuir" }, { c: [14, 4], r: [0, 0, 90], p: [-12, 0, 0], m: "cuir" }], main: "2" }],
        muscles: { p: ["fessiers", "lombaires", "ischios"], s: ["deltoides", "trapezes", "quadriceps"] }, cles: ecarte(la.cles), clesFemme: ecarte(la.clesFemme) }); }
    // LOT 536 (qualité) : curl allongé sur le ventre (lying preacher curl) — à plat ventre sur un banc plat, épaules au bout, bras pendants qui restent fixes, on curle la barre vers le visage
    { const lc = EXERCICES["leg-curl-allonge"], k0 = lc.cles[0], banc = { type: "machine", pieces: lc.accessoires[0].pieces.slice(0, 5) };
      const P = (t, c) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 75, -16], r: [90, 0, 0] };
        k.bras = bras2({ fk: { flex: 88, abd: 10 }, coude: c, prono: 0, doigts: 88, phal: 95, pouce: 80 });
        k.jambes = jambes2({ fk: { flex: 0, abd: 4 }, genou: 4, cheville: 10 }); return k; };
      E("curl-allonge-banc", { nom: "Curl à la barre allongé sur le ventre (bras pendants au bout du banc)", recalageDe: "curl-allonge-banc", duree: 3.5, reps: 10, affiche: 0.45, vue: "profil",
        camera: { cible: [0, 55, 10], dist: 440, el: 8 }, ombre: [0, -5, 80, 190], accessoires: [banc, { type: "barre-olympique", main: "2" }],
        muscles: { p: ["biceps"], s: ["avant-bras"] }, tempo: [[0, "À plat ventre, épaules au bout du banc, bras pendants, barre en supination"], [0.05, "Curler la barre vers le visage"], [0.45, "Serrer"], [0.55, "Redescendre lentement bras tendus"]],
        cles: [P(0, 6), P(0.45, 104), P(0.55, 104), P(0.95, 6)] }); }
    // LOT 539 : planche vers pompe (up-downs) — planche sur les avant-bras, une main puis l'autre se pose pour monter bras tendus, puis on redescend sur les avant-bras
    { const pl = EXERCICES["planche"].cles[0], po = EXERCICES["pompe"].cles[0];
      const F = c => copie(pl.bras[c]), H = c => { const b = copie(po.bras[c]); b.ik = [c === "G" ? 20 : -20, 3, 46]; return b; };
      const mi = { p: [0, 32, 5], r: [78, 0, 0] };
      const P = (t, r, g, d, roll = 0) => ({ t, racine: { p: [...r.p], r: [r.r[0], 0, roll] }, colonne: copie((r === po.racine ? po : pl).colonne), bras: { G: g, D: d }, jambes: copie((r === po.racine ? po : pl).jambes) });
      E("planche-pompe", { nom: "Planche vers pompe (up-downs)", recalageDe: "planche-pompe", duree: 4, reps: 8, affiche: 0.3, vue: "3/4",
        camera: { cible: [0, 30, 0], dist: 390, el: 18 }, ombre: [0, 0, 70, 180], accessoires: [{ type: "tapis", p0: [0, 0, 5] }],
        muscles: { p: ["triceps", "abdominaux"], s: ["pectoraux", "deltoides"] },
        tempo: [[0, "Planche sur les avant-bras, corps gainé"], [0.1, "Poser une main puis l'autre : monter bras tendus"], [0.5, "Redescendre un avant-bras puis l'autre"]],
        cles: [P(0, pl.racine, F("G"), F("D")), P(0.15, mi, H("G"), F("D"), -6), P(0.3, po.racine, H("G"), H("D")), P(0.42, po.racine, H("G"), H("D")),
          P(0.57, mi, F("G"), H("D"), 6), P(0.72, pl.racine, F("G"), F("D")), P(0.98, pl.racine, F("G"), F("D"))] }); }
    // LOT 540 : pompe avec coup de jambe sur le côté — en remontant, une jambe tendue se lève et part sur le côté ; on alterne
    { const po = EXERCICES["pompe"], haut = po.cles[0], bas = po.cles[1];
      const K = (t, b, cote) => { const k = copie(b); k.t = t;
        if (cote) { const j = k.jambes[cote], sx = cote === "G" ? 1 : -1; j.ik = [sx * 52, 30, -70]; j.pole = [sx * 0.3, -1, 0]; } return k; };
      E("pompe-coup-jambe", { ...copie(po), erreur: undefined, clesFemme: undefined, nom: "Pompe avec coup de jambe sur le côté", recalageDe: "pompe-coup-jambe", duree: 5, reps: 6,
        muscles: { p: ["pectoraux", "fessiers"], s: ["triceps", "abdominaux", "deltoides"] },
        tempo: [[0, "En haut de la pompe, pieds joints"], [0.05, "Descendre"], [0.3, "Remonter en lançant la jambe droite sur le côté"], [0.55, "Descendre"], [0.8, "Remonter, jambe gauche"]],
        cles: [K(0, haut), K(0.2, bas), K(0.25, bas), K(0.4, haut, "D"), K(0.5, haut), K(0.7, bas), K(0.75, bas), K(0.9, haut, "G")] }); }
    // LOT 541 : squat à genoux, barre sur le dos — le mouvement du hip thrust à genoux (fesses aux talons puis hanches en avant), bras et barre du squat
    { const b = EXERCICES["hip-thrust-genoux"], bar = EXERCICES["squat-barre"].cles[0].bras;
      const K = k => ({ ...copie(k), bras: copie(bar) });
      E("squat-genoux-barre", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Squat à genoux, barre sur le dos", recalageDe: "squat-genoux-barre",
        accessoires: [...copie(b.accessoires), { type: "barre-olympique", main: "2" }],
        muscles: { p: ["fessiers"], s: ["ischio-jambiers", "lombaires", "abdominaux"] },
        tempo: [[0, "À genoux, barre sur le haut du dos"], [0.05, "Pousser les hanches en avant, serrer les fessiers"], [0.55, "Ramener les fesses vers les talons, dos droit"]],
        cles: b.cles.map(K) }); }
    // LOT 542 : pompe avec passage de jambe (kick-through) — la pompe tournée (pompe-rotation), mais une fois tourné la jambe opposée à la main levée passe sous le corps, tendue vers l'avant
    { const b = EXERCICES["pompe-rotation"];
      const K = k => { const c = copie(k), t = c.racine.tour || 0;
        if (Math.abs(t) > 60) { const s = Math.sign(t), J = s < 0 ? "G" : "D", A = s < 0 ? "D" : "G";
          c.jambes[J] = { ik: [-s * 28, 34, -40], pole: [0, 0, 1], pied: [60, 0, -s * 60] };
          c.jambes[A] = { ik: [s * 6, 30, -70], pole: [0, 1, 0.3], pied: [110, 0, -s * 40] }; }
        return c; };
      E("pompe-kick-through", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Pompe avec passage de jambe (kick-through)", recalageDe: "pompe-kick-through",
        muscles: { p: ["pectoraux", "obliques"], s: ["triceps", "abdominaux", "deltoides"] },
        tempo: [[0, "Descendre en pompe"], [0.17, "Remonter, lever une main et passer la jambe opposée sous le corps"], [0.5, "Pompe"], [0.67, "De l'autre côté"]],
        cles: b.cles.map(K) }); }
    // LOT 543 : rowing pulsé sans charge (pulse row) — penché comme le rowing aux haltères, coudes tirés en arrière, petites impulsions en haut
    { const b = EXERCICES["rowing-halteres"];
      const pulse = cl => { if (!cl) return cl; const bas = cl[0], haut = cl[1];
        const K = (t, src, dy = 0) => { const k = copie(src); k.t = t; for (const c of ["G", "D"]) if (dy) k.bras[c].ik[1] -= dy; return k; };
        return [K(0, bas), K(0.25, haut), K(0.33, haut, 6), K(0.41, haut), K(0.49, haut, 6), K(0.57, haut), K(0.65, haut, 6), K(0.73, haut), K(0.97, bas)]; };
      E("rowing-pulse", { ...copie(b), erreur: undefined, nom: "Rowing pulsé sans charge (pulse row)", recalageDe: "rowing-pulse", duree: 4.5, accessoires: [],
        muscles: { p: ["dorsaux", "rhomboides"], s: ["deltoides", "biceps"] },
        tempo: [[0, "Penché dos plat, bras pendants"], [0.1, "Tirer les coudes en arrière"], [0.3, "Petites impulsions en haut, omoplates serrées"], [0.78, "Redescendre les bras"]],
        cles: pulse(b.cles), clesFemme: pulse(b.clesFemme) });
      if (!EXERCICES["rowing-pulse"].clesFemme) delete EXERCICES["rowing-pulse"].clesFemme; }
    // LOT 544 : coup de genou de kickboxing — en garde (poings au menton, pied gauche devant), le genou arrière monte vers l'avant
    { const b = EXERCICES["coup-pied-avant"].cles[0];
      const GARDE = s => ({ fk: { flex: 55, abd: 18, rot: 0 }, coude: 138, doigts: 88, phal: 95, pouce: 80 });
      const P = (t, frappe) => { const k = copie(b); k.t = t;
        k.racine = { p: [0, 96, 0], r: [0, 0, 0] }; k.colonne = { lomb: { flex: frappe ? -6 : 0, rot: frappe ? -10 : -15 }, thorax: { flex: 4, rot: 0 }, cou: { flex: 4 } };
        k.bras = { G: GARDE(1), D: GARDE(-1) };
        k.jambes.G = { ik: [12, 8, 16], pole: [0.3, 0, 1], pied: frappe ? [-30, 14, 0] : [0, 14, 0] };
        k.jambes.D = frappe ? { fk: { flex: 105, abd: 4 }, genou: 115, cheville: 25 } : { ik: [-12, 8, -18], pole: [-0.3, 0, 1], pied: [0, -20, 0] };
        return k; };
      E("coup-genou", { ...copie(EXERCICES["coup-pied-avant"]), erreur: undefined, clesFemme: undefined, nom: "Coup de genou (kickboxing)", recalageDe: "coup-genou", duree: 2, reps: 10, affiche: 0.45,
        muscles: { p: ["psoas", "abdominaux"], s: ["quadriceps", "mollets", "fessiers"] },
        tempo: [[0, "En garde, poings au menton, pied gauche devant"], [0.3, "Monter le genou arrière vers l'avant, buste droit"], [0.6, "Reposer le pied derrière, garder la garde"]],
        cles: [P(0, false), P(0.3, false), P(0.45, true), P(0.55, true), P(0.75, false), P(0.98, false)] }); }
    // LOT 545 : coup de genou allongé sur le côté — jambe du dessous pliée ; celle du dessus ramène le genou vers la poitrine puis se tend sur le côté
    { const b = EXERCICES["abduction-allonge"], base = b.cles[0];
      const DESSOUS = { fk: { flex: 40, abd: 0 }, genou: 75, cheville: 10 };
      const HAUT = { repos: { fk: { flex: 35, abd: 6 }, genou: 70, cheville: 10 }, genou: { fk: { flex: 95, abd: 12 }, genou: 120, cheville: 10 }, tendu: { fk: { flex: 15, abd: 32 }, genou: 3, cheville: 10 } };
      const K = (t, h) => { const k = copie(base); k.t = t; k.jambes = { G: copie(DESSOUS), D: copie(HAUT[h]) }; return k; };
      E("coup-genou-allonge", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Coup de genou allongé sur le côté", recalageDe: "coup-genou-allonge", duree: 3, reps: 12,
        muscles: { p: ["fessiers", "psoas"], s: ["abdominaux", "obliques", "quadriceps"] },
        tempo: [[0, "Sur le côté, jambe du dessous pliée"], [0.1, "Ramener le genou du dessus vers la poitrine"], [0.35, "Tendre la jambe sur le côté"], [0.65, "Ramener le genou, sans bouger le buste"]],
        cles: [K(0, "repos"), K(0.2, "genou"), K(0.4, "tendu"), K(0.55, "tendu"), K(0.75, "genou"), K(0.97, "repos")] }); }
    // LOT 546 : demi-grenouille (ardha bhekasana) — à plat ventre sur les avant-bras ; une jambe pliée, la main du même côté presse le pied vers la fesse
    { const co = EXERCICES["cobra"], c1 = co.cles[1], pl = EXERCICES["planche"].cles[0];
      const AVB = copie(pl.bras.G); AVB.ik = [16, 4, 30];
      const K = (t, tient) => { const k = copie(c1); k.t = t; k.colonne = { lomb: { flex: -12, rot: 0 }, thorax: { flex: -14, rot: 0 }, cou: { flex: -6 } };
        const q = EXERCICES["quadriceps-allonge-cote"].cles[1];
        k.bras = { G: copie(AVB), D: tient === true ? copie(q.bras.D) : (() => { const a = copie(AVB); a.ik[0] = -16; if (tient) a.ik[1] += 12; return a; })() };
        k.jambes.D = tient === true ? copie(q.jambes.D) : copie(c1.jambes.D); return k; };
      E("demi-grenouille", { ...copie(co), erreur: undefined, clesFemme: undefined, nom: "Demi-grenouille (ardha bhekasana)", recalageDe: "demi-grenouille", duree: 10, reps: 1, affiche: 0.5,
        muscles: { p: ["quadriceps", "psoas"], s: ["pectoraux", "deltoides"] },
        tempo: [[0, "À plat ventre, sur les avant-bras"], [0.15, "Plier un genou, attraper le pied avec la main du même côté"], [0.3, "Presser doucement le pied vers la fesse, hanches au sol"], [0.85, "Relâcher, puis changer de jambe"]],
        cles: [K(0, false), K(0.07, "leve"), K(0.2, true), K(0.8, true), K(0.91, "leve"), K(0.98, false)] }); }
    // LOT 547 : swing 360 — bras tendus devant ; les mains tracent un grand cercle (haut, côté, bas, autre côté) et le buste tourne avec
    { const b = EXERCICES["rotation-buste-debout"], k0 = b.cles[0];
      const K = (t, deg) => { const k = copie(k0); k.t = t; const a = deg * Math.PI / 180, rot = Math.round(35 * Math.sin(a)), fl = Math.round(95 + 40 * Math.cos(a));
        k.colonne = { lomb: { flex: 0, rot: Math.round(rot * 0.5) }, thorax: { flex: 0, rot: rot - Math.round(rot * 0.5) }, cou: { flex: 0 } };
        k.bras = { G: { fk: { flex: fl, abd: -6, rot: 0 }, coude: 5, doigts: 4 }, D: { fk: { flex: fl, abd: -6, rot: 0 }, coude: 5, doigts: 4 } }; return k; };
      const cl = [K(0, 180)]; for (let i = 0; i <= 16; i++) cl.push(K(+(0.06 + i * 0.055).toFixed(3), 180 + i * 45));
      E("swing-360", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Swing 360 (cercles des bras et du buste)", recalageDe: "swing-360", duree: 6, reps: 6, affiche: 0.2,
        muscles: { p: ["obliques", "deltoides"], s: ["abdominaux", "lombaires"] },
        tempo: [[0, "Debout, bras tendus devant à l'horizontale"], [0.06, "Tracer un grand cercle avec les mains, le buste tourne avec"], [0.5, "Continuer le cercle, en respirant"]],
        cles: cl }); }
    // LOT 548 : mas-wrestling — assis au sol, jambes tendues, pieds contre la planche ; les deux mains sur un bâton, on le tire vers soi (le partenaire n'est pas montré)
    { const b = EXERCICES["etirement-ischios-assis"], k0 = b.cles[0];
      const M = (x, y, z) => ({ ik: [x, y, z], pole: [0.4, -0.3, -1], doigts: 88, phal: 95, pouce: 80, paume: [0, 0, -1] });
      const K = (t, tire) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 12, 0], r: [tire ? -14 : 4, 0, 0] };
        k.colonne = { lomb: { flex: tire ? -4 : 6, rot: 0 }, thorax: { flex: tire ? -4 : 4, rot: 0 }, cou: { flex: 4 } };
        for (const c of ["G", "D"]) k.jambes[c] = { fk: { flex: 93 + k.racine.r[0], abd: 4 }, genou: 0, cheville: -5 };   // jambes à plat quel que soit l'angle du bassin
        k.bras = tire ? { G: M(16, 38, 12), D: M(-16, 38, 12) } : { G: M(16, 34, 48), D: M(-16, 34, 48) }; return k; };
      E("mas-wrestling", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Mas-wrestling (tirage assis au bâton)", recalageDe: "mas-wrestling", duree: 4, reps: 6, affiche: 0.5,
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ b: [60, 30, 4], p: [0, 15, 100] }] }, { type: "barre-olympique", main: "2", baton: true, l: 70 }],
        muscles: { p: ["dorsaux", "lombaires"], s: ["biceps", "avant-bras", "abdominaux"] },
        tempo: [[0, "Assis, pieds contre la planche, mains sur le bâton"], [0.15, "Tirer le bâton vers soi, dos droit, gainé"], [0.6, "Résister, puis revenir sous contrôle"]],
        cles: [K(0, false), K(0.3, true), K(0.55, true), K(0.95, false)] }); }
    // LOT 549 : planche latérale avec rowing à l'élastique — appui sur la main (le catalogue dit l'avant-bras), la main du dessus tire l'élastique (tenu devant par le partenaire, non montré) vers les côtes
    { const b = EXERCICES["planche-laterale"], k0 = b.cles[0];
      const K = (t, tire) => { const k = copie(k0); k.t = t;
        k.bras.D = { ik: tire ? [28, 68, 16] : [40, 60, 46], pole: [-1, 0.5, -0.3], doigts: 88, phal: 95, pouce: 80, paume: [1, 0, 0] }; return k; };
      E("planche-laterale-rowing", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Planche latérale avec rowing à l'élastique", recalageDe: "planche-laterale-rowing", duree: 3, reps: 10, affiche: 0.4,
        accessoires: [...copie(b.accessoires), { type: "cable", de: [40, 50, 130], main: "D", r: 0.9, couleur: 13650490, poignee: 10 }],
        muscles: { p: ["obliques", "dorsaux"], s: ["rhomboides", "deltoides", "biceps", "abdominaux"] },
        tempo: [[0, "Planche latérale sur l'avant-bras, main du dessus sur l'élastique"], [0.1, "Tirer la main vers les côtes, serrer l'omoplate"], [0.55, "Revenir lentement, hanches hautes"]],
        cles: [K(0, false), K(0.35, true), K(0.5, true), K(0.95, false)] }); }
    // LOT 551 : rotation du buste à genoux — le haut du corps de la rotation sur chaise (mains jointes devant la poitrine), le bas du hip thrust à genoux en position haute
    { const ch = EXERCICES["chaise-rotation-buste"], h = EXERCICES["hip-thrust-genoux"].cles[1];
      const K = k => ({ ...copie(k), racine: copie(h.racine), jambes: copie(h.jambes) });
      E("rotation-buste-genoux", { ...copie(ch), erreur: undefined, clesFemme: undefined, nom: "Rotation du buste à genoux", recalageDe: "rotation-buste-genoux",
        accessoires: copie(EXERCICES["hip-thrust-genoux"].accessoires),
        tempo: [[0, "À genoux, buste droit, mains jointes devant la poitrine"], [0.1, "Tourner le buste d'un côté, hanches face à l'avant"], [0.5, "Puis de l'autre côté"]],
        cles: ch.cles.map(K) }); }
    // LOT 552 : extension du genou debout — sur une jambe, genou de l'autre un peu levé, on tend puis replie le genou
    { const b = EXERCICES["genou-poitrine-debout"], k0 = b.cles[0];
      const K = (t, tendu) => { const k = copie(k0); k.t = t; k.jambes.D = { fk: { flex: 40, abd: 4 }, genou: tendu ? 6 : 80, cheville: 10 }; return k; };
      E("extension-genou-debout", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Extension du genou debout", recalageDe: "extension-genou-debout", duree: 2.5, reps: 12,
        muscles: { p: ["quadriceps"], s: ["psoas", "abdominaux"] },
        tempo: [[0, "Debout sur une jambe, l'autre genou un peu levé et plié"], [0.1, "Tendre le genou"], [0.55, "Replier lentement"]],
        cles: [K(0, false), K(0.35, true), K(0.5, true), K(0.9, false)] }); }
    // LOT 553 : rotation interne de hanche allongé — sur le dos, genoux pliés, pieds au sol ; le pied part vers l'extérieur et le genou rentre (droite puis gauche)
    { const b = EXERCICES["pont-fessier"], k0 = b.cles[0];
      const K = (t, cote) => { const k = copie(k0); k.t = t;
        if (cote) { const sx = cote === "G" ? 1 : -1; k.jambes[cote] = { ik: [sx * 36, 8, 46], pole: [-sx * 0.8, 1, 0], pied: [0, 0, 0] }; } return k; };
      E("rotation-interne-hanche-allonge", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Rotation interne de hanche allongé", recalageDe: "rotation-interne-hanche-allonge", duree: 4, reps: 10,
        muscles: { p: ["fessiers"], s: ["adducteurs", "abdominaux"] },
        tempo: [[0, "Sur le dos, genoux pliés, pieds au sol"], [0.1, "Pied droit vers l'extérieur, le genou rentre"], [0.5, "Puis le pied gauche"]],
        cles: [K(0), K(0.2, "D"), K(0.3, "D"), K(0.48), K(0.7, "G"), K(0.8, "G"), K(0.98)] }); }
    // LOT 554 : inclinaison latérale allongé (étirement « banane ») — sur le dos, bras au-dessus de la tête ; pieds et mains glissent du même côté, le corps forme un arc
    { const b = EXERCICES["cercles-jambe-allonge"], k0 = b.cles[0];
      const K = (t, arc) => { const k = copie(k0); k.t = t;
        k.colonne = { lomb: { flex: 0, lat: arc * 16, rot: 0 }, thorax: { flex: 0, lat: arc * 14, rot: 0 }, cou: { flex: 10, lat: arc * 8 } };
        k.jambes = { G: { fk: { flex: 0, abd: 4 + arc * 14 }, genou: 2, cheville: 30 }, D: { fk: { flex: 0, abd: 4 - arc * 14 }, genou: 2, cheville: 30 } };
        k.bras = { G: { fk: { flex: 170, abd: 10 - arc * 12 }, coude: 4 }, D: { fk: { flex: 170, abd: 10 + arc * 12 }, coude: 4 } }; return k; };
      E("inclinaison-laterale-allonge", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Inclinaison latérale allongé (étirement banane)", recalageDe: "inclinaison-laterale-allonge", duree: 12, reps: 1, affiche: 0.3,
        muscles: { p: ["obliques"], s: ["dorsaux", "lombaires"] },
        tempo: [[0, "Sur le dos, jambes jointes, bras tendus au-dessus de la tête"], [0.1, "Glisser pieds et mains du même côté : le corps fait un arc"], [0.45, "Respirer, se relâcher dans la courbe"], [0.55, "Puis de l'autre côté"]],
        cles: [K(0, 0), K(0.12, 1), K(0.45, 1), K(0.55, 0), K(0.62, -1), K(0.92, -1), K(0.99, 0)] }); }
    // LOT 555 : cercles de jambe assis — assis au sol, penché en arrière sur les mains ; une jambe tendue un peu levée dessine des cercles avec le pied
    { const b = EXERCICES["etirement-ischios-assis"], k0 = b.cles[0], R = -22;
      const MAIN = sx => ({ ik: [sx * 20, 3, -26], pole: [sx * 0.3, 0, -1], main: [90, 0, 0] });
      const K = (t, deg) => { const k = copie(k0); k.t = t; k.racine = { p: [0, 12, 0], r: [R, 0, 0] };
        k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: 4, rot: 0 }, cou: { flex: 10 } }; k.bras = { G: MAIN(1), D: MAIN(-1) };
        const a = deg * Math.PI / 180, leve = deg === null ? 0 : 1;
        k.jambes = { G: { fk: { flex: 93 + R, abd: 4 }, genou: 0, cheville: -5 },
          D: { fk: { flex: 93 + R + leve * Math.round(22 + 10 * Math.sin(a || 0)), abd: Math.round(4 + leve * 12 * Math.cos(a || 0)) }, genou: 0, cheville: -5 } }; return k; };
      const cl = [K(0, null), K(0.08, 0)]; for (let i = 1; i <= 8; i++) cl.push(K(+(0.08 + i * 0.1).toFixed(2), i * 90)); cl.push(K(0.97, null));
      E("cercles-jambe-assis", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Cercles de jambe assis", recalageDe: "cercles-jambe-assis", duree: 8, reps: 1, affiche: 0.3,
        muscles: { p: ["psoas", "abdominaux"], s: ["quadriceps", "adducteurs"] },
        tempo: [[0, "Assis, penché en arrière sur les mains"], [0.08, "Lever une jambe tendue, dessiner des cercles avec le pied"], [0.88, "Reposer la jambe"]],
        cles: cl }); }
    // LOT 556 : développé à l'élastique assis sur une chaise / à genoux (incliné) — bras du développé debout descendus de l'écart de hauteur du bassin
    { const d = EXERCICES["developpe-debout-elastique"];
      const bas = (id, nom, src, dy, dz, monte, tempo0) => {
        const K = k => { const c = copie(k); c.racine = copie(src.cles[0].racine); c.jambes = copie(src.cles[0].jambes); c.colonne = copie(src.cles[0].colonne);
          for (const s of ["G", "D"]) { const ik = c.bras[s].ik, loin = ik[2] > 40; ik[1] += dy + (loin ? monte : 0); ik[2] += dz; } return c; };
        const acc = copie(d.accessoires); for (const a of acc) { if (a.de) { a.de[1] += dy; } }
        E(id, { ...copie(d), erreur: undefined, clesFemme: undefined, nom, recalageDe: id, accessoires: [...copie(src.accessoires || []), ...acc],
          tempo: [[0, tempo0], [0.1, "Pousser les mains devant soi"], [0.55, "Revenir lentement"]], cles: d.cles.map(K) }); };
      bas("developpe-assis-elastique", "Développé assis à l'élastique (sur une chaise)", EXERCICES["chaise-rotation-buste"], -41, -10, 0, "Assis droit, mains aux épaules, élastique dans le dos");
      bas("developpe-genoux-incline-elastique", "Développé incliné à genoux à l'élastique", { cles: [EXERCICES["hip-thrust-genoux"].cles[1]], accessoires: EXERCICES["hip-thrust-genoux"].accessoires }, -44, -6, 16, "À genoux, buste droit, mains aux épaules"); }
    // LOT 557 : rowing vertical allongé à la poulie — sur le dos, pieds vers la poulie basse ; la poignée monte des cuisses jusqu'au menton, coudes en tête
    { const b = EXERCICES["cercles-jambe-allonge"], k0 = b.cles[0];
      const M = (sx, haut) => ({ ik: haut ? [sx * 10, 24, -38] : [sx * 10, 20, 14], pole: [sx * 1, 0.6, 0.3], doigts: 88, phal: 95, pouce: 80, paume: [0, -1, 0] });
      const K = (t, haut) => { const k = copie(k0); k.t = t; k.jambes = { G: copie(k0.jambes.D), D: copie(k0.jambes.D) }; k.bras = { G: M(1, haut), D: M(-1, haut) }; return k; };
      E("rowing-vertical-allonge-poulie", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Rowing vertical allongé à la poulie basse", recalageDe: "rowing-vertical-allonge-poulie", duree: 3.5, reps: 12,
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ b: [30, 40, 12], p: [0, 20, 125], m: "fonte" }] }, { type: "cable", de: [0, 12, 118], main: "2", poignee: 30 }],
        muscles: { p: ["deltoides", "trapezes"], s: ["biceps"] },
        tempo: [[0, "Sur le dos, pieds vers la poulie, bras tendus vers les cuisses"], [0.1, "Tirer la poignée vers le menton, coudes en tête"], [0.55, "Redescendre lentement, bras tendus"]],
        cles: [K(0, false), K(0.4, true), K(0.5, true), K(0.95, false)] }); }
    // LOT 558 : ouverture des genoux allongé, pieds joints — sur le dos, genoux ramenés vers la poitrine ; les genoux s'écartent, les pieds restent ensemble
    { const b = EXERCICES["cercles-jambe-allonge"], k0 = b.cles[0];
      const J = (sx, ouvert) => ({ ik: [sx * 5, 46, 34], pole: ouvert ? [sx * 1, 0.5, -0.2] : [sx * 0.1, 1, -0.3], pied: [0, 0, 0] });   // pieds joints fixes, le genou part vers l'extérieur
      const K = (t, o) => { const k = copie(k0); k.t = t; k.jambes = { G: J(1, o), D: J(-1, o) }; return k; };
      E("ouverture-genoux-allonge", { ...copie(b), erreur: undefined, clesFemme: undefined, nom: "Ouverture des genoux allongé, pieds joints", recalageDe: "ouverture-genoux-allonge", duree: 3.5, reps: 12,
        muscles: { p: ["fessiers"], s: ["adducteurs", "abdominaux"] },
        tempo: [[0, "Sur le dos, genoux ramenés vers la poitrine, pieds joints"], [0.1, "Écarter les genoux, pieds ensemble"], [0.55, "Revenir lentement"]],
        cles: [K(0, false), K(0.4, true), K(0.5, true), K(0.95, false)] }); }
    // LOT 559 : versions à la poulie des exercices à l'élastique accroché à un poteau — même mouvement, le poteau devient une colonne de poulie et l'élastique un câble
    { const versPoulie = (src, id, nom) => { const b = EXERCICES[src], acc = [];
        for (const a of copie(b.accessoires)) {
          if (a.type === "machine") { const post = a.pieces[0].p, x = post[0], z = post[2];
            acc.push({ type: "machine", pieces: [{ b: [8, 220, 8], p: [x, 110, z - 9] }, { b: [8, 220, 8], p: [x, 110, z + 9] }, { b: [14, 6, 26], p: [x, 217, z] }, { b: [12, 70, 16], p: [x, 38, z], m: "fonte" }] }); }
          else if (a.type === "cable") { delete a.r; delete a.couleur; a.poignee = a.poignee || 14; acc.push(a); }
          else acc.push(a); }
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: acc }); };
      versPoulie("pallof-elastique", "pallof-poulie", "Pallof press à la poulie");
      versPoulie("rotation-externe-elastique", "rotation-externe-poulie", "Rotation externe de l'épaule à la poulie");
      versPoulie("rotation-interne-elastique", "rotation-interne-poulie", "Rotation interne de l'épaule à la poulie"); }
    // LOT 560 : versions kettlebell d'exercices aux haltères — chaque haltère devient une kettlebell (boule + anse) tenue dans la même main
    { const KB = (main, pend) => { const sy = pend && main !== "2" ? -1 : 1;   // pend : la boule du côté des doigts (pend sous la main bras le long du corps, au-dessus du poing bras levé) ; sinon côté avant-bras
        return { type: "machine", pieces: [{ s: 8, p: [0, -12 * sy, sy < 0 ? 4 : 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4 * sy, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4 * sy, 0], m: "fonte" }], main }; };
      const versKettlebell = (src, id, nom, pend) => { const b = EXERCICES[src];
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: copie(b.accessoires).map(a => a.type === "haltere" ? KB(a.main, pend) : a) }); };
      versKettlebell("floor-press-halteres", "floor-press-kettlebell", "Floor press à la kettlebell (développé allongé au sol)", true);
      versKettlebell("souleve-roumain-halteres", "souleve-roumain-kettlebell", "Soulevé de terre roumain à la kettlebell", true);
      versKettlebell("pullover-haltere", "pullover-kettlebell", "Pullover à la kettlebell");
      versKettlebell("curl-poignets", "curl-poignets-kettlebell", "Curl des poignets à la kettlebell", true);   // LOT 567
      for (const [id, sz] of [["ecarte-kettlebell", 1]]) { const b = EXERCICES["ecarte-halteres"];   // LOT 573 : boule ronde sous la main (cylindre ou montants traversaient l'avant-bras)
        E(id, { ...copie(b), nom: "Écarté couché aux kettlebells", recalageDe: b.recalageDe || "ecarte-halteres", accessoires: copie(b.accessoires).map(a => a.type !== "haltere" ? a : { type: "machine", main: a.main,
          pieces: [{ s: 8, p: [0, 0, 14 * sz], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 2.4, 6], p: [6, 0, 4 * sz], m: "fonte" }, { b: [2.4, 2.4, 6], p: [-6, 0, 4 * sz], m: "fonte" }] }) }); } }
    // LOT 573 : swing à l'haltère — haltère tenu vertical à deux mains sous la tête du haut (à plat, il traversait les cuisses)
    { const sw = EXERCICES["swing-kettlebell"];
      E("swing-haltere", { ...copie(sw), nom: "Swing à l'haltère (tenu à deux mains par une tête)", recalageDe: sw.recalageDe || "swing-kettlebell",
        accessoires: [{ type: "machine", main: "2", pieces: [{ c: [7, 5], p: [0, 3, 0], m: "fonte" }, { c: [1.6, 12], p: [0, -6, 0], m: "acier" }, { c: [7, 5], p: [0, -14, 0], m: "fonte" }] }] }); }
    // LOT 561 : inclinaison latérale à l'élastique (debout sur l'élastique, poignée en main)
    { const f = EXERCICES["flexion-laterale-poulie"], main = f.accessoires.find(a => a.type === "cable").main;
      E("flexion-laterale-elastique", { ...copie(f), nom: "Inclinaison latérale à l'élastique (debout sur l'élastique)", recalageDe: f.recalageDe,
        accessoires: [{ type: "cable", de: [main === "G" ? 13 : -13, 1, 4], main, r: 0.9, couleur: 13650490, poignee: 10 }] });
 }
    // LOT 562 : versions « debout sur l'élastique » — chaque haltère / barre devient un élastique qui part de sous le pied du même côté
    { const versElastiqueSol = (src, id, nom) => { const b = EXERCICES[src], k = b.cles[0], acc = [];
        const pied = c => { const ik = k.jambes[c].ik; return [ik[0], 1, ik[2] + 2]; };
        const bande = c => ({ type: "cable", de: pied(c), main: c, r: 0.9, couleur: 13650490, poignee: 10 });
        for (const a of copie(b.accessoires)) {
          if (a.type === "haltere" || a.type === "barre-olympique") { if (a.main === "2") acc.push(bande("G"), bande("D")); else acc.push(bande(a.main)); }
          else acc.push(a); }
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: acc }); };
      versElastiqueSol("souleve-terre-halteres", "souleve-terre-elastique", "Soulevé de terre à l'élastique (debout sur l'élastique)"); }
    // LOT 563 : versions à la poulie quand l'élastique est accroché à un cadre — une colonne de poulie à chaque point d'accroche
    { const versPoulies = (src, id, nom) => { const b = EXERCICES[src], acc = [], vus = new Set();
        for (const a of copie(b.accessoires)) {
          if (a.type === "machine") continue;
          if (a.type === "cable") { const [x, , z] = a.de, cle = x + "/" + z;
            if (!vus.has(cle)) { vus.add(cle); const tx = x + Math.sign(x) * 4;
              acc.push({ type: "machine", pieces: [{ b: [8, 220, 8], p: [tx, 110, z - 9] }, { b: [8, 220, 8], p: [tx, 110, z + 9] }, { b: [14, 6, 26], p: [tx, 217, z] }, { b: [12, 70, 16], p: [tx, 38, z], m: "fonte" }] }); }
            delete a.r; delete a.couleur; if (a.poignee === undefined) a.poignee = 14; }   // poignée 0 gardée : mains jointes sur le câble
          acc.push(a); }
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: acc }); };
      versPoulies("pallof-verticale-elastique", "pallof-verticale-poulie", "Pallof press vertical à la poulie");
      versPoulies("ecarte-debout-elastique", "ecarte-debout-poulie", "Écarté debout aux poulies");
      versPoulies("developpe-debout-elastique", "developpe-debout-poulie", "Développé debout aux poulies"); }
    // LOT 564 : changements d'accessoire simples — extension de hanche à l'élastique (petit poteau, l'élastique suit la cheville),
    // mollets assis et halo à l'haltère (tenu à deux mains), curl des poignets à l'élastique (sous les pieds)
    { const ext = EXERCICES["extension-hanche-poulie"], c = ext.accessoires.find(a => a.type === "cable"), [cx, , cz] = c.de;
      E("extension-hanche-elastique", { ...copie(ext), nom: "Extension de hanche debout à l'élastique", recalageDe: ext.recalageDe,
        accessoires: [{ type: "machine", pieces: [{ b: [7, 30, 7], p: [cx, 15, cz + 6] }, { b: [30, 2, 30], p: [cx, 1, cz + 6] }] }, { ...copie(c), r: 0.9, couleur: 13650490 }] });
      const versHaltere2 = (src, id, nom) => { const b = EXERCICES[src];
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: copie(b.accessoires).map(a => a.main === "2" ? { type: "haltere", main: "2" } : a) }); };
      versHaltere2("mollets-assis-barre", "mollets-assis-haltere", "Montée de mollets assis, haltère sur les genoux");
      versHaltere2("halo-kettlebell", "halo-haltere", "Halo à l'haltère (autour de la tête)");
      const cp = EXERCICES["curl-poignets-barre"], k0 = cp.cles[0], bande = m => ({ type: "cable", de: [k0.jambes[m].ik[0], 1, k0.jambes[m].ik[2] + 2], main: m, r: 0.9, couleur: 13650490, poignee: 10 });
      E("curl-poignets-elastique", { ...copie(cp), nom: "Curl des poignets à l'élastique (sous les pieds)", recalageDe: cp.recalageDe,
        accessoires: [...copie(cp.accessoires).filter(a => a.type !== "barre-olympique"), bande("G"), bande("D")] }); }
    // LOT 565 : élastique posé sur les hanches (hip thrust sans la barre : mains sur les hanches ; pont fessier au poids du corps) — deux brins, du sol à côté du bassin jusqu'au-dessus des hanches (suit le bassin)
    { const surHanches = (src, id, nom) => { const b = EXERCICES[src], z = b.cles[1].racine.p[2];
        const brin = sx => ({ type: "cable", de: [sx * 24, 1, z], suit: ["bassin"], decal: [sx * 17, 10, 0], r: 0.9, couleur: 13650490 });
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: [...copie(b.accessoires).filter(a => a.type !== "haltere" && a.type !== "barre-olympique"), brin(1), brin(-1)] }); };
      surHanches("hip-thrust", "hip-thrust-elastique", "Hip thrust à l'élastique (élastique sur les hanches)");
      surHanches("pont-fessier", "pont-fessier-elastique", "Pont fessier à l'élastique (élastique sur les hanches)"); }
    // LOT 566 : split squat poignée à la poitrine face à une poulie ; renegade row à l'élastique (accroché au sol sous chaque main)
    { const g = EXERCICES["split-squat-goblet"];
      E("split-squat-poulie", { ...copie(g), nom: "Fente à la poulie (poignée tenue à la poitrine)", recalageDe: g.recalageDe,
        accessoires: [{ type: "machine", pieces: [{ b: [8, 220, 8], p: [-14, 110, 95] }, { b: [8, 220, 8], p: [14, 110, 95] }, { b: [36, 6, 14], p: [0, 217, 95] }, { b: [22, 70, 12], p: [0, 38, 95], m: "fonte" }] },
          { type: "cable", de: [0, 112, 89], main: "2", poignee: 14 }] });
      const r = EXERCICES["renegade-row-halteres"];
      E("renegade-row-elastique", { ...copie(r), nom: "Renegade row à l'élastique (élastique sous les mains)", recalageDe: r.recalageDe,
        accessoires: copie(r.accessoires).map(a => a.type === "haltere" ? { type: "cable", de: [a.main === "G" ? 24 : -24, 1, 46], main: a.main, r: 0.9, couleur: 13650490, poignee: 0 } : a) }); }
    // LOT 567 : curl au pupitre à genoux à l'élastique (petit poteau devant) ; floor press à l'élastique (passé dans le dos, sorti au sol à côté des épaules)
    { const pp = EXERCICES["curl-pupitre-genoux-poulie"];
      E("curl-pupitre-genoux-elastique", { ...copie(pp), nom: "Curl au pupitre à genoux à l'élastique", recalageDe: pp.recalageDe,
        accessoires: [...copie(pp.accessoires).map(a => a.type === "cable" ? { ...a, r: 0.9, couleur: 13650490, poignee: 10 } : a),
          { type: "machine", pieces: [{ b: [7, 14, 7], p: [0, 7, 114] }, { b: [30, 2, 30], p: [0, 1, 114] }] }] });
      const fp = EXERCICES["floor-press-halteres"];
      E("floor-press-elastique", { ...copie(fp), nom: "Floor press à l'élastique (élastique passé dans le dos)", recalageDe: fp.recalageDe,
        accessoires: copie(fp.accessoires).map(a => a.type === "haltere" ? { type: "cable", de: [a.main === "G" ? 30 : -30, 1, -40], main: a.main, r: 0.9, couleur: 13650490, poignee: 10 } : a) }); }
    // LOT 568 : barre au front à la kettlebell (tenue à deux mains par la poignée) ; squat bras au-dessus de la tête avec deux haltères
    { const bf = EXERCICES["barre-front"], kb = copie(EXERCICES["halo-kettlebell"].accessoires[0]); kb.pieces.forEach(q => { q.p[1] = -q.p[1]; });   // boule côté avant-bras : tombante, elle traversait la tête
      E("barre-front-kettlebell", { ...copie(bf), nom: "Extension des triceps allongé à la kettlebell (barre au front)", recalageDe: bf.recalageDe || "barre-front",
        accessoires: [...copie(bf.accessoires).filter(a => a.type !== "barre-olympique"), kb] });
      const st = EXERCICES["squat-barre-tete"];
      E("squat-halteres-tete", { ...copie(st), nom: "Squat bras au-dessus de la tête avec haltères", recalageDe: st.recalageDe,
        accessoires: [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }] }); }
    // LOT 569 : squat bras au-dessus de la tête à la poulie basse (colonne devant, câble jusqu'aux mains)
    { const st = EXERCICES["squat-barre-tete"];
      E("squat-poulie-tete", { ...copie(st), nom: "Squat bras au-dessus de la tête à la poulie basse", recalageDe: st.recalageDe,
        accessoires: [{ type: "machine", pieces: [{ b: [8, 220, 8], p: [-14, 110, 100] }, { b: [8, 220, 8], p: [14, 110, 100] }, { b: [36, 6, 14], p: [0, 217, 100] }, { b: [22, 70, 12], p: [0, 38, 100], m: "fonte" }] },
          { type: "cable", de: [0, 18, 94], main: "2", poignee: 30 }] }); }
    // LOT 570 : inclinaison latérale debout sur l'élastique, une main qui développe au-dessus de la tête (version bras joints en haut abandonnée : bras croisés)
    { const bande = c => ({ type: "cable", de: [c === "G" ? 14 : -14, 1, 5], main: c, r: 0.9, couleur: 13650490, poignee: 10 });
      const bl = EXERCICES["flexion-laterale-bras-leve"], d = copie(bl), epaule = { ik: [-30, 146, 4], pole: [-1, -1, 0], doigts: 88 };   // poignée à côté de l'épaule
      d.cles.forEach((k, i) => { if (i === 0 || i === d.cles.length - 1) k.bras.D = copie(epaule);
        for (const z of ["lomb", "thorax", "cou"]) k.colonne[z].lat = -k.colonne[z].lat; });   // penche du côté opposé au bras qui pousse
      E("inclinaison-laterale-developpe-elastique", { ...d, nom: "Inclinaison latérale avec développé à l'élastique", recalageDe: bl.recalageDe || "flexion-laterale-bras-leve", accessoires: [bande("D")] }); }
    // LOT 571 : abduction de hanche assise, élastique en boucle autour des genoux (câble d'un genou à l'autre) ; seul le siège de la machine est gardé
    { const ab = EXERCICES["abduction-assis"];
      E("abduction-assis-elastique", { ...copie(ab), nom: "Abduction de hanche assise à l'élastique (autour des genoux)", recalageDe: ab.recalageDe,
        accessoires: [{ type: "machine", pieces: [copie(ab.accessoires[0].pieces[0]), { b: [30, 42, 30], p: [0, 21, -8], m: "cadre" }] },
          { type: "cable", de: ["genouG"], deDecal: [0, 4, -3], suit: ["genouD"], decal: [0, 4, -3], r: 1.6, couleur: 13650490 }] }); }
    // LOT 572 : étirement du dos suspendu à la poulie — même pose qu'à la barre fixe, poignée au bout d'un câble réglé à hauteur de poitrine
    { const eb = EXERCICES["etirement-barre-arriere"];
      E("etirement-dos-poulie", { ...copie(eb), nom: "Étirement du dos suspendu à la poulie", recalageDe: eb.recalageDe || "etirement-barre-arriere",
        accessoires: [{ type: "machine", pieces: [{ b: [8, 220, 8], p: [-14, 110, 112] }, { b: [8, 220, 8], p: [14, 110, 112] }, { b: [36, 6, 14], p: [0, 217, 112] }, { b: [22, 70, 12], p: [0, 38, 112], m: "fonte" }] },
          { type: "cable", de: [0, 100, 106], main: "2" }] }); }   // sans barre de poignée : la tête passe entre les bras
    // LOT 576 : calage propre (vide) pour les variantes dont l'appui diffère de la source — le recalage de la source les enfonçait (ballon au lieu du banc, etc.)
    // LOT 579 : halo à l'haltère à genoux (le catalogue le fait à genoux) — corps de la rotation du buste à genoux, bras du halo debout abaissés de la différence de bassin
    { const h = EXERCICES["halo-haltere"], g = EXERCICES["rotation-buste-genoux"].cles[0], dy = g.racine.p[1] - h.cles[0].racine.p[1];
      const cles = h.cles.map(k => { const n = copie(k); n.racine = { p: [0, g.racine.p[1], 0], r: [0, 0, 0] }; n.jambes = copie(g.jambes);
        for (const c of ["G", "D"]) if (n.bras[c].ik) n.bras[c].ik = [n.bras[c].ik[0], n.bras[c].ik[1] + dy, n.bras[c].ik[2]]; return n; });
      E("halo-haltere-genoux", { ...copie(h), nom: "Halo à l'haltère à genoux", recalageDe: "halo-haltere-genoux", cles, clesFemme: undefined, erreur: undefined,
        accessoires: [{ type: "tapis", p0: [0, 0, 0] }, ...copie(h.accessoires)] }); }
    // LOT 580 : rowing alterné à l'élastique avec rotation (élastique accroché bas devant) — une main tire pendant que l'autre reste tendue, le buste tourne du côté qui tire
    { const b = EXERCICES["rowing-debout-devant-elastique"], k0 = b.cles[0], MAIN = { doigts: 88, phal: 95, pouce: 80, paume: [-1, 0, 0] };
      const tendu = c => ({ ik: [c * 14, 88, 46], pole: [c, -0.2, -1], ...MAIN }), tire = c => ({ ik: [c * 18, 107, 4], pole: [c, -0.2, -1], ...MAIN });
      const K = (t, cote) => { const n = copie(k0), r = cote * 14; n.t = t;
        n.colonne = { lomb: { flex: 0, rot: r * 0.4 }, thorax: { flex: 0, rot: r }, cou: { flex: 0, rot: -r * 0.6 } };
        n.bras = { G: cote === 1 ? tire(1) : tendu(1), D: cote === -1 ? tire(-1) : tendu(-1) }; return n; };
      E("rowing-alterne-rotation-elastique", { ...copie(b), nom: "Rowing alterné à l'élastique avec rotation (ancrage bas)", recalageDe: "rowing-alterne-rotation-elastique", clesFemme: undefined, erreur: undefined,
        cles: [K(0, 0), K(0.2, 1), K(0.3, 1), K(0.5, 0), K(0.7, -1), K(0.8, -1), K(0.98, 0)],
        tempo: [[0, "Bras tendus vers l'ancrage bas"], [0.2, "Tirer d'un bras en tournant le buste"], [0.5, "Revenir"], [0.7, "Tirer de l'autre bras"]],
        accessoires: [{ type: "machine", pieces: [{ b: [7, 24, 7], p: [0, 12, 104] }, { b: [30, 2, 30], p: [0, 1, 104] }] },
          ...["G", "D"].map(c => ({ type: "cable", de: [c === "G" ? 3 : -3, 20, 100], main: c, r: 0.9, couleur: 13650490, poignee: 10 }))] }); }
    // LOT 581 : versions barre EZ (même mouvement, barre coudée)
    for (const [src, id, nom] of [["developpe-militaire-barre", "developpe-militaire-ez", "Développé militaire debout à la barre EZ"], ["extension-nuque-barre", "extension-nuque-ez", "Extension des triceps derrière la nuque à la barre EZ (french press)"],
      ["elevation-frontale-barre", "elevation-frontale-ez", "Élévation frontale à la barre EZ"], ["developpe-assis-barre", "developpe-assis-ez", "Développé assis à la barre EZ, prise serrée"]]) { const b = EXERCICES[src];
      E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: copie(b.accessoires).map(a => a.type === "barre-olympique" ? { ...a, ez: true } : a) }); }
    // LOT 582 : versions machine Smith — cadre (deux montants et une traverse) placé à la position moyenne de la barre (bassin moyen + décalage : barre sur le dos ou devant)
    { const versSmith = (src, id, nom, dz) => { const b = EXERCICES[src], zs = b.cles.map(k => k.racine.p[2]), z = zs.reduce((a, v) => a + v, 0) / zs.length + dz;
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: [...copie(b.accessoires),
          { type: "machine", pieces: [{ b: [8, 230, 8], p: [92, 115, z] }, { b: [8, 230, 8], p: [-92, 115, z] }, { b: [200, 8, 8], p: [0, 230, z] }] }] }); };
      versSmith("split-squat-barre", "split-squat-smith", "Split squat à la machine Smith", -6);
      versSmith("fente-arriere-barre", "fente-arriere-smith", "Fente arrière à la machine Smith", -6);
      versSmith("step-up-barre", "step-up-smith", "Montée sur banc à la machine Smith", -6);
      versSmith("mollets-barre", "mollets-smith", "Montée sur la pointe des pieds à la machine Smith", -6);
      versSmith("front-squat", "front-squat-smith", "Front squat à la machine Smith", 9);
      // LOT 583
      versSmith("hip-thrust", "hip-thrust-smith", "Hip thrust à la machine Smith", 8);
      versSmith("squat-sumo-barre", "squat-sumo-smith", "Squat sumo à la machine Smith", -6);
      versSmith("mollets-assis-barre", "mollets-assis-smith", "Montée de mollets assis à la machine Smith (barre sur les genoux)", 38);
      versSmith("souleve-terre-sumo", "souleve-terre-sumo-smith", "Soulevé de terre sumo à la machine Smith", 14); }
    // LOT 585 : chaise contre le mur avec un swiss ball dans le bas du dos — tout le corps avancé de la largeur du ballon
    { const cm = EXERCICES["chaise-mur"], R = 30, zb = -17 + R, dz = zb + R + 8 - cm.cles[0].racine.p[2];
      const cles = cm.cles.map(k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1], n.racine.p[2] + dz];
        for (const c of ["G", "D"]) if (n.jambes[c].ik) n.jambes[c].ik = [n.jambes[c].ik[0], n.jambes[c].ik[1], n.jambes[c].ik[2] + dz]; return n; });
      E("chaise-mur-ballon", { ...copie(cm), nom: "Chaise contre le mur, swiss ball dans le bas du dos", recalageDe: "chaise-mur-ballon", cles, clesFemme: undefined,
        erreur: cm.erreur && { ...copie(cm.erreur), cles: cm.erreur.cles.map(k => { const n = copie(k); n.racine.p[2] += dz; for (const c of ["G", "D"]) if (n.jambes[c].ik) n.jambes[c].ik[2] += dz; return n; }), clesFemme: undefined },
        accessoires: [...copie(cm.accessoires), { type: "machine", pieces: [{ s: R, p: [0, 62, zb], m: "cuir" }] }] }); }
    // LOT 586 : disque tenu contre la poitrine, bras croisés dessus (hyperextension et crunch lestés)
    { const DISQ = { type: "machine", pieces: [{ c: [12, 2.5], r: [90, 0, 0], m: "fonte" }, { c: [2.5, 3.5], r: [90, 0, 0], m: "cadre" }], suit: ["epauleG", "epauleD", "thorax", "thorax"], perp: ["thorax", "bassin", 18], axe: ["bassin", "thorax"] };
      const croise = { G: { fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 }, D: { fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 } };
      const versDisque = (src, id, nom) => { const b = EXERCICES[src], bras = k => { const n = copie(k); n.bras = copie(croise); return n; };
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, cles: b.cles.map(bras), clesFemme: b.clesFemme && b.clesFemme.map(bras),
          erreur: b.erreur && { ...copie(b.erreur), cles: b.erreur.cles.map(bras), clesFemme: b.erreur.clesFemme && b.erreur.clesFemme.map(bras) },
          accessoires: [...copie(b.accessoires || []), DISQ] }); };
      versDisque("banc-lombaires", "banc-lombaires-disque", "Extension lombaire au banc, disque contre la poitrine");
      versDisque("crunch", "crunch-disque", "Crunch lesté, disque contre la poitrine"); }
    // LOT 587 : pompe lestée, disque posé à plat sur le haut du dos (perp négatif = vers le dos)
    { const b = EXERCICES["pompe"];
      E("pompe-disque", { ...copie(b), nom: "Pompe lestée, disque sur le dos", recalageDe: b.recalageDe || "pompe",
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ c: [17, 3], r: [90, 0, 0], m: "fonte" }, { c: [3, 4], r: [90, 0, 0], m: "cadre" }],
          suit: ["epauleG", "epauleD", "thorax", "thorax"], perp: ["thorax", "bassin", -11], axe: ["bassin", "thorax"] }] }); }
    // LOT 589 : exercices debout sur un bosu — toute la pose montée de la hauteur du bosu, bosu sous le pied d'appui
    { const H = 19, monte = k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] + H, n.racine.p[2]];
        for (const m of ["jambes", "bras"]) for (const c of ["G", "D"]) { const x = n[m]?.[c]; if (x?.ik) x.ik = [x.ik[0], x.ik[1] + H, x.ik[2]]; } return n; };
      const versBosu = (src, id, nom, x = 0) => { const b = EXERCICES[src], zs = b.cles.map(k => k.racine.p[2]), z = zs.reduce((a, v) => a + v, 0) / zs.length;
        const er = b.erreur && { ...copie(b.erreur), cles: b.erreur.cles.map(monte), clesFemme: b.erreur.clesFemme && b.erreur.clesFemme.map(monte) };
        E(id, { ...copie(b), nom, recalageDe: id, cles: b.cles.map(monte), clesFemme: b.clesFemme && b.clesFemme.map(monte), erreur: er,
          camera: b.camera && { ...copie(b.camera), cible: [b.camera.cible[0], b.camera.cible[1] + H, b.camera.cible[2]] },
          accessoires: [...copie(b.accessoires || []).filter(a => a.type !== "tapis"),
            { type: "machine", pieces: [{ c: [30, 4], p: [x, 2, z + 4], m: "fonte" }, { c: [27, 10], p: [x, 9, z + 4], m: "cuir" }, { c: [18, 6], p: [x, 16, z + 4], m: "cuir" }] }] }); };
      versBosu("equilibre-une-jambe", "equilibre-une-jambe-bosu", "Équilibre sur une jambe sur un bosu");
      versBosu("pistol-squat", "pistol-squat-bosu", "Squat sur une jambe sur un bosu");
      versBosu("abduction-hanche-debout", "abduction-hanche-bosu", "Abduction de hanche debout sur un bosu"); }
    // LOT 590 : pompe mains sur un bosu retourné (plateau en haut) — même construction que la pompe inclinée, mains 20 cm plus haut que le sol
    { const MAINS = bras2({ ik: [24, 25.5, 40], pole: [0.6, 0.15, -1], main: MAIN_SOL });
      const P = (t, hs, affaisse = 0) => { const a = appui(hs, 14, 43, 91, -82);
        return { t, racine: { p: [0, a.y - affaisse, a.z], r: [a.pitch - affaisse * 0.25, 0, 0] }, colonne: col(-affaisse * 1.2, 0, -10), bras: MAINS,
          jambes: jambes2({ ik: [10, 14, -82], pole: [0, -1, 0], pied: PIED_ORTEILS }) }; };
      E("pompe-bosu", { ...copie(EXERCICES["pompe-inclinee"]), nom: "Pompe sur un bosu retourné (mains sur le plateau)", recalageDe: "pompe-bosu",
        camera: { cible: [0, 40, 0], dist: 400, el: 14 }, accessoires: [{ type: "tapis", p0: [0, 0, -20] },
          { type: "machine", pieces: [{ c: [18, 6], p: [0, 3, 40], m: "cuir" }, { c: [27, 10], p: [0, 11, 40], m: "cuir" }, { c: [30, 4], p: [0, 18, 40], m: "fonte" }] }],
        tempo: [[0, "Descente · 2 s, plateau bien à plat"], [0.5, "Poitrine près du plateau"], [0.6, "Pousser · 1 s"]],
        muscles: { p: ["pectoraux", "triceps"], s: ["deltoides", "abdominaux", "avant-bras"] },
        cles: [P(0, 76.5), P(0.5, 44), P(0.6, 44)],
        erreur: { texte: "le bassin tombe et le plateau bascule : le gainage lâche et les poignets prennent la charge.", zone: ["lombaires"],
          cles: [P(0, 76.5, 8), P(0.5, 46, 12), P(0.6, 46, 12)] } }); }
    // LOT 591 : crunch sur bosu — bas du dos sur le dôme (bassin monté de 15 cm, pieds au sol), départ buste étiré en arrière par-dessus le dôme
    { const b = EXERCICES["crunch"], H = 15, sur = k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] + H, n.racine.p[2]];
        if (!n.colonne.thorax.flex) { n.colonne.lomb.flex = -6; n.colonne.thorax.flex = -8; n.colonne.cou.flex = 0; } return n; };
      E("crunch-bosu", { ...copie(b), nom: "Crunch sur un bosu (bas du dos sur le dôme)", recalageDe: "crunch-bosu", cles: b.cles.map(sur), clesFemme: b.clesFemme && b.clesFemme.map(sur),
        erreur: b.erreur && { ...copie(b.erreur), cles: b.erreur.cles.map(sur), clesFemme: b.erreur.clesFemme && b.erreur.clesFemme.map(sur) },
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ c: [30, 4], p: [0, 2, -4], m: "fonte" }, { c: [27, 10], p: [0, 9, -4], m: "cuir" }, { c: [18, 6], p: [0, 16, -4], m: "cuir" }] }] }); }
    // LOT 592 : split squat pied avant sur un bosu — pied avant monté de 19 cm, bassin de 9 cm, pied arrière au sol
    { const b = EXERCICES["split-squat-halteres"], sur = k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] + 9, n.racine.p[2]];
        const g = n.jambes.G; if (g.ik) g.ik = [g.ik[0], g.ik[1] + 19, g.ik[2]];
        for (const c of ["G", "D"]) if (n.bras[c].fk) n.bras[c].fk.abd = (n.bras[c].fk.abd || 0) + 7; return n; }, f = l => l && l.map(sur);   // bras écartés de 7° : la cuisse avant, plus haute, passe sous l'haltère
      E("split-squat-bosu", { ...copie(b), nom: "Split squat aux haltères, pied avant sur un bosu", recalageDe: "split-squat-bosu", cles: f(b.cles), clesFemme: f(b.clesFemme),
        erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ c: [30, 4], p: [13, 2, 10], m: "fonte" }, { c: [27, 10], p: [13, 9, 10], m: "cuir" }, { c: [18, 6], p: [13, 16, 10], m: "cuir" }] }] }); }
    // LOT 593 : relevé en V assis sur un bosu — toute la pose montée de 17 cm (fesses sur le dôme), le buste ne redescend qu'à -78°
    { const b = EXERCICES["releve-v"], H = 17;
      const sur = k => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] + H, n.racine.p[2]]; if (n.racine.r[0] < -78) n.racine.r = [-78, n.racine.r[1], n.racine.r[2]];
        for (const m of ["jambes", "bras"]) for (const c of ["G", "D"]) { const x = n[m]?.[c]; if (x?.ik) x.ik = [x.ik[0], x.ik[1] + H, x.ik[2]]; } return n; };
      const f = l => l && l.map(sur);
      E("releve-v-bosu", { ...copie(b), nom: "Relevé en V assis sur un bosu", recalageDe: "releve-v-bosu", cles: f(b.cles), clesFemme: f(b.clesFemme),
        erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ c: [30, 4], p: [0, 2, -2], m: "fonte" }, { c: [27, 10], p: [0, 9, -2], m: "cuir" }, { c: [18, 6], p: [0, 16, -2], m: "cuir" }] }] }); }
    // LOT 595 : fente arrière + genou haut, pied avant sur un bosu — pieds au-dessus du bosu montés de 19 cm, le pied qui recule reste au sol ; bassin +19 debout, +10 en fente
    { const b = EXERCICES["fente-arriere-genou"], sur = k => { const n = copie(k); let deux = true;
        for (const c of ["G", "D"]) { const j = n.jambes[c]; if (!j.ik) continue; if (j.ik[2] > -20) j.ik = [j.ik[0], j.ik[1] + 19, j.ik[2]]; else { deux = false; if (j.ik[2] > -45) j.ik = [j.ik[0], j.ik[1] + 12, j.ik[2]]; } }   // pied qui recule : levé au-dessus du bord du bosu
        n.racine.p = [n.racine.p[0], n.racine.p[1] + (deux ? 19 : 10), n.racine.p[2]]; return n; }, f = l => l && l.map(sur);
      E("fente-genou-bosu", { ...copie(b), nom: "Fente arrière + genou haut, pied avant sur un bosu", camera: b.camera && { ...copie(b.camera), cible: [b.camera.cible[0], b.camera.cible[1] + 15, b.camera.cible[2]] }, recalageDe: "fente-genou-bosu", cles: f(b.cles), clesFemme: f(b.clesFemme),
        erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
        accessoires: [...copie(b.accessoires || []), { type: "machine", pieces: [{ c: [30, 4], p: [0, 2, 8], m: "fonte" }, { c: [27, 10], p: [0, 9, 8], m: "cuir" }, { c: [18, 6], p: [0, 16, 8], m: "cuir" }] }] }); }
    // LOT 596 : versions à genoux d'exercices debout — jambes de la rotation du buste à genoux, haut du corps de l'exercice debout abaissé de la différence de bassin ;
    // mains et ancrages de câble à mi-hauteur (40 à 200 cm) abaissés d'autant, poulies basses inchangées
    { const G = EXERCICES["rotation-buste-genoux"].cles[0];
      const versGenoux = (src, id, nom, parCle = false) => { const b = EXERCICES[src], dy = G.racine.p[1] - b.cles[0].racine.p[1];   // parCle : écart pris à chaque image (source qui s'accroupit : mains gardées à la même distance du bassin)
        const cle = k => { const n = copie(k), z = n.racine.p[2], d = parCle ? G.racine.p[1] - k.racine.p[1] : dy; n.racine.p = [n.racine.p[0], G.racine.p[1], z]; n.jambes = copie(G.jambes);
          for (const c of ["G", "D"]) { n.jambes[c].ik = [n.jambes[c].ik[0], n.jambes[c].ik[1], n.jambes[c].ik[2] + z]; const a = n.bras[c]; if (a?.ik) a.ik = [a.ik[0], a.ik[1] + d, a.ik[2]]; }
          return n; }, f = l => l && l.map(cle);
        const acc = copie(b.accessoires || []).map(a => a.type === "cable" && Array.isArray(a.de) && typeof a.de[0] === "number" && a.de[1] > 40 && a.de[1] < 200 ? { ...a, de: [a.de[0], a.de[1] + dy, a.de[2]] } : a);
        E(id, { ...copie(b), nom, recalageDe: id, cles: f(b.cles), clesFemme: f(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
          camera: b.camera && { ...copie(b.camera), cible: [b.camera.cible[0], b.camera.cible[1] + dy * 0.6, b.camera.cible[2]] },
          accessoires: [{ type: "tapis", p0: [0, 0, -20] }, ...acc.filter(a => a.type !== "tapis")] }); };
      versGenoux("pallof-poulie", "pallof-poulie-genoux", "Pallof press à la poulie, à genoux");
      versGenoux("face-pull", "face-pull-genoux", "Face pull à la poulie, à genoux");
      versGenoux("developpe-militaire-un-bras", "developpe-militaire-un-bras-genoux", "Développé militaire à un bras à l'haltère, à genoux");
      versGenoux("developpe-militaire-poulie", "developpe-militaire-poulie-genoux", "Développé militaire à la poulie, à genoux");
      versGenoux("rotation-externe-poulie", "rotation-externe-poulie-genoux", "Rotation externe de l'épaule à la poulie, à genoux");
      versGenoux("rotation-interne-poulie", "rotation-interne-poulie-genoux", "Rotation interne de l'épaule à la poulie, à genoux");
      versGenoux("cordes-ondulatoires", "cordes-ondulatoires-genoux", "Cordes ondulatoires à genoux");
      versGenoux("developpe-landmine-un-bras", "developpe-landmine-un-bras-genoux", "Développé landmine à un bras, à genoux");
      versGenoux("extension-nuque-poulie", "extension-nuque-poulie-genoux", "Extension des triceps à la poulie, à genoux");
      // LOT 597
      versGenoux("squat-bucheron", "bucheron-elastique-genoux", "Bûcheron à l'élastique, à genoux", true);
      EXERCICES["bucheron-elastique-genoux"].accessoires.push({ type: "cable", de: [60, 170, 90], main: "2", r: 0.9, couleur: 13650490 });   // élastique accroché haut, du côté où partent les mains
      versGenoux("squat-bucheron-haltere", "bucheron-haltere-genoux", "Bûcheron à l'haltère, à genoux", true);
      versGenoux("thruster-landmine", "developpe-landmine-genoux", "Développé landmine à deux mains, à genoux", true);
      // LOT 617 : rowing à un bras à la poulie, à genoux — rowing debout câble à hauteur de taille passé à genoux, bras droit pendu, câble à la main gauche
      versGenoux("rowing-debout-devant-poulie", "rowing-poulie-genoux-un-bras", "Rowing à un bras à la poulie, à genoux");
      { const e = EXERCICES["rowing-poulie-genoux-un-bras"], L = l => l && l.forEach(k => { k.bras.D = { fk: { flex: 4, abd: 10 }, coude: 12 }; });
        L(e.cles); L(e.clesFemme); for (const a of e.accessoires) if (a.type === "cable") { a.main = "G"; a.de = [a.de[0] + 14, a.de[1], a.de[2]]; a.poignee = 10; } } }
    // LOT 599 : crunch avec ballon lesté tenu sur la poitrine, bras croisés dessus (même pose que crunch-disque)
    { const c = EXERCICES["crunch-disque"];
      E("crunch-medecine", { ...copie(c), nom: "Crunch avec ballon lesté sur la poitrine", recalageDe: "crunch-medecine",
        accessoires: copie(c.accessoires).map(a => a.axe ? { type: "machine", pieces: [{ s: 12, m: "cuir" }], suit: a.suit, perp: ["thorax", "bassin", 24] } : a) }); }
    // LOT 601 : développé décliné à la machine Smith — développé décliné à la barre + cadre Smith (montants au-dessus de la poitrine)
    { const b = EXERCICES["developpe-decline-barre"], Z = -25;
      E("developpe-decline-smith", { ...copie(b), nom: "Développé décliné à la machine Smith", recalageDe: b.recalageDe || "developpe-decline-barre",
        accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ b: [8, 135, 8], p: [92, 67, Z] }, { b: [8, 135, 8], p: [-92, 67, Z] }, { b: [200, 8, 8], p: [0, 135, Z] }] }] }); }
    // LOT 602 : versions sur banc décliné d'exercices couchés à plat — corps (bassin, colonne, jambes crochetées) et banc du développé décliné ;
    // cibles des mains tournées autour du bassin de la différence d'inclinaison (rotation x), directions (coude, paume) tournées d'autant
    { const D0 = EXERCICES["developpe-decline-barre"], K0 = D0.cles[0];
      const rx = (v, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
      const versDecline = (src, id, nom, haut = 0, D = D0) => { const K0 = D.cles[0], b = EXERCICES[src], R = b.cles[0].racine, a = K0.racine.r[0] - R.r[0];
        const cle = k => { const n = copie(k); n.racine = copie(K0.racine); n.colonne = copie(K0.colonne); n.jambes = copie(K0.jambes);
          for (const c of ["G", "D"]) { const m = n.bras[c]; if (!m?.ik) continue;
            const r = rx([m.ik[0] - R.p[0], m.ik[1] - R.p[1], m.ik[2] - R.p[2]], a); m.ik = [r[0] + K0.racine.p[0], r[1] + K0.racine.p[1] + haut, r[2] + K0.racine.p[2]];   // haut : mains remontées (haltères loin de la tête, plus basse sur le banc décliné)
            if (m.pole) m.pole = rx(m.pole, a); if (m.paume) m.paume = rx(m.paume, a); }
          return n; }, f = l => l && l.map(cle);
        E(id, { ...copie(b), nom, recalageDe: id, cles: f(b.cles), clesFemme: undefined, erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: undefined },
          camera: copie(D.camera), accessoires: [...copie(D.accessoires).filter(x => x.type === "banc"), ...copie(b.accessoires).filter(x => x.type !== "banc")] }); };
      versDecline("barre-front", "barre-front-decline", "Barre au front sur banc décliné");
      versDecline("pullover-barre", "pullover-barre-decline", "Pull-over à la barre sur banc décliné");
      versDecline("extension-triceps-halteres", "extension-triceps-halteres-decline", "Extension des triceps aux haltères sur banc décliné", 8);
      { const b = EXERCICES["barre-front-decline"];   // barre-front-ez est définie plus loin : version EZ tirée de la barre droite
        E("barre-front-ez-decline", { ...copie(b), nom: "Barre au front à la barre EZ sur banc décliné", recalageDe: "barre-front-ez-decline", accessoires: copie(b.accessoires).map(x => x.type === "barre-olympique" ? { ...x, ez: true } : x) }); }
      // LOT 603 : mêmes bascules vers le banc incliné (base : développé incliné à la barre, dossier à 30°)
      const I0 = EXERCICES["developpe-incline-barre"];
      versDecline("barre-front", "barre-front-incline", "Barre au front sur banc incliné", 0, I0);
      versDecline("extension-triceps-halteres", "extension-triceps-halteres-incline", "Extension des triceps aux haltères sur banc incliné", 0, I0); }
    // LOT 604 : élévations allongé sur le ventre sur banc incliné — corps de l'oiseau sur banc incliné, bras qui partent pendus (flex 55) et montent devant (frontale) ou en Y
    { const o = EXERCICES["oiseau-incline"];
      const versAppui = (id, nom, flexHaut, abd, muscles) => { const cle = (k, haut) => { const n = copie(k); n.racine.p = [n.racine.p[0], n.racine.p[1] + 7 * Math.cos(50 * Math.PI / 180), n.racine.p[2] + 7 * Math.sin(50 * Math.PI / 180)];   // corps glissé de 7 cm vers le haut du banc : épaules au-delà du dossier, les bras passent
          for (const c of ["G", "D"]) n.bras[c] = { ...n.bras[c], fk: { flex: haut ? flexHaut : 55, abd }, coude: 8, paume: [0, 0, 1] }; return n; };
        const C = o.cles, cles = [cle(C[0], false), cle(C[1], true), cle(C[2], true), cle(C[3], false)];
        E(id, { ...copie(o), nom, recalageDe: id, cles, clesFemme: undefined, erreur: undefined, muscles }); };
      versAppui("elevation-frontale-appui", "Élévation frontale buste appuyé sur banc incliné", 150, 8, { p: ["deltoides"], s: ["trapezes", "dentele"] });
      versAppui("y-incline", "Élévation en Y buste appuyé sur banc incliné", 165, 38, { p: ["trapezes", "deltoides"], s: ["rhomboides", "dentele"] }); }
    // LOT 605 : presse pectorale inclinée à la machine — mains qui montent en avançant (pente 0,7), départ un peu plus bas que la presse horizontale
    { const b = EXERCICES["chest-press"], inc = k => { const n = copie(k);
        for (const c of ["G", "D"]) { const a = n.bras[c]; if (a?.ik) a.ik = [a.ik[0], a.ik[1] - 6 + (a.ik[2] - 6) * 0.7, a.ik[2]]; } return n; }, f = l => l && l.map(inc);
      E("chest-press-incline", { ...copie(b), nom: "Presse pectorale inclinée à la machine", recalageDe: "chest-press-incline", cles: f(b.cles), clesFemme: f(b.clesFemme),
        erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
        muscles: { p: ["pectoraux", "deltoides"], s: ["triceps"] } }); }
    // LOT 606 : curl allongé sur le ventre sur banc incliné (spider curl) — corps de y-incline, bras pendus (flex 55), seul le coude plie
    { const y = EXERCICES["y-incline"], C = y.cles;
      const versSpider = (id, nom, acc) => { const cle = (k, t, coude) => { const n = copie(k); n.t = t;
          for (const c of ["G", "D"]) n.bras[c] = { ...n.bras[c], fk: { flex: 55 + coude / 10, abd: 8 }, coude, paume: [0, 0, 1] }; return n; };   // bras qui avance un peu en pliant : la main passe devant le bout du banc
        E(id, { ...copie(y), nom, recalageDe: id, cles: [cle(C[0], 0, 10), cle(C[0], 0.4, 130), cle(C[0], 0.5, 130), cle(C[0], 0.95, 10)], clesFemme: undefined, erreur: undefined,
          accessoires: [...copie(y.accessoires).filter(a => a.type === "banc"), ...acc], muscles: { p: ["biceps"], s: ["avant-bras"] },
          tempo: [[0, "Bras pendus, coudes fixes"], [0.4, "Plier les coudes · 1 s"], [0.5, "Redescendre en 2 s"]] }); };
      versSpider("curl-incline-ventre", "Curl allongé sur le ventre sur banc incliné (spider curl) aux haltères", [{ type: "haltere", main: "G" }, { type: "haltere", main: "D" }]);
      versSpider("curl-incline-ventre-barre", "Curl allongé sur le ventre sur banc incliné (spider curl) à la barre", [{ type: "barre-olympique", main: "2" }]); }
    // LOT 607 : extension des triceps et pull-over allongé à la poulie basse (corde) — corps des versions à la barre, câble tiré depuis une poulie basse derrière la tête
    { const POULIE = { type: "machine", pieces: [{ b: [14, 36, 14], p: [0, 18, -150], m: "cadre" }, { c: [5, 3], r: [0, 0, 90], p: [0, 34, -142], m: "acier" }] };
      const versPoulie = (src, id, nom) => { const b = EXERCICES[src];
        E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires).filter(a => a.type !== "barre-olympique"), POULIE, { type: "cable", de: [0, 34, -140], main: "2", r: 0.9 }] }); };
      versPoulie("barre-front", "extension-triceps-poulie-allonge", "Extension des triceps allongé à la poulie basse (corde)");
      versPoulie("pullover-barre", "pullover-poulie", "Pull-over allongé à la poulie basse (corde)"); }
    // LOT 609 : extension nuque assis d'un bras (bras libre pendu) et oiseau assis penché (buste du kickback assis, bras de l'oiseau)
    { const x = EXERCICES["extension-nuque-assis"], f1 = l => l && l.map(k => { const n = copie(k); n.bras.D = { fk: { flex: 6, abd: 14 }, coude: 10 }; return n; });
      E("extension-nuque-assis-un-bras", { ...copie(x), nom: "Extension des triceps au-dessus de la tête assis, un bras", recalageDe: "extension-nuque-assis-un-bras", cles: f1(x.cles), clesFemme: f1(x.clesFemme),
        accessoires: [...copie(x.accessoires).filter(a => a.type === "banc"), { type: "haltere", main: "G" }] });
      const k = EXERCICES["kickback-assis"], o = EXERCICES["oiseau-halteres"];
      const f2 = l => l && l.map((c, i) => { const n = copie(c); n.bras = copie(o.cles[i].bras);
        for (const b of ["G", "D"]) if (n.bras[b].fk.abd < 40) n.bras[b].fk = { flex: 22, abd: 30 }; return n; });   // départ : bras pendus écartés, haltères à l'extérieur des genoux
      E("oiseau-assis", { ...copie(k), nom: "Oiseau assis penché en avant aux haltères", recalageDe: "oiseau-assis", cles: f2(k.cles), clesFemme: undefined, erreur: undefined,
        muscles: copie(o.muscles), tempo: copie(o.tempo) }); }
    // LOT 610 : curl allongé à la poulie basse — corps allongé au sol (savasana), bras le long du corps, câble venant d'une poulie basse côté pieds
    { const b = EXERCICES["savasana"], C = b.cles[0];
      const cle = (t, coude) => { const n = copie(C); n.t = t; for (const c of ["G", "D"]) n.bras[c] = { ...n.bras[c], ik: undefined, pole: undefined, fk: { flex: 4, abd: 14 }, coude, paume: [0, 1, 0], doigts: 88, phal: 95, pouce: 80 }; return n; };
      E("curl-poulie-allonge", { ...copie(b), nom: "Curl allongé à la poulie basse", recalageDe: "curl-poulie-allonge", cles: [cle(0, 8), cle(0.4, 135), cle(0.5, 135), cle(0.95, 8)], clesFemme: undefined, erreur: undefined,
        camera: { cible: [0, 20, 40], dist: 380, el: 20 }, accessoires: [...copie(b.accessoires), { type: "machine", pieces: [{ b: [14, 30, 14], p: [0, 15, 170], m: "cadre" }, { c: [5, 3], r: [0, 0, 90], p: [0, 26, 162], m: "acier" }] }, { type: "cable", de: [0, 26, 160], main: "2", r: 0.9 }, { type: "machine", pieces: [{ c: [1.4, 46], r: [0, 0, 90], m: "acier" }], main: "2" }],   // barre courte au bout du câble
        muscles: { p: ["biceps"], s: ["avant-bras"] }, tempo: [[0, "Coudes collés au corps"], [0.4, "Plier les coudes · 1 s"], [0.5, "Redescendre en 2 s"]] }); }
    // LOT 611 : versions à un bras (bras gauche travaille ; bras droit sans charge, posé le long du corps ou figé sur sa pose de départ)
    { const versUnBras = (src, id, nom, fige = false) => { const b = EXERCICES[src];
        const f = l => l && l.map(k => { const n = copie(k); n.bras.D = fige ? copie(l[0].bras.D) : { fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 }; return n; });   // bras libre posé en travers de la poitrine
        E(id, { ...copie(b), nom, recalageDe: id, cles: f(b.cles), clesFemme: f(b.clesFemme), erreur: b.erreur && { ...copie(b.erreur), cles: f(b.erreur.cles), clesFemme: f(b.erreur.clesFemme) },
          accessoires: copie(b.accessoires).filter(a => !(a.type === "haltere" && a.main === "D")) }); };
      versUnBras("developpe-incline", "developpe-incline-un-bras", "Développé incliné à un bras, haltère");
      versUnBras("ecarte-halteres", "ecarte-un-bras", "Écarté couché à un bras, haltère");
      versUnBras("ecarte-incline", "ecarte-incline-un-bras", "Écarté incliné à un bras, haltère");
      versUnBras("curl-pupitre-halteres", "curl-pupitre-un-bras", "Curl au pupitre à un bras, haltère", true);
      for (const id of ["curl-pupitre-halteres", "curl-pupitre-un-bras"]) { const a = EXERCICES[id].accessoires[1]; a.perp = ["epauleG", "coudeG", -12]; a.pieces[0].p = [0, -4, 0]; } }   // coussin 3 cm plus bas : le tronc et les bras le traversaient bras tendus
    // LOT 612 : à la poulie, un bras — écarté debout (on garde la colonne et le câble gauches), oiseau penché (bras gauche, câble croisé depuis une poulie basse à droite)
    { const L = l => l && l.map(k => { const n = copie(k); n.bras.D = { fk: { flex: 4, abd: 10 }, coude: 15 }; return n; });
      const ed = EXERCICES["ecarte-debout-poulie"];
      E("ecarte-debout-poulie-un-bras", { ...copie(ed), nom: "Écarté debout à la poulie, un bras", recalageDe: "ecarte-debout-poulie-un-bras", cles: L(ed.cles), clesFemme: L(ed.clesFemme),
        erreur: ed.erreur && { ...copie(ed.erreur), cles: L(ed.erreur.cles), clesFemme: L(ed.erreur.clesFemme) }, accessoires: copie(ed.accessoires.slice(0, 2)) });
      const o = EXERCICES["oiseau-halteres"], F = l => l && l.map(k => { const n = copie(k); n.bras.D = copie(l[0].bras.D); return n; });
      E("oiseau-poulie-un-bras", { ...copie(o), nom: "Oiseau penché à la poulie basse, un bras", recalageDe: "oiseau-poulie-un-bras", cles: F(o.cles), clesFemme: F(o.clesFemme),
        erreur: o.erreur && { ...copie(o.erreur), cles: F(o.erreur.cles), clesFemme: F(o.erreur.clesFemme) },
        accessoires: [{ type: "poulie", h: 18, p0: [-48, 0, 40] }, { type: "cable", de: [-44, 18, 44], main: "G", poignee: 10 }] }); }
    // LOT 613 : rotation externe couché sur le côté — corps du clamshell (jambes figées genoux fléchis), bras du dessus (D) coude collé au flanc à 90°, l'avant-bras monte
    { const c = EXERCICES["clamshell"], K = c.cles[0];
      const cle = (t, rot) => { const n = copie(K); n.t = t; n.bras.D = { fk: { flex: 0, abd: 4, rot }, coude: 90, doigts: 88, phal: 95, pouce: 80 }; return n; };
      const def = { ...copie(c), recalageDe: "rotation-externe-cote", cles: [cle(0, -35), cle(0.4, 30), cle(0.55, 30), cle(0.9, -35)], clesFemme: undefined, erreur: undefined,
        muscles: { p: ["coiffe des rotateurs"], s: ["deltoides"] }, tempo: [[0, "Coude collé au flanc, avant-bras sur le ventre"], [0.4, "Tourner l'avant-bras vers le haut · 2 s"], [0.55, "Redescendre lentement"]] };
      E("rotation-externe-cote", { ...def, nom: "Rotation externe de l'épaule couché sur le côté, haltère", accessoires: [...copie(c.accessoires), { type: "haltere", main: "D" }] });
      E("rotation-externe-cote-libre", { ...copie(def), nom: "Rotation externe de l'épaule couché sur le côté, sans charge" }); }
    // LOT 615 : rollout sur swiss ball, à genoux — mouvement de la roue abdominale, avant-bras posés sur le ballon qui roule (le ballon suit les coudes et poignets)
    { const r = EXERCICES["roue-abdos"];
      const f = l => l && l.map(k => { const n = copie(k), loin = n.racine.r[0] > 60;
        for (const c of ["G", "D"]) { const x = c === "G" ? 11 : -11; if (loin) n.racine = { p: [0, 49, 12], r: [62, 0, 0] }; n.bras[c] = { ik: [x, 61, loin ? 86 : 50], pole: [c === "G" ? 0.4 : -0.4, -1, -0.4], coude: undefined, doigts: 30, phal: 20, pouce: 20, paume: [0, -1, 0] }; } return n; });
      E("rollout-ballon", { ...copie(r), nom: "Rollout sur swiss ball (à genoux)", recalageDe: "rollout-ballon", cles: f(r.cles), clesFemme: undefined, erreur: undefined,
        accessoires: [copie(r.accessoires[0]), { type: "machine", pieces: [{ s: 30, m: "cuir" }], suit: ["poignetG", "poignetD"], decal: [0, -31, 0] }] }); }
    // LOT 616 : planche, mains sur un swiss ball — la planche bascule autour des orteils jusqu'à poser les mains en haut du ballon (r 30)
    { const pl = EXERCICES["planche"], a = -20.5, P0 = [0, 0, -92];
      const rx = v => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
      const tp = q => { const r = rx([q[0] - P0[0], q[1] - P0[1], q[2] - P0[2]]); return [r[0] + P0[0], r[1] + P0[1], r[2] + P0[2]]; };
      const f = l => l && l.map(k => { const n = copie(k); n.racine.p = tp(n.racine.p); n.racine.r = [n.racine.r[0] + a, 0, 0];
        for (const m of [n.bras.G, n.bras.D, n.jambes.G, n.jambes.D]) { m.ik = tp(m.ik); if (m.pole) m.pole = rx(m.pole); } return n; });
      const cles = f(pl.cles), h = cles[0].bras.G.ik;
      E("planche-ballon", { ...copie(pl), nom: "Planche, mains sur swiss ball", recalageDe: "planche-ballon", cles, clesFemme: f(pl.clesFemme), erreur: pl.erreur && { ...copie(pl.erreur), cles: f(pl.erreur.cles), clesFemme: f(pl.erreur.clesFemme) },
        camera: { cible: [0, 40, 0], dist: 340, el: 5 }, accessoires: [copie(pl.accessoires[0]), { type: "machine", pieces: [{ s: 30, p: [0, 30, h[2] - 14], m: "cuir" }] }] }); }
    // LOT 618 : au disque tenu d'une main (prise par la tranche) — flexion latérale ; élévation latérale à deux mains (un disque dans chaque main)
    { const DQ = main => ({ type: "machine", pieces: [{ c: [14, 3], r: [0, 0, 90], p: [0, -12, 0], m: "fonte" }], main });
      const fl = EXERCICES["flexion-laterale-haltere"];
      E("flexion-laterale-disque", { ...copie(fl), nom: "Flexion latérale avec un disque", recalageDe: "flexion-laterale-disque", accessoires: [DQ("G")] });
      const el = EXERCICES["elevations-laterales"];
      E("elevations-laterales-disques", { ...copie(el), nom: "Élévations latérales avec des disques", recalageDe: "elevations-laterales-disques", accessoires: [DQ("G"), DQ("D")] }); }
    // LOT 619 : versions kettlebell d'exercices aux haltères (même mouvement, chaque haltère remplacé par une kettlebell tenue par l'anse)
    { const KB = main => ({ type: "machine", pieces: [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], main });
      for (const [src, id, nom] of [["developpe-couche-un-bras", "developpe-couche-un-bras-kettlebell", "Développé couché à un bras, kettlebell"],
        ["elevations-laterales", "elevations-laterales-kettlebells", "Élévations latérales aux kettlebells"], ["curl-concentration", "curl-concentration-kettlebell", "Curl concentration à la kettlebell"],
        ["curl-biceps", "curl-kettlebells", "Curl biceps aux kettlebells"], ["elevation-frontale", "elevation-frontale-kettlebells", "Élévation frontale aux kettlebells"],
        ["extension-nuque-un-bras", "extension-nuque-un-bras-kettlebell", "Extension des triceps au-dessus de la tête à un bras, kettlebell"],
        ["ecarte-incline", "ecarte-incline-kettlebells", "Écarté incliné aux kettlebells"], ["developpe-arnold", "developpe-arnold-kettlebells", "Développé Arnold aux kettlebells"]]) {
        const b = EXERCICES[src];
        E(id, { ...copie(b), nom, recalageDe: id, accessoires: copie(b.accessoires).map(a => a.type === "haltere" ? KB(a.main) : a) }); } }
    // LOT 620 : leg curl allongé à l'haltère — même banc, le rouleau remplacé par un haltère serré entre les pieds (aligné sur le tibia)
    { const b = EXERCICES["leg-curl-allonge"];
      E("leg-curl-allonge-haltere", { ...copie(b), nom: "Leg curl allongé à l'haltère (haltère entre les pieds)", recalageDe: "leg-curl-allonge-haltere",
        accessoires: [copie(b.accessoires[0]), { type: "machine", pieces: [{ c: [1.6, 16], m: "acier" }, { c: [5, 4], p: [0, 9, 0], m: "fonte" }, { c: [5, 4], p: [0, -9, 0], m: "fonte" }],
          suit: ["chevilleG", "chevilleD"], perp: ["genouG", "chevilleG", 7], axe: ["genouG", "chevilleG"] }] }); }
    // LOT 621 : haltère tenu sur la poitrine (couché le long du sternum, bras croisés dessus) — crunch, hyperextension, sit-up
    { const HP = { type: "machine", pieces: [{ c: [1.6, 14], p: [0, -6, 0], m: "acier" }, { c: [5, 4], p: [0, 3, 0], m: "fonte" }, { c: [5, 4], p: [0, -15, 0], m: "fonte" }],
        suit: ["epauleG", "epauleD", "thorax", "thorax"], perp: ["thorax", "bassin", 19], axe: ["bassin", "thorax"] };
      for (const [src, id, nom] of [["crunch-disque", "crunch-haltere", "Crunch avec un haltère sur la poitrine"], ["banc-lombaires-disque", "banc-lombaires-haltere", "Hyperextension au banc à 45° avec un haltère"]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: id, accessoires: copie(b.accessoires).map(a => a.axe ? copie(HP) : a) }); }
      const su = EXERCICES["sit-up"], X = l => l && l.map(k => { const n = copie(k); for (const c of ["G", "D"]) n.bras[c] = { fk: { flex: 35, abd: 0, rot: -70 }, coude: 135 }; return n; });
      E("sit-up-haltere", { ...copie(su), nom: "Sit-up avec un haltère sur la poitrine", recalageDe: "sit-up-haltere", cles: X(su.cles), clesFemme: X(su.clesFemme),
        erreur: su.erreur && { ...copie(su.erreur), cles: X(su.erreur.cles), clesFemme: X(su.erreur.clesFemme) }, accessoires: [...copie(su.accessoires || []), copie(HP)] }); }
    // LOT 622 : bûcheron à la poulie haute (debout et à genoux) — mêmes mouvements, câble acier depuis une colonne placée devant, côté épaule de départ
    { const COL = (x, z, h) => ({ type: "machine", pieces: [{ b: [12, h, 12], p: [x, h / 2, z + 6] }, { b: [22, 60, 10], p: [x, 30, z + 14], m: "fonte" }, { b: [40, 1, 30], p: [x, 0.5, z + 10] }] });
      const sb = EXERCICES["squat-bucheron"];
      E("bucheron-poulie", { ...copie(sb), nom: "Bûcheron à la poulie haute (du haut vers le bas)", recalageDe: "bucheron-poulie",
        accessoires: [COL(70, 90, 205), { type: "cable", de: [70, 198, 90], main: "2", r: 0.9 }] });
      const bg = EXERCICES["bucheron-elastique-genoux"];
      E("bucheron-poulie-genoux", { ...copie(bg), nom: "Bûcheron à la poulie haute, à genoux", recalageDe: "bucheron-poulie-genoux",
        accessoires: [copie(bg.accessoires[0]), COL(60, 90, 175), { type: "cable", de: [60, 170, 90], main: "2", r: 0.9 }] }); }
    // LOT 623 : flexion / extension des poignets à la poulie basse, assis — barre courte au bout d'un câble venant d'une poulie au sol devant
    { const P = [{ type: "poulie", h: 18, p0: [0, 0, 112] }, { type: "cable", de: [0, 18, 108], main: "2", r: 0.9 }, { type: "machine", pieces: [{ c: [1.4, 40], r: [0, 0, 90], m: "acier" }], main: "2" }];
      for (const [src, id, nom] of [["curl-poignets-barre", "curl-poignets-poulie", "Flexion des poignets à la poulie basse, assis"], ["curl-poignets-inverse", "curl-poignets-inverse-poulie", "Extension des poignets à la poulie basse (paumes en bas), assis"]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires).filter(a => a.type === "banc"), ...copie(P)] }); } }
    // LOT 624 : front squat et goblet squat à la poulie basse — câble venant d'une poulie au sol devant ; barre courte (front squat) ou poignée tenue à deux mains (goblet)
    { const P = [{ type: "poulie", h: 18, p0: [0, 0, 135] }, { type: "cable", de: [0, 18, 131], main: "2", r: 0.9 }];
      const fs = EXERCICES["front-squat"], gs = EXERCICES["goblet-squat"];
      E("front-squat-poulie", { ...copie(fs), nom: "Front squat à la poulie basse", camera: { ...copie(fs.camera), dist: (fs.camera?.dist || 470) + 100 }, recalageDe: "front-squat-poulie", accessoires: [...copie(P), { type: "machine", pieces: [{ c: [1.4, 44], r: [0, 0, 90], m: "acier" }], main: "2" }] });
      E("goblet-squat-poulie", { ...copie(gs), nom: "Goblet squat à la poulie basse", camera: { ...copie(gs.camera), dist: (gs.camera?.dist || 470) + 100 }, recalageDe: "goblet-squat-poulie", accessoires: [...copie(P), { type: "machine", pieces: [{ c: [1.4, 22], r: [0, 0, 90], m: "acier" }], main: "2" }] }); }
    // LOT 625 : mini-élastique en boucle (câble d'un os à l'autre, comme le lot 571) — autour des genoux ou des chevilles
    { const MB = (os, dy) => ({ type: "cable", de: [os + "G"], deDecal: [0, dy, 0], suit: [os + "D"], decal: [0, dy, 0], r: 1.6, couleur: 13650490 });
      for (const [src, id, nom, os, dy] of [["pas-cote-alterne", "pas-cote-elastique", "Pas chassés avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["abduction-hanche-debout", "abduction-hanche-debout-elastique", "Abduction de hanche debout avec mini-élastique (chevilles)", "cheville", 4],
        ["donkey-kick", "donkey-kick-elastique", "Donkey kick avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["clamshell", "clamshell-elastique", "Clamshell avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["abduction-allonge", "abduction-allonge-elastique", "Abduction allongé sur le côté avec mini-élastique (chevilles)", "cheville", 4],
        ["pont-fessier", "pont-fessier-mini-elastique", "Pont fessier avec mini-élastique (au-dessus des genoux)", "genou", 6]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires || []), MB(os, dy)] }); } }
    // LOT 626 : traction aidée par un élastique (boucle accrochée à la barre, genoux posés dedans) ; pompe lestée par un élastique passé dans le dos (deux brins, du dos aux mains)
    { const BC = 13650490;
      for (const [src, id, nom] of [["traction-assistee", "traction-elastique", "Traction assistée à l'élastique"], ["traction-assistee-supination", "traction-elastique-supination", "Traction en supination assistée à l'élastique"]]) {
        const b = EXERCICES[src];
        E(id, { ...copie(b), nom, recalageDe: id, accessoires: [copie(b.accessoires[0]),
          { type: "cable", de: [6, 217, -4], suit: ["genouG", "genouD"], decal: [4, -6, 0], r: 1.4, couleur: BC },
          { type: "cable", de: [-6, 217, -4], suit: ["genouG", "genouD"], decal: [-4, -6, 0], r: 1.4, couleur: BC }] }); }
      const po = EXERCICES["pompe"];
      E("pompe-elastique", { ...copie(po), nom: "Pompe avec élastique dans le dos", recalageDe: "pompe-elastique", accessoires: [...copie(po.accessoires),
        { type: "cable", de: ["thorax"], deDecal: [15, 7, 0], main: "G", r: 1.2, couleur: BC },
        { type: "cable", de: ["thorax"], deDecal: [-15, 7, 0], main: "D", r: 1.2, couleur: BC }] }); }
    // LOT 627 : élastique accroché à un point fixe et passé à la cheville — extension du genou assis (pied de chaise derrière), leg curl allongé (poteau au-delà des pieds), relevés de jambes (piquet au sol au-delà des pieds)
    { const BC = 13650490, POT = (z, h) => ({ type: "machine", pieces: [{ b: [7, h, 7], p: [0, h / 2, z] }, { b: [30, 2, 30], p: [0, 1, z] }] });
      const eg = EXERCICES["extension-genou-assis"];
      E("extension-genou-assis-elastique", { ...copie(eg), nom: "Extension du genou assis à l'élastique", recalageDe: "extension-genou-assis-elastique",
        accessoires: [...copie(eg.accessoires), { type: "cable", de: [10, 8, -22], suit: ["chevilleG"], r: 1.2, couleur: BC }] });
      const lc = EXERCICES["leg-curl-allonge"];
      E("leg-curl-allonge-elastique", { ...copie(lc), nom: "Leg curl allongé à l'élastique", recalageDe: "leg-curl-allonge-elastique",
        accessoires: [copie(lc.accessoires[0]), POT(-128, 72), { type: "cable", de: [0, 70, -124], suit: ["chevilleG", "chevilleD"], r: 1.2, couleur: BC }] });
      const rj = EXERCICES["releve-jambes"];
      E("releve-jambes-elastique", { ...copie(rj), nom: "Relevés de jambes à l'élastique", recalageDe: "releve-jambes-elastique",
        accessoires: [...copie(rj.accessoires), POT(128, 12), { type: "cable", de: [0, 8, 124], suit: ["chevilleG", "chevilleD"], r: 1.2, couleur: BC }] }); }
    // LOT 628 : extension lombaire au banc à 45° avec élastique (accroché au pied du banc, tenu contre la poitrine) ; bûcheron debout à l'élastique (accroché en haut d'un montant)
    { const BC = 13650490, bl = EXERCICES["banc-lombaires"];
      E("banc-lombaires-elastique", { ...copie(bl), nom: "Extension lombaire au banc à l'élastique", recalageDe: "banc-lombaires-elastique",
        accessoires: [...copie(bl.accessoires), { type: "cable", de: [0, 4, 25], main: "2", r: 1.2, couleur: BC }] });
      const bp = EXERCICES["bucheron-poulie"];
      E("bucheron-elastique", { ...copie(bp), nom: "Bûcheron debout à l'élastique (du haut vers le bas)", recalageDe: "bucheron-elastique",
        accessoires: [{ type: "machine", pieces: [{ b: [6, 205, 6], p: [70, 102.5, 96] }, { b: [30, 2, 30], p: [70, 1, 96] }] }, { type: "cable", de: [70, 198, 92], main: "2", r: 1.2, couleur: BC }] }); }
    // LOT 629 : bûcheron inversé (du genou vers l'épaule opposée) — mêmes clés que le squat bûcheron, démarrées à la position basse ; câble ou élastique accroché en bas, côté genou
    { const sb = EXERCICES["squat-bucheron"], dec = ks => ks && [...ks.slice(8).map(k => ({ ...copie(k), t: +(k.t - 0.55).toFixed(3) })), ...ks.slice(0, 8).map(k => ({ ...copie(k), t: +(k.t + 0.45).toFixed(3) }))];
      const base = { ...copie(sb), cles: dec(sb.cles), clesFemme: dec(sb.clesFemme) };
      E("bucheron-inverse-poulie", { ...copie(base), nom: "Bûcheron inversé à la poulie basse (du bas vers le haut)", recalageDe: "bucheron-inverse-poulie",
        accessoires: [{ type: "machine", pieces: [{ b: [12, 205, 12], p: [-60, 102.5, 96] }, { b: [22, 60, 10], p: [-60, 30, 104], m: "fonte" }, { b: [40, 1, 30], p: [-60, 0.5, 100] }] }, { type: "cable", de: [-60, 18, 90], main: "2", r: 0.9 }] });
      E("bucheron-inverse-elastique", { ...copie(base), nom: "Bûcheron inversé à l'élastique (du bas vers le haut)", recalageDe: "bucheron-inverse-elastique",
        accessoires: [{ type: "machine", pieces: [{ b: [7, 14, 7], p: [-60, 7, 90] }, { b: [30, 2, 30], p: [-60, 1, 90] }] }, { type: "cable", de: [-60, 12, 86], main: "2", r: 1.2, couleur: 13650490 }] }); }
    // LOT 630 : rotation du buste à la poulie (câble horizontal à hauteur de poitrine, bras tendus, mains jointes qui balaient un arc en s'éloignant de la colonne)
    { const pf = EXERCICES["pallof-elastique"], S = 1;   // S : signe de la rotation de colonne qui fait suivre le buste aux mains
      const cle = (t, a) => { const k = copie(pf.cles[1]), r = a * Math.PI / 180, R = 48, h = (dx) => [+(R * Math.sin(r) + dx * Math.cos(r)).toFixed(1), 122, +(R * Math.cos(r) - dx * Math.sin(r) + 2).toFixed(1)];
        k.t = t; k.bras.G.ik = h(2); k.bras.D.ik = h(-2); k.bras.G.pole = [1, -1, 0]; k.bras.D.pole = [-1, -1, 0];
        for (const z of ["lomb", "thorax"]) k.colonne[z] = { ...(k.colonne[z] || {}), rot: +(S * a / 2.4).toFixed(1) };
        return k; };
      const d = copie(pf); d.cles = [cle(0, -40), cle(0.42, 40), cle(0.55, 40), cle(0.95, -40)]; delete d.clesFemme;
      E("rotation-buste-poulie", { ...d, nom: "Rotation du buste à la poulie (câble à hauteur de poitrine)", recalageDe: "rotation-buste-poulie",
        accessoires: [{ type: "machine", pieces: [{ b: [12, 205, 12], p: [-80, 102.5, 20] }, { b: [10, 60, 22], p: [-88, 30, 20], m: "fonte" }, { b: [30, 1, 40], p: [-84, 0.5, 20] }] }, { type: "cable", de: [-74, 122, 20], main: "2", r: 0.9 }] });
      const e = copie(EXERCICES["rotation-buste-poulie"]);
      E("rotation-buste-elastique", { ...e, nom: "Rotation du buste à l'élastique (accroché à hauteur de poitrine)", recalageDe: "rotation-buste-elastique",
        accessoires: [{ type: "machine", pieces: [{ b: [7, 160, 7], p: [-78, 80, 20] }, { b: [30, 2, 30], p: [-78, 1, 20] }] }, { type: "cable", de: [-74, 122, 20], main: "2", r: 1.2, couleur: 13650490 }] }); }
    // LOT 631 : rotation du buste assis à la poulie (même arc de mains que le lot 630, corps assis sur la chaise)
    { const ch = EXERCICES["chaise-rotation-buste"];
      const cle = (t, a) => { const k = copie(ch.cles[0]), r = a * Math.PI / 180, R = 44, h = dx => [+(R * Math.sin(r) + dx * Math.cos(r)).toFixed(1), 90, +(R * Math.cos(r) - dx * Math.sin(r)).toFixed(1)];
        k.t = t; k.bras.G = { ik: h(2), pole: [1, -1, 0], doigts: 88, phal: 95, pouce: 80 }; k.bras.D = { ik: h(-2), pole: [-1, -1, 0], doigts: 88, phal: 95, pouce: 80 };
        k.colonne = { lomb: { flex: 0, rot: +(a / 2.4).toFixed(1) }, thorax: { flex: 0, rot: +(a / 2.4).toFixed(1) }, cou: { flex: 0 } }; return k; };
      const d = copie(ch); d.cles = [cle(0, -40), cle(0.42, 40), cle(0.55, 40), cle(0.95, -40)]; delete d.clesFemme; delete d.erreur;
      E("rotation-buste-assis-poulie", { ...d, nom: "Rotation du buste assis à la poulie", recalageDe: "rotation-buste-assis-poulie",
        accessoires: [...copie(ch.accessoires), { type: "machine", pieces: [{ b: [12, 205, 12], p: [-80, 102.5, 10] }, { b: [10, 60, 22], p: [-88, 30, 10], m: "fonte" }, { b: [30, 1, 40], p: [-84, 0.5, 10] }] }, { type: "cable", de: [-74, 90, 10], main: "2", r: 0.9 }] }); }
    // LOT 632 : step-up à la poulie basse — haltères remplacés par deux câbles venant de poulies au sol, devant et de part et d'autre du banc
    { const su = EXERCICES["step-up"];
      E("step-up-poulie", { ...copie(su), nom: "Montée sur banc à la poulie basse (step-up)", recalageDe: "step-up-poulie",
        accessoires: [copie(su.accessoires[0]), { type: "poulie", h: 18, p0: [42, 0, 88] }, { type: "poulie", h: 18, p0: [-42, 0, 88] },
          { type: "cable", de: [42, 18, 84], main: "G", r: 0.9, poignee: 12 }, { type: "cable", de: [-42, 18, 84], main: "D", r: 0.9, poignee: 12 }] }); }
    // LOT 633 : mini-élastique en boucle (même principe que le lot 625) sur dix autres exercices des fessiers et des jambes
    { const MB = (os, dy) => ({ type: "cable", de: [os + "G"], deDecal: [0, dy, 0], suit: [os + "D"], decal: [0, dy, 0], r: 1.6, couleur: 13650490 });
      for (const [src, id, nom, os, dy] of [["pont-fessier-une-jambe", "pont-fessier-une-jambe-elastique", "Pont fessier sur une jambe avec mini-élastique", "genou", 6],
        ["pont-marche", "pont-marche-elastique", "Pont fessier en marche avec mini-élastique", "genou", 6],
        ["kickback-jambe-tendue", "kickback-jambe-tendue-elastique", "Kickback jambe tendue debout avec mini-élastique (chevilles)", "cheville", 4],
        ["extension-hanche-debout", "extension-hanche-debout-elastique", "Extension de hanche penché avec mini-élastique (chevilles)", "cheville", 4],
        ["fire-hydrant", "fire-hydrant-elastique", "Fire hydrant avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["quadrupede-cote-tendu", "quadrupede-cote-tendu-elastique", "Jambe tendue sur le côté à quatre pattes avec mini-élastique (chevilles)", "cheville", 4],
        ["plank-jack", "plank-jack-elastique", "Plank jack avec mini-élastique (chevilles)", "cheville", 4],
        ["jumping-jack", "jumping-jack-elastique", "Jumping jack avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["squat-sumo", "squat-sumo-elastique", "Squat sumo avec mini-élastique (au-dessus des genoux)", "genou", 6],
        ["squat-pas-lateral", "squat-pas-lateral-elastique", "Pas latéraux en squat avec mini-élastique", "genou", 6]]) {
        const b = EXERCICES[src]; if (!b) throw new Error(src); E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires || []), MB(os, dy)] }); } }
    // LOT 634 : abdos au sol avec élastique accroché à un piquet — aux chevilles (piquet au-delà des pieds) pour le crunch inversé (vélo essayé puis écarté : la boucle entre deux jambes alternées traverse les tibias) ; aux mains (piquet derrière la tête) pour le dead bug
    { const BC = 13650490, POT = (z, h) => ({ type: "machine", pieces: [{ b: [7, h, 7], p: [0, h / 2, z] }, { b: [30, 2, 30], p: [0, 1, z] }] });
      for (const [src, id, nom] of [["crunch-inverse", "crunch-inverse-elastique", "Crunch inversé à l'élastique (aux chevilles)"]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires), POT(128, 12), { type: "cable", de: [0, 8, 124], suit: ["chevilleG", "chevilleD"], r: 1.2, couleur: BC }] }); }
      const db = EXERCICES["dead-bug"];
      E("dead-bug-elastique", { ...copie(db), nom: "Dead bug à l'élastique (tenu dans les mains, accroché derrière la tête)", recalageDe: db.recalageDe || "dead-bug",
        accessoires: [...copie(db.accessoires), POT(-140, 40), { type: "cable", de: [4, 38, -136], main: "G", r: 1.1, couleur: BC }, { type: "cable", de: [-4, 38, -136], main: "D", r: 1.1, couleur: BC }] }); }
    // LOT 635 : good morning à l'élastique (sous les pieds, tenu aux épaules) ; leg curl debout à l'élastique (piquet devant, boucle à la cheville)
    { const BC = 13650490, gm = EXERCICES["good-morning"], lc = EXERCICES["leg-curl-debout"];
      E("good-morning-elastique", { ...copie(gm), nom: "Good morning à l'élastique (sous les pieds, sur les épaules)", recalageDe: gm.recalageDe || "good-morning",
        accessoires: [{ type: "cable", de: [12, 1, 3], main: "G", r: 1.2, couleur: BC }, { type: "cable", de: [-12, 1, 3], main: "D", r: 1.2, couleur: BC }] });
      E("leg-curl-debout-elastique", { ...copie(lc), nom: "Leg curl debout à l'élastique (une jambe)", recalageDe: lc.recalageDe || "leg-curl-debout",
        accessoires: [...copie(lc.accessoires), { type: "machine", pieces: [{ b: [7, 14, 7], p: [12, 7, 48] }, { b: [24, 2, 24], p: [12, 1, 48] }] }, { type: "cable", de: [12, 10, 44], suit: ["chevilleG"], r: 1.2, couleur: BC }] }); }
    // LOT 636 : mobilité de la cheville assis à l'élastique — boucle autour de l'avant du pied gauche, accrochée à un piquet bas devant
    { const mc = EXERCICES["mobilite-cheville"];
      E("mobilite-cheville-elastique", { ...copie(mc), nom: "Mobilité de la cheville assis à l'élastique", recalageDe: mc.recalageDe || "mobilite-cheville",
        accessoires: [...copie(mc.accessoires), { type: "machine", pieces: [{ b: [7, 12, 7], p: [12, 6, 92] }, { b: [24, 2, 24], p: [12, 1, 92] }] },
          { type: "cable", de: [12, 9, 88], suit: ["chevilleG"], decal: [0, -4, 11], r: 1.2, couleur: 13650490 }] }); }
    // LOT 637 : élastique à la cheville gauche accroché à un piquet bas — adduction (piquet côté gauche), flexion de hanche (piquet derrière) ; rotation du buste assis à l'élastique (copie du lot 631, montant léger)
    { const BC = 13650490, PQ = (x, z) => ({ type: "machine", pieces: [{ b: [7, 14, 7], p: [x, 7, z] }, { b: [24, 2, 24], p: [x, 1, z] }] });
      for (const [src, id, nom, x, z] of [["adduction-hanche-debout", "adduction-hanche-debout-elastique", "Adduction de hanche debout à l'élastique", 62, 3], ["flexion-hanche-debout", "flexion-hanche-debout-elastique", "Flexion de hanche debout à l'élastique", 12, -58]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: [...copie(b.accessoires), PQ(x, z), { type: "cable", de: [x - Math.sign(x - 12) * 3, 10, z - Math.sign(z - 3) * 3], suit: ["chevilleG"], r: 1.2, couleur: BC }] }); }
      const rp = EXERCICES["rotation-buste-assis-poulie"];
      E("rotation-buste-assis-elastique", { ...copie(rp), nom: "Rotation du buste assis à l'élastique", recalageDe: "rotation-buste-assis-poulie",
        accessoires: [...copie(rp.accessoires).filter(a => a.type === "machine" && a.pieces.length === 4), { type: "machine", pieces: [{ b: [7, 120, 7], p: [-80, 60, 10] }, { b: [30, 2, 30], p: [-80, 1, 10] }] }, { type: "cable", de: [-76, 90, 10], main: "2", r: 1.2, couleur: BC }] }); }
    // LOT 638 : (étirement des ischios à l'élastique essayé puis écarté : l'élastique disparaît le long de la jambe) ; hyperextension inversée sur ballon à l'élastique (piquet au sol sous les pieds) ; rotation de hanche assise à l'élastique (piquet à gauche, à la cheville)
    { const BC = 13650490, PQ = (x, z, h = 14) => ({ type: "machine", pieces: [{ b: [7, h, 7], p: [x, h / 2, z] }, { b: [24, 2, 24], p: [x, 1, z] }] });
      const hb = EXERCICES["hyper-inverse-ballon"];
      E("hyper-inverse-ballon-elastique", { ...copie(hb), nom: "Hyperextension inversée sur swiss ball à l'élastique", recalageDe: hb.recalageDe || "hyper-inverse-ballon",
        accessoires: [...copie(hb.accessoires), PQ(0, -100, 8), { type: "cable", de: [0, 6, -98], suit: ["chevilleG", "chevilleD"], r: 1.2, couleur: BC }] });
      const rh = EXERCICES["rotation-hanche-assis"];
      E("rotation-hanche-assis-elastique", { ...copie(rh), nom: "Rotation de hanche assis à l'élastique", recalageDe: rh.recalageDe || "rotation-hanche-assis",
        accessoires: [...copie(rh.accessoires), PQ(58, 34), { type: "cable", de: [55, 10, 34], suit: ["chevilleG"], r: 1.2, couleur: BC }] }); }
    // LOT 639 : planche avec tirage d'un bras à l'élastique (bras droit seul, élastique accroché haut devant) ; direct du bras arrière à l'élastique (accroché derrière, à hauteur de poitrine)
    { const BC = 13650490, pl = EXERCICES["planche-lever-bras"], d = copie(pl);
      d.cles.forEach(k => { k.bras.G = copie(pl.cles[0].bras.G); }); delete d.clesFemme;
      E("planche-tirage-elastique", { ...d, nom: "Planche avec tirage d'un bras à l'élastique", recalageDe: "planche-tirage-elastique",
        accessoires: [...copie(pl.accessoires), { type: "machine", pieces: [{ b: [7, 80, 7], p: [-16, 40, 160] }, { b: [30, 2, 30], p: [-16, 1, 160] }] }, { type: "cable", de: [-16, 74, 156], main: "D", r: 1.1, couleur: BC }] });
      const bx = EXERCICES["boxe-direct"];
      E("boxe-direct-elastique", { ...copie(bx), nom: "Direct du bras arrière à l'élastique", recalageDe: bx.recalageDe || "boxe-direct",
        accessoires: [{ type: "machine", pieces: [{ b: [7, 160, 7], p: [-62, 80, -42] }, { b: [30, 2, 30], p: [-62, 1, -42] }] }, { type: "cable", de: [-58, 138, -38], main: "D", r: 1.1, couleur: BC }] }); }
    // LOT 640 : dips assistés à l'élastique (boucle attachée à l'avant des deux barres, genoux posés dedans) ; nordic curl assisté à l'élastique (accroché haut derrière, passé autour du buste)
    { const BC = 13650490, dp = EXERCICES["dips-barres"], nc = EXERCICES["nordic-curl"];
      E("dips-elastique", { ...copie(dp), nom: "Dips assistés à l'élastique", recalageDe: dp.recalageDe || "dips-barres", accessoires: [...copie(dp.accessoires),
        { type: "cable", de: [25, 112, 30], suit: ["genouG"], decal: [0, -5, 0], r: 1.4, couleur: BC }, { type: "cable", de: [-25, 112, 30], suit: ["genouD"], decal: [0, -5, 0], r: 1.4, couleur: BC }] });
      E("nordic-curl-elastique", { ...copie(nc), nom: "Nordic curl assisté à l'élastique", recalageDe: nc.recalageDe || "nordic-curl", accessoires: [...copie(nc.accessoires),
        { type: "machine", pieces: [{ b: [7, 130, 7], p: [0, 65, -75] }, { b: [30, 2, 30], p: [0, 1, -75] }] }, { type: "cable", de: [0, 124, -71], suit: ["thorax"], r: 1.4, couleur: BC }] }); }
    // LOT 641 : « hanging band technique » — kettlebells suspendues aux bouts de la barre par un élastique (barre olympique gardée)
    { const SUSP = { type: "machine", main: "2", pieces: [-1, 1].flatMap(c => [{ c: [0.7, 26], p: [c * 98, -13, 0], m: "cuir" }, { s: 8, p: [c * 98, -34, 0], m: "fonte" }, { b: [12, 2.4, 2.4], p: [c * 98, -24, 0], m: "fonte" }]) };
      for (const [src, id, nom] of [["squat-barre", "squat-barre-kettlebells-suspendues", "Squat à la barre, kettlebells suspendues par élastiques"], ["developpe-couche", "developpe-couche-kettlebells-suspendues", "Développé couché, kettlebells suspendues par élastiques"], ["developpe-militaire-barre", "developpe-militaire-kettlebells-suspendues", "Développé militaire, kettlebells suspendues par élastiques"]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: [...copie(b.accessoires), copie(SUSP)] }); } }
    // LOT 642 : rowing debout à la kettlebell (tenue à deux mains par l'anse) ; rotation du buste barre sur le dos, debout et assis (bras du squat barre, rotation du lot 630)
    { const KB2 = machine([{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }], { main: "2" });
      const rd = EXERCICES["rowing-debout"];
      E("rowing-debout-kettlebell", { ...copie(rd), nom: "Rowing debout à la kettlebell (tirage menton)", recalageDe: rd.recalageDe || "rowing-debout", accessoires: [KB2] });
      const sq = EXERCICES["squat-barre"].cles[0].bras;
      for (const [src, id, nom] of [["rotation-buste-debout", "rotation-buste-barre", "Rotation du buste debout, barre sur le dos"], ["chaise-rotation-buste", "chaise-rotation-buste-barre", "Rotation du buste assis, barre sur le dos"]]) {
        const b = EXERCICES[src], d = copie(b); d.cles.forEach(k => { k.bras = copie(sq); }); delete d.clesFemme; delete d.erreur;
        E(id, { ...d, nom, recalageDe: id, accessoires: [...copie(b.accessoires || []), { type: "barre-olympique", main: "2" }] }); } }
    // LOT 643 (relevé en V à l'haltère écarté : l'haltère traverse les tibias en haut) : mêmes mouvements avec haltères dans les mains (un haltère tenu à deux mains quand main "2") ; doigts refermés sur la poignée
    { const PR = { doigts: 88, phal: 95, pouce: 80 };
      for (const [src, id, nom, mains] of [["superman", "superman-halteres", "Superman avec haltères", ["G", "D"]],
        ["y-sol", "y-sol-halteres", "Élévations en Y à plat ventre avec haltères", ["G", "D"]], ["wty-plat-ventre", "wty-plat-ventre-halteres", "W, T, Y à plat ventre avec haltères", ["G", "D"]],
        ["cercles-bras", "cercles-bras-halteres", "Cercles de bras avec haltères", ["G", "D"]], ["presse-paumes", "svend-press-haltere", "Svend press (haltère serré entre les paumes)", ["2"]]]) {
        const b = EXERCICES[src], d = copie(b);
        const prise = k => { for (const c of ["G", "D"]) if (k.bras?.[c]) Object.assign(k.bras[c], PR); };
        d.cles.forEach(prise); if (d.clesFemme) d.clesFemme.forEach(prise); if (d.erreur?.cles) d.erreur.cles.forEach(prise);
        E(id, { ...d, nom, recalageDe: id, accessoires: [...copie(b.accessoires || []), ...mains.map(main => ({ type: "haltere", main }))] }); } }
    // LOT 644 : barre remplacée par deux haltères posés sur les épaules (mêmes bras) — good morning debout et assis (front squat écarté : l'haltère traverse la tête de 3 cm)
    { for (const [src, id, nom] of [["good-morning", "good-morning-halteres", "Good morning aux haltères (sur les épaules)"], ["good-morning-assis", "good-morning-assis-halteres", "Good morning assis aux haltères"]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: id, accessoires: [...copie(b.accessoires).filter(a => a.type !== "barre-olympique"), { type: "haltere", main: "G" }, { type: "haltere", main: "D" }] }); } }
    // LOT 645 : planche latérale avec haltère dans la main du dessus ; dips entre deux chaises avec un haltère posé sur les cuisses
    { const pl = EXERCICES["planche-laterale"], d = copie(pl), PR = { doigts: 88, phal: 95, pouce: 80 };
      for (const k of [...d.cles, ...(d.clesFemme || []), ...(d.erreur?.cles || [])]) Object.assign(k.bras.D, PR);
      E("planche-laterale-haltere", { ...d, nom: "Planche latérale, haltère tendu vers le haut", camera: { ...copie(pl.camera || {}), dist: ((pl.camera && pl.camera.dist) || 470) + 60 }, recalageDe: pl.recalageDe || "planche-laterale", accessoires: [...copie(pl.accessoires), { type: "haltere", main: "D" }] });
      const dc = EXERCICES["dips-chaises"];
      E("dips-chaises-haltere", { ...copie(dc), nom: "Dips entre deux chaises, haltère sur les cuisses", recalageDe: dc.recalageDe || "dips-chaises", accessoires: [...copie(dc.accessoires),
        { type: "machine", pieces: [{ c: [1.6, 14], r: [0, 0, 90], m: "acier" }, { c: [5.5, 4], r: [0, 0, 90], p: [9, 0, 0], m: "fonte" }, { c: [5.5, 4], r: [0, 0, 90], p: [-9, 0, 0], m: "fonte" }],
          suit: ["genouG", "genouD", "genouG", "genouD", "bassin"], decal: [0, 11, 0] }] }); }
    // LOT 646 : sit-up au banc décliné avec un haltère sur la poitrine (bras croisés et haltère du sit-up haltère)
    { const sd = EXERCICES["sit-up-decline"], sh = EXERCICES["sit-up-haltere"], d = copie(sd), br = sh.cles[0].bras;
      for (const k of [...d.cles, ...(d.erreur?.cles || [])]) k.bras = copie(br); delete d.clesFemme;
      E("sit-up-decline-haltere", { ...d, nom: "Sit-up au banc décliné avec un haltère sur la poitrine", recalageDe: "sit-up-decline-haltere", accessoires: [...copie(sd.accessoires), copie(sh.accessoires[1])] }); }
    // LOT 647 (burpee aux haltères écarté : haltères dans les cuisses debout, corps qui flotte au sol) : fente arrière avec un haltère dans chaque main (doigts refermés)
    { const PR = { doigts: 88, phal: 95, pouce: 80 };
      for (const [src, id, nom] of [["fente-arriere", "fente-arriere-halteres", "Fente arrière aux haltères"]]) {
        const b = EXERCICES[src], d = copie(b);
        for (const k of [...d.cles, ...(d.clesFemme || []), ...(d.erreur?.cles || [])]) for (const c of ["G", "D"]) if (k.bras?.[c]) Object.assign(k.bras[c], PR);
        E(id, { ...d, nom, recalageDe: id, accessoires: [...copie(b.accessoires || []), { type: "haltere", main: "G" }, { type: "haltere", main: "D" }] }); } }
    // LOT 648 : good morning aux kettlebells (une dans chaque main, sur les épaules) ; sit-up avec une kettlebell contre la poitrine
    { const KBP = [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }];
      const gm = EXERCICES["good-morning-halteres"];
      E("good-morning-kettlebells", { ...copie(gm), nom: "Good morning aux kettlebells (sur les épaules)", recalageDe: "good-morning-halteres", accessoires: [machine(copie(KBP), { main: "G" }), machine(copie(KBP), { main: "D" })] });
      const su = EXERCICES["sit-up-haltere"], hp = su.accessoires[1];
      E("sit-up-kettlebell", { ...copie(su), nom: "Sit-up avec une kettlebell contre la poitrine", recalageDe: su.recalageDe || "sit-up-haltere", accessoires: [copie(su.accessoires[0]),
        { ...copie(hp), pieces: [{ s: 8, p: [0, -4, 0], m: "fonte" }, { b: [2.4, 2.4, 12], p: [0, 6, 0], m: "fonte" }] }] }); }
    // LOT 649 : marches chargées et fente front rack avec kettlebells (mêmes mouvements, haltères ou barre remplacés)
    { const KBP = [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }];
      for (const [src, id, nom, mains] of [["marche-bras-tete", "marche-bras-tete-kettlebells", "Marche kettlebells tendues au-dessus de la tête", ["G", "D"]], ["marche-valise", "marche-valise-kettlebell", "Marche valise à la kettlebell (d'un côté)", ["G"]],
        ["marche-un-bras-tete", "marche-un-bras-tete-kettlebell", "Marche une kettlebell tendue au-dessus de la tête", ["G"]], ["fente-avant-front", "fente-avant-front-kettlebells", "Fente avant, kettlebells en position rack", ["G", "D"]]]) {
        const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: mains.map(main => machine(copie(KBP), { main })) }); } }
    // LOT 650 : fente croisée goblet à la kettlebell ; dead bug lesté (kettlebell tenue bras tendus vers le plafond, mains rapprochées, seules les jambes bougent)
    { const KBP = [{ s: 8, p: [0, -12, 0], m: "fonte" }, { b: [14, 2.4, 2.4], p: [0, 0, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [6, -4, 0], m: "fonte" }, { b: [2.4, 6, 2.4], p: [-6, -4, 0], m: "fonte" }];
      const fc = EXERCICES["fente-croisee-goblet"];
      E("fente-croisee-goblet-kettlebell", { ...copie(fc), nom: "Fente croisée goblet, kettlebell", recalageDe: fc.recalageDe || "fente-croisee-goblet", accessoires: [machine(copie(KBP), { main: "2" })] });
      const db = EXERCICES["dead-bug"], d = copie(db), haut = c => ({ fk: { flex: 90, abd: -9 }, coude: 3, doigts: 88, phal: 95, pouce: 80 });
      for (const k of [...d.cles, ...(d.erreur?.cles || [])]) { k.bras.G = haut(); k.bras.D = haut(); } delete d.clesFemme;
      E("dead-bug-kettlebell", { ...d, nom: "Dead bug lesté (kettlebell tenue bras tendus)", recalageDe: db.recalageDe || "dead-bug", accessoires: [...copie(db.accessoires), machine(copie(KBP), { main: "2" })] }); }
    // LOT 651 : pompe mains sur deux kettlebells posées au sol — la pompe bascule autour des orteils (méthode du lot 616) pour monter les mains de 17 cm, sur les anses
    { const po = EXERCICES["pompe"], a = -8, P0 = [0, 0, -82];
      const rx = v => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
      const tp = q => { const r = rx([q[0] - P0[0], q[1] - P0[1], q[2] - P0[2]]); return [r[0] + P0[0], r[1] + P0[1], r[2] + P0[2]]; };
      const f = l => l && l.map(k => { const n = copie(k); n.racine.p = tp(n.racine.p); n.racine.r = [n.racine.r[0] + a, n.racine.r[1] || 0, n.racine.r[2] || 0];
        for (const m of [n.bras.G, n.bras.D, n.jambes.G, n.jambes.D]) if (m.ik) { m.ik = tp(m.ik); if (m.pole) m.pole = rx(m.pole); } return n; });
      const cles = f(po.cles), g = cles[0].bras.G.ik, d = cles[0].bras.D.ik;
      const KBs = (x, z) => [{ s: 8, p: [x, 8, z], m: "fonte" }, { b: [2.4, 2.4, 13], p: [x, g[1] - 3.5, z], m: "fonte" }, { b: [2.4, g[1] - 13, 2.4], p: [x, (g[1] - 3.5 + 12) / 2, z + 5.5], m: "fonte" }, { b: [2.4, g[1] - 13, 2.4], p: [x, (g[1] - 3.5 + 12) / 2, z - 5.5], m: "fonte" }];
      E("pompe-kettlebells", { ...copie(po), nom: "Pompe mains sur kettlebells", recalageDe: "pompe-kettlebells", cles, clesFemme: f(po.clesFemme), erreur: po.erreur && { ...copie(po.erreur), cles: f(po.erreur.cles), clesFemme: f(po.erreur.clesFemme) },
        accessoires: [copie(po.accessoires[0]), { type: "machine", pieces: [...KBs(g[0], g[2]), ...KBs(d[0], d[2])] }] }); }
    // LOT 652 : versions à la poulie basse — curls au pupitre (barre courte, un bras, prise inversée) et curl incliné (deux câbles), poulie posée au sol devant ;
    //           leg curls allongé et debout : l'élastique devient un câble acier et le piquet une poulie
    { const POIDS = a => ["haltere", "barre-olympique", "barre-ez"].includes(a.type) || (a.type === "machine" && a.main);
      const BARRE = { type: "machine", pieces: [{ c: [1.4, 40], r: [0, 0, 90], m: "acier" }], main: "2" };
      const vers = (src, id, nom, z, mains) => { const b = EXERCICES[src]; E(id, { ...copie(b), nom, recalageDe: b.recalageDe || src, accessoires: [...copie(b.accessoires).filter(a => !POIDS(a)),
        { type: "poulie", h: 18, p0: [0, 0, z] }, ...mains.map(main => ({ type: "cable", de: [0, 18, z - 4], main, r: 0.9, poignee: main === "2" ? 0 : 10 })), ...(mains[0] === "2" ? [copie(BARRE)] : [])] }); };
      vers("curl-pupitre-barre", "curl-pupitre-poulie", "Curl au pupitre à la poulie basse", 95, ["2"]);
      vers("curl-pupitre-inverse", "curl-pupitre-inverse-poulie", "Curl au pupitre prise inversée à la poulie basse", 95, ["2"]);
      vers("curl-pupitre-un-bras", "curl-pupitre-un-bras-poulie", "Curl au pupitre à un bras à la poulie basse", 95, ["G"]);
      { const ci = EXERCICES["curl-incline"];   // deux poulies écartées : un câble central traversait les cuisses
        E("curl-incline-poulie", { ...copie(ci), nom: "Curl incliné à la poulie basse (deux câbles)", recalageDe: ci.recalageDe || "curl-incline", accessoires: [...copie(ci.accessoires).filter(a => !POIDS(a)),
          ...[["G", 50], ["D", -50]].flatMap(([main, x]) => [{ type: "poulie", h: 18, p0: [x, 0, 140] }, { type: "cable", de: [x, 18, 136], main, r: 0.9, poignee: 10 }])] }); }
      for (const [src, id, nom] of [["leg-curl-allonge-elastique", "leg-curl-allonge-poulie", "Leg curl allongé à la poulie basse"], ["leg-curl-debout-elastique", "leg-curl-debout-poulie", "Leg curl debout à la poulie basse (une jambe)"]]) {
        const b = EXERCICES[src], acc = copie(b.accessoires), c = acc.find(a => a.type === "cable"), post = acc.findIndex(a => a.type === "machine" && a.pieces.length === 2);
        delete c.couleur; c.r = 0.9; acc[post] = { type: "poulie", h: 18, p0: [c.de[0], 0, c.de[2] + (c.de[2] > 0 ? 4 : -4)] }; c.de = [c.de[0], 18, c.de[2]];
        E(id, { ...copie(b), nom, recalageDe: b.recalageDe, accessoires: acc }); } }
    // LOT 653 (contrôle 2D/3D, abdos 1-4) : anims refaites d'après la vidéo de référence
    { const c0 = EXERCICES["ciseaux-allonge"].cles[0], MAT = [{ type: "tapis", p0: [0, 0, 0] }];
      const T = bras2({ fk: { flex: 0, abd: 86 }, coude: 4 }), TETE = bras2({ fk: { flex: 8, abd: 85, rot: 85 }, coude: 152, doigts: 30 });
      const J = (flex, abd = 4, genou = 2) => ({ fk: { flex, abd }, genou, cheville: 25 });   // abd : + = vers l'extérieur, des deux côtés
      const K = (t, g, d, bras = c0.bras, colonne = c0.colonne) => ({ t, racine: { p: [0, 8.7, 0], r: [-90, 0, 0] }, colonne: copie(colonne), bras: copie(bras), jambes: { G: g, D: d } });
      const BASE = { vue: "3/4", camera: { cible: [0, 30, 15], dist: 380, el: 30 }, ombre: [0, 0, 120, 200], accessoires: MAT, affiche: 0.25 };
      // jambes hautes : l'abduction devient une torsion quand la hanche est à 90°, donc pieds posés en IK
      const V = (t, x, yG, yD, zG, zD) => K(t, { ik: [x, yG, zG], pole: [0.2, 0.2, -1], cheville: 0 }, { ik: [-x, yD, zD], pole: [-0.2, 0.2, -1], cheville: 0 }, T);
      // ciseaux jambes à la verticale, bras en croix — les jambes s'ouvrent en V puis se croisent, dessus alterné (4880)
      E("ciseaux-jambes-verticales", { ...BASE, nom: "Ciseaux jambes à la verticale (bras en croix)", duree: 2, reps: 12, recalageDe: "ciseaux-jambes-verticales",
        muscles: { p: ["abdominaux", "adducteurs"], s: ["flechisseurs", "abducteurs"] },
        tempo: [[0, "Jambes tendues à la verticale, ouvertes en V"], [0.25, "Croiser, jambe gauche devant"], [0.5, "Ouvrir"], [0.75, "Croiser, jambe droite devant"]],
        vue: "face", cles: [V(0, 58, 72, 72, 4, 4), V(0.25, -9, 90, 90, -10, 12), V(0.5, 58, 72, 72, 4, 4), V(0.75, -9, 90, 90, 12, -10)] });
      // ciseaux jambes levées à 50°, bras le long du corps — ouvrir puis croiser (2892)
      E("ciseaux-jambes-levees", { ...BASE, nom: "Ciseaux jambes levées (débutant)", duree: 1.8, reps: 12, recalageDe: "ciseaux-jambes-levees",
        muscles: { p: ["abdominaux", "flechisseurs"], s: ["adducteurs", "quadriceps"] },
        tempo: [[0, "Jambes tendues levées, ouvrir"], [0.25, "Croiser, gauche dessus"], [0.5, "Ouvrir"], [0.75, "Croiser, droite dessus"]],
        cles: [K(0, J(50, 24), J(50, 24)), K(0.25, J(54, -9), J(46, -9)), K(0.5, J(50, 24), J(50, 24)), K(0.75, J(46, -9), J(54, -9))] });
      // crunch mains derrière la tête, une jambe à la verticale et l'autre près du sol, inversées en ciseaux (0621)
      const CR = col(8, 30, 12);
      E("crunch-ciseaux-alternes", { ...BASE, vue: "profil", camera: { cible: [0, 35, 10], dist: 380, el: 10 }, nom: "Crunch ciseaux (une jambe à la verticale)", duree: 2.4, reps: 12, recalageDe: "crunch-ciseaux-alternes",
        muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques"] },
        tempo: [[0, "Épaules décollées, mains derrière la tête"], [0.1, "Jambe gauche à la verticale, droite près du sol"], [0.5, "Inverser en ciseaux"]],
        cles: [K(0, J(86), J(10), TETE, CR), K(0.38, J(86), J(10), TETE, CR), K(0.5, J(10), J(86), TETE, CR), K(0.88, J(10), J(86), TETE, CR)] });
      // Pilates « single straight leg stretch » — même ciseaux enroulé, les deux mains tiennent la jambe haute (4310)
      const TIENT = s => ({ G: { fk: { flex: 78, abd: s > 0 ? 6 : -14 }, coude: 30 }, D: { fk: { flex: 78, abd: s > 0 ? -14 : 6 }, coude: 30 } });
      E("etirement-jambe-tendue", { ...BASE, vue: "profil", camera: { cible: [0, 35, 10], dist: 380, el: 10 }, nom: "Ciseaux Pilates jambe tendue tenue (single straight leg stretch)", duree: 2.4, reps: 10, recalageDe: "etirement-jambe-tendue",
        muscles: { p: ["abdominaux", "ischios"], s: ["flechisseurs"] },
        tempo: [[0, "Tête et épaules décollées, jambe gauche tenue à la verticale"], [0.2, "Tirer deux fois vers soi"], [0.5, "Changer de jambe en ciseaux"]],
        cles: [K(0, J(84), J(8), TIENT(1), CR), K(0.2, J(94), J(8), TIENT(1), CR), K(0.4, J(84), J(8), TIENT(1), CR), K(0.5, J(8), J(84), TIENT(-1), CR), K(0.7, J(8), J(94), TIENT(-1), CR), K(0.9, J(8), J(84), TIENT(-1), CR)] });
      // essuie-glace jambes tendues : le bassin roule, les épaules restent au sol (3268)
      // tour -b : bassin roulé de b° vers la droite (x négatif) ; phi = angle des jambes avec la verticale
      { const R = (t, b, phi) => { const p = d => [-84 * sin(phi) + d * cos(b), 12 + 76 * cos(phi) + d * sin(b), 6], L = d => ({ ik: p(d), pole: [0, 0.1, -1], cheville: 0 });
          const k = K(t, L(6), L(-6), T, col(0, 0, 8, b)); k.racine = { p: [0, 8.7 + Math.abs(b) / 10, 0], r: [-90, 0, 0], tour: -b }; return k; };
        E("essuie-glace-jambes-tendues", { ...BASE, vue: "face", nom: "Essuie-glace jambes tendues", duree: 5, reps: 8, recalageDe: "essuie-glace-jambes-tendues",
          muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] },
          tempo: [[0, "Jambes serrées à la verticale, bras en croix"], [0.1, "Descendre les jambes d'un côté, épaules au sol"], [0.35, "Remonter au centre"], [0.6, "Descendre de l'autre côté"]],
          cles: [R(0, 0, 0), R(0.25, 55, 74), R(0.5, 0, 0), R(0.75, -55, -74)] }); }
      // V au sol : bras et jambes tendus près du sol, puis mains vers les pieds, jambes croisées en haut (9024)
      { const B = f => bras2({ fk: { flex: f, abd: 4 }, coude: 4 }), bas = t => K(t, J(10), J(10), B(160), col(2, 14, 6)), haut = t => K(t, J(94, -4), J(86, -4), B(100), col(12, 36, 12));
        E("crunch-v-ciseaux", { ...BASE, vue: "profil", camera: { cible: [0, 35, 5], dist: 420, el: 10 }, nom: "Crunch en V, jambes croisées", duree: 3.5, reps: 12, affiche: 0.45, recalageDe: "crunch-v-ciseaux",
          muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques"] },
          tempo: [[0, "Bras derrière la tête, jambes tendues près du sol"], [0.4, "Mains vers les pieds, jambes à la verticale"], [0.5, "Redescendre sans poser"]],
          cles: [bas(0), haut(0.4), haut(0.5), bas(0.95)] }); }
      // les deux jambes serrées dessinent un huit près du sol (4987)
      E("huit-jambes-allonge", { ...BASE, vue: "face", nom: "Huit avec les deux jambes, allongé", duree: 5, reps: 8, recalageDe: "huit-jambes-allonge",
        muscles: { p: ["abdominaux", "flechisseurs"], s: ["obliques"] },
        tempo: [[0, "Jambes serrées décollées, dessiner un huit avec les pieds"], [0.5, "Autre boucle du huit, bas du dos au sol"]],
        cles: [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const x = 23 * sin(i * 45), f = 26 + 11 * sin(i * 90); return K(i / 8, J(f, x), J(f, -x)); }) });
      // étoile : bras et jambes écartés au sol, main opposée vers le pied levé, en alternance (2889, 3813)
      { const OB = { fk: { flex: 0, abd: 140 }, coude: 4 }, OJ = J(3, 24), HB = { fk: { flex: 122, abd: -10 }, coude: 4 }, HJ = J(90, 0), O2 = bras2(OB);
        const ouvre = t => K(t, OJ, OJ, O2, col(0, 0, 0)), g = t => K(t, HJ, OJ, { G: OB, D: HB }, col(8, 30, 14, 26)), d = t => K(t, OJ, HJ, { G: HB, D: OB }, col(8, 30, 14, -26));
        E("crunch-etoile", { ...BASE, nom: "Crunch étoile (main vers le pied opposé)", duree: 5, reps: 8, recalageDe: "crunch-etoile",
          muscles: { p: ["abdominaux", "obliques"], s: ["flechisseurs"] },
          tempo: [[0, "En étoile, bras et jambes écartés"], [0.15, "Main droite vers le pied gauche"], [0.35, "Revenir en étoile"], [0.65, "Main gauche vers le pied droit"]],
          cles: [ouvre(0), g(0.22), g(0.3), ouvre(0.5), d(0.72), d(0.8)] }); }
      // grenouille : plantes de pieds jointes, genoux ouverts ramenés vers les coudes (2429)
      { const F = (y, z) => jambes2({ ik: [5, y, z], pole: [1, 0.6, 0], cheville: 0 }), bas = t => ({ ...K(t, null, null, TETE, col(2, 12, 8)), jambes: F(10, 44) }), haut = t => ({ ...K(t, null, null, TETE, col(14, 38, 14)), jambes: F(38, 28) });
        E("crunch-grenouille", { ...BASE, nom: "Crunch grenouille", duree: 3, reps: 12, affiche: 0.45, recalageDe: "crunch-grenouille",
          muscles: { p: ["abdominaux"], s: ["obliques", "flechisseurs"] },
          tempo: [[0, "Plantes de pieds jointes, genoux ouverts"], [0.4, "Enrouler le buste, genoux vers les coudes"], [0.5, "Redescendre"]],
          cles: [bas(0), haut(0.4), haut(0.5), bas(0.95)] }); }
      for (const [id, dy] of [["crunch-ciseaux-alternes", 2.6], ["etirement-jambe-tendue", 2.6], ["crunch-v-ciseaux", 2.6], ["crunch-etoile", 2.6]]) {   // bassin féminin plus bas sous les jambes basses
        const e = EXERCICES[id]; e.clesFemme = copie(e.cles); for (const k of e.clesFemme) k.racine.p[1] += dy; }
      // jambes à la verticale, le bassin se décolle (0723), avec une rotation d'un côté puis de l'autre (0724)
      { const c = EXERCICES["chandelle"].cles, bas = t => { const k = { ...copie(c[1]), t }; k.racine.tour = 0; return k; }, haut = (t, a = 0) => { const k = { ...copie(c[2]), t }; k.racine.r = [-106, 0, 0]; k.racine.tour = a; k.racine.p[1] = 20;
          k.colonne = col(0, 0, 18, -a); k.bras = bras2({ fk: { flex: -16, abd: 18 }, coude: 0 }); k.jambes = jambes2({ fk: { flex: 76, abd: 2 }, genou: 2, cheville: -20 }); return k; };
        const C = { ...BASE, vue: "profil", camera: { cible: [0, 45, 0], dist: 420, el: 10 }, muscles: { p: ["abdominaux"], s: ["obliques", "flechisseurs"] } };
        E("releve-bassin-jambes-verticales", { ...C, nom: "Relevé de bassin, jambes à la verticale", duree: 3, reps: 12, affiche: 0.45, recalageDe: "releve-bassin-jambes-verticales",
          tempo: [[0, "Jambes tendues vers le plafond, bras au sol"], [0.4, "Décoller le bassin, pieds vers le plafond"], [0.5, "Redescendre lentement"]], cles: [bas(0), haut(0.4), haut(0.5), bas(0.95)] });
        E("releve-bassin-rotation", { ...C, vue: "3/4", nom: "Relevé de bassin avec rotation, jambes à la verticale", duree: 5, reps: 8, affiche: 0.25, recalageDe: "releve-bassin-rotation",
          tempo: [[0, "Jambes tendues vers le plafond"], [0.2, "Décoller et tourner le bassin d'un côté"], [0.5, "Redescendre, puis l'autre côté"]], cles: [bas(0), haut(0.22, 28), haut(0.28, 28), bas(0.5), haut(0.72, -28), haut(0.78, -28)] });
        // ciseaux en appui sur les épaules, mains sous le bassin (2862)
        const S = (t, g, d) => { const k = { ...copie(c[7]), t }; k.jambes = { G: { fk: { flex: g, abd: 2 }, genou: 2, cheville: -30 }, D: { fk: { flex: d, abd: 2 }, genou: 2, cheville: -30 } }; return k; };
        E("ciseaux-chandelle", { ...BASE, vue: "profil", camera: { cible: [0, 70, -30], dist: 560, el: 8 }, nom: "Ciseaux en appui sur les épaules", duree: 4, reps: 10, affiche: 0, recalageDe: "ciseaux-chandelle", accessoires: copie(EXERCICES["chandelle"].accessoires),
          muscles: { p: ["abdominaux", "flechisseurs"], s: ["fessiers", "ischios"] }, tempo: [[0, "Mains sous le bassin, une jambe vers la tête, l'autre vers l'avant"], [0.5, "Changer de jambe en ciseaux"]],
          cles: [S(0, 62, -22), S(0.4, 62, -22), S(0.5, -22, 62), S(0.9, -22, 62)] }); }
      // battements à plat ventre, hanches au bord d'un banc (1179, 4768)
      { const b = EXERCICES["battements-ventre"], e = copie(b); delete e.clesFemme;
        e.cles.forEach((k, i) => { k.racine.p = [0, 62, 0]; k.bras = bras2({ ik: [19, 49, 66], pole: [1, 0.1, -0.6], doigts: 50 }); const a = [0, 1, 0, -1, 0][i]; k.colonne = col(-2, -4, -10);
          k.jambes = { G: { fk: { flex: 4 - 22 * a, abd: 4 }, genou: 4, cheville: -40 }, D: { fk: { flex: 4 + 22 * a, abd: 4 }, genou: 4, cheville: -40 } }; });
        E("battements-ventre-banc", { ...e, nom: "Battements de jambes, à plat ventre sur un banc", recalageDe: "battements-ventre-banc", camera: { cible: [0, 55, 0], dist: 440, el: 10 }, accessoires: [{ type: "banc", l: 110, p0: [0, 0, 47] }] }); }
      // groupe C au sol : swiss ball (r 22) tenu entre les jambes, mains derrière la tête
      { const BALLON = (d, r = 22) => ({ type: "machine", pieces: [{ s: r, m: "cuir" }], suit: ["chevilleG", "chevilleD", "genouG", "genouD"], decal: d });
        const I = (x, y, z) => ({ ik: [x, y, z], pole: [0.5, 1, -0.6], cheville: 5 }), M = j => jambes2(j);
        const X = (id, nom, j0, j1, c1, decal, tempo) => { const bas = t => ({ ...K(t, null, null, TETE, col(0, 4, 8)), jambes: M(j0) }), haut = t => ({ ...K(t, null, null, TETE, c1), jambes: M(j1) });
          E(id, { ...BASE, vue: "profil", camera: { cible: [0, 45, 10], dist: 400, el: 12 }, nom, duree: 3, reps: 12, affiche: 0.45, recalageDe: id, accessoires: [...MAT, BALLON(decal)],
            muscles: { p: ["abdominaux"], s: ["flechisseurs", "adducteurs"] }, tempo, cles: [bas(0), haut(0.4), haut(0.5), bas(0.95)] }); };
        X("crunch-ballon-entre-jambes", "Crunch, swiss ball tenu entre les jambes", I(27, 53, 44), I(27, 53, 44), col(8, 32, 12), [0, 8, 0], [[0, "Cuisses à la verticale, ballon serré"], [0.4, "Enrouler le haut du dos"], [0.5, "Redescendre"]]);   // 0831
        X("crunch-grenouille-ballon", "Crunch grenouille avec swiss ball", I(27, 46, 54), I(27, 78, 4), col(14, 38, 14), [0, 8, 4], [[0, "Ballon posé entre les jambes"], [0.4, "Ramener genoux et ballon vers la poitrine"], [0.5, "Redescendre"]]);   // 2469
        X("crunch-extension-ballon", "Crunch jambes tendues avec swiss ball", I(27, 50, 46), I(26, 86, 14), col(8, 34, 12), [0, 10, 2], [[0, "Genoux pliés, ballon serré"], [0.4, "Tendre les jambes vers le plafond en enroulant"], [0.5, "Redescendre"]]);   // 3606
        // mollets posés sur le ballon (0269)
        { const S = jambes2({ ik: [12, 53, 40], pole: [0.1, 1, -0.5], cheville: -10 }), k = (t, c) => ({ ...K(t, null, null, TETE, c), jambes: S });
          E("crunch-mollets-ballon", { ...BASE, vue: "profil", camera: { cible: [0, 35, 10], dist: 400, el: 10 }, nom: "Crunch, mollets sur le swiss ball", duree: 3, reps: 15, affiche: 0.45, recalageDe: "crunch-mollets-ballon",
            accessoires: [...MAT, { type: "machine", pieces: [{ s: 23, p: [0, 23, 37], m: "cuir" }] }], muscles: { p: ["abdominaux"], s: ["obliques"] },
            tempo: [[0, "Mollets sur le ballon, mains derrière la tête"], [0.4, "Enrouler le haut du dos"], [0.5, "Redescendre"]],
            cles: [k(0, col(0, 2, 8)), k(0.4, col(8, 32, 12)), k(0.5, col(8, 32, 12)), k(0.95, col(0, 2, 8))] }); } }
    }
    { const tr = (b, f) => { const d = copie(b); for (const l of [d.cles, d.clesFemme, d.erreur?.cles, d.erreur?.clesFemme]) if (l) l.forEach(f); return d; };
      const HAUTE = { cible: [0, 42, -8], dist: 380, el: 10 };
      const fl = k => k.colonne.lomb.flex + k.colonne.thorax.flex;
      const VERT = (k, F) => bras2({ fk: { flex: F + fl(k), abd: -9 }, coude: 3, ...PRISE });   // bras tendus à la verticale quel que soit l'enroulement
      const TAPIS = { type: "tapis", p0: [0, 0, 0] }, H2 = { type: "haltere", main: "2" };
      const DISQ2 = { type: "machine", main: "2", pieces: [{ c: [12, 2.5], m: "fonte" }, { c: [2.5, 3.5], m: "cadre" }] };
      const BOUT = { type: "machine", main: "2", pieces: [{ c: [6, 24], r: [90, 0, 0], m: "fonte" }, { c: [2.4, 8], r: [90, 0, 0], p: [0, 0, -15], m: "fonte" }] };
      // crunch, haltère tenu à deux mains bras tendus vers le plafond (4248, 6144)
      E("crunch-haltere-bras-verticaux", { ...tr(EXERCICES["crunch"], k => { k.bras = VERT(k, 92); }), nom: "Crunch haltère tenu bras tendus vers le plafond", recalageDe: "pont-fessier", camera: HAUTE, accessoires: [TAPIS, H2] });
      // même crunch, bouteille lestée tenue bras tendus (6052)
      E("crunch-bouteille-bras-verticaux", { ...copie(EXERCICES["crunch-haltere-bras-verticaux"]), nom: "Crunch bouteille lestée tenue bras tendus", accessoires: [TAPIS, BOUT] });
      // crunch genoux levés (cuisses verticales), disque tenu bras tendus au-dessus de la poitrine (0832)
      { const b = EXERCICES["crunch-genoux-leves"];
        E("crunch-disque-genoux-leves", { ...tr(b, k => { k.bras = VERT(k, 92); }), nom: "Crunch genoux levés, disque tenu bras tendus", recalageDe: b.recalageDe || "crunch-genoux-leves", accessoires: [TAPIS, DISQ2] }); }
      // crunch jambes tendues à la verticale, haltère tenu bras tendus vers les pieds (4624)
      { const b = EXERCICES["crunch-jambes-verticales"];
        E("crunch-haltere-jambes-verticales", { ...tr(b, k => { k.bras = VERT(k, 92 - fl(k) * 0.7); }), nom: "Crunch jambes verticales, haltère tenu bras tendus", recalageDe: b.recalageDe || "crunch-jambes-verticales", accessoires: [TAPIS, H2] }); }
      E("crunch-disque-jambes-verticales", { ...copie(EXERCICES["crunch-haltere-jambes-verticales"]), nom: "Crunch jambes verticales, disque tenu bras tendus", accessoires: [TAPIS, DISQ2] });   // 4101
      // jambes contre un mur, mains derrière la tête (7414)
      { const b = EXERCICES["crunch-jambes-verticales"];
        E("crunch-jambes-mur", { ...tr(b, k => { k.bras = bras2({ fk: { flex: 8, abd: 85, rot: 85 }, coude: 152, doigts: 30 }); }), nom: "Crunch, jambes contre un mur", recalageDe: "crunch-jambes-verticales",
          accessoires: [TAPIS, { type: "machine", pieces: [{ b: [110, 130, 4], p: [0, 65, 21], m: "cadre" }] }] }); }
      // haltère bras tendus derrière la tête, qui remonte en arc jusqu'à la verticale en enroulant (10873, 10879)
      { const b = EXERCICES["crunch-bras-tendus"];
        E("crunch-haltere-arc", { ...tr(b, k => { const u = Math.min(1, k.colonne.thorax.flex / 32); k.bras = bras2({ fk: { flex: 165 * (1 - u) + (112 + fl(k)) * u, abd: -9 }, coude: 3, ...PRISE }); }),
          nom: "Crunch haltère : des bras tendus derrière la tête jusqu'à la verticale", recalageDe: b.recalageDe || "crunch-bras-tendus", camera: { ...HAUTE, cible: [0, 35, -18], dist: 420 }, accessoires: [TAPIS, H2] }); }
      // crunch lesté au sol, mollets posés sur un banc (hanches et genoux à 90°), disque contre la poitrine (3282)
      { const b = EXERCICES["crunch-disque"], J = jambes2({ ik: [12, 52, 64], pole: [0, 1, 0.2], pied: PIED_PLAT(0) });
        E("crunch-mollets-banc-disque", { ...tr(b, k => { k.jambes = copie(J); }), nom: "Crunch lesté, mollets sur un banc", recalageDe: "crunch-mollets-banc-disque",
          accessoires: [...copie(b.accessoires), { type: "banc", ry: 90, p0: [0, 0, 56] }] });
        E("crunch-mollets-banc", { ...tr(EXERCICES["crunch-mollets-banc-disque"], k => { k.bras = bras2({ fk: { flex: 8, abd: 85, rot: 85 }, coude: 152, doigts: 30 }); }), nom: "Crunch, mollets sur un banc", recalageDe: "crunch-mollets-banc-disque", accessoires: [TAPIS, { type: "banc", ry: 90, p0: [0, 0, 56] }] }); }
      // crunch allongé sur un banc plat, pieds sur le banc, charge tenue derrière la tête coudes ouverts (1250)
      { const b = EXERCICES["crunch"], DY = 47, NQ = bras2({ fk: { flex: 150, abd: 70, rot: 85 }, coude: 150, ...PRISE });
        E("crunch-banc-charge-nuque", { ...tr(b, k => { k.racine.p[1] += DY; k.bras = copie(NQ); for (const c of ["G", "D"]) { const j = k.jambes[c]; j.ik = [Math.sign(j.ik[0]) * 10, j.ik[1] + DY, j.ik[2]]; } }),
          nom: "Crunch lesté sur banc plat, charge derrière la tête", recalageDe: "crunch-banc-charge-nuque", camera: { cible: [0, 70, 5], dist: 340, el: 10 },
          accessoires: [{ type: "banc", l: 150, p0: [0, 0, -12] }, copie(DISQ2)] }); }
      // swiss ball, dos en appui : disque bras tendus (0840), haltère contre la poitrine et grande amplitude (3332)
      { const b = EXERCICES["crunch-ballon"], HP = copie(EXERCICES["crunch-haltere"].accessoires[1]), POI = EXERCICES["crunch-haltere"].cles[0].bras;
        E("crunch-ballon-disque", { ...tr(b, k => { k.bras = VERT(k, 100); }), nom: "Crunch sur swiss ball, disque tenu bras tendus", recalageDe: "crunch-ballon", camera: { cible: [0, 68, -8], dist: 440, el: 8 }, accessoires: [...copie(b.accessoires), copie(DISQ2)] });
        E("crunch-ballon-medecine", { ...tr(b, k => { k.bras = bras2({ fk: { flex: fl(k) > 0 ? 100 + fl(k) : 168, abd: -2 }, coude: 4, doigts: 20 }); }), nom: "Crunch sur swiss ball, médecine-ball bras tendus", recalageDe: "crunch-ballon", camera: { cible: [0, 62, -15], dist: 460, el: 8 },
          accessoires: [...copie(b.accessoires), { type: "machine", main: "2", pieces: [{ s: 12, m: "cuir" }] }] });   // 9010
        E("crunch-ballon-haltere", { ...tr(b, k => { if (fl(k) > 0) k.colonne = col(24, 40, 12); k.bras = copie(POI); }), nom: "Crunch lesté sur swiss ball, grande amplitude", recalageDe: "crunch-ballon", accessoires: [...copie(b.accessoires), HP] }); }
      // assis sur le swiss ball : barre sur le dos (0093), disque devant soi (0849)
      { const b = EXERCICES["ballon-rotation-buste"], c = EXERCICES["chaise-rotation-buste-barre"], k0 = b.cles[0], DEV = bras2({ fk: { flex: 28, abd: 4, rot: -18 }, coude: 72, ...PRISE });
        const V = (id, nom, acc, f) => E(id, { ...tr(c, k => { k.racine = copie(k0.racine); k.jambes = copie(k0.jambes); if (f) k.bras = copie(f); }), nom, recalageDe: id, vue: "3/4", muscles: copie(b.muscles), accessoires: [...copie(b.accessoires), acc] });
        V("ballon-rotation-buste-barre", "Rotation du buste sur swiss ball, barre sur le dos", { type: "barre-olympique", main: "2" });
        V("ballon-rotation-buste-disque", "Rotation du buste sur swiss ball avec un disque", { type: "machine", main: "2", pieces: [{ c: [12, 2.5], r: [90, 0, 0], m: "fonte" }, { c: [2.5, 3.5], r: [90, 0, 0], m: "cadre" }] }, DEV); }
      // russian twist en pont, haut du dos sur le swiss ball : bras tendus (0686), haltère (4041)
      { const b = EXERCICES["pont-hanches-ballon"], k0 = b.cles[1];
        const R = (t, a, joint) => { const k = { ...copie(k0), t, colonne: col(0, 0, 25, a), bras: bras2({ fk: { flex: 90, abd: -9 }, coude: 3, ...PRISE }) }; if (joint) for (const c of ["G", "D"]) k.bras[c] = { fk: { flex: 90, abd: 0, rot: -12 }, coude: 18, doigts: 25 }; return k; };
        const V = (id, nom, acc) => E(id, { nom, duree: 5, reps: 10, affiche: 0.25, vue: "3/4", camera: { cible: [0, 60, -15], dist: 430, el: 10 }, ombre: copie(b.ombre), recalageDe: id, accessoires: [...copie(b.accessoires), ...acc],
          muscles: { p: ["obliques", "abdominaux"], s: ["fessiers"] }, tempo: [[0, "Bassin haut, bras tendus vers le plafond"], [0.1, "Tourner le buste d'un côté, hanches fixes"], [0.5, "Revenir et tourner de l'autre côté"]],
          cles: [R(0, 0, !acc.length), R(0.25, 58, !acc.length), R(0.5, 0, !acc.length), R(0.75, -58, !acc.length)] });
        V("russian-twist-pont-ballon", "Russian twist, dos sur le swiss ball", []); V("russian-twist-pont-ballon-haltere", "Russian twist sur swiss ball avec haltère", [H2]); }
    }
    // LOT 654 (contrôle 2D/3D, abdos 5-8) : anims refaites d'après la vidéo de référence
    { const N = bras2({ fk: { flex: 8, abd: 85, rot: 85 }, coude: 152, doigts: 30 }), SOL = bras2({ fk: { flex: 0, abd: 14 }, coude: 0 }), MAT = { type: "tapis", p0: [0, 0, 0] };   // N : mains derrière la tête
      const CAM = { cible: [0, 35, 5], dist: 380, el: 12 }, DISQ = { type: "machine", main: "2", pieces: [{ c: [12, 2.5], m: "fonte" }, { c: [2.5, 3.5], m: "cadre" }] };
      const HP = { type: "machine", pieces: [{ c: [1.6, 14], m: "acier" }, { c: [6, 5], p: [0, 9, 0], m: "fonte" }, { c: [6, 5], p: [0, -9, 0], m: "fonte" }] };   // haltère serré entre les pieds
      const FIL = (de, o) => ({ type: "cable", de, r: 0.9, couleur: 0xd04a4a, ...o });
      const P = (t, y, r, colonne, bras, jambes, z = 0) => ({ t, racine: { p: [0, y, z], r: [r, 0, 0], tour: 0 }, colonne: copie(colonne), bras: copie(bras), jambes: copie(jambes) });
      const J = (flex, genou = 2, abd = 3) => ({ fk: { flex, abd }, genou, cheville: -20 }), J2 = (...a) => jambes2(J(...a));
      const pose = (id, nom, o, cles) => E(id, { vue: "profil", camera: CAM, ombre: [0, 0, 90, 200], accessoires: [MAT], duree: 3, reps: 12, affiche: 0.45, recalageDe: id, muscles: { p: ["abdominaux"], s: ["flechisseurs", "obliques"] }, nom, ...o, cles });
      const AR = (bas, haut) => [bas(0), haut(0.4), haut(0.5), bas(0.95)];
      const ALT = (bas, cote) => [bas(0), cote(0.22, 1), cote(0.3, 1), bas(0.5), cote(0.72, -1), cote(0.8, -1)];
      const alt = { duree: 5, reps: 10, affiche: 0.26, vue: "3/4", muscles: { p: ["obliques", "abdominaux"], s: ["flechisseurs"] } };
      const T3 = (a, b, c = "Redescendre lentement") => [[0, a], [0.4, b], [0.5, c]], TA = (a, b) => [[0, a], [0.2, b], [0.5, "Revenir, puis l'autre côté"]];
      // crunch croisé : même base, buste tourné d'un côté puis de l'autre
      const croise = (id, nom, base, bras, jambe, acc) => { const b = EXERCICES[base], y = b.cles[0].racine.p[1], j = jambe || b.cles[0].jambes;
        pose(id, nom, { ...alt, vue: /banc/.test(id) ? "profil" : "3/4", accessoires: acc || copie(b.accessoires), tempo: TA("Allongé, épaules au sol", "Enrouler et tourner, épaule vers le genou opposé") },
          ALT(t => P(t, y, -90, col(0, 0, 4), bras, j), (t, s) => P(t, y, -90, col(8, 30, 12, 26 * s), bras, j))); };
      croise("crunch-croise-mollets-banc", "Crunch croisé, mollets sur un banc", "crunch-mollets-banc", N);   // 3280 0821 1495
      croise("crunch-croise-mollets-banc-disque", "Crunch croisé lesté, mollets sur un banc", "crunch-mollets-banc-disque", EXERCICES["crunch-disque"].cles[0].bras);   // 3283
      croise("crunch-croise-genoux-leves", "Crunch croisé, genoux levés", "crunch-genoux-leves", N);   // 5514
      croise("crunch-croise-disque", "Crunch croisé, disque tenu à la tête", "crunch", bras2({ fk: { flex: 112, abd: 2 }, coude: 105, ...PRISE }), null, [MAT, DISQ]);   // 4158
      // genoux basculés d'un côté, buste à plat qui s'enroule (0708, 0635)
      { const B = (t, c) => { const k = P(t, 14, -90, c, N, jambes2({ fk: { flex: 55, abd: 0 }, genou: 75, cheville: -10 })); k.racine.tour = -62; return k; };
        pose("crunch-genoux-bascules", "Crunch oblique, genoux basculés sur le côté", { vue: "3/4", muscles: { p: ["obliques", "abdominaux"], s: [] }, tempo: T3("Genoux serrés au sol d'un côté, mains derrière la tête", "Décoller les épaules vers le plafond") }, AR(t => B(t, col(0, 0, 6, 55)), t => B(t, col(8, 26, 10, 55)))); }
      // jambe tendue qui monte vers le coude opposé (5032)
      pose("crunch-oblique-jambe-tendue", "Crunch oblique avec montée de jambe tendue", { ...alt, tempo: TA("Jambes tendues près du sol, mains derrière la tête", "Coude vers la jambe tendue opposée") },
        ALT(t => P(t, 10, -90, col(0, 4, 8), N, J2(8)), (t, s) => P(t, 10, -90, col(8, 30, 12, 26 * s), N, { G: J(s > 0 ? 80 : 8), D: J(s > 0 ? 8 : 80) })));
      { const PAP = jambes2({ ik: [5, 9, 44], pole: [1, 0.6, 0], cheville: 0 });
        pose("crunch-papillon", "Crunch papillon (plantes de pieds jointes)", { vue: "3/4", recalageDe: "crunch-papillon", tempo: T3("Plantes de pieds jointes, genoux ouverts", "Enrouler le haut du dos") }, AR(t => P(t, 8, -90, col(0, 0, 4), N, PAP), t => P(t, 8, -90, col(8, 30, 12), N, PAP))); }   // 0469
      const PLAT = EXERCICES["crunch"].cles[0].jambes;
      pose("crunch-bascule-bassin", "Mini-crunch avec bascule du bassin", { tempo: T3("Pieds à plat, mains derrière la tête", "Basculer le bassin et décoller à peine les épaules") }, AR(t => P(t, 13.5, -90, col(0, 0, 4), N, PLAT), t => P(t, 16, -99, col(10, 14, 8), N, PLAT)));   // 0487
      // une jambe après l'autre : genou plié levé (2850), pointe du pied au sol depuis la chaise (5050)
      { const L = J(92, 80), T = s => ({ ik: [12 * s, 14, 42], pole: [0.1 * s, 1, 0], cheville: -20 });
        pose("montee-genou-alternee", "Montée de genou alternée, allongé", { ...alt, vue: "profil", tempo: TA("Pieds à plat, bras au sol", "Monter un genou, cuisse à la verticale") }, ALT(t => P(t, 13.5, -90, col(0, 0, 4), SOL, PLAT), (t, s) => P(t, 13.5, -90, col(0, 0, 4), SOL, s > 0 ? { G: L, D: PLAT.D } : { G: PLAT.G, D: L })));
        pose("pointe-sol-alternee", "Pointe du pied au sol alternée, genoux pliés", { ...alt, vue: "profil", tempo: TA("Cuisses à la verticale, genoux pliés", "Descendre une pointe de pied au sol") }, ALT(t => P(t, 10, -90, col(0, 0, 4), SOL, { G: L, D: L }), (t, s) => P(t, 10, -90, col(0, 0, 4), SOL, s > 0 ? { G: T(1), D: L } : { G: L, D: T(-1) }))); }
      // relevés de bassin : jambes tendues ou genoux pliés, au sol, sur banc plat, sur banc incliné
      const GROUPE = (t, y, bras) => P(t, y + 4.5, -118, col(18, 12, 10), bras, J2(112, 108), -2), MONTE = (t, y, bras, c = col(0, 0, 18)) => P(t, y + 10, -106, c, bras, J2(76), -1);
      pose("releve-jambes-bassin-groupe", "Relevé de jambes et de bassin, genoux pliés", { tempo: T3("Jambes tendues au sol", "Ramener les genoux et décoller le bassin") }, AR(t => P(t, 10, -90, col(0, 0, 6), SOL, J2(6)), t => GROUPE(t, 10, SOL)));   // 3393
      { const BC = bras2({ fk: { flex: 30, abd: 14 }, coude: 0 }), phases = (id, nom, c, c2, SOL) => pose(id, nom, { duree: 4.5, affiche: 0.55, tempo: [[0, "Jambes tendues près du sol"], [0.35, "Monter les jambes à la verticale"], [0.5, "Décoller le bassin"], [0.65, "Redescendre lentement"]] },
          [P(0, 10.5, -90, c, SOL, J2(8)), P(0.35, 10.5, -90, c, SOL, J2(88)), P(0.5, SOL === BC ? 14.5 : 20.5, SOL === BC ? -110 : -106, c2, SOL, J2(SOL === BC ? 72 : 76), -1), P(0.65, 10.5, -90, c, SOL, J2(88))]);
        phases("releve-jambes-bassin", "Relevé de jambes puis de bassin", col(0, 0, 8), col(0, 0, 18), SOL);   // 1852
        phases("releve-jambes-bassin-tete-levee", "Relevé de jambes puis de bassin, tête levée", col(6, 28, 14), col(12, 8, 28), BC);   // 1855
      pose("pulse-up", "Pulse-up (relevé de bassin, épaules décollées)", { duree: 2.4, tempo: T3("Jambes à la verticale, épaules décollées", "Pousser les pieds vers le plafond") }, AR(t => P(t, 10.5, -90, col(6, 28, 14), BC, J2(88)), t => P(t, 14.5, -110, col(12, 8, 28), BC, J2(72), -1))); }   // 3459
      { const BR = bras2({ ik: [17, 52, -70], pole: [1, 1, 0.2], doigts: 60 }), BANC = [{ type: "banc", l: 120, p0: [0, 0, -38] }], C = { accessoires: BANC, camera: { cible: [0, 75, -5], dist: 440, el: 10 } };
        pose("releve-bassin-banc", "Relevé de bassin sur un banc, jambes à la verticale", { ...C, tempo: T3("Jambes à la verticale, mains au banc derrière la tête", "Décoller le bassin vers le plafond") }, AR(t => P(t, 57, -90, col(0, 0, 4), BR, J2(88)), t => MONTE(t, 57, BR)));   // 4886
        pose("releve-genoux-bassin-banc", "Genoux-poitrine et bassin levé sur un banc", { ...C, tempo: T3("Jambes tendues dans le prolongement du banc", "Ramener les genoux et décoller le bassin") }, AR(t => P(t, 57, -90, col(0, 0, 4), BR, J2(4)), t => GROUPE(t, 57, BR)));   // 0865
        // un genou tenu, l'autre jambe remonte l'haltère (8873)
        const TG = { G: { ik: [-4, 88, -2], pole: [1, -0.4, 0], doigts: 60 }, D: { ik: [-17, 88, -2], pole: [-1, -0.4, 0], doigts: 60 } };
        const U = (t, y, z) => P(t, 57, -90, col(0, 0, 4), TG, { G: { ik: [11, y, z], pole: [0.1, 1, 0.4], cheville: 10 }, D: J(112, 112) });
        pose("releve-genou-haltere-banc", "Relevé de genou avec haltère au pied, allongé sur un banc", { ...C, accessoires: [...BANC, { ...HP, suit: ["chevilleG"], decal: [0, 0, 11] }], camera: { cible: [0, 60, 0], dist: 440, el: 10 }, tempo: T3("Un genou tenu, l'autre pied sous le banc", "Remonter le genou") }, AR(t => U(t, 24, 64), t => U(t, 52, 50))); }
      { const BR = bras2({ ik: [17, 92, -50], pole: [1, 1, 0.2], doigts: 60 }), C = { accessoires: copie(EXERCICES["developpe-incline"].accessoires).slice(0, 1), camera: { cible: [0, 95, 0], dist: 480, el: 10 } };
        const V = (y, z) => jambes2({ ik: [7, y, z], pole: [0.1, 0.2, -1], cheville: -20 });
        pose("releve-bassin-incline", "Relevé de bassin sur banc incliné", { ...C, tempo: T3("Jambes à la verticale, mains au banc", "Décoller le bassin vers le plafond") }, AR(t => P(t, 62, -58, col(0, -2, 10), BR, V(148, 24), 18), t => P(t, 73, -74, col(8, 4, 14), BR, V(159, 18), 14)));   // 9049
        pose("releve-genoux-incline", "Genoux-poitrine sur banc incliné", { ...C, tempo: T3("Jambes basses, mains au banc derrière la tête", "Ramener les genoux, décoller le bassin") }, AR(t => P(t, 62, -58, col(0, -2, 10), BR, jambes2({ ik: [9, 40, 94], pole: [0.1, 1, 0.2], cheville: -20 }), 18), t => P(t, 73, -84, col(16, 10, 14), BR, J2(112, 105), 14))); }   // 1845
      // assis en appui arrière
      { const b = EXERCICES["genoux-poitrine-assis"], A = b.cles[0], G = b.cles[1], haut = (k, d) => { k = copie(k); k.racine.p[1] += d; for (const s of ["G", "D"]) { k.bras[s].ik[0] = Math.sign(k.bras[s].ik[0]) * 13; k.bras[s].ik[1] += d; } return k; };
        const M = (k, t, x, y, z) => ({ ...copie(k), t, jambes: jambes2({ ik: [x, y, z], pole: [0.2, 1, 0.4], cheville: -10 }) });
        pose("genoux-poitrine-barre", "Genoux-poitrine, barre sur les chevilles", { recalageDe: "releve-jambes-assis", accessoires: [MAT, { type: "machine", pieces: [{ c: [1.4, 110], r: [0, 0, 90], m: "acier" }], suit: ["chevilleG", "chevilleD"], decal: [0, 6, 0] }], tempo: T3("Assis en arrière, jambes tendues", "Ramener les genoux vers la poitrine") }, [M(A, 0, 8, 22, 90), M(G, 0.4, 8, 40, 26), M(G, 0.5, 8, 40, 26), M(A, 0.95, 8, 22, 90)]);   // 4188
        pose("crunch-inverse-kick", "Crunch inversé assis avec extension", { duree: 4, affiche: 0.6, recalageDe: "releve-jambes-assis", muscles: copie(b.muscles), tempo: [[0, "Assis en arrière, jambes tendues près du sol"], [0.3, "Ramener les genoux"], [0.6, "Tendre les jambes vers le haut"], [0.8, "Redescendre"]] },
          [M(A, 0, 9, 20, 88), M(G, 0.3, 9, 30, 30), M(G, 0.6, 9, 80, 58), M(G, 0.7, 9, 80, 58)]);   // 4330
        const BANC = { type: "banc", l: 120, p0: [0, 0, -40] }, C = { camera: { cible: [0, 70, 10], dist: 440, el: 10 } };
        const B = (k, t, y, z, s) => M(haut(k, 47), t, 6, y, z);
        pose("genoux-poitrine-banc-haltere", "Genoux-poitrine assis sur un banc, haltère entre les pieds", { ...C, accessoires: [BANC, { ...HP, suit: ["chevilleG", "chevilleD"], decal: [0, 0, 8] }], tempo: T3("Buste en arrière, jambes tendues", "Ramener les genoux vers la poitrine") }, [B(A, 0, 38, 84), B(G, 0.4, 76, 32), B(G, 0.5, 76, 32), B(A, 0.95, 38, 84)]);   // 1188
        const ASS = t => { const k = B(A, t, 22, 76); k.racine.p[1] -= 1.2; return k; }, X = (t, s) => { const k = ASS(t); k.racine.r = [-8, 0, 0]; k.racine.p[1] -= 1.5; k.colonne = col(8, 14, 4, 24 * s); k.bras = bras2({ fk: { flex: 40, abd: 14 }, coude: 70 }); k.jambes[s > 0 ? "G" : "D"] = { fk: { flex: 108, abd: 0 }, genou: 80, cheville: -10 }; return k; };
        pose("coude-genou-assis-banc", "Crunch croisé assis sur un banc", { ...alt, ...C, accessoires: [BANC], tempo: TA("Buste en arrière, mains au banc, jambes tendues", "Se redresser, genou vers le coude opposé") }, ALT(ASS, X)); }   // 3944
      // pieds dans les sangles, dos au sol : genoux vers la poitrine (1147)
      { const M = bras2({ ik: [19, 6, -46], pole: [0.1, 0.2, -1], main: [90, 180, 0] }), F = z => jambes2({ ik: [10, 44, z], pole: [0.1, 1, 0], cheville: 0 });
        pose("genoux-poitrine-sangles", "Genoux-poitrine en appui arrière, pieds dans les sangles", { camera: { cible: [0, 50, 10], dist: 420, el: 8 }, accessoires: [MAT, ...[["G", 8], ["D", -8]].map(([c, x]) => ({ type: "cable", de: [x, 232, 60], suit: ["cheville" + c], r: 1.3, couleur: 15249722 }))], tempo: T3("Bassin levé, corps gainé, talons dans les sangles", "Ramener les genoux vers la poitrine") },
          AR(t => P(t, 36, -62, col(0, 0, 6), M, F(84)), t => P(t, 18, -42, col(14, 8, 8), M, F(32), -8))); }
      // planche sur avant-bras, fesses vers le plafond (0870)
      { const b = copie(EXERCICES["planche"].cles[0]), h = t => { const k = { ...copie(b), t }; k.racine.p = [0, 48, -4]; k.racine.r = [104, 0, 0]; k.colonne = col(12, 4, 0); return k; };
        pose("planche-fesses-hautes", "Planche, montée des fesses", { camera: { cible: [0, 30, 0], dist: 340, el: 6 }, accessoires: copie(EXERCICES["planche"].accessoires), tempo: T3("Planche sur les avant-bras", "Monter les fesses vers le plafond", "Revenir en planche") }, [{ ...b, t: 0 }, h(0.4), h(0.5), { ...copie(b), t: 0.95 }]); }
      // sur le côté, jambes tendues serrées qui montent avec le buste (3330, 3331, 3515)
      { const b = EXERCICES["crunch-cote"], e = copie(b); delete e.clesFemme; delete e.erreur;
        e.cles.forEach(k => { const a = Math.abs(k.jambes.G.fk.abd) > 8 ? 24 : 0; if (a) k.racine.p[1] -= 3; k.jambes = { G: J(6, 2, -a), D: J(6, 2, a) }; });
        E("crunch-cote-jambes-tendues", { ...e, nom: "Crunch latéral au sol, jambes tendues levées", recalageDe: "crunch-cote-jambes-tendues" }); }
      // jambes à la verticale : mains derrière la tête (6005), main vers le pied opposé (4992)
      { const b = EXERCICES["crunch-jambes-mur"], JV = b.cles[0].jambes, y = b.cles[0].racine.p[1], H = { fk: { flex: 122, abd: -10 }, coude: 4 }, O = { fk: { flex: 60, abd: 35 }, coude: 4 };
        E("crunch-nuque-jambes-verticales", { ...copie(b), nom: "Crunch jambes à la verticale, mains derrière la tête", accessoires: [MAT] });
        pose("crunch-main-pied-oppose", "Crunch main vers le pied opposé, jambes à la verticale", { ...alt, vue: "profil", camera: { ...CAM, cible: [0, 45, 0] }, tempo: TA("Bras et jambes vers le plafond", "Une main vers le pied opposé") },
          ALT(t => P(t, y, -90, col(0, 0, 6), bras2({ fk: { flex: 92, abd: 0 }, coude: 4 }), JV), (t, s) => P(t, y, -90, col(8, 30, 12, 26 * s), s > 0 ? { G: O, D: H } : { G: H, D: O }, JV))); }
      { const e = copie(EXERCICES["crunch-jambe-tendue"]); for (const l of [e.cles, e.clesFemme, e.erreur?.cles, e.erreur?.clesFemme]) if (l) l.forEach(k => { k.bras = copie(N); k.jambes.D.pied && (delete k.jambes.D.pied, k.jambes.D.cheville = -10); });
        E("crunch-nuque-jambe-tendue", { ...e, vue: "profil", nom: "Crunch mains derrière la tête, une jambe tendue" }); }   // 4095
      // charges
      E("crunch-disque-arc", { ...copie(EXERCICES["crunch-haltere-arc"]), nom: "Crunch disque : des bras derrière la tête jusqu'à la verticale", accessoires: [MAT, DISQ] });   // 10871 10877
      E("crunch-medecine-bras-verticaux", { ...copie(EXERCICES["crunch-haltere-bras-verticaux"]), nom: "Crunch médecine-ball tenu bras tendus", accessoires: [MAT, { type: "machine", main: "2", pieces: [{ s: 12, m: "cuir" }] }] });   // 3422
      { const e = copie(EXERCICES["crunch-decline"]), B = EXERCICES["crunch-disque"].cles[0].bras; for (const l of [e.cles, e.clesFemme, e.erreur?.cles, e.erreur?.clesFemme]) if (l) l.forEach(k => { k.bras = copie(B); });
        E("crunch-decline-disque", { ...e, nom: "Crunch lesté sur banc décliné", accessoires: [...e.accessoires, copie(EXERCICES["crunch-disque"].accessoires[1])] }); }   // 2130
      // élastique et poulie
      for (const [src, id, nom] of [["crunch-elastique-debout", "crunch-croise-elastique-debout", "Crunch croisé debout à l'élastique"], ["crunch-elastique-genoux", "crunch-croise-elastique-genoux", "Crunch croisé à genoux à l'élastique"]]) {   // 1007, 0985
        const b = EXERCICES[src], bas = t => ({ ...copie(b.cles[0]), t }), c = (t, s) => { const k = { ...copie(b.cles[1]), t }; k.colonne.lomb.rot = 10 * s; k.colonne.thorax.rot = 18 * s; return k; };
        E(id, { ...copie(b), clesFemme: undefined, erreur: undefined, nom, ...alt, tempo: TA("Buste droit, mains aux tempes", "Enrouler et tourner, coude vers la hanche opposée"), cles: ALT(bas, c) }); }
      pose("crunch-elastique-allonge", "Crunch allongé à l'élastique", { camera: { ...CAM, cible: [0, 35, -30], dist: 440 }, recalageDe: "crunch", accessoires: [MAT, FIL([8, 48, -125], { main: "G" }), FIL([-8, 48, -125], { main: "D" }), { type: "machine", pieces: [{ b: [6, 100, 6], p: [-30, 50, -128] }, { b: [6, 100, 6], p: [30, 50, -128] }, { c: [2, 66], r: [0, 0, 90], p: [0, 48, -128], m: "acier" }] }], tempo: T3("Élastique tenu au-dessus de la poitrine", "Enrouler contre l'élastique") },
        AR(t => P(t, 13.5, -90, col(0, 0, 4), bras2({ fk: { flex: 88, abd: 0 }, coude: 35, ...PRISE }), PLAT), t => P(t, 13.5, -90, col(8, 32, 12), bras2({ fk: { flex: 88, abd: 0 }, coude: 35, ...PRISE }), PLAT)));   // 4083
      { const PO = { type: "machine", pieces: [{ b: [34, 130, 12], p: [0, 65, 150], m: "cadre" }, { b: [40, 2, 40], p: [0, 1, 145] }] }, C1 = FIL([0, 10, 142], { suit: ["chevilleG", "chevilleD"], couleur: 0x555b63 });
        pose("crunch-inverse-poulie", "Crunch inversé à la poulie basse", { camera: { cible: [0, 45, 35], dist: 480, el: 10 }, accessoires: [MAT, PO, C1], tempo: T3("Genoux pliés, câble aux chevilles", "Enrouler le bassin, genoux vers la poitrine") }, AR(t => P(t, 10, -90, col(0, 0, 4), SOL, J2(80, 85)), t => GROUPE(t, 10, SOL)));   // 0873
        pose("crunch-groupe-poulie", "Crunch groupé entre deux poulies", { camera: { cible: [0, 45, 20], dist: 500, el: 10 }, accessoires: [MAT, PO, C1, FIL([0, 10, -150], { main: "2", couleur: 0x555b63 })], tempo: T3("Jambes tendues, câble aux chevilles", "Ramener les genoux en enroulant le buste") }, AR(t => P(t, 10, -90, col(0, 0, 4), N, J2(8)), t => P(t, 9, -98, col(12, 28, 12), N, J2(100, 100)))); }   // 0242
      { const e = copie(EXERCICES["flexion-laterale-elastique"]); for (const l of [e.cles, e.clesFemme, e.erreur?.cles, e.erreur?.clesFemme]) if (l) l.forEach(k => { k.bras.G = { fk: { flex: 10, abd: 30 }, coude: 142, ...PRISE }; k.bras.D = { fk: { flex: 0, abd: 9 }, coude: 8 }; });
        E("crunch-lateral-elastique-haut", { ...e, nom: "Crunch latéral à l'élastique ancré en hauteur", accessoires: [FIL([75, 225, -10], { main: "G", poignee: 10 })] }); }   // 1020
      // machine à crunch : d'un côté (3882 gauche, 3883 droite), avec montée des genoux (0600)
      { const b = EXERCICES["crunch-machine"], V = (id, nom, f) => { const e = copie(b); delete e.erreur; for (const l of [e.cles, e.clesFemme]) if (l) l.forEach(k => { if (k.colonne.lomb.flex > 5) f(k); }); E(id, { ...e, nom, recalageDe: f === R0 ? id : "crunch-machine" }); };
        const R0 = k => { k.racine.p[1] -= 2.5; k.jambes = jambes2({ fk: { flex: 106, abd: 6 }, genou: 80, cheville: 0 }); }, R = s => k => { k.colonne.lomb.rot = 10 * s; k.colonne.thorax.rot = 20 * s; };
        V("crunch-machine-gauche", "Crunch à la machine, vers la gauche", R(1)); V("crunch-machine-droite", "Crunch à la machine, vers la droite", R(-1));
        V("crunch-machine-genoux", "Crunch à la machine avec montée des genoux", R0); }
      // chaise au mur, inclinaisons du buste (0691)
      { const b = EXERCICES["chaise-mur"], k0 = b.cles[0], K = (t, s) => { const k = { ...copie(k0), t }; k.colonne = { lomb: { flex: 0, lat: 12 * s }, thorax: { flex: 0, lat: 12 * s }, cou: { flex: 0, lat: -4 * s } }; return k; };
        E("chaise-mur-inclinaison", { ...copie(b), clesFemme: undefined, erreur: undefined, nom: "Chaise au mur avec inclinaisons du buste", duree: 4, reps: 12, vue: "3/4", recalageDe: "chaise-mur", muscles: { p: ["obliques", "quadriceps"], s: ["abdominaux"] }, tempo: TA("Dos au mur, cuisses à l'horizontale", "Incliner le buste d'un côté, main vers le sol"), cles: ALT(t => K(t, 0), K) }); }
      for (const id of ["crunch-genoux-bascules", "crunch-oblique-jambe-tendue", "releve-jambes-bassin-groupe", "crunch-groupe-poulie", "releve-genoux-bassin-banc", "releve-genou-haltere-banc"]) { const e = EXERCICES[id]; e.clesFemme = copie(e.cles); for (const k of e.clesFemme) if (k.racine.r[0] > -100) k.racine.p[1] += 1.8; }   // bassin féminin plus épais
      const mi = (a, b) => typeof a === "number" ? (a + b) / 2 : Array.isArray(a) ? a.map((v, i) => mi(v, b[i])) : a && typeof a === "object" ? Object.fromEntries(Object.keys(a).map(k => [k, k in b ? mi(a[k], b[k]) : a[k]])) : a;
      // le dos se déroule : à mi-course le corps est plus bas que la moyenne des deux poses
      for (const id of ["pulse-up", "releve-jambes-bassin-tete-levee"]) { const e = EXERCICES[id]; e.cles = e.cles.flatMap((k, i, l) => { const n = l[i + 1]; if (!n || k.racine.r[0] === n.racine.r[0]) return [k]; const m = mi(k, n); m.racine.p[1] -= 3.6; return [k, m]; }); e.clesFemme = copie(e.cles); for (const k of e.cles) if (k.racine.r[0] === -90) k.racine.p[1] -= 1; }
     // crunch latéral debout : genou plié qui monte sur le côté vers le coude (4366)
      for (const k of EXERCICES["crunch-lateral-debout"].cles) for (const [c, x] of [["G", 1], ["D", -1]]) if (k.jambes[c].fk) k.jambes[c] = { ik: [30 * x, 64, 6], pole: [x, 0.9, 0.35], cheville: -15 };
     // clés à mi-course : le recalage pose le corps au sol aussi pendant le trajet
      { const e = EXERCICES["crunch-cote-jambes-tendues"]; e.cles = e.cles.flatMap((k, i, l) => l[i + 1] && Math.abs(k.jambes.G.fk.abd) !== Math.abs(l[i + 1].jambes.G.fk.abd) ? [k, mi(k, l[i + 1])] : [k]); }
    }
    for (const id of ["curl-assis-ballon", "curl-assis-alterne-ballon", "developpe-epaules-ballon", "extension-hanche-elastique", "pont-fessier-barre"]) EXERCICES[id].recalageDe = id;
    // LOT 529 (qualité) : Thor lift, un genou au sol — l'haltère tenu à deux mains part de l'extérieur de la hanche arrière (droite) et monte en diagonale au-dessus de l'épaule gauche
    { const ef = EXERCICES["etirement-flechisseurs"].cles[0], jambes = copie(ef.jambes);
      const P = (t, m, rot) => ({ t, racine: { p: [0, 58, -26], r: [2, 0, 0] }, colonne: { lomb: { flex: 0, rot: rot * 0.35 }, thorax: { flex: 0, rot: rot * 0.65 }, cou: { flex: rot < 0 ? 10 : -10, rot: rot * 0.3 } },
        bras: { G: { ik: [m[0] + 5, m[1], m[2]], pole: [1, -0.3, -0.5], main: [0, 0, 0] }, D: { ik: [m[0] - 5, m[1], m[2]], pole: [-1, -0.3, -0.5], main: [0, 0, 0] } }, jambes: copie(jambes) });
      const bas = P(0, [-35, 56, -25], -30), mi = t => P(t, [2, 104, 14], 0), haut = P(0.45, [38, 146, -8], 30);
      E("thor-lift-genou", { nom: "Thor lift, un genou au sol (haltère)", recalageDe: "thor-lift-genou", duree: 3.5, reps: 8, affiche: 0.45, vue: "3/4",
        camera: { cible: [0, 90, -20], dist: 460, el: 8 }, ombre: [0, -25, 90, 160], accessoires: [{ type: "tapis", p0: [0, 0, -25] }, { type: "haltere", main: "2" }],
        muscles: { p: ["obliques", "deltoides"], s: ["abdominaux", "fessiers", "trapezes"] },
        tempo: [[0, "Un genou au sol, haltère à deux mains contre la hanche arrière"], [0.05, "Monter en diagonale au-dessus de l'épaule opposée, buste droit"], [0.55, "Redescendre lentement"]],
        cles: [bas, mi(0.22), haut, { ...copie(haut), t: 0.55 }, mi(0.75), { ...copie(bas), t: 0.95 }] }); }
    // LOT 530 (qualité) : strongman — sac de sable chargé sur l'épaule (trajectoire du soulevé de terre jusqu'aux cuisses, puis le sac monte sur l'épaule droite),
    // et lancer par-dessus l'épaule (sac ; sert aussi au tonneau) = lancer arrière au médecine-ball avec l'objet changé
    { const dl = EXERCICES["souleve-de-terre"].cles, SAC = (r, l) => ({ type: "machine", pieces: [{ c: [r, l], r: [0, 0, 90], m: "cuir" }], main: "2" });
      const P = (t, i, G, D, rot = 0) => { const k = copie(dl[i]); k.t = t; k.colonne = { ...k.colonne, thorax: { flex: 0, rot }, cou: { ...k.colonne.cou, rot: -rot } };
        k.bras = { G: { ik: G, pole: [1, -0.3, -0.3], doigts: 70, phal: 80, pouce: 60 }, D: { ik: D, pole: [-1, -0.3, -0.3], doigts: 70, phal: 80, pouce: 60 } }; return k; };
      const sol = t => P(t, 0, [18, 30, 26], [-18, 30, 26]), poitrine = t => P(t, 4, [14, 128, 38], [-18, 130, 36], -6), epaule = t => P(t, 4, [-16, 154, 18], [-32, 158, -14], -12);
      E("sac-epaule", { nom: "Sac de sable chargé sur l'épaule", recalageDe: "sac-epaule", duree: 4.5, reps: 5, affiche: 0.45, vue: "3/4",
        camera: { cible: [0, 90, 0], dist: 460, el: 6 }, ombre: [0, 0, 90, 110], accessoires: [SAC(11, 28)],
        muscles: { p: ["fessiers", "lombaires", "trapezes"], s: ["biceps", "quadriceps", "deltoides"] },
        tempo: [[0, "Accroupi au-dessus du sac, l'agripper à deux mains"], [0.1, "Le monter sur les cuisses en poussant des hanches"], [0.25, "Hisser le sac sur l'épaule en se redressant · tenir"], [0.65, "Le redescendre au sol, dos plat"]],
        cles: [sol(0), P(0.16, 2, [18, 66, 28], [-18, 66, 28]), poitrine(0.26), epaule(0.36), epaule(0.58), poitrine(0.68), P(0.78, 3, [18, 80, 28], [-18, 80, 28]), P(0.87, 1, [18, 52, 28], [-18, 52, 28]), sol(0.97)] });
      const la = EXERCICES["lancer-arriere-medecine"];
      for (const [id, nom, acc] of [["lancer-sac-arriere", "Lancer du sac de sable par-dessus l'épaule", SAC(11, 22)]])   // tonneau essayé (rayon 16) : il traverse avant-bras et cuisses de 7-10 cm
        E(id, { ...copie(la), nom, recalageDe: id, accessoires: [acc], muscles: { p: ["fessiers", "lombaires", "ischios"], s: ["deltoides", "trapezes", "quadriceps"] } }); }
    // LOT 531 (qualité) : balloon drill — petits rebonds sur l'avant des pieds, une main puis l'autre tape le ballon vers le haut (le ballon flotte au-dessus des mains)
    { const bx = EXERCICES["boxe-sautillement"].cles;
      const H = (y, z) => ({ pole: [0, -1, -0.3], doigts: 10, phal: 10, pouce: 20, ik: [0, y, z] });
      const P = (t, i, g, d) => { const k = copie(bx[i]); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: -4, rot: 0 }, cou: { flex: -24 } };
        k.bras = { G: { ...H(g[1], g[2]), ik: [g[0], g[1], g[2]], pole: [1, -0.6, -0.2] }, D: { ...H(d[1], d[2]), ik: [d[0], d[1], d[2]], pole: [-1, -0.6, -0.2] } }; return k; };
      const prete = [16, 150, 26], tapeG = [10, 196, 18], tapeD = [-10, 196, 18];
      E("ballon-baudruche", { nom: "Balloon drill (garder le ballon en l'air)", recalageDe: "ballon-baudruche", duree: 2, reps: 15, affiche: 0.25, vue: "3/4",
        camera: { cible: [0, 120, 10], dist: 480, el: 6 }, ombre: [0, 0, 70, 70],
        accessoires: [{ type: "machine", pieces: [{ s: 14, m: "cuir" }], suit: ["poingG", "poingD"], decal: [0, 26, 4] }],
        muscles: { p: ["mollets", "deltoides"], s: ["quadriceps", "abdominaux"] },
        tempo: [[0, "Sur l'avant des pieds, genoux souples, regard vers le ballon"], [0.2, "Taper le ballon vers le haut d'une main"], [0.7, "Puis de l'autre, en sautillant"]],
        cles: [P(0, 0, prete, [-16, 150, 26]), P(0.25, 1, tapeG, [-16, 150, 26]), P(0.5, 2, prete, [-16, 150, 26]), P(0.75, 3, prete.map((v, j) => j ? v : 16), tapeD), P(0.98, 4, prete, [-16, 150, 26])] }); }
    // LOT 532 (qualité) : Pilates à la machine, à genoux avec les sangles — « chest expansion » (bras tendus ramenés de l'avant jusque derrière le corps, la tête tourne d'un côté puis de l'autre)
    // et « overhead » (bras tendus au-dessus de la tête qui descendent en arc vers l'avant). Sangles : câbles accrochés à des montants
    { const kb = EXERCICES["sissy-squat-genoux"].cles[0], CH = 14;
      const P = (t, y, z, rot = 0, fl = 0) => { const k = copie(kb); k.t = t; k.colonne = { lomb: { flex: 0, rot: 0 }, thorax: { flex: fl, rot: 0 }, cou: { flex: 0, rot } };
        k.racine.p[1] += CH; for (const c of ["G", "D"]) k.jambes[c].ik[1] += CH; y += CH;   // à genoux sur le chariot (CH cm)
        k.bras = { G: { ik: [19, y, z], pole: [1, 0, -0.3], doigts: 85, phal: 90, pouce: 70 }, D: { ik: [-19, y, z], pole: [-1, 0, -0.3], doigts: 85, phal: 90, pouce: 70 } }; return k; };
      const sangles = (y, z) => [{ type: "machine", pieces: [{ b: [4, y, 4], p: [24, y / 2, z] }, { b: [4, y, 4], p: [-24, y / 2, z] }, { b: [74, 6, 230], p: [0, 3, -15], m: "cadre" }, { b: [56, CH - 6, 90], p: [0, 6 + (CH - 6) / 2, -18], m: "cuir" }] },   // cadre et chariot du reformer
        { type: "cable", de: [22, y, z], main: "G", poignee: 12 }, { type: "cable", de: [-22, y, z], main: "D", poignee: 12 }];
      const base = { duree: 5, reps: 8, affiche: 0.45, vue: "3/4", camera: { cible: [0, 100, 20], dist: 520, el: 8 }, ombre: [0, 0, 80, 150] };
      E("pilates-ouverture-poitrine", { ...base, nom: "Pilates à la machine : ouverture de la poitrine (chest expansion)", recalageDe: "pilates-ouverture-poitrine", accessoires: sangles(110, 120),
        muscles: { p: ["dorsaux", "triceps"], s: ["deltoides", "trapezes"] },
        tempo: [[0, "À genoux, buste droit, sangles en main bras tendus devant"], [0.15, "Ramener les bras tendus derrière le corps"], [0.35, "Tourner la tête d'un côté puis de l'autre"], [0.75, "Revenir lentement"]],
        cles: [P(0, 100, 36), P(0.25, 92, -22), P(0.4, 92, -22, 35), P(0.55, 92, -22, -35), P(0.65, 92, -22), P(0.95, 100, 36)] });
      E("pilates-bras-haut", { ...base, nom: "Pilates à la machine : bras au-dessus de la tête vers l'avant (overhead)", recalageDe: "pilates-bras-haut", accessoires: sangles(220, -110),
        muscles: { p: ["dorsaux", "abdominaux"], s: ["triceps", "deltoides"] },
        tempo: [[0, "À genoux, buste droit, bras tendus au-dessus de la tête"], [0.1, "Descendre les bras en arc vers l'avant"], [0.5, "Remonter au-dessus de la tête"]],
        cles: [P(0, 198, 2), P(0.2, 168, 44), P(0.4, 120, 50), P(0.5, 120, 50), P(0.7, 168, 44), P(0.95, 198, 2)] }); }
    // LOT 533 (qualité) : oiseau de paradis (svarga dvijasana) — debout sur la jambe gauche ; le bras droit passe sous la cuisse droite, le bras gauche derrière le dos, les mains se rejoignent derrière la hanche ; la jambe droite se tend sur le côté
    { const STAND = { ik: [10, 8, 2], pole: [0.2, 0, 1], pied: [0, 6, 0] };
      const lie = { G: { ik: [-6, 80, -16], pole: [1, 0, -1], doigts: 70, phal: 70, pouce: 50 }, D: { ik: [-16, 80, -12], pole: [-1, -0.6, 1.4], doigts: 70, phal: 70, pouce: 50 } };   // coude devant et dehors : l'avant-bras passe sous la cuisse
      const P = (t, flex, abd, g, fl, y = 99) => ({ t, racine: { p: [0, y, 0], r: [fl * 0.3, 0, 0] }, colonne: { lomb: { flex: fl * 0.4, rot: 0 }, thorax: { flex: fl * 0.6, rot: 8 }, cou: { flex: 0, rot: 10 } },
        bras: copie(lie), jambes: { G: copie(STAND), D: { fk: { flex, abd, rot: 30 }, genou: g, cheville: -20 } } });
      E("oiseau-paradis", { nom: "Oiseau de paradis (svarga dvijasana)", recalageDe: "oiseau-paradis", duree: 8, reps: 2, affiche: 0.5, vue: "face",
        camera: { cible: [0, 100, 0], dist: 460, el: 6 }, ombre: [0, 0, 70, 70], accessoires: [{ type: "tapis", p0: [0, 0, 0] }],
        muscles: { p: ["ischios", "adducteurs"], s: ["fessiers", "pectoraux", "deltoides"] },
        tempo: [[0, "Genou droit levé, bras droit sous la cuisse, mains liées derrière le dos"], [0.25, "Tendre lentement la jambe sur le côté, debout sur la jambe gauche · tenir"], [0.75, "Replier la jambe"]],
        cles: [P(0, 95, 20, 100, 30, 96), P(0.25, 85, 55, 10, 10), P(0.75, 85, 55, 10, 10), P(0.98, 95, 20, 100, 30, 96)] }); }
    // LOT 274 : genoux à la poitrine, pieds dans les sangles (jackknife) — mêmes poses que sur le swiss ball, chevilles à 44 cm
    { const b = EXERCICES["pull-in-ballon"], bas = cl => cl.map(k => { const n = copie(k); for (const c of ["G", "D"]) n.jambes[c].ik[1] = 44; return n; });
      E("jackknife-sangles", { ...copie(b), nom: "Genoux à la poitrine, pieds dans les sangles (jackknife)", recalageDe: "jackknife-sangles",
        accessoires: [{ type: "tapis", p0: [0, 0, 10] }, { type: "cable", de: [8, 232, -64], suit: ["chevilleG"], r: 1.3, couleur: 0xe8b13a }, { type: "cable", de: [-8, 232, -64], suit: ["chevilleD"], r: 1.3, couleur: 0xe8b13a }],
        cles: bas(b.cles) }); }
}

/* Orientation des mains : direction où la paume doit regarder (main gauche ; la droite est symétrique), tenue à chaque image
   par la rotation de l'avant-bras. Vers les pieds au développé couché, vers l'avant au tirage, vers le corps au soulevé de terre,
   face à face en prise neutre… « G » : seule la main gauche (la droite sert d'appui). */
const AVANT = [0, 0, 1], ARRIERE = [0, 0, -1], BAS = [0, -1, 0], DEDANS = [-1, 0, 0];
const ORIENTATION = {
  "developpe-couche": AVANT, "developpe-incline": AVANT, "developpe-militaire": AVANT, "shoulder-press": AVANT, "tirage-vertical": AVANT,
  "squat-barre": AVANT, "smith-squat": AVANT, "pec-deck": DEDANS, "vis-a-vis": DEDANS, "rowing-barre": ARRIERE, "souleve-de-terre": ARRIERE,
  "hip-thrust": BAS, "hip-thrust-machine": BAS, "triceps-poulie": [0, -0.7, -0.7], "kickback-machine": BAS, "chest-press": DEDANS,
  "fentes-halteres": DEDANS, "souleve-roumain-halteres": ARRIERE, "rowing-haltere": [DEDANS, "G"], "rowing-assis": DEDANS,
  "face-pull": DEDANS, "oiseau-machine": DEDANS, "elevations-laterales": [-0.6, -0.8, 0],
  "developpe-couche-halteres": AVANT, "traction-supination": ARRIERE, "rowing-halteres": DEDANS, "rowing-pulse": DEDANS, "souleve-roumain-barre": ARRIERE,
  "developpe-militaire-barre": AVANT, "ecarte-halteres": [-0.7, 0.7, 0], "dips-barres": DEDANS, "goblet-squat": DEDANS,
  "pont-fessier-barre": BAS, "hip-thrust-une-jambe": BAS, "souleve-terre-kettlebell": ARRIERE, "rowing-kettlebell": [DEDANS, "G"], "goblet-squat-kettlebell": DEDANS,
  "developpe-couche-serre": AVANT, "developpe-incline-barre": AVANT, "good-morning": AVANT, "front-squat": [0, 1, 0.3],
  "rowing-debout": ARRIERE, "barre-front": AVANT, "pullover-haltere": DEDANS,
  "tirage-vertical-serre": DEDANS, "developpe-epaules-assis": AVANT, "developpe-epaules-ballon": AVANT, "developpe-ballon": AVANT, "ecarte-ballon": [-0.7, 0.7, 0], "pullover-ballon": DEDANS, "kickback-ballon": DEDANS, "extension-nuque-ballon": DEDANS, "developpe-un-bras-ballon": [AVANT, "G"],
  "fente-arriere-barre": AVANT, "fente-avant-barre": AVANT, "fente-avant-halteres": DEDANS, "rowing-debout-halteres": ARRIERE,
  "souleve-terre-halteres": DEDANS, "souleve-terre-sumo": ARRIERE, "squat-halteres": DEDANS, "rowing-debout-poulie": ARRIERE,
  "elevation-frontale-barre": BAS, "elevation-frontale-poulie": BAS, "squat-large-barre": AVANT,
  "step-up-barre": AVANT, "squat-serre-barre": AVANT, "developpe-couche-large": AVANT, "rowing-debout-large": ARRIERE,
  "triceps-poulie-supination": [0, 0.7, 0.7], "developpe-assis-barre": AVANT,
  "squat-banc-barre": AVANT, "squat-banc-halteres": DEDANS, "squat-saute-barre": AVANT, "squat-barre-tete": [0, 1, 0],
  "rowing-barre-serre": ARRIERE, "tirage-vertical-supination": ARRIERE, "rowing-assis-large": BAS, "tirage-bras-tendus": [0, -0.7, -0.7],
  "squat-vitesse-barre": AVANT, "good-morning-assis": AVANT,
  "mollets-halteres": DEDANS, "developpe-epaules-assis-alterne": AVANT, "developpe-couche-smith": AVANT, "developpe-couche-serre-smith": AVANT,
  "extension-triceps-halteres": DEDANS, "squat-saute-halteres": DEDANS, "traction-assistee-supination": ARRIERE, "traction-mixte": [ARRIERE, "G"],
  "kickback-haltere": [DEDANS, "G"], "kickback-halteres-debout": DEDANS,
  "mollets-barre": AVANT, "squat-bulgare-barre": AVANT, "squat-genoux-barre": AVANT, "rowing-barre-supination": AVANT,
  "developpe-militaire-neutre": DEDANS, "developpe-epaules-assis-neutre": DEDANS, "developpe-militaire-alterne": AVANT,
  "developpe-militaire-un-bras": [AVANT, "G"], "rowing-debout-un-bras": [ARRIERE, "G"],
  "developpe-neutre-un-bras": [DEDANS, "G"], "developpe-kettlebell-un-bras": [AVANT, "G"], "developpe-kettlebell-alterne": AVANT,
  "developpe-kettlebell-assis": AVANT, "rowing-kettlebell-alterne": DEDANS,
  "militaire-smith": AVANT, "developpe-assis-smith": AVANT, "rowing-debout-smith": ARRIERE, "souleve-de-terre-smith": ARRIERE, "developpe-incline-smith": AVANT,
  "developpe-couche-smith-inverse": ARRIERE, "developpe-incline-smith-inverse": ARRIERE, "rowing-serre-smith": ARRIERE, "rowing-large-smith": ARRIERE,
  "mollets-assis-barre": BAS, "developpe-kettlebell": AVANT, "kickback-assis": DEDANS, "kickback-assis-un-bras": [DEDANS, "G"], "split-squat-barre": AVANT, "fente-croisee-halteres": DEDANS, "fente-laterale-halteres": DEDANS, "fente-laterale-barre": AVANT, "pullover-barre": AVANT, "hip-thrust-haltere": BAS, "hip-thrust-une-jambe-haltere": BAS, "pont-fessier-haltere": BAS, "fente-avant-kettlebells": DEDANS,
  "squat-sumo-kettlebell": ARRIERE, "squat-sumo-haltere": ARRIERE, "squat-sumo-barre": AVANT, "fente-avant-front": [0, 1, 0.3], "fente-arriere-front": [0, 1, 0.3], "split-squat-front": [0, 1, 0.3],
  "split-squat-goblet": DEDANS, "fente-arriere-goblet-kettlebell": DEDANS, "fente-laterale-goblet-kettlebell": DEDANS, "split-squat-goblet-kettlebell": DEDANS, "step-up-goblet-kettlebell": DEDANS, "rowing-kettlebells": DEDANS, "extension-nuque-kettlebell": DEDANS, "squat-banc-goblet-kettlebell": DEDANS, "pistol-squat-kettlebell": DEDANS, "split-squat-halteres": DEDANS, "floor-press-halteres": AVANT, "floor-press-barre": AVANT, "thruster-barre": AVANT, "rowing-sangles": DEDANS, "developpe-landmine-un-bras": [DEDANS, "G"], "developpe-landmine": DEDANS, "squat-landmine": DEDANS, "marche-sac": DEDANS, "souleve-roumain-sac": ARRIERE, "souleve-une-jambe-landmine": [DEDANS, "G"], "thruster-landmine": DEDANS, "rowing-landmine-un-bras": [DEDANS, "G"], "fente-arriere-landmine": DEDANS, "souleve-roumain-landmine": DEDANS, "developpe-sangles": BAS, "curl-sangles": ARRIERE, "extension-triceps-sangles": BAS, "rowing-debout-devant-poulie": DEDANS, "rowing-debout-devant-elastique": DEDANS, "rowing-incline-barre": ARRIERE, "rowing-penche-poulie": ARRIERE, "squat-poulie": DEDANS, "squat-elastique": DEDANS, "split-squat-elastique": DEDANS, "thruster-elastique": AVANT, "rowing-un-bras-elastique": [DEDANS, "G"], "fentes-elastique": DEDANS, "elevation-frontale-disque": DEDANS, "curl-disque": DEDANS, "rowing-disque": DEDANS, "marche-disque-tete": DEDANS, "russian-twist-medecine": DEDANS, "wall-ball": DEDANS, "fente-arriere-barre-tete": AVANT, "fente-avant-halteres-tete": DEDANS, "slam-medecine": DEDANS, "masse-pneu": DEDANS, "halo-disque": DEDANS, "souleve-une-jambe-kettlebell": [DEDANS, "G"], "souleve-une-jambe-halteres": DEDANS, "souleve-decale-halteres": ARRIERE, "souleve-decale-barre": ARRIERE, "souleve-valise-kettlebell": [DEDANS, "G"], "tirage-haut-sumo-kettlebell": ARRIERE, "tirage-haut-sumo-barre": ARRIERE, "fente-avant-medecine-tete": DEDANS, "squat-bucheron-medecine": DEDANS, "halo-medecine": DEDANS, "fente-arriere-disque-tete": DEDANS, "fente-avant-disque-tete": DEDANS, "squat-saute-elastique": DEDANS, "rowing-debout-un-bras-elastique": [ARRIERE, "G"], "developpe-un-bras-elastique": [AVANT, "G"], "fente-laterale-poulie": DEDANS, "floor-press-inverse-barre": ARRIERE, "extension-triceps-sol-halteres": DEDANS, "ecarte-sol-halteres": [-0.7, 0.7, 0], "fente-croisee-goblet": DEDANS, "squat-bulgare-goblet": DEDANS, "squat-sumo-goblet": DEDANS, "squat-banc-goblet": DEDANS, "chaise-mur-goblet": DEDANS, "developpe-genoux-un-bras": [AVANT, "G"], "ecarte-incline": [-0.7, 0.7, 0], "rowing-incline-halteres": DEDANS, "oiseau-incline": DEDANS, "developpe-decline-halteres": AVANT, "developpe-decline-barre": AVANT, "developpe-decline-marteau": DEDANS, "ecarte-decline": [-0.7, 0.7, 0], "developpe-genoux-un-bras-kettlebell": [AVANT, "G"], "souleve-terre-sumo-kettlebell": ARRIERE,
  "developpe-couche-neutre": DEDANS, "developpe-incline-neutre": DEDANS, "developpe-couche-serre-halteres": DEDANS, "developpe-couche-un-bras": [AVANT, "G"],
  "developpe-couche-poulie": AVANT, "developpe-incline-poulie": AVANT, "ecarte-poulie": [-0.7, 0.7, 0], "ecarte-incline-poulie": [-0.7, 0.7, 0], "ecarte-decline-poulie": [-0.7, 0.7, 0],
  "developpe-militaire-poulie": AVANT, "developpe-militaire-alterne-poulie": AVANT, "developpe-decline-poulie": AVANT, "souleve-de-terre-poulie": ARRIERE, "rowing-poulie-un-bras": [DEDANS, "G"], "developpe-incline-poulie-un-bras": [AVANT, "G"], "developpe-decline-poulie-un-bras": [AVANT, "G"], "ecarte-decline-poulie-un-bras": [[-0.7, 0.7, 0], "G"], "triceps-poulie-un-bras": [[0, -0.7, -0.7], "G"], "pull-through-poulie": DEDANS, "mollets-elastique": DEDANS, "tirage-genoux-elastique": AVANT, "tirage-genoux-un-bras-elastique": [AVANT, "G"], "tirage-serre-assis-elastique": DEDANS, "developpe-debout-elastique": DEDANS, "developpe-debout-alterne-elastique": DEDANS, "ecarte-debout-elastique": DEDANS, "triceps-elastique": [0, -0.7, -0.7], "tirage-bras-tendus-elastique": [0, -0.7, -0.7], "face-pull-elastique": DEDANS, "rowing-assis-elastique": DEDANS, "kickback-elastique": DEDANS, "elevation-laterale-elastique": [-0.6, -0.8, 0], "developpe-epaules-elastique": AVANT, "rowing-penche-elastique": DEDANS, "souleve-jambes-tendues-elastique": ARRIERE, "rowing-debout-elastique": ARRIERE, "kickback-poulie": [DEDANS, "G"], "kickback-poulie-debout": DEDANS, "mollets-poulie": DEDANS, "rowing-assis-un-bras": [DEDANS, "G"]
};
for (const [id, v] of Object.entries(ORIENTATION)) {
  const [paume, seul] = Array.isArray(v[0]) ? v : [v, null], ex = EXERCICES[id];
  for (const o of [ex, ex.erreur]) for (const k of (o && o.cles) || []) for (const c of seul ? [seul] : ["G", "D"]) {
    const b = k.bras && k.bras[c]; if (!b) continue;
    b.paume = paume; delete b.prono; delete b.main; delete b.auto;
  }
}

/* Poignet plié vers l'arrière (degrés négatifs) quand la rotation seule ne suffit pas : barre sur le dos, sur les hanches, poignées verticales. */
const POIGNET = { "good-morning": -40, "front-squat": -40, "pont-fessier-barre": -30, "hip-thrust-une-jambe": -30, "squat-barre": -40, "smith-squat": -40, "pec-deck": -40, "tirage-vertical": -20, "hip-thrust": -30, "hip-thrust-machine": -30,
  "kickback-machine": -30, "chest-press": -40, "face-pull": -30, "face-pull-elastique": -30, "oiseau-machine": -40, "fente-arriere-barre": -40, "fente-avant-barre": -40, "squat-large-barre": -40,
  "step-up-barre": -40, "squat-serre-barre": -40, "squat-banc-barre": -40, "squat-saute-barre": -40, "squat-vitesse-barre": -40, "good-morning-assis": -40,
  "mollets-barre": -40, "squat-bulgare-barre": -40, "squat-genoux-barre": -40, "split-squat-barre": -40, "fente-laterale-barre": -40,
  "hip-thrust-haltere": -30, "hip-thrust-une-jambe-haltere": -30, "pont-fessier-haltere": -30,
  "squat-sumo-barre": -40, "fente-avant-front": -40, "fente-arriere-front": -40, "split-squat-front": -40 };
for (const [id, w] of Object.entries(POIGNET)) for (const o of [EXERCICES[id], EXERCICES[id].erreur]) for (const k of (o && o.cles) || [])
  for (const c of ["G", "D"]) if (k.bras && k.bras[c]) k.bras[c].poignet = w;

/* Variantes pour l'appli : poses propres au mannequin femme (tête plus en arrière avec le chignon, poitrine plus large),
   et orientation des mains / poignet aussi sur ces poses-là (les tables ci-dessus ne lisent que ex.cles). */
for (const [id, f] of [["good-morning", k => { k.colonne.cou.flex = Math.max(k.colonne.cou.flex || 0, 14); }],
  ["rowing-debout", k => { for (const c of ["G", "D"]) k.bras[c].ik[2] += 3; }]])
  for (const o of [EXERCICES[id], EXERCICES[id].erreur]) o.clesFemme = o.cles.map(k => { const n = copie(k); f(n); return n; });
for (const id of ["pont-fessier-barre", "good-morning", "rowing-debout", "pont-fessier-haltere", "squat-sumo-barre"]) for (const o of [EXERCICES[id], EXERCICES[id].erreur]) {
  if (!o?.clesFemme) continue;
  o.clesFemme.forEach((k, i) => { for (const c of ["G", "D"]) { const ref = o.cles[i]?.bras?.[c], b = k.bras?.[c]; if (!ref || !b) continue;
    for (const champ of ["paume", "poignet"]) if (ref[champ] !== undefined) b[champ] = copie(ref[champ]);
    if (ref.paume) { delete b.prono; delete b.main; delete b.auto; } } });
}

/* LOT 76 pour l'appli : versions au bâton d'exercices à la barre (copiées après les tables d'orientation des mains, qu'elles gardent) */
for (const [id, base, nom] of [["good-morning-baton", "good-morning", "Good morning au bâton"], ["squat-tete-baton", "squat-barre-tete", "Squat bâton au-dessus de la tête"],
  ["elevation-frontale-baton", "elevation-frontale-barre", "Élévation frontale au bâton"]]) {
  const b = EXERCICES[base];
  EXERCICES[id] = { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: b.accessoires.map(a => a.type === "barre-olympique" ? { ...a, baton: true, l: 150 } : a) };
}

/* LOT 77 pour l'appli : barre hexagonale (trap bar) à la place des deux haltères, prise neutre aux côtés du corps */
for (const [id, base, nom] of [["souleve-terre-trap-bar", "souleve-terre-halteres", "Soulevé de terre à la barre hexagonale"], ["rowing-trap-bar", "rowing-halteres", "Rowing penché à la barre hexagonale"],
  ["squat-saute-trap-bar", "squat-saute-halteres", "Squat sauté à la barre hexagonale"]]) {
  const b = EXERCICES[base];
  EXERCICES[id] = { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: [...b.accessoires.filter(a => a.type !== "haltere"), { type: "barre-olympique", main: "2", hex: true }] };
}

/* LOT 78 pour l'appli : kettlebells à la place des haltères (kettlebell qui pend sous le poing, comme au rowing kettlebell) */
// Essayés puis retirés (kettlebell 2 à 7 cm dans les cuisses ou l'avant-bras, même mains écartées) : step-up, fente latérale, soulevé roumain, rowing penché, rowing debout
for (const [id, base, nom] of [["mollets-kettlebells", "mollets-halteres", "Mollets debout avec kettlebells"], ["elevations-laterales-assis-kettlebells", "elevations-laterales-assis", "Élévations latérales assis aux kettlebells"]]) {
  const b = EXERCICES[base], kettle = c => ({ ...copie(EXERCICES["rowing-kettlebell"].accessoires[1]), main: c });
  EXERCICES[id] = { ...copie(b), nom, recalageDe: b.recalageDe || base, accessoires: b.accessoires.map(a => a.type === "haltere" ? kettle(a.main) : a) };
}

/* LOT 79 pour l'appli : haussements d'épaules à la barre hexagonale (poignées aux côtés du corps) */
EXERCICES["haussement-trap-bar"] = { ...copie(EXERCICES["haussement-halteres"]), nom: "Haussements d'épaules à la barre hexagonale", recalageDe: "haussement-halteres",
  accessoires: [{ type: "barre-olympique", main: "2", hex: true }] };
for (const k of EXERCICES["haussement-trap-bar"].cles) for (const c of ["G", "D"]) { k.bras[c].ik[0] = c === "G" ? 28 : -28; k.bras[c].paume = [-1, 0, 0]; }

/* LOT 81 pour l'appli : versions à la barre EZ (même mouvement, barre coudée plus courte) */
for (const [id, base, nom] of [["curl-ez", "curl-barre", "Curl à la barre EZ"], ["curl-ez-large", "curl-barre-large", "Curl à la barre EZ, prise large"],
  ["barre-front-ez", "barre-front", "Barre au front à la barre EZ"], ["developpe-serre-ez", "developpe-couche-serre", "Développé couché prise serrée à la barre EZ"],
  ["curl-poignets-ez", "curl-poignets-barre", "Curl des poignets assis à la barre EZ"], ["curl-poignets-inverse-ez", "curl-poignets-inverse-barre", "Curl des poignets inversé à la barre EZ"],
  ["rowing-debout-ez", "rowing-debout", "Rowing debout à la barre EZ"], ["rowing-ez-supination", "rowing-barre-supination", "Rowing penché en supination à la barre EZ"],
  ["pullover-ez", "pullover-barre", "Pullover à la barre EZ"]]) {   // extension derrière la nuque essayée : la barre coudée touche le bras (1,2 cm)
  const b = EXERCICES[base];
  EXERCICES[id] = { ...copie(b), nom, recalageDe: b.recalageDe || base, ecartsDe: base, accessoires: b.accessoires.map(a => a.type === "barre-olympique" ? { ...a, ez: true } : a) };
}

/* Recalage automatique (mannequin/outils/verifier.js --recaler [ids] homme|femme) : hauteur et inclinaison du corps, et appuis en
   cinématique inverse, ajustés image clé par image clé et pour chaque mannequin, afin que mains et pieds touchent leur surface
   sans la traverser. ex.cles (homme) et ex.clesFemme ; même chose dans ex.erreur. */
const recaler = (cles, corr) => cles.map((k, i) => {
  const c = corr && corr[i]; if (!c) return k;
  const n = copie(k);
  n.racine.p[1] += c.dy || 0;
  if (c.da) n.racine.r[c.axe] += c.da;
  for (const [chemin, d] of Object.entries(c.ik || {})) { const [a, b] = chemin.split("."); n[a][b].ik[1] += d; }
  return n;
});
/* Écarts (verifier.js --ecarter) : la main qui tient un haltère, une barre ou une poignée s'écarte juste assez pour que l'objet
   ne traverse pas le corps (cible IK en cm, ou abduction et flexion d'épaule en degrés). Propres à chaque exercice et mannequin. */
const ecarter = (cles, corr) => cles.map((k, i) => {
  const c = corr && corr[i]; if (!c || c.echec) return k;
  const n = copie(k);
  for (const [chemin, d] of Object.entries(c)) {
    const [a, b] = chemin.split("."), m = n[a][b];
    if (Array.isArray(d)) d.forEach((x, j) => { m.ik[j] += x; });
    else { m.fk.abd = (m.fk.abd || 0) + d.abd; m.fk.flex = (m.fk.flex || 0) + d.flex; }
  }
  return n;
});
const brut = import.meta.url.includes("brut"), sansEcart = brut || import.meta.url.includes("sans-ecart");
for (const [id, ex] of Object.entries(EXERCICES)) for (const [variante, o] of [["normal", ex], ["erreur", ex.erreur]]) {
  if (!o || !o.cles) continue;
  const base = o.cles, baseF = o.clesFemme || base;     // clesFemme écrites à la main : propres au mannequin femme
  const r = ex.recalageDe || id;          // variante avec poids (squat-barre) : mêmes appuis que l'exercice d'origine
  o.cles = brut ? base : recaler(base, RECALAGE.homme?.[r]?.[variante]);
  o.clesFemme = brut ? baseF : recaler(baseF, (RECALAGE.femme?.[r] || RECALAGE.homme?.[r])?.[variante]);
  const ec = g => ECARTS[g]?.[id] || ECARTS[g]?.[ex.ecartsDe];   // variante copiée (barre EZ…) : mêmes écarts que l'exercice d'origine, sauf les siens
  if (!sansEcart) { o.cles = ecarter(o.cles, ec("homme")?.[variante]); o.clesFemme = ecarter(o.clesFemme, ec("femme")?.[variante]); }
}
