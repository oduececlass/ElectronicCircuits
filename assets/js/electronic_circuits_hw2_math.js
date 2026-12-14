// Extracted from HW2: equation grammar and safe prose-aware planning.
(function(global){
  function homeworkMathEngine(sections) {
    const greek = Object.fromEntries(('alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho varrho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega hbar').split(' ').map(x=>[x,'\\'+x]));
    const labels = new Set('ND NA Rp V I R P C L E f t q n p A Vin Vout Av gm VGS VDS ni n_i Na Nd N_A N_D N_C N_V kT kB VT Vt Is IS ID VD Vth Vbi Cox tox mu_n mu_p Dn Dp dn dx dy dt dp dV dI dQ dT qV kT qVd Cj W0 EF EC EV E_F E_C E_V Jn Jp Rth Rf Rin Rout VBE VCE VBC VCC VDD I_C I_B I_E I_D I_S V_T ratio slope CMRR NG'.split(' '));
    for (const section of sections || []) for (const topic of section.requiredTopics || []) for (const name of topic.calculation?.names || []) labels.add(name);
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
    const unitPattern = new RegExp('^(' + Object.keys(units).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![\\w^/])');
    const sup = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-','⁺':'+'};
    const idPattern = /[A-Za-zΑ-Ωα-ωµ][A-Za-z0-9Α-Ωα-ωµ]*(?:_[A-Za-z0-9Α-Ωα-ωµ]+)*/y;
    const tokenPattern = /(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|_{2,}|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+|\*\*|>=|<=|!=|==|>>|<<|[+\-−*/×·÷^=<>≤≥≠≈±(){}\[\],;]/y;
    const isId = s => /^[A-Za-zΑ-Ωα-ωµ]/.test(s);
    const differential = /^(d)(alpha|beta|gamma|delta|epsilon|eta|theta|kappa|lambda|mu|nu|pi|rho|sigma|tau|phi|psi|omega|[A-Za-z])$/;
    const shorthand = {mun:'\\mu_{n}', mup:'\\mu_{p}', eps:'\\epsilon_{s}', dn_dx:'\\frac{\\mathrm{d}n}{\\mathrm{d}x}', dp_dx:'\\frac{\\mathrm{d}p}{\\mathrm{d}x}'};
    const allowed = (s, force) => Object.hasOwn(shorthand,s) || differential.test(s) || force || labels.has(s) || Object.hasOwn(greek,s) || functions.has(s) || s==='infinity' || s==='inf' || s.length===1 || s.includes('_') || /^[A-Z][A-Z0-9]{1,5}$/.test(s) || /^[A-Za-z][0-9]+$/.test(s) || /^[a-z][A-Z][A-Za-z0-9]{0,4}$/.test(s);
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
      if (labels.has(s)&&s.length>1) return s[0]+'_{'+s.slice(1)+'}';
      return s;
    }
    function parse(text, start=0, force=false, reportFailure=false) {
      let pos=start, count=0, depth=0, evidence=false;
      const fail=()=>{throw Error('Incomplete or ambiguous expression')};
      function peek() {
        let a=pos; while(/[ \t\u00a0]/.test(text[a]||'')) a++;
        idPattern.lastIndex=a; tokenPattern.lastIndex=a;
        const m=idPattern.exec(text)||tokenPattern.exec(text);
        return m?{v:m[0],a,b:a+m[0].length,space:a>pos}:null;
      }
      function take(){const t=peek();if(!t||++count>180)fail();pos=t.b;return t;}
      const node=(tex,bare=tex,prec=100)=>({tex,bare,prec});
      const group=(a)=>'\\left('+a.tex+'\\right)';
      const scripts=(a)=>a.prec<80?group(a):a.tex;
      function primary(){
        if(++depth>32)fail(); const t=take(), v=t.v; let a;
        if(v==='('||v==='['||v==='{'){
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
          // Engineering prefix on a number: 1k, 4.7M, 1k ohm, 1 k ohm (a space before the prefix needs a unit).
          const pre=/^([ \t ]*)([kMG])(?:([ \t ]*)(ohms?|Ohms?|Ω|V|A|W|Hz|F|H|S))?(?![A-Za-zΑ-Ωα-ωµ0-9_^])/.exec(text.slice(pos));
          if(pre && (!pre[1] || pre[4])){
            const base=pre[4]?(/^[oOΩ]/.test(pre[4])?'\\Omega':'\\mathrm{'+pre[4]+'}'):'';
            a=node(a.tex+'\\,\\mathrm{'+pre[2]+'}'+base,undefined,40);
            pos+=pre[0].length;evidence=true;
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
            a=node(sign+limits+' '+(arg.prec<=20?group(arg):arg.tex)+(v==='integral'?'\\,d'+ix:''));
          } else if(functions.has(v)&&peek()?.v==='('){
            take();evidence=true;const args=[expression(0)];while(peek()?.v===','){take();args.push(expression(0));}if(peek()?.v!==')')fail();take();
            const n=args.length, x=args[0], y=args[1], z=args[2];
            const unary=['sqrt','abs','exp','ln','log','log10','log2','sin','cos','tan','sinh','cosh','tanh','asin','acos','atan','inverse','conj','norm','grad','div','curl','laplacian','factorial','det'];
            if(unary.includes(v)&&n!==1)fail();
            if(v==='partial'){
              if(n!==2&&n!==3)fail();if(!/^[A-Za-zΑ-Ωα-ωµ](?:[A-Za-z0-9Α-Ωα-ωµ]*|_.*)$/.test(y.tex)&&!/^\\[A-Za-z]+(?:_\{[^}]+\})?$/.test(y.tex))fail();
              if(n===3&&!/^[1-9]\d*$/.test(z.tex))fail();const power=n===3&&z.tex!=='1'?'^{'+z.tex+'}':'';
              a=node('\\frac{\\partial'+power+' '+x.tex+'}{\\partial '+y.tex+power+'}');
            }else if(v==='limit'){
              if(n!==3)fail();a=node('\\lim_{'+y.tex+'\\to '+z.tex+'} '+(x.prec<=20?group(x):x.tex));
            }else if(v==='piecewise'){
              if(n<2||n%2)fail();const rows=[];for(let k=0;k<n;k+=2)rows.push(args[k].tex+' & '+args[k+1].tex);a=node('\\begin{cases}'+rows.join(' \\\\ ')+'\\end{cases}');
            }else if(v==='inverse')a=node((x.prec<100?group(x):'{'+x.tex+'}')+'^{-1}');
            else if(v==='conj')a=node('\\overline{'+x.tex+'}');
            else if(v==='norm')a=node('\\left\\lVert '+x.tex+'\\right\\rVert');
            else if(['grad','div','curl','laplacian'].includes(v))a=node(({grad:'\\nabla ',div:'\\nabla\\cdot ',curl:'\\nabla\\times ',laplacian:'\\nabla^2 '})[v]+(x.prec<100?group(x):x.tex));
            else if(v==='factorial')a=node((x.prec<100?group(x):x.tex)+'!');
            else if(v==='det')a=node('\\det'+group(x));
            else a=node(v==='sqrt'?'\\sqrt{'+x.tex+'}':v==='abs'?'\\left|'+x.tex+'\\right|':(v==='log10'?'\\log_{10}':v==='log2'?'\\log_{2}':({asin:'\\arcsin',acos:'\\arccos',atan:'\\arctan'}[v]||'\\'+v))+'\\left('+x.tex+'\\right)');
          } else if(peek()?.v==='('&&!peek()?.space){
            take();const args=[expression(0)];while(peek()?.v===','){take();args.push(expression(0));}if(peek()?.v!==')')fail();take();
            a=node(variable(v)+'\\left('+args.map(x=>x.tex).join(', ')+'\\right)');
          } else {a=node(variable(v)); if(v.includes('_'))evidence=true;}
        } else fail(); depth--;return a;
      }
      const ops={'=':[10,'='],'==':[10,'='],'≈':[10,'\\approx '],'<':[10,'<'],'>':[10,'>'],'<=':[10,'\\le '],'≤':[10,'\\le '],'>=':[10,'\\ge '],'≥':[10,'\\ge '],'!=':[10,'\\ne '],'≠':[10,'\\ne '],'>>':[10,'\\gg '],'<<':[10,'\\ll '],'+':[20,'+'],'-':[20,'-'],'−':[20,'-'],'±':[20,'\\pm '],'*':[40,'\\cdot '],'·':[40,'\\cdot '],'×':[40,'\\times '],'/':[40,'/'],'÷':[40,'/'],'^':[80,'^'],'**':[80,'^']};
      function expression(min){
        let a=primary();
        while(true){
          const t=peek();if(!t)break;
          if(/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+$/.test(t.v)){if(min>80)break;take();evidence=true;a=node(scripts(a)+'^{'+[...t.v].map(c=>sup[c]).join('')+'}');continue;}
          // A spaced unit belongs to the result, not to algebraic multiplication.
          if(t.space && unitPattern.test(text.slice(t.a)) && a.prec!==10)break;
          let op=ops[t.v], implicit=false;
          if(!op && !t.space && (t.v==='(' || (isId(t.v)&&allowed(t.v,force)))){op=[40,''];implicit=true;}
          if(!op||op[0]<min)break;
          if(!implicit){take();evidence=true;}
          const right=expression(op[0]+(op[0]===80?0:1));
          if(op[1]==='/')a=node('\\frac{'+a.bare+'}{'+right.bare+'}');
          else if(op[1]==='^')a=node(scripts(a)+'^{'+right.bare+'}');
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
        if(u && (evidence||/^\d/.test(text.slice(start,pos)))){latex+='\\,'+units[u[0]];pos+=unit[0].length+u[0].length;evidence=true;}
        if(/^\s*%/.test(text.slice(pos))){const m=/^[ \t]*%/.exec(text.slice(pos));if(m){latex+='\\%';pos+=m[0].length;evidence=true;}}
        // Never convert a prefix of a malformed expression or a word.
        if(/^[ \t]*(?:[+\-−*/×·÷^=<>≤≥≠≈±]|[({\[]|[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺])/.test(text.slice(pos)) || /^[A-Za-z0-9_Α-Ωα-ωµ]/.test(text.slice(pos)))return null;
        if(force && text.slice(pos).trim())return null;
        return {start,end:pos,latex,evidence};
      }catch(_){return reportFailure&&evidence?{failed:true,start,end:pos,depth}:null;}
    }
    function detect(text){
      const found=[], skipped=[], rejected=[];
      function reject(start,end){skipped.push(text.slice(start,end));rejected.push({start,end});}
      const protectedSpans=Array.from(text.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>]+|\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b|\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b|\b\d{1,2}:\d{2}(?::\d{2})?\b|\b(?:UIN|student\s+ID|ID)\s*[:#]?\s*[A-Z0-9-]+\b/gi)).map(m=>({start:m.index,end:m.index+m[0].length}));
      const starts=/[A-Za-zΑ-Ωα-ωµ][A-Za-z0-9Α-Ωα-ωµ]*(?:_[A-Za-z0-9Α-Ωα-ωµ]+)*|(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|[([{]|[+−-](?=[A-Za-zΑ-Ωα-ωµ0-9.(])|`|\$/g;
      let m;while((m=starts.exec(text))){
        const i=m.index;
        const protectedPart=protectedSpans.find(r=>i>=r.start&&i<r.end);if(protectedPart){starts.lastIndex=protectedPart.end;continue;}
        if(i>0&&/[\wΑ-Ωα-ωµ.]/.test(text[i-1]))continue;
        if(m[0]==='`'||m[0]==='$'){
          const close=text.indexOf(m[0],i+1);if(close>i+1){const p=parse(text.slice(i+1,close).trim(),0,true);if(p)found.push({start:i,end:close+1,latex:p.latex});else reject(i,close+1);starts.lastIndex=close+1;continue;}
        }
        if(/[=+*/^<>≤≥≈−-][ \t]*$/.test(text.slice(0,i)))continue;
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
          // A bare subscript or unit-like token is too ambiguous unless selected explicitly.
          const raw=text.slice(p.start,p.end);
          if(/^\d+(?:\.\d+)?[ \t]*[-−–—][ \t]*\d+(?:\.\d+)?$/.test(raw)){starts.lastIndex=p.end;continue;}
          if(!/[=+*/^<>≤≥≈±×·÷−]|\b(?:sqrt|exp|ln|log|sin|cos|tan|integral|sum|prod|partial|inverse|conj|norm|limit|grad|div|curl|laplacian|factorial|piecewise|det)\s*\(|[⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(raw)&&!/^\d/.test(raw))continue;
          found.push(p);starts.lastIndex=p.end;
        }
      }found.skipped=skipped;found.rejected=rejected;return found;
    }
    return {parse,detect};
  }

  function planHomeworkEquations(editor, sections, selection=null) {
    const engine=homeworkMathEngine(sections), items=[], skipped=[], rejected=[];
    const skip='.ece-nb-eq,.ece-nb-eq-inline,mjx-container,math,[contenteditable=false],a,script,style';
    if(selection && !selection.collapsed){
      if(!editor.contains(selection.commonAncestorContainer))return {items,skipped};
      const copy=selection.cloneContents(), raw=selection.toString();
      if(!copy.querySelector(skip)&&!copy.querySelector('p,div,li,br,td,th')&&!/[\r\n]/.test(raw)){
        const exact=engine.parse(raw.trim(),0,true);
        if(exact)return {items:[{range:selection.cloneRange(),source:raw,latex:exact.latex}],skipped};
      }
      return {items,skipped:[raw],rejected:!copy.querySelector(skip)&&!copy.querySelector('p,div,li,br,td,th')&&!/[\r\n]/.test(raw)?[{range:selection.cloneRange(),source:raw,latex:'',rejected:true}]:[]};
    }
    const runs=[];let run=[];
    const flush=()=>{if(run.length)runs.push(run);run=[];};
    function visit(n){
      if(n.nodeType===3){if(n.data)run.push(n);return;}
      if(n.nodeType!==1)return;
      if(n.matches(skip)||n.tagName==='BR'){flush();return;}
      const block=n!==editor&&/^(P|DIV|LI|UL|OL|TD|TH|TR|TABLE|H[1-6]|BLOCKQUOTE|PRE|SECTION)$/.test(n.tagName);
      if(block)flush();
      for(const child of n.childNodes)visit(child);
      if(block)flush();
    }
    visit(editor);flush();
    for(const nodes of runs){
      const offsets=[];let text='';for(const n of nodes){offsets.push({n,start:text.length,end:text.length+n.length});text+=n.data;}
      const matches=engine.detect(text);skipped.push(...(matches.skipped||[]));
      for(const m of [...matches,...(matches.rejected||[]).map(x=>({...x,rejected:true}))].sort((a,b)=>a.start-b.start)){
        const a=offsets.find(x=>m.start>=x.start&&m.start<x.end),b=offsets.find(x=>m.end>x.start&&m.end<=x.end);
        if(!a||!b)continue;
        const range=document.createRange();range.setStart(a.n,m.start-a.start);range.setEnd(b.n,m.end-b.start);
        (m.rejected?rejected:items).push({range,source:text.slice(m.start,m.end),latex:m.latex||'',rejected:!!m.rejected});
      }
    }
    return {items,skipped,rejected};
  }

global.ElectronicCircuitsHW2Math=Object.assign(homeworkMathEngine([]),{plan:planHomeworkEquations});
})(window);