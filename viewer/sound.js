// Plays the library's WAV files. Audio starts only after a click or key press, as browsers require.
export function createSound(url) {
  let context, out
  const loaded = new Map()
  const fetchSound = (name) => {
    if (!loaded.has(name)) loaded.set(name, fetch(url(name)).then((r) => r.arrayBuffer()).then((b) => context.decodeAudioData(b)).catch(() => (loaded.delete(name), null)))
    return loaded.get(name)
  }
  return {
    enabled: true,
    wake() {
      if (!context) {
        context = new AudioContext()
        out = context.createDynamicsCompressor()
        out.connect(context.destination)
      }
      if (context.state === 'suspended') context.resume()
    },
    async play(name, gain = 1) {
      if (!this.enabled || !context) return
      const asked = context.currentTime, buffer = await fetchSound(name)
      if (!buffer || context.currentTime - asked > 0.25) return
      const source = new AudioBufferSourceNode(context, { buffer, playbackRate: 0.96 + Math.random() * 0.08 })
      source.connect(new GainNode(context, { gain: gain * 0.7 })).connect(out)
      source.start()
    }
  }
}
