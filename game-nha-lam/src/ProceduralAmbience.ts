type AmbienceNodes = {
  context: AudioContext
  source: AudioBufferSourceNode
  gain: GainNode
}

export class ProceduralAmbience {
  private nodes?: AmbienceNodes

  start(chapter: number, master: number, masked: boolean): void {
    this.stop()
    try {
      const context = new AudioContext()
      const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
      const data = buffer.getChannelData(0)
      for (let index = 0; index < data.length; index += 1) {
        data[index] = (Math.random() * 2 - 1) * 0.24
      }
      const source = context.createBufferSource()
      const filter = context.createBiquadFilter()
      const gain = context.createGain()
      source.buffer = buffer
      source.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = chapter === 5 ? 480 : chapter === 4 ? 620 : 820
      gain.gain.value = master * (masked ? 0.018 : 0.035)
      source.connect(filter).connect(gain).connect(context.destination)
      source.start()
      this.nodes = { context, source, gain }
    } catch (error) {
      console.error('Không thể phát môi trường âm thanh.', error)
    }
  }

  setVolume(master: number, muted: boolean, masked: boolean): void {
    if (!this.nodes) return
    this.nodes.gain.gain.value = muted ? 0 : master * (masked ? 0.018 : 0.035)
  }

  stop(): void {
    if (!this.nodes) return
    this.nodes.source.stop()
    void this.nodes.context.close()
    this.nodes = undefined
  }
}
