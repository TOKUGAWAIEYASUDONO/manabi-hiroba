/* Browser global; no modules or HTML parsing. */
(function (root) {
  "use strict";
  const SVG = "http://www.w3.org/2000/svg";
  const css = `.frac{display:inline-flex;vertical-align:-.42em;align-items:center;white-space:nowrap;line-height:1;max-width:100%;font-size:1em}.frac .whole{margin-right:.12em;align-self:center}.frac .stack{display:inline-flex;flex-direction:column;align-items:center;min-width:1.15em;line-height:1}.frac .num,.frac .den{display:block;padding:0 .12em;text-align:center;font-size:.75em;line-height:1.05}.frac .bar{display:block;align-self:stretch;border-top:1.5px solid currentColor;margin:.06em 0}.frac+ruby,ruby+.frac{margin-left:.06em}.big:has(.frac){display:flex;align-items:center;justify-content:center;gap:.12em;flex-wrap:wrap}.big:has(.frac) .frac{vertical-align:middle}@media(max-width:375px){.frac{font-size:.94em}}.fzu.zlight .zl{stroke:#5a3306}.fzu.zlight .zd{stroke:rgba(90,51,6,.45)}.fzu.zlight .zt{fill:#3b2206}.fzu.zlight .zdt{fill:rgba(90,51,6,.55)}.fzu.zlight .zy{fill:#b86a00}.fzu.zlight .zya{fill:#e08a00;stroke:#b86a00}.fzu.zlight .zx{stroke:#5a3306}`;
  function pictureSVG(data, doc, opts) {
    doc=doc||root.document; if(data&&FZ[data.kind]) return fzSVG(data,doc,opts&&opts.light); if(!data||!["tapes","cups","line"].includes(data.kind)) return null;
    const svg=doc.createElementNS(SVG,"svg"); svg.setAttribute("viewBox","0 0 320 100"); svg.setAttribute("role","img"); svg.setAttribute("style","display:block;width:min(100%,320px);height:auto;margin:0 auto 8px");
    const add=(tag,attrs,parent=svg)=>{ const e=doc.createElementNS(SVG,tag); for(const k in attrs)e.setAttribute(k,attrs[k]); parent.appendChild(e); return e; };
    if(data.kind==="tapes") { svg.setAttribute("aria-label","あおと あかの テープ"); for(const [i,n,color] of [[0,data.blue,"#3979e5"],[1,data.red,"#e35a56"]]) {const count=Math.min(9,+n), y=12+i*49; add("rect",{x:28,y,width:Math.max(20,count*26),height:30,rx:5,fill:color,stroke:"#243447","stroke-width":2}); if(data.segmented) for(let j=1;j<count;j++) add("line",{x1:28+j*26,y1:y,x2:28+j*26,y2:y+30,stroke:"#fff","stroke-width":2}); add("text",{x:4,y:34+i*49,fill:"#fff","font-size":17,"font-weight":700}).textContent=i?"あか":"あお";} }
    if(data.kind==="cups") { svg.setAttribute("aria-label","あおと あかの コップ"); for(const [i,n,color] of [[0,data.blue,"#3979e5"],[1,data.red,"#e35a56"]]) {add("text",{x:2,y:37+i*52,fill:"#fff","font-size":16,"font-weight":700}).textContent=i?"あか":"あお"; for(let j=0;j<Math.min(9,+n);j++) add("path",{d:`M ${32+j*31} ${14+i*52} h 24 l -4 30 h -16 z`,fill:color,stroke:"#243447","stroke-width":1});} }
    if(data.kind==="line") { const count=Math.max(1,Math.min(10,+data.count||1)); svg.setAttribute("aria-label","ひだりが まえ、みぎが うしろの "+count+"にんの れつ"); add("text",{x:4,y:99,fill:"#fff","font-size":17,"font-weight":700}).textContent="まえ"; add("text",{x:316,y:99,fill:"#fff","font-size":17,"font-weight":700,"text-anchor":"end"}).textContent="うしろ"; for(let i=0;i<count;i++){ const x=18+i*30; add("circle",{cx:x,cy:34,r:11,fill:i+1===data.target?"#f6c44f":"#8fc9e9",stroke:"#243447"}); add("path",{d:`M ${x-13} 78 v -22 q 0 -10 13 -10 q 13 0 13 10 v 22 z`,fill:i+1===data.target?"#f6c44f":"#8fc9e9",stroke:"#243447"});} }
    return svg;
  }

  /* 3年 分数の 図（2026-12-09）：黒板に チョークで かいた テープ・ます・数直線。
     ftape  {kind,m:1|2,d:1mの 等分,k:ぬった こ数,k2:2つめの 色,x:✕を つける こ数}
     ftapes {kind,rows:[{n:分けた こ数,len:1mを 1とした 長さ（分数の 文字 "3/4" も可）,k}]}   ア〜エの テープを くらべる
     fmasu  {kind,d,ks:[水の めもり,…]}                        1Lます（ならべて いくつでも）
     fline  {kind,max:1|2,d,at:[めもり,…],dec:小数の めもりを 出す}  数直線（↑が 1つなら 名前なし、2つ いじょうは ア・イ…） */
  const FZ={ftape:1,ftapes:1,fmasu:1,fline:1};
  const CK={line:"#fdf6e3",dim:"rgba(253,246,227,.5)",pink:"#f7a9b9",yel:"#ffe07a",sky:"#8fd6f2",ink:"#f9f3df"};
  let fzN=0;
  function fzSVG(data,doc,light){
    const id="fz"+(++fzN), svg=doc.createElementNS(SVG,"svg");
    const add=(tag,attrs,parent=svg,txt)=>{ const e=doc.createElementNS(SVG,tag); for(const k in attrs)e.setAttribute(k,attrs[k]); if(txt!=null)e.textContent=txt; parent.appendChild(e); return e; };
    const defs=add("defs",{});
    const hatch=(name,color,ang)=>{ const p=add("pattern",{id:id+name,patternUnits:"userSpaceOnUse",width:9,height:9,patternTransform:`rotate(${ang})`},defs); add("rect",{width:9,height:9,fill:color},p); add("line",{x1:0,y1:0,x2:0,y2:9,stroke:"rgba(40,30,20,.28)","stroke-width":3},p); return `url(#${id+name})`; };
    const PINK=hatch("p",CK.pink,45), YEL=hatch("y",CK.yel,-45), SKY=hatch("s",CK.sky,0);
    const T=(x,y,t,o)=>{ o=o||{}; const cl=o.fill===CK.yel?"zy":o.fill===CK.dim?"zdt":"zt"; return add("text",Object.assign({x,y,fill:CK.ink,"font-size":20,"font-weight":700,"text-anchor":"middle","class":cl},o),svg,t); };
    const frac=(x,y,n,d,sz)=>{ sz=sz||17; T(x,y-3,String(n),{"font-size":sz}); add("line",{x1:x-sz*.42*Math.max(1,String(d).length),y1:y+2,x2:x+sz*.42*Math.max(1,String(d).length),y2:y+2,stroke:CK.ink,"class":"zl","stroke-width":2,"stroke-linecap":"round"}); T(x,y+sz+3,String(d),{"font-size":sz}); };
    const arc=(x1,x2,y,lbl)=>{ const m=(x1+x2)/2, w=lbl.length*11+10, st={fill:"none",stroke:CK.dim,"class":"zd","stroke-width":2,"stroke-dasharray":"5 5","stroke-linecap":"round"};      // 「1m」の 字の ところは 線を 切る
      add("path",Object.assign({d:`M ${x1} ${y+12} Q ${x1} ${y} ${x1+14} ${y} L ${m-w/2} ${y}`},st)); add("path",Object.assign({d:`M ${m+w/2} ${y} L ${x2-14} ${y} Q ${x2} ${y} ${x2} ${y+12}`},st)); T(m,y+7,lbl); };
    const tape=(x,y,w,h,n,k,k2,xx)=>{      // n こに 分けて k こ（つづけて k2 こ）を ぬる。さいごの xx こに ✕
      const u=w/n;
      for(let i=0;i<n;i++){ const f=i<k?PINK:i<k+(k2||0)?YEL:"none"; if(f!=="none") add("rect",{x:x+i*u,y,width:u,height:h,fill:f}); }
      add("rect",{x,y,width:w,height:h,fill:"none",stroke:CK.line,"class":"zl","stroke-width":3,"stroke-linejoin":"round"});
      for(let i=1;i<n;i++) add("line",{x1:x+i*u,y1:y,x2:x+i*u,y2:y+h,stroke:CK.line,"class":"zl","stroke-width":i<k+(k2||0)||i<=k+(k2||0)?2:1.6,"stroke-dasharray":i<k+(k2||0)?"":"4 4"});
      for(let i=0;i<(xx||0);i++){ const cx=x+(k+(k2||0)-1-i)*u+u/2, cy=y+h/2, r=Math.min(u,h)*.3; add("path",{d:`M ${cx-r} ${cy-r} L ${cx+r} ${cy+r} M ${cx+r} ${cy-r} L ${cx-r} ${cy+r}`,stroke:"#fff","class":"zx","stroke-width":4,"stroke-linecap":"round"}); }
    };
    let W=400,H=120,label="";
    const k=data.kind;
    if(k==="ftape"){
      const m=data.m===2?2:1, d=Math.max(1,Math.min(12,+data.d||1)), n=m*d, x0=24, w=352, y=44, h=40;
      H=m===2?136:100;
      for(let i=0;i<m;i++) arc(x0+i*w/m,x0+(i+1)*w/m,14,"1m");
      tape(x0,y,w,h,n,+data.k||0,+data.k2||0,+data.x||0);
      if(m===2){ add("line",{x1:x0,y1:y+h+16,x2:x0+w,y2:y+h+16,stroke:CK.dim,"class":"zd","stroke-width":2}); [0,1,2].forEach(i=>{ add("line",{x1:x0+i*w/2,y1:y+h+9,x2:x0+i*w/2,y2:y+h+23,stroke:CK.line,"class":"zl","stroke-width":2.5}); T(x0+i*w/2,y+h+44,String(i)+(i===2?"m":""),{"font-size":17}); }); }
      label=`${m}mの テープ`;
    } else if(k==="ftapes"){
      const rows=(data.rows||[]).slice(0,4), x0=52, U=260, h=30, gap=50, top=48;
      W=420; H=top+rows.length*gap+4;
      arc(x0,x0+U,16,"1m");
      add("line",{x1:x0,y1:top-8,x2:x0,y2:H-6,stroke:CK.dim,"class":"zd","stroke-width":2,"stroke-dasharray":"3 5"});
      add("line",{x1:x0+U,y1:top-8,x2:x0+U,y2:H-6,stroke:CK.dim,"class":"zd","stroke-width":2,"stroke-dasharray":"3 5"});
      rows.forEach((r,i)=>{ const len=typeof r.len==="string"&&r.len.includes("/")?r.len.split("/")[0]/r.len.split("/")[1]:+r.len||1, y=top+i*gap; T(22,y+h/2+7,"アイウエ"[i],{"font-size":21,fill:CK.yel}); tape(x0,y,U*len,h,+r.n||1,+r.k||0); });
      label="くらべる テープ";
    } else if(k==="fmasu"){
      const ks=(data.ks||[0]).slice(0,3), d=Math.max(1,Math.min(12,+data.d||1)), mw=100, mh=170, gap=60, x0=34, y0=32;
      W=ks.length*mw+(ks.length-1)*gap+68; H=214;
      ks.forEach((kk,j)=>{ const x=x0+j*(mw+gap), u=mh/d;
        T(x+mw/2,y0-8,"1L",{"font-size":18});
        if(kk>0) add("rect",{x,y:y0+mh-u*kk,width:mw,height:u*kk,fill:SKY});
        for(let i=1;i<d;i++) add("line",{x1:x,y1:y0+i*u,x2:x+mw,y2:y0+i*u,stroke:CK.line,"class":"zl","stroke-width":1.4,"stroke-dasharray":"5 4",opacity:.8});
        add("path",{d:`M ${x} ${y0} V ${y0+mh} H ${x+mw} V ${y0}`,fill:"none",stroke:CK.line,"class":"zl","stroke-width":3.2,"stroke-linejoin":"round","stroke-linecap":"round"});
        add("line",{x1:x-6,y1:y0,x2:x+mw+6,y2:y0,stroke:CK.line,"class":"zl","stroke-width":2});
        if(j<ks.length-1&&data.op) T(x+mw+gap/2,y0+mh/2+10,data.op,{"font-size":32});
      });
      label="1Lますの 水";
    } else if(k==="fline"){
      const mx=data.max===2?2:1, d=Math.max(1,Math.min(12,+data.d||1)), n=mx*d, x0=30, w=340, y=58, at=(data.at||[]).slice(0,4);
      H=data.dec?150:124;
      add("line",{x1:x0-8,y1:y,x2:x0+w+14,y2:y,stroke:CK.line,"class":"zl","stroke-width":3,"stroke-linecap":"round"});
      for(let i=0;i<=n;i++){ const x=x0+i*w/n, big=i%d===0; add("line",{x1:x,y1:y-(big?16:9),x2:x,y2:y+(big?16:9),stroke:CK.line,"class":"zl","stroke-width":big?3:2,"stroke-linecap":"round"}); if(big) T(x,y-24,String(i/d),{"font-size":20}); }
      if(data.dec&&d===10) for(let i=5;i<n;i+=10){ const x=x0+i*w/n; T(x,y-22,String(i/10),{"font-size":15,fill:CK.dim}); }
      at.forEach((a,j)=>{ const x=x0+a*w/n; add("path",{d:`M ${x} ${y+14} l -9 15 h 6 v 18 h 6 v -18 h 6 z`,fill:CK.yel,stroke:CK.yel,"class":"zya","stroke-width":1.5,"stroke-linejoin":"round"}); if(at.length>1) T(x,y+70,"アイウエ"[j],{"font-size":20,fill:CK.yel}); });
      label="数直線";
    }
    svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.setAttribute("role","img"); svg.setAttribute("aria-label",label);
    svg.setAttribute("class","fzu"+(light?" zlight":"")); svg.setAttribute("style",`display:block;width:min(100%,${Math.round(W*(k==="fmasu"?1.35:1.45))}px);height:auto;margin:0 auto 8px`);      // よこ長の テープ・数直線は 広い 画面で 大きく
    return svg;
  }
  function fracNodes(text, doc) {
    doc = doc || root.document;
    const frag = doc.createDocumentFragment();
    text = String(text == null ? "" : text);
    // Treat ruby annotations and URL-like runs as opaque. A fraction requires
    // boundaries: no adjacent ASCII word/slash/dot, and no Japanese time suffix.
    const parts = text.split(/(https?:\/\/[^\s]+|www\.[^\s]+|[^\s《》]*《[^》]*》)/g);
    for (const part of parts) {
      if (!part) continue;
      if (/^(?:https?:\/\/|www\.)/.test(part) || part.includes("《")) { frag.appendChild(doc.createTextNode(part)); continue; }
      const re = /(\d+と)?(\d+)\/(\d+)/g;
      let last = 0, match;
      while ((match = re.exec(part))) {
        const before = part[match.index - 1] || "", after = part[re.lastIndex] || "";
        if (/[\w/.]/.test(before) || /[\w/.じ時日月年]/.test(after) || Number(match[3]) === 0) continue;
        frag.appendChild(doc.createTextNode(part.slice(last, match.index)));
        const outer = doc.createElement("span"); outer.className = "frac";
        const whole = match[1] ? match[1].slice(0, -1) : "";
        if (whole) { const el = doc.createElement("span"); el.className = "whole"; el.textContent = whole; outer.appendChild(el); }
        const stack = doc.createElement("span"); stack.className = "stack";
        for (const [cls, value] of [["num", match[2]], ["bar", ""], ["den", match[3]]]) {
          const el = doc.createElement("span"); el.className = cls; el.textContent = value; stack.appendChild(el);
        }
        outer.appendChild(stack);
        outer.setAttribute("role", "img"); outer.setAttribute("aria-label", (whole ? whole + "と" : "") + match[3] + "ぶんの" + match[2]);
        frag.appendChild(outer); last = re.lastIndex;
      }
      frag.appendChild(doc.createTextNode(part.slice(last)));
    }
    return frag;
  }
  function clockSVG(h, m, opts) {
    opts = opts || {}; const doc = opts.doc || root.document;
    h = Number(h); m = Number(m);
    if (!Number.isInteger(h) || h < 1 || h > 12 || !Number.isInteger(m) || m < 0 || m > 59) return null;
    const size = Math.max(80, Math.min(600, Number(opts.size) || 160));
    const svg = doc.createElementNS(SVG, "svg");
    function add(tag, attrs, content) { const el = doc.createElementNS(SVG, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (content != null) el.textContent = content; svg.appendChild(el); return el; }
    svg.setAttribute("viewBox", "0 0 200 200"); svg.setAttribute("width", size); svg.setAttribute("height", size);
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", h + "じ" + m + "ぷん");
    svg.setAttribute("style", "display:block;max-width:100%;height:auto;color:var(--ink,#243447)");
    add("circle", {cx:100,cy:100,r:94,fill:"var(--paper,#fff)",stroke:"var(--ink,#243447)","stroke-width":4});
    for (let n=1;n<=12;n++) { const a=(n*30-90)*Math.PI/180; add("text",{x:100+75*Math.cos(a),y:100+75*Math.sin(a),"text-anchor":"middle","dominant-baseline":"central",fill:"var(--ink,#243447)","font-size":19,"font-family":"sans-serif","font-weight":700},n); }
    function hand(deg,length,width,color) { const a=(deg-90)*Math.PI/180; add("line",{x1:100,y1:100,x2:100+length*Math.cos(a),y2:100+length*Math.sin(a),stroke:color,"stroke-width":width,"stroke-linecap":"round"}); }
    hand((h%12+m/60)*30,49,8,"var(--ink,#243447)"); hand(m*6,68,5,"var(--accent,var(--ink,#243447))");
    add("circle",{cx:100,cy:100,r:5,fill:"var(--ink,#243447)"}); return svg;
  }
  function parseClockQ(q) {
    q = String(q == null ? "" : q).replace(/《[^》]*》/g, "");
    const short = q.match(/みじかい\s*はりが\s*(1[0-2]|[1-9])(?:と(1[0-2]|[1-9])の\s*あいだ)?/);
    const long = q.match(/ながい\s*はりが\s*(1[0-2]|[1-9])/);
    if (!short || !long) return null;
    const h=Number(short[1]), mark=Number(long[1]);
    if (short[2] && Number(short[2]) !== h%12+1) return null;
    const fine = /なんじ\s*なんぷん/.test(q), half = /なんじ\s*はん/.test(q);
    if (!fine && mark !== 6 && mark !== 12) return null;
    if (half && mark !== 6) return null;
    if (short[2] && mark === 12) return null;
    if (!short[2] && mark !== 12) return null;
    return {h, m:mark === 12 ? 0 : mark*5};
  }
  root.MH_MATHVIEW = {fracNodes, css, clockSVG, parseClockQ, pictureSVG};
})(typeof window !== "undefined" ? window : globalThis);
