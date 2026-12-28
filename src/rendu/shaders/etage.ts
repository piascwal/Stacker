import { AMBIANCE, BRUIT } from './commun';

export const ETAGE_VERTEX = /* glsl */ `
attribute vec3 aTaille;
attribute vec3 aCouleur;
attribute vec4 aEtat;   // graine, parfait, naissance de l'éclat, style (0 étage, 1 cubes)
attribute vec4 aCoupe;  // naissance de la casse à gauche, à droite, décalage des fenêtres, intensité
varying vec3 vL, vM, vRayon;
flat varying vec3 vN, vTaille, vCouleur;
flat varying vec4 vEtat, vCoupe;
void main(){
  vL = position * aTaille;
  vN = normal; vTaille = aTaille; vCouleur = aCouleur; vEtat = aEtat; vCoupe = aCoupe;
  vec4 monde = instanceMatrix * vec4(vL, 1.0);
  vM = monde.xyz;
  vRayon = transpose(mat3(instanceMatrix)) * (vM - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * monde;
}`;

const DECOR = /* glsl */ `
vec3 reflet(vec3 r){
  vec3 c = mix(uHorizon * 0.9, uZenith, smoothstep(-0.05, 0.6, r.y));
  c += uAccentA * 2.2 * smoothstep(0.93, 0.99, dot(r, normalize(vec3(-0.75, 0.35, 0.55))));
  c += uAccentB * 2.0 * smoothstep(0.90, 0.99, dot(r, normalize(vec3(0.8, 0.15, 0.55))));
  c += vec3(0.5) * uEclair * smoothstep(0.2, 0.9, r.y);
  return c;
}
// Une vraie petite pièce derrière chaque vitre, calculée le long du regard.
vec3 piece(vec2 p, vec3 rayon, vec2 demi, float hasardPiece, vec3 lampe){
  const float FOND = 0.6;
  vec3 r = rayon;
  r.x = abs(r.x) < 1e-3 ? 1e-3 : r.x;
  r.y = abs(r.y) < 1e-3 ? 1e-3 : r.y;
  float tx = (sign(r.x) * demi.x - p.x) / r.x;
  float ty = (sign(r.y) * demi.y - p.y) / r.y;
  float tz = FOND / max(r.z, 1e-3);
  float t = min(tx, min(ty, tz));
  vec3 h = vec3(p, 0.0) + r * t;
  float proche = 1.0 / (0.35 + 9.0 * dot(h - vec3(0.0, demi.y, FOND * 0.5), h - vec3(0.0, demi.y, FOND * 0.5)));
  vec3 mur = t == ty ? (r.y > 0.0 ? vec3(1.6) : vec3(0.35)) : (t == tx ? vec3(0.6) : vec3(0.85));
  float meuble = step(h.y, -demi.y * (0.1 + 0.7 * hasardPiece)) * step(abs(h.x - demi.x * (hasardPiece - 0.5)), demi.x * 0.55);
  if (t == tz) mur *= 1.0 - 0.75 * meuble;
  return lampe * mur * proche;
}
vec3 lampePiece(float h, vec3 teinte, float parfait){
  vec3 chaud = vec3(1.0, 0.62, 0.28), froid = vec3(0.55, 0.85, 1.0);
  vec3 c = h < 0.55 ? chaud : (h < 0.75 ? froid : teinte);
  return mix(c, vec3(1.0, 0.7, 0.22), parfait);
}`;

/** Petits habitants : ils s'installent un par un après la pose, saluent, puis vont et viennent. */
const HABITANTS = /* glsl */ `
float segment(vec2 p, vec2 a, vec2 b, float r){
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
// Moment où cette pièce s'allume ; négatif si l'étage n'est pas (ou pas encore) habité.
float depuisArrivee(float h){
  return vEtat.z < -500.0 ? -1.0 : uTemps - vEtat.z - 0.25 - fract(h * 57.0) * 1.7;
}
// q : position dans la pièce, pieds en y = 0, pour une taille de 1.
vec4 habitant(vec2 q, float h, float age){
  float pas = uTemps * (0.5 + h) + h * 40.0;
  float marche = smoothstep(2.5, 3.5, age);
  float dx = sin(pas) * 0.32 * marche;
  float saut = age < 2.5 ? abs(sin(age * 8.0)) * 0.09 : abs(sin(pas * 6.0)) * 0.025 * abs(cos(pas));
  q -= vec2(dx, saut);
  q /= smoothstep(0.0, 0.25, age) + 1e-3;
  float tete = length(q - vec2(0.0, 0.84)) - 0.15;
  float corps = segment(q, vec2(0.0, 0.36), vec2(0.0, 0.52), 0.155);
  float jambe = sin(pas * 6.0) * 0.07 * marche;
  float jambes = min(segment(q, vec2(-0.07, 0.3), vec2(-0.07 - jambe, 0.04), 0.055), segment(q, vec2(0.07, 0.3), vec2(0.07 + jambe, 0.04), 0.055));
  float salut = age < 2.8 ? 0.80 + 0.12 * sin(age * 16.0) : 0.30;
  float bras = min(segment(q, vec2(0.12, 0.55), vec2(0.30, salut), 0.045), segment(q, vec2(-0.12, 0.55), vec2(-0.24, 0.30), 0.045));
  vec3 habit = 0.55 + 0.45 * cos(6.283 * (fract(h * 23.0) + vec3(0.0, 0.33, 0.67)));
  vec3 peau = mix(vec3(1.0, 0.70, 0.50), vec3(0.36, 0.20, 0.12), fract(h * 91.0));
  vec3 cheveux = mix(vec3(0.05, 0.03, 0.03), vec3(0.75, 0.42, 0.12), step(0.7, fract(h * 37.0)));
  vec3 c = vec3(0.07, 0.08, 0.20);
  if (min(corps, bras) < 0.0) c = habit;
  if (tete < 0.0) c = q.y > 0.88 ? cheveux : peau;
  float d = min(min(tete, corps), min(jambes, bras));
  float flou = max(fwidth(q.x), 1e-3);
  return vec4(c, smoothstep(flou * 0.7, -flou * 0.7, d));
}`;

const FACES = /* glsl */ `
vec3 facade(vec2 uv, vec2 demi, vec3 rayon, float cote, vec3 teinte){
  const float PAS = 0.46;
  float x = uv.x + (cote < 0.5 ? vCoupe.z : 0.0);
  float id = floor(x / PAS);
  float fx = (x / PAS - id - 0.5) * PAS;
  vec2 vitre = vec2(PAS * 0.5 - 0.035, demi.y - 0.2);
  float flou = max(fwidth(x), 1e-4);
  float masque = smoothstep(flou, -flou, abs(fx) - vitre.x) * smoothstep(flou, -flou, abs(uv.y - 0.03) - vitre.y);
  float h = hasard(vec2(id + cote * 37.0, floor(vEtat.x * 911.0)));
  float age = depuisArrivee(h);
  float allume = step(0.25, h) * (0.55 + 0.45 * hasard(vec2(h * 71.0, 3.0))) * (age > 0.0 ? 1.0 : 0.22);
  vec3 lampe = lampePiece(hasard(vec2(h * 13.0, 9.0)), teinte, vEtat.y);
  vec3 dedans = piece(vec2(fx, uv.y - 0.03), rayon, vec2(PAS * 0.5, demi.y - 0.18), h, lampe) * allume;
  if (age > 0.0 && h > 0.25 && flou < 0.12) {
    const float TAILLE = 0.40;
    vec2 q = vec2(fx, uv.y - 0.03 + demi.y - 0.18) + rayon.xy / max(rayon.z, 0.2) * 0.12;
    vec4 gens = habitant(q / TAILLE, h, age);
    dedans = mix(dedans, gens.rgb * (0.55 + 0.45 * lampe) * 1.25, gens.a);
  }
  vec3 loin = lampe * allume * 0.3;
  vec3 c = mix(dedans, loin, smoothstep(0.05, 0.25, flou)) * masque * 0.62;
  float rail = abs(uv.y + demi.y - 0.085);
  c += teinte * (2.0 * smoothstep(0.028 + flou, 0.018, rail) + 0.16 * exp(-rail * 13.0));
  return c;
}
vec3 faceCubes(vec2 uv, vec2 demi, vec3 rayon, float cote, vec3 teinte){
  float c = vTaille.y;
  vec2 g = (uv + demi) / c;
  vec2 id = floor(g);
  vec2 q = (g - id - 0.5) * c;
  float h = hasard(id + vec2(cote * 17.0, floor(vEtat.x * 911.0)));
  vec2 b = abs(q) - (c * 0.5 - 0.13);
  float forme = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.05;
  float flou = max(fwidth(uv.x) + fwidth(uv.y), 1e-4);
  float verre = smoothstep(flou, -flou, forme);
  vec2 fond = q + rayon.xy / max(rayon.z, 0.25) * c * 0.35;
  float coeur = exp(-dot(fond, fond) * 13.0 / (c * c));
  vec3 lueur = mix(teinte, mix(uAccentA, uAccentB, h), 0.35 * (1.0 - vEtat.y));
  vec3 col = lueur * verre * (0.035 + (0.15 + 0.85 * h * h) * coeur);
  col += lueur * 1.15 * smoothstep(0.016 + flou, 0.004, abs(forme));
  float age = depuisArrivee(h);
  if (age > 0.0 && cote < 1.5 && flou < 0.2) {
    vec4 gens = habitant((q + vec2(0.0, c * 0.5 - 0.10)) / 0.34, h, age);
    col = mix(col, gens.rgb * 1.1, gens.a * verre);
  }
  float joint = c * 0.5 - max(abs(q.x), abs(q.y));
  return col * smoothstep(0.0, 0.03, joint);
}
vec3 toit(vec2 uv, vec2 demi, vec3 teinte){
  vec2 d = demi - abs(uv);
  float bord = min(d.x, d.y);
  float flou = max(fwidth(bord), 1e-4);
  vec2 dalle = abs(fract((uv + vec2(vCoupe.z, 0.0)) / 0.85) - 0.5);
  float joints = smoothstep(0.485 - flou, 0.5, max(dalle.x, dalle.y));
  vec3 c = teinte * (1.7 * smoothstep(0.045 + flou, 0.03, abs(bord - 0.05)) + 0.10 * exp(-bord * 4.0));
  return c + teinte * joints * 0.10;
}
vec3 cassure(vec2 uv, vec2 demi, float naissance, vec3 teinte){
  float age = uTemps - naissance;
  float chaleur = exp(-age * 0.6);
  float grain = nuage(uv * vec2(7.0, 11.0) + vEtat.x * 50.0);
  float strates = smoothstep(0.25, 0.0, abs(abs(uv.y) - demi.y + 0.12));
  vec3 braise = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.75, 0.35), clamp(chaleur * 1.4 * grain, 0.0, 1.0));
  float veines = smoothstep(0.42, 0.62, grain);
  return braise * (chaleur * 2.6 * grain + veines * (0.25 + 1.4 * chaleur)) + teinte * strates * 0.25;
}`;

export const ETAGE_FRAGMENT = /* glsl */ `
uniform vec3 uLampe, uLampeCouleur, uOndeCouleur;
uniform vec3 uOnde;      // hauteur, force, largeur
uniform vec4 uVisee;     // centre x, demi-largeur, hauteur du toit visé, force
varying vec3 vL, vM, vRayon;
flat varying vec3 vN, vTaille, vCouleur;
flat varying vec4 vEtat, vCoupe;
${BRUIT}
${AMBIANCE}
${DECOR}
${HABITANTS}
${FACES}
void main(){
  vec3 demi3 = vTaille * 0.5;
  vec3 n = vN, axeU, axeV;
  if (abs(n.x) > 0.5) { axeU = vec3(0, 0, 1); axeV = vec3(0, 1, 0); }
  else if (abs(n.y) > 0.5) { axeU = vec3(1, 0, 0); axeV = vec3(0, 0, 1); }
  else { axeU = vec3(1, 0, 0); axeV = vec3(0, 1, 0); }
  vec2 uv = vec2(dot(vL, axeU), dot(vL, axeV));
  vec2 demi = vec2(dot(demi3, axeU), dot(demi3, axeV));
  vec3 regard = normalize(vRayon);
  vec3 rayon = vec3(dot(regard, axeU), dot(regard, axeV), max(-dot(regard, n), 0.02));
  vec3 teinte = mix(vCouleur, vec3(1.0, 0.52, 0.06), vEtat.y);

  // Chanfrein : la normale s'arrondit près des arêtes et accroche la lumière.
  vec2 d = demi - abs(uv);
  vec3 nb = normalize(n + (axeU * sign(uv.x) * smoothstep(0.07, 0.0, d.x)
                         + axeV * sign(uv.y) * smoothstep(0.07, 0.0, d.y)) * 0.9);
  float face = clamp(-dot(regard, nb), 0.0, 1.0);
  vec3 r = reflect(regard, nb);
  float fresnel = 0.05 + 0.8 * pow(1.0 - face, 4.0);
  vec3 c = teinte * 0.018 + vec3(0.010, 0.012, 0.024) + reflet(r) * fresnel;

  vec3 vers = uLampe - vM;
  float lampe = max(dot(nb, normalize(vers)), 0.0) / (1.0 + 0.22 * dot(vers, vers));
  c += uLampeCouleur * lampe * 0.55;

  bool cubes = vEtat.w > 0.5;
  float casse = n.x < -0.5 ? vCoupe.x : (n.x > 0.5 ? vCoupe.y : -1.0);
  if (casse >= 0.0) c += cassure(uv, demi, casse, teinte);
  else if (cubes) c += faceCubes(uv, demi, rayon, abs(n.x) + abs(n.y) * 2.0, teinte);
  else if (n.y > 0.5) c += toit(uv, demi, teinte);
  else if (n.y < -0.5) c += teinte * (0.12 + 1.4 * exp(-min(d.x, d.y) * 7.0));
  else c += facade(uv, demi, rayon, abs(n.x), teinte);

  // La braise déborde un peu sur les faces voisines de la cassure.
  if (abs(n.x) < 0.5) {
    float g = vCoupe.x >= 0.0 ? exp(-(vL.x + demi3.x) * 5.0) * exp(-(uTemps - vCoupe.x) * 0.7) : 0.0;
    float dr = vCoupe.y >= 0.0 ? exp(-(demi3.x - vL.x) * 5.0) * exp(-(uTemps - vCoupe.y) * 0.7) : 0.0;
    c += vec3(1.0, 0.28, 0.05) * (g + dr) * 1.6;
  }
  if (n.y > 0.5 && uVisee.w > 0.0 && abs(vM.y - uVisee.z) < 0.1) {
    float dx = abs(vM.x - uVisee.x) - uVisee.y;
    c += uLampeCouleur * uVisee.w * (0.25 * step(dx, 0.0) + 1.5 * smoothstep(0.05, 0.02, abs(dx)));
  }
  c += (teinte + 0.15) * 0.6 * exp(-(uTemps - vEtat.z) * 5.5);
  float onde = uOnde.y * 0.8 * exp(-pow((vM.y - uOnde.x) / uOnde.z, 2.0));
  c += uOndeCouleur * onde * (0.12 + 0.8 * dot(c, vec3(0.33)));
  c *= vCoupe.w;
  gl_FragColor = vec4(borneLumiere(embrume(c, vM, 26.0)), 1.0);
}`;
