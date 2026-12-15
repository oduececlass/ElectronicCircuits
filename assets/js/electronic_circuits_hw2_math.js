// Extracted from HW2: equation grammar and safe prose-aware planning.
(function(global){
  function homeworkMathEngine(sections) {
    const greek = Object.fromEntries(('alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho varrho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega hbar').split(' ').map(x=>[x,'\\'+x]));
    const labels = new Set('ND NA Rp V I R P C L E f t q n p A Vin Vout Av gm VGS VDS ni n_i Na Nd N_A N_D N_C N_V kT kB VT Vt Is IS ID VD Vth Vbi Cox tox mu_n mu_p Dn Dp dn dx dy dt dp dV dI dQ dT qV kT qVd Cj W0 EF EC EV E_F E_C E_V Jn Jp Rth Rf Rin Rout VBE VCE VBC VCC VDD I_C I_B I_E I_D I_S V_T ratio slope CMRR NG'.split(' '));
    for (const section of sections || []) for (const topic of section.requiredTopics || []) for (const name of topic.calculation?.names || []) labels.add(name);
    for(const name of 'VOV VDSQ VCQ VCEQ IDQ ICQ VEE VBB VB VC VE VG VS VA VBE VCE VGS VD VSD RD RS RL RC RE RB RG Rth RTH RAC Rsig Rload ro re rb ri gm kn kp Av Gv vi vo vin vout vgs vds vbe vce vsig ib ic ie id'.split(' '))labels.add(name);
    for(const name of 'IB IC IE IG IL ID0 ID1 ID2 VD1 VD2 RG1 RG2 VSG VSS Vtn Vtp Vov VOVn VOVp Ad Avo AOL vd vid vcm Vs Vp Rs Re rd Vsat Vspk Rled RDmax Rout1 Iref Rref Vt2 VOV2 Vrev vopk Idrop Iideal Ion Ioff vI vO VOUT VIN fmax f3dB xp xn rDS vDS IDa IDb VDa VDb IDp IDn Vpeak Vr kpn kpp Vreverse Vforward Jtotal vdn Jdrift Jdiff'.split(' '))labels.add(name);
    const functions = new Set('sqrt abs exp ln log log10 log2 sin cos tan sinh cosh tanh asin acos atan integral sum prod partial inverse conj norm limit grad div curl laplacian factorial piecewise det'.split(' '));
    const units = {'ohm-cm':'\\Omega\\!\\cdot\\!\\mathrm{cm}','Ω·cm':'\\Omega\\!\\cdot\\!\\mathrm{cm}','kOhm':'\\mathrm{k}\\Omega','kΩ':'\\mathrm{k}\\Omega','ohm':'\\Omega','ohms':'\\Omega','Ohm':'\\Omega','Ohms':'\\Omega','Ω':'\\Omega','um':'\\mu\\mathrm{m}','µm':'\\mu\\mathrm{m}','μm':'\\mu\\mathrm{m}','uV':'\\mu\\mathrm{V}','uA':'\\mu\\mathrm{A}','%':'\\%'};
    for (const u of ['cm^-3','cm⁻³','cm^2/s','A/cm^2','cm/s','S/cm','V/V','V/cm','V/ms','F/cm^2','cm^2','cm^-2','m/s','m^2','m^-3','cm','mm','nm','m','K','eV','J','s','ms','us','ns','A','V','mA','mV','kV','Hz','kHz','MHz','GHz','F','pF','nF','uF','dB','S','W']) if (!units[u]) units[u] = u.replace(/⁻³/g,'^-3').split('/').map(p=>{const [b,e]=p.split('^');return '\\mathrm{'+b+'}'+(e?'^{'+e+'}':'')}).join('/');
    Object.assign(units, {
      'C':'\u005cmathrm{C}', 'eV/K':'\u005cmathrm{eV/K}', 'J/K':'\u005cmathrm{J/K}', 'V^-1':'\u005cmathrm{V}^{-1}', 'A/cm^3':'\u005cmathrm{A/cm}^{3}', 'kohm':'\u005cmathrm{k}\u005cOmega', 'cm^2/V-s':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}', 'cm^2/(V*s)':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}',
      'cm^2/(V·s)':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}',
      'm^2/(V*s)':'\u005cfrac{\u005cmathrm{m}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}',
      'cm^2/V/s':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}',
      'F/cm':'\u005cfrac{\u005cmathrm{F}}{\u005cmathrm{cm}}', 'C/cm^3':'\u005cfrac{\u005cmathrm{C}}{\u005cmathrm{cm}^{3}}',
      'cm²/(V*s)':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}',
      'cm²/(V·s)':'\u005cfrac{\u005cmathrm{cm}^{2}}{\u005cmathrm{V}\u005ccdot\u005cmathrm{s}}'
    });
    Object.assign(units,{
      'mS':'\\mathrm{mS}', 'uS':'\\mu\\mathrm{S}', 'µS':'\\mu\\mathrm{S}', 'μS':'\\mu\\mathrm{S}',
      'mA/V':'\\mathrm{mA/V}', 'A/V':'\\mathrm{A/V}', 'mA/V^2':'\\mathrm{mA/V}^{2}', 'mA/V²':'\\mathrm{mA/V}^{2}',
      'MΩ':'\\mathrm{M}\\Omega','MOhm':'\\mathrm{M}\\Omega','kOhms':'\\mathrm{k}\\Omega','kohms':'\\mathrm{k}\\Omega',
      'µA':'\\mu\\mathrm{A}','μA':'\\mu\\mathrm{A}','µF':'\\mu\\mathrm{F}','μF':'\\mu\\mathrm{F}','uF':'\\mu\\mathrm{F}'
    });
    // Longest unit first. A unit belongs to the numeric literal, including inside groups.
    for(const u of 'VA kVA MVA var kvar Mvar H mH nH pH mJ nJ pJ kW MW mW nW kV MV nV pV nA pA kA kJ MJ kg mg N mN kN Pa kPa MPa GPa bar dBm dBV dBW rad rpm mm km nm ps mT T Wb lm lx mol pC nC mC mF mΩ GΩ'.split(' ')){
      units[u]=u.endsWith('Ω')?'\\mathrm{'+u[0]+'}\\Omega':'\\mathrm{'+u+'}';
    }
    for(const u of ['V','A','F','H','S','W','s','m','C','J'])for(const prefix of ['u','μ','µ'])units[prefix+u]='\\mu\\mathrm{'+u+'}';
    for(const u of ['m/s^2','m/s²','kg/m^3','kg/m³','m^3/s','m³/s','rad/s','rad/s^2','F/m','H/m','W/m^2','N/m','mm^2','mm²','cm²','m²','m³','cm³','mm³','cm^3','m^3','mm^3','V/m','A/m','N*m','J/kg','W/(m*K)','J/(kg*K)','A/m^2','mA/V','V/s','V/µs','V/us']){
      const atom=p=>p.replace(/([a-zA-Zµ]+)(?:\^([23])|([²³]))?/g,(_,name,n,sup)=>((name==='µs'||name==='us')?'\\mu\\mathrm{s}':'\\mathrm{'+name+'}')+(n||sup?'^{'+(n||(sup==='²'?2:3))+'}':'')).replace(/\*/g,'\\cdot ');
      const [top,bot]=u.split('/');units[u]=bot?'\\frac{'+atom(top)+'}{'+atom(bot.replace(/[()]/g,''))+'}':atom(top);
    }
    Object.assign(units,{'°':'{}^{\\circ}','°C':'{}^{\\circ}\\mathrm{C}','°F':'{}^{\\circ}\\mathrm{F}'});
    Object.assign(units,{'mA/V 2':'\\mathrm{mA/V}^{2}','V −1':'\\mathrm{V}^{-1}','uA/V^2':'\\mu\\mathrm{A/V}^{2}','fF/um^2':'\\mathrm{fF}/\\mu\\mathrm{m}^{2}','Vpp':'\\mathrm{V}_{pp}'});
    const unitPattern = new RegExp('^(' + Object.keys(units).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![\\w^]|/(?!\\())');
    const sup = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+'};
    const idPattern = /β(?=R_)|(?:π|pi)RC\b|(?:π|pi)(?=f\b|[fr]_[a-zA-Z])|[A-Za-zΑ-Ωα-ωµ][A-Za-z0-9Α-Ωα-ωµ]*(?:_[A-Za-z0-9Α-Ωα-ωµ]+)*[₀-₉]*/y;
    const tokenPattern = /(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|_{2,}|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+|\|\||∥|\*\*|>=|<=|!=|==|>>|<<|[+\-−*/×·÷^=<>≤≥≠≈±∠(){}\[\],;]/y;
    const isId = s => /^[A-Za-zΑ-Ωα-ωµ]/.test(s);
    const differential = /^(d)(alpha|beta|gamma|delta|epsilon|eta|theta|kappa|lambda|mu|nu|pi|rho|sigma|tau|phi|Phi|psi|omega|[A-Za-z])$/;
    const shorthand = {GBW:'\\mathrm{GBW}',SR:'\\mathrm{SR}',PIV:'\\mathrm{PIV}',noise_gain:'\\text{noise gain}','v+':'v_{+}','v-':'v_{-}',dvo:'\\mathrm{d}v_{o}',nVT:'n V_{T}',wt:'\\omega t',μn:'\\mu_{n}',μp:'\\mu_{p}',nμn:'n\\mu_{n}',pμp:'p\\mu_{p}',eps_ox:'\\epsilon_{ox}',ΔVBE:'\\Delta V_{BE}',Δω:'\\Delta\\omega',Δf:'\\Delta f',Δφ:'\\Delta\\phi',DeltaN:'\\Delta n',DeltaN0:'\\Delta n_{0}',πRC:'\\pi R C',piRC:'\\pi R C',ΔV:'\\Delta V',ΔI:'\\Delta I',Δt:'\\Delta t',ΔT:'\\Delta T',rpi:'r_{\\pi}',rπ:'r_{\\pi}',mun:'\\mu_{n}', mup:'\\mu_{p}', eps:'\\epsilon_{s}', dn_dx:'\\frac{\\mathrm{d}n}{\\mathrm{d}x}', dp_dx:'\\frac{\\mathrm{d}p}{\\mathrm{d}x}'};
    const allowed = (s, force) => Object.hasOwn(shorthand,s) || differential.test(s) || force || labels.has(s) || Object.hasOwn(greek,s) || functions.has(s) || s==='infinity' || s==='inf' || s.length===1 || s.includes('_') || /^[A-Z][A-Z0-9]{1,5}$/.test(s) || /^[A-Za-z][0-9]+$/.test(s) || /^[a-z][A-Z][A-Za-z0-9]{0,4}$/.test(s);
    const greekSymbols='αβγδεζηθικλμνξοπρστυφχψω'.split('');
    const greekNames='alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi o pi rho sigma tau upsilon phi chi psi omega'.split(' ');
    greekSymbols.forEach((v,i)=>greek[v]=v==='ο'?'o':'\\'+greekNames[i]);
    function variable(s) {
      if (Object.hasOwn(shorthand,s)) return shorthand[s];
      if (Object.hasOwn(greek,s)) return greek[s];
      if(s==='infinity'||s==='inf')return '\\infty';
      if (differential.test(s)) {const m=s.match(differential);return '\\mathrm{d}'+(greek[m[2]]||m[2]);}
      if (s.includes('_')) { const [base,...sub]=s.split('_'); const head=greek[base]|| (base.length>1?'\\mathrm{'+base+'}':base); return head+'_{'+sub.map(x=>greek[x]||x).join(',')+'}'; }
      if (['ratio','slope','CMRR','NG'].includes(s)) return '\\mathrm{'+s+'}';
      if (s==='qV'||s==='kT') return s[0]+' '+s[1];
      if (s==='qVd') return 'q V_{d}';
      if (s==='dn'||s==='dx'||s==='dy'||s==='dt'||s==='dp'||s==='dV'||s==='dI'||s==='dQ'||s==='dT') return s[0]+' '+s[1];
      if (/^[A-Za-z]\d+$/.test(s)) return s[0]+'_{'+s.slice(1)+'}';
      if (labels.has(s)&&s.length>1) return s[0]+'_{'+s.slice(1)+'}';
      return s;
    }
    // Copied subscripts in the course workspaces use a single separating space.
    // Keep the original character offsets for selections and undo.
    function normalizeCourseText(text){
      return text.replace(/\bnoise gain(?=\s*[,.)])/g,'noise_gain').replace(/\b(?:[VI] (?:BB|CC|DD|EE|BE|CE|DS|GS|SG|SD|OV|SS|[BTCDESGA]|t)|R (?:sig|in|out|[BLDCESGoe])|[GA] (?:vo|v)|[vi] (?:sig|gs|ds|be|ce|[iboπ])|r [oπe]|g m|k [np])(?=  | [=,;.)/′]|[=,;.)/])/g,(s,i,line)=>{
        const tail=line.slice(i+s.length);
        if(s==='R C'&&/(?:\bpi|π)\s*$/.test(line.slice(0,i)))return s;
        // A single space can also be a product. Require a copied subscript
        // pattern in the same line or the left side of an assignment.
        if(!/^\s*=/.test(tail)&&!/\b[A-Za-z] [A-Za-zπ]{1,3}  /.test(line.slice(line.lastIndexOf('\n',i)+1,line.indexOf('\n',i)<0?line.length:line.indexOf('\n',i))))return s;
        return s.replace(' ','_');
      });
    }
    function parse(text, start=0, force=false, reportFailure=false) {
      let pos=start, count=0, depth=0, evidence=false;
      const fail=()=>{throw Error('Incomplete or ambiguous expression')};
      function peek() {
        let a=pos; while(/[ \t\u00a0]/.test(text[a]||'')) a++;
        idPattern.lastIndex=a; tokenPattern.lastIndex=a;
        if(text[a]==='′')return {v:'′',a,b:a+1,space:a>pos};
        if(text[a]==='∞')return {v:'inf',a,b:a+1,space:a>pos};
        if(text.startsWith('+/-',a))return {v:'±',a,b:a+3,space:a>pos};
        if(text[a]==='|'&&text[a+1]!=='|')return {v:'|',a,b:a+1,space:a>pos};
        if(text[a]==='v'&&/^[+-](?=\s*(?:[=≈.,;)]|-\s*v-|\||$))/.test(text.slice(a+1)))return {v:text.slice(a,a+2),a,b:a+2,space:a>pos};
        const m=idPattern.exec(text)||tokenPattern.exec(text);
        return m?{v:m[0].replace(/[₀-₉]+$/,digits=>'_'+[...digits].map(c=>c.charCodeAt(0)-0x2080).join('')),a,b:a+m[0].length,space:a>pos}:null;
      }
      function take(){const t=peek();if(!t||++count>180)fail();pos=t.b;return t;}
      const node=(tex,bare=tex,prec=100)=>({tex,bare,prec});
      const group=(a)=>'\\left('+a.tex+'\\right)';
      // Powers of a complete operator must enclose its limits, argument and differential.
      const scripts=(a)=>a.prec<=80?group(a):a.tex;
      function primary(){
        if(++depth>32)fail(); const t=take(), v=t.v; let a;
        if(v==='|'){
          evidence=true;const arg=expression(0);
          if(take().v!=='|')fail();
          a=node('\\left|'+arg.tex+'\\right|');
        }else if(v==='('||v==='['||v==='{'){
          const inner=expression(0); const close={'(':')','[':']','{':'}'}[v];
          if(v==='['&&[',',';'].includes(peek()?.v)){
            const rows=[[inner.tex]];
            while([',',';'].includes(peek()?.v)){const sep=take().v;if(sep===';')rows.push([]);rows[rows.length-1].push(expression(0).tex);}
            if(peek()?.v!==']'||rows.some(row=>row.length!==rows[0].length))fail();take();evidence=true;
            a=node('\\begin{bmatrix}'+rows.map(row=>row.join(' & ')).join(' \\\\ ')+'\\end{bmatrix}');depth--;return a;
          }
          if(peek()?.v!==close)fail();take();
          a=node('\\left'+(v==='{'?'\\{':v)+inner.tex+'\\right'+(close==='}'?'\\}':close),inner.tex);
        } else if(v==='+'||v==='-'||v==='−'||v==='±'){
          const inner=expression(60); a=node((v==='±'?'\\pm ':v==='−'?'-':v)+inner.tex,undefined,60);
        } else if(/^_{2,}$/.test(v)) {a=node('\\underline{\\hspace{1.8em}}');evidence=true;}
        else if(/^(?:\d|\.\d)/.test(v)){
          const sci=v.match(/^(.+?)[eE]([+−-]?\d+)$/);if(sci){a=node(sci[1]+'\\times 10^{'+sci[2].replace('−','-')+'}',undefined,40);evidence=true;}else a=node(v);
          const unitStart=pos+(text.slice(pos).match(/^[ \t\u00a0]*/)[0].length);
          // In 10^-3 A, the unit belongs to the entire power.
          const exponent=/(?:\^|\*\*)\s*[+−-]?\s*$/.test(text.slice(start,t.a));
          const unit=!exponent&&unitPattern.exec(text.slice(unitStart));
          if(unit && !/^[A-Za-zΑ-Ωα-ωµ₀-₉]/.test(text.slice(unitStart+unit[0].length))){
            a=node(a.tex+'\\,'+units[unit[0]],undefined,40);
            pos=unitStart+unit[0].length;evidence=true;
          } else {
            // Engineering prefix on a number: 1k, 4.7M, 1k ohm, 1 k ohm (a space before the prefix needs a unit).
            const pre=/^([ \t ]*)([kMG])(?:([ \t ]*)(ohms?|Ohms?|Ω|V|A|W|Hz|F|H|S))?(?![A-Za-zΑ-Ωα-ωµ0-9_^])/.exec(text.slice(pos));
            if(!exponent && pre && (!pre[1] || pre[4])){
              const base=pre[4]?(/^[oOΩ]/.test(pre[4])?'\\Omega':'\\mathrm{'+pre[4]+'}'):'';
              a=node(a.tex+'\\,\\mathrm{'+pre[2]+'}'+base,undefined,40);
              pos+=pre[0].length;evidence=true;
            }
          }
        } else if(isId(v)&&allowed(v,force)){
          if(['integral','sum','prod'].includes(v)&&peek()?.v==='('){
            evidence=true;take();const arg=expression(0);
            if(peek()?.v!==',')fail();take();const index=take().v;
            if(!isId(index)||!allowed(index,force)||functions.has(index)||['infinity','inf'].includes(index))fail();
            let lower=null,upper=null;
            if(peek()?.v===','){take();lower=expression(0);if(peek()?.v!==',')fail();take();upper=expression(0);}
            if(peek()?.v!==')'||(v!=='integral'&&!lower))fail();take();
            const ix=variable(index), sign={integral:'\\int',sum:'\\sum',prod:'\\prod'}[v];
            const limits=lower?'_{'+(v==='integral'?'':ix+'=')+lower.tex+'}^{'+upper.tex+'}':'';
            a=node(sign+limits+' '+(arg.prec<=20?group(arg):arg.tex)+(v==='integral'?'\\,d'+ix:''),undefined,70);
          } else if(functions.has(v)&&peek()?.v==='('){
            take();evidence=true;const args=[expression(0)];while(peek()?.v===','){take();args.push(expression(0));}if(peek()?.v!==')')fail();take();
            const n=args.length, x=args[0], y=args[1], z=args[2];
            const unary=['sqrt','abs','exp','ln','log','log10','log2','sin','cos','tan','sinh','cosh','tanh','asin','acos','atan','inverse','conj','norm','grad','div','curl','laplacian','factorial','det'];
            if(unary.includes(v)&&n!==1)fail();
            if(v==='partial'){
              if(n!==2&&n!==3)fail();if(!/^[A-Za-zΑ-Ωα-ωµ](?:[A-Za-z0-9Α-Ωα-ωµ]*|_.*)$/.test(y.tex)&&!/^\\[A-Za-z]+(?:_\{[^}]+\})?$/.test(y.tex))fail();
              if(n===3&&!/^[1-9]\d*$/.test(z.tex))fail();const power=n===3&&z.tex!=='1'?'^{'+z.tex+'}':'';
              a=node('\\frac{\\partial'+power+' '+(x.prec<100?group(x):x.tex)+'}{\\partial '+y.tex+power+'}');
            }else if(v==='limit'){
              if(n!==3)fail();a=node('\\lim_{'+y.tex+'\\to '+z.tex+'} '+(x.prec<=20?group(x):x.tex),undefined,70);
            }else if(v==='piecewise'){
              if(n<2||n%2)fail();const rows=[];for(let k=0;k<n;k+=2)rows.push(args[k].tex+' & '+args[k+1].tex);a=node('\\begin{cases}'+rows.join(' \\\\ ')+'\\end{cases}');
            }else if(v==='inverse')a=node((x.prec<100?group(x):'{'+x.tex+'}')+'^{-1}',undefined,70);
            else if(v==='conj')a=node('\\overline{'+x.tex+'}');
            else if(v==='norm')a=node('\\left\\lVert '+x.tex+'\\right\\rVert');
            else if(['grad','div','curl','laplacian'].includes(v))a=node(({grad:'\\nabla ',div:'\\nabla\\cdot ',curl:'\\nabla\\times ',laplacian:'\\nabla^2 '})[v]+(x.prec<100?group(x):x.tex),undefined,70);
            else if(v==='factorial')a=node((x.prec<100?group(x):x.tex)+'!');
            else if(v==='det')a=node('\\det'+group(x));
            else a=node(v==='sqrt'?'\\sqrt{'+x.tex+'}':v==='abs'?'\\left|'+x.tex+'\\right|':(v==='log10'?'\\log_{10}':v==='log2'?'\\log_{2}':({asin:'\\arcsin',acos:'\\arccos',atan:'\\arctan'}[v]||'\\'+v))+'\\left('+x.tex+'\\right)');
          } else if(peek()?.v==='('&&!peek()?.space){
            take();const args=[expression(0)];while(peek()?.v===','){take();args.push(expression(0));}if(peek()?.v!==')')fail();take();
            a=node(variable(v)+'\\left('+args.map(x=>x.tex).join(', ')+'\\right)');
          } else {
            const timeConstant=v==='RC' && /(?:π|\bpi)[ \t]*$/.test(text.slice(start,t.a));
            a=node(timeConstant?'R C':variable(v));
            if(v.includes('_'))evidence=true;
          }
        } else fail(); depth--;return a;
      }
      const ops={'∠':[30,'\\angle '],'||':[30,'\\parallel '],'∥':[30,'\\parallel '],'=':[10,'='],'==':[10,'='],'≈':[10,'\\approx '],'<':[10,'<'],'>':[10,'>'],'<=':[10,'\\le '],'≤':[10,'\\le '],'>=':[10,'\\ge '],'≥':[10,'\\ge '],'!=':[10,'\\ne '],'≠':[10,'\\ne '],'>>':[10,'\\gg '],'<<':[10,'\\ll '],'+':[20,'+'],'-':[20,'-'],'−':[20,'-'],'±':[20,'\\pm '],'*':[40,'\\cdot '],'·':[40,'\\cdot '],'×':[40,'\\times '],'/':[40,'/'],'÷':[40,'/'],'^':[80,'^'],'**':[80,'^']};
      function expression(min){
        let a=primary();
        while(true){
          const t=peek();if(!t)break;
          if(/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+$/.test(t.v)){if(min>80)break;take();evidence=true;a=node(scripts(a)+'^{'+[...t.v].map(c=>sup[c]).join('')+'}',undefined,80);continue;}
          if(t.v==='′'){take();a=node(a.tex+"^{\\prime}");evidence=true;continue;}
          // A spaced unit belongs to the result, not to algebraic multiplication.
          // In a time constant, R C denotes two factors, even though C is also coulombs.
          const rcProduct=t.v==='C' && /(?:^|[^A-Za-z])R[ \t]+$/.test(text.slice(start,t.a));
          const thermalProduct=t.v==='T' && /\bk_?B[ \t]+$/.test(text.slice(start,t.a));
          if(t.space && /^[ \t]*=/.test(text.slice(t.b)) && (a.prec===10||min>10))break;
          if(t.space && !rcProduct && !thermalProduct && unitPattern.test(text.slice(t.a)))break;
          let op=ops[t.v], implicit=false;
          // Restrict spaced products to recognizable math factors so prose stays outside.
          const factor=isId(t.v)&&allowed(t.v,false)&&
            (thermalProduct||t.v.includes('_')||Object.hasOwn(greek,t.v)||Object.hasOwn(shorthand,t.v)||(labels.has(t.v)&&!['I','A'].includes(t.v))||/^[A-Za-z]\d+$/.test(t.v)||functions.has(t.v)||/^[xyz]$/.test(t.v));
          if(!op && t.space && t.v==='(' && evidence && /^[ \t]*(?:e\^|[0-9]+[ \t]*[+*/-])/.test(text.slice(t.b))){
            op=[40,''];implicit=true;
          }
          if(!op && t.space && factor && (evidence||depth>1||/^[\d.]/.test(a.tex))){
            op=[40,''];implicit=true;
          }
          if(!op && !t.space && (t.v==='[' || t.v==='(' || (isId(t.v)&&allowed(t.v,force)))){op=[40,''];implicit=true;}
          if(!op||op[0]<min)break;
          if(!implicit)take();
          evidence=true;
          const right=expression(op[0]+(op[0]===80?0:1));
          if(op[1]==='/')a=node('\\frac{'+a.bare+'}{'+right.bare+'}');
          else if(op[1]==='^'){
            const numeric=/^\d/.test(a.tex);
            a=node(scripts(a)+'^{'+right.bare+'}');
            if(numeric){
              const pad=/^[ \t\u00a0]*/.exec(text.slice(pos))[0];
              const unit=unitPattern.exec(text.slice(pos+pad.length));
              if(unit){a=node(a.tex+'\\,'+units[unit[0]],undefined,40);pos+=pad.length+unit[0].length;}
            }
          }
          else if(t.v==='*'||t.v==='·') {
            const times=/^\d/.test(a.tex)&&/^10\^\{/.test(right.tex);
            const dot=/^\d/.test(right.tex)||/^[0-9.]+$/.test(a.tex)&&/^[0-9.]+$/.test(right.tex);
            a=node(a.tex+(times?'\\times ':dot?'\\cdot ':'\\,')+right.tex,undefined,op[0]);
          } else a=node(a.tex+(implicit?' ': ' '+op[1]+' ')+right.tex,undefined,op[0]);
        }
        return a;
      }
      try {
        const a=expression(0); let latex=a.tex;
        const tail=text.slice(pos);const unit=/^[ \t\u00a0]+/.exec(tail);
        const u=unit&&unitPattern.exec(tail.slice(unit[0].length));
        if(u && !/^\s*=/.test(tail.slice(unit[0].length+u[0].length)) && (evidence||/^\d/.test(text.slice(start,pos)))){latex+='\\,'+units[u[0]];pos+=unit[0].length+u[0].length;evidence=true;}
        if(/^\s*%/.test(text.slice(pos))){const m=/^[ \t]*%/.exec(text.slice(pos));if(m){latex+='\\%';pos+=m[0].length;evidence=true;}}
        // Never convert a prefix of a malformed expression or a word.
        if(/^[({\[]|^[ \t]*(?:[|∥+\-−*/×·÷^=<>≤≥≠≈±]|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺])/.test(text.slice(pos)) || /^[A-Za-z0-9_Α-Ωα-ωµ]/.test(text.slice(pos)))return null;
        if(force && text.slice(pos).trim())return null;
        return {start,end:pos,latex,evidence};
      }catch(_){return reportFailure&&evidence?{failed:true,start,end:pos,depth}:null;}
    }
    function detect(text){
      // Preserve source offsets while separating already delimited math from prose.
      const raw=/\\\((.+?)\\\)|\\\[(.+?)\\\]|\$([^$\n]*\\[A-Za-z][^$\n]*)\$/g;
      const matches=Array.from(text.matchAll(raw));
      if(!matches.length)return detectPlain(text);
      const result=[];result.skipped=[];result.rejected=[];
      let cursor=0;
      function append(end){
        const parts=detectPlain(text.slice(cursor,end));
        const shift=o=>({...o,start:o.start+cursor,end:o.end+cursor});
        result.push(...parts.map(shift));result.skipped.push(...parts.skipped);result.rejected.push(...parts.rejected.map(shift));
      }
      for(const m of matches){
        append(m.index);cursor=m.index+m[0].length;
        const tex=(m[1]||m[2]||m[3]).trim();
        if(tex&&!/\\(?:href|url|html|style|class|cssId|includegraphics|require|def|newcommand|renewcommand|unicode|verb|input|write|catcode)/i.test(tex))
          result.push({start:m.index,end:cursor,latex:tex,evidence:true});
        else result.skipped.push(m[0]);
      }
      append(text.length);return result;
    }
    function detectPlain(text){
      text=normalizeCourseText(text);
      const found=[], skipped=[], rejected=[];
      function reject(start,end){skipped.push(text.slice(start,end));rejected.push({start,end});}
      const protectedSpans=Array.from(text.matchAll(/\b(?:[23]D|NPN\/PNP|CS\/CE|CG\/CB|SF\/EF|EB\/CB|CS\/CG|CE\/CB)\b|\bA\/B(?=\s+(?:test|testing|comparison|experiment)\b)|\b(?:https?:\/\/|www\.)[^\s<>]+|\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b|\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b|\b\d{1,2}:\d{2}(?::\d{2})?\b|\b(?:UIN|student\s+ID|ID)\s*[:#]?\s*[A-Z0-9-]+\b/gi)).map(m=>({start:m.index,end:m.index+m[0].length}));
      const starts=/[A-Za-zΑ-Ωα-ωµ][A-Za-z0-9Α-Ωα-ωµ]*(?:_[A-Za-z0-9Α-Ωα-ωµ]+)*|(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|[([{]|\|(?=[A-Za-z])|[+−-](?=[A-Za-zΑ-Ωα-ωµ0-9.(])|`|\$/g;
      let m;while((m=starts.exec(text))){
        const i=m.index;
        const protectedPart=protectedSpans.find(r=>i>=r.start&&i<r.end);if(protectedPart){starts.lastIndex=protectedPart.end;continue;}
        if(i>0&&/[\wΑ-Ωα-ωµ.]/.test(text[i-1]))continue;
        if(m[0]==='`'||m[0]==='$'){
          const close=text.indexOf(m[0],i+1);if(close>i+1){const p=parse(text.slice(i+1,close).trim(),0,true);if(p)found.push({start:i,end:close+1,latex:p.latex});else reject(i,close+1);starts.lastIndex=close+1;continue;}
        }
        if(/[|∥=+*/^<>≤≥≈−-][ \t]*$/.test(text.slice(0,i)))continue;
        if(/^[aA] [+-]\d/.test(text.slice(i)))continue;
        const p=parse(text,i,false,true);
        if(p?.failed){
          // Do not format fragments within a failed assignment/function. Quarantine to a safe boundary.
          if(/^[\wΑ-Ωα-ωµ]+(?:\([^\n]*?\))?\s*(?:=|[<>≤≥≈])|^(?:sqrt|exp|ln|log|sin|cos|tan|integral|sum|prod|partial|inverse|conj|norm|limit|grad|div|curl|laplacian|factorial|piecewise|det)\s*\(/.test(text.slice(i))){
            let end=i, nesting=0;
            while(end<text.length){const c=text[end], rest=text.slice(end);
              const nextAssignment=/^[,;][ \t]*(?:[\wΑ-Ωα-ωµ]+[ \t]*=|(?:and|or)\b)/i.test(rest);
              if(c==='\n'||((c===','||c===';')&&(!nesting||nextAssignment))||/^[ \t]+(?:and|where|while|which|because|for|at|is|are)\b/i.test(rest)||(c==='.'&&!/\d/.test(text[end+1]||'')))break;
              if('([{'.includes(c))nesting++;else if(')]}'.includes(c))nesting=Math.max(0,nesting-1);end++;
            }
            if(end<=i)end=Math.max(p.end,i+1);
            reject(i,end);starts.lastIndex=end;
          }
          continue;
        }
        if(p&&p.evidence&&!protectedSpans.some(r=>p.start<r.end&&p.end>r.start)){
          // Recognize standalone indexed variables in prose.
          const raw=text.slice(p.start,p.end);
          if(/^\d+(?:\.\d+)?[ \t]*[-−–—][ \t]*\d+(?:\.\d+)?$/.test(raw)){starts.lastIndex=p.end;continue;}
          const base=raw.split('_',1)[0];
          const indexed=/^[A-Za-zΑ-Ωα-ωµ][A-Za-z0-9Α-Ωα-ωµ]*(?:_[A-Za-z0-9Α-Ωα-ωµ]+)+$/.test(raw)
            && (base.length===1 || labels.has(base) || Object.hasOwn(greek,base) || Object.hasOwn(shorthand,raw) || /^[A-Z]{2,5}$/.test(base))
            && !/^\.[a-z0-9]{2,6}\b/i.test(text.slice(p.end));
          if(!indexed&&!/[₀-₉∠|∥=+*/^<>≤≥≈±×·÷−]|\b(?:sqrt|exp|ln|log|sin|cos|tan|integral|sum|prod|partial|inverse|conj|norm|limit|grad|div|curl|laplacian|factorial|piecewise|det)\s*\(|[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(raw)&&!/^\d/.test(raw))continue;
          found.push(p);starts.lastIndex=p.end;
        }
      }found.skipped=skipped;found.rejected=rejected;return found;
    }
    return {parse,detect};
  }

  function planHomeworkEquations(editor, sections, selection=null) {
    const engine=homeworkMathEngine(sections), items=[], skipped=[], rejected=[];
    const skip='.ece-nb-eq,.ece-nb-eq-inline,mjx-container,math,[contenteditable=false],a,script,style';
    if(selection?.collapsed){
      // Limit the caret action to its logical line, including pasted newlines.
      const line=editor.ownerDocument.createRange();line.selectNodeContents(editor);
      const walker=editor.ownerDocument.createTreeWalker(editor,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
      for(let n=walker.nextNode();n;n=walker.nextNode()){
        if(n.nodeType===3){
          for(let i=n.data.indexOf('\n');i>=0;i=n.data.indexOf('\n',i+1)){
            if(selection.comparePoint(n,i)<0)line.setStart(n,i+1);
            else {line.setEnd(n,i);break;}
          }
          if(line.endContainer===n)break;
        }else if(n.matches('br,div,p,li')){
          const edge=editor.ownerDocument.createRange();edge.selectNode(n);
          if(selection.comparePoint(edge.endContainer,edge.endOffset)<=0)line.setStartAfter(n);
          else if(selection.comparePoint(edge.startContainer,edge.startOffset)>=0){line.setEndBefore(n);break;}
          else {line.setStart(n,0);line.setEnd(n,n.childNodes.length);}
        }
      }
      selection=line;
    }else if(selection){
      if(!editor.contains(selection.commonAncestorContainer))return {items,skipped};
      const copy=selection.cloneContents(), raw=selection.toString();
      if(!copy.querySelector(skip)&&!copy.querySelector('p,div,li,br,td,th')&&!/[\r\n]/.test(raw)){
        const exact=engine.parse(raw.trim(),0,!/\s/.test(raw.trim()) || /^[\wΑ-Ωα-ωµ]+\s*=/.test(raw.trim()));
        if(exact)return {items:[{range:selection.cloneRange(),source:raw,latex:exact.latex}],skipped};
      }
    }
    const runs=[];let run=[];
    const flush=()=>{if(run.length)runs.push(run);run=[];};
    function visit(n){
      if(n.nodeType===3){if(n.data&&(!selection||selection.intersectsNode(n)))run.push(n);return;}
      if(n.nodeType!==1)return;
      if(n.matches(skip)||n.tagName==='BR'){flush();return;}
      const block=n!==editor&&/^(P|DIV|LI|UL|OL|TD|TH|TR|TABLE|H[1-6]|BLOCKQUOTE|PRE|SECTION)$/.test(n.tagName);
      if(block)flush();
      for(const child of n.childNodes)visit(child);
      if(block)flush();
    }
    visit(editor);flush();
    for(const nodes of runs){
      const offsets=[];let text='';for(const n of nodes){
        const from=selection?.startContainer===n?selection.startOffset:0;
        const to=selection?.endContainer===n?selection.endOffset:n.length;
        if(to<=from)continue;
        offsets.push({n,from,start:text.length,end:text.length+to-from});
        text+=n.data.slice(from,to);
      }
      const matches=engine.detect(text);skipped.push(...(matches.skipped||[]));
      for(const m of [...matches,...(matches.rejected||[]).map(x=>({...x,rejected:true}))].sort((a,b)=>a.start-b.start)){
        const a=offsets.find(x=>m.start>=x.start&&m.start<x.end),b=offsets.find(x=>m.end>x.start&&m.end<=x.end);
        if(!a||!b)continue;
        const range=editor.ownerDocument.createRange();range.setStart(a.n,a.from+m.start-a.start);range.setEnd(b.n,b.from+m.end-b.start);
        (m.rejected?rejected:items).push({range,source:text.slice(m.start,m.end),latex:m.latex||'',rejected:!!m.rejected});
      }
    }
    return {items,skipped,rejected};
  }

global.ElectronicCircuitsHW2Math=Object.assign(homeworkMathEngine([]),{plan:planHomeworkEquations});
})(window);