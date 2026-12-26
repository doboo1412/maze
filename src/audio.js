const files = {
  click: 'click.wav', map: 'map.wav', turn: 'turn.wav',
  coin: 'coin.wav', win: 'win.mp3',
  step1: 'step1.wav', step2: 'step2.wav', step3: 'step3.wav',
  sea: 'sea.mp3', bird1: 'bird1.mp3', bird2: 'bird2.mp3',
}

// Blend the decoded tail into the head. The loop jumps to the *next*
// sample after the blended head, avoiding any MP3 encoder padding.
function blendLoop(buffer) {
  const overlap = Math.round(1.3 * buffer.sampleRate)
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const samples = buffer.getChannelData(ch)
    for (let i = 0; i < overlap; i++) {
      const angle = (Math.PI / 2) * i / overlap
      const tail = buffer.length - overlap + i
      samples[tail] = samples[tail] * Math.cos(angle) + samples[i] * Math.sin(angle)
    }
  }
  return overlap / buffer.sampleRate
}

export class GameAudio {
  buffers = {}
  muted = false
  paused = false
  foot = 0

  // Called synchronously from the first pointer or keyboard event.
  unlock() {
    if (this.muted) return
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext()
        this.master = this.ctx.createGain()
        this.master.connect(this.ctx.destination)
        this.ambience = this.ctx.createGain()
        this.ambience.gain.value = 0
        this.ambience.connect(this.master)
        document.addEventListener('visibilitychange', () => this.mix())
        this.mix()
        for (const [name, file] of Object.entries(files)) this.load(name, file)
      } catch {
        this.ctx = null
        return
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }

  async load(name, file) {
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'audio/' + file)
      if (!response.ok) return
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer())
      this.buffers[name] = buffer
      if (name === 'sea') {
        const start = blendLoop(buffer)
        const surf = this.ctx.createBufferSource()
        surf.buffer = buffer
        surf.loop = true
        surf.loopStart = start
        surf.connect(this.ambience)
        surf.start(0, start)
      } else if (name === 'bird1' || name === 'bird2') {
        if (!this.birds) {
          this.birds = true
          this.scheduleBird(4 + Math.random() * 6)
        }
      } else if (name === this.pending && performance.now() < this.deadline) {
        this.play(name)
      }
    } catch {
      // One unavailable recording must not disable the remaining sounds.
    }
  }

  scheduleBird(delay) {
    const key = this.buffers.bird1 && (!this.buffers.bird2 || Math.random() < 0.5) ? 'bird1' : 'bird2'
    const bird = this.sound(key, 0.68, 0.9 + Math.random() * 0.2, this.ambience, delay)
    bird.onended = () => this.scheduleBird(15 + Math.random() * 21)
  }

  mix() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.muted || document.hidden ? 0 : 1, now, 0.018)
    this.ambience.gain.setTargetAtTime(this.paused ? 0.075 : 0.31, now, 0.2)
  }

  setMuted(muted) {
    this.muted = muted
    if (!muted) this.unlock()
    this.mix()
  }

  setPaused(paused) {
    this.paused = paused
    this.mix()
  }

  sound(name, volume, rate = 1, output = this.master, delay = 0) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.buffers[name]
    source.playbackRate.value = rate
    const gain = this.ctx.createGain()
    gain.gain.value = volume
    source.connect(gain).connect(output)
    source.start(this.ctx.currentTime + delay)
    return source
  }

  play(name, speed = 1) {
    if (!this.ctx || this.muted || document.hidden) return
    if (name === 'step') {
      if (this.paused) return
      this.foot = (this.foot + 1 + Math.floor(Math.random() * 2)) % 3
      const key = 'step' + (this.foot + 1)
      if (this.buffers[key]) this.sound(key, 0.15 + speed * 0.17, 0.85 + 0.19 * speed + Math.random() * 0.09)
      return
    }
    if (!this.buffers[name]) {
      this.pending = name
      this.deadline = performance.now() + 180
      return
    }
    const volume = { click: 0.43, map: 0.38, turn: 0.51, coin: 0.41, win: 0.94 }[name]
    if (volume) this.sound(name, volume, name === 'coin' ? 0.94 + Math.random() * 0.15 : 1)
  }
}
