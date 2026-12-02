// SALT MIRROR — synthesized sound: short WebAudio voices for shots, parries, kills and UI. No audio files.

export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  function noise(dur, gain) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g).connect(c.destination);
    src.start(t);
  }
  // A tiny bass-and-arp loop so the arena has a pulse under the sound effects.
  // Two bars of A minor: root notes on the beat, sparse sparkle arps off it.
  const BASS_LINE = [110, 110, 130.81, 110, 98, 98, 146.83, 164.81];
  const ARP_LINE = [440, 523.25, 659.25, 523.25, 440, 659.25, 783.99, 659.25];
  let musicTimer = null;
  let beat = 0;
  function startMusic() {
    if (musicTimer || muted) return;
    const c = ensure();
    if (!c) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const i = beat % 8;
      tone(BASS_LINE[i], 0.22, 'triangle', 0.035);
      if (beat % 2 === 0) tone(ARP_LINE[i], 0.14, 'sine', 0.018);
      beat++;
    }, 240);
  }
  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }
  return {
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    startMusic,
    stopMusic,
    react(events) {
      for (const ev of events) {
        if (ev.type === 'shot') tone(240, 0.05, 'square', 0.015, 120);
        else if (ev.type === 'parry') tone(880, 0.09, 'triangle', 0.06, 1320);
        else if (ev.type === 'perfect') { tone(1318, 0.16, 'triangle', 0.09, 1975); tone(659, 0.2, 'sine', 0.05); }
        else if (ev.type === 'kill') noise(0.18, 0.07);
        else if (ev.type === 'hurt') tone(160, 0.25, 'sawtooth', 0.09, 60);
        else if (ev.type === 'graze') tone(1560, 0.04, 'sine', 0.025);
        else if (ev.type === 'shatter') { noise(0.4, 0.12); tone(90, 0.4, 'sine', 0.1, 40); }
        else if (ev.type === 'surge') { tone(1046, 0.2, 'triangle', 0.08, 2093); tone(523, 0.3, 'sine', 0.05, 1046); }
        else if (ev.type === 'pickup') tone(1318, 0.12, 'sine', 0.06, 1760);
        else if (ev.type === 'waveclear') { tone(523, 0.12, 'triangle', 0.06); tone(784, 0.18, 'triangle', 0.06); }
        else if (ev.type === 'upgrade') tone(1046, 0.14, 'triangle', 0.07, 1568);
        else if (ev.type === 'gameover') tone(220, 0.7, 'sawtooth', 0.07, 55);
      }
    },
  };
}
