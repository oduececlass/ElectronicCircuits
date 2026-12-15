
(function(global){
"use strict";

/* ---------- shorthand → LaTeX ---------- */
const CONST = {
  alpha:"\\alpha", beta:"\\beta", gamma:"\\gamma", delta:"\\delta", epsilon:"\\varepsilon", varepsilon:"\\epsilon",
  zeta:"\\zeta", eta:"\\eta", theta:"\\theta", vartheta:"\\vartheta", iota:"\\iota", kappa:"\\kappa", lambda:"\\lambda",
  mu:"\\mu", nu:"\\nu", xi:"\\xi", omicron:"o", pi:"\\pi", varpi:"\\varpi", rho:"\\rho", varrho:"\\varrho", sigma:"\\sigma", varsigma:"\\varsigma", tau:"\\tau",
  upsilon:"\\upsilon", phi:"\\phi", varphi:"\\varphi", chi:"\\chi", psi:"\\psi", omega:"\\omega",
  Gamma:"\\Gamma", Delta:"\\Delta", Theta:"\\Theta", Lambda:"\\Lambda", Xi:"\\Xi", Pi:"\\Pi",
  Sigma:"\\Sigma", Upsilon:"\\Upsilon", Phi:"\\Phi", Psi:"\\Psi", Omega:"\\Omega",
  "!=":"\\neq", "<=":"\\le", ">=":"\\ge", "~=":"\\approx", "~~":"\\approx", "==":"\\equiv",
  "->":"\\to", "=>":"\\Rightarrow", "<->":"\\leftrightarrow", "|->":"\\mapsto",
  "+-":"\\pm", "-+":"\\mp", "**":"\\cdot", "*":"\\cdot", "xx":"\\times", "-:":"\\div", "//":"/",
  oo:"\\infty", prop:"\\propto", "in":"\\in", notin:"\\notin",
  sum:"\\sum", prod:"\\prod", int:"\\int", oint:"\\oint", iint:"\\iint", iiint:"\\iiint",
  dx:"\\,dx", dy:"\\,dy", dz:"\\,dz", dt:"\\,dt", ds:"\\,ds", dr:"\\,dr",
  del:"\\partial", partial:"\\partial", grad:"\\nabla", nabla:"\\nabla",
  cdots:"\\cdots", "...":"\\ldots", vdots:"\\vdots", ddots:"\\ddots",
  deg:"^\\circ", hbar:"\\hbar", ell:"\\ell",
  therefore:"\\therefore", because:"\\because", angle:"\\angle", triangle:"\\triangle",
  ll:"\\ll", gg:"\\gg", sim:"\\sim", simeq:"\\simeq", cong:"\\cong", propto:"\\propto",
  subset:"\\subset", subseteq:"\\subseteq", supset:"\\supset", cup:"\\cup", cap:"\\cap",
  emptyset:"\\emptyset", forall:"\\forall", exists:"\\exists", nexists:"\\nexists",
  perp:"\\perp", parallel:"\\parallel", otimes:"\\otimes", oplus:"\\oplus", odot:"\\odot",
  circ:"\\circ", star:"\\star", dagger:"\\dagger", bullet:"\\bullet",
  Re:"\\Re", Im:"\\Im", aleph:"\\aleph", nothing:"\\varnothing",
  leftarrow:"\\leftarrow", uparrow:"\\uparrow", downarrow:"\\downarrow", updownarrow:"\\updownarrow",
  Leftarrow:"\\Leftarrow", Leftrightarrow:"\\Leftrightarrow", longrightarrow:"\\longrightarrow",
  rightleftharpoons:"\\rightleftharpoons", nearrow:"\\nearrow", searrow:"\\searrow",
  ohm:"\\Omega", degC:"^\\circ\\mathrm{C}", degK:"\\,\\mathrm{K}", percent:"\\%",
  langle:"\\langle", rangle:"\\rangle", prime:"'"
};
["sin","cos","tan","sec","csc","cot","arcsin","arccos","arctan","sinh","cosh","tanh",
 "exp","log","ln","lim","max","min","det","gcd","dim"].forEach(f=>CONST[f]="\\"+f);

const UNARY = {
  sqrt:a=>`\\sqrt{${a}}`, abs:a=>`\\left|${a}\\right|`, norm:a=>`\\left\\|${a}\\right\\|`,
  floor:a=>`\\left\\lfloor ${a}\\right\\rfloor`, ceil:a=>`\\left\\lceil ${a}\\right\\rceil`,
  vec:a=>`\\vec{${a}}`, hat:a=>`\\hat{${a}}`, bar:a=>`\\overline{${a}}`, ul:a=>`\\underline{${a}}`,
  dot:a=>`\\dot{${a}}`, ddot:a=>`\\ddot{${a}}`, text:a=>`\\text{${a}}`,
  bb:a=>`\\mathbf{${a}}`, rm:a=>`\\mathrm{${a}}`
};
const BINARY = {
  frac:(a,b)=>`\\frac{${a}}{${b}}`, root:(a,b)=>`\\sqrt[${a}]{${b}}`, stackrel:(a,b)=>`\\stackrel{${a}}{${b}}`,
  dd:(f,x)=>`\\frac{d${f}}{d${x}}`, dd2:(f,x)=>`\\frac{d^{2}${f}}{d${x}^{2}}`, dd3:(f,x)=>`\\frac{d^{3}${f}}{d${x}^{3}}`,
  pd:(f,x)=>`\\frac{\\partial ${f}}{\\partial ${x}}`,
  pd2:(f,x)=>`\\frac{\\partial^{2}${f}}{\\partial ${x}^{2}}`,
  pd3:(f,x)=>`\\frac{\\partial^{3}${f}}{\\partial ${x}^{3}}`
};
const OPEN={"(":"(","[":"[","{":"","{:":"."}, CLOSE={")":")","]":"]","}":"",":}":"."};
const KEYS=[...Object.keys(CONST),...Object.keys(UNARY),...Object.keys(BINARY),"{:",":}"]
  .sort((a,b)=>b.length-a.length);

/* Symbol names with no existing bareword key in CONST — only consulted for an
   explicit backslash-prefixed command (see lex()), so adding them here never
   changes how a bare, unmarked word like "to" or "pm" is read elsewhere. */
const BACKSLASH_ALIASES = {
  cdot:"\\cdot", mum:"\\mu\\mathrm{m}", approx:"\\approx", leq:"\\le", geq:"\\ge",
  neq:"\\neq", times:"\\times", pm:"\\pm", to:"\\to", infty:"\\infty"
};

function lex(s){
  const t=[]; let i=0, sp=false;
  const push=tok=>{ tok.sp=sp; sp=false; t.push(tok); };
  while(i<s.length){
    const c=s[i];
    if(/\s/.test(c)){ i++; sp=true; continue; }
    if(c==='"'){ const j=s.indexOf('"',i+1); const b=j<0?s.slice(i+1):s.slice(i+1,j);
      push({k:"const",v:`\\text{${b}}`}); i=j<0?s.length:j+1; continue; }
    if(/[0-9]/.test(c)){ const m=/^\d+(\.\d+)?/.exec(s.slice(i)); push({k:"const",v:m[0]}); i+=m[0].length; continue; }
    if(c==="\\"){
      const m=/^\\([A-Za-z]+)/.exec(s.slice(i));
      if(m){
        const full=m[1]; let name=full, found=null;
        while(name.length && !found){
          if(UNARY[name]) found={k:"unary",v:name};
          else if(BINARY[name]) found={k:"binary",v:name};
          else if(CONST[name]) found={k:"const",v:CONST[name]};
          else if(BACKSLASH_ALIASES[name]) found={k:"const",v:BACKSLASH_ALIASES[name]};
          else name=name.slice(0,-1);
        }
        if(found){ push(found); i+=1+name.length; }
        else { push({k:"const",v:full}); i+=1+full.length; }
        continue;
      }
      i++; continue;
    }
    let hit=null;
    for(const key of KEYS){ if(s.startsWith(key,i)){
      if(/^[A-Za-z]+$/.test(key)&&/[A-Za-z]/.test(s[i+key.length]||"")) continue;
      hit=key; break; } }
    if(hit){
      if(UNARY[hit]) push({k:"unary",v:hit});
      else if(BINARY[hit]) push({k:"binary",v:hit});
      else if(hit==="{:"||hit===":}") push({k:hit==="{:"?"open":"close",v:hit});
      else push({k:"const",v:CONST[hit]});
      i+=hit.length; continue;
    }
    if(OPEN[c]){ push({k:"open",v:c}); i++; continue; }
    if(CLOSE[c]){ push({k:"close",v:c}); i++; continue; }
    if(c==="^"||c==="_"||c==="/"){ push({k:c}); i++; continue; }
    if(/[A-Za-z]/.test(c)){ const m=/^[A-Za-z]+/.exec(s.slice(i)); push({k:"const",v:m[0]}); i+=m[0].length; continue; }
    push({k:"const",v:({"%":"\\%","&":"\\&","#":"\\#","$":"\\$"})[c]||c}); i++;
  }
  return t;
}

function toLatex(src){
  const t=lex(src); let p=0; const notes=[];
  const peek=()=>t[p], next=()=>t[p++];
  const warn=m=>{ if(notes.indexOf(m)<0) notes.push(m); };

  /* an argument to a two-part operator: never swallow a bare operator */
  function arg(op,hint){
    const tk=peek();
    if(!tk||tk.k==="/"||tk.k==="^"||tk.k==="_"||tk.k==="close"){
      warn(`${op} takes two bracketed parts — write ${hint}`);
      return {tex:"\\square",bare:"\\square"};
    }
    return simple();
  }

  function simple(noApply){
    const tok=peek();
    if(!tok||tok.k==="close") return {tex:"",bare:""};
    if(tok.k==="open"){
      next(); const inner=expr(); const c=peek();
      const closer=(c&&c.k==="close")?(next(),CLOSE[c.v]):(tok.v==="("?")":tok.v==="["?"]":"");
      const opener=OPEN[tok.v];
      const tex=opener||closer?`\\left${opener||"."}${inner}\\right${closer||"."}`:inner;
      return {tex,bare:inner};
    }
    if(tok.k==="unary"){
      next();
      if(!peek()||peek().k==="close"||peek().k==="/"||peek().k==="^"||peek().k==="_")
        warn(`${tok.v} needs something after it, like ${tok.v}(x)`);
      const a=simple(); const s=UNARY[tok.v](a.bare||"\\square"); return {tex:s,bare:s};
    }
    if(tok.k==="binary"){
      next();
      const hint = (tok.v==="dd"||tok.v==="pd") ? `${tok.v}(psi)(x)` : `${tok.v}(a)(b)`;
      if(!peek()||peek().k!=="open") warn(`${tok.v} takes two bracketed parts — write ${hint}`);
      const a=arg(tok.v,hint), b=arg(tok.v,hint);
      const s=BINARY[tok.v](a.bare||"\\square",b.bare||"\\square"); return {tex:s,bare:s};
    }
    if(tok.k==="const"){
      next();
      const nx=peek();
      /* function application binds tighter than /, but only with no space:
         f(x)/x is a function, W/L (a+b) is a product */
      if(!noApply && /^(\\[a-zA-Z]+|[A-Za-z]+)$/.test(tok.v) && nx && nx.k==="open" && nx.v==="(" && !nx.sp){
        const a=simple(); const s=tok.v+a.tex; return {tex:s,bare:s};
      }
      return {tex:tok.v,bare:tok.v};
    }
    next(); return {tex:tok.k,bare:tok.k};
  }

  /* a sub/superscript argument: signs are absorbed, * reads as a star,
     and a superscript may carry its own subscript (int_0^W_B) */
  function scriptArg(isSup){
    const tk=peek();
    let s;
    if(tk&&tk.k==="const"&&(tk.v==="-"||tk.v==="+")){
      next(); const a=simple(true); s={tex:tk.v+a.tex,bare:tk.v+(a.bare||"")};
    } else {
      s=simple(true);
      if(s.bare==="\\cdot") s={tex:"*",bare:"*"};
    }
    if(isSup && peek() && peek().k==="_"){
      next(); const sub=simple(true);
      const j=`${s.bare}_{${sub.bare||""}}`; s={tex:j,bare:j};
    }
    return s;
  }

  function scripted(){
    const base=simple(); let out=base.tex, has=false;
    if(peek()&&peek().k==="_"){ next(); const s=scriptArg(false); out+=`_{${s.bare||""}}`; has=true; }
    if(peek()&&peek().k==="^"){ next(); const s=scriptArg(true);  out+=`^{${s.bare||""}}`; has=true; }
    return {tex:out, bare: has?out:base.bare};
  }

  /* a differential carries a thin space; it is not wanted inside a fraction */
  const tidy=x=>String(x||"").replace(/^\\,/,"");
  function term(){
    let a=scripted();
    while(peek()&&peek().k==="/"){ next(); const b=scripted();
      const s=`\\frac{${tidy(a.bare)}}{${tidy(b.bare)}}`; a={tex:s,bare:s}; }
    return a;
  }
  function expr(){ const parts=[]; while(peek()&&peek().k!=="close") parts.push(term().tex); return parts.join(" "); }

  const out=expr(); toLatex.notes=notes; return out;
}

/* ---------- text + math segmentation ---------- */
const MATHY=/[\^_=\/*<>+|]|\\|\b(sqrt|root|frac|int|iint|oint|sum|prod|lim|ln|log|exp|vec|hat|bar|abs|dd\d?|pd\d?|oo|alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|omicron|pi|varpi|rho|varrho|sigma|varsigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)\b/;
const IS_MATH=s=>MATHY.test(s)||/^\S{1,14}$/.test(s.trim());
const LOOKS_LIKE_EQN=s=>
  s.length>1 && s.length<160 && !/[.!?:]$/.test(s) && s.split(/\s+/).length<25 &&
  (/[\^_]/.test(s) || /\\[A-Za-z]/.test(s) || /\b(sqrt|int|sum|prod|frac|root|dd\d?|pd\d?)\b/.test(s) ||
   (/=/.test(s) && !/\s(is|are|the|and|that|which|where|when|because)\s/i.test(s)));
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;");

/* v3.9: robust mixed prose/math conversion. The same semiconductor-aware
   conversion used by the Assessment Player now runs inside EE Canvas itself. */
function mbReplaceBalancedFunctionCalls(value,name,makeReplacement){
  let s=String(value||""),guard=0;
  const re=new RegExp(`\\b${name}\\s*\\(`,"ig");
  while(guard++<100){
    const matches=[...s.matchAll(re)];if(!matches.length)break;
    let changed=false;
    for(let k=matches.length-1;k>=0;k--){
      const match=matches[k],open=match.index+match[0].lastIndexOf("(");let depth=0,close=-1;
      for(let i=open;i<s.length;i++){
        if(s[i]==="(")depth++;
        else if(s[i]===")"&&--depth===0){close=i;break}
      }
      if(close<0)continue;
      s=s.slice(0,match.index)+makeReplacement(s.slice(open+1,close))+s.slice(close+1);changed=true;break;
    }
    if(!changed)break;
  }
  return s;
}
function mbLatexSubscriptPart(value){
  const part=String(value||"");
  if(/^\d+$/.test(part)||part.length===1)return part;
  return `\\mathrm{${part}}`;
}
function mbConvertUnderscoreToken(token){
  const source=String(token||""),slash=source.startsWith("\\")?"\\":"",body=slash?source.slice(1):source;
  const parts=body.split("_"),base=parts.shift()||"";
  if(!parts.length)return source;
  return `${slash}${base}_{${parts.map(mbLatexSubscriptPart).join(",")}}`;
}
function mbPlainMathToLatex(value){
  let s=String(value||"").trim();
  const protectedUnits=[];
  const stashUnit=latex=>`\uE210${protectedUnits.push(latex)-1}\uE211`;
  const superscriptDigits={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁻":"-","⁺":"+"};
  function normalizeSuperscript(value){return String(value||"").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g,ch=>superscriptDigits[ch]||ch)}
  function unitPartLatex(value){
    let part=String(value||"").trim().replace(/μ/g,"µ");
    let exponent="";
    const ascii=part.match(/(?:\^|\*\*)\s*\{?([+\-]?\d+)\}?\s*$/);
    if(ascii){exponent=ascii[1];part=part.slice(0,ascii.index).trim()}
    else{
      const uni=part.match(/([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*$/);
      if(uni){exponent=normalizeSuperscript(uni[1]);part=part.slice(0,uni.index).trim()}
    }
    const low=part.toLowerCase();
    let base;
    if(low==="µm"||low==="um")base="\\mu\\mathrm{m}";
    else if(low==="µf"||low==="uf")base="\\mu\\mathrm{F}";
    else if(low==="µa"||low==="ua")base="\\mu\\mathrm{A}";
    else base=`\\mathrm{${part}}`;
    return exponent?`${base}^{${exponent}}`:base;
  }
  function unitLatex(value){return String(value||"").split(/\s*\/\s*/).map(unitPartLatex).join("/")}

  /* Protect complete unit tokens before converting Greek letters. This keeps
     µm from becoming the invalid TeX command \\mum and safely supports
     compound units such as kV/cm and F/cm^2. */
  const unitAtom="(?:µm|μm|um|nm|mm|cm|km|m|µF|μF|uF|pF|nF|mF|F|kV|mV|V|mA|µA|μA|uA|A|C|K|Hz|eV|s)";
  const unitPower="(?:\\s*(?:\\^|\\*\\*)\\s*\\{?[+\\-]?\\d+\\}?|[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?";
  const unitRe=new RegExp("(^|[^A-Za-z_\\\\])("+unitAtom+unitPower+"(?:\\s*\\/\\s*"+unitAtom+unitPower+")?)(?=$|[^A-Za-z0-9_])","g");
  s=s.replace(unitRe,(m,prefix,unit)=>prefix+stashUnit(unitLatex(unit)));

  s=s.replace(/[−–—]/g,"-").replace(/×/g,"\\times ").replace(/·/g,"\\cdot ").replace(/÷/g,"\\div ")
    .replace(/≈/g,"\\approx ").replace(/≤/g,"\\le ").replace(/≥/g,"\\ge ").replace(/≠/g,"\\ne ")
    .replace(/⇒/g,"\\Rightarrow ").replace(/→/g,"\\to ").replace(/↔/g,"\\leftrightarrow ");
  s=s.replace(/\b(\d+(?:\.\d+)?)e([+\-]?\d+)\b/gi,"$1\\times 10^{$2}");
  const greek={ε:"\\varepsilon",ϵ:"\\epsilon",µ:"\\mu",μ:"\\mu",φ:"\\phi",ϕ:"\\varphi",ψ:"\\psi",Φ:"\\Phi",Ψ:"\\Psi",θ:"\\theta",Θ:"\\Theta",λ:"\\lambda",Λ:"\\Lambda",σ:"\\sigma",Σ:"\\Sigma",ρ:"\\rho",π:"\\pi",Δ:"\\Delta",δ:"\\delta",ω:"\\omega",Ω:"\\Omega",α:"\\alpha",β:"\\beta",γ:"\\gamma",Γ:"\\Gamma"};
  const greekWords={Phi:"\\Phi",phi:"\\phi",epsilon:"\\varepsilon",varepsilon:"\\varepsilon",eps:"\\varepsilon",mu:"\\mu",psi:"\\psi",theta:"\\theta",lambda:"\\lambda",sigma:"\\sigma",rho:"\\rho",pi:"\\pi",Delta:"\\Delta",delta:"\\delta",omega:"\\omega",Omega:"\\Omega",alpha:"\\alpha",beta:"\\beta",gamma:"\\gamma",Gamma:"\\Gamma"};
  s=s.replace(/[εϵµμφϕψΦΨθΘλΛσΣρπΔδωΩαβγΓ]/g,ch=>greek[ch]||ch);
  s=s.replace(/(^|[^\\A-Za-z])(Phi|phi|epsilon|varepsilon|eps|mu|psi|theta|lambda|sigma|rho|pi|Delta|delta|omega|Omega|alpha|beta|gamma|Gamma)(?=_|\b)/g,(m,prefix,name)=>prefix+(greekWords[name]||name));
  s=mbReplaceBalancedFunctionCalls(s,"sqrt",inner=>`\\sqrt{${inner}}`);
  s=s.replace(/\bln\s*\(/gi,"\\ln\\!(").replace(/\blog\s*\(/gi,"\\log\\!(").replace(/\bexp\s*\(/gi,"\\exp\\!(");
  s=s.replace(/\*/g,"\\cdot ");
  s=s.replace(/(?:\\[A-Za-z]+|[A-Za-z]+)(?:_[A-Za-z0-9]+)+/g,mbConvertUnderscoreToken);
  s=s.replace(/\^(?!\{)([+\-]?\d+|[A-Za-z]+)/g,"^{$1}");
  s=s.replace(/\s+/g," ").trim();
  protectedUnits.forEach((unit,i)=>{s=s.split(`\uE210${i}\uE211`).join(unit)});
  return s;
}
const MB_AUTO_MATH_FUNCTIONS=new Set(["sqrt","ln","log","exp","sin","cos","tan","sinh","cosh","tanh"]);
const MB_AUTO_MATH_GREEK_WORDS=new Set(["phi","epsilon","varepsilon","eps","mu","psi","theta","lambda","sigma","rho","pi","delta","omega","alpha","beta","gamma"]);
const MB_AUTO_MATH_UNITS=new Set(["k","v","mv","kv","a","ma","ua","µa","μa","f","mf","uf","µf","μf","nf","pf","c","s","m","km","cm","mm","nm","um","µm","μm","ev","hz"]);
const MB_AUTO_MATH_COMPACT_VARS=new Set(["kt","vbi","vth","vt","vfb","cox","qsd","qsdmax","na","nd","ni","tox","ef","ec","ev","efi","emax","wmax"]);
function mbIsMathWordStart(ch){return /[A-Za-zΑ-Ωα-ωεϵµμΦφϕψΨ\\]/.test(ch||"")}
function mbReadMathWord(text,start){
  let i=start;if(text[i]==="\\")i++;
  while(i<text.length&&/[A-Za-z0-9_Α-Ωα-ωεϵµμΦφϕψΨ]/.test(text[i]))i++;
  return{text:text.slice(start,i),end:i};
}
function mbIsAutoMathIdentifier(token){
  const raw=String(token||"").replace(/^\\/,"");if(!raw)return false;
  const low=raw.toLowerCase();
  if(raw.includes("_"))return true;
  if(raw.length===1)return true;
  if(MB_AUTO_MATH_FUNCTIONS.has(low)||MB_AUTO_MATH_GREEK_WORDS.has(low)||MB_AUTO_MATH_UNITS.has(low)||MB_AUTO_MATH_COMPACT_VARS.has(low))return true;
  if(/^[A-Z]{2,4}$/.test(raw))return true;
  return false;
}
function mbFindEquationEnd(text,start){
  let i=start,depth=0,seenValue=false;
  while(i<text.length){
    const ch=text[i];
    if(ch==="\n"||ch==="\r"||ch===";"||ch===":")return i;
    if(/\s/.test(ch)){
      const ws=i;while(i<text.length&&/\s/.test(text[i])&&text[i]!=="\n"&&text[i]!=="\r")i++;
      if(i>=text.length)return text.length;
      if(depth===0&&mbIsMathWordStart(text[i])){
        const w=mbReadMathWord(text,i);
        if(!mbIsAutoMathIdentifier(w.text))return ws;
      }
      continue;
    }
    if(ch==="("||ch==="["||ch==="{"){depth++;i++;continue}
    if(ch===")"||ch==="]"||ch==="}"){
      if(depth===0)return i;
      depth--;i++;continue;
    }
    if(ch===","&&depth===0)return i;
    if(ch==="."&&!(i>0&&/\d/.test(text[i-1])&&/\d/.test(text[i+1]||"")))return i;
    if(/[+\-*\/^=<>≤≥≠≈±×·⇒→↔]/.test(ch)||/[⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(ch)){i++;continue}
    if(ch==="%"){i++;seenValue=true;continue}
    if(/\d/.test(ch)){
      let j=i+1;
      while(j<text.length&&/\d/.test(text[j]))j++;
      if(text[j]==="."&&/\d/.test(text[j+1]||"")){j++;while(j<text.length&&/\d/.test(text[j]))j++}
      if(/[eE]/.test(text[j]||"")&&/[+\-\d]/.test(text[j+1]||"")){j++;if(/[+\-]/.test(text[j]))j++;while(j<text.length&&/\d/.test(text[j]))j++}
      i=j;seenValue=true;continue;
    }
    if(mbIsMathWordStart(ch)){
      const w=mbReadMathWord(text,i);
      if(!mbIsAutoMathIdentifier(w.text))return i;
      i=w.end;seenValue=true;continue;
    }
    return i;
  }
  return seenValue?i:start;
}
function mbFindEquationStart(text,end){
  let i=end-1,depth=0,candidate=end,seenValue=false;
  while(i>=0){
    const ch=text[i];
    if(ch==="\n"||ch==="\r"||ch===";"||ch===":")return candidate;
    if(/\s/.test(ch)){i--;continue}
    if(ch===")"||ch==="]"||ch==="}"){depth++;candidate=i;i--;continue}
    if(ch==="("||ch==="["||ch==="{"){
      if(depth===0)return candidate;
      depth--;candidate=i;i--;continue;
    }
    if(depth===0&&(ch===","||ch==="."))return candidate;
    if(/[+\-*\/^=<>≤≥≠≈±×·⇒→↔]/.test(ch)||/[⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(ch)){candidate=i;i--;continue}
    if(/\d/.test(ch)){
      let j=i-1;while(j>=0&&/[0-9.eE+\-]/.test(text[j]))j--;
      candidate=j+1;i=j;seenValue=true;continue;
    }
    if(/[A-Za-z0-9_Α-Ωα-ωεϵµμΦφϕψΨ\\]/.test(ch)){
      let j=i-1;while(j>=0&&/[A-Za-z0-9_Α-Ωα-ωεϵµμΦφϕψΨ\\]/.test(text[j]))j--;
      const token=text.slice(j+1,i+1);
      if(!mbIsAutoMathIdentifier(token))return candidate;
      candidate=j+1;i=j;seenValue=true;continue;
    }
    return candidate;
  }
  return seenValue?candidate:end;
}
function mbStashDetectedRelations(text,stash){
  let out="",last=0,search=0,guard=0;
  while(search<text.length&&guard++<100){
    const tail=text.slice(search),m=tail.match(/≈|≤|≥|≠|=/);if(!m)break;
    const opIndex=search+m.index,op=m[0];
    if(op==="="&&/[<>=!]/.test(text[opIndex-1]||"")){search=opIndex+1;continue}
    const rawStart=mbFindEquationStart(text,opIndex),start=Math.max(last,rawStart);
    const end=mbFindEquationEnd(text,opIndex+op.length),raw=text.slice(start,end).trim();
    const ids=raw.match(/\\?[A-Za-zΑ-Ωα-ωεϵµμΦφϕψΨ][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*/g)||[];
    if(!raw||end<=opIndex+op.length||raw.length>420||!ids.some(mbIsAutoMathIdentifier)){search=opIndex+op.length;continue}
    out+=text.slice(last,start)+stash(mbPlainMathToLatex(raw));last=end;search=end;
  }
  return out+text.slice(last);
}
function mbStashFunctionExpressions(text,stash){
  const re=/\b(?:sqrt|ln|log|exp|sin|cos|tan|sinh|cosh|tanh)\s*\(/ig;
  let out="",last=0,guard=0;
  while(guard++<100){
    re.lastIndex=last;const m=re.exec(text);if(!m)break;
    const open=m.index+m[0].lastIndexOf("(");let depth=0,close=-1;
    for(let i=open;i<text.length;i++){if(text[i]==="(")depth++;else if(text[i]===")"&&--depth===0){close=i;break}}
    if(close<0)break;
    const raw=text.slice(m.index,close+1),inner=text.slice(open+1,close);
    const ids=inner.match(/\\?[A-Za-zΑ-Ωα-ωεϵµμΦφϕψΨ][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*/g)||[];
    if(!ids.some(mbIsAutoMathIdentifier)&&!/\d|[+\-*\/^]/.test(inner)){last=close+1;continue}
    out+=text.slice(last,m.index)+stash(mbPlainMathToLatex(raw));last=close+1;
  }
  return out+text.slice(last);
}
function mbStashCompactRatios(text,stash){
  const token="(?:\\\\?[A-Za-zΑ-Ωα-ωεϵµμΦφϕψΨ][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+|[A-Za-zΑ-Ωα-ωεϵµμΦφϕψΨ])";
  const re=new RegExp("(^|[^A-Za-z0-9_\\\\])("+token+"\\s*\\/\\s*"+token+")(?=$|[^A-Za-z0-9_])","g");
  return text.replace(re,(m,prefix,ratio)=>{
    const parts=ratio.split(/\s*\/\s*/);
    return prefix+stash(`\\frac{${mbPlainMathToLatex(parts[0])}}{${mbPlainMathToLatex(parts[1])}}`);
  });
}
function mbStashStandaloneQuantities(text,stash){
  const atom="(?:µm|μm|um|nm|mm|cm|km|m|µF|μF|uF|pF|nF|mF|F|kV|mV|V|mA|µA|μA|uA|A|C|K|Hz|eV|s)";
  const power="(?:\\s*(?:\\^|\\*\\*)\\s*\\{?[+\\-]?\\d+\\}?|[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?";
  const unit=atom+power+"(?:\\s*\\/\\s*"+atom+power+")?";
  const sci=new RegExp("(^|[^A-Za-z0-9_.])(-?\\d+(?:\\.\\d+)?(?:e[+\\-]?\\d+|\\s*(?:×|\\*)\\s*10\\s*\\^\\s*[+\\-]?\\d+)(?:\\s*"+unit+")?)","gi");
  text=text.replace(sci,(m,prefix,q)=>prefix+stash(mbPlainMathToLatex(q)));
  const powered=new RegExp("(^|[^A-Za-z0-9_.])(-?\\d+(?:\\.\\d+)?\\s*\\^\\s*[+\\-]?\\d+(?:\\s*"+unit+")?)(?=$|[^A-Za-z0-9_])","g");
  text=text.replace(powered,(m,prefix,q)=>prefix+stash(mbPlainMathToLatex(q)));
  const measured=new RegExp("(^|[^A-Za-z0-9_.])(-?\\d+(?:\\.\\d+)?\\s*"+unit+")(?=$|[^A-Za-z0-9_])","g");
  return text.replace(measured,(m,prefix,q)=>prefix+stash(mbPlainMathToLatex(q)));
}
function mbNormalizeExistingMathBody(value){
  let s=String(value??"");
  const missing={varepsilon:"\\varepsilon",epsilon:"\\varepsilon",eps:"\\varepsilon",Phi:"\\Phi",phi:"\\phi",mu:"\\mu",psi:"\\psi",theta:"\\theta",lambda:"\\lambda",sigma:"\\sigma",rho:"\\rho",pi:"\\pi",Delta:"\\Delta",delta:"\\delta",omega:"\\omega",Omega:"\\Omega",alpha:"\\alpha",beta:"\\beta",gamma:"\\gamma",Gamma:"\\Gamma"};
  s=s.replace(/\\mum\b/g,"\\mu\\mathrm{m}")
    .replace(/\\mu\s*m\b/g,"\\mu\\mathrm{m}")
    .replace(/(?:µ|μ)\s*m\b/g,"\\mu\\mathrm{m}")
    .replace(/⇒/g,"\\Rightarrow ").replace(/→/g,"\\to ").replace(/↔/g,"\\leftrightarrow ");
  s=s.replace(/(^|[^\\A-Za-z])(varepsilon|epsilon|eps|Phi|phi|mu|psi|theta|lambda|sigma|rho|pi|Delta|delta|omega|Omega|alpha|beta|gamma|Gamma)(?=_|\b)/g,(m,prefix,name)=>prefix+(missing[name]||name));
  s=s.replace(/(^|[^\\A-Za-z])(times|cdot|div|pm|sqrt|ln|log|exp)(?=\b|\s*\{)/g,(m,prefix,name)=>prefix+"\\"+name);
  s=s.replace(/(?:\\[A-Za-z]+|[A-Za-z]+)(?:_[A-Za-z0-9]+)+/g,mbConvertUnderscoreToken);
  s=s.replace(/\^(?!\{)([+\-]?\d+|[A-Za-z]+)/g,"^{$1}");
  return s;
}
function mbAutoMathSegments(value){
  let text=String(value??""),pieces=[];
  const stash=body=>{const token=`\uE100${pieces.length}\uE101`;pieces.push(body);return token};
  text=mbStashDetectedRelations(text,stash);
  text=mbStashFunctionExpressions(text,stash);
  text=mbStashCompactRatios(text,stash);
  text=text.replace(/(^|[^A-Za-z0-9_])([+\-]?(?:\\?[A-Za-z]+|[Α-Ωα-ωεϵµμΦφϕψΨ])(?:_[A-Za-z0-9]+)+(?:\^[+\-]?[A-Za-z0-9]+)?)(?=$|[^A-Za-z0-9_])/g,(m,prefix,symbol)=>prefix+stash(mbPlainMathToLatex(symbol)));
  text=mbStashStandaloneQuantities(text,stash);
  text=text.replace(/(^|[\s(])W(?=$|[\s,.;:)])/g,(m,prefix)=>prefix+stash("W"));
  if(!pieces.length)return[{t:"text",body:String(value??"")}];
  const out=[];let last=0,re=/\uE100(\d+)\uE101/g,m;
  while((m=re.exec(text))){
    if(m.index>last)out.push({t:"text",body:text.slice(last,m.index)});
    out.push({t:"tex",body:pieces[Number(m[1])]||"",auto:true});last=m.index+m[0].length;
  }
  if(last<text.length)out.push({t:"text",body:text.slice(last)});
  return out;
}

function segment(text,opt){
  const pattern = opt.quotes
    ? /\$\$([\s\S]*?)\$\$|\$([^$\n]*)\$|`([^`\n]*)`|'([^'\n]*)'/g
    : /\$\$([\s\S]*?)\$\$|\$([^$\n]*)\$|`([^`\n]*)`()/g;

  const matches=[];
  const scan=new RegExp(pattern.source,pattern.flags);
  let m;
  while((m=scan.exec(text))){
    const [full,disp,inl,tick,quote]=m;
    if(quote!==undefined&&quote!==""&&!IS_MATH(quote)) continue;
    matches.push({index:m.index,full,disp,inl,tick,quote});
  }

  const explicitLines=new Set();
  const lineAt=index=>{let line=0;for(let i=0;i<index;i++)if(text[i]==="\n")line++;return line};
  matches.forEach(x=>{const first=lineAt(x.index),last=lineAt(x.index+x.full.length);for(let line=first;line<=last;line++)explicitLines.add(line)});

  const segs=[];let last=0;
  matches.forEach(x=>{
    push(text.slice(last,x.index),last);
    if(x.disp!==undefined)segs.push({t:"tex",body:mbNormalizeExistingMathBody(x.disp),display:true});
    else if(x.inl!==undefined)segs.push({t:"tex",body:mbNormalizeExistingMathBody(x.inl)});
    else segs.push({t:"ascii",body:x.tick!==undefined?x.tick:x.quote});
    last=x.index+x.full.length;
  });
  push(text.slice(last),last);
  return segs;

  function push(chunk,absoluteStart){
    if(!chunk)return;
    let offset=0;
    chunk.split(/(\n)/).forEach(part=>{
      if(part==="\n"){segs.push({t:"text",body:part});offset+=part.length;return}
      const s=part.trim(),line=lineAt(absoluteStart+offset),allowAuto=!explicitLines.has(line);
      if(opt.autodetect&&allowAuto&&s){
        const mixed=mbAutoMathSegments(part);
        if(mixed.some(x=>x.t!=="text")){segs.push(...mixed);offset+=part.length;return}
        if(LOOKS_LIKE_EQN(s)){segs.push({t:"ascii",body:s,auto:true});offset+=part.length;return}
      }
      segs.push({t:"text",body:part});offset+=part.length;
    });
  }
}
function toLatexDoc(text,opt){
  return segment(text,opt).map(s=>
    s.t==="text"?s.body:s.t==="ascii"?`\\(${toLatex(s.body)}\\)`:
    s.display?`\\[${s.body}\\]`:`\\(${s.body}\\)`).join("");
}
function segHtml(s){
  return s.t==="text"?esc(s.body):
    s.t==="ascii"?`<span class="${s.auto?"mb-auto":""}"${s.auto?' title="Read as math — wrap it in backticks to be explicit"':""}>\\(${toLatex(s.body)}\\)</span>`:
    s.display?`\\[${s.body}\\]`:`<span class="${s.auto?"mb-auto":""}">\\(${s.body}\\)</span>`;
}
function segKey(s){return s.t+"\u0001"+(s.display?1:0)+(s.auto?1:0)+"\u0001"+s.body}
function toHtml(text,opt){return segment(text,opt).map(segHtml).join("")}

/* ---------- toolbar and builders ---------- */
const PALETTE=[
  ["x^2","^2","Exponent — inserts ^2 and selects the exponent"],
  ["x_i","_i","Subscript — inserts _i and selects the subscript"],
  ["a/b","()/()","Fraction — type the numerator, then press Tab for the denominator"],
  ["sqrt( )","sqrt()","Square root — the caret starts inside the parentheses"],
  ["oo","oo","Infinity"],
  ["alpha","alpha","Greek alpha"],["beta","beta","Greek beta"],["gamma","gamma","Greek gamma"],
  ["theta","theta","Greek theta"],["lambda","lambda","Greek lambda"],["mu","mu","Greek mu"],
  ["rho","rho","Greek rho"],["sigma","sigma","Greek sigma"],["phi","phi","Greek phi"],
  ["psi","psi","Greek psi"],["omega","omega","Greek omega"],["Delta","Delta","Greek capital Delta"],
  ["partial","del","Partial-derivative symbol"],["<=","<=","Less than or equal to"],
  ["->","->","Right arrow"],["vec(v)","vec(v)","Vector — v is selected for replacement"],
  ["math","__MATH__","Insert an empty math span using the selected wrapper"]
];

/* symbol picker: [glyph, shorthand, search words] */
const SYMBOLS={
  "Greek":[
    ["α","alpha","alpha a"],["β","beta","beta b"],["γ","gamma","gamma g"],["δ","delta","delta d"],
    ["ε","epsilon","epsilon permittivity e"],["ζ","zeta","zeta"],["η","eta","eta efficiency"],
    ["θ","theta","theta angle"],["ι","iota","iota"],["κ","kappa","kappa"],["λ","lambda","lambda wavelength"],
    ["μ","mu","mu mobility micro"],["ν","nu","nu frequency"],["ξ","xi","xi"],["ο","omicron","omicron o"],["π","pi","pi"],
    ["ρ","rho","rho density resistivity charge"],["σ","sigma","sigma conductivity"],["τ","tau","tau lifetime"],
    ["υ","upsilon","upsilon"],["φ","phi","phi potential"],["ϕ","varphi","varphi phi"],["χ","chi","chi affinity"],
    ["ψ","psi","psi wavefunction"],["ω","omega","omega frequency"],
    ["ϵ","varepsilon","epsilon variant"],["ϑ","vartheta","theta variant"],["ϖ","varpi","pi variant"],
    ["ϱ","varrho","rho variant"],["ς","varsigma","final sigma"],
    ["Γ","Gamma","Gamma"],["Δ","Delta","Delta change"],["Θ","Theta","Theta"],["Λ","Lambda","Lambda"],
    ["Ξ","Xi","Xi"],["Π","Pi","Pi"],["Σ","Sigma","Sigma"],["ϒ","Upsilon","Upsilon"],["Φ","Phi","Phi barrier work function"],
    ["Ψ","Psi","Psi"],["Ω","Omega","Omega ohm resistance"]
  ],
  "Relations":[
    ["=","=","equals"],["≠","!=","not equal neq"],["≈","~~","approx about"],["≃","simeq","simeq"],
    ["≅","cong","congruent"],["≡","==","equiv identical"],["≤","<=","less equal leq"],["≥",">=","greater equal geq"],
    ["≪","ll","much less"],["≫","gg","much greater"],["∼","sim","similar"],["∝","propto","proportional"],
    ["<","<","less"],[">",">","greater"],["⊥","perp","perpendicular orthogonal"],["∥","parallel","parallel"]
  ],
  "Operators":[
    ["+","+","plus"],["−","-","minus"],["±","+-","plus minus"],["∓","-+","minus plus"],
    ["×","xx","times cross"],["·","**","dot cdot product"],["÷","-:","divide"],["∘","circ","compose"],
    ["⊗","otimes","tensor"],["⊕","oplus","direct sum"],["⊙","odot","odot"],["⋆","star","star"],
    ["√","sqrt()","square root"],["∞","oo","infinity"],["%","percent","percent"],["′","prime","prime"]
  ],
  "Calculus":[
    ["∫","int","integral"],["∬","iint","double integral"],["∭","iiint","triple integral"],
    ["∮","oint","contour closed integral"],["∑","sum_()^()","sum sigma series"],["∏","prod_()^()","product"],
    ["∂","del","partial derivative"],["∇","grad","nabla gradient del"],
    ["dy/dx","dd()()","derivative ordinary"],["∂/∂x","pd()()","partial derivative"],
    ["d²/dx²","dd2()()","second derivative"],["∂²/∂x²","pd2()()","second partial laplacian"],
    ["lim","lim_(x->0)","limit"],["dx","dx","differential"],["ℏ","hbar","hbar planck"],["ℓ","ell","ell length"]
  ],
  "Arrows":[
    ["→","->","to right arrow yields"],["←","leftarrow","left arrow"],["↔","<->","both left right"],
    ["⇒","=>","implies"],["⇐","Leftarrow","implied by"],["⇔","Leftrightarrow","iff equivalent"],
    ["↑","uparrow","up increases"],["↓","downarrow","down decreases"],["↕","updownarrow","up down"],
    ["↦","|->","maps to"],["⟶","longrightarrow","long arrow"],["⇌","rightleftharpoons","equilibrium reaction"],
    ["↗","nearrow","increasing"],["↘","searrow","decreasing"]
  ],
  "Sets & logic":[
    ["∈","in","element member"],["∉","notin","not element"],["⊂","subset","subset"],["⊆","subseteq","subset equal"],
    ["⊃","supset","superset"],["∪","cup","union"],["∩","cap","intersection"],["∅","emptyset","empty null"],
    ["∀","forall","for all every"],["∃","exists","there exists"],["∄","nexists","not exists"],
    ["∴","therefore","therefore hence"],["∵","because","because since"],["∠","angle","angle"],
    ["△","triangle","triangle"],["ℜ","Re","real part"],["ℑ","Im","imaginary part"],["ℵ","aleph","aleph"]
  ],
  "Accents & fences":[
    ["v⃗","vec()","vector arrow"],["x̂","hat()","hat unit"],["x̄","bar()","bar average mean"],
    ["ẋ","dot()","dot time derivative"],["ẍ","ddot()","double dot acceleration"],["x̲","ul()","underline"],
    ["|x|","abs()","absolute magnitude"],["‖x‖","norm()","norm"],["⌊x⌋","floor()","floor"],["⌈x⌉","ceil()","ceiling"],
    ["⟨","langle","bra angle bracket"],["⟩","rangle","ket angle bracket"],
    ["(a)/(b)","()/()","fraction over divide"],["ⁿ√","root()()","nth root"],["text","\" \"","words text upright"]
  ],
  "Units & devices":[
    ["°","deg","degree"],["°C","degC","celsius temperature"],["K","degK","kelvin temperature"],
    ["Ω","ohm","ohm resistance"],["n_i","n_i","intrinsic carrier concentration"],["N_A","N_A","acceptor doping"],
    ["N_D","N_D","donor doping"],["E_g","E_g","band gap"],["E_F","E_F","fermi level"],["E_c","E_c","conduction band"],
    ["E_v","E_v","valence band"],["kT/q","(kT)/q","thermal voltage"],["μ_n","mu_n","electron mobility"],
    ["D_p","D_p","hole diffusion"],["τ_n","tau_n","electron lifetime"],["ε_s","epsilon_s","permittivity semiconductor"],
    ["V_bi","V_bi","built in potential"],["J_n","J_n","electron current density"],["Φ_B","Phi_B","barrier height"],
    ["cm⁻³","\" cm\"^-3","per cubic centimeter concentration units"]
  ]
};

const grp=s=>{s=(s||"").trim();return !s?"":(s.length>1?`(${s})`:s);};
const dvar=v=>{v=(v||"x").trim();return v.length>1?`d ${v}`:`d${v}`;};

/* solid-state formula catalogue: [section, blurb, [[shorthand, description], ...]] */
const FORMULAS=[
["Notation and constants","the pieces every other line is built from",[
  ["n_i","intrinsic carrier concentration"],
  ["N_A^-","ionized acceptor concentration"],
  ["N_D^+","ionized donor concentration"],
  ["(kT)/q","thermal voltage, about 0.0259 V at 300 K"],
  ["epsilon_s = epsilon_r epsilon_0","permittivity of the semiconductor"],
  ["n_0 p_0","equilibrium electron and hole concentrations"],
  ['N_A = 10^17 " cm"^-3',"a doping level with units"],
  ["E_c - E_v = E_g","band gap from the band edges"],
  ["Delta n = n - n_0","excess carrier concentration"]
]],
["Equilibrium statistics","occupancy, densities of states, mass action",[
  ["f(E) = 1/(1 + exp((E - E_F)/(kT)))","Fermi-Dirac occupancy"],
  ["f(E) ~~ exp(-(E - E_F)/(kT))","Boltzmann approximation"],
  ["n_0 = N_c exp(-(E_c - E_F)/(kT))","electrons from the conduction band edge"],
  ["p_0 = N_v exp(-(E_F - E_v)/(kT))","holes from the valence band edge"],
  ["n_0 p_0 = n_i^2","mass-action law"],
  ["n_i = sqrt(N_c N_v) exp(-E_g/(2 kT))","intrinsic concentration"],
  ["n_i^2 = N_c N_v exp(-E_g/(kT))","the squared form"],
  ["n_0 = n_i exp((E_F - E_i)/(kT))","referenced to the intrinsic level"],
  ["p_0 = n_i exp((E_i - E_F)/(kT))","holes referenced to E_i"],
  ["N_c = 2 ((2 pi m_n^* kT)/h^2)^(3/2)","effective density of states"],
  ["n_0 - p_0 + N_A^- - N_D^+ = 0","charge neutrality"],
  ["n_0 ~~ N_D","full ionization, n-type"],
  ["p_0 = n_i^2/N_D","minority holes in n-type material"]
]],
["Transport","drift, diffusion, mobility, conductivity",[
  ["J_n = q mu_n n E + q D_n dd(n)(x)","electron current density, drift plus diffusion"],
  ["J_p = q mu_p p E - q D_p dd(p)(x)","hole current density"],
  ["J = J_n + J_p","total current density"],
  ["sigma = q (mu_n n + mu_p p)","conductivity"],
  ["rho = 1/sigma","resistivity"],
  ["v_d = mu_n E","drift velocity"],
  ["D_n/mu_n = (kT)/q","Einstein relation"],
  ["mu = (q tau_c)/m^*","mobility from the scattering time"],
  ["1/mu = 1/mu_L + 1/mu_I","Matthiessen's rule"],
  ["R = rho L/A","resistance of a bar"],
  ["v_sat ~~ 10^7 \" cm/s\"","saturation velocity"]
]],
["Continuity and recombination","how carriers appear and disappear",[
  ["pd(n)(t) = 1/q pd(J_n)(x) + G_n - R_n","electron continuity equation"],
  ["pd(p)(t) = -1/q pd(J_p)(x) + G_p - R_p","hole continuity equation"],
  ["U = (Delta n)/tau_n","recombination rate through a lifetime"],
  ["L_n = sqrt(D_n tau_n)","electron diffusion length"],
  ["L_p = sqrt(D_p tau_p)","hole diffusion length"],
  ["Delta p(x) = Delta p(0) exp(-x/L_p)","decay of injected minority carriers"],
  ["pd2(Delta p)(x) = (Delta p)/L_p^2","steady-state diffusion equation"],
  ["U = (n p - n_i^2)/(tau_p (n + n_1) + tau_n (p + p_1))","Shockley-Read-Hall recombination"],
  ["R = B (n p - n_i^2)","radiative recombination"],
  ["R = C_n n (n p - n_i^2)","Auger recombination"]
]],
["Electrostatics","Poisson, field, potential",[
  ["pd2(psi)(x) = -rho/epsilon_s","Poisson's equation"],
  ["dd(E)(x) = rho/epsilon_s","Gauss's law in one dimension"],
  ["E = -dd(psi)(x)","field from the potential"],
  ["rho = q (p - n + N_D^+ - N_A^-)","space-charge density"],
  ["psi(x) = -int E dx","potential from the field"],
  ["grad ** vec(E) = rho/epsilon_s","the three-dimensional form"]
]],
["The p-n junction","built-in potential, depletion, capacitance",[
  ["V_bi = (kT)/q ln((N_A N_D)/n_i^2)","built-in potential"],
  ["W = sqrt((2 epsilon_s (V_bi - V_A))/q (1/N_A + 1/N_D))","depletion width"],
  ["x_n N_D = x_p N_A","depletion charge balance"],
  ["E_max = -(q N_D x_n)/epsilon_s","peak field at the junction"],
  ["E_max = -(2 (V_bi - V_A))/W","the same field from the potential drop"],
  ["C_j = (epsilon_s A)/W","junction capacitance"],
  ["1/C_j^2 = (2 (V_bi - V_A))/(q epsilon_s A^2 N_D)","the plot that extracts doping"],
  ["V_R = V_bi + abs(V_A)","total reverse potential drop"]
]],
["Diode current","the ideal equation and what surrounds it",[
  ["I = I_S (exp((q V_A)/(n kT)) - 1)","ideal diode equation"],
  ["I_S = q A ((D_p p_n0)/L_p + (D_n n_p0)/L_n)","saturation current"],
  ["p_n(x_n) = p_n0 exp((q V_A)/(kT))","law of the junction"],
  ["g_d = dd(I)(V) = (q I)/(kT)","small-signal conductance"],
  ["r_d = (kT)/(q I)","small-signal resistance"],
  ["C_d = (tau_t I)/((kT)/q)","diffusion capacitance"],
  ["[dd(I)(V)]_(V = V_0)","conductance evaluated at a bias point"],
  ["I ~~ -I_S","reverse saturation"],
  ["V_A = (n kT)/q ln(I/I_S + 1)","voltage from current"]
]],
["Metal-semiconductor contacts","Schottky barriers and thermionic emission",[
  ["phi_B = phi_M - chi","barrier height, n-type ideal case"],
  ["V_bi = phi_M - phi_S","built-in potential of the contact"],
  ["J = A^* T^2 exp(-(q phi_B)/(kT)) (exp((q V_A)/(kT)) - 1)","thermionic emission"],
  ["A^* = (4 pi q m^* k^2)/h^3","Richardson constant"],
  ["W = sqrt((2 epsilon_s (V_bi - V_A))/(q N_D))","depletion width in the semiconductor"],
  ["R_c prop exp((2 sqrt(epsilon_s m^*) phi_B)/(hbar sqrt(N_D)))","specific contact resistance for tunnelling"],
  ["Delta phi = sqrt((q E_max)/(4 pi epsilon_s))","image-force barrier lowering"]
]],
["MOS capacitor","oxide, surface potential, threshold",[
  ["C_ox = epsilon_ox/t_ox","oxide capacitance per unit area"],
  ["V_G = V_FB + psi_s + V_ox","gate voltage partition"],
  ["V_FB = phi_MS - Q_f/C_ox","flat-band voltage"],
  ["psi_s = 2 phi_F","onset of strong inversion"],
  ["phi_F = (kT)/q ln(N_A/n_i)","bulk potential"],
  ["W_max = sqrt((4 epsilon_s phi_F)/(q N_A))","maximum depletion width"],
  ["Q_dep = -q N_A W_max","depletion charge"],
  ["V_T = V_FB + 2 phi_F + (sqrt(2 epsilon_s q N_A (2 phi_F)))/C_ox","threshold voltage"],
  ["C = (C_ox C_dep)/(C_ox + C_dep)","series capacitance in depletion"],
  ["gamma = (sqrt(2 q epsilon_s N_A))/C_ox","body-effect coefficient"]
]],
["MOSFET","the current-voltage relations",[
  ["I_D = mu_n C_ox W/L ((V_GS - V_T) V_DS - V_DS^2/2)","linear region"],
  ["I_D = (mu_n C_ox)/2 W/L (V_GS - V_T)^2","saturation, long channel"],
  ["V_Dsat = V_GS - V_T","saturation voltage"],
  ["g_m = pd(I_D)(V_GS) = mu_n C_ox W/L (V_GS - V_T)","transconductance"],
  ["I_D = I_0 exp((q V_GS)/(n kT))","subthreshold current"],
  ["S = (n kT)/q ln(10)","subthreshold swing"],
  ["I_D = I_Dsat (1 + lambda V_DS)","channel-length modulation"],
  ["r_o = 1/(lambda I_Dsat)","output resistance"]
]],
["Bipolar transistor","gains and the Gummel number",[
  ["alpha = I_C/I_E","common-base current gain"],
  ["beta = I_C/I_B","common-emitter current gain"],
  ["beta = alpha/(1 - alpha)","relation between the two gains"],
  ["I_C = I_S exp((q V_BE)/(kT))","collector current"],
  ["gamma = I_En/(I_En + I_Ep)","emitter injection efficiency"],
  ["alpha_T = 1/(1 + W_B^2/(2 L_n^2))","base transport factor"],
  ["I_C = I_S (1 + V_CE/V_A) exp((q V_BE)/(kT))","with the Early effect"],
  ["G_B = int_0^W_B (N_A(x))/(D_n) dx","base Gummel number"]
]],
["Optical and photovoltaic","absorption through to efficiency",[
  ["alpha = A sqrt(h nu - E_g)","absorption near a direct gap"],
  ["I(x) = I_0 exp(-alpha x)","Beer-Lambert absorption"],
  ["G_L = alpha Phi_0 exp(-alpha x)","optical generation rate"],
  ["I = I_S (exp((q V)/(n kT)) - 1) - I_L","illuminated diode equation"],
  ["V_oc = (n kT)/q ln(I_L/I_S + 1)","open-circuit voltage"],
  ["FF = (V_mp I_mp)/(V_oc I_sc)","fill factor"],
  ["eta = (V_oc I_sc FF)/P_in","power conversion efficiency"],
  ["EQE = IQE xx (1 - R) (1 - exp(-alpha d))","external quantum efficiency"],
  ["J_sc = q int EQE(lambda) Phi(lambda) d lambda","short-circuit current from the spectrum"],
  ["E = (h c)/lambda","photon energy"]
]]
];


/* touch keypad — big targets, laid out for a thumb or a stylus tip.
   Keys carry shorthand; {a:...} entries are caret actions, {t:1} inserts plain text. */
const KEYPAD = {
  "Basic":[
    [{l:"7",k:"7"},{l:"8",k:"8"},{l:"9",k:"9"},{l:"(",k:"("},{l:")",k:")"},{l:"\u232B",a:"back"}],
    [{l:"4",k:"4"},{l:"5",k:"5"},{l:"6",k:"6"},{l:"+",k:" + "},{l:"\u2212",k:" - "},{l:"\u2190",a:"left"}],
    [{l:"1",k:"1"},{l:"2",k:"2"},{l:"3",k:"3"},{l:"\u00D7",k:" xx "},{l:"\u00F7",k:"/"},{l:"\u2192",a:"right"}],
    [{l:"0",k:"0"},{l:".",k:"."},{l:"=",k:" = "},{l:"x\u00B2",k:"^"},{l:"x\u1D62",k:"_"},{l:"\u23CE",a:"enter"}],
    [{l:"\u221A",k:"sqrt("},{l:"a/b",k:"()/()"},{l:"\u03C0",k:"pi"},{l:"\u221E",k:"oo"},{l:"space",a:"space",w:2}]
  ],
  "Greek":[
    [{l:"\u03B1",k:"alpha"},{l:"\u03B2",k:"beta"},{l:"\u03B3",k:"gamma"},{l:"\u03B4",k:"delta"},{l:"\u03B5",k:"epsilon"},{l:"\u232B",a:"back"}],
    [{l:"\u03B6",k:"zeta"},{l:"\u03B7",k:"eta"},{l:"\u03B8",k:"theta"},{l:"\u03B9",k:"iota"},{l:"\u03BA",k:"kappa"},{l:"\u2190",a:"left"}],
    [{l:"\u03BB",k:"lambda"},{l:"\u03BC",k:"mu"},{l:"\u03BD",k:"nu"},{l:"\u03BE",k:"xi"},{l:"\u03BF",k:"omicron"},{l:"\u2192",a:"right"}],
    [{l:"\u03C0",k:"pi"},{l:"\u03C1",k:"rho"},{l:"\u03C3",k:"sigma"},{l:"\u03C4",k:"tau"},{l:"\u03C5",k:"upsilon"},{l:"\u23CE",a:"enter"}],
    [{l:"\u03C6",k:"phi"},{l:"\u03C7",k:"chi"},{l:"\u03C8",k:"psi"},{l:"\u03C9",k:"omega"},{l:"\u03D5",k:"varphi"},{l:"space",a:"space"}],
    [{l:"\u03F5",k:"varepsilon"},{l:"\u03D1",k:"vartheta"},{l:"\u03D6",k:"varpi"},{l:"\u03F1",k:"varrho"},{l:"\u03C2",k:"varsigma"},{l:"\u03D5",k:"varphi"}],
    [{l:"\u0393",k:"Gamma"},{l:"\u0394",k:"Delta"},{l:"\u0398",k:"Theta"},{l:"\u039B",k:"Lambda"},{l:"\u039E",k:"Xi"},{l:"\u03A0",k:"Pi"}],
    [{l:"\u03A3",k:"Sigma"},{l:"\u03D2",k:"Upsilon"},{l:"\u03A6",k:"Phi"},{l:"\u03A8",k:"Psi"},{l:"\u03A9",k:"Omega"},{l:"space",a:"space"}]
  ],
  "Calculus":[
    [{l:"\u222B",k:"int"},{l:"\u222C",k:"iint"},{l:"\u222E",k:"oint"},{l:"\u2211",k:"sum_()^()"},{l:"\u220F",k:"prod"},{l:"\u232B",a:"back"}],
    [{l:"d/dx",k:"dd()()"},{l:"\u2202/\u2202x",k:"pd()()"},{l:"d\u00B2/dx\u00B2",k:"dd2()()"},{l:"\u2202\u00B2/\u2202x\u00B2",k:"pd2()()"},{l:"\u2202",k:"del"},{l:"\u2190",a:"left"}],
    [{l:"dx",k:" dx"},{l:"dt",k:" dt"},{l:"lim",k:"lim_(x->0)"},{l:"ln",k:"ln("},{l:"exp",k:"exp("},{l:"\u2192",a:"right"}],
    [{l:"\u2207",k:"grad"},{l:"\u221A",k:"sqrt("},{l:"|x|",k:"abs("},{l:"v\u20D7",k:"vec("},{l:"x\u0304",k:"bar("},{l:"\u0125",k:"hbar"}]
  ],
  "Relations":[
    [{l:"=",k:" = "},{l:"\u2260",k:" != "},{l:"\u2248",k:" ~~ "},{l:"\u2261",k:" == "},{l:"\u221D",k:" prop "},{l:"\u232B",a:"back"}],
    [{l:"<",k:" < "},{l:">",k:" > "},{l:"\u2264",k:" <= "},{l:"\u2265",k:" >= "},{l:"\u226A",k:" ll "},{l:"\u2190",a:"left"}],
    [{l:"\u2192",k:" -> "},{l:"\u21D2",k:" => "},{l:"\u00B1",k:" +- "},{l:"\u22C5",k:" ** "},{l:"\u2208",k:" in "},{l:"\u2192",a:"right"}],
    [{l:"\u2234",k:"therefore"},{l:"\u2200",k:"forall"},{l:"\u2203",k:"exists"},{l:"\u00B0",k:"deg"},{l:"%",k:"percent"},{l:"\u23CE",a:"enter"}]
  ],
  "Devices":[
    [{l:"n\u1D62",k:"n_i"},{l:"N\u2090",k:"N_A"},{l:"N\u1D05",k:"N_D"},{l:"E\u1D4D",k:"E_g"},{l:"E\uFE0E\u2093",k:"E_F"},{l:"\u232B",a:"back"}],
    [{l:"kT/q",k:"(kT)/q"},{l:"\u03BC\u2099",k:"mu_n"},{l:"D\u209A",k:"D_p"},{l:"\u03C4\u2099",k:"tau_n"},{l:"\u03B5\u209B",k:"epsilon_s"},{l:"\u2190",a:"left"}],
    [{l:"V\u1D47\u1D62",k:"V_bi"},{l:"J\u2099",k:"J_n"},{l:"\u03A6\u1D2E",k:"Phi_B"},{l:"C\u2092\u2093",k:"C_ox"},{l:"V\u209C",k:"V_T"},{l:"\u2192",a:"right"}],
    [{l:"cm\u207B\u00B3",k:'" cm"^-3'},{l:"eV",k:'" eV"',t:1},{l:"space",a:"space",w:2},{l:"\u23CE",a:"enter"}]
  ]
};

/* the guide panel: [shorthand, what it is] — rendered live so students see the result */
const GUIDE=[
  ["Text and math","Plain words stay plain. Wrap equations with apostrophes, backticks, or dollar signs."],
  ["`n_i^2`","powers and subscripts: ^ and _"],
  ["`(a+b)/c`","fractions — bracket anything longer than one symbol"],
  ["`dd(psi)(x)`","ordinary derivative dψ/dx"],
  ["`dd2(V)(x)`","second derivative"],
  ["`pd(n)(t)`","partial derivative"],
  ["`pd2(psi)(x) = -rho/epsilon_s`","Poisson's equation"],
  ["`int_0^oo e^(-x^2) dx`","definite integral"],
  ["`sqrt(b^2 - 4ac)`","square root"],
  ["`abs(x)`, `vec(E)`, `bar(n)`","absolute value, vector, average"],
  ["`psi`, `phi`, `epsilon`, `Delta`","Greek — spell the name"],
  ["`x <= y`, `x != y`, `A -> B`","≤, ≠, →"],
  ["$\\frac{d\\psi}{dx}$","if you already know LaTeX, use $ … $ instead"]
];

const BUILDERS={
  int:{ label:"\u222B limits", title:"Integral",
    fields:[
      {k:"kind",label:"Type",type:"select",value:"int",options:[["int","\u222B single"],["iint","\u222C double"],["iiint","\u222D triple"],["oint","\u222E closed"]]},
      {k:"lower",label:"Lower limit",ph:"0"},{k:"upper",label:"Upper limit",ph:"oo"},
      {k:"body",label:"Integrand",ph:"e^(-x^2)"},{k:"var",label:"With respect to",value:"x"}],
    build(v){ let s=v.kind||"int";
      if(v.lower.trim()) s+="_"+grp(v.lower);
      if(v.upper.trim()) s+="^"+grp(v.upper);
      return `${s} ${v.body.trim()||"f"} ${dvar(v.var)}`; },
    hint:"Leave both limits blank for an indefinite integral." },
  deriv:{ label:"d/dx", title:"Derivative",
    fields:[
      {k:"kind",label:"Type",type:"select",value:"dd",options:[["dd","ordinary d"],["pd","partial \u2202"]]},
      {k:"order",label:"Order",type:"select",value:"1",options:[["1","first"],["2","second"],["3","third"]]},
      {k:"body",label:"Of what",ph:"V"},{k:"var",label:"With respect to",value:"x"},
      {k:"at",label:"Evaluated at (optional)",ph:"x_0"}],
    build(v){ const op=v.kind+(v.order==="1"?"":v.order);
      const core=`${op}(${v.body.trim()||"f"})(${(v.var||"x").trim()})`;
      return v.at.trim()?`[${core}]_(${(v.var||"x").trim()} = ${v.at.trim()})`:core; },
    hint:"\u201CEvaluated at\u201D wraps it in brackets with a subscript." }
};

/* ---------- typesetting queue ---------- */
let pending=null, queue=[], all=false;
function renderKatexSubtree(root){
  if(!(global.katex&&typeof global.katex.renderToString==="function")||!root) return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const targets=[];
  let n;
  while((n=walker.nextNode())){
    if(!n.nodeValue||!/(\\\(|\$\$)/.test(n.nodeValue)) continue;
    const p=n.parentElement;
    if(!p||p.closest("code,pre,textarea,script,style,.katex")) continue;
    targets.push(n);
  }
  for(const tn of targets){
    const txt=tn.nodeValue;
    const re=/\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)/g;
    let last=0, m, frag=document.createDocumentFragment(), any=false;
    while((m=re.exec(txt))){
      if(m.index>last) frag.append(document.createTextNode(txt.slice(last,m.index)));
      const display=m[1]!==undefined, tex=(m[1]!==undefined?m[1]:m[2]).trim();
      const span=document.createElement("span");
      try{ span.innerHTML=global.katex.renderToString(tex,{throwOnError:false,displayMode:display}); }
      catch(_){ span.textContent=tex; }
      frag.append(span);
      last=m.index+m[0].length; any=true;
    }
    if(any){
      if(last<txt.length) frag.append(document.createTextNode(txt.slice(last)));
      tn.replaceWith(frag);
    }
  }
}
function typeset(node){
  if(node){ if(queue.indexOf(node)<0) queue.push(node); } else { all=true; }
  clearTimeout(pending);
  pending=setTimeout(()=>{
    const nodes=queue.filter(n=>n&&n.isConnected), whole=all;
    queue=[]; all=false;
    if(global.MathJax&&global.MathJax.typesetPromise){
      global.MathJax.typesetPromise(whole||!nodes.length?undefined:nodes).catch(()=>{});
      return;
    }
    if(global.katex){
      if(whole||!nodes.length) renderKatexSubtree(document.body);
      else nodes.forEach(renderKatexSubtree);
    }
  },80);
}

/* ---------- the component ---------- */
let seq=0;
function mount(host,opts){
  opts=Object.assign({
    id:"answer"+(++seq), value:"", rows:4,
    placeholder:"Type your answer. Toolbar math is inserted between apostrophes: 'E = m c^2'",
    toolbar:true, builders:true, symbols:true, showLatexToggle:true, preview:"below",
    saveLoad:true, guide:true, formulas:true, formulaLibrary:null, favorites:true, pins:[], recents:true,
    keypad:"auto", pen:false, penMode:"strokes", penAuth:null, penRecognizer:null, fileLabel:"answer",
    counter:"chars", autodetect:true, quotes:true, delimiter:"apostrophe", onChange:null
  },opts||{});
  if(!host) throw new Error("MathBox.mount needs a container element");

  const seg={autodetect:opts.autodetect,quotes:opts.quotes};
  const uid=opts.id.replace(/\W+/g,"_")+"_"+(++seq);
  host.classList.add("mathbox");
  host.innerHTML=`
    ${opts.toolbar?`<div class="mb-tools">
      ${PALETTE.map(([l,i,t])=>`<button type="button" data-ins="${i.replace(/"/g,"&quot;")}" title="${esc(t).replace(/"/g,"&quot;")}">${esc(l)}</button>`).join("")}
      ${opts.symbols?`<button type="button" data-symbols="1" class="mb-symbtn" title="Open the symbol picker">\u03A9 symbols</button>`:""}
      ${opts.formulas?`<button type="button" data-formulas="1" class="mb-symbtn" title="Open the equation library">\u2211 equations</button>`:""}
      ${opts.guide?`<button type="button" data-guide="1" class="mb-symbtn" title="Open the shorthand guide">? guide</button>`:""}
      ${opts.builders?Object.entries(BUILDERS).map(([k,b])=>`<button type="button" data-build="${k}" title="Open the ${esc(b.title).replace(/"/g,"&quot;")} builder">${b.label}</button>`).join(""):""}
      ${opts.keypad?`<button type="button" data-keypad="1" class="mb-symbtn" title="Open the touch keypad">\u2328 keypad</button>`:""}
      ${opts.pen?`<button type="button" data-pen="1" class="mb-symbtn" title="Open handwriting input">\u270E write</button>`:""}
      <button type="button" data-undo="1" title="Undo (Ctrl/Cmd+Z)" aria-label="Undo">\u21B6 undo</button>
      <button type="button" data-redo="1" title="Redo (Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z)" aria-label="Redo">\u21B7 redo</button>
      ${opts.favorites?`<span class="mb-pins mb-pins-inline" id="pn_${uid}"></span>`:""}
    </div>
    ${opts.recents?`<div class="mb-recentbar" id="rc_${uid}" hidden></div>`:""}`:""}
    <div class="mb-picker" id="sy_${uid}" hidden></div>
    <div class="mb-picker" id="gd_${uid}" hidden></div>
    <div class="mb-picker" id="fx_${uid}" hidden></div>
    <div class="mb-builder" id="bd_${uid}" hidden></div>
    ${opts.favorites&&!opts.toolbar?`<div class="mb-pins mb-pins-block" id="pn_${uid}"></div>`:""}
    <textarea id="ta_${uid}" rows="${opts.rows}" placeholder="${String(opts.placeholder).replace(/"/g,"&quot;")}"></textarea>
    ${opts.preview==="hidden"?"":`<div class="mb-preview" id="pv_${uid}" data-empty="Your answer will appear typeset here."></div>`}
    ${opts.keypad?`<div class="mb-keypad" id="kp_${uid}" hidden></div>`:""}
    ${opts.pen?`<div class="mb-penwrap" id="pw_${uid}" hidden></div>`:""}
    <p class="mb-hint" id="hn_${uid}" hidden></p>
    <div class="mb-meta">
      <small id="ct_${uid}"></small>
      ${opts.showLatexToggle?`<button type="button" class="mb-link" id="tg_${uid}">Show LaTeX</button>`:""}
    </div>
    <pre class="mb-tex" id="tx_${uid}"></pre>
    ${opts.saveLoad?`<div class="mb-actions">
      <button type="button" data-act="save">Save answer</button>
      <button type="button" data-act="load">Load a saved answer</button>
      <input type="file" id="fi_${uid}" accept=".json,.txt,application/json,text/plain" hidden>
      <small class="mb-status" id="st_${uid}"></small>
    </div>`:""}`;

  const q=id=>host.querySelector("#"+id+"_"+uid);
  const ta=q("ta"), pv=q("pv"), tx=q("tx"), ct=q("ct"), bd=q("bd"), sy=q("sy"),
        st=q("st"), fi=q("fi"), gd=q("gd"), hn=q("hn"), fx=q("fx"), pn=q("pn"), kp=q("kp"), pw=q("pw"), rc=q("rc");
  ta.value=opts.value;

  /* Component-owned undo/redo also captures toolbar, picker, keypad, and pen insertions. */
  let history=[{value:ta.value,start:ta.value.length,end:ta.value.length}], historyIndex=0, historyTimer=null;
  function historyState(){ return {value:ta.value,start:ta.selectionStart,end:ta.selectionEnd}; }
  function sameState(a,b){ return !!a&&!!b&&a.value===b.value&&a.start===b.start&&a.end===b.end; }
  function updateHistoryButtons(){
    const undo=host.querySelector("[data-undo]"), redo=host.querySelector("[data-redo]");
    if(undo) undo.disabled=historyIndex<=0;
    if(redo) redo.disabled=historyIndex>=history.length-1;
  }
  function pushHistory(){
    clearTimeout(historyTimer);
    const state=historyState();
    if(sameState(state,history[historyIndex])){ updateHistoryButtons(); return; }
    history=history.slice(0,historyIndex+1); history.push(state);
    if(history.length>100) history.shift(); else historyIndex++;
    historyIndex=history.length-1; updateHistoryButtons();
  }
  function resetHistory(){
    clearTimeout(historyTimer);
    history=[historyState()]; historyIndex=0; updateHistoryButtons();
  }
  function restoreHistory(next){
    if(next<0||next>=history.length) return;
    historyIndex=next; const state=history[historyIndex];
    ta.value=state.value; ta.focus(); ta.selectionStart=state.start; ta.selectionEnd=state.end;
    refresh(); updateHistoryButtons();
  }
  function undo(){ pushHistory(); restoreHistory(historyIndex-1); }
  function redo(){ restoreHistory(historyIndex+1); }

  function status(msg,bad){
    if(!st) return;
    st.textContent=msg; st.classList.toggle("bad",!!bad);
    clearTimeout(status._t); status._t=setTimeout(()=>{ st.textContent=""; },4000);
  }

  const api={
    id:opts.id, el:host,
    getRaw:()=>ta.value,
    getLatex:()=>toLatexDoc(ta.value,seg),
    setValue(v){
      ta.value=v==null?"":String(v); ta.selectionStart=ta.selectionEnd=ta.value.length;
      refresh(); resetHistory(); return api;
    },
    focus(){ ta.focus(); return api; },
    getPins:()=>pins.map(x=>({code:x.code,what:x.what})),
    setPins(list){ pins=(list||[]).filter(Boolean).map(x=>typeof x==="string"?{code:x,what:""}:x);
      drawPins(); if(fx&&!fx.hidden) drawFormulas(); return api; },
    /* write the answer out to a file the student keeps */
    save(name){
      const raw=ta.value;
      if(!raw.trim()){ status("Nothing to save yet.",true); return api; }
      const body=JSON.stringify({
        type:"mathbox-answer", id:opts.id, saved:new Date().toISOString(),
        raw, latex:api.getLatex(), pins:api.getPins()
      },null,2);
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([body],{type:"application/json"}));
      a.download=name||String(opts.id).replace(/\W+/g,"_")+"_"+opts.fileLabel+".json";
      a.click(); URL.revokeObjectURL(a.href);
      status("Saved. Keep the file to carry on later.");
      return api;
    },
    /* read one back — accepts the saved .json or a plain .txt */
    load(file){
      return new Promise((res,rej)=>{
        const r=new FileReader();
        r.onload=()=>{
          const text=String(r.result);
          let raw=text;
          try{
            const d=JSON.parse(text);
            if(d&&typeof d.raw==="string") raw=d.raw;
            if(d&&Array.isArray(d.pins)) api.setPins(d.pins);
          }catch(e){}
          api.setValue(raw); status("Answer restored."); res(raw);
        };
        r.onerror=()=>{ status("That file could not be read.",true); rej(r.error); };
        r.readAsText(file);
      });
    },
    destroy(){ clearTimeout(pvTimer); pvToken++; pvItems=[]; pvStage=null;
      host.innerHTML=""; host.classList.remove("mathbox"); }
  };

  const actions=host.querySelector(".mb-actions");
  if(actions){
    actions.addEventListener("click",e=>{
      const act=e.target.dataset.act;
      if(act==="save") api.save();
      if(act==="load") fi.click();
    });
    fi.addEventListener("change",e=>{
      const f=e.target.files[0];
      if(f) api.load(f).catch(function(){});
      fi.value="";
    });
  }

  function syntaxNotes(raw){
    const notes=[];
    const wordSafe=raw.replace(/([A-Za-z])'([A-Za-z])/g,"$1$2");
    const count=(text,ch)=>{ let n=0; for(let i=0;i<text.length;i++) if(text[i]===ch&&text[i-1]!=="\\") n++; return n; };
    if(count(raw,"`")%2) notes.push("Missing a closing backtick (`)");
    if(opts.quotes&&count(wordSafe,"'")%2) notes.push("Missing a closing apostrophe (')");
    const singleDollar=raw.replace(/\$\$/g,"");
    if(count(singleDollar,"$")%2) notes.push("Missing a closing dollar sign ($)");
    const pairs={")":"(","]":"["}, stack=[];
    for(const ch of raw){
      if(ch==="("||ch==="[") stack.push(ch);
      else if(pairs[ch]){
        if(stack[stack.length-1]===pairs[ch]) stack.pop();
        else { notes.push(`Unexpected closing ${ch}`); break; }
      }
    }
    if(stack.length) notes.push(`Missing closing ${stack[stack.length-1]==="("?")":"]"}`);
    return [...new Set(notes)];
  }

  /* ---------- flicker-free preview ----------
     The old code rewrote pv.innerHTML on every keystroke, which threw away all
     typeset SVG and briefly showed raw \(...\) until MathJax caught up. Now:
       1. segments are diffed — unchanged ones keep their existing rendered nodes;
       2. a segment that did change keeps showing its last good render while the
          new one is typeset offscreen, then the finished nodes are moved in.
     Nothing on screen is ever raw LaTeX. */
  let pvItems=[], pvToken=0, pvStage=null, pvTimer=null, pvPending=null, pvWaits=0;

  function stageEl(){
    if(!pvStage){
      pvStage=document.createElement("div");
      pvStage.setAttribute("aria-hidden","true");
      pvStage.style.cssText="position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;white-space:pre-wrap";
      host.appendChild(pvStage);
    }
    return pvStage;
  }

  function renderPreview(raw){
    if(!pv) return;
    const segs=segment(raw,seg);
    const pool=new Map();
    pvItems.forEach(it=>{ const a=pool.get(it.key)||[]; a.push(it); pool.set(it.key,a); });

    const items=[], fresh=[];
    segs.forEach((s,i)=>{
      const key=segKey(s);
      const bucket=pool.get(key);
      if(bucket&&bucket.length){ items.push(bucket.shift()); return; }   /* unchanged — reuse as is */
      const node=document.createElement("span");
      node.className="mb-seg";
      if(s.t==="text"){ node.textContent=s.body; items.push({key,node,math:false}); return; }
      const prev=pvItems[i];
      if(prev&&prev.math&&prev.node.childNodes.length){          /* hold the last good render */
        while(prev.node.firstChild) node.appendChild(prev.node.firstChild);
      }
      const item={key,node,math:true,html:segHtml(s)};
      items.push(item); fresh.push(item);
    });

    const frag=document.createDocumentFragment();
    items.forEach(it=>frag.appendChild(it.node));
    pv.textContent="";
    pv.appendChild(frag);
    pvItems=items;

    pvPending=fresh.length?fresh:null;
    if(!pvPending) return;
    clearTimeout(pvTimer);
    pvTimer=setTimeout(typesetPreview,120);
  }

  function typesetPreview(){
    const batch=pvPending; pvPending=null;
    if(!batch||!batch.length) return;
    if(!(global.MathJax&&global.MathJax.typesetPromise)){
      if(pvWaits++>=60) { pvWaits=0; return; }   /* ~18 s, then give up instead of polling forever */
      setTimeout(()=>{ pvPending=batch; typesetPreview(); },300); return;
    }
    pvWaits=0;
    const token=++pvToken, stage=stageEl();
    stage.innerHTML=batch.map(it=>`<span>${it.html}</span>`).join("");
    const commit=()=>{
      if(token===pvToken){
        const kids=stage.children;
        batch.forEach((it,i)=>{
          const src=kids[i];
          if(!src||!it.node.isConnected) return;
          it.node.textContent="";
          while(src.firstChild) it.node.appendChild(src.firstChild);   /* move, don't re-render */
        });
      }
      stage.textContent="";
    };
    global.MathJax.typesetPromise([stage]).then(commit).catch(commit);
  }

  function refresh(){
    const raw=ta.value;
    renderPreview(raw);
    if(hn){
      const notes=[...(toLatex.notes||[]),...syntaxNotes(raw)];
      const unique=[...new Set(notes)];
      hn.hidden=!unique.length;
      hn.textContent=unique.join("  ·  ");
    }
    tx.textContent=toLatexDoc(raw,seg);
    if(opts.counter!=="none"){
      ct.textContent = opts.counter==="words"
        ? (raw.trim()?raw.trim().split(/\s+/).length:0)+" words"
        : raw.length+" characters";
    }
    /* no typeset(host) here — the preview typesets itself, and re-running the
       whole component made every open panel flash on each keystroke */
    const detail={id:opts.id, raw, latex:api.getLatex()};
    host.dispatchEvent(new CustomEvent("mathbox:change",{detail,bubbles:true}));
    if(typeof opts.onChange==="function") opts.onChange(detail);
    if(global.parent && global.parent!==global){
      try{ global.parent.postMessage(Object.assign({type:"mathbox"},detail),"*"); }catch(e){}
    }
  }
  ta.addEventListener("input",()=>{
    refresh(); clearTimeout(historyTimer); historyTimer=setTimeout(pushHistory,350);
  });

  function replaceSelection(text,startOffset,endOffset){
    const a=ta.selectionStart,b=ta.selectionEnd;
    ta.value=ta.value.slice(0,a)+text+ta.value.slice(b);
    const start=a+(startOffset==null?text.length:startOffset);
    const end=a+(endOffset==null?(startOffset==null?text.length:startOffset):endOffset);
    ta.focus(); ta.selectionStart=Math.max(a,start); ta.selectionEnd=Math.max(a,end);
    refresh(); pushHistory();
  }
  function insert(text,back,selectLength){
    const at=text.length-(back||0);
    replaceSelection(text,at,at+(selectLength||0));
  }

  const tools=host.querySelector(".mb-tools");

  /* Panel controls stay highlighted while open; insertion controls only flash. */
  function toolButton(selector){ return tools ? tools.querySelector(selector) : null; }
  function setToolActive(button,active){
    if(!button) return;
    button.classList.toggle("is-active",!!active);
    button.setAttribute("aria-pressed",active?"true":"false");
  }
  function flashTool(button){
    if(!button) return;
    button.classList.remove("is-flash"); void button.offsetWidth; button.classList.add("is-flash");
    clearTimeout(button._flashTimer); button._flashTimer=setTimeout(()=>button.classList.remove("is-flash"),460);
  }
  function clearBuilderButtons(){
    if(!tools) return;
    tools.querySelectorAll("button[data-build]").forEach(b=>setToolActive(b,false));
  }
  function closePanels(except){
    const panels=[
      [sy,'[data-symbols]'],[gd,'[data-guide]'],[fx,'[data-formulas]'],
      [kp,'[data-keypad]'],[pw,'[data-pen]']
    ];
    panels.forEach(([panel,selector])=>{
      if(panel&&panel!==except){ panel.hidden=true; setToolActive(toolButton(selector),false); }
    });
    if(bd&&bd!==except){ bd.hidden=true; clearBuilderButtons(); }
  }

  function wrapperPair(){
    if(opts.delimiter==="dollar") return ["$","$"];
    if(opts.delimiter==="backtick"||!opts.quotes) return ["`","`"];
    return ["'","'"];
  }
  function wrapperExample(){ const [a,b]=wrapperPair(); return `${a}math${b}`; }

  /* Ignore apostrophes inside words and escaped delimiters when locating a math span. */
  function delimiterPositions(text,ch){
    const out=[];
    for(let i=0;i<text.length;i++){
      if(text[i]!==ch||text[i-1]==="\\") continue;
      if(ch==="'"&&/[A-Za-z]/.test(text[i-1]||"")&&/[A-Za-z]/.test(text[i+1]||"")) continue;
      if(ch==="$"&&(text[i-1]==="$"||text[i+1]==="$")) continue;
      out.push(i);
    }
    return out;
  }
  function enclosingMathSpan(pos){
    for(const ch of ["`","'","$"]){
      if(ch==="'"&&!opts.quotes) continue;
      const places=delimiterPositions(ta.value,ch);
      const before=places.filter(i=>i<pos);
      if(before.length%2===1){
        const open=before[before.length-1], close=places.find(i=>i>=pos);
        if(close!==undefined) return {open,close,ch};
      }
    }
    return null;
  }
  function inMath(){ return !!enclosingMathSpan(ta.selectionStart); }

  function templateSelection(frag,backOverride){
    if(backOverride!=null){ const at=frag.length-backOverride; return {start:at,end:at}; }
    if(frag==="^2") return {start:1,end:2};
    if(frag==="_i") return {start:1,end:2};
    if(frag==="vec(v)") return {start:4,end:5};
    const slot=frag.indexOf("()");
    if(slot>=0) return {start:slot+1,end:slot+1};
    return {start:frag.length,end:frag.length};
  }

  let recent=[];
  const recentKey=`mathbox:recent:${opts.id}`;
  try{ recent=JSON.parse(localStorage.getItem(recentKey)||"[]").filter(x=>typeof x==="string").slice(0,5); }catch(e){}
  function recentLabel(code){ return code.length>18?code.slice(0,17)+"…":code; }
  function drawRecent(){
    if(!rc) return;
    rc.hidden=!recent.length;
    rc.innerHTML=recent.length
      ? `<span class="mb-recentlabel">Recent</span>${recent.map((code,i)=>
          `<button type="button" data-recent="${i}" title="Insert ${esc(code).replace(/"/g,"&quot;")}">${esc(recentLabel(code))}</button>`).join("")}`
      : "";
  }
  function rememberRecent(code){
    if(!code||code==="__MATH__") return;
    recent=[code,...recent.filter(x=>x!==code)].slice(0,5);
    try{ localStorage.setItem(recentKey,JSON.stringify(recent)); }catch(e){}
    drawRecent();
  }
  if(rc) rc.addEventListener("click",e=>{
    const b=e.target.closest("[data-recent]"); if(!b) return;
    insertMath(recent[+b.dataset.recent]);
  });

  /* Insert shorthand into the current math span, or create one automatically. */
  function insertMath(frag,backOverride){
    if(frag==="__MATH__"){
      const [open,close]=wrapperPair();
      replaceSelection(open+close,open.length,open.length);
      return;
    }
    const place=templateSelection(frag,backOverride);
    if(inMath()) replaceSelection(frag,place.start,place.end);
    else{
      const [open,close]=wrapperPair();
      replaceSelection(open+frag+close,open.length+place.start,open.length+place.end);
    }
    rememberRecent(frag);
  }

  if(tools) tools.addEventListener("click",e=>{
    const t=e.target.closest("button"); if(!t||!tools.contains(t)) return;
    if(t.dataset.undo!==undefined){ undo(); return; }
    if(t.dataset.redo!==undefined){ redo(); return; }
    if(t.dataset.symbols!==undefined){ toggleSymbols(); setToolActive(t,!sy.hidden); return; }
    if(t.dataset.guide!==undefined){ toggleGuide(); setToolActive(t,!gd.hidden); return; }
    if(t.dataset.formulas!==undefined){ toggleFormulas(); setToolActive(t,!fx.hidden); return; }
    if(t.dataset.keypad!==undefined){ toggleKeypad(); setToolActive(t,kp&&!kp.hidden); return; }
    if(t.dataset.pen!==undefined){ togglePen(); setToolActive(t,pw&&!pw.hidden); return; }
    if(t.dataset.build!==undefined){
      const kind=t.dataset.build; openBuilder(kind); clearBuilderButtons();
      setToolActive(t,!bd.hidden&&bd.dataset.kind===kind); return;
    }
    if(t.dataset.ins!==undefined){ flashTool(t); insertMath(t.dataset.ins); }
  });

  function moveToNextSlot(){
    const span=enclosingMathSpan(ta.selectionEnd); if(!span) return false;
    const next=ta.value.indexOf("()",ta.selectionEnd);
    if(next>=0&&next<span.close){ ta.focus(); ta.selectionStart=ta.selectionEnd=next+1; return true; }
    ta.focus(); ta.selectionStart=ta.selectionEnd=span.close+1; return true;
  }
  ta.addEventListener("keydown",e=>{
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.key.toLowerCase()==="z"){
      e.preventDefault(); e.shiftKey?redo():undo(); return;
    }
    if(mod&&e.key.toLowerCase()==="y"){ e.preventDefault(); redo(); return; }
    if(e.key==="Escape"){
      closePanels(null); ta.focus(); return;
    }
    if(e.key==="Tab"&&moveToNextSlot()){ e.preventDefault(); }
  });

  drawRecent();
  updateHistoryButtons();

  function toggleGuide(){
    if(!gd.hidden){ gd.hidden=true; return; }
    closePanels(gd); gd.hidden=false;
    gd.innerHTML=`
      <div class="mb-guide">
        ${GUIDE.map(([code,what])=>{
          const inner=/^`.*`$/.test(code)?code.slice(1,-1):null;
          const shown = inner!==null ? `\\(${toLatex(inner)}\\)` : (/^\$.*\$$/.test(code)?`\\(${code.slice(1,-1)}\\)`:"");
          return `<div class="mb-grow"><code>${esc(code)}</code></div>
                  <div class="mb-gres">${shown}</div>
                  <div class="mb-gwhat">${esc(what)}</div>`;
        }).join("")}
      </div>
      <div class="mb-bactions"><button type="button" data-act="closeguide">Done</button>
        <small>Toolbar math uses ${esc(wrapperExample())}. Apostrophes, backticks, and dollar signs can also be typed directly.</small></div>`;
    gd.querySelector('[data-act="closeguide"]').onclick=()=>{
      gd.hidden=true; setToolActive(toolButton('[data-guide]'),false); ta.focus();
    };
    typeset(gd);
  }

  /* pinned equations — the student's own shortlist */
  let pins = (opts.pins||[]).filter(Boolean).map(x=> typeof x==="string" ? {code:x,what:""} : x);
  const pinned = code => pins.some(x=>x.code===code);
  function togglePin(code,what){
    const i = pins.findIndex(x=>x.code===code);
    if(i>=0) pins.splice(i,1); else pins.push({code,what:what||""});
    drawPins();
    if(!fx.hidden) drawFormulas();
  }
  function drawPins(){
    if(!pn) return;
    const inline = pn.classList.contains("mb-pins-inline");
    if(!pins.length){
      pn.innerHTML = inline ? "" :
        `<span class="mb-pinhint">Star an equation under \u2211 equations to keep it here.</span>`;
      return;
    }
    pn.innerHTML = `<span class="mb-pindiv" aria-hidden="true"></span>` + pins.map((x,i)=>`
      <span class="mb-pin">
        <button type="button" class="mb-pineq" data-use="${i}" title="${esc(x.what||x.code)}">\\(${toLatex(x.code)}\\)</button>
        <button type="button" class="mb-pinoff" data-unpin="${i}" title="Unpin" aria-label="Unpin">\u00D7</button>
      </span>`).join("");
    typeset(pn);
  }
  if(pn) pn.addEventListener("click",e=>{
    const u=e.target.closest("[data-use]"), d=e.target.closest("[data-unpin]");
    if(d){ pins.splice(+d.dataset.unpin,1); drawPins(); if(!fx.hidden) drawFormulas(); return; }
    if(u) insertMath(pins[+u.dataset.use].code);
  });

  const LIB = opts.formulaLibrary || FORMULAS;
  let fxSec = 0, fxQuery = "";
  function toggleFormulas(){
    if(!fx.hidden){ fx.hidden=true; return; }
    closePanels(fx); fx.hidden=false; drawFormulas();
  }
  function drawFormulas(){
    const q = fxQuery.trim().toLowerCase();
    const rows = q
      ? LIB.flatMap(([sec,,items])=>items.map(it=>[sec,it]))
           .filter(([sec,[code,what]])=>(code+" "+what+" "+sec).toLowerCase().includes(q))
           .slice(0,40)
      : LIB[fxSec][2].map(it=>[LIB[fxSec][0],it]);
    fx.innerHTML=`
      <div class="mb-cats">${LIB.map(([sec],i)=>
        `<button type="button" data-sec="${i}"${i===fxSec&&!q?' aria-pressed="true"':""}>${esc(sec)}</button>`).join("")}</div>
      <input class="mb-search" type="search" placeholder="Search — depletion, Einstein, threshold, fill factor…" value="${esc(fxQuery).replace(/"/g,"&quot;")}">
      <div class="mb-flist">${rows.map(([sec,[code,what]],i)=>
        `<div class="mb-frow">
           <button type="button" class="mb-fmain" data-fx="${i}">
             <span class="mb-feq">\\(${toLatex(code)}\\)</span>
             <span class="mb-fwhat">${esc(what)}${q?` \u00B7 ${esc(sec)}`:""}</span>
           </button>
           <button type="button" class="mb-fstar${pinned(code)?" on":""}" data-pin="${i}"
                   title="${pinned(code)?"Unpin this equation":"Pin this equation"}"
                   aria-pressed="${pinned(code)?"true":"false"}">${pinned(code)?"\u2605":"\u2606"}</button>
         </div>`).join("")
        || '<p class="mb-none">Nothing matches that. Try a different word.</p>'}</div>
      <div class="mb-bactions"><button type="button" data-act="closefx">Done</button>
        <small>Choosing one drops the shorthand into your answer, ready to edit.</small></div>`;
    const search=fx.querySelector(".mb-search");
    search.addEventListener("input",()=>{ fxQuery=search.value; drawFormulas();
      const s2=fx.querySelector(".mb-search"); s2.focus(); s2.setSelectionRange(fxQuery.length,fxQuery.length); });
    fx.querySelector(".mb-cats").addEventListener("click",e=>{
      const i=e.target.dataset.sec; if(i===undefined) return;
      fxSec=+i; fxQuery=""; drawFormulas();
    });
    fx.querySelector(".mb-flist").addEventListener("click",e=>{
      const star=e.target.closest("[data-pin]");
      if(star){ const [,[code,what]]=rows[+star.dataset.pin]; togglePin(code,what); return; }
      const b=e.target.closest("[data-fx]"); if(!b) return;
      insertMath(rows[+b.dataset.fx][1][0]);
    });
    fx.querySelector('[data-act="closefx"]').onclick=()=>{
      fx.hidden=true; setToolActive(toolButton('[data-formulas]'),false); ta.focus();
    };
    typeset(fx);
  }


  /* ---------------- touch keypad ---------------- */
  let kpLayer = Object.keys(KEYPAD)[0];
  function toggleKeypad(){
    if(!kp) return;
    if(!kp.hidden){ kp.hidden=true; return; }
    closePanels(kp); kp.hidden=false; drawKeypad(); ta.focus();
  }
  function drawKeypad(){
    const layers=Object.keys(KEYPAD);
    kp.innerHTML=`
      <div class="mb-cats">${layers.map(l=>
        `<button type="button" data-layer="${l}"${l===kpLayer?' aria-pressed="true"':""}>${esc(l)}</button>`).join("")}</div>
      ${KEYPAD[kpLayer].map(row=>
        `<div class="mb-krow">${row.map((k,i)=>
          `<button type="button" class="mb-key${k.a?" mb-kact":""}" data-k="${i}"
             ${k.w?`style="flex:${k.w}"`:""}>${esc(k.l)}</button>`).join("")}</div>`).join("")}
      <div class="mb-bactions"><button type="button" data-act="closekp">Hide keypad</button>
        <small>Keys insert into the current expression or create ${esc(wrapperExample())} automatically. Press Tab to move to the next empty slot.</small></div>`;
    kp.querySelector(".mb-cats").addEventListener("click",e=>{
      const l=e.target.dataset.layer; if(!l) return; kpLayer=l; drawKeypad(); ta.focus();
    });
    /* pointerdown + preventDefault keeps the caret in the textarea */
    kp.querySelectorAll(".mb-krow").forEach((row,r)=>{
      row.addEventListener("pointerdown",e=>{
        const b=e.target.closest("[data-k]"); if(!b) return;
        e.preventDefault();
        press(KEYPAD[kpLayer][r][+b.dataset.k]);
      });
    });
    kp.querySelector('[data-act="closekp"]').onclick=()=>{
      kp.hidden=true; setToolActive(toolButton('[data-keypad]'),false); ta.focus();
    };
  }
  function press(key){
    if(!key) return;
    const a=ta.selectionStart, b=ta.selectionEnd;
    if(key.a){
      if(key.a==="back"){
        if(a!==b) ta.value=ta.value.slice(0,a)+ta.value.slice(b);
        else if(a>0) ta.value=ta.value.slice(0,a-1)+ta.value.slice(a);
        const at=a!==b?a:Math.max(0,a-1);
        ta.focus(); ta.selectionStart=ta.selectionEnd=at; refresh(); return;
      }
      if(key.a==="left"){ const at=Math.max(0,a-1); ta.focus(); ta.selectionStart=ta.selectionEnd=at; return; }
      if(key.a==="right"){ const at=Math.min(ta.value.length,b+1); ta.focus(); ta.selectionStart=ta.selectionEnd=at; return; }
      if(key.a==="space"){ insert(" "); return; }
      if(key.a==="enter"){ insert("\n"); return; }
      return;
    }
    if(key.t) insert(key.k, key.b||0);
    else insertMath(key.k, key.b);        // undefined => work the offset out from the template
  }

  /* ---------------- pen input (opt-in) ---------------- */
  let strokes=[], drawing=false, penOnly=false, lastResult=null, penEngine=opts.penMode||"builtin", penInk="#000000", penWidth=3;
  function togglePen(){
    if(!pw) return;
    if(!pw.hidden){ pw.hidden=true; return; }
    closePanels(pw); pw.hidden=false; drawPen();
  }
  function drawPen(){
    pw.innerHTML=`
      <div class="mb-penbar">
        <strong>Write the equation</strong>
        <label class="mb-penopt">Recognizer
          <select data-penengine>
            <option value="builtin">Auto local</option>
            <option value="native">Browser handwriting API</option>
            <option value="ocr">Offline OCR (Tesseract)</option>
            <option value="strokes">Mathpix strokes</option>
            <option value="gemini">Gemini vision</option>
            <option value="claude">Claude vision</option>
          </select>
        </label>
        <span class="mb-engine" data-enginelabel>${esc(engineName())}</span>
        <label class="mb-penopt">Ink <input type="color" data-pencolor value="${penInk}"></label>
        <label class="mb-penopt">Width <input type="range" data-penwidth min="1" max="12" step="1" value="${penWidth}"><span data-penwidthvalue>${penWidth}</span></label>
        <label class="mb-penopt"><input type="checkbox" data-penonly${penOnly?" checked":""}> stylus only</label>
        <span class="mb-penstatus" data-penstatus></span>
      </div>
      <div class="mb-penauth" data-penauth hidden></div>
      <canvas class="mb-canvas" width="1200" height="360"></canvas>
      <div class="mb-bactions">
        <button type="button" class="go" data-act="read">Convert to equation</button>
        <button type="button" data-act="undo">Undo stroke</button>
        <button type="button" data-act="clear">Clear</button>
        <button type="button" data-act="closepen">Done</button>
      </div>
      <div class="mb-penout" data-penout hidden></div>`;
    const cv=pw.querySelector("canvas"), cx=cv.getContext("2d");
    cv.style.touchAction="none";
    cv.style.webkitTouchCallout="none";
    cv.style.webkitUserSelect="none";
    cv.style.userSelect="none";
    const engineSelect=pw.querySelector("[data-penengine]");
    engineSelect.value=penEngine;
    cx.lineWidth=penWidth; cx.lineCap="round"; cx.lineJoin="round"; cx.strokeStyle=penInk;
    updatePenEngineUI();
    const pos=e=>{
      const r=cv.getBoundingClientRect();
      /* guard against a zero-size rect (canvas measured before layout) */
      const sx = r.width  ? cv.width /r.width  : 1;
      const sy = r.height ? cv.height/r.height : 1;
      return [ (e.clientX-r.left)*sx, (e.clientY-r.top)*sy ];
    };
    const redraw=()=>{
      cx.clearRect(0,0,cv.width,cv.height);
      cx.lineCap="round"; cx.lineJoin="round";
      cx.lineWidth=penWidth; cx.strokeStyle=penInk;
      strokes.forEach(st=>{
        if(!st.x.length) return;
        if(st.x.length===1){
          cx.fillStyle=penInk; cx.beginPath(); cx.arc(st.x[0],st.y[0],Math.max(1.5,penWidth/2),0,Math.PI*2); cx.fill(); return;
        }
        cx.beginPath(); cx.moveTo(st.x[0],st.y[0]);
        for(let i=1;i<st.x.length-1;i++){
          cx.quadraticCurveTo(st.x[i],st.y[i],(st.x[i]+st.x[i+1])/2,(st.y[i]+st.y[i+1])/2);
        }
        cx.lineTo(st.x[st.x.length-1],st.y[st.y.length-1]);
        cx.stroke();
      });
    };
    let activePenId=null;
    for(const tev of ["touchstart","touchmove"])cv.addEventListener(tev,e=>e.preventDefault(),{passive:false});
    cv.addEventListener("pointerdown",e=>{
      if(penOnly && e.pointerType!=="pen") return;
      if(e.pointerType==="pen" && activePenId!==null) drawing=false;
      e.preventDefault();
      try{cv.setPointerCapture(e.pointerId);}catch{}
      activePenId=e.pointerId;
      drawing=true;
      const firstEv=e.getCoalescedEvents?.()?.[0]||e;
      const [x,y]=pos(firstEv);
      strokes.push({x:[x],y:[y],t:[Date.now()]});
      cx.fillStyle=penInk; cx.beginPath(); cx.arc(x,y,Math.max(1.5,penWidth/2),0,Math.PI*2); cx.fill();
    });
    cv.addEventListener("pointermove",e=>{
      if(!drawing || (activePenId!==null && e.pointerId!==activePenId)) return;
      if(penOnly && e.pointerType!=="pen") return;
      e.preventDefault();
      const st=strokes[strokes.length-1];
      if(!st) return;
      const evs=e.getCoalescedEvents?.();
      const samples=evs && evs.length ? evs : [e];
      for(const s of samples){
        const [x,y]=pos(s);
        const lx=st.x[st.x.length-1], ly=st.y[st.y.length-1];
        if(Math.hypot(x-lx,y-ly)>=0.6){
          st.x.push(x); st.y.push(y); st.t.push(Date.now());
        }
      }
      redraw();
    });
    const endPen=e=>{
      if(activePenId!==null && e.pointerId!==undefined && e.pointerId!==activePenId) return;
      drawing=false; activePenId=null;
    };
    ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>cv.addEventListener(ev,endPen));
    pw.querySelector("[data-penonly]").onchange=e=>{ penOnly=e.target.checked; };
    engineSelect.onchange=e=>{ penEngine=e.target.value; updatePenEngineUI(); };
    pw.querySelector("[data-pencolor]").oninput=e=>{ penInk=e.target.value; cx.strokeStyle=penInk; redraw(); };
    pw.querySelector("[data-penwidth]").oninput=e=>{ penWidth=Number(e.target.value)||3; pw.querySelector("[data-penwidthvalue]").textContent=penWidth; cx.lineWidth=penWidth; redraw(); };
    pw.addEventListener("input",e=>{
      const k=e.target.dataset.authkey; if(!k) return;
      opts.penAuth=opts.penAuth||{}; opts.penAuth[k]=e.target.value;
    });
    pw.addEventListener("click",async e=>{
      const act=e.target.dataset.act; if(!act) return;
      if(act==="clear"){ strokes=[]; redraw(); setPenOut(null); return; }
      if(act==="undo"){ strokes.pop(); redraw(); return; }
      if(act==="closepen"){
        pw.hidden=true; setToolActive(toolButton('[data-pen]'),false); ta.focus(); return;
      }
      if(act==="read"){ await recognise(cv); return; }
      if(act==="usepen"){ if(lastResult){ insertMath(lastResult.shorthand||lastResult.latex); setPenOut(null); strokes=[]; redraw(); } return; }
    });
  }
  function engineName(){
    if(typeof opts.penRecognizer==="function") return opts.engineLabel||"custom recognizer";
    if(penEngine==="builtin") return "auto local";
    if(penEngine==="native") return "browser native";
    if(penEngine==="ocr") return "offline OCR";
    if(penEngine==="strokes") return "Mathpix strokes";
    if(penEngine==="gemini") return "Gemini vision";
    if(penEngine==="claude") return "Claude vision";
    return "no recognizer";
  }
  const normalizePenModel=(provider,model)=>{
    let value=String(model||"").trim().replace(/^models\//,"");
    if(provider!=="gemini") return value||"claude-sonnet-5";
    const replacements={
      "gemini-2.0-flash":"gemini-3.1-flash-lite",
      "gemini-2.0-flash-001":"gemini-3.1-flash-lite",
      "gemini-2.5-flash":"gemini-3.1-flash-lite",
      "gemini-2.5-flash-lite":"gemini-3.1-flash-lite",
      "gemini-2.5-pro":"gemini-3.1-pro-preview",
      "gemini-3-pro-preview":"gemini-3.1-pro-preview"
    };
    return replacements[value]||value||"gemini-3.6-flash";
  };
  function updatePenEngineUI(){
    if(!pw) return;
    const label=pw.querySelector("[data-enginelabel]"); if(label) label.textContent=engineName();
    const authBox=pw.querySelector("[data-penauth]"); if(!authBox) return;
    const a=opts.penAuth||{};
    if(penEngine==="strokes"){
      authBox.hidden=false;
      authBox.innerHTML=`
        <label>Mathpix app token<input type="password" data-authkey="app_token" value="${esc(a.app_token||"")}" placeholder="Preferred: app token"></label>
        <label>App ID<input type="text" data-authkey="app_id" value="${esc(a.app_id||"")}" placeholder="Optional"></label>
        <label>App key<input type="password" data-authkey="app_key" value="${esc(a.app_key||"")}" placeholder="Optional"></label>`;
    } else if(penEngine==="gemini" || penEngine==="claude"){
      const provider=penEngine;
      opts.penAuth=opts.penAuth||{}; opts.penAuth.provider=provider;
      const defaultModel=provider==="gemini"?"gemini-3.6-flash":"claude-sonnet-5";
      const selectedModel=normalizePenModel(provider,a.model||defaultModel);
      authBox.hidden=false;
      authBox.innerHTML=`
        <label>${provider==="gemini"?"Gemini":"Anthropic"} API key<input type="password" data-authkey="key" value="${esc(a.key||"")}" placeholder="API key"></label>
        <label>Model<input type="text" data-authkey="model" value="${esc(selectedModel)}"></label>`;
    } else {
      authBox.hidden=true; authBox.innerHTML="";
    }
  }
  function penStatus(msg,bad){
    const el=pw.querySelector("[data-penstatus]"); if(!el) return;
    el.textContent=msg||""; el.classList.toggle("bad",!!bad);
  }
  function setPenOut(res){
    lastResult=res;
    const out=pw.querySelector("[data-penout]"); if(!out) return;
    if(!res){ out.hidden=true; out.innerHTML=""; return; }
    out.hidden=false;
    out.innerHTML=`
      <div class="mb-penread">
        <span class="mb-penrendered">\\(${res.latex||toLatex(res.shorthand||"")}\\)</span>
        <code>${esc(res.shorthand||res.latex||"")}</code>
      </div>
      <div class="mb-bactions">
        <button type="button" class="go" data-act="usepen">Insert this</button>
        <button type="button" data-act="clear">Try again</button>
        <small>Check it before inserting — handwriting recognition guesses.</small>
      </div>`;
    typeset(out);
  }
  async function recognise(cv){
    if(!strokes.length){ penStatus("Write something first.",true); return; }
    penStatus("Reading\u2026");
    try{
      let res;
      if(typeof opts.penRecognizer==="function"){
        res = await opts.penRecognizer({
          strokes:{strokes:{x:strokes.map(s=>s.x.map(Math.round)), y:strokes.map(s=>s.y.map(Math.round))}},
          png:inkPng(cv)
        });
      } else if(penEngine==="builtin") {
        res = await builtinRecognise(cv);
      } else if(penEngine==="native") {
        res = await nativeRecognise(cv);
      } else if(penEngine==="ocr") {
        res = await offlineRecognise(cv);
      } else if(penEngine==="strokes"){
        res = await mathpixStrokes();
      } else if(penEngine==="gemini" || penEngine==="claude"){
        opts.penAuth=opts.penAuth||{}; opts.penAuth.provider=penEngine;
        res = await imageRecognise(cv);
      } else {
        throw new Error("no recognizer configured");
      }
      if(!res || !(res.shorthand||res.latex)) throw new Error("nothing came back");
      penStatus("");
      setPenOut(res);
    }catch(err){
      penStatus("Could not read that: "+err.message,true);
    }
  }

  /* ---------------- native offline handwriting API ---------------- */
  async function builtinRecognise(cv) {
    try { return await nativeRecognise(cv); }
    catch(e) {
      console.warn("Native handwriting API unavailable; using offline OCR.", e);
      return await offlineRecognise(cv);
    }
  }

  async function nativeRecognise(cv) {
    if(!(global.navigator && 'createHandwritingRecognizer' in global.navigator))
      throw new Error("Browser handwriting API is not available in this browser.");
    const recognizer = await global.navigator.createHandwritingRecognizer({ languages: ['en'] });
    const drawing = recognizer.startDrawing();
    const refTime = strokes[0]?.t?.[0] || Date.now();
    for (const st of strokes) {
      const stroke = new window.HandwritingStroke();
      for (let i = 0; i < st.x.length; i++) {
        stroke.addPoint({ x: st.x[i], y: st.y[i], t: st.t[i] - refTime });
      }
      drawing.addStroke(stroke);
    }
    const predictions = await drawing.getPrediction();
    if(!predictions || !predictions.length || !predictions[0].text) throw new Error("No handwriting prediction returned.");
    return { shorthand: predictions[0].text };
  }

  async function offlineRecognise(cv) {
    if (!global.Tesseract) {
      penStatus("Loading offline OCR engine (first time only)…");
      await new Promise((res, rej) => {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
        script.onload = res;
        script.onerror = () => rej(new Error("Could not load the offline OCR engine."));
        document.head.appendChild(script);
      });
    }

    penStatus("Analyzing strokes offline…");
    const png = inkPng(cv, Math.max(6, penWidth * 2));
    const worker = await global.Tesseract.createWorker("eng", 1, {
      logger: m => {
        if (m.status === "recognizing text") penStatus(`Recognizing: ${Math.round(m.progress * 100)}%`);
      }
    });
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ=+-*/()[]{}.,^_ '
    });
    const ret = await worker.recognize(png);
    await worker.terminate();
    const recognized = String(ret.data.text||"").trim();
    if (!recognized) throw new Error("No text recognized.");
    return { shorthand: recognized };
  }

  /* flatten the ink onto white and crop to what was written — both help recognition */
  function inkPng(cv, customLineWidth){
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    strokes.forEach(st=>st.x.forEach((x,i)=>{
      const y=st.y[i];
      if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
    }));
    const pad=32;
    x0=Math.max(0,x0-pad); y0=Math.max(0,y0-pad);
    x1=Math.min(cv.width,x1+pad); y1=Math.min(cv.height,y1+pad);
    const w=Math.max(1,x1-x0), h=Math.max(1,y1-y0);
    const out=document.createElement("canvas");
    out.width=w; out.height=h;
    const c=out.getContext("2d");
    c.fillStyle="#ffffff"; c.fillRect(0,0,w,h);
    
    if (customLineWidth) {
      c.lineWidth = customLineWidth;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.strokeStyle = "#000000";
      strokes.forEach(st=>{ 
        c.beginPath(); 
        c.moveTo(st.x[0]-x0, st.y[0]-y0);
        for(let i=1;i<st.x.length;i++) c.lineTo(st.x[i]-x0, st.y[i]-y0); 
        c.stroke(); 
      });
    } else {
      c.drawImage(cv,x0,y0,w,h,0,0,w,h);
    }
    
    return safeCanvasDataUrl(out, "image/png");
  }

  const PEN_PROMPT =
    "Transcribe the handwritten mathematical expression in this image into plain-text shorthand. "+
    "Use only these conventions: ^ for superscript, _ for subscript, / for division with parentheses "+
    "for grouping, sqrt(x), abs(x), vec(v), bar(x), hat(x); spell Greek letters by name (alpha, beta, "+
    "rho, phi, epsilon, Delta); int, sum, prod, lim; oo for infinity; <= >= != -> for relations; "+
    "dd(f)(x) for an ordinary derivative and pd(f)(x) for a partial derivative. "+
    "Return only the expression itself \u2014 no explanation, no LaTeX, no code fences.";

  /* vision-model recogniser — works with the key you already use elsewhere */
  async function imageRecognise(cv){
    const a=opts.penAuth||{};
    const png=inkPng(cv), b64=png.split(",")[1];
    if(!a.key) throw new Error("no API key configured for image recognition");
    if(a.provider==="gemini"){
      const model=normalizePenModel("gemini",a.model);
      const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
        method:"POST", headers:{"content-type":"application/json","x-goog-api-key":a.key},
        body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:"image/png",data:b64}},{text:PEN_PROMPT}]}]})
      });
      const d=await r.json();
      if(!r.ok) throw new Error(d.error?.message||("HTTP "+r.status));
      return {shorthand:clean((d.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join(""))};
    }
    const model=a.model||"claude-sonnet-5";
    const r=await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{"content-type":"application/json","x-api-key":a.key,
               "anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
      body:JSON.stringify({model,max_tokens:400,messages:[{role:"user",content:[
        {type:"image",source:{type:"base64",media_type:"image/png",data:b64}},
        {type:"text",text:PEN_PROMPT}]}]})
    });
    const d=await r.json();
    if(!r.ok) throw new Error(d.error?.message||("HTTP "+r.status));
    return {shorthand:clean((d.content||[]).filter(c=>c.type==="text").map(c=>c.text).join(""))};
  }
  const clean=t=>String(t||"").trim().replace(/^```[a-z]*\n?|```$/g,"").replace(/^`|`$/g,"").trim();

  /* Mathpix v3/strokes — returns AsciiMath, which is close to this box's shorthand */
  async function mathpixStrokes(){
    const auth=opts.penAuth||{};
    const headers={"content-type":"application/json"};
    if(auth.app_token) headers["app_token"]=auth.app_token;
    else if(auth.app_id&&auth.app_key){ headers["app_id"]=auth.app_id; headers["app_key"]=auth.app_key; }
    else throw new Error("no Mathpix credentials configured");
    const r=await fetch("https://api.mathpix.com/v3/strokes",{
      method:"POST", headers,
      body:JSON.stringify({
        strokes:{strokes:{x:strokes.map(s=>s.x.map(Math.round)), y:strokes.map(s=>s.y.map(Math.round))}},
        formats:["latex_styled"],
        data_options:{include_asciimath:true, include_latex:true}
      })
    });
    const d=await r.json();
    if(!r.ok||d.error) throw new Error(d.error||("HTTP "+r.status));
    const ascii=(d.data||[]).find(x=>x.type==="asciimath");
    const latex=(d.data||[]).find(x=>x.type==="latex");
    return { shorthand: ascii?ascii.value:"", latex: d.latex_styled||(latex?latex.value:""), confidence:d.confidence };
  }

  let symCat=Object.keys(SYMBOLS)[0];
  function toggleSymbols(){
    if(!sy.hidden){ sy.hidden=true; return; }
    closePanels(sy); sy.hidden=false; drawSymbols();
  }
  function drawSymbols(filter){
    const cats=Object.keys(SYMBOLS);
    const query=(filter||"").trim().toLowerCase();
    const list = query
      ? cats.flatMap(c=>SYMBOLS[c].map(s=>[c,s]))
            .filter(([,[g,sh,kw]])=>(kw+" "+sh+" "+g).toLowerCase().includes(query))
      : SYMBOLS[symCat].map(s=>[symCat,s]);
    sy.innerHTML=`
      <div class="mb-cats">${cats.map(c=>
        `<button type="button" data-cat="${c}"${c===symCat&&!query?' aria-pressed="true"':""}>${c}</button>`).join("")}</div>
      <input class="mb-search" type="search" placeholder="Search — sigma, integral, mobility, arrow…" value="${(filter||"").replace(/"/g,"&quot;")}">
      <div class="mb-grid">${list.map(([,[g,sh,kw]],i)=>
        `<button type="button" data-sym="${i}" title="${esc(kw)} — inserts ${esc(sh)}">${esc(g)}</button>`).join("")
        || '<p class="mb-none">Nothing matches that. Try a different word.</p>'}</div>
      <div class="mb-bactions"><button type="button" data-act="closesym">Done</button>
        <small>Symbols insert into the current expression or create ${esc(wrapperExample())} automatically.</small></div>`;
    const search=sy.querySelector(".mb-search");
    search.addEventListener("input",()=>{ const v=search.value; drawSymbols(v);
      const s2=sy.querySelector(".mb-search"); s2.focus(); s2.setSelectionRange(v.length,v.length); });
    sy.querySelector(".mb-cats").addEventListener("click",e=>{
      const c=e.target.dataset.cat; if(!c) return; symCat=c; drawSymbols("");
    });
    sy.querySelector(".mb-grid").addEventListener("click",e=>{
      const i=e.target.dataset.sym; if(i===undefined) return;
      insertMath(list[+i][1][1]);
    });
    sy.querySelector('[data-act="closesym"]').onclick=()=>{
      sy.hidden=true; setToolActive(toolButton('[data-symbols]'),false); ta.focus();
    };
  }

  function openBuilder(kind){
    const spec=BUILDERS[kind];
    if(!bd.hidden&&bd.dataset.kind===kind){ bd.hidden=true; clearBuilderButtons(); return; }
    closePanels(bd); bd.dataset.kind=kind; bd.hidden=false;
    bd.innerHTML=`
      <h4>${spec.title}</h4>
      <div class="mb-fields">
        ${spec.fields.map(f=> f.type==="select"
          ? `<div><label>${f.label}</label><select data-k="${f.k}">
               ${f.options.map(([v,l])=>`<option value="${v}"${v===f.value?" selected":""}>${l}</option>`).join("")}
             </select></div>`
          : `<div><label>${f.label}</label><input data-k="${f.k}" value="${f.value||""}" placeholder="${(f.ph||"").replace(/"/g,"&quot;")}"></div>`
        ).join("")}
      </div>
      <div class="mb-bpreview"><code class="mb-shorthand"></code><span class="mb-rendered"></span></div>
      <div class="mb-bactions">
        <button type="button" class="go" data-act="insert">Insert</button>
        <button type="button" data-act="close">Cancel</button>
        <small>${spec.hint||""}</small>
      </div>`;
    const values=()=>{const v={};bd.querySelectorAll("[data-k]").forEach(el=>v[el.dataset.k]=el.value);return v;};
    const upd=()=>{
      const s=spec.build(values());
      bd.querySelector(".mb-shorthand").textContent=s;
      bd.querySelector(".mb-rendered").innerHTML=`\\(${toLatex(s)}\\)`;
      typeset(bd);
    };
    bd.querySelectorAll("[data-k]").forEach(el=>{el.addEventListener("input",upd);el.addEventListener("change",upd);});
    bd.querySelector('[data-act="insert"]').onclick=()=>{
      const s=spec.build(values()); insertMath(s);
      bd.hidden=true; clearBuilderButtons(); ta.focus();
    };
    bd.querySelector('[data-act="close"]').onclick=()=>{ bd.hidden=true; clearBuilderButtons(); };
    upd();
    const first=bd.querySelector("input,select"); if(first) first.focus();
  }

  const tg=q("tg");
  if(tg) tg.onclick=()=>{
    tx.classList.toggle("on");
    tg.textContent=tx.classList.contains("on")?"Hide LaTeX":"Show LaTeX";
  };

  drawPins();
  refresh();
  if(kp && opts.keypad==="auto" && global.matchMedia && global.matchMedia("(pointer: coarse)").matches){
    ta.addEventListener("focus",()=>{
      if(kp.hidden){
        kp.hidden=false; drawKeypad(); setToolActive(toolButton('[data-keypad]'),true);
      }
    },{once:true});
  }
  return api;
}

function autoMount(root){
  const list=[];
  (root||document).querySelectorAll("[data-mathbox]").forEach(el=>{
    if(el.dataset.mounted) return;
    el.dataset.mounted="1";
    const d=el.dataset;
    list.push(mount(el,{
      id:d.id||undefined, rows:+d.rows||undefined, placeholder:d.placeholder||undefined,
      value:d.value||"", counter:d.counter||undefined,
      toolbar:d.toolbar!=="false", builders:d.builders!=="false", symbols:d.symbols!=="false", saveLoad:d.saveload!=="false", guide:d.guide!=="false",
      formulas:d.formulas!=="false", favorites:d.favorites!=="false",
      keypad:d.keypad||undefined, pen:d.pen==="true", recents:d.recents!=="false",
      autodetect:d.autodetect!=="false", quotes:d.quotes!=="false", delimiter:d.delimiter||undefined
    }));
  });
  return list;
}
document.addEventListener("DOMContentLoaded",()=>autoMount());

global.MathBox={ mount, autoMount, toLatex, toLatexDoc, toHtml, segment, version:"1.4" };
})(window);
