import { AMBIANCE, BRUIT } from './commun';

export const VILLE_VERTEX = /* glsl */ `
attribute vec3 aTaille;
attribute float aGraine;
varying vec3 vL, vM;
flat varying vec3 vN, vTaille;
flat varying float vGraine;
void main(){
  vL = position * aTaille; vN = normal; vTaille = aTaille; vGraine = aGraine;
  vec4 m = modelMatrix * instanceMatrix * vec4(vL, 1.0);
  vM = m.xyz;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;

export const VILLE_FRAGMENT = /* glsl */ `
varying vec3 vL, vM;
flat varying vec3 vN, vTaille;
flat varying float vGraine;
${BRUIT}
${AMBIANCE}
void main(){
  vec3 demi = vTaille * 0.5;
  vec3 neon = fract(vGraine * 7.3) < 0.5 ? uAccentA : uAccentB;
  float haut = (vL.y + demi.y) / vTaille.y;
  vec3 c = uZenith * 0.25 + uBrume * 0.10;
  if (abs(vN.y) < 0.5) {
    float u = abs(vN.x) > 0.5 ? vL.z : vL.x, du = abs(vN.x) > 0.5 ? demi.z : demi.x;
    vec2 g = vec2(u / 0.7, vL.y / 1.0);
    vec2 id = floor(g), f = fract(g);
    float flou = max(fwidth(g.x), fwidth(g.y));
    float h = hasard(id + floor(vGraine * 777.0));
    float bande = step(0.35, hasard(vec2(id.y, floor(vGraine * 333.0))));
    float vitre = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.8);
    vec3 lampe = h > 0.93 ? neon * 1.6 : mix(vec3(1.0, 0.6, 0.3), vec3(0.5, 0.8, 1.0), fract(h * 9.0));
    float allume = step(0.52, h) * bande;
    c += lampe * mix(allume * vitre, 0.12, smoothstep(0.35, 0.9, flou)) * 0.55;
    float arete = du - abs(u);
    if (fract(vGraine * 13.7) > 0.72) c += neon * 2.6 * smoothstep(0.16, 0.06, arete);
    if (fract(vGraine * 29.1) > 0.80) {
      float panneau = smoothstep(0.5, 0.45, abs(u) / du) * step(0.55, haut) * step(haut, 0.86);
      c += neon * panneau * (0.5 + 0.8 * step(0.4, hasard(floor(vec2(u * 1.1, vL.y * 0.8 + uTemps * 0.8)))));
    }
    c += neon * 1.8 * smoothstep(0.35, 0.1, demi.y - vL.y) * step(0.45, fract(vGraine * 3.9));
  } else {
    float balise = smoothstep(0.35, 0.0, length(vL.xz)) * step(0.5, fract(uTemps * 0.6 + vGraine));
    c += vec3(1.0, 0.08, 0.1) * balise * 4.0;
  }
  gl_FragColor = vec4(borneLumiere(embrume(c, vM, 24.0)), 1.0);
}`;

export const TRAFIC_VERTEX = /* glsl */ `
attribute vec4 aVoie;    // départ x, y, z, sens (0 : le long de x, 1 : le long de z)
attribute vec2 aAllure;  // vitesse, phase
varying float vTete, vBord;
varying vec3 vTeinte, vM;
uniform float uTemps;
void main(){
  float u = fract(aAllure.y + uTemps * aAllure.x / 240.0);
  float s = (u - 0.5) * 240.0;
  vBord = smoothstep(0.0, 0.06, u) * smoothstep(1.0, 0.94, u);
  vec3 p = position * vec3(3.2, 0.10, 0.10);
  if (aAllure.x < 0.0) p.x = -p.x;
  vTete = position.x + 0.5;
  if (aVoie.w > 0.5) p = p.zyx;
  p += aVoie.xyz + (aVoie.w > 0.5 ? vec3(0, 0, s) : vec3(s, 0, 0));
  vTeinte = aAllure.x > 0.0 ? vec3(1.0, 0.82, 0.6) : vec3(1.0, 0.12, 0.16);
  vec4 m = modelMatrix * vec4(p, 1.0);
  vM = m.xyz;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;

export const TRAFIC_FRAGMENT = /* glsl */ `
varying float vTete, vBord;
varying vec3 vTeinte, vM;
${AMBIANCE}
void main(){
  float f = 1.0 - exp(-max(distance(cameraPosition, vM) - 24.0, 0.0) * uDensite);
  gl_FragColor = vec4(vTeinte * pow(vTete, 2.5) * 2.6 * vBord * (1.0 - f), 1.0);
}`;

export const MER_VERTEX = /* glsl */ `
varying vec3 vM;
void main(){
  vec4 m = modelMatrix * vec4(position, 1.0);
  vM = m.xyz;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;

export const MER_FRAGMENT = /* glsl */ `
varying vec3 vM;
uniform float uOpacite, uCouche;
${BRUIT}
${AMBIANCE}
void main(){
  vec2 p = vM.xz * 0.028 + uCouche * 3.7 + vec2(uTemps * 0.012, uTemps * 0.005);
  float n = nuage(p + nuage(p * 1.7) * 0.7);
  float relief = n - nuage(p + vec2(0.05, 0.12) + nuage(p * 1.7) * 0.7);
  float a = smoothstep(0.38, 0.72, n) * uOpacite;
  a *= smoothstep(230.0, 60.0, distance(cameraPosition.xz, vM.xz));
  vec3 c = mix(uBrume * 1.1, uHorizon * 1.5, smoothstep(0.4, 0.8, n)) + uAccentB * max(relief, 0.0) * 1.6;
  gl_FragColor = vec4(c * (1.0 + 0.3 * uEclair), a);
}`;
