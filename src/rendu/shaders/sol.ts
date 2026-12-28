import { AMBIANCE, BRUIT } from './commun';

export const SOL_VERTEX = /* glsl */ `
varying vec2 vP;
varying vec3 vM;
void main(){
  vP = position.xz;
  vec4 m = modelMatrix * vec4(position, 1.0);
  vM = m.xyz;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;

/** Bitume mouillé : place, avenue et rues, avec le ciel et l'éclipse en reflet. */
export const SOL_FRAGMENT = /* glsl */ `
varying vec2 vP;
varying vec3 vM;
uniform vec3 uEclipse, uLampe, uLampeCouleur;
uniform float uPas, uAvenue, uPlace, uRayonEclipse;
${BRUIT}
${AMBIANCE}
float trait(float d, float epaisseur){
  float flou = max(fwidth(d), 1e-3);
  return smoothstep(epaisseur + flou, epaisseur - flou * 0.2, abs(d)) * min(1.0, epaisseur / flou * 2.0);
}
void main(){
  float r = length(vP), x = abs(vP.x);
  float surPlace = smoothstep(uPlace + 0.1, uPlace - 0.1, r);
  float surAvenue = step(x, uAvenue) * (1.0 - surPlace);
  float flaques = smoothstep(0.42, 0.68, nuage(vP * 0.23));

  vec3 regard = normalize(vM - cameraPosition);
  vec2 rides = (vec2(nuage(vP * 2.1 + uTemps * 0.05), nuage(vP * 2.1 + 40.0)) - 0.47) * mix(0.30, 0.05, flaques);
  vec3 n = normalize(vec3(rides.x, 1.0, rides.y));
  vec3 refl = reflect(regard, n);
  float fresnel = 0.04 + 0.7 * pow(1.0 - clamp(-dot(regard, n), 0.0, 1.0), 3.0);
  float a = acos(clamp(dot(refl, uEclipse), -1.0, 1.0));
  vec3 ciel = mix(uHorizon, uZenith, smoothstep(0.0, 0.5, refl.y));
  ciel += mix(uAccentB, uAccentA, smoothstep(0.0, 0.25, refl.y - uEclipse.y)) * exp(-abs(a - uRayonEclipse) * 13.0) * 1.8;
  vec3 c = vec3(0.012, 0.011, 0.022) + ciel * fresnel * mix(0.45, 1.0, flaques);

  // Avenue : bordures néon, axe et lignes de voie.
  float tirets = step(0.5, fract(vP.y / 5.0));
  c += uAccentB * 1.6 * trait(x - uAvenue, 0.06) * (1.0 - surPlace);
  c += vec3(0.5, 0.5, 0.65) * trait(x - uAvenue * 0.42, 0.06) * tirets * surAvenue;
  // Rues transversales.
  float rue = abs(fract(vP.y / uPas + 0.5) - 0.5) * uPas;
  c += vec3(0.35, 0.35, 0.5) * trait(rue, 0.06) * step(0.5, fract(vP.x / 5.0)) * step(uAvenue, x);
  // Halos chauds des lampadaires.
  vec2 lampadaire = vec2(x - uAvenue + 1.2, (fract(vP.y / 12.0) - 0.5) * 12.0);
  c += vec3(1.0, 0.55, 0.25) * exp(-dot(lampadaire, lampadaire) * 0.16) * 0.12 * (1.0 - surPlace);
  // Place : cercles de néon et dalles.
  float dalles = max(trait(fract(r / 2.0) * 2.0 - 1.0, 0.02), trait(sin(atan(vP.y, vP.x) * 16.0) * r * 0.06, 0.02));
  c += surPlace * (vec3(0.012, 0.012, 0.026) + uAccentA * dalles * 0.05);
  c += uAccentA * (1.5 * trait(r - uPlace, 0.07) + 0.8 * trait(r - uPlace * 0.55, 0.04));
  c += uAccentA * 0.10 * exp(-abs(r - uPlace) * 1.1);

  vec3 vers = uLampe - vM;
  c += uLampeCouleur * 0.35 / (1.0 + 0.16 * dot(vers, vers));
  gl_FragColor = vec4(borneLumiere(embrume(c, vM, 24.0)), 1.0);
}`;

export const PASSANT_VERTEX = /* glsl */ `
attribute vec4 aMarche; // rayon, phase, vitesse, teinte
uniform float uTemps;
varying vec3 vN, vM;
varying float vHaut, vTeinte;
void main(){
  float t = uTemps * aMarche.z / aMarche.x + aMarche.y;
  vec3 p = position;
  vHaut = p.y; vTeinte = aMarche.w;
  p.y += abs(sin(uTemps * 7.0 * abs(aMarche.z) + aMarche.y * 9.0)) * 0.04;
  p += vec3(cos(t), 0.0, sin(t)) * (aMarche.x + sin(t * 3.0 + aMarche.y) * 0.8);
  vec4 m = modelMatrix * vec4(p, 1.0);
  vM = m.xyz; vN = normal;
  gl_Position = projectionMatrix * viewMatrix * m;
}`;

export const PASSANT_FRAGMENT = /* glsl */ `
varying vec3 vN, vM;
varying float vHaut, vTeinte;
uniform vec3 uLampe, uLampeCouleur;
${AMBIANCE}
void main(){
  vec3 habit = 0.5 + 0.5 * cos(6.283 * (vTeinte + vec3(0.0, 0.33, 0.67)));
  vec3 peau = mix(vec3(0.95, 0.68, 0.5), vec3(0.35, 0.2, 0.13), fract(vTeinte * 7.0));
  vec3 c = vHaut > 0.34 ? peau : (vHaut > 0.14 ? habit : vec3(0.06, 0.07, 0.16));
  vec3 vers = uLampe - vM;
  vec3 lum = vec3(0.30) + 0.25 * max(vN.y, 0.0) + uAccentA * 0.25 * max(vN.x, 0.0) + uAccentB * 0.25 * max(-vN.x, 0.0);
  lum += uLampeCouleur * 0.8 / (1.0 + 0.16 * dot(vers, vers));
  gl_FragColor = vec4(borneLumiere(embrume(c * lum, vM, 24.0)), 1.0);
}`;
