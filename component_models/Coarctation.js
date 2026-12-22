import { BaseModelClass } from "../base_models/BaseModelClass";
import { orifice_b, jet_velocity } from "../helpers/Orifice";

/*
The juxtaductal coarctation shelf.

Why this model exists
---------------------
    A coarctation of the aorta is not a fixed pipe. The shelf that narrows the aortic lumen is made of
    DUCTAL TISSUE that has migrated into the aortic wall, so it constricts with the ductus arteriosus
    and relaxes with it. Rudolph puts it plainly in the caption of Figure 12.5 of Congenital Diseases
    of the Heart (3rd ed, ch. 12): "The constriction of the ductus has resulted in aortic obstruction."

    This is the mechanism behind the whole clinical picture of critical coarctation:

      - While the duct is patent - held open on prostaglandin E1, or simply not yet closed - the shelf
        is relaxed. Pre- and post-ductal pressures are nearly equal (Rudolph Fig. 12.4: a 3 mmHg mean
        gradient), the saturations are the same above and below, the femoral pulses are palpable, and
        the baby looks well. Four in five of these newborns pass pulse-oximetry screening.
      - As the ductal tissue constricts, the shelf tightens with it. The arm-leg gradient appears, the
        femoral pulses disappear, and the lower body - gut, kidneys, legs - loses its perfusion. The
        obstruction "may not be demonstrable for several days or weeks after birth" (Rudolph), and then
        appears over hours: the one serial observation in the literature records the gradient doubling
        from 30 to 64 mmHg, with the ejection fraction falling to 45 %, in twelve hours
        (Awasthy 2010, doi 10.4103/0974-2069.74054).

    Without this coupling a simulated coarctation gets the arc backwards. The ductus alone is a shunt
    between the pulmonary artery and the descending aorta; while it is open it adds a left-to-right
    steal that pushes EXTRA flow through the isthmus, so closing the duct would LOWER the arm-leg
    gradient rather than raise it. Closure has to tighten the aorta, not just stop the shunt.

What it does
------------
    Every step it reads how far the ductal tissue is constricted - the duct's pulmonary-end diameter as
    a fraction of its anatomic maximum - and sets the isthmus lumen between two diameters:

        diameter = diameter_closed + (diameter_open - diameter_closed) * patency^shelf_exponent

    and then writes the Poiseuille penalty for that lumen onto the isthmus vessel's non-persistent
    resistance multiplier:

        r_factor = (diameter_open / diameter)^4

    The fourth power is Hagen-Poiseuille: halving a lumen multiplies its resistance by sixteen. This is
    why the deterioration is so abrupt, and why it is a true emergency rather than a gradual decline.

    The multiplier is applied with *=, not =, so it composes with anything else written in the same
    step, and it goes on the NON-PERSISTENT layer (r_factor), which the vessel consumes and resets to
    1.0 in calc_resistances. That leaves r_factor_ps free for the user and for scenario edits, and it
    means removing or disabling this model restores the isthmus to its own resistance immediately.

    Because the isthmus vessel composes its multipliers multiplicatively and carries the alpha R->E
    coupling, a tightening shelf also stiffens that segment, as a fibromuscular narrowing does.

Parameters as an echocardiographer would measure them
-----------------------------------------------------
    diameter_open / diameter_closed are the isthmus lumen in mm, which is what is actually measured at
    the bedside. The default open diameter, 1.9 mm, is the mean of 26 consecutive neonates with
    isolated critical coarctation (Hysko 2023, doi 10.1016/j.jacadv.2023.100326); it widens to
    2.8-3.0 mm after relief. An isthmus z-score at or below about -2 marks the lesions that do badly.

    The resistance the model writes is a MULTIPLIER on the isthmus vessel's own r_for, not an absolute
    resistance, so diameter_open is the reference point: with the duct fully patent the multiplier is
    exactly 1.0 and the vessel behaves as the scenario set it up.

Not modelled
------------
    The shelf's own geometry (eccentricity, length, the position of the ductal insertion relative to
    it) and any convective/Bernoulli loss across it: the isthmus stays a linear resistance, so the
    model gives a pressure drop, not a jet. The Doppler probe's `dao` site insonates the isthmus with a
    FIXED diameter set by the scenario, so its velocity does not track this narrowing lumen - read the
    gradient, not the velocity, when the shelf is moving.

    Collateral circulation is not modelled either, and should not be for a neonate: because there is no
    functional obstruction before birth, no collaterals develop (Rudolph). That is precisely why the
    newborn decompensates so fast where an older child with the same anatomy does not.
*/

export class Coarctation extends BaseModelClass {
  // static properties
  static model_type = "Coarctation";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // -----------------------------------------------
    // independent properties
    // -----------------------------------------------
    this.isthmus_model = "AD"; // BloodVessel carrying the isthmus resistor (AAR -> AD)
    this.isthmus_resistor = "AAR_AD"; // that resistor, read for the flow the jet velocity is built from
    this.duct_model = "Pda"; // where the ductal tissue's constriction is read
    // Vena-contracta contraction of the shelf (Cd, 0..1). A coarctation shelf is a sharp fibromuscular
    // ridge projecting into the lumen, not a smooth funnel, so it sits at the sharp-edged end of the
    // range (~0.6-0.65) rather than the duct's 0.9.
    this.discharge_coeff = 0.65;
    this.diameter_open = 1.9; // isthmus lumen (mm) with the ductal tissue fully relaxed
    this.diameter_closed = 1.0; // isthmus lumen (mm) once the ductal tissue has fully constricted
    this.shelf_exponent = 1.0; // how the lumen follows duct patency; >1 delays the narrowing
    this.max_r_factor = 1.0e4; // ceiling on the multiplier, so a vanishing lumen stays finite

    // -----------------------------------------------
    // dependent properties (recomputed each step)
    // -----------------------------------------------
    this.patency = 1.0; // ductal tissue, 0 (fully constricted) .. 1 (fully relaxed)
    this.diameter = 1.9; // current isthmus lumen (mm)
    this.r_factor = 1.0; // Poiseuille penalty written onto the isthmus this step
    this.bernoulli_b = 0.0; // orifice coefficient B = K/A_eff² (mmHg·s²/L²)
    this.velocity = 0.0; // jet velocity through the shelf (m/s), signed with the flow

    // -----------------------------------------------
    // local references (preceded with _)
    // -----------------------------------------------
    this._isthmus = null;
    this._resistor = null;
    this._duct = null;
  }

  init_model(args = {}) {
    super.init_model(args);
    this._isthmus = this._model_engine.models[this.isthmus_model] ?? null;
    this._resistor = this._model_engine.models[this.isthmus_resistor] ?? null;
    this._duct = this._model_engine.models[this.duct_model] ?? null;
  }

  calc_model() {
    const isthmus = this._isthmus;
    const duct = this._duct;
    if (!isthmus || !duct) return;

    // ----- how far the ductal tissue is constricted -----
    // The duct's pulmonary end is the part that constricts (see Pda: closure begins there and the
    // aortic ampulla stays open), so its diameter as a fraction of the anatomic maximum is the
    // cleanest reading of the tissue's state. A duct that is not patent at all reads 0.
    const d_max = duct.diameter_pa_max;
    const p = d_max > 0.0 ? Math.min(Math.max(duct.diameter_pa / d_max, 0.0), 1.0) : 0.0;
    this.patency = p;

    // ----- the shelf's lumen -----
    const d_open = this.diameter_open;
    const d_closed = Math.min(this.diameter_closed, d_open); // never wider when constricted
    const d = d_closed + (d_open - d_closed) * Math.pow(p, this.shelf_exponent);
    this.diameter = d;

    // ----- Poiseuille penalty, relative to the open lumen -----
    // r ∝ 1/d⁴, normalised so a fully patent duct leaves the isthmus exactly as the scenario set it.
    const ratio = d > 0.0 ? d_open / d : Infinity;
    const f = d > 0.0 ? Math.min(Math.pow(ratio, 4), this.max_r_factor) : this.max_r_factor;
    this.r_factor = f;

    // compose with whatever else writes the non-persistent layer this step; the vessel consumes it
    // and resets it to 1.0 in calc_resistances
    isthmus.r_factor *= f;

    // ----- convective (Bernoulli) loss across the shelf -----
    // A narrowing this tight loses most of its pressure to acceleration, not to viscosity, so the
    // isthmus carries a quadratic term as well: ΔP = r·Q + B·Q². The Resistor solves that exactly per
    // step (f = 2ΔP / (r + √(r² + 4·B·ΔP))), so there is no lag or chatter to linearise around, unlike
    // the duct's wide-open low-resistance case which needs Pda's semi-implicit form.
    //
    // B is written as the vessel's BASE r_k rather than through a factor, because the term baby's
    // isthmus has no quadratic term at all (r_k = 0) and a multiplier on zero stays zero. The vessel
    // still applies its own r_k factor stack on top, and pushes the result down to the resistor.
    const b = orifice_b(d, this.discharge_coeff);
    this.bernoulli_b = b;
    isthmus.r_k = b;

    // The jet velocity the Bernoulli term implies, which is exactly the continuity velocity through
    // the vena contracta (see helpers/Orifice). This is the honest Doppler read-out for the shelf: it
    // and the gradient are now one calculation rather than two independent guesses. Point the
    // scenario's `dao` Doppler site at it as a "jet" source to get the per-beat envelope.
    this.velocity = this._resistor ? jet_velocity(b, this._resistor.flow) : 0.0;
  }
}
