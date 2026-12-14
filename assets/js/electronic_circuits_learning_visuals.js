/* Explicit lesson-to-figure mapping. No device-family or generic-symbol fallback. */
(function(global){
 'use strict';
 const lessons={};
 const step=(title,body,eq,focus=[])=>({title,body,eq,focus});
 const add=(n,id,title,visual,steps)=>{lessons[n+'-'+id]={title,...visual,steps};};
 const source=selector=>({source:selector});const draw=(name,arg)=>({draw:name,arg});
 add(1,'ideal','Read the op-amp terminals before applying ideal rules',source('.opamp-symbol-svg'),[
  step('Inputs and supplies','The + and − inputs define the differential voltage. The supply terminals provide output energy; they are not signal inputs.',String.raw`v_d=v_+-v_-`,['v+','v−','VS']),
  step('Open-loop response','A finite open-loop gain multiplies the input difference. The required output must remain inside the available swing.',String.raw`v_o=A_{OL}(v_+-v_-)`,['vo','v+','v−']),
  step('Close negative feedback','Only in linear negative-feedback operation may you approximate the two input voltages as equal. Ideal input currents are zero.',String.raw`v_+\approx v_-,\qquad i_+=i_-=0`,['i+','i−'])]);
 add(1,'inverting','Follow current through the inverting amplifier',source('.native-circuit-svg'),[
  step('Establish the summing node','The noninverting input is grounded. Negative feedback holds the inverting node near 0 V while the amplifier remains linear.',String.raw`v_-\approx v_+=0`,['R1','vi']),
  step('Apply KCL','The ideal input draws no current, so current through the input resistor must continue through the feedback resistor.',String.raw`\frac{v_i}{R_1}=\frac{-v_o}{R_f}`,['R1','Rf']),
  step('Check sign and limits','A positive input requires a negative output. A resistor-ratio answer is valid only if the required output stays within the rails.',String.raw`A_v=-\frac{R_f}{R_1}`,['vo','Rf'])]);
 add(1,'noninverting','Use the feedback divider to set noninverting gain',source('.native-circuit-svg'),[
  step('Read the signal input','The source drives the + input. In the ideal model it supplies essentially no op-amp input current.',String.raw`v_+=v_i`,['vi']),
  step('Read the feedback fraction','The two feedback resistors divide the output at the − input. The lower resistor returns to ground.',String.raw`v_-=v_o\frac{R_1}{R_1+R_f}`,['R1','Rf']),
  step('Match the input voltages','Set the divider voltage equal to the input only while negative feedback is operating in its linear range.',String.raw`A_v=1+\frac{R_f}{R_1}`,['vo'])]);
 add(1,'difference','Separate common-mode input from differential input',source('.native-circuit-svg'),[
  step('Find the + input voltage','The R3–R4 divider sets the noninverting-input voltage. It is not generally equal to V2.',String.raw`v_+=V_2\frac{R_4}{R_3+R_4}`,['R3','R4','V2']),
  step('Balance the − input currents','Use v− ≈ v+ and KCL at the inverting node. Both input branches contribute to the output.',String.raw`\frac{V_1-v_-}{R_1}+\frac{v_o-v_-}{R_2}=0`,['R1','R2','V1']),
  step('Match the resistor ratios','The common-mode contribution cancels when the two ratios match. Ratio error leaves a residual output for equal inputs.',String.raw`\frac{R_2}{R_1}=\frac{R_4}{R_3}=k\;\Rightarrow\;v_o=k(V_2-V_1)`,['V1','V2','vo'])]);
 add(1,'summing','Add input currents at one virtual-ground node',source('.native-circuit-svg'),[
  step('Convert each input to current','Each input has its own resistor and therefore its own weight. The summing node is approximately 0 V.',String.raw`i_k=\frac{V_k}{R_k}`,['R1','R2','R3']),
  step('Combine at the node','The ideal op-amp input absorbs no current. The feedback branch carries the sum of the input currents.',String.raw`i_f=i_1+i_2+i_3`,['Rf']),
  step('Recover the output voltage','The output polarity is inverted. Increasing one input resistor reduces only that input’s contribution.',String.raw`v_o=-R_f\left(\frac{V_1}{R_1}+\frac{V_2}{R_2}+\frac{V_3}{R_3}\right)`,['vo'])]);
 add(1,'integrator','Relate capacitor charging to output slope',source('.concept-native-svg'),[
  step('The input resistor sets current','With the inverting node near ground, the resistor converts input voltage into capacitor current.',String.raw`i_R=\frac{v_i}{R}`,['R','vi']),
  step('The capacitor sets the slope','The capacitor voltage is approximately −vo. A constant positive input therefore produces a negative output ramp.',String.raw`\frac{dv_o}{dt}=-\frac{v_i}{RC}`,['C','vo']),
  step('Include the initial condition','The output is accumulated charge plus its starting voltage. Real circuits need a DC feedback path and sufficient output swing.',String.raw`v_o(t)=v_o(0)-\frac{1}{RC}\int_0^t v_i(\tau)\,d\tau`,['C','vo'])]);
 add(1,'practical','Distinguish clipping from slew-rate distortion',draw('practical'),[
  step('Requested output','First calculate the output the ideal gain would demand. The dashed curve is that requested sinusoid.',String.raw`V_{o,pk}=|A_v|V_{i,pk}`,['request']),
  step('Output swing','The solid curve flattens at the allowed output limits. Reducing amplitude can remove rail clipping.',String.raw`V_{o,\min}<v_o(t)<V_{o,\max}`,['rails','actual']),
  step('Speed and load limits','Even inside the rails, a fast waveform can exceed slew rate. Also check output current and closed-loop bandwidth.',String.raw`\mathrm{SR}_{req}=2\pi fV_{o,pk},\qquad I_{o,pk}=V_{o,pk}/R_L`,['request','actual'])]);

 add(3,'foundation','Connect diode polarity to its model',source('#fig-models svg'),[
  step('Set the references','Identify the cathode bar. Define diode voltage from anode to cathode and conventional current from anode to cathode.',String.raw`v_D=v_A-v_K`,['A','K','vD']),
  step('Ideal ON state','An ON ideal diode has zero drop and permits nonnegative reference current. An OFF diode has zero current and nonpositive voltage.',String.raw`\mathrm{ON}:v_D=0,\;i_D\ge0`,['ON','iD']),
  step('Constant-drop model','Replace the ideal zero drop by a specified forward drop. The circuit, not the symbol alone, determines the current.',String.raw`\mathrm{ON}:v_D=V_\gamma,\qquad \mathrm{OFF}:i_D=0`,['0.7','VD'])]);
 add(3,'ideal','Test both ideal-diode states in a complete circuit',source('#fig-ideal svg'),[
  step('Forward orientation','Trace the 5 V source through the 1 kΩ resistor and the forward diode. Start by assuming the diode is ON.',String.raw`v_D=0`,['5','1','ON']),
  step('Solve the loop','The entire source voltage falls across the resistor in the ideal ON model.',String.raw`I=\frac{5\,\mathrm V}{1\,\mathrm{k\Omega}}=5\,\mathrm{mA}`,['1','5']),
  step('Reverse orientation','For the reversed diode, test the OFF state. Zero current means zero resistor drop; check that the diode is reverse biased.',String.raw`I=0,\qquad v_D\le0`,['OFF','reverse'])]);
 add(3,'constant','Replace the conducting diode by its forward drop',source('#fig-constant svg'),[
  step('Choose a drop','The ON equivalent is a fixed voltage drop with polarity from anode to cathode. Use the value stated in the problem.',String.raw`v_D\approx V_\gamma`,['0.7','VD']),
  step('Subtract before dividing','Only the voltage left after the diode drop appears across the series resistor.',String.raw`I=\frac{V_S-V_\gamma}{R}`,['R','VS']),
  step('Verify the direction','If the assumed ON solution gives negative diode current, reject it and solve the OFF circuit.',String.raw`I_D\ge0\quad\text{required for the ON assumption}`,['I','ON'])]);
 add(3,'shockley','Find the diode operating point at the load-line intersection',source('#fig-bias svg'),[
  step('Circuit constraint','The resistor and supply define a line of possible voltage–current pairs. Its slope is negative.',String.raw`I_D=\frac{V_S-V_D}{R}`,['R','VS']),
  step('Device constraint','The exponential diode relation defines a second curve. The same operating point must satisfy both.',String.raw`I_D=I_S\left(e^{V_D/(nV_T)}-1\right)`,['VD','ID']),
  step('Solve and check','The intersection is the Q-point. Raising the supply or lowering R moves it; neither change makes the diode a fixed resistor.',String.raw`V_S=I_DR+V_D`,['Q','intersection'])]);
 add(3,'small','Build the AC equivalent around a DC diode bias',source('#fig-small svg'),[
  step('Find DC current first','The DC circuit sets the operating current. The small-signal resistance depends on that bias.',String.raw`r_d=\frac{nV_T}{I_{DQ}}`,['R','ID']),
  step('Replace for small changes','Zero the ideal DC supply and replace the diode by rd. Keep the small signal and the external resistor.',String.raw`v_d\approx\frac{r_d}{R+r_d}v_s`,['rd','vs']),
  step('Check the approximation','The ripple voltage must remain small relative to nVT. The linear model describes changes, not the full diode voltage.',String.raw`v_D(t)=V_{DQ}+v_d(t),\qquad |v_d|\ll nV_T`,['vd','rd'])]);
 add(3,'waveforms','Read the clamper circuit together with its waveform',source('#fig-clamper svg'),[
  step('Identify the clamped extreme','The diode orientation determines which output extreme is held near the reference. Check the shown diode drop model.',String.raw`v_o=v_i-v_C`,['D','C']),
  step('Track capacitor charge','During conduction the capacitor acquires a voltage. Between conduction intervals it approximately retains that voltage when the time constant is large.',String.raw`R_LC\gg T`,['C','R']),
  step('Shift, do not amplify','An ideal steady-state clamper shifts the waveform’s DC level while preserving its peak-to-peak span. A rectifier or limiter has a different transfer action.',String.raw`V_{o,pp}\approx V_{i,pp}`,['vo','vi'])]);
 add(3,'applications','Design an LED current-limiting branch',draw('diodeApplication'),[
  step('Account for the diode drop','With a 5 V supply and an assumed 2 V LED drop, the resistor must absorb the remaining 3 V.',String.raw`V_R=5-2=3\,\mathrm V`,['source','led']),
  step('Set the desired current','For a 10 mA target, Ohm’s law gives a 300 Ω resistor. The resistor controls current; the LED is not connected directly across the supply.',String.raw`R=\frac{3}{0.010}=300\,\Omega`,['resistor']),
  step('Check power and variation','The resistor dissipates 30 mW at this nominal point. Check worst-case supply and LED-drop values before selecting a real resistor and its power rating.',String.raw`P_R=I^2R=30\,\mathrm{mW}`,['resistor','led'])]);
 add(3,'practice','Design and verify a four-diode shunt regulator',source('#fig-regulator svg'),[
  step('Estimate the regulated output','Four conducting series diodes establish the approximate output level. Use the specified per-diode drop.',String.raw`V_O\approx4V_\gamma`,['D','VO']),
  step('Split the series current','The supply resistor provides both load current and diode-string current. Loading can consume the available diode current.',String.raw`I_R=\frac{V_S-V_O}{R}=I_L+I_D`,['R','RL']),
  step('Check the worst case','At minimum supply and maximum load, the diode current must remain sufficient for the assumed regulation. At the other extreme, check dissipation.',String.raw`I_D=I_R-I_L>0`,['ID','I'])]);

 add(4,'structure','See how the insulated gate controls a channel',draw('mosStructure','structure'),[
  step('Separate the terminals','The source and drain are n+ regions in a p-type body. The metal gate is separated from the semiconductor by oxide.',String.raw`I_G\approx0\quad\text{at DC in the ideal insulated-gate model}`,['gate','terminals','body']),
  step('Form inversion charge','A sufficiently positive gate-to-source voltage attracts electrons beneath the oxide. It is this mobile channel charge that allows conduction.',String.raw`V_{OV}=V_{GS}-V_t>0`,['channel','gate']),
  step('Keep the source reference','Raising the source with the gate fixed reduces overdrive. Body bias can also shift threshold; state whether body effect is included.',String.raw`V_{GS}=V_G-V_S`,['terminals','geometry'])]);
 add(4,'channel','Follow channel taper from source to drain',draw('mosStructure','channel'),[
  step('Local channel voltage','Channel potential rises from source to drain. The gate has progressively less voltage available to maintain inversion near the drain.',String.raw`Q_{inv}(x)\approx-C_{ox}[V_{GS}-V_t-V(x)]`,['gate','channel']),
  step('Reach the drain-end boundary','At VDS = VOV the idealized inversion charge at the drain end reaches zero. This is the pinch-off boundary.',String.raw`V_{DS,sat}=V_{GS}-V_t`,['channel','terminals']),
  step('Current continues','Pinch-off does not mean zero drain current. Carriers cross the high-field drain-end region; channel-length modulation can make current rise with VDS.',String.raw`I_D\approx\tfrac12 k_nV_{OV}^2\quad(\lambda=0)`,['channel','geometry'])]);
 add(4,'models','Match each channel picture to an operating region',draw('mosRegions'),[
  step('Cutoff','Below threshold there is no strong inversion channel in the ideal piecewise model. Real devices still have leakage and subthreshold current.',String.raw`V_{GS}\le V_t\;\Rightarrow\;I_D\approx0`,['region0']),
  step('Triode','An inversion channel extends along the device. Current depends on both overdrive and drain-source voltage.',String.raw`I_D=k_n\left(V_{OV}V_{DS}-\frac{V_{DS}^2}{2}\right)`,['region1']),
  step('Saturation','The drain-end channel pinches off. Check VDS ≥ VOV before using the saturation equation.',String.raw`I_D=\tfrac12 k_nV_{OV}^2\quad(\lambda=0)`,['region2'])]);
 add(4,'output','Read a family of MOSFET output characteristics',draw('outputCurves'),[
  step('Hold overdrive fixed','Follow one curve as VDS changes. Near the origin the device is in triode and responds approximately like a resistor.',String.raw`I_D\approx k_nV_{OV}V_{DS}\quad(V_{DS}\ll V_{OV})`,['curve1']),
  step('Locate each knee','Every curve reaches its own boundary at VDS = VOV. Larger overdrive raises both the knee voltage and saturation current.',String.raw`V_{DS,sat}=V_{OV}`,['curve2','curve3']),
  step('Read the output slope','These reference curves use λ = 0 and are flat in saturation. With channel-length modulation, a nonzero slope gives finite output resistance.',String.raw`r_o\approx\frac{1}{\lambda I_D}`,['curve1','curve2','curve3'])]);
 add(4,'walkthrough1','Connect oxide geometry to MOSFET strength',draw('mosStructure','process'),[
  step('Oxide capacitance per area','Oxide thickness controls how much gate charge a given voltage creates. Convert length units before evaluating capacitance.',String.raw`C_{ox}=\frac{\epsilon_{ox}}{t_{ox}}`,['gate']),
  step('Process and geometry','Mobility and oxide capacitance set the process coefficient. Width-to-length ratio converts it to the device coefficient.',String.raw`k_n'=\mu_nC_{ox},\qquad k_n=k_n'\frac WL`,['geometry']),
  step('Apply the regional model','Use the device coefficient with the terminal voltages, then verify the assumed region. Do not multiply by W/L twice.',String.raw`I_D=\tfrac12 k_n(V_{GS}-V_t)^2`,['channel','terminals'])]);
 add(4,'walkthrough2','Move from the saturation edge into triode',draw('outputCurves'),[
  step('Start at a boundary','At the knee, VDS equals overdrive. Both regional equations give the same current there.',String.raw`V_{DS}=V_{OV},\quad I_D=\tfrac12 k_nV_{OV}^2`,['curve2']),
  step('Lower the drain voltage','With gate voltage fixed, reducing positive VDS below the boundary moves the device into triode, not cutoff.',String.raw`0<V_{DS}<V_{OV}`,['curve1']),
  step('Retain the quadratic term','Use the full triode equation unless VDS is much smaller than overdrive. Verify the final voltage lies on the assumed side of the knee.',String.raw`I_D=k_n(V_{OV}V_{DS}-V_{DS}^2/2)`,['curve3'])]);
 add(4,'walkthrough3','Use gate voltage to control a small-signal resistance',draw('variableResistor'),[
  step('Apply a small drain-source voltage','The resistor approximation uses the initial slope of the triode characteristic. It is not the saturation output resistance ro.',String.raw`|v_{DS}|\ll V_{OV}`,['device','condition']),
  step('Find conductance','Increasing overdrive or W/L increases conductance. The equivalent resistance therefore falls.',String.raw`r_{DS}\approx\frac{1}{k_n' (W/L)V_{OV}}`,['equivalent']),
  step('Design the control range','Choose geometry to meet the required resistance at the smallest usable overdrive, then verify the small-VDS condition throughout the range.',String.raw`\frac WL\approx\frac{1}{k_n'V_{OV}r_{DS}}`,['condition','device'])]);

 add(5,'workflow','Use a complete bias circuit to choose the MOSFET region',draw('mosBias','workflow'),[
  step('Define the voltages','Identify gate, drain and source node voltages. The device model uses terminal differences, not arbitrary voltages to ground.',String.raw`V_{GS}=V_G-V_S,\quad V_{DS}=V_D-V_S`,['gate','source']),
  step('Solve device and circuit together','Assume a region, calculate current, and use the resistor drop to find the drain voltage.',String.raw`V_D=V_{DD}-I_DR_D`,['supply','device']),
  step('Verify or re-solve','Compare the solved VDS with overdrive. If saturation fails, replace the current equation and solve the circuit again.',String.raw`V_{DS}\ge V_{GS}-V_t\quad\text{for saturation}`,['verify'])]);
 add(5,'dual','Design both resistors in the dual-supply NMOS circuit',draw('mosBias','dual'),[
  step('Use the target drain voltage','For ID = 0.4 mA, VDD = 2.5 V and VD = 0.5 V, the drain resistor must drop 2 V.',String.raw`R_D=\frac{2.5-0.5}{0.4\,\mathrm{mA}}=5\,\mathrm{k\Omega}`,['supply']),
  step('Find the source node','In the walkthrough, Vt = 0.7 V and VOV = 0.5 V give VGS = 1.2 V. With the gate grounded, VS is −1.2 V.',String.raw`V_S=0-1.2=-1.2\,\mathrm V`,['gate','source']),
  step('Size RS and verify','RS spans from −1.2 V to −2.5 V. The resulting VDS is 1.7 V, which exceeds the 0.5 V overdrive.',String.raw`R_S=\frac{1.3}{0.4\,\mathrm{mA}}=3.25\,\mathrm{k\Omega}`,['source','verify'])]);
 add(5,'diode-connected','Use the gate-to-drain connection as an equation',draw('mosBias','diode-connected'),[
  step('Identify the shared node','The wire joins gate and drain. This is a transistor connection, not a replacement by a fixed 0.7 V diode.',String.raw`V_D=V_G\;\Rightarrow\;V_{DS}=V_{GS}`,['gate']),
  step('Decide the region','For an ON enhancement nMOS with Vt > 0, VDS = VGS automatically exceeds VGS − Vt. The ON device is in saturation in this model.',String.raw`V_{DS}-V_{OV}=V_t>0`,['device','verify']),
  step('Find the actual current','The supply resistor and MOS equation must agree at the same node voltage. An OFF assumption still needs its own voltage check.',String.raw`\frac{V_{DD}-V_D}{R_D}=\tfrac12 k_n(V_D-V_t)^2`,['supply','gate'])]);
 add(5,'triode','Solve the fixed-gate triode bias circuit',draw('mosBias','triode'),[
  step('Compute overdrive','With the source grounded, the applied gate voltage sets overdrive directly. The drain resistor determines how much VDS remains.',String.raw`V_{OV}=V_G-V_t`,['gate','source']),
  step('Combine the equations','Use the drain-resistor current and full triode equation simultaneously. The drain voltage is an unknown in both.',String.raw`\frac{V_{DD}-V_{DS}}{R_D}=k_n(V_{OV}V_{DS}-V_{DS}^2/2)`,['supply','device']),
  step('Reject invalid roots','A quadratic root is usable only if current direction, supply limits and the triode inequality all agree.',String.raw`0\le V_{DS}<V_{OV}`,['verify'])]);
 add(5,'divider','Separate the gate divider from source feedback',draw('mosBias','divider'),[
  step('Find the unloaded gate voltage','In the ideal DC MOS model, gate current is zero. The divider therefore sets VG without a base-current correction.',String.raw`V_G=V_{DD}\frac{R_2}{R_1+R_2}`,['gate']),
  step('Include the source drop','Current through RS raises the source voltage, reducing VGS and opposing a further current increase.',String.raw`V_{GS}=V_G-I_DR_S`,['source','device']),
  step('Verify the drain headroom','Solve current and both resistor drops, then test saturation using the resulting drain-to-source voltage.',String.raw`V_{DS}=V_{DD}-I_D(R_D+R_S)`,['supply','verify'])]);
 add(5,'bias-design','Allocate voltage headroom before selecting resistor values',draw('mosBias','bias-design'),[
  step('Choose a target Q-point','Allocate supply voltage among the drain resistor, transistor and source resistor. Include the intended signal swing.',String.raw`V_{DD}=I_DR_D+V_{DS}+I_DR_S`,['supply','source']),
  step('Use source feedback deliberately','A source drop helps stabilize current, but consumes supply headroom. A larger RD can increase gain while reducing available drain swing.',String.raw`R_D=V_{RD}/I_D,\quad R_S=V_{RS}/I_D`,['supply','source']),
  step('Test the worst case','A positive nominal saturation margin is a starting point. Recheck after supply, threshold, device-strength and signal changes.',String.raw`\text{margin}=V_{DS}-V_{OV}`,['verify'])]);
 add(5,'pmos','Analyze the pMOS using source-referenced voltages',draw('mosBias','pmos'),[
  step('Locate the source','The source is at the positive supply. Lowering the gate increases the positive source-to-gate voltage.',String.raw`V_{SG}=V_S-V_G`,['supply','gate']),
  step('Use a positive overdrive','Subtract the threshold magnitude. In saturation, use kp and this overdrive to find the current magnitude.',String.raw`I_D=\tfrac12 k_p(V_{SG}-|V_{tp}|)^2`,['device']),
  step('Check the drain voltage','The drain resistor sets VD above ground. The available source-to-drain voltage must still exceed overdrive.',String.raw`V_D=I_DR_D,\quad V_{SD}=V_S-V_D\ge V_{OV,p}`,['load','verify'])]);
 add(5,'complementary','Apply output-node KCL to the complementary MOS pair',draw('complementary'),[
  step('Check both gate overdrives','With a 5 V supply and input at 2.5 V, matched devices with |Vt| = 1 V both have 1.5 V overdrive.',String.raw`V_{OV,n}=V_{OV,p}=1.5\,\mathrm V`,['gate','pmos','nmos']),
  step('Understand the unloaded limit','For λ = 0 and no load, equal saturation currents do not uniquely set output voltage. Both devices remain saturated from 1.5 V to 3.5 V.',String.raw`1.5\le V_{OUT}\le3.5\,\mathrm V`,['output']),
  step('Connect the shown 4 kΩ load','The pMOS must supply both the nMOS and the load. For k = 1 mA/V², the consistent loaded solution is about 0.849 V; nMOS is in triode.',String.raw`I_{Dp}=I_{Dn}+\frac{V_{OUT}}{4\,\mathrm{k\Omega}}`,['output','nmos'])]);

 add(6,'structure','Follow carrier injection through a thin BJT base',source('#bjt-structure-currents-a'),[
  step('Inject from the emitter','The heavily doped emitter supplies electrons across the forward-biased emitter-base junction in an NPN.',String.raw`V_{BE}>0\quad\text{in forward-active operation}`,['Emitter','EB']),
  step('Cross the thin base','Most injected electrons diffuse across the base and are collected. Recombination contributes to base current.',String.raw`I_C\approx\beta I_B`,['Base','Collector']),
  step('Separate electron motion and current','Electron motion is emitter to collector. Conventional collector and base currents join at the emitter terminal.',String.raw`I_E=I_C+I_B`,['IC','IB','IE'])]);
 add(6,'large-signal','Connect base-emitter voltage to collector current',source('svg[aria-label="BJT exponential current sensitivity: +60 mV per decade"]'),[
  step('Read the exponential relationship','A small increase in VBE can produce a large multiplicative current change. The constant-drop model hides this sensitivity.',String.raw`I_C=I_Se^{V_{BE}/V_T}`,['VBE','IC']),
  step('Compare current ratios','For the same device and temperature, the unknown scale factor cancels when two current values are compared.',String.raw`\Delta V_{BE}=V_T\ln(I_{C2}/I_{C1})`,['60','10']),
  step('Check temperature and region','At VT ≈ 25.9 mV, a tenfold current increase needs about 60 mV. The relation assumes forward-active operation.',String.raw`V_T\ln 10\approx60\,\mathrm{mV}`,['VBE','IC'])]);
 add(6,'output','Read finite output resistance from the Early-effect curves',source('#bjt-early-1'),[
  step('Hold the input bias fixed','Follow one forward-active output curve as VCE changes. A nonzero slope means collector current is not perfectly independent of output voltage.',String.raw`\left.\frac{\partial I_C}{\partial V_{CE}}\right|_{V_{BE}}=\frac1{r_o}`,[]),
  step('Connect slope to the device','Increasing collector-base reverse bias narrows the neutral base and changes carrier transport: the Early effect.',String.raw`I_C\approx I_Se^{V_{BE}/V_T}(1+V_{CE}/V_A)`,[]),
  step('Use the local model','At a chosen Q-point, approximate output resistance by VA/IC when VA is much larger than VCE. The load line still sets the circuit operating point.',String.raw`r_o\approx\frac{V_A}{I_{CQ}}`,[])]);
 add(6,'dc-bias','Analyze the actual two-supply BJT bias network',source('#bjt-two-supply'),[
  step('Trace the base–emitter loop','The 6 V source drives the base through 40 kΩ. The 2 kΩ emitter resistor carries IE, not IB. Start with an assumed forward-active model.',String.raw`I_B=\frac{V_{BB}-V_{BE}}{R_{BB}+(\beta+1)R_E}`,['VBB','RBB','RE']),
  step('Test an active-region trial','For this figure, take β = 100 and VBE = 0.7 V. The trial gives IB ≈ 21.9 μA and IC ≈ 2.19 mA; the 6 kΩ collector resistor would place VC ≈ −1.14 V.',String.raw`V_C=12-I_C(6\,\mathrm{k\Omega}),\quad V_E\approx4.42\,\mathrm V`,['VCC','RC','IC']),
  step('Reject the inconsistent region','The trial has VC below VB, so forward-active operation is impossible. Re-solve with a saturation model and KCL; the walkthrough gives the full procedure and its own parameter sets.',String.raw`\frac{V_E}{R_E}=\frac{V_{CC}-V_E-V_{CE(sat)}}{R_C}+\frac{V_{BB}-V_E-V_{BE(sat)}}{R_{BB}}`,['C','B','E'])]);
 add(6,'divider','Replace the loaded base divider by its Thévenin equivalent',source('#bjt-divider'),[
  step('Find the open-circuit divider voltage','The shown divider uses 150 kΩ and 80 kΩ from an 18 V supply. This is the Thévenin voltage, not automatically the loaded base voltage.',String.raw`V_{TH}=18\frac{80}{150+80}\approx6.26\,\mathrm V`,['RB1','RB2','VB']),
  step('Include source resistance','Short the ideal supply to find RTH. Base current produces a drop across this resistance.',String.raw`R_{TH}=150\parallel80\approx52.2\,\mathrm{k\Omega}`,['RB1','RB2']),
  step('Solve with emitter feedback','Use RTH together with the emitter resistance reflected by β + 1. Compute node voltages and verify the collector-base junction afterward.',String.raw`I_B=\frac{V_{TH}-V_{BE}}{R_{TH}+(\beta+1)R_E}`,['RE','RC'])]);
 add(6,'pushpull','Identify the conducting path in a complementary emitter follower',source('#bla-push-circuit'),[
  step('Positive drive','The upper NPN sources current from the positive rail into the load. The lower PNP is off in this state.',String.raw`V_B\approx V_O+0.7\,\mathrm V`,['Q₁','RL','IL']),
  step('Negative drive','The PNP sinks load current toward the negative rail. Its forward junction is described by VEB, with the opposite polarity.',String.raw`V_B\approx V_O-0.7\,\mathrm V`,['Q₂','VEB']),
  step('The crossover interval','Without suitable bias, both transistors can be off near zero. Use the state controls in Explore to trace each path and include base-resistor loading.',String.raw`|V_B-V_O|<V_\gamma\quad\text{can leave both devices OFF}`,['VB','VO'])]);

 add(7,'decomposition','Separate DC bias from the AC signal circuit',draw('decomposition'),[
  step('Retain the physical Q-point','The DC solution sets the operating region and small-signal parameters. Total terminal voltages include both DC and signal terms.',String.raw`v_{GS}(t)=V_{GSQ}+v_{gs}(t)`,['dc']),
  step('Zero independent DC sources','For the AC model, an ideal DC voltage source becomes a short to AC ground. This is a circuit transformation, not removal of the physical supply.',String.raw`\Delta V_{DD}=0`,['ac']),
  step('Apply frequency assumptions','At midband, coupling and bypass capacitors may be approximated as shorts if their reactances are sufficiently small. Then replace the transistor by its local model.',String.raw`|X_C|=\frac1{2\pi fC}`,['ac'])]);
 add(7,'linearization','See the local tangent that defines transconductance',draw('linearization'),[
  step('Choose the bias point','The transistor’s nonlinear transfer curve is evaluated at a specific operating point Q. A different Q generally gives a different slope.',String.raw`g_m=\left.\frac{di}{dv}\right|_Q`,['curve','tangent']),
  step('Use a small excursion','Close to Q, a tangent approximates the curve. The small-signal current increment is slope times voltage increment.',String.raw`\Delta i\approx g_m\Delta v`,['small','tangent']),
  step('Recognize distortion','As the excursion grows, the slope changes over the signal cycle. A single constant-gm model then misses curvature and harmonic distortion.',String.raw`i(v_Q+\Delta v)\approx I_Q+g_m\Delta v`,['curve','small'])]);
 add(7,'models','Read the MOSFET small-signal equivalent circuit',draw('smallSignal','mos-model'),[
  step('Input port','The ideal insulated gate draws no low-frequency small-signal current. The controlling voltage is measured from gate to source.',String.raw`i_g=0,\qquad v_{gs}=v_g-v_s`,['input']),
  step('Controlled source','The diamond source produces drain-current change gm vgs. Its reference direction is drain to source.',String.raw`g_m=\frac{2I_{DQ}}{V_{OV}}`,['controlled']),
  step('Output resistance and BJT comparison','ro models the output-current change caused by vds. The BJT hybrid-π model also needs an input resistance rπ because its base draws current.',String.raw`i_d=g_mv_{gs}+\frac{v_{ds}}{r_o},\qquad r_\pi=\frac{\beta}{g_{m,BJT}}`,['output','input'])]);
 add(7,'configurations','Identify signal entry, output and the common terminal',draw('commonSource'),[
  step('Read the connected terminals','In the shown common-source stage, the signal enters the gate, the output is taken at the drain, and the source is common to input and output.',String.raw`v_{gs}\approx v_i`,['input','device']),
  step('Follow the inversion','An increase in gate voltage increases drain current, raising the resistor drop and lowering drain voltage.',String.raw`A_v\approx-g_m(R_D\parallel R_L)`,['device','output']),
  step('Compare another configuration','In Explore, change the common terminal or add degeneration. Compare phase, input resistance and loaded gain together.',String.raw`G_v=\frac{R_{in}}{R_{sig}+R_{in}}A_v`,['input','output'])]);
 add(7,'design','Include loading between two amplifier stages',draw('cascade'),[
  step('Bias each stage','The two transistors need valid DC operating points before a small-signal gain calculation. The coupling capacitor separates their DC bias levels.',String.raw`\text{DC first}\;\longrightarrow\;g_m,\;r_o,\;R_{in}`,['first','second']),
  step('Load the first stage','At midband the coupling capacitor passes the signal. The second-stage input resistance becomes part of the first-stage load.',String.raw`A_{v1}\approx-g_{m1}(R_{D1}\parallel r_{o1}\parallel R_{in2})`,['coupling']),
  step('Multiply loaded gains','Two inversions produce a noninverting overall response. Then check source attenuation and headroom at both stage outputs.',String.raw`A_{total}=A_{v1,loaded}A_{v2,loaded}`,['first','second'])]);

 add(8,'model','Trace both voltage dividers in the two-port model',source('.m8-sch'),[
  step('Input attenuation','Source resistance and input resistance form a divider. Stage gain starts from vi, whereas overall gain starts from vsig.',String.raw`v_i=v_{sig}\frac{R_{in}}{R_{sig}+R_{in}}`,['Rin','Rsig','vi']),
  step('Output loading','The controlled source’s open-circuit output is reduced by the divider formed by output resistance and load.',String.raw`v_o=A_{vo}v_i\frac{R_L}{R_o+R_L}`,['Ro','RL']),
  step('Combine the factors','Include both interfaces before comparing the amplifier with a source-to-load specification.',String.raw`G_v=\frac{R_{in}}{R_{sig}+R_{in}}A_{vo}\frac{R_L}{R_o+R_L}`,['vsig','vo'])]);
 add(8,'cs','Connect the common-source circuit to its AC equivalent',source('.m8-derivfig'),[
  step('Read the signal circuit','The gate is the input, the drain is the output, and the source is at AC ground. Use the DC bias to determine gm and ro.',String.raw`v_{gs}=v_i`,['G','S','vi']),
  step('Replace the transistor','The shown equivalent has RD and ro in parallel. An external load RL, when connected at the output, adds another parallel branch.',String.raw`R_{out,loaded}=R_D\parallel R_L\parallel r_o`,['RD','RL','ro']),
  step('Recover sign and loading','Larger drain current lowers drain voltage. Source resistance can further reduce the gain from the original signal source.',String.raw`A_v=-g_m(R_D\parallel R_L\parallel r_o)`,['gm','vo'])]);
 add(8,'csrs','See how source degeneration feeds back the signal',source('.m8-derivfig'),[
  step('The source is no longer fixed','An unbypassed source resistor develops a signal voltage. The transistor sees vi minus this source motion.',String.raw`v_{gs}=v_i-v_s`,['RS','vgs']),
  step('Close the local feedback loop','With ro neglected, the source current is approximately gm vgs, so the resistor reduces the controlling voltage.',String.raw`v_{gs}=\frac{v_i}{1+g_mR_S}`,['gm','RS']),
  step('Calculate the reduced gain','The stage still inverts. Larger degeneration reduces gain magnitude and makes it less dependent on transistor gm.',String.raw`A_v\approx-\frac{g_m(R_D\parallel R_L)}{1+g_mR_S}`,['vo','RD','RL'])]);
 add(8,'cg','Read a common-gate input at the source terminal',source('.m8-derivfig'),[
  step('Locate AC ground','The gate is held at AC ground. Driving the source means vgs has the opposite sign to the input.',String.raw`v_{gs}=-v_i`,['G','S','vi']),
  step('Follow the output sign','A positive source-voltage change reduces drain current; the drain voltage rises. The voltage gain is noninverting.',String.raw`A_v\approx+g_m(R_D\parallel R_L)`,['gm','vo']),
  step('Include source loading','The input resistance is approximately 1/gm in the simplified model. A high-resistance source can lose much of its signal here.',String.raw`R_{in}\approx1/g_m`,['vi','Rsig'])]);
 add(8,'ce','Connect common-emitter gain to the hybrid-π model',source('.m8-derivfig'),[
  step('The base draws signal current','The hybrid-π input resistance and bias resistors load the source. Find the voltage that actually reaches the base-emitter port.',String.raw`r_\pi=\frac{\beta}{g_m},\qquad g_m=\frac{I_C}{V_T}`,['rπ','vi']),
  step('Convert voltage to collector current','The controlled source gm vπ delivers the small-signal collector-current increment into the output network.',String.raw`i_c\approx g_mv_\pi`,['gm','vπ']),
  step('Find the loaded inversion','Collector current develops a negative output-voltage change across the parallel output load.',String.raw`A_v\approx-g_m(R_C\parallel R_L\parallel r_o)`,['RC','RL','vo'])]);
 add(8,'bjtmore','Compare emitter degeneration with common-base connection',{source:'.m8-derivfig',all:true},[
  step('CE with emitter resistance','In the first circuit, emitter motion opposes the base drive. Gain falls while base input resistance rises.',String.raw`R_{in,base}\approx r_\pi+(\beta+1)R_E`,['RE','rπ']),
  step('Common base','In the second circuit, the base is AC grounded and the signal enters the emitter. Input resistance is low and voltage gain is noninverting.',String.raw`R_{in,CB}\approx1/g_m`,['B','E','vi']),
  step('Choose for the interface','The two circuits solve different input-loading and gain problems. Include source resistance when comparing their overall gains.',String.raw`G_v=\frac{R_{in}}{R_{sig}+R_{in}}A_v`,['vo','Rsig'])]);
 add(8,'sf','Follow source motion in the MOSFET buffer',source('.m8-derivfig'),[
  step('Input at gate, output at source','The drain is at AC ground. As the source follows the gate, the change in gate-source voltage becomes smaller than the applied input.',String.raw`v_{gs}=v_i-v_o`,['G','S','vo']),
  step('Solve the feedback relation','The controlled current source drives the effective source load. Under the simplified model, the resulting gain is positive and below one.',String.raw`A_v\approx\frac{g_mR_L'}{1+g_mR_L'}`,['gm','RL']),
  step('Explain the buffering benefit','High input resistance and lower output resistance can improve the voltage delivered to a heavy load, even without intrinsic voltage amplification.',String.raw`R_{out}\approx1/g_m\quad\text{before parallel external resistances}`,['vo','vi'])]);
 add(8,'ef','Reflect the emitter load back to the base',source('.m8-derivfig'),[
  step('Locate the emitter output','The collector is at AC ground. The output follows the base with positive small-signal gain.',String.raw`v_{be}=v_i-v_o`,['B','E','vo']),
  step('Use the T-model relation','The emitter’s small resistance is in series with the effective emitter load when calculating the voltage division.',String.raw`A_v\approx\frac{R_E'}{r_e+R_E'}`,['re','RE']),
  step('Account for input loading','The base sees the emitter path multiplied by β + 1. The bias network appears in parallel with that resistance.',String.raw`R_{in,base}\approx(\beta+1)(r_e+R_E')`,['β','vi'])]);
 add(8,'compare','Compare stage gain with gain from the source',source('#comparisonPlot'),[
  step('Read the same test conditions','This figure compares the module’s stage and overall gains. Use the stated source and load settings when interpreting the values.',String.raw`A_v=v_o/v_i`,['Stage','Av']),
  step('Identify input attenuation','A configuration with low Rin can have useful stage gain yet poor gain from a high-resistance source.',String.raw`G_v=\frac{R_{in}}{R_{sig}+R_{in}}A_v`,['Overall','Gv']),
  step('Choose using more than gain','Phase, input resistance, output drive and headroom all matter. Change the source/load settings in Explore and explain why the ranking changes.',String.raw`v_{o,pp}=|G_v|v_{sig,pp}`,['CS','CG','SF','CE','CB','EF'])]);
 add(8,'design','Design a cascade using loaded stage gains',draw('cascade'),[
  step('Set interface requirements','Start from source resistance, load resistance, required gain sign and output swing. Each stage needs a valid DC bias point.',String.raw`|G_v|\ge\frac{V_{o,pp,req}}{V_{sig,pp}}`,['first','second']),
  step('Include interstage loading','The next input loads the preceding output. Use this loaded gain, not the standalone unloaded value.',String.raw`R_{L1}=R_{in2}`,['coupling']),
  step('Verify every stage','Multiply signed loaded gains and input attenuation. Check that neither intermediate nor final output clips or leaves the intended device region.',String.raw`G_v=\frac{R_{in1}}{R_{sig}+R_{in1}}A_{v1,loaded}A_{v2,loaded}`,['first','second'])]);

 const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const norm=s=>s.toLowerCase().replace(/[\s_{}+−=()[\]]/g,'');
 function cloneFigure(original,prefix){
  const copy=original.cloneNode(true),old=[original,...original.querySelectorAll('*')],fresh=[copy,...copy.querySelectorAll('*')];
  // Freeze inherited drawing styles so moving a figure outside its original card keeps it legible.
  old.forEach((e,i)=>{const style=getComputedStyle(e);for(const prop of ['color','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','font-size','font-family','font-weight','font-style','text-anchor','opacity','display'])fresh[i].style.setProperty(prop,style.getPropertyValue(prop));});
  const ids=new Map();fresh.forEach(e=>{if(e.id){ids.set(e.id,prefix+'-'+e.id);e.id=prefix+'-'+e.id;}});
  fresh.forEach(e=>{for(const attr of [...e.attributes]){if(attr.name==='id')continue;let value=attr.value;for(const [oldId,newId] of ids){value=value.split('url(#'+oldId+')').join('url(#'+newId+')');if(value==='#'+oldId)value='#'+newId;if(['aria-labelledby','aria-describedby'].includes(attr.name))value=value.split(' ').map(v=>v===oldId?newId:v).join(' ');}if(value!==attr.value)e.setAttribute(attr.name,value);}});
  copy.removeAttribute('width');copy.removeAttribute('height');copy.style.width='100%';copy.style.height='auto';copy.style.maxWidth='100%';copy.style.display='block';copy.style.margin='0';return copy;
 }
 function create(number,id,section){
  const key=number+'-'+id,lesson=lessons[key];if(!lesson)throw new Error('No teaching visual mapped for '+key);
  const card=node('article','elp-topic-visual');card.dataset.topicVisual=key;
  card.append(node('div','elp-kicker','Visual lesson'),node('h3','',lesson.title));
  const layout=node('div','elp-topic-layout'),figure=node('div','elp-topic-figure'),teaching=node('div','elp-topic-teaching');layout.append(figure,teaching);card.append(layout);
  if(lesson.source){
   const found=[...section.querySelectorAll(lesson.source)];if(!found.length)throw new Error('Lesson '+key+' needs source figure '+lesson.source);
   (lesson.all?found:found.slice(0,1)).forEach((svg,i)=>figure.append(cloneFigure(svg,'lesson-'+key+'-'+i)));
   card.dataset.visualSource=lesson.source;
  }else{figure.innerHTML=global.ElectronicCircuitsTopicDiagrams.render(lesson.draw,lesson.arg);card.dataset.visualSource='authored:'+lesson.draw;}
  const buttons=node('div','elp-topic-steps');buttons.setAttribute('role','group');buttons.setAttribute('aria-label','Read the figure step by step');
  const content=node('div','elp-topic-detail'),heading=node('h4'),body=node('p'),equation=node('div','elp-topic-equation');content.id='lesson-detail-'+key;content.append(heading,body,equation);teaching.append(buttons,content);
  const btns=lesson.steps.map((s,i)=>{const b=node('button','',(i+1)+'. '+s.title);b.type='button';b.setAttribute('aria-controls',content.id);b.onclick=()=>{pause();select(i);};buttons.append(b);return b;});
  let active=0,timer=null;
  const controls=node('div','elp-topic-controls'),play=node('button','','Play explanation'),status=node('span','','Select a step to read the figure.');play.type='button';play.setAttribute('aria-pressed','false');controls.append(play,status);card.append(controls);
  const paint=()=>{
   figure.querySelectorAll('.elp-topic-highlight').forEach(e=>e.classList.remove('elp-topic-highlight'));
   const targets=lesson.steps[active].focus.map(norm);
   figure.querySelectorAll('[data-topic-part],text').forEach(e=>{const text=norm(e.dataset.topicPart||e.textContent);if(targets.some(t=>t&&text.includes(t)))e.classList.add('elp-topic-highlight');});
   if(key==='6-pushpull'){
    for(const [i,selector] of ['.bla-pos-current','.bla-neg-current','.bla-off-note'].entries())figure.querySelectorAll(selector).forEach(e=>{e.style.display=i===active?'inline':'none';});
    figure.querySelectorAll('.bla-qn').forEach(e=>{e.style.opacity=active===0?'1':'.3';});
    figure.querySelectorAll('.bla-qp').forEach(e=>{e.style.opacity=active===1?'1':'.3';});
   }
  };
  function select(i){
   active=i;const step=lesson.steps[i];heading.textContent=step.title;body.textContent=step.body;
   global.MathJax?.typesetClear?.([equation]);equation.textContent='\\['+step.eq+'\\]';
   btns.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));paint();
   // The first selection runs while this card is being built off-document.
   // MathJax needs attached DOM font metrics; rendering now produces NaN SVG dimensions.
   // The learning-path mount typesets the initial content after attaching the card.
   if(equation.isConnected)global.MathJax?.typesetPromise?.([equation]).catch(()=>{});
  }
  function pause(){if(timer)clearInterval(timer);timer=null;play.textContent='Play explanation';play.setAttribute('aria-pressed','false');}
  play.onclick=()=>{if(timer){pause();return;}play.textContent='Pause explanation';play.setAttribute('aria-pressed','true');timer=setInterval(()=>{if(document.hidden||!card.getBoundingClientRect().height){pause();return;}select((active+1)%lesson.steps.length);},6500);};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)status.textContent='Manual steps are selected for reduced motion.';
  card.addEventListener('focusin',event=>{if(event.target!==play&&timer)pause();});
  card.dataset.stepCount=String(lesson.steps.length);select(0);return card;
 }
 global.ElectronicCircuitsLearningVisuals={create,lessons};
})(window);
