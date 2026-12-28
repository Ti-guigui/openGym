/* L'Atelier : mannequin 3D articulé (unités : cm, sol à y = 0, le mannequin regarde vers +Z, sa gauche est +X).
   Squelette à angles limités + cinématique inverse à deux os pour poser mains et pieds exactement où il faut.
   Les muscles sont des volumes posés sur les os : ils s'allument en rouge (principaux) ou rouge clair (secondaires).
   Peau : un corps humain lisse (homme ou femme, MPFB / MakeHuman, CC0) recalé sur ce squelette (corps-homme.bin, corps-femme.bin) ;
   ses zones musculaires s'allument directement sur la peau. Si le fichier manque, le mannequin en volumes reste. */
import * as THREE from "./three.module.min.js";
import { FORMES } from "./materiel.js";

const D = Math.PI / 180;

/* Corps lisses : positions Int16 (1/20 cm), 4 os + 4 poids (Uint8), muscle (n°, force) + tenue (Uint8), triangles Uint16.
   Les os sont dans l'ordre OS_PEAU ; au repos, chaque os est à la position REPOS (racine à l'origine, aucune rotation). */
const OS_PEAU = ["bassin", "lomb", "thorax", "cou", "tete", "epauleG", "coudeG", "poignetG", "epauleD", "coudeD", "poignetD",
  "hancheG", "genouG", "chevilleG", "hancheD", "genouD", "chevilleD", "doigtsG", "phalG", "doigtsD", "phalD", "pouceG", "pouceD"];
/* Articulations des doigts au repos (jointures, phalanges ; G puis D), lues en fin de fichier quand elles y sont. */
const DOIGTS_DEF = [[15.8, -22.6, -0.8], [15, -26.2, 0.2], [-15.8, -22.6, -0.8], [-15, -26.2, 0.2], [19.6, -16.5, 2.2], [-19.6, -16.5, 2.2]];
export const MODELES = {};
async function lireModele(nom) {
  const r = await fetch(new URL(`./corps-${nom}.bin`, import.meta.url));
  if (!r.ok) throw new Error(r.status);
  const b = await r.arrayBuffer(), dv = new DataView(b), nv = dv.getUint32(4, true), ni = dv.getUint32(8, true);
  let o = 12;
  const pos = new Int16Array(b, o, nv * 3); o += nv * 6;
  const idx = new Uint8Array(b, o, nv * 4); o += nv * 4;
  const pds = new Uint8Array(b, o, nv * 4); o += nv * 4;
  const mus = new Uint8Array(b, o, nv * 3); o += nv * 3;
  const tri = new Uint16Array(b, o, ni); o += ni * 2;
  let doigts = null;
  const nd = Math.min(6, Math.floor((b.byteLength - o) / 12));
  if (nd >= 4) doigts = Array.from({ length: nd }, (_, j) => [0, 1, 2].map(c => dv.getFloat32(o + (j * 3 + c) * 4, true)));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(pos, v => v / 20), 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Uint16Array.from(idx), 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(Float32Array.from(pds, v => v / 255), 4));
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  g.computeVertexNormals();
  return { g, mus, nv, doigts };
}
/* Scènes habillées (visage et cheveux peints) : corps-*.bin. */
export async function chargerCorps() {
  try { [MODELES.homme, MODELES.femme] = await Promise.all([lireModele("homme"), lireModele("femme")]); }
  catch (e) { /* hors ligne ou fichier absent : mannequin en volumes */ }
}
/* Exercices : manga-*.bin (corps musclé, tête et cheveux façon manga, outils/manga.py) + cartes d'anatomie partagées par les deux corps. Format en tête de manga.py. */
const GRIS = [192, 195, 201];                               // peau des exercices
async function lireAthlete(nom) {
  const r = await fetch(new URL(`./manga-${nom}.bin`, import.meta.url));
  if (!r.ok) throw new Error(r.status);
  const b = await r.arrayBuffer(), [, nv, ni, nc, nci, qv, qi, ns, nsi] = new Uint32Array(b.slice(0, 36)), attache = Array.from(new Float32Array(b.slice(36, 48)));
  let o = 48;
  const lire = (T, n) => { const a = new T(b.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; };
  const L = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);     // teintes sRGB -> linéaire
  const g = new THREE.BufferGeometry(), c = new THREE.BufferGeometry(), A = (a, n, norme) => new THREE.BufferAttribute(a, n, norme);
  g.setAttribute("position", A(Float32Array.from(lire(Int16Array, nv * 3), v => v / 20), 3));
  g.setAttribute("normal", A(lire(Int8Array, nv * 3), 3, true));
  g.setAttribute("uv", A(lire(Uint16Array, nv * 2), 2, true));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Uint16Array.from(lire(Uint8Array, nv * 4)), 4));
  g.setAttribute("skinWeight", A(Float32Array.from(lire(Uint8Array, nv * 4), v => v / 255), 4));
  const teinte = lire(Uint8Array, nv * 2), rvb = new Float32Array(nv * 3), buste = new Float32Array(nv);                       // ombre des plis ; tronc et jambes (tenue)
  for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) rvb[i * 3 + j] = L[Math.min(255, Math.round(GRIS[j] * teinte[i * 2] / 230))]; buste[i] = teinte[i * 2 + 1] / 255; }
  g.setAttribute("color", A(rvb, 3)); g.setAttribute("buste", A(buste, 1));
  c.setAttribute("position", A(Float32Array.from(lire(Int16Array, nc * 3), (v, i) => v / 300 - (i % 3 === 1 ? 55 : 0)), 3));   // repère de l'os de la tête (y = 55 au repos)
  c.setAttribute("normal", A(lire(Int8Array, nc * 3), 3, true));
  c.setAttribute("color", A(Float32Array.from(lire(Uint8Array, nc * 3), v => L[v]), 3));
  if (o % 4) o += 4 - o % 4;
  const f = lire(Float32Array, 18), doigts = Array.from({ length: 6 }, (_, j) => Array.from(f.slice(j * 3, j * 3 + 3)));
  g.setIndex(A(lire(Uint16Array, ni), 1)); const ic = lire(Uint16Array, nci); c.setIndex(A(ic.slice(0, qi * 3), 1));
  const m = { g, nv, doigts, cheveux: c, athlete: true };
  if (qi * 3 < nci) {                      // queue de cheval : à part, dans le repère de son attache, pour pendre avec la pesanteur
    const q = m.queue = new THREE.BufferGeometry(); m.attache = [attache[0], attache[1] - 55, attache[2]];
    for (const n of ["position", "normal", "color"]) { const a = c.attributes[n]; q.setAttribute(n, A(a.array.slice(qv * 3), 3, a.normalized)); }
    q.translate(...m.attache.map(v => -v)); q.setIndex(A(ic.slice(qi * 3).map(v => v - qv), 1));
  }
  if (ns) {                                // short : coque qui reprend les cartes et les os du sommet de peau le plus proche
    const h = m.short = new THREE.BufferGeometry(), ps = Float32Array.from(lire(Int16Array, ns * 3), v => v / 20), de = lire(Uint16Array, ns), it = lire(Uint16Array, nsi), no = lire(Int8Array, ns * 3);
    h.setAttribute("position", A(ps, 3)); h.setAttribute("normal", A(no, 3, true)); h.setIndex(A(it, 1));
    for (const n of ["uv", "skinIndex", "skinWeight", "color", "buste"]) { const a = g.attributes[n], t = a.itemSize, v = new a.array.constructor(ns * t); de.forEach((d, i) => { for (let j = 0; j < t; j++) v[i * t + j] = a.array[d * t + j]; }); h.setAttribute(n, A(v, t, a.normalized)); }
  }
  return m;
}
let cartes;                                                 // relief et zones : communs aux deux corps, chargés une fois
async function lireCartes(carte) {
  const [relief, zones] = await Promise.all([carte("relief-manga.webp"), carte("zones-manga.png")]);
  relief.anisotropy = 4;
  const zonesN = zones.clone();                       // le n° de muscle ne s'interpole pas
  zonesN.minFilter = zonesN.magFilter = THREE.NearestFilter; zonesN.generateMipmaps = false; zonesN.needsUpdate = true;
  return { relief, zonesL: zones, zonesN };
}
/* Charge les deux corps, ou seulement ceux demandés : le lecteur ne prend l'autre que si on change de mannequin. */
export async function chargerAthletes(genres = ["homme", "femme"]) {
  const tl = new THREE.TextureLoader(), carte = n => tl.loadAsync(new URL(`./${n}`, import.meta.url).href);
  try {
    await Promise.all(genres.filter(n => !MODELES[n]?.athlete).map(async n => {
      const [m, c, visage] = await Promise.all([lireAthlete(n), cartes ||= lireCartes(carte), carte(`visage-${n}.webp`)]);
      visage.colorSpace = THREE.SRGBColorSpace; visage.anisotropy = 8;
      MODELES[n] = Object.assign(m, c, { visage });
    }));
  } catch (e) { cartes = null; /* hors ligne ou fichier absent : mannequin en volumes */ }
}

export const COULEURS = { peau: 0xd5d9dd, muscle: 0xc3c9cf, principal: 0xd9200f, secondaire: 0xd98a0c, erreur: 0xf08a00, accessoire: 0x8c959c, bois: 0xa07a52 };

/* Limites articulaires (degrés) : le mannequin ne peut pas plier un genou ou un coude à l'envers. */
const LIMITES = {
  lomb: { flex: [-30, 60], lat: [-25, 25], rot: [-30, 30] },
  thorax: { flex: [-25, 45], lat: [-20, 20], rot: [-35, 35] },
  cou: { flex: [-50, 60], lat: [-35, 35], rot: [-70, 70] },
  epaule: { flex: [-60, 180], abd: [-30, 180], rot: [-90, 90] },
  coude: { flex: [0, 150] },
  poignet: { flex: [-70, 80], dev: [-25, 25] },
  prono: [-30, 180],              // rotation de l'avant-bras depuis la paume vers l'avant : 90 = prise neutre, 180 = paume vers l'arrière (pronation complète), partagée entre coude et poignet
  doigts: [0, 100], phal: [0, 110],
  hanche: { flex: [-30, 130], abd: [-25, 60], rot: [-40, 40] },
  genou: { flex: [0, 155] },
  cheville: { flex: [-50, 30] }
};
const borne = (v, [a, b]) => Math.max(a, Math.min(b, v));

/* Volumes musculaires : [nom, os, centre, rayons]. Ils affleurent la peau de 1 à 2 cm : un relief, pas des boules. */
const MUSCLES = [
  ["pectoraux", "thorax", [8, 19, 7.4], [8, 6, 3.6]],
  ["abdominaux", "lomb", [3.4, 8, 7.4], [3.4, 10, 2.6]],
  ["obliques", "lomb", [10.6, 7, 3], [3.2, 8, 5.4]],
  ["dorsaux", "thorax", [9.5, 13, -7.4], [6, 10.5, 3.6]],
  ["trapezes", "thorax", [6, 27, -4], [7, 4.5, 4.2]],
  ["lombaires", "lomb", [3.6, 4, -7.6], [3.2, 8.5, 2.6]],
  ["fessiers", "bassin", [7.5, -5, -6.6], [7.4, 8, 5]],
  ["flechisseurs", "bassin", [7, -4, 7.2], [3.2, 5.5, 2.8]],
  ["deltoides", "brasH", [0, -3, 0], [5.6, 7, 5.6]],
  ["biceps", "brasH", [0, -15, 1.8], [3.4, 9, 3.2]],
  ["triceps", "brasH", [0, -14, -1.9], [3.6, 10, 3.2]],
  ["avant-bras", "brasB", [0, -8, 0.3], [4.1, 9, 3.9]],
  ["quadriceps", "cuisse", [0, -20, 2.6], [6.6, 17, 5.2]],
  ["ischios", "cuisse", [0, -22, -2.6], [6.2, 16, 5.2]],
  ["adducteurs", "cuisse", [-3.2, -14, 0.2], [4.2, 11, 4.8]],
  ["mollets", "jambe", [0, -12, -2.4], [4.2, 10, 3.8]],
  ["tibial", "jambe", [0.6, -18, 2.6], [2.2, 12, 2.8]]
];
export const NOMS_MUSCLES = {
  pectoraux: "Pectoraux", abdominaux: "Abdominaux", obliques: "Obliques", dorsaux: "Grand dorsal", trapezes: "Trapèzes",
  lombaires: "Lombaires", fessiers: "Fessiers", flechisseurs: "Fléchisseurs de hanche", deltoides: "Épaules (deltoïdes)",
  biceps: "Biceps", triceps: "Triceps", "avant-bras": "Avant-bras", quadriceps: "Quadriceps", ischios: "Ischio-jambiers",
  adducteurs: "Adducteurs", mollets: "Mollets", tibial: "Jambier antérieur"
};

function ellipsoide(mat, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
  m.scale.set(r[0], r[1], r[2]);
  return m;
}

function cone(mat, r1, r2, l) {          // segment effilé le long de -Y, avec des rotules aux deux bouts
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, l, 20), mat); c.position.y = -l / 2; g.add(c);
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1, 20, 14), mat); g.add(s1);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(r2, 20, 14), mat); s2.position.y = -l; g.add(s2);
  return g;
}

const PENTE_DOIGTS = 20;   // degrés : pente de la ligne des jointures (mesurée sur la peau des mannequins réalistes)
export function creerCorps(genre = "homme") {
  const matPeau = new THREE.MeshStandardMaterial({ color: COULEURS.peau, roughness: 0.72 });
  const os = {}, muscles = {};
  const J = (nom, parent, x, y, z) => { const g = new THREE.Group(); g.name = nom; g.position.set(x, y, z); parent.add(g); os[nom] = g; return g; };
  const E = (parent, r, x, y, z) => { const m = ellipsoide(matPeau, r); m.position.set(x, y, z); parent.add(m); return m; };

  const racine = new THREE.Group(); racine.name = "racine"; os.racine = racine;
  const bassin = J("bassin", racine, 0, 0, 0);
  E(bassin, [15, 10, 10.5], 0, -1.5, 0);
  const lomb = J("lomb", bassin, 0, 5, 0);
  E(lomb, [13, 11, 9.5], 0, 7, 0.4);
  const thorax = J("thorax", lomb, 0, 12, 0);
  E(thorax, [16.5, 16, 10.5], 0, 15, 0);
  E(thorax, [18.5, 5.5, 8], 0, 26, -0.5);            // ligne des épaules
  const cou = J("cou", thorax, 0, 30, -0.5);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 10, 18), matPeau); c.position.y = 4; cou.add(c);
  const tete = J("tete", cou, 0, 8, 0.5);
  E(tete, [8.6, 11, 9.8], 0, 10, 1);
  E(tete, [6.2, 4.5, 6], 0, 3.5, 4);                 // mâchoire
  E(tete, [1.8, 2.2, 1.8], 0, 9.5, 10.6);            // nez : repère de l'orientation du visage

  for (const [cote, s] of [["G", 1], ["D", -1]]) {
    const ep = J("epaule" + cote, thorax, 17 * s, 26, 0); ep.userData.y0 = ep.position.y;   // y0 : hauteur de repos (haussement d'épaules : bras.hausse)
    ep.add(cone(matPeau, 4.8, 3.9, 29)); os["brasH" + cote] = ep;
    const co = J("coude" + cote, ep, 0, -29, 0);
    co.add(cone(matPeau, 3.9, 2.9, 25)); os["brasB" + cote] = co;
    const po = J("poignet" + cote, co, 0, -25, 0);
    const dj = (MODELES[genre] && MODELES[genre].doigts) || DOIGTS_DEF, i0 = cote === "G" ? 0 : 2;
    // la ligne des jointures du maillage descend de l'auriculaire vers l'index : l'axe de pliage des doigts suit cette pente
    const doi = J("doigts" + cote, po, dj[i0][0] - 17 * s, dj[i0][1] + 11, dj[i0][2]);
    doi.userData.pente = -PENTE_DOIGTS * s * D; doi.rotation.set(0, 0, doi.userData.pente, "ZXY");
    J("phal" + cote, doi, 0, 0, 0).position.set(dj[i0 + 1][0] - dj[i0][0], dj[i0 + 1][1] - dj[i0][1], dj[i0 + 1][2] - dj[i0][2])
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), -doi.userData.pente);
    const pj = (dj[cote === "G" ? 4 : 5] || DOIGTS_DEF[cote === "G" ? 4 : 5]);
    J("pouce" + cote, po, pj[0] - 17 * s, pj[1] + 11, pj[2]);
    E(po, [3.9, 6.5, 1.9], 0, -6.5, 0.4);             // paume et doigts
    E(po, [1.4, 3.6, 1.4], -3.4 * s, -4, 1.6).rotation.z = 0.5 * s;   // pouce
    const ha = J("hanche" + cote, bassin, 9 * s, -4, 0);
    ha.add(cone(matPeau, 7.6, 5.3, 44)); os["cuisse" + cote] = ha;
    const ge = J("genou" + cote, ha, 0, -44, 0);
    ge.add(cone(matPeau, 5.3, 3.6, 43)); os["jambe" + cote] = ge;
    const ch = J("cheville" + cote, ge, 0, -43, 0);
    E(ch, [4.4, 3.6, 12.5], 0, -4.4, 6.5);            // pied
    E(ch, [3.8, 3.4, 4], 0, -4.2, -2.5);              // talon
  }
  for (const [nom, osNom, ctr, r] of MUSCLES) {
    muscles[nom] = [];
    for (const [cote, s] of [["G", 1], ["D", -1]]) {
      const parent = os[osNom + cote] || os[osNom];
      const m = ellipsoide(new THREE.MeshStandardMaterial({ color: COULEURS.muscle, roughness: 0.6 }), r);
      m.position.set(ctr[0] * s, ctr[1], ctr[2]);
      parent.add(m);
      muscles[nom].push(m);
    }
  }
  const k = { racine, os, muscles, matPeau, genre };
  const modele = MODELES[genre];
  if (modele) (modele.athlete ? athlete : peau)(k, modele, genre);
  return k;
}

/* Peau lisse : maillage animé par les os du mannequin (les volumes sont masqués, le squelette et les poses ne changent pas). */
/* Personnages habillés des scènes fixes. Teintes par sommet (3e octet) : 1 short, 2 brassière, puis le visage : 3 blanc de l'œil, 4 iris, 5 pupille, 6 cheveux, 7 sourcils, 8 lèvres. */
const TENUE = { 1: 0x2a2f3a, 2: 0x2a2f3a, 3: 0xeee9e2, 4: 0x5b3a22, 5: 0x101010, 6: 0x2e2119, 7: 0x2e2119, 8: 0xa8625a };
const CHEVEUX = { homme: 0x2e2119, femme: 0x3b2618 };
const VISAGE = 3;            // codes ≥ 3 : le visage, jamais recouvert par l'habit
function attacher(k, g, mat) {
  k.racine.updateMatrixWorld(true);
  k.racine.traverse(o => { if (o.isMesh) o.visible = false; });
  const bones = OS_PEAU.map(n => k.os[n]);
  const squelette = new THREE.Skeleton(bones, bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert()));
  const m = new THREE.SkinnedMesh(g, mat);
  m.bindMode = "detached"; m.bind(squelette, new THREE.Matrix4());
  m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.updateMatrixWorld = () => {};            // les os portent déjà la position du corps : la peau reste au repère monde
  m.name = "peau"; k.racine.add(m);
  return m;
}
/* Les doigts du maillage sont modelés écartés : repliés autour d'un seul axe, ils partiraient chacun de leur côté.
   On les resserre une fois, au chargement, vers l'axe de la main, d'autant plus qu'on s'éloigne des jointures (la paume ne bouge pas). */
const SERRER_DOIGTS = 0.3;
function serrerDoigts(g) {
  const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  for (const [os, s] of [[[17, 18], 1], [[19, 20], -1]]) {
    const idx = [];
    for (let i = 0; i < P.count; i++) {
      let bw = 0, o = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > bw) { bw = w; o = si.getComponent(i, j); } }
      if (os.includes(o)) idx.push(i);
    }
    if (!idx.length) continue;
    const a = -PENTE_DOIGTS * s * D, L = [Math.cos(a), Math.sin(a)], F = [Math.sin(a), -Math.cos(a)];   // ligne des jointures, sens des doigts
    let cx = 0, cy = 0; for (const i of idx) { cx += P.getX(i); cy += P.getY(i); } cx /= idx.length; cy /= idx.length;
    let t0 = Infinity; for (const i of idx) t0 = Math.min(t0, (P.getX(i) - cx) * F[0] + (P.getY(i) - cy) * F[1]);
    for (const i of idx) {
      const dx = P.getX(i) - cx, dy = P.getY(i) - cy, lat = dx * L[0] + dy * L[1], t = dx * F[0] + dy * F[1] - t0;
      const k = SERRER_DOIGTS * Math.min(1, t / 9) * lat;
      P.setXY(i, P.getX(i) - k * L[0], P.getY(i) - k * L[1]);
    }
  }
  P.needsUpdate = true;
}
function peau(k, modele, genre) {
  const g = modele.g.clone();
  if (SERRER_DOIGTS) serrerDoigts(g);
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(modele.nv * 3), 3));
  const m = attacher(k, g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 }));
  Object.assign(k, { peau: m, modele, genre });
  if (genre === "femme") chignon(k);
  teinter(k, { });
}

/* Chignon de la femme (le reste des cheveux est peint sur le crâne) : seulement pour les personnages habillés. */
function chignon(k) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: CHEVEUX.femme, roughness: 0.85 }));
  m.scale.set(4.6, 4.2, 4.0);
  m.position.set(0, CHIGNON[1] - 55, CHIGNON[2]);            // repère de l'os de la tête (articulation à y = 55)
  m.name = "chignon"; k.os.tete.add(m); k.chignon = m;
}
const CHIGNON = [0, 73.5, -8.6];

/* Couleur de chaque sommet : peau et habits. */
function teinter(k, habits) {
  const { mus, nv } = k.modele, g = k.peau.geometry, col = g.attributes.color.array, si = g.attributes.skinIndex.array;
  const c = new THREE.Color(), tons = {};
  const ton = hex => tons[hex] || (tons[hex] = new THREE.Color(hex));
  const cheveux = habits.cheveux || CHEVEUX[k.genre];
  for (let i = 0; i < nv; i++) {
    const f = mus[i * 3 + 1] / 255, t = mus[i * 3 + 2];
    if (t >= 6) c.copy(ton(habits.peau ?? COULEURS.peau)).lerp(ton(t === 8 ? TENUE[8] : cheveux), f);
    else if (t >= VISAGE) c.copy(ton(TENUE[t]));
    else c.copy(ton(habits[ZONES[OS_PEAU[si[i * 4]]]] ?? habits.peau ?? COULEURS.peau));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.attributes.color.needsUpdate = true;
}

/* Corps des exercices : gris neutre, visage dessiné façon manga. L'anatomie vient de deux cartes cuites par outils/cuire.py (atlas Z-Anatomy) :
   relief-manga.webp (sillons, adoucis par outils/manga.py), zones-manga.png (R = n° de muscle × 10, G = distance au bord, B = short / brassière).
   Chaque muscle s'allume côté par côté : activation[n] = (gauche, droite), de 0 (éteint) à 1 (pleine charge). */
const ATHLETE = { tissu: 0x2b2c2f, menton: { homme: [54.9, 5.4, 1.05], femme: [56.8, 3.8, 1.03] } };   // menton : hauteur, axe du crâne, échelle (BASE et ECH de manga.py)
function athlete(k, modele, genre) {
  const u = {
    zonesN: { value: modele.zonesN }, zonesL: { value: modele.zonesL }, visage: { value: modele.visage }, menton: { value: new THREE.Vector3(...ATHLETE.menton[genre]) },
    femme: { value: genre === "femme" ? 1 : 0 }, tissu: { value: new THREE.Color(ATHLETE.tissu) },
    activation: { value: Array.from({ length: MUSCLES.length + 1 }, () => new THREE.Vector2()) },
    teinte: { value: Array.from({ length: MUSCLES.length + 1 }, () => new THREE.Color()) }
  };
  const matiere = coque => {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: coque ? 0.85 : 0.52, metalness: 0, bumpMap: modele.relief, bumpScale: 1.5, side: coque ? THREE.DoubleSide : THREE.FrontSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { coque: { value: coque ? 1 : 0 } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float buste; varying vec3 vRepos; varying float vBuste;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRepos = position; vBuste = buste;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform sampler2D zonesN, zonesL, visage; uniform float femme; uniform vec3 tissu; uniform vec3 menton; uniform float coque;
      uniform vec2 activation[${MUSCLES.length + 1}]; uniform vec3 teinte[${MUSCLES.length + 1}];
      varying vec3 vRepos; varying float vBuste; vec3 lueurMuscle; float dessin;
      float hasard(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x), mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y); }
      // coordonnées (en travers, le long) des fibres de chaque muscle, au repos, en cm
      vec2 eventail(vec2 p, vec2 o) { vec2 d = p - o; return vec2(atan(d.x, d.y) * 11.0, length(d)); }
      vec2 fibre(int n, vec3 p) {
        float x = abs(p.x);
        if (n == 1) return eventail(vec2(x, p.y), vec2(18.0, 40.0));                                          // pectoral : éventail vers l'épaule
        if (n == 2 || n == 6) return vec2(x, p.y);                                                            // grand droit, lombaires
        if (n == 3) return vec2(p.y * 0.8 + x * 0.35 + p.z * 0.5, x - p.y);                                    // obliques
        if (n == 4) return eventail(vec2(x, p.y), vec2(17.0, 40.0));                                          // grand dorsal
        if (n == 5) return eventail(vec2(x, p.y), vec2(17.0, 45.0));                                          // trapèze
        if (n == 7) return vec2(p.y * 0.8 + x * 0.6, x - p.y);                                                // fessiers
        if (n == 9) return vec2(atan(p.x - sign(p.x) * 17.0, p.z) * (3.0 + 0.12 * (p.y - 28.0)) * 1.6, p.y);   // deltoïde
        if (n <= 12) { return vec2(atan(p.x - sign(p.x) * 17.0, p.z) * 4.2, p.y); }                           // bras
        float a = atan(p.x - sign(p.x) * 9.0, p.z) * (n >= 16 ? 5.0 : 7.0);
        return vec2(a + (n == 13 ? 0.16 * abs(a) * (p.y + 30.0) * 0.12 : 0.0), p.y);                          // jambes ; quadriceps penné
      }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 zl = texture2D(zonesL, vBumpMapUv).rgb;
      int zid = int(texture2D(zonesN, vBumpMapUv).r * 25.5 + 0.5);
      // atlas corrigé : bas de la nuque au trapèze, poignet à l'avant-bras, bas de la poitrine de la femme au pectoral
      float nuque = vRepos.z < 0.0 ? 1.0 - smoothstep(3.5, 7.0, length(vRepos.xy - vec2(0.0, 42.0))) : 0.0;
      if (nuque > 0.0) { if (zid == 4) zid = 5; zl.g = max(zl.g, nuque); }
      if (zid == 11 && vRepos.y < 6.0) zid = 12;
      if (femme > 0.5 && vRepos.z > 3.0 && vBuste > 0.5) {
        if (zid == 1 || (zid == 2 && vRepos.y > 25.0)) zl.g = max(zl.g * step(33.0, vRepos.y), smoothstep(0.0, 2.0, vRepos.y - 25.0) * smoothstep(0.0, 1.0, abs(vRepos.x)));
        else if (zid == 2) zl.g = min(zl.g, smoothstep(0.0, 2.0, 25.0 - vRepos.y));
        if (zid == 2 && vRepos.y > 25.0) zid = 1;
      }
      float cav = max(smoothstep(0.12, 0.6, texture2D(bumpMap, vBumpMapUv).r), nuque);
      float ax = abs(vRepos.x), enTenue = femme * smoothstep(-0.12, 0.12, min(6.0 - vRepos.y, vRepos.y + 25.0)) * smoothstep(0.45, 0.55, vBuste);   // short moulant (femme) ; celui de l'homme est une coque à part
      if (femme < 0.5 && coque < 0.5) enTenue = smoothstep(-24.6, -24.4, vRepos.y) * smoothstep(3.4, 3.2, vRepos.y) * smoothstep(0.45, 0.55, vBuste);          // sous la coque : même tissu, aucun jour possible
      if (femme > 0.5 && vRepos.y >= 15.0) {              // brassière : bande sous la poitrine, encolure ronde, bretelles
        float haut, dehors, hd, dd, cote = smoothstep(-4.0, 3.0, vRepos.z);
        { haut = ax > 9.0 ? 60.0 : 34.0 + 13.0 * pow(ax / 7.4, 3.6); dehors = mix(17.5, 11.2, smoothstep(30.5, 39.0, vRepos.y)); }
        { hd = 41.0 + ax * 1.35; dd = mix(17.5, 5.6, smoothstep(28.5, 36.0, vRepos.y)) + 5.2 * smoothstep(37.0, 46.0, vRepos.y); }                     // dos nageur
        haut = mix(hd, haut, cote); dehors = mix(dd, dehors, cote);
        float b = min(min(vRepos.y - 22.6, haut - vRepos.y), dehors - ax);
        enTenue = smoothstep(-0.12, 0.12, b) * smoothstep(0.22, 0.32, vBuste);
      }
      float act = (vRepos.x >= 0.0 ? activation[zid].x : activation[zid].y) * smoothstep(0.02, 0.2, zl.g);
      // le short reste en place : il ne s'ouvre que sur les fessiers, au bas des cuisses, et sur les fléchisseurs quand ils sont le muscle principal
      if (vBuste > 0.3 && vRepos.y < 5.0 && zid != 7) act *= zid == 8 ? step(teinte[8].g, 0.1) : zid >= 13 ? smoothstep(-16.8, -17.0, vRepos.y + 0.12 * ax) : smoothstep(3.8, 4.0, vRepos.y);
      vec2 cuisse = max(activation[13], max(activation[14], activation[15]));       // cuisse au travail : le bas du short remonte d'un seul trait
      float ourlet = (vRepos.x >= 0.0 ? cuisse.x : cuisse.y) > 0.02 && vRepos.y + 0.12 * ax < -16.9 ? 1.0 : 0.0;
      enTenue *= (1.0 - ourlet) * (1.0 - smoothstep(0.0, 0.06, act));          // le tissu s'efface sur un muscle allumé, sans l'assombrir
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.86, 1.02, cav), tissu, enTenue);
      if (coque > 0.5) {                                   // short : s'ouvre au-dessus des muscles qui travaillent
        if (act > 0.03 || ourlet > 0.5) discard;
        enTenue = 1.0; float ceinture = smoothstep(1.4, 1.7, vRepos.y);
        diffuseColor.rgb = tissu * mix(1.0, 0.72 + 0.4 * abs(sin(atan(vRepos.x, vRepos.z) * 46.0)), ceinture) * (1.0 - 0.5 * smoothstep(-25.1, -25.25, vRepos.y) * smoothstep(-25.5, -25.35, vRepos.y));
      }
      // muscle qui travaille : fibres orientées, tendons clairs aux extrémités, lueur qui monte avec l'effort
      vec3 tn = teinte[zid]; vec2 fb = fibre(zid, vRepos);
      float brin = 0.55 * bruit(vec2(fb.x * 3.4, fb.y * 0.16)) + 0.45 * bruit(vec2(fb.x * 7.5 + 9.0, fb.y * 0.3)), sillon = smoothstep(0.30, 0.52, brin), tendon = 1.0 - smoothstep(0.08, 0.62, zl.g + 0.35 * (brin - 0.5));
      vec3 chair = mix(tn * 0.62, tn, sillon) + vec3(0.10, 0.06, 0.05) * smoothstep(0.62, 0.8, brin);
      chair = mix(chair, mix(vec3(0.62, 0.50, 0.47), vec3(0.80, 0.70, 0.66), sillon), tendon * 0.72);
      float force = smoothstep(0.0, 0.5, act);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.6 + tn * 0.18, chair, smoothstep(0.05, 0.75, act)) * mix(0.8, 1.0, cav), force);
      lueurMuscle = tn * act * (0.32 + 0.30 * sillon) * (1.0 - tendon * 0.8);
      // visage : dessin projeté de face
      dessin = 0.0;
      if (coque < 0.5 && vRepos.y > menton.x - 0.8 && vRepos.z > menton.y + 1.5 && ax < 9.0) {
        vec4 v = texture2D(visage, vec2((vRepos.x / menton.z + 10.0) / 20.0, ((vRepos.y - menton.x) / menton.z + 1.0) / 20.0));
        dessin = v.a; diffuseColor.rgb = mix(diffuseColor.rgb, v.rgb, v.a);
        lueurMuscle += v.rgb * v.a * v.a * 0.12;                 // les yeux restent lisibles dans l'ombre
      }`)
      .replace("#include <normal_fragment_maps>", "normal = perturbNormalArb(-vViewPosition, normal, dHdxy_fwd() * (vRepos.y > 10.0 ? 1.0 - enTenue : 1.0 - 0.45 * enTenue), faceDirection);")   // le tissu reste lisse
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += lueurMuscle;")
      .replace("#include <opaque_fragment>", `// liseré froid de contour : détache le corps du fond sombre
      outgoingLight += vec3(0.46, 0.50, 0.58) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.2) * (enTenue > 0.5 ? 0.12 : 0.3) * (1.0 - dessin);
      #include <opaque_fragment>`);
  };
  return mat;
  };
  const m = attacher(k, modele.g.clone(), matiere(false));
  Object.assign(k, { peau: m, modele, genre, uniformes: u });
  if (modele.short) { attacher(k, modele.short, matiere(true)).name = "short"; m.visible = true; }
  const ch = new THREE.Mesh(modele.cheveux, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide })); ch.name = "cheveux"; k.os.tete.add(ch);
  if (modele.queue) { const q = k.queue = new THREE.Mesh(modele.queue, ch.material); q.name = "queue"; q.position.set(...modele.attache); k.os.tete.add(q); }
}

/* Applique une pose : racine, colonne, membres en angles (fk) ou en cible (ik). */
function setEuler(g, rx, ry, rz, ordre = "ZXY") { g.rotation.set(rx * D, ry * D, rz * D, ordre); }

export function poser(corps, pose) {
  if (pose.arcs) preparerArcs(corps, pose.arcs);
  corps.arcs = pose.arcs; corps.pose = pose;
  const { os, racine } = corps;
  for (const k in os) if (k !== "racine" && os[k].isGroup) os[k].rotation.set(0, 0, 0);
  const r = pose.racine || {};
  const p = r.p || [0, 99, 0], ro = r.r || [0, 0, 0];
  racine.position.set(p[0], p[1], p[2]);
  racine.rotation.set(ro[0] * D, ro[1] * D, ro[2] * D, "YXZ");
  corps.u = pose.u;                    // temps de l'animation (poseA) : la corde à sauter tourne avec lui
  if (r.tour) racine.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.tour * D)); // rouler sur l'axe du corps
  const col = pose.colonne || {};
  for (const n of ["lomb", "thorax", "cou"]) {
    const a = col[n] || {}, L = LIMITES[n];
    setEuler(os[n], borne(a.flex || 0, L.flex), borne(a.rot || 0, L.rot), -borne(a.lat || 0, L.lat));
  }
  racine.updateMatrixWorld(true);
  for (const [cote, s] of [["G", 1], ["D", -1]]) {
    membre(corps, "bras", cote, s, (pose.bras || {})[cote] || {});
    membre(corps, "jambe", cote, s, (pose.jambes || {})[cote] || {});
  }
  racine.updateMatrixWorld(true);
  if (corps.queue) pendre(corps);
}
/* Queue de cheval : pend dans le sens de la pesanteur, déviée sur le côté quand elle entrerait dans le crâne, le dos ou le banc. */
const _g = new THREE.Vector3(), _bas = new THREE.Vector3(0, -1, 0), _qt = new THREE.Quaternion();
function pendre(corps) {
  _g.set(0, -1, 0).applyQuaternion(corps.os.tete.getWorldQuaternion(_qt).invert());
  _g.set(_g.x + 0.8 * Math.abs(_g.z), _g.y, borne(_g.z, [-0.12, 0.2])).normalize();
  if (_g.y > 0.98) _g.x += 0.2;                       // tête en bas : jamais exactement à l'opposé
  corps.queue.quaternion.setFromUnitVectors(_bas, _g.normalize()); corps.queue.updateMatrixWorld(true);
}

/* D'une rotation d'épaule ou de hanche à une autre : la direction du membre suit un arc, sa rotation sur lui-même est mélangée à part. Un mélange
   direct saute d'un côté à l'autre quand les deux rotations sont presque opposées ; l'arc passe alors par « cote » (bras : le côté et l'avant, jambe : l'avant). */
function fonduMembre(q0, q1, t, cote) {
  const d0 = new THREE.Vector3(0, -1, 0).applyQuaternion(q0), d1 = new THREE.Vector3(0, -1, 0).applyQuaternion(q1);
  const w = Math.max(0, Math.min(1, (-d0.dot(d1) - 0.1) / 0.7)), dir = u => d0.clone().multiplyScalar(1 - u).addScaledVector(d1, u).addScaledVector(cote, 4 * u * (1 - u) * w).normalize();
  const mi = dir(0.5), tourne = (a, b) => new THREE.Quaternion().setFromUnitVectors(a, b), aller = u => u <= 0.5 ? tourne(d0, dir(u)) : tourne(mi, dir(u)).multiply(tourne(d0, mi));
  const T = aller(1).multiply(q0).invert().multiply(q1);
  let a = 2 * Math.atan2(T.y, T.w); a = ((a + 5 * Math.PI / 6) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - 5 * Math.PI / 6;   // de -150° à 210° : jamais de changement de sens autour de 180°
  return aller(t).multiply(q0).multiply(new THREE.Quaternion().setFromAxisAngle(AXE_Y, a * t));
}
const NOMS_MEMBRE = { bras: ["epaule", "coude", "poignet", "doigts", "phal", "pouce"], jambe: ["hanche", "genou", "cheville"] };
/* Rotations des quatre membres quand le corps est posé sur une image clé (gardées par corps). */
function preparerArcs(corps, cles) {
  const c = corps.rotations || (corps.rotations = new WeakMap());
  for (const cle of cles) if (!c.has(cle)) {
    poser(corps, cle); const r = {};
    for (const type of ["bras", "jambe"]) for (const cote of ["G", "D"]) r[type + cote] = NOMS_MEMBRE[type].map(n => corps.os[n + cote].quaternion.clone());
    c.set(cle, r);
  }
}
function membre(corps, type, cote, s, m) {
  const { os } = corps;
  if (m.fondu && m.fondu[0].arc && corps.arcs) {   // segment relevé dans arcs.js : rotations des deux images clés elles-mêmes, corps compris ; rien ne peut se retourner entre les deux
    const [A, B] = corps.arcs.map(cle => corps.rotations.get(cle)[type + cote]), t = m.fondu[2], noms = NOMS_MEMBRE[type];
    noms.forEach((n, i) => { const o = os[n + cote]; if (i) o.quaternion.copy(A[i]).slerp(B[i], t); else o.quaternion.copy(fonduMembre(A[0], B[0], t, new THREE.Vector3(type === "bras" ? 0.6 * s : 0.15 * s, 0, 0.8))); });
    return;
  }
  if (m.fondu) {                   // d'une pose en cible (ik) à une pose en angles : fondu des rotations, sans à-coup
    const noms = (type === "bras" ? ["epaule", "coude", "poignet", "doigts", "phal", "pouce"] : ["hanche", "genou", "cheville"]).map(n => os[n + cote]);
    membre(corps, type, cote, s, m.fondu[0]);
    const q = noms.map(o => o.quaternion.clone());
    membre(corps, type, cote, s, m.fondu[1]);
    noms.forEach((o, i) => o.quaternion.slerp(q[i], 1 - m.fondu[2]));
    return;
  }
  const bras = type === "bras";
  if (bras) { const e = os["epaule" + cote]; e.position.y = e.userData.y0 + Math.max(0, Math.min(m.hausse || 0, 8)); e.updateMatrixWorld(true); }   // épaule montée (cm), omoplate comprise
  const haut = os[(bras ? "epaule" : "hanche") + cote], milieu = os[(bras ? "coude" : "genou") + cote], bout = os[(bras ? "poignet" : "cheville") + cote];
  const Lh = bras ? LIMITES.epaule : LIMITES.hanche;
  if (m.ik) {
    ik(haut, milieu, m.ik, m.pole || (bras ? [0, -1, -1] : [0, 0, 1]), bras ? 29 : 44, bras ? 25 : 43, bras ? -1 : 1);
    if (bras) milieu.rotation.y = torsion(m, s);
  } else {
    const f = m.fk || {};
    const flex = borne(f.flex || 0, Lh.flex), abd = borne(f.abd || 0, Lh.abd), rot = borne(f.rot || 0, Lh.rot);
    setEuler(haut, -flex, rot * s, abd * s);
    const fl = borne(m[bras ? "coude" : "genou"] || 0, (bras ? LIMITES.coude : LIMITES.genou).flex);
    milieu.rotation.set(bras ? -fl * D : fl * D, bras ? torsion(m, s) : 0, 0);
  }
  // paume vers le bas (un peu tournée vers le corps) quand l'exercice n'impose ni la main ni la rotation de l'avant-bras
  // m.paume : direction voulue de la paume dans le monde (côté gauche ; x inversé à droite), dans les limites d'un vrai avant-bras
  if (bras && !m.main && m.prono === undefined) m = { ...m, auto: !m.paume, prono: pronoNaturel(haut, milieu, bout, s, borne(m.poignet || 0, LIMITES.poignet.flex), m.paume) };
  if (bras) milieu.rotation.y = torsion(m, s);
  haut.updateMatrixWorld(true);
  // bout : orientation monde imposée (main à plat, pied à plat) ou angle relatif
  const o = bras ? m.main : m.pied;
  if (o) {
    const voulu = new THREE.Quaternion().setFromEuler(new THREE.Euler(o[0] * D, o[1] * D, o[2] * D, "YXZ"));
    const parent = new THREE.Quaternion(); bout.parent.getWorldQuaternion(parent);
    bout.quaternion.copy(parent.invert().multiply(voulu));
  } else {
    const a = borne(m[bras ? "poignet" : "cheville"] || 0, (bras ? LIMITES.poignet : LIMITES.cheville).flex);
    bout.rotation.set(-a * D, bras ? torsion(m, s) : 0, 0, "YXZ");
  }
  if (bras) {                       // doigts : 0 = tendus, 90 = repliés (poing, prise de barre)
    os["doigts" + cote].rotation.set(-borne(m.doigts || 0, LIMITES.doigts) * D, 0, os["doigts" + cote].userData.pente || 0, "ZXY");
    os["phal" + cote].rotation.x = -borne(m.phal ?? m.doigts ?? 0, LIMITES.phal) * D;
    const pc = borne(m.pouce ?? (m.doigts || 0) * 0.8, LIMITES.doigts) * D;          // le pouce se replie devant la paume
    os["pouce" + cote].rotation.set(-0.72 * pc, -0.86 * pc * s, -1.15 * pc * s);         // le bout du pouce vient sur les doigts repliés (rotation cherchée sur la peau)
  }
}
const torsion = (m, s) => -borne(m.prono || 0, m.auto ? [-180, 180] : LIMITES.prono) * s * 0.5 * D;

/* Rotation de l'avant-bras qui tourne la paume le plus possible vers le sol (et un peu vers le corps, bras pendants).
   Normale de la paume dans le repère du poignet : (0, 0, +1), la même des deux côtés (les doigts se replient vers +Z) :
   au repos la paume regarde devant ; bras tendus devant sans rotation, elle regarde le plafond. Il faut donc jusqu'à
   un demi-tour, réparti entre le coude et le poignet ; à score égal, on garde la plus petite rotation. */
const _q = new THREE.Quaternion(), _n = new THREE.Vector3(), _c = new THREE.Vector3();
function pronoNaturel(haut, milieu, bout, s, flexPoignet, paume) {
  if (paume) _c.set(paume[0] * s, paume[1], paume[2]).normalize(); else _c.set(-0.35 * s, -1, 0).normalize();
  let meilleur = paume ? 90 : 0, score = -9;
  const [p0, p1] = paume ? LIMITES.prono : [-180, 180];
  for (let p = p0; p <= p1; p += 6) {
    const t = -p * s * 0.5 * D;
    milieu.rotation.y = t;
    bout.rotation.set(-flexPoignet * D, t, 0, "YXZ");
    haut.updateMatrixWorld(true);
    bout.getWorldQuaternion(_q);
    const v = _n.set(0, 0, 1).applyQuaternion(_q).dot(_c) - Math.abs(p) * 2e-4;
    if (v > score) { score = v; meilleur = p; }
  }
  // sommet affiné entre trois essais : sans ça, l'avant-bras avance par sauts de 6°
  const essai = p => { const t = -p * s * 0.5 * D; milieu.rotation.y = t; bout.rotation.set(-flexPoignet * D, t, 0, "YXZ"); haut.updateMatrixWorld(true); bout.getWorldQuaternion(_q); return _n.set(0, 0, 1).applyQuaternion(_q).dot(_c) - Math.abs(p) * 2e-4; };
  const a = essai(meilleur - 6), b = essai(meilleur), c = essai(meilleur + 6), den = a - 2 * b + c;
  return den < -1e-9 ? meilleur + 3 * (a - c) / den : meilleur;
}

/* Cinématique inverse à deux os. pliage : -1 = l'os du bas part vers +Z local (coude), +1 = vers -Z local (genou). */
function ik(haut, milieu, cible, pole, a, b, pliage) {
  const S = new THREE.Vector3(); haut.getWorldPosition(S);
  const T = new THREE.Vector3(...cible);
  const ST = T.clone().sub(S);
  let c = ST.length();
  c = Math.min(c, a + b - 0.01); c = Math.max(c, Math.abs(a - b) + 0.01);
  const dir = ST.normalize();
  const P = new THREE.Vector3(...pole).normalize();
  const perp = P.sub(dir.clone().multiplyScalar(P.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1);
  perp.normalize();
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c))));
  const E = S.clone().add(dir.clone().multiplyScalar(a * Math.cos(alpha))).add(perp.clone().multiplyScalar(a * Math.sin(alpha)));
  const d = E.clone().sub(S).normalize();             // direction de l'os du haut
  const Tf = S.clone().add(dir.clone().multiplyScalar(c));
  const f = Tf.clone().sub(E).normalize();             // direction de l'os du bas
  const Y = d.clone().negate();
  let Z = f.clone().sub(d.clone().multiplyScalar(f.dot(d)));
  if (Z.lengthSq() < 1e-8) Z = perp.clone().multiplyScalar(-1);
  Z.normalize();
  if (pliage > 0) Z.negate();
  const X = new THREE.Vector3().crossVectors(Y, Z).normalize();
  Z = new THREE.Vector3().crossVectors(X, Y).normalize();
  const qMonde = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const qParent = new THREE.Quaternion(); haut.parent.getWorldQuaternion(qParent);
  haut.quaternion.copy(qParent.invert().multiply(qMonde));
  const angle = Math.acos(Math.max(-1, Math.min(1, d.dot(f)))) / D;
  milieu.rotation.set((pliage > 0 ? angle : -angle) * D, 0, 0);
}

/* Habillage pour les images fixes : couleur du haut, du bas, de la peau, des chaussures ; muscles masqués ; cheveux. */
const ZONES = { bassin: "bas", hancheG: "bas", hancheD: "bas", genouG: "bas", genouD: "bas", lomb: "haut", thorax: "haut",
  epauleG: "haut", epauleD: "haut", coudeG: "haut", coudeD: "haut", cou: "peau", tete: "peau", poignetG: "mains", poignetD: "mains",
  chevilleG: "chaussures", chevilleD: "chaussures" };
export function habiller(corps, h) {
  if (corps.peau) {
    teinter(corps, h);              // les cheveux sont peints sur la tête (couleur h.cheveux)
    if (corps.chignon && h.cheveux) corps.chignon.material.color.setHex(h.cheveux);
    return;
  }
  const muscles = new Set(Object.values(corps.muscles).flat());
  const mats = {};
  const mat = z => mats[z] || (mats[z] = new THREE.MeshStandardMaterial({ color: h[z] ?? h.peau ?? COULEURS.peau, roughness: 0.8 }));
  for (const [nom, zone] of Object.entries(ZONES)) {
    const os = corps.os[nom];
    const peindre = o => { for (const c of o.children) { if (muscles.has(c)) { c.visible = !!h.muscles; continue; } if (c.isMesh) c.material = mat(zone); else if (!c.name) peindre(c); } };
    peindre(os);
  }
  if (h.cheveux) {
    const m = new THREE.MeshStandardMaterial({ color: h.cheveux, roughness: 0.9 });
    const calotte = ellipsoide(m, [9.4, 8.6, 10.4]); calotte.position.set(0, 12.5, -0.6); corps.os.tete.add(calotte);
    const chignon = ellipsoide(m, [4.6, 4.6, 4.6]); chignon.position.set(0, 13, -10); corps.os.tete.add(chignon);
  }
}

/* Couleurs des muscles selon l'exercice. */
export function colorer(corps, principaux = [], secondaires = [], erreur = []) {
  if (corps.uniformes) {
    const teinte = corps.uniformes.teinte.value, activation = corps.uniformes.activation.value;
    for (const [i, m] of MUSCLES.entries()) {
      const n = m[0], c = erreur.includes(n) ? COULEURS.erreur : principaux.includes(n) ? COULEURS.principal : secondaires.includes(n) ? COULEURS.secondaire : null;
      if (c) teinte[i + 1].setHex(c);
      activation[i + 1].set(c ? 1 : 0, c ? 1 : 0);
    }
    return;
  }
  for (const nom in corps.muscles) {
    const c = erreur.includes(nom) ? COULEURS.erreur : principaux.includes(nom) ? COULEURS.principal : secondaires.includes(nom) ? COULEURS.secondaire : COULEURS.muscle;
    for (const m of corps.muscles[nom]) {
      m.material.color.setHex(c);
      m.material.emissive.setHex(c === COULEURS.muscle ? 0x000000 : c);
      m.material.emissiveIntensity = c === COULEURS.muscle ? 0 : 0.18;
    }
  }
}

/* Intensité de chaque muscle allumé (lecteur d'exercices). */
export function allumer(corps, nom, g, d) {
  const i = MUSCLES.findIndex(m => m[0] === nom);       // muscle hors de la carte (rhomboïdes…) : ne rien allumer, l'indice 0 est la peau
  if (corps.uniformes && i >= 0) corps.uniformes.activation.value[i + 1].set(g, d);
}

/* Formes modelées dans Blender (materiel.js), étirées aux dimensions voulues. Chaque géométrie garde le type et les paramètres
   du pavé ou du cylindre qu'elle remplace : le contrôle des contacts (outils/verifier.html) mesure toujours les mêmes volumes. */
const lues = {};
function forme(nom, change, type, parameters) {
  const f = lues[nom] || (lues[nom] = (([e, ...t]) => { const [p, n, i] = t.map(x => Uint8Array.from(atob(x), c => c.charCodeAt(0)).buffer);
    return { p: Float32Array.from(new Int16Array(p), v => v * e / 32767), n: new THREE.BufferAttribute(new Int8Array(n), 3, true), i: new THREE.BufferAttribute(new Uint16Array(i), 1) }; })(FORMES[nom]));
  const g = new THREE.BufferGeometry(), p = f.p.slice();
  for (let k = 0; k < p.length; k += 3) change(p, k);
  g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", f.n); g.setIndex(f.i);
  if (type) { g.type = type; g.parameters = parameters; }
  return g;
}
/* Arrondi constant : dans la forme unité, les bords ronds occupent 0,2 sur 1. */
const bord = (v, demi, r) => { const a = Math.abs(v); return Math.sign(v) * (a < 0.79 ? a / 0.8 * (demi - r) : demi - r + (a - 0.8) * 5 * r); };
function pave(w, h, d, r = Math.min(1, Math.min(w, h, d) * 0.3)) {
  return forme("cube", (p, k) => { p[k] = bord(p[k], w / 2, r); p[k + 1] = bord(p[k + 1], h / 2, r); p[k + 2] = bord(p[k + 2], d / 2, r); }, "BoxGeometry", { width: w, height: h, depth: d });
}
function rond(R, l, r = Math.min(0.8, R * 0.4, l * 0.3)) {
  return forme("rond", (p, k) => { const a = Math.hypot(p[k], p[k + 2]), b = a ? bord(a, R, r) / a : 0; p[k] *= b; p[k + 2] *= b; p[k + 1] = bord(p[k + 1], l / 2, r); }, "CylinderGeometry", { radiusTop: R, radiusBottom: R, height: l });
}
const fonte3d = (nom, R, l) => forme(nom, (p, k) => { p[k] *= R; p[k + 1] *= l; p[k + 2] *= R; }, "CylinderGeometry", { radiusTop: R, radiusBottom: R, height: l });
const assise = (nom, l) => forme(nom, (p, k) => { p[k + 2] += Math.sign(p[k + 2]) * (l - 120) / 2; }, nom === "assise" && "BoxGeometry", { width: 28, height: 7, depth: l });

/* Accessoires simples. */
export function accessoire(type, o = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: o.couleur || COULEURS.accessoire, roughness: 0.5 });
  const bois = new THREE.MeshStandardMaterial({ color: COULEURS.bois, roughness: 0.85 });
  const g = new THREE.Group();
  const boite = (w, h, d, x, y, z, m = mat) => { const b = new THREE.Mesh(pave(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  if (type === "chaise") {           // assise à 45 cm
    boite(42, 4, 40, 0, 45, 0, bois);
    for (const [x, z] of [[-18, -17], [18, -17], [-18, 17], [18, 17]]) boite(3, 43, 3, x, 21.5, z);
    boite(42, 40, 3, 0, 67, -19, bois);
  } else if (type === "table") {     // plateau à 75 cm
    boite(o.l || 90, 4, o.p || 70, 0, 73, 0, bois);
    const lx = (o.l || 90) / 2 - 5, lz = (o.p || 70) / 2 - 5;
    for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) boite(5, 71, 5, x, 35.5, z);
  } else if (type === "barre") {     // barre de traction
    const h = o.h || 215, l = o.l || 120;
    const barre = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, l, 16), mat); barre.rotation.z = Math.PI / 2; barre.position.y = h; g.add(barre);
    for (const x of [-l / 2, l / 2]) boite(5, h + 5, 5, x, (h + 5) / 2, 0);
  } else if (type === "marche") {    // marche de 18 cm
    boite(o.l || 70, o.h || 18, o.p || 30, 0, (o.h || 18) / 2, 0, bois);
  } else if (type === "mur") {
    boite(o.l || 160, o.h || 200, 6, 0, (o.h || 200) / 2, 0, new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.95 }));
  } else if (type === "ecran") {     // écran de présentation avec une courbe qui monte
    boite(o.l || 120, o.h || 70, 3, 0, o.y || 150, 0, new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.9 }));
    const pts = [[-45, -20], [-20, -5], [0, -10], [22, 12], [45, 22]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], l = Math.hypot(x2 - x1, y2 - y1);
      const b = boite(l, 3.5, 2, (x1 + x2) / 2, (o.y || 150) + (y1 + y2) / 2, 2.5, new THREE.MeshStandardMaterial({ color: 0xb23a24 }));
      b.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    }
    boite(4, (o.y || 150) - 35, 4, 0, ((o.y || 150) - 35) / 2, -4);
  } else if (type === "pave") {      // petit objet : compresse, téléphone
    boite(o.l || 10, o.h || 2, o.p || 6, 0, (o.h || 2) / 2, 0);
  } else if (type === "gourde") {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 20, 20), mat); c.position.y = 10; g.add(c);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4, 12), mat); b.position.y = 22; g.add(b);
  } else if (type === "filet") {    // filet d'eau de a à b
    const a = new THREE.Vector3(...o.a), b = new THREE.Vector3(...o.b), l = a.distanceTo(b);
    const r = o.r || 0.9;          // eau : filet fin et clair, à peine translucide
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.5, l, 12), new THREE.MeshPhysicalMaterial({ color: 0x8cc4e4, transparent: true, opacity: 0.7, roughness: 0.05, clearcoat: 1 }));
    c.position.copy(a.clone().add(b).multiplyScalar(0.5)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(c);
  } else if (type === "banc") {      // banc de musculation, assise à 45 cm ; o.dossier : angle du dossier en degrés (0 = à plat)
    const cuir = new THREE.MeshStandardMaterial({ color: 0x26292f, roughness: 0.5 }), fil = new THREE.MeshStandardMaterial({ color: 0x78808a, roughness: 0.6 });
    const gomme = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.85 }), acier = new THREE.MeshStandardMaterial({ color: 0xc8ced4, roughness: 0.3, metalness: 0.8 });
    const l = o.l || 120, coussin = (long, y, z, rx = 0) => { for (const [n, m] of [["assise", cuir], ["lisere", fil]]) { const c = new THREE.Mesh(assise(n, long), m); c.position.set(0, y, z); c.rotation.x = rx; g.add(c); } };
    if (o.dossier) {
      const a = o.dossier * D;
      coussin(40, 44, -l / 2 + 20);                                                              // assise
      coussin(l - 40, 44 + Math.sin(a) * (l - 40) / 2, -l / 2 + 40 + Math.cos(a) * (l - 40) / 2, -a);   // dossier qui pivote au bout de l'assise
      const z = -l / 2 + 40 + Math.cos(a) * (l - 40) * 0.6, h = o.dossier > 75 ? 40 : 44 + Math.sin(a) * (l - 40) * 0.6 - 3 / Math.cos(a);   // béquille : du sol au dessous du dossier
      boite(5, h, 5, 0, h / 2, z);
      if (o.dossier <= 75) boite(5, 4, l - 24, 0, 2, 0);                                         // poutre au sol, d'un pied à l'autre
    } else coussin(l, 44, 0);
    [-l / 2 + 12, o.dossier > 75 ? -l / 2 + 54 : l / 2 - 12].forEach((z, arriere) => {
      const poteau = !arriere || !o.dossier || o.dossier > 75;       // dossier incliné : l'arrière ne porte que la traverse
      if (poteau) boite(5, 40, 5, 0, 20, z);
      boite(40, 4, 6, 0, 2, z);
      for (const [n, m] of [["embouts", gomme], ...(poteau ? [["boulons", acier]] : []), ...(o.dossier && arriere ? [] : [["platine", mat], ["renfort", mat]])]) {
        const q = new THREE.Mesh(forme(n, () => {}), m); q.position.z = z; if (arriere) q.rotation.y = Math.PI; g.add(q); }
    });
  } else if (type === "haltere" || type === "barre-olympique") {  // poids tenus en main : le lecteur les replace à chaque image (o.main)
    const acier = new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.35, metalness: 0.8 });
    const fonte = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.5, metalness: 0.15 });
    const cyl = (r, l, x, m, f) => { const c = new THREE.Mesh(f ? fonte3d(f, r, l) : rond(r, l), m); c.rotation.z = Math.PI / 2; c.position.x = x; g.add(c); };
    if (type === "haltere") { cyl(1.6, 30, 0, acier); for (const x of [-11, 11]) cyl(o.r || 7, 6, x, fonte, "tete"); }
    else if (o.baton) cyl(1.4, o.l || 150, 0, new THREE.MeshStandardMaterial({ color: 0xb08850, roughness: 0.8 }));   // bâton d'étirement : sans disques
    else if (o.ez) {                   // barre EZ : plus courte, coudée au milieu (deux vagues), petits disques
      const tube = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 16), acier);
        c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(c); };
      const pts = [[-50, 0], [-24, 0], [-18, 1.6], [-11, -1.6], [-5, 0], [5, 0], [11, -1.6], [18, 1.6], [24, 0], [50, 0]];
      pts.slice(1).forEach((q, i) => tube([pts[i][0], 0, pts[i][1]], [q[0], 0, q[1]], 1.4));
      for (const x of [-1, 1]) { cyl(2.5, 22, x * 61, acier); cyl(o.r || 16, 5, x * 56, fonte, "disque"); }
    }
    else if (o.hex) {                  // barre hexagonale (trap bar) : poignées le long de l'axe avant-arrière, cadre autour des jambes, manchons sur les côtés
      const tube = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 16), acier);
        c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(c); };
      const h = o.h || 28, pts = [[h, -14], [h, 14], [14, 38], [-14, 38], [-h, 14], [-h, -14], [-14, -52], [14, -52]];
      pts.forEach((q, i) => { const n = pts[(i + 1) % pts.length]; tube([q[0], 0, q[1]], [n[0], 0, n[1]], 1.5); });
      for (const x of [-1, 1]) { tube([x * h, 0, 0], [x * 76, 0, 0], 2.5); cyl(o.r || 22, 6, x * 62, fonte, "disque"); cyl((o.r || 22) * 0.8, 4, x * 67, fonte, "disque"); }
    }
    else { cyl(1.4, o.l || 200, 0, acier); for (const x of [-1, 1]) { cyl(2.5, 40, x * 80, acier); cyl(o.r || 22, 6, x * 68, fonte, "disque"); cyl((o.r || 22) * 0.8, 4, x * 73, fonte, "disque"); } }
  } else if (type === "poulie") {    // colonne de poulie : o.h hauteur du point d'accroche
    const h = o.h || 210;
    boite(8, h + 10, 8, 0, (h + 10) / 2, 0); boite(60, 4, 50, 0, 2, 0);
    boite(16, 30, 12, 0, 25, 0, new THREE.MeshStandardMaterial({ color: 0x1f2328, roughness: 0.7 }));       // pile de disques
    const bras = o.bras || 0;         // potence horizontale vers +Z (tirage vertical) : la roue est au bout
    if (bras) boite(6, 6, bras, 0, h, bras / 2);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 3, 20), mat); r.rotation.z = Math.PI / 2; r.position.set(0, (o.y ?? h) - (bras ? 6 : 0), bras || 6); g.add(r);
  } else if (type === "cable") {     // câble de poulie ou levier (o.r) : de o.de (monde, ou noms d'os : boucle d'élastique entre deux genoux) jusqu'à la main, recalculé à chaque image par le lecteur
    const c = new THREE.Mesh(new THREE.CylinderGeometry(o.r || 0.5, o.r || 0.5, 1, 8), o.couleur ? new THREE.MeshStandardMaterial({ color: o.couleur, roughness: 0.6 })   // élastique coloré
      : o.r ? mat : new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.5 }));
    c.name = "fil"; g.add(c);
    const paire = o.couleur && o.suit?.length === 1 && typeof o.de?.[0] === "string" && /^(genou|cheville)[GD]$/.test(o.de[0]) && o.de[0] !== o.suit[0] && o.de[0].slice(0, -1) === o.suit[0].slice(0, -1);
    if (paire) {                     // mini-bande : elle fait le tour des deux cuisses, des deux chevilles ou des deux pieds (o.tour : "pied")
      const b = new THREE.BufferGeometry(), idx = [];
      b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_BANDE * 6), 3)); b.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N_BANDE * 6), 3));
      for (let i = 0; i < N_BANDE; i++) { const j = (i + 1) % N_BANDE; idx.push(2 * i, 2 * i + 1, 2 * j, 2 * j, 2 * i + 1, 2 * j + 1); }
      b.setIndex(idx); const m = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: o.couleur, roughness: 0.6, side: THREE.DoubleSide }));
      m.name = "bande"; m.visible = false; m.frustumCulled = false; m.userData.tour = o.tour || o.de[0].slice(0, -1); g.add(m);
    }
    if (o.poignee) { const p = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, o.poignee, 16), mat); p.rotation.z = Math.PI / 2; p.name = "poignee"; g.add(p); }
    if (o.brins) for (const n of ["G", "D"]) {   // corde de musculation ou barre en V (o.brins : "corde" | "v") : du nœud au bout du câble vers chaque main
      const corde = o.brins === "corde", m = corde ? new THREE.MeshStandardMaterial({ color: 0xb79a6b, roughness: 0.95 }) : mat;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(corde ? 1.3 : 1.5, corde ? 1.3 : 1.5, 1, 12), m); b.name = "brin" + n; g.add(b);
      const e = new THREE.Mesh(corde ? new THREE.SphereGeometry(2.3, 14, 10) : new THREE.SphereGeometry(1.8, 14, 10), corde ? new THREE.MeshStandardMaterial({ color: 0x26292f, roughness: 0.5 }) : mat); e.name = "bout" + n; g.add(e);
    }
  } else if (type === "machine") {   // machine de salle décrite pièce par pièce : { b: [l, h, p] ou c: [rayon, longueur], p: [x, y, z], r: [rx, ry, rz] en degrés, m }
    const MATS = { cadre: mat, bois, eau: new THREE.MeshStandardMaterial({ color: 0x5cc8e8, roughness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }), plot: new THREE.MeshStandardMaterial({ color: 0xf08a00, roughness: 0.6 }), bouteille: new THREE.MeshStandardMaterial({ color: 0x5fb4e0, roughness: 0.25 }), cuir: new THREE.MeshStandardMaterial({ color: 0x26292f, roughness: 0.5 }),
      fonte: new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.5, metalness: 0.15 }), acier: new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.35, metalness: 0.8 }) };
    for (const q of o.pieces || []) {
      const m = new THREE.Mesh(q.b ? pave(...q.b, q.m === "cuir" ? Math.min(2.2, Math.min(...q.b) * 0.4) : undefined) : q.s ? new THREE.SphereGeometry(q.s, 20, 14) : q.t ? new THREE.TorusGeometry(q.t[0], q.t[1], 12, 28) : q.m === "fonte" && q.r && Math.max(Math.abs(q.r[0]), Math.abs(q.r[2])) > 45 && q.c[0] >= 9 && q.c[0] <= 23 && q.c[1] <= 8 ? fonte3d("disque", ...q.c) : rond(...q.c, q.m === "cuir" ? Math.min(2, q.c[0] * 0.4, q.c[1] * 0.3) : undefined), MATS[q.m || "cadre"]);   // b : boîte, s : boule (rayon), t : anneau [rayon, épaisseur], c : cylindre [rayon, hauteur]
      m.position.set(...(q.p || [0, 0, 0]));
      if (q.r) m.rotation.set(q.r[0] * D, q.r[1] * D, q.r[2] * D, "YXZ");
      g.add(m);
    }
  } else if (type === "corde-sauter") {   // corde à sauter : arc d'une main à l'autre, son plan tourne autour de l'axe des poignets (o.tours par tour d'animation ; o.cale : angle à u = 0, 0 = sous les pieds, 180 = au-dessus de la tête)
    const m = new THREE.MeshStandardMaterial({ color: o.couleur || 0x3d6fb0, roughness: 0.6 });
    for (let i = 0; i < 24; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(o.r || 0.7, o.r || 0.7, 1, 8), m); b.name = "brin"; g.add(b); }
    for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 12, 12), mat); b.name = "manche"; g.add(b); }
  } else if (type === "tapis") {
    boite(o.l || 70, 1, o.p || 180, 0, 0.5, 0, new THREE.MeshStandardMaterial({ color: o.couleur || 0x6f8a7a, roughness: 0.95 }));
  }
  if (o.main || o.suit) g.userData = { type, main: o.main, suit: o.suit, de: o.de, deDecal: o.deDecal, decal: o.decal, perp: o.perp, axe: o.axe, pivot: o.pivot, brins: o.brins };   // pièce mobile : le lecteur la replace à chaque image
  if (o.libre) g.userData = { type, libre: o.libre };   // objet lancé ou posé : sa position est écrite dans les images clés (cle[libre] = [x, y, z])
  if (type === "corde-sauter") g.userData = { type, main: "2", tours: o.tours || 1, cale: o.cale ?? 180, long: o.long };
  if (o.rx) g.rotation.x = o.rx * D;
  if (o.p0) g.position.set(...o.p0);
  if (o.ry) g.rotation.y = o.ry * D;
  if (o.rz) g.rotation.z = o.rz * D;
  return g;
}

/* Pièces mobiles : haltères, barre, câbles, poignées et boudins de machine suivent une partie du corps.
   main : centre du poing (G, D ou "2" pour les deux) ; suit : liste d'os (ou "poingG") dont on prend le milieu ; decal : décalage monde. */
const AXE_X = new THREE.Vector3(1, 0, 0), AXE_Y = new THREE.Vector3(0, 1, 0);
const pos = (corps, n, v = new THREE.Vector3()) => corps.os[n].getWorldPosition(v);
const _qp = new THREE.Quaternion(), _v = new THREE.Vector3();
/* Prise : la poignée passe au centre des doigts repliés, dans l'axe où ils s'alignent (de l'index à l'auriculaire).
   Calculé sur la peau réelle (points rattachés aux os des doigts) : le maillage de la main ne suit pas exactement le repère
   de ses os. Sans peau (mannequin simplifié) : près des jointures, décalé vers la paume. */
const OS_DOIGTS = { G: [17, 18], D: [19, 20] };          // doigtsX, phalX dans l'ordre des os de la peau (corps.js)
function pointsDoigts(corps, c) {
  const p = corps.peau; if (!p) return null;
  const cache = p.userData.doigts || (p.userData.doigts = {});
  if (!cache[c]) {
    const si = p.geometry.attributes.skinIndex, sw = p.geometry.attributes.skinWeight, liste = [];
    for (let i = 0; i < si.count; i++) {
      let best = 0, os = -1;
      for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > best) { best = w; os = si.getComponent(i, j); } }
      if (OS_DOIGTS[c].includes(os)) liste.push(i);
    }
    const pas = Math.max(1, Math.floor(liste.length / 120));
    cache[c] = liste.filter((_, k) => k % pas === 0);
  }
  return cache[c].length ? cache[c] : null;
}
function prise(corps, c) {
  const idx = pointsDoigts(corps, c);
  if (!idx) return null;
  const pts = idx.map(i => corps.peau.getVertexPosition(i, new THREE.Vector3()));
  const m = pts.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  const C = [0, 0, 0, 0, 0, 0];                          // covariance (xx, xy, xz, yy, yz, zz)
  for (const q of pts) { const x = q.x - m.x, y = q.y - m.y, z = q.z - m.z; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
  let a = new THREE.Vector3(1, 0, 0).applyQuaternion(corps.os["poignet" + c].getWorldQuaternion(_qp));   // départ : jointures du squelette
  for (let k = 0; k < 12; k++) a = new THREE.Vector3(C[0] * a.x + C[1] * a.y + C[2] * a.z, C[1] * a.x + C[3] * a.y + C[4] * a.z, C[2] * a.x + C[4] * a.y + C[5] * a.z).normalize();
  return { centre: m, axe: a };
}
const poing = (corps, c) => prise(corps, c)?.centre || pos(corps, "poignet" + c).lerp(pos(corps, "doigts" + c), 0.8).add(_v.set(0, 0, 2.6).applyQuaternion(corps.os["poignet" + c].getWorldQuaternion(_qp)));
function point(corps, u) {
  const liste = u.main ? (u.main === "2" ? ["poingG", "poingD"] : ["poing" + u.main]) : u.suit;
  const p = liste.map(n => n.startsWith("poing") ? poing(corps, n.slice(5)) : pos(corps, n)).reduce((a, b) => a.add(b)).multiplyScalar(1 / liste.length);
  if (u.decal) p.add(new THREE.Vector3(...u.decal));
  if (u.perp) {                    // perp : [os A, os B, d] : à d cm du segment A→B, vers l'avant de ce segment (le dessus d'une jambe tendue)
    const [a, b, dd] = u.perp, d = Array.isArray(dd) ? dd[corps.genre === "femme" ? 1 : 0] : dd, dir = pos(corps, b).sub(pos(corps, a)).normalize();   // d ou [homme, femme]
    p.add(new THREE.Vector3(1, 0, 0).cross(dir).normalize().multiplyScalar(-d));
  }
  return p;
}
/* Corde à sauter : arc d'une main à l'autre, qui descend jusqu'au sol (ou o.long cm) ; son plan tourne autour de l'axe
   des poignets selon le temps de l'animation (corps.u, posé par poser) : un tour vers l'avant par répétition (u.tours). */
function cordeSauter(corps, g) {
  const u = g.userData, a = poing(corps, "G"), b = poing(corps, "D"), ax = b.clone().sub(a), L = ax.length(); ax.normalize();
  const bas = new THREE.Vector3(0, -1, 0).addScaledVector(ax, ax.y).normalize(), av = new THREE.Vector3().crossVectors(ax, bas);
  const th = (u.cale - 360 * u.tours * (corps.u || 0)) * D, d = bas.multiplyScalar(Math.cos(th)).addScaledVector(av, Math.sin(th));
  const R = u.long || Math.max(20, (a.y + b.y) / 2 - 3);
  const pt = s => { const e = Math.sin(Math.PI * s); return a.clone().addScaledVector(ax, L * (0.5 + (s - 0.5) * (1 + 0.5 * e))).addScaledVector(d, R * Math.pow(e, 0.8)); };
  const brins = g.children.filter(c => c.name === "brin"), n = brins.length;
  g.position.set(0, 0, 0); g.quaternion.identity();
  for (let i = 0; i < n; i++) { const p = pt(i / n), q = pt((i + 1) / n), s = brins[i];
    s.position.copy(p).add(q).multiplyScalar(0.5); s.scale.set(1, Math.max(0.01, p.distanceTo(q)), 1); s.quaternion.setFromUnitVectors(AXE_Y, q.sub(p).normalize()); }
  g.children.filter(c => c.name === "manche").forEach((m, i) => { const c = i ? "D" : "G"; m.position.copy(i ? b : a);
    const pr = prise(corps, c); m.quaternion.setFromUnitVectors(AXE_Y, pr ? pr.axe : new THREE.Vector3(0, 1, 0)); });
}
/* Mini-bande : ruban tendu autour des deux jambes. Deux coupes de la vraie peau (bord bas, bord haut) par jambe ; le ruban suit le contour
   convexe qui entoure les deux jambes, comme un élastique : posé sur la peau, droit entre les deux. */
const N_BANDE = 72, COUPES = { genou: ["genou", 1, 10, 2.5], cheville: ["genou", 1, -35, 2], pied: ["cheville", 2, 8, 1.8] };   // os de repère, axe, distance le long de l'axe, demi-largeur
function anneaux(corps, tour) {
  const p = corps.peau; if (!p) return null;
  const cache = p.userData.anneaux || (p.userData.anneaux = {});
  if (!cache[tour]) {
    const [os, axe, h, l] = COUPES[tour], q = p.geometry.attributes.position, si = p.geometry.attributes.skinIndex, sw = p.geometry.attributes.skinWeight, v = new THREE.Vector3();
    cache[tour] = ["G", "D"].map(c => {
      const k = OS_PEAU.indexOf(os + c), haut = h > 0 && os === "genou" ? OS_PEAU.indexOf("hanche" + c) : k, inv = p.skeleton.boneInverses[k], r = [[], []];
      for (let i = 0; i < q.count; i++) {
        let w = 0; for (let j = 0; j < 4; j++) { const o = si.getComponent(i, j); if (o === k || o === haut) w += sw.getComponent(i, j); }
        if (w < 0.5) continue;
        const d = v.fromBufferAttribute(q, i).applyMatrix4(inv).getComponent(axe) - h;
        if (Math.abs(d + l) < 1) r[0].push(i); if (Math.abs(d - l) < 1) r[1].push(i);
      }
      return r;
    });
  }
  return cache[tour].every(r => r[0].length > 5 && r[1].length > 5) ? cache[tour] : null;
}
function miniBande(corps, m) {
  const A = anneaux(corps, m.userData.tour); if (!A) return false;
  const P = A.map(r => r.map(l => l.map(i => corps.peau.getVertexPosition(i, new THREE.Vector3())))), centre = l => l.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / l.length);
  const ct = P.map(r => r.map(centre)), t = ct[0][1].clone().sub(ct[0][0]).normalize().add(ct[1][1].clone().sub(ct[1][0]).normalize());
  const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
  for (const b of [0, 1]) {
    const d = ct[0][b].clone().sub(ct[1][b]).normalize(), n = new THREE.Vector3().crossVectors(d, t).normalize();
    const pts = [...P[0][b], ...P[1][b]].map(v => ({ v, x: v.dot(d), y: v.dot(n) })).sort((a, c) => a.x - c.x || a.y - c.y);
    const croix = (o, a, c) => (a.x - o.x) * (c.y - o.y) - (a.y - o.y) * (c.x - o.x), demi = l => { const h = []; for (const q of l) { while (h.length > 1 && croix(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const H = [...demi(pts), ...demi([...pts].reverse())], L = [0];      // contour convexe, parcouru dans le même sens pour les deux bords
    for (let i = 0; i < H.length; i++) { const e = H[(i + 1) % H.length]; L.push(L[i] + Math.hypot(e.x - H[i].x, e.y - H[i].y)); }
    for (let i = 0, k = 0; i < N_BANDE; i++) {
      const s = i / N_BANDE * L[H.length]; while (L[k + 1] < s) k++;
      const a = H[k], c = H[(k + 1) % H.length], f = (s - L[k]) / (L[k + 1] - L[k] || 1), o = _v.copy(d).multiplyScalar(c.y - a.y).addScaledVector(n, a.x - c.x).normalize();
      const q = a.v.clone().lerp(c.v, f).addScaledVector(o, 0.5);
      pos.setXYZ(2 * i + b, q.x, q.y, q.z); nor.setXYZ(2 * i + b, o.x, o.y, o.z);
    }
  }
  pos.needsUpdate = nor.needsUpdate = true;
  return true;
}
export function suivreAccessoires(corps, groupe) {
  for (const g of groupe.children) {
    const u = g.userData; if (u.libre) { const q = corps.pose?.[u.libre]; if (q) g.position.set(...q); continue; }
    if (!u.main && !u.suit) continue;
    if (u.type === "corde-sauter") { cordeSauter(corps, g); continue; }
    const p = point(corps, u);
    if (u.de) {                      // câble ou levier : du point fixe à la pièce mobile
      const a = typeof u.de[0] === "string" ? point(corps, { suit: u.de, decal: u.deDecal }) : new THREE.Vector3(...u.de), f = g.getObjectByName("fil"), poi = g.getObjectByName("poignee");
      if (u.brins) {                 // le câble s'arrête au nœud, à quelques cm des mains du côté de la poulie ; chaque brin dépasse un peu de la main
        const noeud = p.clone().add(a.clone().sub(p).setLength(Math.min(u.brins === "corde" ? 16 : 9, a.distanceTo(p) * 0.5)));
        for (const c of ["G", "D"]) {
          const b = g.getObjectByName("brin" + c), e = g.getObjectByName("bout" + c); b.visible = e.visible = u.main === "2" || u.main === c; if (!b.visible) continue;
          const m = poing(corps, c), dir = m.clone().sub(noeud).normalize(), fin = m.addScaledVector(dir, 7);
          b.position.copy(noeud).add(fin).multiplyScalar(0.5); b.scale.set(1, noeud.distanceTo(fin), 1); b.quaternion.setFromUnitVectors(AXE_Y, dir); e.position.copy(fin);
        }
        p.copy(noeud);
      }
      const bande = g.getObjectByName("bande");
      if (bande && miniBande(corps, bande)) { f.visible = false; bande.visible = true; continue; }
      f.position.copy(a).add(p).multiplyScalar(0.5); f.scale.set(1, a.distanceTo(p), 1);
      f.quaternion.setFromUnitVectors(AXE_Y, p.clone().sub(a).normalize());
      if (poi) {
        poi.position.copy(p);
        if (u.main === "2") {          // barre ou corde tenue à deux mains : d'une main à l'autre, un peu plus large
          const ab = poing(corps, "G").sub(poing(corps, "D")), l = ab.length();
          poi.quaternion.setFromUnitVectors(AXE_Y, ab.normalize()); poi.scale.set(1, (l + 10) / poi.geometry.parameters.height, 1);
        }
      }
      continue;
    }
    if (u.pivot) { g.position.set(...u.pivot); g.quaternion.setFromUnitVectors(AXE_Y, p.sub(g.position).normalize()); continue; }   // pivot : [x, y, z] fixe, l'axe y de la pièce va du pivot vers les mains (pneu qui bascule)
    g.position.copy(p);
    if (u.axe) { g.quaternion.setFromUnitVectors(AXE_Y, pos(corps, u.axe[1]).sub(pos(corps, u.axe[0])).normalize()); continue; }   // axe : [os A, os B] : l'axe y de la pièce suit A→B (disque plaqué sur la poitrine qui s'incline avec le buste)
    if (!u.main) continue;           // boudin, plateau : orientation fixe
    const axe = u.main === "2" ? poing(corps, "G").sub(poing(corps, "D"))
      : (prise(corps, u.main)?.axe || new THREE.Vector3(1, 0, 0).applyQuaternion(corps.os["poignet" + u.main].getWorldQuaternion(new THREE.Quaternion())));  // ligne des doigts
    if (u.main !== "2" && axe.x < 0) axe.negate();       // la ligne des doigts n'a pas de sens : sinon une kettlebell se retourne au-dessus de la main
    if (axe.lengthSq() > 1e-6) g.quaternion.setFromUnitVectors(AXE_X, axe.normalize());
  }
}

/* Interpolation de deux poses de même structure (nombres et tableaux). */
export function melanger(a, b, t) {
  if (typeof a === "number") return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((x, i) => melanger(x, b[i], t));
  if (a && typeof a === "object") {
    const o = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b || {})])) {
      if (!(k in a)) o[k] = b[k]; else if (!b || !(k in b)) o[k] = a[k]; else o[k] = melanger(a[k], b[k], t);
    }
    return o;
  }
  return t < 0.5 ? a : b;
}
export const doux = t => t * t * (3 - 2 * t);

/* Courbe continue entre 4 images clés (cubique d'Hermite monotone) : le mouvement passe par chaque pose sans s'y
   arrêter, et ne dépasse jamais les valeurs voisines (pas de genou qui « rebondit » au-delà de la pose voulue).
   h0, h1, h2 : durées des segments P0→P1, P1→P2, P2→P3. Une valeur qui ne se répète pas d'une pose à l'autre est
   mélangée comme avant. */
function pente(a, b, c, h0, h1) {
  const d0 = (b - a) / h0, d1 = (c - b) / h1;
  return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
}
function hermite(p0, p1, p2, p3, h0, h1, h2, t) {
  if ([p0, p2, p3].some(v => typeof v !== "number")) return melanger(p1, p2, doux(t));
  const m1 = pente(p0, p1, p2, h0, h1) * h1, m2 = pente(p1, p2, p3, h1, h2) * h1;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2;
}
const NUL = { flex: 0, rot: 0, lat: 0, abd: 0, tour: 0, hausse: 0, poignet: 0, doigts: 0, phal: 0, lomb: {}, thorax: {}, cou: {} };
function courbe(p0, p1, p2, p3, h0, h1, h2, t) {
  if (p1 && p2 && typeof p1 === "object" && !Array.isArray(p1) && (p1.arc || ("ik" in p1) !== ("ik" in p2)) && ("ik" in p1 || "fk" in p1 || "coude" in p1 || "genou" in p1)) return { fondu: [p1, p2, doux(t)] };
  if (typeof p1 === "number") return hermite(p0, p1, p2, p3, h0, h1, h2, t);
  if (Array.isArray(p1)) return Array.isArray(p2) && p2.length === p1.length
    ? p1.map((x, i) => courbe(p0?.[i], x, p2[i], p3?.[i], h0, h1, h2, t)) : melanger(p1, p2, doux(t));
  if (p1 && typeof p1 === "object" && p2 && typeof p2 === "object") {
    const o = {};
    for (const k of new Set([...Object.keys(p1), ...Object.keys(p2)])) {
      const nul = NUL[k];               // angle absent d'une image clé : il vaut 0, sans quoi il sauterait d'un coup à l'image suivante
      if (nul !== undefined) { const v = p => p && typeof p === "object" ? p[k] ?? (k === "phal" ? p.doigts : undefined) ?? nul : undefined; o[k] = courbe(v(p0), v(p1), v(p2), v(p3), h0, h1, h2, t); }
      else if (!(k in p1)) o[k] = p2[k]; else if (!(k in p2)) o[k] = p1[k];
      else o[k] = courbe(p0?.[k], p1[k], p2[k], p3?.[k], h0, h1, h2, t);
    }
    return o;
  }
  return melanger(p1, p2, doux(t));
}

/* p1.arc : la main ou le pied passerait en ligne droite tout près de l'épaule ou de la hanche (le membre se replie et se retourne d'un coup) ;
   le membre tourne alors autour de l'articulation, comme d'une cible à des angles. */
/* Pose au temps u (0..1) d'une suite d'images clés [{t, ...pose}] qui boucle. */
export function poseA(cles, u) {
  u = ((u % 1) + 1) % 1;
  const n = cles.length;
  if (n === 1) return cles[0];
  let i = u < cles[0].t ? -1 : 0;      // avant la première image clé : on vient de la dernière (sinon la pose suivante apparaît d'un coup à chaque tour)
  while (i >= 0 && i < n - 1 && cles[i + 1].t <= u) i++;
  const k = j => cles[((j % n) + n) % n];
  const tk = j => cles[((j % n) + n) % n].t + Math.floor(j / n);           // temps « déroulés » sur la boucle
  const t1 = tk(i), t2 = tk(i + 1) > t1 ? tk(i + 1) : tk(i + 1) + 1;
  const h1 = t2 - t1, h0 = Math.max(1e-3, t1 - (tk(i - 1) < t1 ? tk(i - 1) : tk(i - 1) - 1)), h2 = Math.max(1e-3, (tk(i + 2) > t2 ? tk(i + 2) : tk(i + 2) + 1) - t2);
  const uu = u < t1 ? u + 1 : u;
  const t = h1 > 0 ? Math.max(0, Math.min(1, (uu - t1) / h1)) : 0;
  const p = courbe(k(i - 1), k(i), k(i + 1), k(i + 2), h0, h1, h2, t);
  if (["bras", "jambes"].some(a => ["G", "D"].some(c => p[a]?.[c]?.fondu?.[0].arc))) p.arcs = [k(i), k(i + 1)];
  p.u = u;                             // temps de l'animation : lu par la corde à sauter (cordeSauter)
  return p;
}
