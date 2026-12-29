const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

export const villageExchanges = {
  well: ['well-01', 'well-02', 'well-03', 'well-04'],
  stall: ['stall-01', 'stall-02', 'stall-03', 'stall-04'],
}

export const marketCalls = ['market-fish', 'market-meat', 'market-vegetables']
const marketFoley = 'market-foley'

export function createVillageVoices(context, output, effectsOutput, decode) {
  const buffers = new Map()
  const channels = new Map()
  let active = false
  for (const clip of [...Object.values(villageExchanges).flat(), ...marketCalls, marketFoley]) {
    decode(clip, clip === marketFoley ? 'audio' : 'voice/village')
      .then(buffer => buffers.set(clip, buffer))
      .catch(error => console.warn(`Village audio clip unavailable: ${clip}`, error))
  }

  function release(channel) {
    if (!channel.source) return
    const source = channel.source
    channel.source = null
    source.onended = null
    source.stop()
    source.disconnect()
  }

  function start(channel) {
    if (channel.offset >= channel.buffer.duration) return
    const source = context.createBufferSource()
    source.buffer = channel.buffer
    source.connect(channel.filter)
    source.onended = () => {
      if (channel.source !== source) return
      channel.offset = channel.buffer.duration
      channel.source = null
      source.disconnect()
    }
    channel.source = source
    channel.started = context.currentTime
    source.start(0, channel.offset)
  }

  function stop(key) {
    const channel = channels.get(key)
    if (!channel) return
    release(channel)
    channel.filter.disconnect()
    channel.pan.disconnect()
    channel.gain.disconnect()
    channels.delete(key)
  }

  return {
    duration(key) { return buffers.get(key)?.duration ?? 0 },
    setActive(next) {
      if (active === next) return
      active = next
      for (const channel of channels.values()) {
        if (active && !channel.source) start(channel)
        if (!active && channel.source) {
          channel.offset += context.currentTime - channel.started
          release(channel)
        }
      }
    },
    play(key, voice) {
      const buffer = buffers.get(voice)
      if (!buffer) return false
      stop(key)
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      const pan = context.createStereoPanner()
      const gain = context.createGain()
      gain.gain.value = 0
      const foley = voice === marketFoley
      const vendor = marketCalls.includes(voice)
      filter.connect(pan).connect(gain).connect(foley ? effectsOutput : output)
      const channel = { buffer, filter, pan, gain, offset: 0, source: null, started: 0,
        range: foley ? 17 : vendor ? 27 : 19, level: foley ? .43 : .87,
        attenuation: vendor ? .15 : .22 }
      channels.set(key, channel)
      if (active) start(channel)
      return true
    },
    stop,
    position(key, speaker, listener, camera) {
      const channel = channels.get(key)
      if (!channel) return
      const dx = speaker.x - listener.x
      const dz = speaker.z - listener.z
      const distance = Math.hypot(dx, dz)
      const falloff = clamp((channel.range - distance) / 10, 0, 1)
      const pan = (dx * camera.matrixWorld.elements[0] + dz * camera.matrixWorld.elements[2]) /
        Math.max(1, distance)
      const now = context.currentTime
      channel.gain.gain.setTargetAtTime(channel.level * falloff / (1 + (distance * channel.attenuation) ** 2), now, .085)
      channel.pan.pan.setTargetAtTime(clamp(pan, -.95, .95), now, .07)
      channel.filter.frequency.setTargetAtTime(10500 / (1 + (distance / 9) ** 2), now, .12)
    },
  }
}
