import { AMBIANCE, BRUIT } from './commun';

export const CIEL_VERTEX = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

export const CIEL_FRAGMENT = /* glsl */ `
varying vec3 vDir;
uniform vec3 uEclipse;
uniform float uEtoiles, uAurore, uPlanete, uCouvert, uRayonEclipse, uPouls;
${BRUIT}
${AMBIANCE}
float etoiles(vec3 d, float densite){
  vec2 p = vec2(atan(d.x, d.z) * 2.2, d.y * 2.6) * densite;
  vec2 i = floor(p), f = fract(p) - 0.5;
  float h = hasard(i);
  vec2 o = (vec2(hasard(i + 7.0), hasard(i + 13.0)) - 0.5) * 0.7;
  float scint = 0.6 + 0.4 * sin(uTemps * (1.0 + 3.0 * h) + h * 40.0);
  return step(0.72, h) * smoothstep(0.09, 0.0, length(f - o)) * scint * (h - 0.6) * 3.0;
}
vec3 eclipse(vec3 d, vec3 fond){
  vec3 axeX = normalize(cross(vec3(0, 1, 0), uEclipse)), axeY = cross(uEclipse, axeX);
  vec2 p = vec2(dot(d, axeX), dot(d, axeY)) / uRayonEclipse;
  float r = length(p), a = atan(p.y, p.x);
  if (dot(d, uEclipse) < 0.0) return fond;
  float rayons = 0.6 + 0.8 * bruit(vec2(a * 5.0 + 20.0, uTemps * 0.15)) * bruit(vec2(a * 13.0, 4.0 - uTemps * 0.1));
  vec3 teinte = mix(uAccentB, uAccentA, smoothstep(-0.8, 0.8, p.y + p.x * 0.4));
  float couronne = exp(-max(r - 1.0, 0.0) * 3.4) * rayons;
  float anneau = exp(-abs(r - 1.0) * 60.0);
  float orbite = exp(-abs(r - 1.42) * 160.0) * smoothstep(-0.2, 1.0, sin(a - uTemps * 0.12));
  float dehors = smoothstep(0.985, 1.005, r);
  vec3 c = mix(fond * 0.08, fond, dehors);
  return c + teinte * (couronne * 0.55 * dehors + anneau * (2.2 + uPouls * 2.0) + orbite * 0.8);
}
vec3 aurore(vec3 d){
  float x = atan(d.x, -d.z) * 3.0;
  float base = 0.10 + 0.10 * sin(x * 1.3 + uTemps * 0.10) + 0.08 * bruit(vec2(x * 1.5, uTemps * 0.08));
  float h = d.y - base;
  float rideau = smoothstep(0.0, 0.03, h) * exp(-h * 6.5);
  float stries = 0.35 + 0.65 * bruit(vec2(x * 16.0 + uTemps * 0.25, h * 2.0));
  return mix(uAccentA, uAccentB, smoothstep(0.0, 0.4, h)) * rideau * stries * 0.42;
}
vec3 planete(vec3 d, vec3 fond){
  float lateral = d.x * d.x + (d.z + 1.0) * (d.z + 1.0);
  float limbe = -0.13 - 0.10 * lateral;
  float h = d.y - limbe;
  float lumieres = smoothstep(0.62, 0.9, nuage(d.xz / max(-d.y, 0.05) * 9.0)) * 0.7;
  vec3 sol = vec3(0.004, 0.008, 0.02) + vec3(1.0, 0.6, 0.25) * lumieres * smoothstep(0.0, -0.1, h);
  vec3 air = uAccentA * exp(-abs(h) * 42.0) * 1.1 + uHorizon * exp(-max(h, 0.0) * 14.0);
  return mix(fond, sol, smoothstep(0.004, -0.004, h)) + air * 0.8;
}
void main(){
  vec3 d = normalize(vDir);
  vec3 c = mix(uHorizon, uZenith, pow(smoothstep(-0.12, 0.55, d.y), 0.6));
  c = mix(c, uBrume, smoothstep(0.0, -0.22, d.y));
  float neb = nuage(d.xy * 3.5 + vec2(d.z * 2.0, uTemps * 0.004));
  c += mix(uAccentB, uAccentA, neb) * pow(neb, 3.0) * 0.16 * (0.3 + uEtoiles);
  float haut = smoothstep(-0.05, 0.25, d.y);
  c += vec3(0.8, 0.9, 1.0) * (etoiles(d, 13.0) + 0.6 * etoiles(d, 27.0)) * uEtoiles * mix(haut, 1.0, uPlanete);
  if (uAurore > 0.01) c += aurore(d) * uAurore;
  c = eclipse(d, c);
  if (uPlanete > 0.01) c = mix(c, planete(d, c), uPlanete);
  if (uCouvert > 0.01) {
    vec2 p = d.xz / (abs(d.y) + 0.28);
    float n = nuage(p * 1.6 + vec2(uTemps * 0.09, uTemps * 0.03));
    float voile = smoothstep(0.32, 0.72, n) * uCouvert;
    vec3 gris = mix(uZenith * 0.6, uHorizon * 0.8, n) + vec3(0.6, 0.7, 1.0) * uEclair * n * n * n * 1.3;
    c = mix(c, gris, voile * 0.85);
  }
  gl_FragColor = vec4(borneLumiere(c), 1.0);
}`;
