import { Color, Vector3, Vector4 } from 'three';
import { amorti, borne, lisse } from '../moteur/maths';
import { progressionZones } from '../jeu/zones';

interface Palette {
  readonly horizon: Color;
  readonly zenith: Color;
  readonly accentA: Color;
  readonly accentB: Color;
  readonly brume: Color;
}

const palette = (h: string, z: string, a: string, b: string, f: string): Palette => ({
  horizon: new Color(h),
  zenith: new Color(z),
  accentA: new Color(a),
  accentB: new Color(b),
  brume: new Color(f),
});

/** Une palette par zone : le ciel, les néons et la brume changent ensemble. */
const PALETTES: readonly Palette[] = [
  palette('#6b1457', '#0a0618', '#00e5ff', '#ff2bd6', '#35103f'),
  palette('#43238f', '#060a20', '#2af0ff', '#9a5cff', '#1c1548'),
  palette('#93384f', '#150d38', '#7be4ff', '#ff5a8f', '#45204a'),
  palette('#0b4a58', '#020814', '#4dffc3', '#3f8cff', '#0a3340'),
  palette('#142e70', '#010208', '#a8dcff', '#a06bff', '#070c22'),
];

const OR = new Color('#ffb52e');

/** Uniformes partagés par tous les matériaux : une seule source pour l'ambiance. */
export class Ambiance {
  readonly uniformes = {
    uTemps: { value: 0 },
    uHorizon: { value: new Color() },
    uZenith: { value: new Color() },
    uAccentA: { value: new Color() },
    uAccentB: { value: new Color() },
    uBrume: { value: new Color() },
    uBrumeY: { value: -12 },
    uDensite: { value: 0.012 },
    uEclair: { value: 0 },
    uLampe: { value: new Vector3() },
    uLampeCouleur: { value: new Color() },
    uOnde: { value: new Vector3(0, 0, 1.6) },
    uOndeCouleur: { value: OR.clone() },
    uVisee: { value: new Vector4() },
    uEtoiles: { value: 0.3 },
    uAurore: { value: 0 },
    uPlanete: { value: 0 },
    uCouvert: { value: 0 },
    uRayonEclipse: { value: 0.12 },
    uPouls: { value: 0 },
  };
  /** Position lissée dans les zones, de 0 (surface) à 4 (orbite). */
  progression = 0;
  couvertVise = 0;

  constructor() {
    this.applique();
  }

  couleurTon(ton: 0 | 1): Color {
    return ton === 0 ? this.uniformes.uAccentA.value : this.uniformes.uAccentB.value;
  }

  avance(dt: number, altitude: number): void {
    const u = this.uniformes;
    u.uTemps.value += dt;
    this.progression = amorti(this.progression, progressionZones(altitude), 1.2, dt);
    u.uCouvert.value = amorti(u.uCouvert.value, this.couvertVise, 1.5, dt);
    u.uEclair.value = amorti(u.uEclair.value, 0, 7, dt);
    u.uPouls.value = amorti(u.uPouls.value, 0, 3, dt);
    this.applique();
  }

  private applique(): void {
    const u = this.uniformes;
    const p = borne(this.progression, 0, PALETTES.length - 1);
    const i = Math.min(Math.floor(p), PALETTES.length - 2);
    const [a, b] = [PALETTES[i], PALETTES[i + 1]];
    if (!a || !b) return;
    const t = lisse(0.55, 1, p - i);
    u.uHorizon.value.lerpColors(a.horizon, b.horizon, t);
    u.uZenith.value.lerpColors(a.zenith, b.zenith, t);
    u.uAccentA.value.lerpColors(a.accentA, b.accentA, t);
    u.uAccentB.value.lerpColors(a.accentB, b.accentB, t);
    u.uBrume.value.lerpColors(a.brume, b.brume, t);
    u.uEtoiles.value = 0.3 + 0.9 * lisse(0.5, 3.2, p);
    u.uAurore.value = lisse(2.4, 3, p) * (1 - 0.7 * lisse(3.6, 4, p));
    u.uPlanete.value = lisse(3.4, 4, p);
    u.uRayonEclipse.value = 0.092 + 0.012 * p;
  }
}
