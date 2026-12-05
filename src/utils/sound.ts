import { AlertSoundId, AlertSoundOption } from '../types/clock';

export const ALERT_SOUND_OPTIONS: AlertSoundOption[] = [
  {
    id: 'soft-chime',
    label: 'Soft Chime',
    description: 'Warm ascending harmonic arpeggio with gentle shimmer',
  },
  {
    id: 'zen-bell',
    label: 'Zen Bell',
    description: 'Deep resonant singing bowl with serene overtones',
  },
  {
    id: 'digital-pulse',
    label: 'Digital Pulse',
    description: 'Crisp double-modulated electronic pulse alert',
  },
  {
    id: 'gentle-marimba',
    label: 'Gentle Marimba',
    description: 'Soft wooden melodic triad notes',
  },
];

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

function scheduleTone(ctx: AudioContext, soundId: AlertSoundId): void {
  const now = ctx.currentTime;

  if (soundId === 'digital-pulse') {
    const offsets = [0, 0.14, 0.28, 0.52];
    offsets.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + offset;

      osc.type = 'triangle';
      subOsc.type = 'sine';
      const baseFreq = idx === 3 ? 1318.5 : 987.77; // B5 -> E6 accent
      osc.frequency.setValueAtTime(baseFreq, t);
      subOsc.frequency.setValueAtTime(baseFreq * 2, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

      osc.connect(gain);
      subOsc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      subOsc.start(t);
      osc.stop(t + 0.12);
      subOsc.stop(t + 0.12);
    });
    return;
  }

  if (soundId === 'zen-bell') {
    const partials = [
      { freq: 432, amp: 0.16, decay: 1.85 },
      { freq: 864, amp: 0.065, decay: 1.2 },
      { freq: 1296, amp: 0.028, decay: 0.85 },
      { freq: 216, amp: 0.07, decay: 1.75 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(p.amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    });
    return;
  }

  if (soundId === 'gentle-marimba') {
    const notes = [392.0, 493.88, 587.33, 783.99]; // G4, B4, D5, G5
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
    return;
  }

  // Default: soft-chime (C5, E5, G5, B5, C6 warm chime)
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.09;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    overtone.frequency.setValueAtTime(freq * 2, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.13, t + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + 0.7);
    overtone.stop(t + 0.7);
  });
}

export function playChime(soundId: AlertSoundId = 'soft-chime'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        scheduleTone(ctx, soundId);
      })
      .catch(() => {});
  } else {
    scheduleTone(ctx, soundId);
  }
}

export function playAlertSound(soundId: AlertSoundId = 'soft-chime'): void {
  playChime(soundId);
}

export function playChimePulse(soundId: AlertSoundId = 'soft-chime'): void {
  playChime(soundId);
}

export function playSoftTap(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.045);
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

export function playGlassTap(step: 1 | 2 | 3): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    const freqs = [659.25, 880, 1174.66]; // E5, A5, D6
    const freq = freqs[step - 1];

    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    shimmer.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    shimmer.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    shimmer.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    shimmer.start(now);
    osc.stop(now + 0.24);
    shimmer.stop(now + 0.24);
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

export function playLiquidGlassUnlockSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    // Shimmering crystalline lydian glass arpeggio (C5 -> E5 -> G5 -> B5 -> D6 -> F#6)
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1479.98];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2.5, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.09, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.88);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.92);
      overtone.stop(t + 0.92);
    });
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

export function playSoftThock(step: 1 | 2 | 3): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    const baseFreqs = [170, 225, 310];
    const freq = baseFreqs[step - 1];

    const bodyOsc = ctx.createOscillator();
    const clickOsc = ctx.createOscillator();
    const gain = ctx.createGain();

    bodyOsc.type = 'sine';
    clickOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(freq * 0.52, now + 0.065);
    clickOsc.frequency.setValueAtTime(freq * 2.4, now);
    clickOsc.frequency.exponentialRampToValueAtTime(freq * 0.9, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    bodyOsc.connect(gain);
    clickOsc.connect(gain);
    gain.connect(ctx.destination);

    bodyOsc.start(now);
    clickOsc.start(now);
    bodyOsc.stop(now + 0.095);
    clickOsc.stop(now + 0.095);
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

export function playNeumorphicUnlockSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const fire = () => {
    const now = ctx.currentTime;
    // Warm tactile wooden/silicone hardware chord (F4, A4, C5, E5, G5)
    const notes = [349.23, 440.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      sub.start(t);
      osc.stop(t + 0.55);
      sub.stop(t + 0.55);
    });
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}
