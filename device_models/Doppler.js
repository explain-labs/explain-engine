import { BaseModelClass } from "../base_models/BaseModelClass";

// A read-only echo Doppler probe. Every step it reads the velocity an echo machine would show at each
// site, and at each ventricular activation it latches the measurements of the beat that just ended.
// It never writes to the models it samples, so it can be added or removed without changing the physiology.
//
// Velocity is the PEAK (envelope) velocity in m/s, positive in the physiological direction: forward
// through a valve or vessel, left to right through a shunt. Which way up that is drawn on an echo screen
// depends on the view and belongs to the user interface.
//
//   kind "jet"     a velocity the shunt model already computes from its effective orifice (Pda, Shunts)
//   kind "valve"   Σflow / Σarea over the open valves in `sources`. The area is the valve's full opening,
//                  not the leaflets' momentary one: flow / HeartValve.area_eff runs to several m/s on the
//                  last drops through a closing valve, which no pulsed-wave gate shows
//   kind "vessel"  flow / area of a vessel of `diameter` mm, times the peak-to-mean factor of its profile
//
// `profile` is the exponent n of the velocity profile 1 - (r/R)^n. 0 means flat (peak = mean); otherwise
// peak / mean = (n + 2) / n, so 2 is a parabola.
export class Doppler extends BaseModelClass {
  // static properties
  static model_type = "Doppler";

  constructor(model_ref, name = "") {
    // call the constructor of the parent class
    super(model_ref, name);

    // initialize independent properties
    this.sites = []; // list of { name, kind, sources, diameter, profile }; see above
    this.onset_fraction = 0.05; // a jet starts and ends where it crosses this fraction of the previous beat's peak
    this.reverse_threshold = 0.02; // m/s; slower than this counts as no flow (rl_fraction, mean gradient)
    this.beat_timeout = 3.0; // s without a beat after which the measurements read 0

    // initialize dependent properties
    this.velocity = {}; // current peak velocity per site (m/s), Doppler.velocity.<site>
    this.available = {}; // 1 when the site can be insonated in this patient, 0 when it is absent or shut off
    this.beat = {}; // measurements of the previous beat, Doppler.beat.<site>_<field>
    this.heart_rate = 0.0; // rate of the previous beat (bpm)

    // local properties
    this._heart = null;
    this._sites = []; // resolved sites with their running accumulators
    this._beat_time = 0.0; // time since the last ventricular activation (s)
    this._atrial_time = -1.0; // time of the atrial activation within this beat (s), -1 = none yet
    this._seen_beat = false; // the beat under way started with an activation, so it is complete at the next one
  }

  init_model(args = []) {
    super.init_model(args);

    const models = this._model_engine.models;
    this._heart = models["Heart"] ?? null;
    this.velocity = {};
    this.available = {};
    this.beat = {};
    this._sites = [];

    for (const def of this.sites) {
      const n = def.profile ?? 0;
      const s = {
        name: def.name,
        kind: def.kind,
        // [model, property] pairs; plain data, because the engine state is structured-cloned
        sources: (def.sources ?? [])
          .map((path) => String(path).split("."))
          .filter(([m]) => models[m])
          .map(([m, p]) => ({ model: models[m], prop: p ?? "flow" })),
        gate: null, // the diameter that must be open for a jet site, { model, prop }
        diameter: def.diameter ?? 0.0,
        peak_factor: n > 0 ? (n + 2) / n : 1.0,
        open: [], // the sources that carry flow now
        area: 0.0, // area the mean velocity refers to (m2), 0 for a jet
        prev_peak: 0.0,
      };
      if (def.open_if) {
        const [m, p] = String(def.open_if).split(".");
        if (models[m]) s.gate = { model: models[m], prop: p };
      }
      this._reset(s);
      this._sites.push(s);
      this.velocity[s.name] = 0.0;
      this._refresh(s);
      this._publish(s, null);
    }
  }

  calc_model() {
    const heart = this._heart;

    // the beat ends at the next ventricular activation
    if (heart && heart.ncc_ventricular === 1) {
      const complete = this._seen_beat && this._beat_time > 0.0;
      this.heart_rate = complete ? 60.0 / this._beat_time : 0.0;
      for (const s of this._sites) {
        this._publish(s, complete && s.open.length ? this._measure(s) : null);
        this._reset(s);
        this._refresh(s);
      }
      this._seen_beat = true;
      this._beat_time = 0.0;
      this._atrial_time = -1.0;
    }
    if (heart && heart.ncc_atrial === 1) this._atrial_time = this._beat_time;

    const t = this._beat_time;
    const sites = this._sites;
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      if (!s.open.length) continue;
      const v = this._read(s);
      this.velocity[s.name] = v;
      this._accumulate(s, v, t);
    }
    this._beat_time += this._t;

    // no beat any more: the read-outs of the last one are stale
    if (this._beat_time > this.beat_timeout) {
      this._seen_beat = false;
      this._beat_time = 0.0;
      this._atrial_time = -1.0;
      this.heart_rate = 0.0;
      for (const s of sites) {
        this._publish(s, null);
        this._reset(s);
        this._refresh(s);
      }
    }
  }

  // which sources are open, and the area they share. Done at every beat (and every beat_timeout without
  // one) instead of every step: a diameter changed mid-beat shows up from the next beat on.
  _refresh(s) {
    s.open = [];
    s.area = 0.0;
    if (s.kind === "jet") {
      const src = s.sources[0];
      if (src && src.model.is_enabled && (!s.gate || s.gate.model[s.gate.prop] > 0.0)) s.open.push(src);
    } else if (s.kind === "valve") {
      for (const src of s.sources) {
        const m = src.model;
        if (!m.is_enabled || m.no_flow || m.no_flow_ext || !(m.diameter_eff > 0.0)) continue;
        src.area = m.open_frac * Math.PI * (m.diameter_eff * 0.0005) ** 2;
        if (!(src.area > 0.0)) continue;
        s.area += src.area;
        s.open.push(src);
      }
    } else if (s.diameter > 0.0) {
      s.area = Math.PI * (s.diameter * 0.0005) ** 2;
      for (const src of s.sources) if (src.model.is_enabled && !src.model.no_flow) s.open.push(src);
    }
    this.available[s.name] = s.open.length > 0 ? 1 : 0;
    if (!s.open.length) this.velocity[s.name] = 0.0;
  }

  // the current peak velocity at an open site (m/s)
  _read(s) {
    const open = s.open;
    if (s.kind === "jet") return open[0].model[open[0].prop] || 0.0;

    let flow = 0.0; // L/s
    let area = s.area; // m2
    for (let i = 0; i < open.length; i++) {
      const m = open[i].model;
      flow += m.flow;
      // a regurgitant jet goes through the leaking part of the valve, not through its full opening
      if (m.flow < 0.0 && m.a_min_frac > 0.0) area += m.area_eff - open[i].area;
    }
    return area > 0.0 ? ((flow * 0.001) / area) * s.peak_factor : 0.0;
  }

  _reset(s) {
    s.max = 0.0; s.t_max = 0.0; // highest forward velocity and its time
    s.min = 0.0; s.t_min = 0.0; // strongest reverse velocity (<= 0)
    s.lo = Infinity; // lowest velocity, signed
    s.hi = -Infinity; // highest velocity, signed
    s.sum = 0.0; // ∫v dt (m)
    s.fwd = 0.0; // ∫v dt over forward flow (m)
    s.sq_f = 0.0; s.t_f = 0.0; // ∫v² dt and duration of forward flow
    s.sq_r = 0.0; s.t_r = 0.0; // the same for reverse flow
    s.last = 0.0; // the latest velocity; at the end of the beat this is the end-diastolic one
    s.t_on = -1.0; s.t_off = -1.0; // start and end of the forward jet that holds the peak
    s.on = -1.0; // start of the forward jet under way
    s.held = false; // the jet under way holds the peak so far
    s.e = 0.0; s.t_e = 0.0; // peak before the atrial activation (E wave)
    s.a = 0.0; // peak after it (A wave)
    s.v_atrial = 0.0; // velocity at the atrial activation
    s.t_open = -1.0; // first forward flow in this beat that started after a closed spell
    s.closed = false;
  }

  _accumulate(s, v, t) {
    const dt = this._t;
    const thr = Math.max(this.onset_fraction * s.prev_peak, this.reverse_threshold);

    if (v > s.hi) s.hi = v;
    if (v < s.lo) s.lo = v;
    s.sum += v * dt;
    if (v > 0.0) s.fwd += v * dt;
    if (v > this.reverse_threshold) { s.sq_f += v * v * dt; s.t_f += dt; }
    else if (v < -this.reverse_threshold) { s.sq_r += v * v * dt; s.t_r += dt; }

    // the forward jets of this beat, and which of them holds the peak
    if (v > thr) {
      if (s.on < 0.0) { s.on = t; s.held = false; }
      if (s.closed && s.t_open < 0.0) s.t_open = t;
    } else {
      if (s.on >= 0.0 && s.held) s.t_off = t;
      s.on = -1.0;
      s.closed = true;
    }
    if (v > s.max) {
      s.max = v; s.t_max = t;
      if (s.on >= 0.0) { s.t_on = s.on; s.t_off = -1.0; s.held = true; }
    }
    if (v < s.min) { s.min = v; s.t_min = t; }

    // early and atrial filling
    if (this._atrial_time < 0.0) {
      if (v > s.e) { s.e = v; s.t_e = t; }
      s.v_atrial = v;
    } else if (v > s.a) s.a = v;

    s.last = v;
  }

  // the measurements of the finished beat
  _measure(s) {
    const T = this._beat_time;
    const reverse = -s.min > s.max; // the site runs mostly backwards, e.g. a fetal duct
    const sign = reverse ? -1.0 : 1.0;
    const peak = reverse ? -s.min : s.max;
    const ved = sign * s.last;
    const mean = (sign * s.sum) / T;
    const sq = reverse ? s.sq_r : s.sq_f;
    const t_flow = reverse ? s.t_r : s.t_f;
    const jet = !reverse && s.t_on >= 0.0 && s.t_off > s.t_on;
    const at = jet ? (s.t_max - s.t_on) * 1000.0 : 0.0;
    const et = jet ? (s.t_off - s.t_on) * 1000.0 : 0.0;
    // filling still rising when the atrium fires: E and A are fused and can't be told apart
    const fused = this._atrial_time < 0.0 || s.t_e >= this._atrial_time - 2.0 * this._t;
    const sv = (s.fwd / s.peak_factor) * s.area * 1e6; // mL
    s.prev_peak = s.max;

    return {
      vmax: s.hi,
      vmin: s.lo,
      ved: s.last,
      vmean: s.sum / T,
      pg_max: 4.0 * peak * peak,
      pg_mean: t_flow > 0.0 ? (4.0 * sq) / t_flow : 0.0,
      vti: s.fwd * 100.0,
      sv,
      co: (sv * 60.0) / T,
      at,
      et,
      at_et: et > 0.0 ? at / et : 0.0,
      e: fused ? 0.0 : s.e,
      a: fused ? 0.0 : s.a,
      ea: !fused && s.a > 0.0 ? s.e / s.a : 0.0,
      ri: peak > 0.0 ? (peak - ved) / peak : 0.0,
      pi: mean > 0.0 ? (s.hi - s.lo) / mean : 0.0,
      ped: ved > this.reverse_threshold ? peak / ved : 0.0,
      rl: (s.t_r / T) * 100.0,
      t_open: s.t_open,
      t_close: s.t_off,
    };
  }

  // write the read-outs of a site (zeros without a measurement), so every watch path exists from the start
  _publish(s, m) {
    const b = this.beat;
    for (const f of FIELDS) b[s.name + "_" + f] = m ? m[f] : 0.0;
    s.m_open = m ? m.t_open : -1.0;
    s.m_close = m ? m.t_close : -1.0;

    // isovolumic relaxation: outflow closure to inflow opening, left (av, mv) and right (pv, tv)
    if (s.name === "tv" || s.name === "mv" || s.name === "av" || s.name === "pv") {
      b.ivrt_l = this._ivrt("av", "mv");
      b.ivrt_r = this._ivrt("pv", "tv");
    }
  }

  // from the closure of the outflow valve to the first inflow after it, within one beat (ms)
  _ivrt(out, inflow) {
    let close = -1.0;
    let open = -1.0;
    for (const s of this._sites) {
      if (s.name === out) close = s.m_close ?? -1.0;
      else if (s.name === inflow) open = s.m_open ?? -1.0;
    }
    return close >= 0.0 && open > close ? (open - close) * 1000.0 : 0.0;
  }
}

// the per-beat read-outs of every site, published as Doppler.beat.<site>_<field>
const FIELDS = [
  "vmax", "vmin", "ved", "vmean", // highest, lowest, end-diastolic and time-averaged velocity, signed (m/s)
  "pg_max", "pg_mean", // peak and mean gradient by 4v² (mmHg), in the dominant direction
  "vti", // forward velocity-time integral (cm)
  "sv", "co", // forward stroke volume (mL) and output (mL/min); 0 for jet sites, whose area is not insonated
  "at", "et", "at_et", // acceleration time and ejection time (ms), and their ratio
  "e", "a", "ea", // early and atrial filling peaks (m/s) and their ratio; 0 when fused
  "ri", "pi", "ped", // resistance index, pulsatility index, peak / end-diastolic ratio (0 without diastolic flow)
  "rl", // share of the beat with reverse (right-to-left) flow (%)
];
