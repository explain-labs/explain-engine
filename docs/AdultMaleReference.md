# Adult male: literature reference values

Reference values for validating the `adult_male` scenario: a healthy man of 26 years, 78 kg and 1.80 m (BMI 24, BSA
1.97 m²). He is awake, supine, at rest and post-absorptive, breathing room air at sea level. He is the male counterpart
of [`adult_female`](AdultFemaleReference.md): compiled 2026-11-28 from the same sources wherever they report men.

The machine-readable version is [`scripts/reference/adult_male.json`](../scripts/reference/adult_male.json) (built by
`scripts/reference/_build_adult_male_reference.py`), read by
`scripts/probe_term_reference.mjs --ref scripts/reference/adult_male.json`. Per-kg values use 78 kg; per-m² CMR values
are converted with BSA 1.97 m².

**Grades**
- **A**: a large normative cohort of matching age, sex and method
- **B**: a smaller study, an adjacent age band, a mixed-sex cohort, or a value derived from A/B data
- **C**: textbook range, laboratory reference interval or estimate

Rows whose read-out is "none (reference only)" have no model counterpart in the probe yet.

## Decisions (user, 2026-11-28)

- **Age 26**, so the two adults differ only by sex and size.
- **Blood pressure = male literature + 5 mmHg**, the same rule as the female. NHANES men 18-39 is 119/70 (brachial
  cuff). Men's aorta-to-arm systolic amplification is larger than women's (+6.6 mmHg, Herbert 2014), about 14 mmHg in
  young men (an estimate, not verified), so the literature central pressure is ~105/70, MAP ~86; calibrated to central
  ~110/75, **true mean MAP 91**.
- **HR 62 x CMR stroke volume 106 mL = CO 6.6 L/min** (CI 3.3, the same index as the female). NHANES gives a seated
  resting HR of 71 (50-95); the CMR output (CI 3.0) over the CMR stroke volume implies ~56 in the scanner.
- **RV ejection fraction band 52-66**: between the two tracing conventions (papillary muscles in the RV volume 52 +/- 8,
  in the mass (Maceira) 66 +/- 7), as the female's 56-66.
- **PaCO2 ~40** at sea level: men run 1-2 mmHg above women (Klaestrup 2011, direction only); the female is at 38.
- **VO2 3.27 mL/kg/min**: Mifflin-St Jeor male REE (1780 kcal/day) with Weir, 255 mL/min. Fick check (CO 6.6, Hb 15):
  SvO2 ~79 %.
- **No uterus.** Devices (ventilator, ECLS, resuscitation) are not adapted, as in the female.


## Hemodynamics, heart and flows

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| Heart rate (`hr`) | bpm | 62 | 50–95 | NHANES seated (71); CMR CI 3.0 implies ~56; 20-39 y, male; n=3445 | A (range) / decision (mean) | Ostchega Y et al; Kawel-Boehm N et al (PMID 33308262) | User decision 2026-11-28: HR 62 x CMR SV 106 mL -> CO 6.6 L/min (CI 3.3, as the female). |
| Systolic BP (central, ascending aorta) (`sbp`) | mmHg | 110 | 92–129 | NHANES brachial 119 (101-138) minus the male aorta-to-arm amplification (~14, C), + 5 (user decision); 20-39 y, male; n=4021 | C (derived) | Wright JD et al; McEniery CM et al (PMID 18426997); Herbert A et al (PMID 25112663) | Literature central ~105; the model is calibrated +5 as adult_female. Young-male amplification ~14 is an estimate (women's ~10 + Herbert's 6.6 sex difference; not verified). |
| Diastolic BP (`dbp`) | mmHg | 75 | 56–93 | NHANES seated (diastolic ~equal in aorta and arm) + 5; 20-39 y, male; n=4021 | A (range) / decision | Wright JD et al | NHANES men 18-39: 70 (51-88). |
| Mean arterial pressure (true time-averaged mean) (`map_mean`) | mmHg | 91 | 71–103 | NHANES DBP + PP/3 = ~86, + 5 (user decision); 20-39 y, male | B (derived) / decision | Wright JD et al | As adult_female (82 + 5 = 87). |
| MAP by the clinical formula (DBP + PP/3) on the aortic waveform (`map`) | mmHg |  |  | Monitor.abp_pre_pres_mean; 20-39 y, male | - | Wright JD et al | Reference only (formula fitted to brachial waveforms). |
| Pulse pressure (central) (`pp`) | mmHg | 35 |  | central SBP 110 - DBP 75; 20-39 y, male | C (derived) | Wright JD et al; Herbert A et al (PMID 25112663) |  |
| Central venous / right atrial pressure (`cvp`) | mmHg | 4 | 2–6 | right-heart catheter; 20-39 y, male | C | Humbert M et al (PMID 36017548) |  |
| Systolic PAP (`pap_s`) | mmHg |  | 15–30 | RHC; 20-39 y, male | C | Humbert M et al (PMID 36017548) |  |
| Diastolic PAP (`pap_d`) | mmHg |  | 4–12 | RHC; 20-39 y, male | C | Humbert M et al (PMID 36017548) |  |
| Mean PAP (`pap_m`) | mmHg | 12.8 ± 3.1 |  | RHC systematic review, age <30 (sex-independent); <30 y, both sexes | A | Kovacs G et al (PMID 19324955) |  |
| Pulmonary artery wedge pressure (`pawp`) | mmHg | 8.4 ± 1.8 | —–13 | supine RHC meta-analysis; men 8.38 (95% CI 7.80-8.97); median 26 y; n=960 | A (all) / B (men) | Zeder K et al (PMID 38964777) |  |
| Pulmonary vascular resistance (`pvr`) | WU | 0.86 ± 0.35 |  | RHC systematic review (sexes pooled); 24-50 y | B | Kovacs G et al (PMID 21885394) |  |
| Systemic vascular resistance (`svr`) | WU | 13.2 |  | (true mean MAP - CVP)/CO with the chosen targets; 20-39 y, male | C (derived) | Wright JD et al; Kawel-Boehm N et al (PMID 33308262) |  |
| LV end-diastolic volume (`lv_edv`) | mL/kg | 2.17 ± 0.33 |  | 1.5 T SAX bSSFP, papillary muscles in mass; men 20-29 y; n=51 | A | Kawel-Boehm N et al (PMID 33308262) | 86 +/- 13 mL/m2 = 169 mL. |
| LV end-systolic volume (`lv_esv`) | mL/kg | 0.86 ± 0.25 |  | as lv_edv; men 20-29 y; n=51 | A | Kawel-Boehm N et al (PMID 33308262) | 34 +/- 10 mL/m2 = 67 mL. |
| LV stroke volume (`lv_sv`) | mL/kg | 1.36 ± 0.18 |  | as lv_edv; men 20-29 y; n=41 | A | Kawel-Boehm N et al (PMID 33308262) | 54 +/- 7 mL/m2 = 106 mL. |
| LV ejection fraction (`lv_ef`) | % | 60 ± 7 |  | as lv_edv; men 20-29 y; n=51 | A | Kawel-Boehm N et al (PMID 33308262) |  |
| LV mass (`lv_mass`) | g | 130 ± 22 |  | as lv_edv; men 20-29 y; n=51 | A | Kawel-Boehm N et al (PMID 33308262) | 66 +/- 11 g/m2. |
| RV end-diastolic volume (`rv_edv`) | mL/kg | 2.37 ± 0.38 |  | 1.5 T SAX bSSFP, papillary muscles in volume; men 20-29 y; n=50 | A | Kawel-Boehm N et al (PMID 33308262) | 94 +/- 15 mL/m2 = 185 mL (Maceira, papillary in mass: 83 +/- 13). |
| RV end-systolic volume (`rv_esv`) | mL/kg | 1.11 | 0.56–1.67 | as rv_edv; men 20-29 y; n=50 | A | Kawel-Boehm N et al (PMID 33308262) | 44 +/- 11 mL/m2. |
| RV stroke volume (`rv_sv`) | mL/kg | 1.29 ± 0.33 |  | as rv_edv; men 20-29 y; n=50 | A | Kawel-Boehm N et al (PMID 33308262) | Maceira (papillary in mass) RV SVi 54 = LV SVi: the consistent pair for the model. |
| RV ejection fraction (`rv_ef`) | % |  | 52–66 | papillary in volume 52 +/- 8 vs in mass (Maceira) 66 +/- 7; men 20-29 y; n=50 | A | Kawel-Boehm N et al (PMID 33308262) | User decision 2026-11-28 (as the female's 56-66). |
| Left ventricular output (cardiac output) (`lvo`) | mL/kg/min | 84.6 | 45.5–106.1 | 3 T CMR (Le 2016) CI 3.0 +/- 0.6; men 20-69 y; n=91 | A (range) / decision (mean) | Kawel-Boehm N et al (PMID 33308262) | 6.6 L/min (CI 3.3; user decision). |
| Right ventricular output (`rvo`) | mL/kg/min | 84.6 | 45.5–106.1 | 20-39 y, male | A | Kawel-Boehm N et al (PMID 33308262) |  |
| Superior vena cava flow (`svc`) | mL/kg/min | 29.6 |  | velocity-encoded MRI, SVC = 35 % of CO; 20-39 y, male; n=13 | B | Mohiaddin RH et al (PMID 2217797) | Mixed sex. |
| Descending aorta flow (`dao`) | mL/kg/min | 50.8 |  | derived ~60 % of CO; 20-39 y, male | C | Mohiaddin RH et al (PMID 2217797) |  |
| Total cerebral blood flow (`cbf`) | mL/kg/min | 9.5 ± 1.56 |  | PC-MRI (ICA + VA); young adults 771 +/- 122 mixed sex, men ~10 % lower perfusion; young adults | B | Zarrinkoob L et al (PMID 25564234) | ~740 mL/min. |
| Renal blood flow (both kidneys) (`renal`) | mL/kg/min | 13.1 | 11.5–14.7 | hippuran ERPF men 493 +/- 78 per 1.73 m2 -> ~563 mL/min plasma -> ~1020 blood (Hct 0.45); young men; n=18 | B | Toering TJ et al (PMID 26149279) | Toering's men match this subject (31 y, 78.7 kg, 1.84 m). |
| Total liver inflow (hepatic artery + portal) (`hepatic_total`) | mL/kg/min | 19.7 ± 4.6 |  | PC-MRI (mixed sex); mean 26 y; n=20 | B | Yzet T et al (PMID 19008062) | ~1540 mL/min at 78 kg. |
| Liver + spleen arterial inflow (model LS bed) (`hepatic_art`) | mL/kg/min | 6.7 |  | hepatic artery 19 % of liver flow + splenic share (as adult_female); 20-39 y, male; n=20 | B/C | Yzet T et al (PMID 19008062); adult_female reference (scripts/reference/adult_female |  |
| Gut inflow (model INT bed) = portal minus splenic (`sma`) | mL/kg/min | 13 | 7.9–— | PC-MRI portal minus the splenic share; 20-39 y, male; n=20 | B/C | Yzet T et al (PMID 19008062); adult_female reference (scripts/reference/adult_female |  |
| Coronary blood flow (whole heart) (`cor_flow`) | mL/min |  | 200–330 | MBF 0.99 mL/min/g (Peterson, men) x myocardial mass ~200 g (CMR LV+RV) to ~330 g (autopsy); 20-39 y, male; n=12 | C (derived) | Peterson LR et al (PMID 17679067) |  |
| Myocardial O2 consumption (`mvo2`) | mL/100 g/min | 9.5 ± 1.5 |  | PET; men 28 y; n=12 | B | Peterson LR et al (PMID 17679067) | Women 12.9 in the same study. |
| Intracranial pressure (`icp`) | mmHg | 7 | 0–15 | as adult_female; 20-39 y, male | C | adult_female reference (scripts/reference/adult_female |  |
| Cerebral perfusion pressure (`cpp`) | mmHg | 84 | 60–95 | true mean MAP - ICP; 20-39 y, male | C | adult_female reference (scripts/reference/adult_female |  |

## Breathing

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| Respiratory rate (`rr`) | /min | 13 ± 4 |  | respiratory inductance plethysmography, supine; 20-39 y, male; n=14 | B | Parreira VF et al (PMID 21180867) |  |
| Tidal volume (`vt`) | mL/kg | 5.65 ± 1.46 |  | RIP, supine; 20-39 y, male; n=14 | B | Parreira VF et al (PMID 21180867) | 441 +/- 114 mL. |
| Minute ventilation (`mv`) | mL/kg/min | 71.9 ± 14.5 |  | RIP, supine; 20-39 y, male; n=14 | B | Parreira VF et al (PMID 21180867) | 5.61 L/min (the model's CO2 output and dead space may need more at PaCO2 40, as in the female). |
| Duty cycle Ti/Ttot (`ti_ttot`) | - | 0.42 |  | RIP, supine; 20-39 y, male; n=14 | B | Parreira VF et al (PMID 21180867) |  |
| Peak tidal inspiratory flow (`ptif`) | L/min/kg | 0.27 |  | derived from Vt/Ti 221 mL/s; 20-39 y, male | C | Parreira VF et al (PMID 21180867) |  |
| Peak tidal expiratory flow (`ptef`) | L/min/kg | 0.25 |  | derived; 20-39 y, male | C | Parreira VF et al (PMID 21180867) |  |
| Respiratory system compliance (static, awake, supine) (`crs`) | mL/cmH2O | 110 | 95–125 | female 90 scaled by lung size (C); 20-39 y, male | C | Gertler R (PMID 34392877); adult_female reference (scripts/reference/adult_female |  |
| Lung compliance (`cl`) | mL/cmH2O/kg | 2.35 |  | Crs 110 with a chest wall of ~276; 20-39 y, male | C | Gertler R (PMID 34392877) |  |
| Chest wall compliance (`ccw`) | mL/cmH2O/kg | 3.54 |  | female 200 x TLC ratio 7.24 / 5.25; 20-39 y, male | C | Gertler R (PMID 34392877) |  |
| Respiratory resistance (R5 oscillometry) (`rrs`) | cmH2O/L/s | 2.47 | 1.71–3.83 | oscillometry R5, male equation, 26 y, 180 cm, BMI 24; 20-39 y, male | A | Valach C et al (PMID 41497331) |  |
| Functional residual capacity (supine) (`frc`) | mL/kg | 32.1 |  | GLI 2021 upright 3.42 L minus the supine fall (~1 L); 20-39 y, male | B/C | Hall GL et al (PMID 33707167); Drummond GB et al (PMID 8652330) | ~2.5 L supine. |
| Total lung capacity (`tlc`) | L | 7.24 |  | GLI 2021 computed (male 26 y 180 cm); 20-39 y, male | A | Hall GL et al (PMID 33707167) | VC 5.62, RV 1.53 L. |
| Anatomical dead space (`vd`) | mL/kg | 2.08 |  | Hart 1963 equation: 162 mL; 20-39 y, male | B | Hart MC et al (PMID 31094493) |  |
| Pleural (oesophageal) pressure swing (`ppl_swing`) | cmH2O | 4 | 3–5 | sexes pooled; healthy adults; n=23 | B | Lindner M et al (PMID 38902702) |  |
| Ventilatory response to CO2 (`co2_response`) | L/min/mmHg | 0.43 ± 0.23 |  | rebreathing start-to-end slope (125 men); men ~24 y; n=125 | A/B | Goldberg S et al (PMID 28045995) | Reference only (definition not matched to the model's chemoreflex, as in the female). |

## Gases and saturations

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| SpO2 (`spo2`) | % | 97 ± 1.7 |  | pulse oximetry, seated (210 men); 20-39 y, male; n=210 | A/B | Goldberg S et al (PMID 28045995) |  |
| Arterial pH (`ph`) | - | 7.4 | 7.35–7.45 | sea level; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source; Bushfield et al (PMID 42926907) |  |
| PaCO2 (`pco2`) | mmHg | 40 | 35–45 | sea level; men 1-2 mmHg above women; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source; Klaestrup E et al (PMID 21619466); Bushfield et al (PMID 42926907) | User decision ~40 (the female 38). 1100 m male cohort 37.5 +/- 3.3. |
| Bicarbonate (`hco3`) | mmol/L | 24.5 | 22–26 | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source; Bushfield et al (PMID 42926907) |  |
| Base excess (`be`) | mmol/L | 0 | -2–2 | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source; Bushfield et al (PMID 42926907) |  |
| PaO2 (`po2`) | mmHg | 100 | 85–110 | Crapo: 106.6 - 0.245 x age; 20-39 y, male | B | Crapo RO et al (PMID 10556115) |  |
| End-tidal CO2 (`etco2`) | mmHg | 37 ± 5 |  | capnography, seated (210 men: 36.6); 20-39 y, male; n=210 | A/B | Goldberg S et al (PMID 28045995) |  |
| Mixed venous O2 saturation (`svo2`) | % | 75 | 70–80 | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source | Fick with VO2 255, CO 6.6, Hb 15: ~79 %. |

## Metabolism

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| O2 consumption (`vo2`) | mL/kg/min | 3.27 | 2.6–3.6 | Mifflin male REE 1780 kcal/day + Weir -> 255 mL/min; 20-39 y, male | B | Mifflin MD et al (PMID 2305711); Byrne NM et al (PMID 15831804) |  |
| Respiratory quotient (`rq`) | - | 0.82 |  | post-absorptive; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Core temperature (`temp`) | degC | 37 | 36.3–37.8 | rectal; 20-39 y, male | A/B | Geneva II et al (PMID 30976605) |  |
| Fasting glucose (`glucose`) | mmol/L | 4.9 | 3.9–5.5 | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Arterial lactate (`lactate`) | mmol/L | 0.8 ± 0.4 | 0.5–2.2 | arterial (men); 20-39 y, male | B | Bushfield et al (PMID 42926907) |  |

## Blood and kidneys

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| Haemoglobin (`hb`) | g/dL | 15 | 13.7–17 | venous (men 149 +/- 10 g/L); 20-39 y, male; n=20 | B/C | Bushfield et al (PMID 42926907); Textbook / laboratory reference interval; not checked against a retrieved source | Lower limit 137 g/L (Beutler & Waalen 2006, secondary source). |
| Haematocrit (`hct`) | % | 45 | 40–50 | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| O2 dissociation P50 (adult HbA) (`p50`) | mmHg | 26.8 |  | Severinghaus equation; 20-39 y, male | B | Severinghaus JW (PMID 35496) |  |
| Blood volume (`blood_volume`) | mL/kg | 67.4 |  | Nadler (male) 5.25 L; ICSH red cell mass 27.1 + plasma 40.0 = 67.0 mL/kg; 20-39 y, male | B/C | Nadler SB et al (PMID 21936146); Pearson TC et al (PMID 7772511) |  |
| Measured GFR (`gfr`) | mL/min/1.73m2 | 105 ± 9.7 |  | inulin/iohexol; men 20-30 y; n=20 | A | Pottel H et al (PMID 28852494) | ~120 mL/min absolute. |
| Urine output (`urine`) | mL/kg/h | 1 | 0.5–— | 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Sodium (`na`) | mmol/L | 140 | 135–145 | plasma; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Potassium (`k`) | mmol/L | 4.2 | 3.5–5 | plasma; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Chloride (`chloride`) | mmol/L | 103 | 98–107 | plasma; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Albumin (`albumin`) | g/L | 43 | 35–50 | plasma; 20-39 y, male | C | Textbook / laboratory reference interval; not checked against a retrieved source |  |

## Shunts

| Variable | Unit | Reference | Range | Method, cohort, n | Grade | Source | Notes |
|---|---|---|---|---|---|---|---|
| Ductus arteriosus flow (`pda`) | mL/kg/min | 0 | —–0.5 | adult | - | Textbook / laboratory reference interval; not checked against a retrieved source |  |
| Foramen ovale flow (`fo`) | mL/kg/min | 0 | —–0.5 | adult | - | Textbook / laboratory reference interval; not checked against a retrieved source |  |

## Sources

- **kb2020**: Kawel-Boehm N et al. Reference ranges (normal values) for CMR in adults and children: 2020 update. J Cardiovasc Magn Reson 2020;22:87 (men 20-29: Table 3 LV, Table 11 RV; Maceira RV Table 9; Le 2016 CO Table 2) (doi:10.1186/s12968-020-00683-3, PMID 33308262)
- **nhsr35**: Wright JD et al. Mean systolic and diastolic BP in adults aged 18 and over, NHANES 2001-2008. Natl Health Stat Report 2011;35
- **nhsr41**: Ostchega Y et al. Resting pulse rate reference data, NHANES 1999-2008. Natl Health Stat Report 2011;41
- **mceniery2008**: McEniery CM et al. Central pressure: the Anglo-Cardiff Collaborative Trial II. Hypertension 2008;51:1476-82 (doi:10.1161/HYPERTENSIONAHA.107.105445, PMID 18426997)
- **herbert2014**: Herbert A et al. Reference values for central blood pressure and its amplification. Eur Heart J 2014;35:3122-33 (men +6.6 mmHg amplification vs women) (doi:10.1093/eurheartj/ehu293, PMID 25112663)
- **kovacs2009**: Kovacs G et al. Pulmonary arterial pressure during rest and exercise in healthy subjects. Eur Respir J 2009;34:888-94 (doi:10.1183/09031936.00145608, PMID 19324955)
- **kovacs2012**: Kovacs G et al. Pulmonary vascular resistances during exercise in normal subjects. Eur Respir J 2012;39:319-28 (doi:10.1183/09031936.00008611, PMID 21885394)
- **zeder2024**: Zeder K et al. Pulmonary arterial wedge pressure in healthy subjects: a meta-analysis (men 8.38). Eur Respir J 2024;64:2400967 (doi:10.1183/13993003.00967-2024, PMID 38964777)
- **escers2022**: Humbert M et al. 2022 ESC/ERS Guidelines for pulmonary hypertension. Eur Heart J 2022;43:3618 (Table 11) (doi:10.1093/eurheartj/ehac237, PMID 36017548)
- **zarrinkoob2015**: Zarrinkoob L et al. Blood flow distribution in cerebral arteries. J Cereb Blood Flow Metab 2015;35:648-54 (doi:10.1038/jcbfm.2014.241, PMID 25564234)
- **toering2015**: Toering TJ et al. Sex differences in renal hemodynamics in healthy young adults (men ERPF 493 +/- 78). Physiol Rep 2015;3:e12434 (doi:10.14814/phy2.12434, PMID 26149279)
- **yzet2010**: Yzet T et al. Hepatic vascular flow measurements by phase-contrast MRI. Eur J Radiol 2010;73:119-24 (doi:10.1016/j.ejrad.2008.09.032, PMID 19008062)
- **mohiaddin1990**: Mohiaddin RH et al. Superior vena cava flow by velocity-encoded MRI. Radiology 1990;177:537-41 (doi:10.1148/radiology.177.2.2217797, PMID 2217797)
- **peterson2007**: Peterson LR et al. Sex differences in myocardial oxygen and glucose metabolism (men MBF 0.99, MVO2 9.5). J Nucl Cardiol 2007;14:573-81 (doi:10.1016/j.nuclcard.2007.03.001, PMID 17679067)
- **nadler1962**: Nadler SB et al. Prediction of blood volume in normal human adults (male formula). Surgery 1962;51:224-32 (PMID 21936146)
- **icsh1995**: Pearson TC et al. ICSH: interpretation of measured red cell mass and plasma volume in adults. Br J Haematol 1995;89:748-56 (doi:10.1111/j.1365-2141.1995.tb08411.x, PMID 7772511)
- **bushfield2026**: Bushfield et al. Arterial blood gases and haemoglobin in healthy adults at 1100 m. Compr Physiol 2026;16:e70279 (doi:10.1002/cph4.70279, PMID 42926907)
- **severinghaus1979**: Severinghaus JW. Simple, accurate equations for human blood O2 dissociation computations. J Appl Physiol 1979;46:599-602 (doi:10.1152/jappl.1979.46.3.599, PMID 35496)
- **pottel2017**: Pottel H et al. Age-dependent reference intervals for measured GFR (men 20-30). Clin Kidney J 2017;10:545-51 (doi:10.1093/ckj/sfx026, PMID 28852494)
- **parreira2010**: Parreira VF et al. Breathing pattern in healthy subjects (RIP), supine, men 20-39. Rev Bras Fisioter 2010;14:411-6 (doi:10.1590/S1413-35552010000500010, PMID 21180867)
- **hall2021**: Hall GL et al. GLI reference equations for static lung volumes (male 26 y, 180 cm). Eur Respir J 2021;57:2000289 (doi:10.1183/13993003.00289-2020, PMID 33707167)
- **drummond1996**: Drummond GB et al. Supine vs upright FRC. Br J Anaesth 1996;76:560 (doi:10.1093/bja/76.4.560, PMID 8652330)
- **gertler2021**: Gertler R. Respiratory mechanics. Anesthesiol Clin 2021;39:415-40 (doi:10.1016/j.anclin.2021.04.003, PMID 34392877)
- **valach2026**: Valach C et al. Oscillometry reference values (LEAD cohort; male equation). ERJ Open Res 2026;12:00159-2025 (doi:10.1183/23120541.00159-2025, PMID 41497331)
- **hart1963**: Hart MC et al. Relation between anatomic respiratory dead space and body size. J Appl Physiol 1963;18:519-22 (doi:10.1152/jappl.1963.18.3.519, PMID 31094493)
- **lindner2024**: Lindner M et al. Oesophageal pressure swings in healthy volunteers. BMC Pulm Med 2024;24:289 (doi:10.1186/s12890-024-03096-5, PMID 38902702)
- **goldberg2017**: Goldberg S et al. Chemosensitivity in young adults (210 men). PLoS One 2017;12:e0168930 (doi:10.1371/journal.pone.0168930, PMID 28045995)
- **crapo1999**: Crapo RO et al. Arterial blood gas reference values for sea level and 1400 m. Am J Respir Crit Care Med 1999;160:1525-31 (doi:10.1164/ajrccm.160.5.9806006, PMID 10556115)
- **klaestrup2011**: Klaestrup E et al. Reference intervals and age/gender dependency for arterial blood gases (men higher PaCO2/HCO3/BE). Clin Chem Lab Med 2011;49:1495 (doi:10.1515/CCLM.2011.603, PMID 21619466)
- **mifflin1990**: Mifflin MD et al. A new predictive equation for resting energy expenditure (male). Am J Clin Nutr 1990;51:241-7 (doi:10.1093/ajcn/51.2.241, PMID 2305711)
- **byrne2005**: Byrne NM et al. Metabolic equivalent: one size does not fit all. J Appl Physiol 2005;99:1112-9 (doi:10.1152/japplphysiol.00023.2004, PMID 15831804)
- **geneva2019**: Geneva II et al. Normal body temperature: a systematic review. Open Forum Infect Dis 2019;6:ofz032 (doi:10.1093/ofid/ofz032, PMID 30976605)
- **adult_female**: adult_female reference (scripts/reference/adult_female.json, docs/AdultFemaleReference.md): same rule or textbook value
- **textbook**: Textbook / laboratory reference interval; not checked against a retrieved source

## The scenario (2026-11-28)

`model_definitions/adult_male.json` is generated by the adult generator with a subject profile:
`node scripts/_make_adult_female.mjs --subject male --write` (`--subject female`, the default, regenerates
`adult_female` byte-identical). The method is the female's (size seed from `term_neonate_72h`, the same levers, the same
re-anchoring; see [AdultFemaleReference](AdultFemaleReference.md#the-scenario-2026-11-27)) with the male targets above.
Differences from the female profile:

| Setting | Male | Female | Why |
|---|---|---|---|
| size seed | 78 kg, 1.80 m; blood volume 67.4 mL/kg (Nadler male); CMR LV/RV EDV 169/185 mL; FRC 2.5 L; Crs 110, chest wall 276 mL/cmH2O; dead space 162 mL; Rrs 2.5 | 60 kg, 1.65 m; 62.8 mL/kg; 127/129; 1.8 L; 90/200; 132; 3.2 | male reference |
| drives | VO2 3.27 mL/kg/min, ventilation 0.085 L/kg/min, RR 13, HR 62 | 3.2, 0.078, 15, 65 | male reference |
| Hb / PaCO2 / GFR targets | 15.0 g/dL / 40 / 105 mL/min/1.73 m² | 13.5 / 38 / 109 | male reference |
| MAP goal / settle offset | 91 / +5 | 87 / +2 | his MAP settles ~4 mmHg below the generator's aim (hers 2) |
| preload | venous unstressed volume start x0.90, trimmed to SV 106 x1.06 | x0.95, SV 83 x1.0 | his stroke volume sags ~6 % in the final settle (hers ~2.5 %) |
| kidney bed R | x1.09 | x0.95 | renal flow ~15.5 % of output (Toering men ~1020 mL/min); x0.95 gave ~1200 |
| RV systolic elastance | x1.15 | x1.0 | without it RV EF 51.8 and CVP 6.1 at the CMR output |
| uterus | none | 45 mL/min bed | |

Prototypes 2026-11-28 (each a full generation + probe): fixed preload x0.95, x0.90, x0.85 left CO 5.8-6.1 L/min with
CVP 2.5-3.7 (the trim reached 106 mL, the final settle lost ~7 %); SV aim x1.08 reached CO 6.8 but CVP 6.1, RV EF 51.8,
renal 1200; SV aim x1.06 + kidney R x1.09 + RV el_max x1.15 cleared all three.

**Validation:**
- `probe_term_reference.mjs --ref scripts/reference/adult_male.json`: 75 rows, none flagged. Central 108/73, true
  mean MAP 90.2, HR 60.9, CO 6.4 L/min (82 mL/kg/min), SV 103 mL, LV EF 62, RV EF 55.5, CVP 3.5, wedge 6.8, mean PAP
  10.8, renal 1045 mL/min, brain 734 mL/min; PaCO2 39.3, pH 7.40, SpO2 96.7, SvO2 77.6; Hb 14.8, blood volume 67.5
  mL/kg; GFR 122 mL/min/1.73 m² (+1.7 SD: the Kf trim reaches 105 while settling, then the higher renal flow lifts it).
- `probe_vitals.mjs adult_male` (adult profile): all ok except SvO2 77.7 against the probe's adult range 65-75 (this
  reference: 75, 70-80; Fick ~79), as in the female.
- `validate_respiratory.mjs adult_male`: 20 pass; the intubated CPAP and PS cases fail (3 checks) because the
  ventilator still has the neonatal settings, as in the female.
- 30-min drift: HR 60.9-61.0, MAP 90.2-90.6, CVP 3.4-3.5, blood volume 5266-5269 mL, interstitium 11602 -> 11594 mL,
  Na/K/Cl/albumin flat, BE -0.03 -> -0.02, temperature 36.95.

## Open items

- **Devices not adapted**, as in the female.
- Minute ventilation 6.7 L/min against Parreira's supine 5.6 +/- 1.1 (+1 SD; as in the female, the model's CO2 output
  and dead space need more at PaCO2 ~39); FRC 39 mL/kg against the supine estimate 32 (C).
- Male-specific sources missing for awake compliance, oesophageal pressure swing and albumin (grade C); the
  young-male aorta-to-arm amplification (~14 mmHg) is an estimate.
