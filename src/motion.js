// Tracks describe how one joint moves over time. Build them left to right:
// track(0).wait(0.2).to(90, 0.6, 'in').settle(4) and read a value with .at(seconds).
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => x * x * x * (x * (x * 6 - 15) + 10)

export const eases = {
  linear: (x) => x,
  smooth,
  in: (x) => x * x,
  heavy: (x) => x * x * x,
  out: (x) => 1 - (1 - x) * (1 - x),
  soft: (x) => 1 - (1 - x) ** 3,
  inout: (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x)),
  // A pair for looping machines: spinup ends, and spindown starts, at twice the average speed.
  spinup: (x) => x * x * x * (2 - x),
  spindown: (x) => 1 - (1 - x) ** 3 * (1 + x)
}

// Fades an oscillation out so a clip can end exactly on its state.
const fade = (x) => 1 - smooth(clamp((x - 0.6) / 0.4))

class Track {
  constructor(from) {
    this.value = from
    this.start = from
    this.length = 0
    this.parts = []
  }
  add(duration, end, fn) {
    if (!(duration > 0)) throw new Error('A move needs a duration above zero')
    this.parts.push({ t0: this.length, duration, fn })
    this.length += duration
    this.value = end
    return this
  }
  wait(duration) {
    const v = this.value
    return this.add(duration, v, () => v)
  }
  until(time) {
    return time > this.length + 1e-9 ? this.wait(time - this.length) : this
  }
  to(v, duration, ease = 'smooth') {
    const a = this.value,
      f = eases[ease]
    return this.add(duration, v, (x) => a + (v - a) * f(x))
  }
  by(d, duration, ease) {
    return this.to(this.value + d, duration, ease)
  }
  // Damped oscillation around the current value. `amount` is the first swing.
  settle(amount, duration = 0.6, hz = 5, damping = 5) {
    const a = this.value
    return this.add(
      duration,
      a,
      (x) => a + amount * Math.sin(2 * Math.PI * hz * x * duration) * Math.exp(-damping * x * duration) * fade(x)
    )
  }
  // Accelerates into a hard stop, then rebounds. Each bounce keeps `bounce` of the speed.
  fall(v, duration, bounce = 0.25, count = 2) {
    const a = this.value,
      travel = v - a
    this.to(v, duration, 'in')
    let e = bounce
    for (let i = 0; i < count; i++, e *= bounce) {
      const height = travel * e * e
      this.add(Math.max(0.03, 2 * duration * e), v, (x) => v - height * 4 * x * (1 - x))
    }
    return this
  }
  // Moves in even clicks: a quick step, then a short rest.
  clicks(v, duration, count, snap = 0.55) {
    const a = this.value
    return this.add(duration, v, (x) => {
      const n = Math.min(count - 1, Math.floor(x * count)),
        f = clamp((x * count - n) / snap)
      return a + ((v - a) * (n + smooth(f))) / count
    })
  }
  // Drags with friction: the speed surges and sticks while progress stays monotonic.
  grind(v, duration, catches = 3, stick = 0.75) {
    const a = this.value,
      w = 2 * Math.PI * catches
    return this.add(duration, v, (x) => {
      const y = smooth(x) * 0.6 + x * 0.4
      return a + (v - a) * (y - (stick * Math.sin(w * y)) / w)
    })
  }
  at(t) {
    if (t <= 0) return this.start
    if (t >= this.length) return this.value
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]
      if (t >= p.t0) return p.fn(clamp((t - p.t0) / p.duration))
    }
    return this.start
  }
}
export const track = (from) => new Track(from)
