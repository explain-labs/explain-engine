"""Builds scripts/reference/adult_male.json (docs/AdultMaleReference.md).
Usage: python3 scripts/reference/_build_adult_male_reference.py scripts/reference/adult_male.json

A healthy man, 26 y, 78 kg, 1.80 m (BSA 1.97 m2), awake, supine, at rest, room air: the male counterpart of adult_female, from
the same sources wherever they report men (scratchpad research 2026-11-28). User decisions 2026-11-28: age 26; blood pressure =
male literature (NHANES-derived, central) + 5 mmHg, as the female; HR 62 x CMR SV 106 mL -> CO 6.6 L/min (CI 3.3, as the female);
PaCO2 ~40; RV EF band 52-66 (the two tracing conventions).
"""
import json, sys
W, BSA = 78.0, 1.97
pk = lambda v, d=2: None if v is None else round(v * BSA / W, d)
S = {
 "kb2020": ("Kawel-Boehm N et al. Reference ranges (normal values) for CMR in adults and children: 2020 update. J Cardiovasc Magn Reson 2020;22:87 (men 20-29: Table 3 LV, Table 11 RV; Maceira RV Table 9; Le 2016 CO Table 2)", "10.1186/s12968-020-00683-3", "33308262"),
 "nhsr35": ("Wright JD et al. Mean systolic and diastolic BP in adults aged 18 and over, NHANES 2001-2008. Natl Health Stat Report 2011;35", None, None),
 "nhsr41": ("Ostchega Y et al. Resting pulse rate reference data, NHANES 1999-2008. Natl Health Stat Report 2011;41", None, None),
 "mceniery2008": ("McEniery CM et al. Central pressure: the Anglo-Cardiff Collaborative Trial II. Hypertension 2008;51:1476-82", "10.1161/HYPERTENSIONAHA.107.105445", "18426997"),
 "herbert2014": ("Herbert A et al. Reference values for central blood pressure and its amplification. Eur Heart J 2014;35:3122-33 (men +6.6 mmHg amplification vs women)", "10.1093/eurheartj/ehu293", "25112663"),
 "kovacs2009": ("Kovacs G et al. Pulmonary arterial pressure during rest and exercise in healthy subjects. Eur Respir J 2009;34:888-94", "10.1183/09031936.00145608", "19324955"),
 "kovacs2012": ("Kovacs G et al. Pulmonary vascular resistances during exercise in normal subjects. Eur Respir J 2012;39:319-28", "10.1183/09031936.00008611", "21885394"),
 "zeder2024": ("Zeder K et al. Pulmonary arterial wedge pressure in healthy subjects: a meta-analysis (men 8.38). Eur Respir J 2024;64:2400967", "10.1183/13993003.00967-2024", "38964777"),
 "escers2022": ("Humbert M et al. 2022 ESC/ERS Guidelines for pulmonary hypertension. Eur Heart J 2022;43:3618 (Table 11)", "10.1093/eurheartj/ehac237", "36017548"),
 "zarrinkoob2015": ("Zarrinkoob L et al. Blood flow distribution in cerebral arteries. J Cereb Blood Flow Metab 2015;35:648-54", "10.1038/jcbfm.2014.241", "25564234"),
 "toering2015": ("Toering TJ et al. Sex differences in renal hemodynamics in healthy young adults (men ERPF 493 +/- 78). Physiol Rep 2015;3:e12434", "10.14814/phy2.12434", "26149279"),
 "yzet2010": ("Yzet T et al. Hepatic vascular flow measurements by phase-contrast MRI. Eur J Radiol 2010;73:119-24", "10.1016/j.ejrad.2008.09.032", "19008062"),
 "mohiaddin1990": ("Mohiaddin RH et al. Superior vena cava flow by velocity-encoded MRI. Radiology 1990;177:537-41", "10.1148/radiology.177.2.2217797", "2217797"),
 "peterson2007": ("Peterson LR et al. Sex differences in myocardial oxygen and glucose metabolism (men MBF 0.99, MVO2 9.5). J Nucl Cardiol 2007;14:573-81", "10.1016/j.nuclcard.2007.03.001", "17679067"),
 "nadler1962": ("Nadler SB et al. Prediction of blood volume in normal human adults (male formula). Surgery 1962;51:224-32", None, "21936146"),
 "icsh1995": ("Pearson TC et al. ICSH: interpretation of measured red cell mass and plasma volume in adults. Br J Haematol 1995;89:748-56", "10.1111/j.1365-2141.1995.tb08411.x", "7772511"),
 "bushfield2026": ("Bushfield et al. Arterial blood gases and haemoglobin in healthy adults at 1100 m. Compr Physiol 2026;16:e70279", "10.1002/cph4.70279", "42926907"),
 "severinghaus1979": ("Severinghaus JW. Simple, accurate equations for human blood O2 dissociation computations. J Appl Physiol 1979;46:599-602", "10.1152/jappl.1979.46.3.599", "35496"),
 "pottel2017": ("Pottel H et al. Age-dependent reference intervals for measured GFR (men 20-30). Clin Kidney J 2017;10:545-51", "10.1093/ckj/sfx026", "28852494"),
 "parreira2010": ("Parreira VF et al. Breathing pattern in healthy subjects (RIP), supine, men 20-39. Rev Bras Fisioter 2010;14:411-6", "10.1590/S1413-35552010000500010", "21180867"),
 "hall2021": ("Hall GL et al. GLI reference equations for static lung volumes (male 26 y, 180 cm). Eur Respir J 2021;57:2000289", "10.1183/13993003.00289-2020", "33707167"),
 "drummond1996": ("Drummond GB et al. Supine vs upright FRC. Br J Anaesth 1996;76:560", "10.1093/bja/76.4.560", "8652330"),
 "gertler2021": ("Gertler R. Respiratory mechanics. Anesthesiol Clin 2021;39:415-40", "10.1016/j.anclin.2021.04.003", "34392877"),
 "valach2026": ("Valach C et al. Oscillometry reference values (LEAD cohort; male equation). ERJ Open Res 2026;12:00159-2025", "10.1183/23120541.00159-2025", "41497331"),
 "hart1963": ("Hart MC et al. Relation between anatomic respiratory dead space and body size. J Appl Physiol 1963;18:519-22", "10.1152/jappl.1963.18.3.519", "31094493"),
 "lindner2024": ("Lindner M et al. Oesophageal pressure swings in healthy volunteers. BMC Pulm Med 2024;24:289", "10.1186/s12890-024-03096-5", "38902702"),
 "goldberg2017": ("Goldberg S et al. Chemosensitivity in young adults (210 men). PLoS One 2017;12:e0168930", "10.1371/journal.pone.0168930", "28045995"),
 "crapo1999": ("Crapo RO et al. Arterial blood gas reference values for sea level and 1400 m. Am J Respir Crit Care Med 1999;160:1525-31", "10.1164/ajrccm.160.5.9806006", "10556115"),
 "klaestrup2011": ("Klaestrup E et al. Reference intervals and age/gender dependency for arterial blood gases (men higher PaCO2/HCO3/BE). Clin Chem Lab Med 2011;49:1495", "10.1515/CCLM.2011.603", "21619466"),
 "mifflin1990": ("Mifflin MD et al. A new predictive equation for resting energy expenditure (male). Am J Clin Nutr 1990;51:241-7", "10.1093/ajcn/51.2.241", "2305711"),
 "byrne2005": ("Byrne NM et al. Metabolic equivalent: one size does not fit all. J Appl Physiol 2005;99:1112-9", "10.1152/japplphysiol.00023.2004", "15831804"),
 "geneva2019": ("Geneva II et al. Normal body temperature: a systematic review. Open Forum Infect Dis 2019;6:ofz032", "10.1093/ofid/ofz032", "30976605"),
 "adult_female": ("adult_female reference (scripts/reference/adult_female.json, docs/AdultFemaleReference.md): same rule or textbook value", None, None),
 "textbook": ("Textbook / laboratory reference interval; not checked against a retrieved source", None, None),
}
V = []
def row(key, group, label, unit, mean=None, sd=None, low=None, high=None, range_type=None, method="", n=None, sources=(), grade="C", readout="", notes="", age="20-39 y, male"):
    V.append(dict(key=key, group=group, label=label, unit=unit, mean=mean, sd=sd, low=low, high=high, range_type=range_type,
                  method=method, age=age, n=n, sources=list(sources), grade=grade, model_readout=readout, notes=notes))
NONE = "none (reference only)"
H, B, G, M_, BL, SH = "hemodynamics", "breathing", "gases", "metabolism", "blood", "shunts"
CO = 6.6
row("hr",H,"Heart rate","bpm",62,None,50,95,"chosen mean; NHANES P2.5-P97.5","NHANES seated (71); CMR CI 3.0 implies ~56",3445,["nhsr41","kb2020"],"A (range) / decision (mean)","Monitor.heart_rate","User decision 2026-11-28: HR 62 x CMR SV 106 mL -> CO 6.6 L/min (CI 3.3, as the female).")
row("sbp",H,"Systolic BP (central, ascending aorta)","mmHg",110,None,92,129,"brachial P5-P95 minus ~14, + 5","NHANES brachial 119 (101-138) minus the male aorta-to-arm amplification (~14, C), + 5 (user decision)",4021,["nhsr35","mceniery2008","herbert2014"],"C (derived)","Monitor abp_pre (AA) systolic","Literature central ~105; the model is calibrated +5 as adult_female. Young-male amplification ~14 is an estimate (women's ~10 + Herbert's 6.6 sex difference; not verified).")
row("dbp",H,"Diastolic BP","mmHg",75,None,56,93,"P5-P95 + 5","NHANES seated (diastolic ~equal in aorta and arm) + 5",4021,["nhsr35"],"A (range) / decision","Monitor abp_pre (AA) diastolic","NHANES men 18-39: 70 (51-88).")
row("map_mean",H,"Mean arterial pressure (true time-averaged mean)","mmHg",91,None,71,103,"derived + 5","NHANES DBP + PP/3 = ~86, + 5 (user decision)",None,["nhsr35"],"B (derived) / decision","mean of AA pressure","As adult_female (82 + 5 = 87).")
row("map",H,"MAP by the clinical formula (DBP + PP/3) on the aortic waveform","mmHg",None,None,None,None,None,"Monitor.abp_pre_pres_mean",None,["nhsr35"],"-","Monitor.abp_pre_pres_mean","Reference only (formula fitted to brachial waveforms).")
row("pp",H,"Pulse pressure (central)","mmHg",35,None,None,None,None,"central SBP 110 - DBP 75",None,["nhsr35","herbert2014"],"C (derived)","sbp - dbp","")
row("cvp",H,"Central venous / right atrial pressure","mmHg",4,None,2,6,"guideline range","right-heart catheter",None,["escers2022"],"C","Monitor CVP","")
row("pap_s",H,"Systolic PAP","mmHg",None,None,15,30,"guideline range","RHC",None,["escers2022"],"C","Monitor PAP","")
row("pap_d",H,"Diastolic PAP","mmHg",None,None,4,12,"guideline range","RHC",None,["escers2022"],"C","Monitor PAP","")
row("pap_m",H,"Mean PAP","mmHg",12.8,3.1,None,None,"mean_sd","RHC systematic review, age <30 (sex-independent)",None,["kovacs2009"],"A","Monitor PAP","",age="<30 y, both sexes")
row("pawp",H,"Pulmonary artery wedge pressure","mmHg",8.4,1.8,None,13,"mean_sd; ULN","supine RHC meta-analysis; men 8.38 (95% CI 7.80-8.97)",960,["zeder2024"],"A (all) / B (men)","mean LA pressure","",age="median 26 y")
row("pvr",H,"Pulmonary vascular resistance","WU",0.86,0.35,None,None,"mean_sd","RHC systematic review (sexes pooled)",None,["kovacs2012"],"B","(pap_m - LA)/Qp","",age="24-50 y")
row("svr",H,"Systemic vascular resistance","WU",round((91-4)/CO,1),None,None,None,None,"(true mean MAP - CVP)/CO with the chosen targets",None,["nhsr35","kb2020"],"C (derived)","(map_mean - cvp)/LVO","")
row("lv_edv",H,"LV end-diastolic volume","mL/kg",pk(86),pk(13),None,None,"mean_sd","1.5 T SAX bSSFP, papillary muscles in mass",51,["kb2020"],"A","Heart.lv_edv","86 +/- 13 mL/m2 = 169 mL.",age="men 20-29 y")
row("lv_esv",H,"LV end-systolic volume","mL/kg",pk(34),pk(10),None,None,"mean_sd","as lv_edv",51,["kb2020"],"A","Heart.lv_esv","34 +/- 10 mL/m2 = 67 mL.",age="men 20-29 y")
row("lv_sv",H,"LV stroke volume","mL/kg",pk(54),pk(7),None,None,"mean_sd","as lv_edv",41,["kb2020"],"A","Heart.lv_sv","54 +/- 7 mL/m2 = 106 mL.",age="men 20-29 y")
row("lv_ef",H,"LV ejection fraction","%",60,7,None,None,"mean_sd","as lv_edv",51,["kb2020"],"A","Heart.lv_ef","",age="men 20-29 y")
row("lv_mass",H,"LV mass","g",130,22,None,None,"mean_sd","as lv_edv",51,["kb2020"],"A",NONE,"66 +/- 11 g/m2.",age="men 20-29 y")
row("rv_edv",H,"RV end-diastolic volume","mL/kg",pk(94),pk(15),None,None,"mean_sd","1.5 T SAX bSSFP, papillary muscles in volume",50,["kb2020"],"A","Heart.rv_edv","94 +/- 15 mL/m2 = 185 mL (Maceira, papillary in mass: 83 +/- 13).",age="men 20-29 y")
row("rv_esv",H,"RV end-systolic volume","mL/kg",pk(44),None,pk(22),pk(66),"mean +/- 2SD","as rv_edv",50,["kb2020"],"A","Heart.rv_esv","44 +/- 11 mL/m2.",age="men 20-29 y")
row("rv_sv",H,"RV stroke volume","mL/kg",pk(51),pk(13),None,None,"mean_sd","as rv_edv",50,["kb2020"],"A","Heart.rv_sv","Maceira (papillary in mass) RV SVi 54 = LV SVi: the consistent pair for the model.",age="men 20-29 y")
row("rv_ef",H,"RV ejection fraction","%",None,None,52,66,"band between the two tracing conventions","papillary in volume 52 +/- 8 vs in mass (Maceira) 66 +/- 7",50,["kb2020"],"A","Heart.rv_ef","User decision 2026-11-28 (as the female's 56-66).",age="men 20-29 y")
row("lvo",H,"Left ventricular output (cardiac output)","mL/kg/min",round(CO*1000/W,1),None,round(1.8*BSA*1000/W,1),round(4.2*BSA*1000/W,1),"chosen; CI 3.0 +/- 0.6 (+/- 2SD)","3 T CMR (Le 2016) CI 3.0 +/- 0.6",91,["kb2020"],"A (range) / decision (mean)","LV_AA flow","6.6 L/min (CI 3.3; user decision).",age="men 20-69 y")
row("rvo",H,"Right ventricular output","mL/kg/min",round(CO*1000/W,1),None,round(1.8*BSA*1000/W,1),round(4.2*BSA*1000/W,1),"as lvo","",None,["kb2020"],"A","RV_PA flow","")
row("svc",H,"Superior vena cava flow","mL/kg/min",round(0.35*CO*1000/W,1),None,None,None,None,"velocity-encoded MRI, SVC = 35 % of CO",13,["mohiaddin1990"],"B","SVC_RASVC flow","Mixed sex.")
row("dao",H,"Descending aorta flow","mL/kg/min",round(0.6*CO*1000/W,1),None,None,None,None,"derived ~60 % of CO",None,["mohiaddin1990"],"C","AAR_AD flow","")
row("cbf",H,"Total cerebral blood flow","mL/kg/min",round(740/W,1),round(122/W,2),None,None,"mean_sd","PC-MRI (ICA + VA); young adults 771 +/- 122 mixed sex, men ~10 % lower perfusion",None,["zarrinkoob2015"],"B","AA_BR_ART flow","~740 mL/min.",age="young adults")
row("renal",H,"Renal blood flow (both kidneys)","mL/kg/min",round(1020/W,1),None,round(900/W,1),round(1150/W,1),"derived range","hippuran ERPF men 493 +/- 78 per 1.73 m2 -> ~563 mL/min plasma -> ~1020 blood (Hct 0.45)",18,["toering2015"],"B","AD_KID_ART flow","Toering's men match this subject (31 y, 78.7 kg, 1.84 m).",age="young men")
row("hepatic_total",H,"Total liver inflow (hepatic artery + portal)","mL/kg/min",19.7,4.6,None,None,"mean_sd","PC-MRI (mixed sex)",20,["yzet2010"],"B","AD_LS_ART + AD_INT_ART flow","~1540 mL/min at 78 kg.",age="mean 26 y")
row("hepatic_art",H,"Liver + spleen arterial inflow (model LS bed)","mL/kg/min",6.7,None,None,None,None,"hepatic artery 19 % of liver flow + splenic share (as adult_female)",20,["yzet2010","adult_female"],"B/C","AD_LS_ART flow","")
row("sma",H,"Gut inflow (model INT bed) = portal minus splenic","mL/kg/min",13.0,None,7.9,None,"derived (as adult_female)","PC-MRI portal minus the splenic share",20,["yzet2010","adult_female"],"B/C","AD_INT_ART flow","")
row("cor_flow",H,"Coronary blood flow (whole heart)","mL/min",None,None,200,330,"derived range","MBF 0.99 mL/min/g (Peterson, men) x myocardial mass ~200 g (CMR LV+RV) to ~330 g (autopsy)",12,["peterson2007"],"C (derived)","AA_COR flow","")
row("mvo2",H,"Myocardial O2 consumption","mL/100 g/min",9.5,1.5,None,None,"mean_sd","PET",12,["peterson2007"],"B","Mob.mob_vo2 / hw","Women 12.9 in the same study.",age="men 28 y")
row("icp",H,"Intracranial pressure","mmHg",7,None,0,15,"compromise","as adult_female",None,["adult_female"],"C","Brain.icp","")
row("cpp",H,"Cerebral perfusion pressure","mmHg",84,None,60,95,"derived","true mean MAP - ICP",None,["adult_female"],"C","Brain.cpp","")
row("rr",B,"Respiratory rate","/min",13,4,None,None,"mean_sd","respiratory inductance plethysmography, supine",14,["parreira2010"],"B","Breathing.resp_rate","")
row("vt",B,"Tidal volume","mL/kg",round(441/W,2),round(114/W,2),None,None,"mean_sd","RIP, supine",14,["parreira2010"],"B","Breathing.exp_tidal_volume","441 +/- 114 mL.")
row("mv",B,"Minute ventilation","mL/kg/min",round(5610/W,1),round(1130/W,1),None,None,"mean_sd","RIP, supine",14,["parreira2010"],"B","Breathing.minute_volume","5.61 L/min (the model's CO2 output and dead space may need more at PaCO2 40, as in the female).")
row("ti_ttot",B,"Duty cycle Ti/Ttot","-",0.42,None,None,None,None,"RIP, supine",14,["parreira2010"],"B","Breathing.ie_ratio","")
row("ptif",B,"Peak tidal inspiratory flow","L/min/kg",round(0.35*60/W,2),None,None,None,None,"derived from Vt/Ti 221 mL/s",None,["parreira2010"],"C","MOUTH_DS peak flow","")
row("ptef",B,"Peak tidal expiratory flow","L/min/kg",round(0.32*60/W,2),None,None,None,None,"derived",None,["parreira2010"],"C","MOUTH_DS peak flow","")
row("crs",B,"Respiratory system compliance (static, awake, supine)","mL/cmH2O",110,None,95,125,"estimate","female 90 scaled by lung size (C)",None,["gertler2021","adult_female"],"C","lung + chest wall in series","")
row("cl",B,"Lung compliance","mL/cmH2O/kg",round(183/W,2),None,None,None,None,"Crs 110 with a chest wall of ~276",None,["gertler2021"],"C","ALL + ALR in parallel","")
row("ccw",B,"Chest wall compliance","mL/cmH2O/kg",round(276/W,2),None,None,None,None,"female 200 x TLC ratio 7.24 / 5.25",None,["gertler2021"],"C","THORAX","")
row("rrs",B,"Respiratory resistance (R5 oscillometry)","cmH2O/L/s",2.47,None,1.71,3.83,"LLN-ULN","oscillometry R5, male equation, 26 y, 180 cm, BMI 24",None,["valach2026"],"A","MOUTH_DS + DS_ALL//DS_ALR","")
row("frc",B,"Functional residual capacity (supine)","mL/kg",round(2500/W,1),None,None,None,None,"GLI 2021 upright 3.42 L minus the supine fall (~1 L)",None,["hall2021","drummond1996"],"B/C","min(ALL + ALR + DS) gas volume","~2.5 L supine.")
row("tlc",B,"Total lung capacity","L",7.24,None,None,None,None,"GLI 2021 computed (male 26 y 180 cm)",None,["hall2021"],"A",NONE,"VC 5.62, RV 1.53 L.")
row("vd",B,"Anatomical dead space","mL/kg",round(162/W,2),None,None,None,None,"Hart 1963 equation: 162 mL",None,["hart1963"],"B","DS volume","")
row("ppl_swing",B,"Pleural (oesophageal) pressure swing","cmH2O",4,None,3,5,"median IQR","sexes pooled",23,["lindner2024"],"B","none in this probe: validate_respiratory base.ppl_swing","",age="healthy adults")
row("co2_response",B,"Ventilatory response to CO2","L/min/mmHg",0.43,0.23,None,None,"mean_sd","rebreathing start-to-end slope (125 men)",125,["goldberg2017"],"A/B","none in this probe: scripts/probe_co2_response.mjs","Reference only (definition not matched to the model's chemoreflex, as in the female).",age="men ~24 y")
row("spo2",G,"SpO2","%",97,1.7,None,None,"mean_sd","pulse oximetry, seated (210 men)",210,["goldberg2017"],"A/B","Monitor.spo2_pre","")
row("ph",G,"Arterial pH","-",7.40,None,7.35,7.45,"textbook range","sea level",None,["textbook","bushfield2026"],"C","arterial gas","")
row("pco2",G,"PaCO2","mmHg",40,None,35,45,"textbook range","sea level; men 1-2 mmHg above women",None,["textbook","klaestrup2011","bushfield2026"],"C","arterial gas","User decision ~40 (the female 38). 1100 m male cohort 37.5 +/- 3.3.")
row("hco3",G,"Bicarbonate","mmol/L",24.5,None,22,26,"textbook range","",None,["textbook","bushfield2026"],"C","arterial gas","")
row("be",G,"Base excess","mmol/L",0,None,-2,2,"textbook range","",None,["textbook","bushfield2026"],"C","arterial gas","")
row("po2",G,"PaO2","mmHg",100,None,85,110,"equation +/- range","Crapo: 106.6 - 0.245 x age",None,["crapo1999"],"B","arterial gas","")
row("etco2",G,"End-tidal CO2","mmHg",37,5,None,None,"mean_sd","capnography, seated (210 men: 36.6)",210,["goldberg2017"],"A/B","Monitor.etco2","")
row("svo2",G,"Mixed venous O2 saturation","%",75,None,70,80,"textbook range","",None,["textbook"],"C","Monitor.svo2","Fick with VO2 255, CO 6.6, Hb 15: ~79 %.")
row("vo2",M_,"O2 consumption","mL/kg/min",3.27,None,2.6,3.6,"Mifflin; Byrne lower","Mifflin male REE 1780 kcal/day + Weir -> 255 mL/min",None,["mifflin1990","byrne2005"],"B","gas exchanger O2 uptake","")
row("rq",M_,"Respiratory quotient","-",0.82,None,None,None,None,"post-absorptive",None,["textbook"],"C","CO2 out / O2 uptake","")
row("temp",M_,"Core temperature","degC",37.0,None,36.3,37.8,"range","rectal",None,["geneva2019"],"A/B","Monitor.temp","")
row("glucose",M_,"Fasting glucose","mmol/L",4.9,None,3.9,5.5,"lab RI","",None,["textbook"],"C","AA glucose","")
row("lactate",M_,"Arterial lactate","mmol/L",0.8,0.4,0.5,2.2,"mean_sd; RI","arterial (men)",None,["bushfield2026"],"B","Lactate.arterial_lactate","")
row("hb",BL,"Haemoglobin","g/dL",15.0,None,13.7,17.0,"lower limit to lab ULN","venous (men 149 +/- 10 g/L)",20,["bushfield2026","textbook"],"B/C","Blood composition","Lower limit 137 g/L (Beutler & Waalen 2006, secondary source).")
row("hct",BL,"Haematocrit","%",45,None,40,50,"lab RI","",None,["textbook"],"C","hb / MCHC","")
row("p50",BL,"O2 dissociation P50 (adult HbA)","mmHg",26.8,None,None,None,None,"Severinghaus equation",None,["severinghaus1979"],"B","Blood.P50_0","")
row("blood_volume",BL,"Blood volume","mL/kg",67.4,None,None,None,None,"Nadler (male) 5.25 L; ICSH red cell mass 27.1 + plasma 40.0 = 67.0 mL/kg",None,["nadler1962","icsh1995"],"B/C","sum of blood compartments","")
row("gfr",BL,"Measured GFR","mL/min/1.73m2",105,9.7,None,None,"mean_sd","inulin/iohexol",20,["pottel2017"],"A","Kidneys.gfr","~120 mL/min absolute.",age="men 20-30 y")
row("urine",BL,"Urine output","mL/kg/h",1.0,None,0.5,None,"oliguria threshold","",None,["textbook"],"C","Kidneys.urine_flow","")
for k,l,u,m,lo,hi in [("na","Sodium","mmol/L",140,135,145),("k","Potassium","mmol/L",4.2,3.5,5.0),("chloride","Chloride","mmol/L",103,98,107),("albumin","Albumin","g/L",43,35,50)]:
    row(k,BL,l,u,m,None,lo,hi,"lab RI","plasma",None,["textbook"],"C",f"AA solutes.{ {'chloride':'cl'}.get(k,k)}","")
row("pda",SH,"Ductus arteriosus flow","mL/kg/min",0,None,None,0.5,"closed","",None,["textbook"],"-","AAR_DA flow","",age="adult")
row("fo",SH,"Foramen ovale flow","mL/kg/min",0,None,None,0.5,"closed","",None,["textbook"],"-","LA -> RA flow","",age="adult")
out = dict(name="adult_male",
  description="Literature reference values for a healthy adult man (26 y, 78 kg, 1.80 m, BSA 1.97 m2), awake, supine, at rest, room air, sea level; the male counterpart of adult_female. Heart and central flows from CMR norms for men 20-29. Grades: A large normative cohort of matching age/sex/method; B smaller, adjacent or derived; C textbook/estimate.",
  state="awake, supine, rest, post-absorptive", compiled="2026-11-28", doc="docs/AdultMaleReference.md",
  sources=[[k, dict(cite=c, doi=d, pmid=p)] for k,(c,d,p) in S.items()], variables=V)
used = {s for v in V for s in v["sources"]}; assert used <= set(S), used - set(S)
json.dump(out, open(sys.argv[1],"w"), indent=1, ensure_ascii=False)
print(len(V), "variables,", len(S), "sources")
