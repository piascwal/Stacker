/** Morceaux GLSL partagés par tous les matériaux du monde. */
export const BRUIT = /* glsl */ `
float hasard(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bruit(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x),
             mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y);
}
float nuage(vec2 p){
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * bruit(p); p = p * 2.03 + 17.7; a *= 0.5; }
  return s;
}`;

export const AMBIANCE = /* glsl */ `
uniform float uTemps;
uniform vec3 uHorizon, uZenith, uAccentA, uAccentB, uBrume;
uniform float uBrumeY, uDensite, uEclair;
// Un seul pixel infini suffirait à blanchir toute l'image à travers le halo.
vec3 borneLumiere(vec3 c){
  return any(isnan(c)) || any(isinf(c)) ? vec3(0.0) : clamp(c, 0.0, 12.0);
}
vec3 embrume(vec3 c, vec3 monde, float recul){
  float d = max(distance(cameraPosition, monde) - recul, 0.0);
  float f = 1.0 - exp(-d * uDensite);
  float bas = smoothstep(uBrumeY + 14.0, uBrumeY - 10.0, monde.y);
  return mix(c, uBrume * (1.0 + 0.5 * uEclair), clamp(f + bas * 0.92, 0.0, 1.0));
}`;
