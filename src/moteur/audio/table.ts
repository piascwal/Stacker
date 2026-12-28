/** Table de mixage : deux bus (musique, effets), une réverbération, un limiteur. */
export class TableDeMixage {
  readonly musique: GainNode;
  readonly effets: GainNode;
  readonly echo: GainNode;
  readonly bruit: AudioBuffer;
  private readonly sortie: GainNode;

  constructor(readonly ctx: AudioContext) {
    const limiteur = ctx.createDynamicsCompressor();
    limiteur.threshold.value = -14;
    limiteur.ratio.value = 6;
    limiteur.connect(ctx.destination);
    this.sortie = this.gain(1, limiteur);
    this.musique = this.gain(0.5, this.sortie);
    this.effets = this.gain(0.8, this.sortie);
    const reverbe = ctx.createConvolver();
    reverbe.buffer = this.creeReverbe(2.8);
    reverbe.connect(this.gain(0.55, this.sortie));
    this.echo = this.gain(1, reverbe);
    this.bruit = this.creeBruit(2);
  }

  gain(valeur: number, vers: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = valeur;
    g.connect(vers);
    return g;
  }

  regle(son: boolean, musique: number, effets: number): void {
    const t = this.ctx.currentTime;
    this.sortie.gain.setTargetAtTime(son ? 1 : 0, t, 0.03);
    this.musique.gain.setTargetAtTime(musique * 0.8, t, 0.05);
    this.effets.gain.setTargetAtTime(effets, t, 0.05);
  }

  private creeBruit(duree: number): AudioBuffer {
    const tampon = this.ctx.createBuffer(1, this.ctx.sampleRate * duree, this.ctx.sampleRate);
    const d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return tampon;
  }

  private creeReverbe(duree: number): AudioBuffer {
    const n = this.ctx.sampleRate * duree;
    const tampon = this.ctx.createBuffer(2, n, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = tampon.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    return tampon;
  }
}

export interface Note {
  readonly frequence: number;
  readonly duree: number;
  readonly volume: number;
  readonly onde?: OscillatorType;
  readonly attaque?: number;
  /** Fréquence d'arrivée, pour un glissando. */
  readonly vers?: number;
  readonly filtre?: number;
  readonly echo?: number;
  readonly quand?: number;
}

export function joueNote(table: TableDeMixage, bus: AudioNode, n: Note): void {
  const { ctx } = table;
  const t = n.quand ?? ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = n.onde ?? 'sine';
  osc.frequency.setValueAtTime(n.frequence, t);
  if (n.vers) osc.frequency.exponentialRampToValueAtTime(n.vers, t + n.duree);
  const g = ctx.createGain();
  enveloppe(g.gain, t, n.volume, n.attaque ?? 0.004, n.duree);
  let source: AudioNode = osc;
  if (n.filtre) {
    const f = ctx.createBiquadFilter();
    f.frequency.setValueAtTime(n.filtre, t);
    osc.connect(f);
    source = f;
  }
  source.connect(g);
  g.connect(bus);
  if (n.echo) g.connect(table.gain(n.echo, table.echo));
  osc.start(t);
  osc.stop(t + n.duree + 0.05);
}

export interface Souffle {
  readonly frequence: number;
  readonly vers?: number;
  readonly finesse?: number;
  readonly duree: number;
  readonly volume: number;
  readonly attaque?: number;
  readonly type?: BiquadFilterType;
  readonly echo?: number;
  readonly quand?: number;
}

/** Bruit blanc filtré : chocs, verre, vent, tonnerre. */
export function joueSouffle(table: TableDeMixage, bus: AudioNode, s: Souffle): void {
  const { ctx } = table;
  const t = s.quand ?? ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = table.bruit;
  source.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = s.type ?? 'bandpass';
  f.Q.value = s.finesse ?? 1;
  f.frequency.setValueAtTime(s.frequence, t);
  if (s.vers) f.frequency.exponentialRampToValueAtTime(s.vers, t + s.duree);
  const g = ctx.createGain();
  enveloppe(g.gain, t, s.volume, s.attaque ?? 0.003, s.duree);
  source.connect(f).connect(g).connect(bus);
  if (s.echo) g.connect(table.gain(s.echo, table.echo));
  source.start(t, Math.random());
  source.stop(t + s.duree + 0.05);
}

function enveloppe(g: AudioParam, t: number, volume: number, attaque: number, duree: number): void {
  g.setValueAtTime(0.0001, t);
  g.exponentialRampToValueAtTime(volume, t + attaque);
  g.exponentialRampToValueAtTime(0.0001, t + Math.max(duree, attaque + 0.01));
}
