import type { MicroPhase } from '../types/process';

export const STEP_HOW_IT_WORKS: Record<string, [MicroPhase, MicroPhase, MicroPhase]> = {
  'ds-01': [
    { title: 'Isolate Antibody Gene', detail: 'The exact DNA sequence coding for adalimumab heavy and light protein chains is synthesized and verified.' },
    { title: 'Splice Into Circular Plasmid', detail: 'Restriction enzymes open a sterile DNA plasmid ring and insert the antibody gene along with high-yield promoters.' },
    { title: 'Verify 100% Sequence Match', detail: 'Full Sanger and next-gen sequencing confirm an identical amino-acid blueprint before entering host cells.' },
  ],
  'ds-02': [
    { title: 'Transfect Mammalian CHO Cell', detail: 'The circular recombinant plasmid crosses the outer membrane of a Chinese Hamster Ovary (CHO) host cell.' },
    { title: 'Transcribe & Fold Inside Nucleus', detail: 'Cell machinery reads the blueprint, folding heavy and light chains with exact human-like sugar (glycan) patterns.' },
    { title: 'Secrete Monoclonal Antibodies', detail: 'Fully formed Y-shaped IgG1 antibodies bud continuously out of the cell into the surrounding nutrient liquid.' },
  ],
  'ds-03': [
    { title: 'Retrieve Frozen 1 mL Cryovial', detail: 'A single master-qualified Working Cell Bank vial is pulled from ultra-cold liquid-nitrogen vapor (-150 °C).' },
    { title: 'Controlled Rapid Thaw', detail: 'The 1 mL vial warms smoothly to 37 °C, dissolving protective cryoprotectant ice crystals without stressing membranes.' },
    { title: 'Revive Viable Seed Culture', detail: 'Millions of genetically identical CHO cells wake up with >97.8% viability to kick off the entire commercial batch.' },
  ],
  'ds-04': [
    { title: 'Inoculate Sterile Shake Flask', detail: 'Thawed cells are transferred aseptically inside a laminar hood into a 250 mL vented Erlenmeyer flask.' },
    { title: 'Orbital Shaking & Gas Exchange', detail: 'A motorized orbital platform swirls the broth at 120 RPM inside a 37 °C / 5% CO₂ incubator to keep cells suspended.' },
    { title: 'Exponential Seed Multiplication', detail: 'Cells double every ~20 hours and are split into larger 2 L flasks until density is ready for the Wave Bag.' },
  ],
  'ds-05': [
    { title: 'Inflate Single-Use Wave Bag', detail: 'A sterile, pre-gamma-irradiated 10–50 L polymer pillow bag is inflated with filtered air on a heated rocker tray.' },
    { title: 'Gentle Rocking Wave Oxygenation', detail: 'The tray tilts back and forth at 22 rocks/min, creating a smooth liquid wave that dissolves oxygen without shear blades.' },
    { title: 'High-Density Inoculum Ready', detail: 'Culture reaches ~5 million cells/mL inside a completely closed single-use barrier, eliminating cross-contamination.' },
  ],
  'ds-06': [
    { title: 'Transfer Into 12,000 L Vessel', detail: 'Healthy inoculum scales through seed tanks into a 12,000 L closed production bioreactor sterilized in place.' },
    { title: 'Stirred Impellers & O₂ Sparging', detail: 'Dual spinning Rushton impellers disperse fine oxygen micro-bubbles from a bottom sparger ring throughout the broth.' },
    { title: 'Fed-Batch Antibody Expression', detail: 'Inline pH, DO, and temperature probes dose nutrient feeds over 14 days as cells secrete kilograms of adalimumab-adbm.' },
  ],
  'ds-07': [
    { title: 'Feed Whole Culture Broth', detail: 'At peak antibody titer, the 12,000 L broth containing cells, debris, and dissolved antibody enters a disc-stack centrifuge.' },
    { title: 'High-G Centrifugal Separation', detail: 'Thousands of G-forces spin heavier cells and debris outward to the bowl wall while clear liquid exits the center.' },
    { title: 'Depth & 0.2 µm Polishing Filter', detail: 'Multi-layer depth filters trap remaining fine haze, yielding crystal-clear clarified harvest ready for chromatography.' },
  ],
  'ds-08': [
    { title: 'Column 1 — Pro A Affinity Capture', detail: 'Protein A resin beads selectively lock onto the Fc region of IgG antibodies while host proteins wash away to waste.' },
    { title: 'Column 2 — QSFF Anion Exchange', detail: 'Positively charged QSFF resin traps negatively charged host DNA, endotoxins, and viruses while pure antibody flows through.' },
    { title: 'Column 3 — CEX Cation Exchange', detail: 'Cation resin binds the antibody and elutes monomeric IgG cleanly, separating aggregates and charge variants.' },
  ],
  'ds-09': [
    { title: 'Pressurize Into Hollow Fibers', detail: 'Purified antibody solution flows under gentle constant pressure into a bundle of 20-nanometer hollow-fiber capillaries.' },
    { title: 'Size-Exclusion Viral Retention', detail: 'Cyltezo® IgG antibodies (~10 nm) glide easily through the membrane pores while larger viral particles are physically blocked.' },
    { title: 'Post-Use Integrity Verification', detail: 'Every nanofilter passes automated gold-particle / diffusion integrity testing to guarantee >4.5 log viral clearance.' },
  ],
  'ds-10': [
    { title: 'Condition With Salt Buffer', detail: 'Adding gentle kosmotropic salt exposes tiny hydrophobic patches on trace misfolded aggregates and residual impurities.' },
    { title: 'Hydrophobic Ligand Polishing (HIC)', detail: 'Sticky hydrophobic aggregates bind firmly to the HIC resin bed while intact, monomeric antibodies elute cleanly through.' },
    { title: 'Achieve >99.7% Monomer Purity', detail: 'This fourth orthogonal chromatography step locks in ultra-pure drug substance suitable for high-concentration dosing.' },
  ],
  'ds-11': [
    { title: 'Tangential Cross-Flow Sweep', detail: 'Purified liquid pumps rapidly parallel across an ultrafiltration membrane so antibodies never clog the surface.' },
    { title: 'Concentrate & Diafilter Buffer', detail: 'Water and old salts permeate downward through microscopic pores while antibodies concentrate cleanly to 50.0 mg/mL.' },
    { title: 'Final Citrate-Free Formulation', detail: 'Stabilizers and pH 5.2 citrate-free buffer are exchanged in so the final medicine stays stable and comfortable on injection.' },
  ],
  'ds-12': [
    { title: 'Redundant 0.22 µm Sterile Filtration', detail: 'Formulated Drug Substance passes through two sequential sterilizing-grade 0.22 µm filters inside a Grade A isolator.' },
    { title: 'Closed Single-Use Manifold Fill', detail: 'Sterile weldable tubing fills bulk storage bags and carboys with zero exposure to room air.' },
    { title: 'Controlled Cold-Chain Release', detail: 'Full QC analytical release (potency, purity, sterility, endotoxin) clears bulk Drug Substance for Drug Product filling.' },
  ],
  'dp-01': [
    { title: 'Position Sterile Glass Barrel', detail: 'Pre-sterilized Type I borosilicate glass syringes with capped 29G needles enter a sealed Grade A robotic isolator.' },
    { title: 'Precision Aseptic 0.80 mL Fill', detail: 'A stainless dosing needle lowers into the barrel and dispenses exactly 40 mg / 0.80 mL with ±0.5% volumetric accuracy.' },
    { title: 'Vacuum Plunger Stopper Seating', detail: 'A coated elastomer plunger stopper is inserted cleanly at calibrated depth, sealing the sterile drug inside.' },
  ],
  'dp-02': [
    { title: 'Inline Gravimetric Micro-Balance', detail: 'Syringes are weighed before and after dosing in real time to verify exact fill mass on every production run.' },
    { title: 'Optical Meniscus & Stopper Scan', detail: 'Laser micrometers verify plunger depth (±0.2 mm) and liquid meniscus level without touching the sterile syringe.' },
    { title: 'Closed-Loop Pump Feedback', detail: 'Any micro-trend automatically adjusts the filling servo pumps immediately, preventing out-of-spec units.' },
  ],
  'dp-03': [
    { title: 'High-Speed Syringe Spin-Stop', detail: 'Each filled syringe spins rapidly and stops so any microscopic particle inside the liquid drifts in front of cameras.' },
    { title: 'Multi-Angle Optical Vision Gate', detail: 'High-resolution cameras inspect glass walls, needle shield, meniscus, and liquid clarity down to 50 µm sensitivity.' },
    { title: 'Automated Reject Ejection', detail: '100% defect-free syringes advance to device assembly; any suspect syringe is automatically diverted out of the lot.' },
  ],
  'dp-04': [
    { title: 'Align Inspected Glass PFS', detail: 'A verified prefilled syringe is picked robotically by its finger flange to protect the sterile needle shield.' },
    { title: 'Seat Into Lower Sub Assembly (LSA)', detail: 'The syringe lowers cleanly into the molded LSA carrier sleeve equipped with the passive needle safety guard.' },
    { title: 'Force-Verified Flange Lock', detail: 'Sensors verify smooth seating force so the glass syringe barrel sits cushioned and centered inside the LSA.' },
  ],
  'dp-05': [
    { title: 'Position Pre-Tensioned TSA', detail: 'The Top Sub Assembly arrives carrying the calibrated coiled steel drive spring, plunger rod, and green activation button.' },
    { title: 'Robotic Mate: TSA + LSA Core', detail: 'The TSA descends onto the LSA+PFS, aligning the drive rod right above the grey syringe plunger stopper.' },
    { title: 'Verify Core Mechanical Latch', detail: 'Automated force-displacement curves confirm the internal latch locks securely with zero premature firing risk.' },
  ],
  'dp-06': [
    { title: 'Align Left & Right Grip Shells', detail: 'Two precision-molded ergonomic white-and-green outer shells approach both sides of the assembled core device.' },
    { title: 'Snap-Fit Over Core Device', detail: 'Calibrated side actuators snap both shells permanently together around the core with acoustic and force verification.' },
    { title: 'Clear 360° Viewing Window Formed', detail: 'The outer ergonomic grip frames the glass syringe window so patients can easily inspect the clear medicine before use.' },
  ],
  'dp-07': [
    { title: 'Precision Wrap-Around Labeling', detail: 'The autoinjector rotates on precision rollers as the CYLTEZO® Pen 40 mg/0.8 mL label wraps around with ±0.3 mm accuracy.' },
    { title: 'Viewing Window Alignment Check', detail: 'Optical cameras guarantee the label never blocks the viewing window and every letter prints sharply (OCR).' },
    { title: '2D UDI Serialization Scan', detail: 'An overhead barcode laser verifies the unique serial number, lot code, and expiration date for full traceability.' },
  ],
  'dp-08': [
    { title: 'Click 1 — Press Activation Button', detail: 'Pressing the green button releases the internal latch, deploying the hidden needle smoothly as the compressed spring uncoils.' },
    { title: 'Full 0.80 mL Automatic Delivery', detail: 'The drive rod pushes the rubber stopper down the barrel while the green indicator bar fills the viewing window.' },
    { title: 'Click 2 — Passive Needle Shield Lock', detail: 'Once the full dose finishes, the safety guard automatically slides over and permanently locks the needle tip.' },
  ],
  'dp-09': [
    { title: 'Thermoform Blister Sealing', detail: 'Two inspected Cyltezo® Pens are sealed cleanly in protective blister cavities for shock and moisture protection.' },
    { title: 'Collate Leaflets & Alcohol Swabs', detail: 'The folding carton receives the blistered pens, IFU guide, Medication Guide, Prescribing Information (PI), and 2 alcohol swabs.' },
    { title: 'Tamper-Evident Cold-Chain Release', detail: 'Cartons are tamper-sealed, serialized, and placed into 2–8 °C refrigerated storage ready for pharmacy delivery.' },
  ],
};
