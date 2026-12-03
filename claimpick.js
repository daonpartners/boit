/* 보잇 · 보상청구 › 담보 분석 자동 선택 · 발송 전 확인 창 · 발송 후 예상 보험금 창 (2026-11-23 대표 지시)
   ① 담보 분석: 고객 가입 담보(보장분석·내보험다보여로 고객관리에 저장된 계약, 또는 이 청구에서 올린 보장분석 PDF)를
      사고 유형·청구 항목과 맞춰, 해당 담보가 있는 보험사를 청구에 자동으로 넣음. 담보 정보가 없으면 가입 회사만 보여 줌.
      사고일보다 늦게 가입했거나 해지·만기·소멸된 계약은 뺌. 판정은 담보 이름 기준이라 실제 보장 여부는 약관 확인.
   ② 발송 전 확인 창: 고객·청구 항목·보험사별 팩스번호·장수·이용량을 보여 주고, "확인했습니다" 체크 후에만 [확인·발송].
   ③ 발송 후 예상 보험금 창: 예상 보험금 계산(claimest.js) 결과를 보낸 보험사별로 보여 줌. 상담용 참고 금액. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const won=n=>Math.round(n).toLocaleString()+"원";
const MX=()=>typeof MAXINS!=="undefined"?MAXINS:6;

/* 청구 항목 → 담보 이름 판정 (보장분석 담보명 기준) */
const BIG=/암|뇌|심장|허혈|심근|협심/;
const RULE={
  silin:{lab:"실손 입원",sil:true,ok:n=>!/통원|외래|처방|약제/.test(n)},
  silout:{lab:"실손 통원·약제",sil:true,ok:n=>!/입원/.test(n)},
  hosp:{lab:"입원일당",ok:n=>/입원|간병/.test(n)&&!/요양|중환자|의료비|실손/.test(n)&&!BIG.test(n)},
  surg:{lab:"수술비",ok:n=>/수술/.test(n)&&!BIG.test(n)},
  dxc:{lab:"암 진단비",ok:n=>/암/.test(n)&&!/수술|입원|통원|사망|항암|요양/.test(n)},
  dxb:{lab:"뇌혈관 진단비",ok:n=>/뇌/.test(n)&&!/수술|입원|통원|사망/.test(n)},
  dxh:{lab:"심장 진단비",ok:n=>/심장|허혈|심근|협심/.test(n)&&!/수술|입원|통원|사망/.test(n)},
  chemo:{lab:"항암치료비",ok:n=>/항암|표적/.test(n)},
  disab:{lab:"후유장해",ok:n=>/후유장해/.test(n)},
  death:{lab:"사망",ok:n=>/사망/.test(n)},
  frac:{lab:"골절",ok:n=>/골절/.test(n)},
  tooth:{lab:"치아",ok:n=>/치아|보존|보철|크라운|임플란트|틀니|브릿지|레진|충전/.test(n)}};
/* 질병 사고면 '상해·재해' 담보 제외, 상해 사고면 '질병' 담보 제외 */
const sideOk=n=>{ const t=(S.acc&&S.acc.type)||""; if(/^질병/.test(t)) return !/상해|재해/.test(n); if(/상해|재해/.test(t)) return !/질병/.test(n); return true; };

/* 올린 서류 종류 → 청구 항목 추천 (2026-11-23 대표 지시: 서류 입력 → 추천 → 보험사 선택) */
const DOC_ITEM={surgdoc:["surg"],adm:["hosp","silin"],biopsy:["dxc"],ctmri:["dxb"],heartt:["dxh"],target:["chemo"],chemorec:["chemo"],xray:["frac"],disabdx:["disab"],deathc:["death"],tooth:["tooth"],dentrec:["tooth"],dentx:["tooth"],pharm:["silout"],outdx:["silout"]};
function docItems(){ const D=S.docs||{}, has=k=>(D[k]||[]).length>0, out=[];
  Object.keys(DOC_ITEM).forEach(k=>{ if(has(k)) DOC_ITEM[k].forEach(i=>{ if(!out.includes(i)) out.push(i); }); });
  if((has("bill")||has("detail"))&&!has("adm")&&!out.includes("silout")) out.push("silout");
  return out; }
function docType(){ const it=docItems(); if(it.length&&it.every(i=>i==="tooth")) return "치아"; return ""; }
/* 아직 항목을 안 골랐을 때만 서류 기준으로 자동 체크 (설계사가 고친 뒤엔 건드리지 않음) */
function applyDocs(){ if(!S.acc) return; const it=docItems(); if(!it.length) return; const key=it.join(",")+"|"+(S.acc.type||"");
  if(S.cpDocKey===key) return; S.cpDocKey=key;
  if(!S.acc.type){ const t=docType(); if(t&&(ACC_TYPES[S.cat]||[]).includes(t)) S.acc.type=t; }
  if(!S.acc.type) return; S.acc.items=S.acc.items||{};
  const ok=new Set(itemsFor().map(([k])=>k)); if(Object.keys(S.acc.items).some(k=>S.acc.items[k])) return;
  it.forEach(k=>{ if(ok.has(k)) S.acc.items[k]=true; }); S.cpDocApplied=true; }
function cust(){ const n=(S.cl&&S.cl.name||"").trim(); if(!n) return null; const p=String(S.cl.phone||"").replace(/\D/g,"");
  return (S.cl.custId&&CUSTOMERS.find(x=>x.id===S.cl.custId&&x.name===n))||(p.length>=10&&CUSTOMERS.find(x=>x.name===n&&String(x.phone||"").replace(/\D/g,"")===p))||null; }
const idOf=co=>typeof insIdByName==="function"?insIdByName(co):null;

/* 결과: {state, rows:[{co,id,hits:[담보명],none,why}], recs:[id]} */
function analyze(){
  if(S.cat==="pet"||S.cat==="liab") return {state:"skip",rows:[],recs:[]};
  const c=cust(), I=window.CE&&CE.ins?CE.ins():null;
  if(!c&&!I) return {state:"nocust",rows:[],recs:[]};
  if(!S.acc||!S.acc.type) return {state:"notype",rows:[],recs:[]};
  const keys=Object.keys(S.acc.items||{}).filter(k=>S.acc.items[k]&&RULE[k]);
  if(!keys.length) return {state:"noitem",rows:[],recs:[]};
  const rows=new Map(), row=co=>{ if(!rows.has(co)) rows.set(co,{co,id:idOf(co),hits:[],late:0,none:false,why:""}); return rows.get(co); };
  if(I&&(I.contracts||[]).length){
    I.contracts.forEach(ct=>{ const r=row(ct.company); if(!CE.live(ct)) return; if(!CE.inForce(ct)){ r.late++; return; }
      (ct.covers||[]).forEach(v=>{ const n=String(v.name||""); if(/해지|소멸|만기/.test(v.status||"")) return;
        keys.forEach(k=>{ const R=RULE[k]; if(!!R.sil!==(ct.kind==="실손")) return; if(!R.ok(n)||!sideOk(n)) return;
          const t=`${n}${v.amount?" "+v.amount:""}`; if(!r.hits.includes(t)) r.hits.push(t); }); }); });
    rows.forEach(r=>{ if(!r.hits.length){ r.none=true; r.why=r.late?"사고일 후 가입":"해당 담보 없음"; } });
    /* 고객관리 계약 중 담보 정보가 없는 회사도 표시 */
    if(c) CONTRACTS.filter(k=>k.cust===c.id&&!(k.cov||[]).length).forEach(k=>{ if(!rows.has(k.insurer)){ const r=row(k.insurer); r.none=true; r.nocov=true; r.why="담보 정보 없음"; } });
    const L=[...rows.values()].sort((a,b)=>b.hits.length-a.hits.length);
    return {state:"cov",rows:L,recs:[...new Set(L.filter(r=>r.hits.length&&r.id).map(r=>r.id))]}; }
  /* 담보 정보가 없으면 가입 회사만 */
  const ks=c?CONTRACTS.filter(k=>k.cust===c.id):[];
  if(!ks.length) return {state:"nocontract",rows:[],recs:[]};
  ks.forEach(k=>{ const r=row(k.insurer); r.nocov=true; r.why=(k.product||"")+(k.kind?" · "+k.kind:""); });
  return {state:"company",rows:[...rows.values()],recs:[]}; }

/* 청구 항목이 바뀔 때마다 자동으로 넣고(최대 6곳), 이전에 자동으로 넣었던 곳 중 더는 해당 없는 곳은 뺌. 직접 고른 곳은 건드리지 않음 */
/* 예상 보험금 표에 나온 보험사(금액 계산됐거나 해당 담보 확인 필요)도 자동 선택 대상 (2026-11-23 대표 지시) */
function estRecs(){ if(!window.CE||!CE.estimate) return []; let R=null; try{ R=CE.estimate(); }catch(e){} if(!R||!R.out.length) return [];
  const D=S.docs||{}, bills=["bill","detail","pharm","outdx"].some(k=>(D[k]||[]).length), coded=(R.codes||[]).length>0, r=[];
  R.out.forEach(x=>{ const sil=/^실손/.test(x.cov), ok=(x.v>0)||(sil&&bills)||(!sil&&coded); const id=ok&&idOf(x.co); if(id&&!r.includes(id)) r.push(id); });
  return r; }
function auto(){ try{ applyDocs(); }catch(e){} const A=analyze(), c=cust(); try{ estRecs().forEach(id=>{ if(!A.recs.includes(id)) A.recs.push(id); }); }catch(e){}
  const key=[c?c.id:"",S.acc&&S.acc.type,Object.keys(S.acc&&S.acc.items||{}).filter(k=>S.acc.items[k]).sort().join(","),A.recs.join(",")].join("|");
  if(S.cpKey===key) return A; S.cpKey=key;
  const prev=S.cpAuto||[]; S.ins=S.ins.filter(id=>!prev.includes(id)||A.recs.includes(id));
  const add=[], over=[]; A.recs.forEach(id=>{ if(S.ins.includes(id)) return; if(S.ins.length<MX()){ S.ins.push(id); add.push(id); } else over.push(id); });
  S.cpAuto=prev.filter(id=>S.ins.includes(id)&&A.recs.includes(id)).concat(add);
  S.cpMsg=add.length?`자동 입력: ${add.map(id=>insBy(id).name).join(", ")}`:"";
  if(over.length) S.cpMsg+=` · ${MX()}곳 초과로 제외: ${over.map(id=>insBy(id).name).join(", ")}`;
  return A; }

function srcHTML(){ const c=cust(), I=window.CE&&CE.ins?CE.ins():null, E=S.ce||{};
  const st=I?`${E.pdfIns?"올린 PDF":"저장분"} · 계약 ${(I.contracts||[]).length}건`:(c?"저장된 보장분석 없음":"고객 선택 시 자동 불러옴");
  return `<div class="cpk-step"><b class="cpk-n">①</b><div class="cpk-c"><div class="cpk-r"><b>가입 담보</b><label class="btn sm${I?"":" primary"} cpk-btn">${I?"PDF 바꾸기":"PDF 올리기"}<input type="file" id="cp-pdf" accept=".pdf" hidden></label></div><div class="cpk-s${I?"":" err"}">${esc(st)}</div></div></div>`; }
function accHTML(){ const types=(typeof ACC_TYPES!=="undefined"&&ACC_TYPES[S.cat])||[];
  const di=docItems(), lab=k=>(RULE[k]&&RULE[k].lab)||k;
  const sug=di.length?`<div class="cpk-s" style="color:var(--accent,#0E9A72);font-weight:600">올린 서류 기준 추천: ${di.map(k=>esc(lab(k))).join(" · ")}${S.acc.type?"":" — 사고 유형을 누르면 자동 체크"}</div>`:`<div class="cpk-s">2번에 서류를 올리면 청구 항목을 추천합니다</div>`;
  return `<div class="cpk-step"><b class="cpk-n">②</b><div class="cpk-c"><b>사고 유형</b>${sug}<div class="cpk-seg">${types.map(t=>`<button class="btn sm" type="button" data-acct="${t}" aria-pressed="${S.acc.type===t}">${t}</button>`).join("")}</div>
    ${S.acc.type?`<b style="display:block;margin-top:8px">청구 항목</b><div class="itemgrid">${itemsFor().map(([k,v])=>`<label class="itemc"><input type="checkbox" data-item="${k}" ${S.acc.items[k]?"checked":""}> ${v.replace(/\s*\(.*\)$/,"")}</label>`).join("")}</div>`:""}</div></div>`; }
/* 2026-11-23 대표 지시: 보험사 칸은 한 번만 — 자동으로 넣은 보험사와 이유만 한 목록으로. 사고 유형·청구 항목은 4번 사고 상세에서 */
/* 2026-12-03 대표 지시: 홍보영상처럼 — 고객이 가입한 보험사를 손보·생보 칸으로 한눈에, 눌러서 바로 체크 · 손보 n + 생보 n = n / 6곳 */
function html(){ const A=analyze(); if(A.state==="skip") return "";
  const I=window.CE&&CE.ins?CE.ins():null, E=estBy(), MXN=MX(), c=cust();
  const pdf=`<label class="lnk cpk-pdf">${I?"보장분석 PDF 바꾸기":"보장분석 PDF 올리면 담보까지 자동 체크"}<input type="file" id="cp-pdf" accept=".pdf" hidden></label>`;
  /* 후보: 담보 분석 결과 + 고객관리 계약의 보험사 + 이미 고른 곳 */
  const C=new Map(); const put=(id,o)=>{ if(!id||typeof insBy!=="function"||!insBy(id)) return; const x=C.get(id)||{id,hits:[],prods:[],none:false}; Object.assign(x,o||{}); C.set(id,x); return x; };
  A.rows.forEach(r=>{ if(r.id) put(r.id,{hits:r.hits||[],none:!!r.none&&!r.nocov,why:r.why||""}); });
  if(c) CONTRACTS.filter(k=>k.cust===c.id).forEach(k=>{ const x=put(idOf(k.insurer)); if(x){ const t=[k.product,k.kind].filter(Boolean).join(" · "); if(t&&!x.prods.includes(t)) x.prods.push(t); } });
  S.ins.forEach(id=>put(id));
  const L=[...C.values()].sort((a,b)=>(insBy(a.id).k===insBy(b.id).k?0:insBy(a.id).k==="son"?-1:1)||(b.hits.length-a.hits.length));
  const why=x=>{ const g=E&&E.get(x.id), T=[]; if(g) g.L.forEach(v=>T.push(`${v.cov}${v.v>0?" "+won(v.v):""}`)); x.hits.forEach(t=>{ if(!T.some(v=>v.startsWith(t.split(" ")[0]))) T.push(t); });
    if(T.length) return T.slice(0,2).join(" · ")+(T.length>2?` 외 ${T.length-2}`:""); if(x.none) return x.why||"해당 담보 없음"; if(x.prods.length) return x.prods.slice(0,2).join(", "); return "직접 추가"; };
  const ns=S.ins.filter(id=>insBy(id).k==="son").length, nl=S.ins.length-ns, full=S.ins.length>=MXN;
  const tile=x=>{ const i=insBy(x.id), on=S.ins.includes(x.id), son=i.k==="son", auto=(S.cpAuto||[]).includes(x.id);
    return `<button type="button" class="cpk-t${on?" on":""}${x.none&&!on?" dim":""}${son?" son":" life"}" data-ins="${x.id}" aria-pressed="${on}" ${!on&&full?'aria-disabled="true"':""}><span class="cpk-ck">${on?"✓":""}</span><span class="cpk-tn"><b>${esc(i.name)}</b><small>${esc(why(x))}</small></span><span class="cpk-k">${son?"손보":"생보"}</span>${auto&&on?'<span class="cpk-a">자동</span>':""}</button>`; };
  const head=`<div class="cpk-h"><b>청구할 보험사</b><span class="cpk-cnt"><em class="s">손보 ${ns}</em> + <em class="l">생보 ${nl}</em> = <b>${S.ins.length}곳</b> / 최대 ${MXN}곳</span></div>`;
  const over=(S.cpMsg||"").includes("초과")?`<p class="cpk-s err" style="margin:6px 0 0">${esc(S.cpMsg.split(" · ").filter(x=>/초과/.test(x)).join(""))}</p>`:"";
  const off=L.filter(x=>!S.ins.includes(x.id)&&!x.none).length;
  const body=L.length?`<div class="cpk-g">${L.map(tile).join("")}</div>`:`<p class="cpk-s" style="margin:8px 0 0">${c?"고객관리에 이 고객의 보험계약이 없습니다. 아래에서 보험사를 추가하세요.":"1번에서 고객을 고르면 가입한 보험사가 여기에 나옵니다."}</p>`;
  const note=I?"담보 이름 기준 자동 체크 · 지급은 약관·심사 기준":(L.length?"담보 정보가 없어 자동 체크는 하지 않았습니다 · 눌러서 고르세요":"");
  return `<div class="cpk-box" id="cpk-box">${head}${body}${over}
    <div class="cpk-r" style="margin-top:10px"><button type="button" class="btn sm" data-insmode="manual">+ 다른 보험사 추가</button>${off&&!full?`<button type="button" class="btn sm" data-cpall="1">보이는 보험사 모두 체크</button>`:""}${pdf}</div>${note?`<div class="cpk-s" style="margin-top:4px">${note}</div>`:""}</div>`; }
document.addEventListener("click",e=>{ if(!e.target.closest("[data-cpall]")) return; const box=document.getElementById("cpk-box"); if(!box) return;
  [...box.querySelectorAll(".cpk-t:not(.on):not(.dim)")].forEach(b=>{ const id=b.dataset.ins; if(S.ins.length<MX()&&!S.ins.includes(id)) S.ins.push(id); }); if(typeof renderStep==="function") renderStep(); });
(function(){ const st=document.createElement("style"); st.textContent=`
.cpk-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.cpk-h>b{font-size:15px}
.cpk-cnt{font-size:13px;font-weight:700;background:#FFF3BF;color:#5C4400;border-radius:99px;padding:4px 12px}.cpk-cnt em{font-style:normal}.cpk-cnt em.s{color:#0B7A57}.cpk-cnt em.l{color:#1C6FC4}
.cpk-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin-top:10px}
.cpk-t{position:relative;display:flex;align-items:center;gap:10px;min-height:58px;padding:8px 12px;border:2px solid #DCE5E1;border-radius:14px;background:#fff;font:inherit;text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.cpk-t:hover{border-color:#9FB8AF}.cpk-t.son.on{border-color:#12B886;background:#F0FBF6}.cpk-t.life.on{border-color:#4DABF7;background:#EFF7FF}
.cpk-t.dim{opacity:.55}.cpk-t[aria-disabled=true]{opacity:.45;cursor:not-allowed}
.cpk-ck{flex:none;width:24px;height:24px;border-radius:7px;border:2px solid #B7C6C0;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#fff}
.cpk-t.son.on .cpk-ck{background:#12B886;border-color:#12B886}.cpk-t.life.on .cpk-ck{background:#4DABF7;border-color:#4DABF7}
.cpk-tn{flex:1;min-width:0;display:flex;flex-direction:column}.cpk-tn b{font-size:14.5px}.cpk-tn small{font-size:12px;color:#5A6B66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cpk-k{flex:none;font-size:11.5px;font-weight:800;color:#fff;border-radius:99px;padding:2px 9px}.cpk-t.son .cpk-k{background:#12B886}.cpk-t.life .cpk-k{background:#4DABF7}
#cpk-box>.cpk-r{justify-content:flex-start;gap:8px;flex-wrap:wrap}#cpk-box .cpk-pdf{margin-left:auto}
.cpk-a{position:absolute;top:-8px;right:10px;font-size:10.5px;font-weight:800;background:#FFD43B;color:#3A2E00;border-radius:99px;padding:1px 7px}`; document.head.appendChild(st); })();
/* 발송 화면·확인 창에서 보험사별 해당 담보 */
function hitsOf(id){ const A=analyze(); const r=A.rows.find(x=>x.id===id); return r?r.hits:[]; }

/* ---------- 예상 보험금 (claimest.js 결과를 보험사별로) ---------- */
function estBy(){ if(!window.CE||!CE.estimate) return null; let R=null; try{ R=CE.estimate(); }catch(e){ R=null; } if(!R||!R.out.length) return null;
  const m=new Map(); R.out.forEach(x=>{ const id=idOf(x.co); const k=id||x.co; const a=m.get(k)||{id,co:x.co,L:[]}; a.L.push(x); m.set(k,a); }); return m; }

/* ---------- 창 공통 ---------- */
function modal(id,inner){ const old=document.getElementById(id); if(old) old.remove();
  const w=document.createElement("div"); w.id=id; w.className="cp-m"; w.setAttribute("role","dialog"); w.setAttribute("aria-modal","true"); w.innerHTML=`<div class="cp-mb">${inner}</div>`;
  document.body.appendChild(w); return w; }

/* ② 발송 전 확인: Promise<boolean> */
function confirmSend(o){ o=o||{}; return new Promise(res=>{
  const pg=allFiles().length+2, items=(typeof itemsFor==="function"?itemsFor():[]).filter(([k])=>S.acc.items[k]).map(([,v])=>v), E=estBy();
  const acct={auto:"자동이체 계좌",paid:"자동이체 계좌",saved:"저장된 계좌",new:"새로 입력한 계좌"}[S.acc.acct]||"-";
  const rows=S.ins.map(id=>{ const i=insBy(id), h=hitsOf(id), e=E&&E.get(id), v=e?e.L.reduce((a,x)=>a+(x.v||0),0):0;
    return `<tr><td><b>${esc(i.name)}</b>${h.length?`<div class="note">${esc(h.slice(0,2).join(" · "))}${h.length>2?` 외 ${h.length-2}`:""}</div>`:""}</td><td class="num">${esc(faxOf(id)||"번호 없음")}</td><td class="num">${pg}장</td><td class="num">${v?won(v):"-"}</td></tr>`; }).join("");
  const w=modal("cp-confirm",`<h2>발송 전 마지막 확인</h2>
    <p class="cp-warn">${o.live?"실제 팩스로 보험사에 접수됩니다. 보낸 뒤에는 되돌릴 수 없습니다.":"체험 모드입니다. 실제 팩스는 나가지 않습니다."}</p>
    <dl class="cp-dl"><dt>고객</dt><dd>${esc(S.cl.name||"")} · <span class="num">${esc(typeof maskRrn==="function"&&S.cl.rrn?maskRrn(S.cl.rrn):"")}</span> · ${esc(S.cl.phone||"")}</dd>
      <dt>청구</dt><dd>${esc(typeof catLabel==="function"?catLabel():"")} ${esc(S.acc.type||"")}${S.acc.date?" · 사고일 "+esc(S.acc.date):""}${items.length?"<br>"+esc(items.join(", ")):""}</dd>
      <dt>받을 계좌</dt><dd>${esc(acct)}</dd><dt>첨부</dt><dd>서류 ${allFiles().length}장 + 청구서·동의서 → 보험사당 ${pg}장</dd></dl>
    <div class="tbl-wrap"><table class="cp-t"><thead><tr><th>보험사 (${S.ins.length}곳)</th><th>받는 팩스</th><th>장수</th><th>예상 금액</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${o.use?`<p class="note" style="margin:8px 0 0">${esc(o.use)}</p>`:""}
    <label class="cp-chk"><input type="checkbox" id="cp-ok"> 고객 정보·보험사·팩스번호·서류를 확인했습니다</label>
    <div class="cp-a"><button type="button" class="btn" data-cp="no">취소</button><button type="button" class="btn primary" data-cp="yes" disabled>확인·발송</button></div>`);
  const chk=w.querySelector("#cp-ok"), y=w.querySelector('[data-cp="yes"]');
  const done=v=>{ w.remove(); document.removeEventListener("keydown",kd); res(v); }, kd=e=>{ if(e.key==="Escape") done(false); };
  chk.addEventListener("change",()=>{ y.disabled=!chk.checked; });
  w.addEventListener("click",e=>{ const b=e.target.closest("[data-cp]"); if(b){ if(b.dataset.cp==="yes"&&!chk.checked) return; done(b.dataset.cp==="yes"); } else if(e.target===w) done(false); });
  document.addEventListener("keydown",kd); setTimeout(()=>chk.focus(),0); }); }

/* ③ 발송 후 예상 보험금 */
function afterSend(ids){ const E=estBy(), sent=(ids&&ids.length?ids:S.ins).slice();
  let body="", tot=0;
  if(E){ const L=sent.map(id=>E.get(id)).filter(Boolean);
    if(L.length){ body=L.map(g=>{ const s=g.L.reduce((a,x)=>a+(x.v||0),0); tot+=s;
      return `<tr class="cp-co"><td colspan="2"><b>${esc(g.co)}</b></td><td class="num"><b>${s?won(s):"확인 필요"}</b></td></tr>`+g.L.map(x=>`<tr><td>${esc(x.cov)}</td><td class="note">${esc(x.why||"")}</td><td class="num">${x.v!=null&&x.v?won(x.v):'<span class="note">확인 필요</span>'}</td></tr>`).join(""); }).join("");
      const miss=sent.filter(id=>!E.get(id)).map(id=>insBy(id).name); if(miss.length) body+=`<tr><td colspan="3" class="note">${esc(miss.join(", "))}: 이번 서류·항목으로 계산된 담보 없음</td></tr>`; } }
  const w=modal("cp-after",`<h2>발송 접수 · 예상 보험금</h2>
    <p class="note" style="margin:0 0 8px">${esc(S.cl.name||"")} 고객 · ${sent.map(id=>esc(insBy(id).name)).join(", ")} ${sent.length}곳</p>${S.lastSec?`<div class="cp-time"><b>${S.lastSec>=60?Math.floor(S.lastSec/60)+"분 ":""}${S.lastSec%60}초</b><span>청구서 작성 시작부터 ${sent.length}곳 동시 접수까지</span></div>`:""}
    ${body?`<div class="tbl-wrap"><table class="cp-t"><thead><tr><th>담보</th><th>근거</th><th>예상 금액</th></tr></thead><tbody>${body}</tbody>
      <tfoot><tr><td colspan="2"><b>금액이 나온 것 합계</b></td><td class="num"><b>${won(tot)}</b></td></tr></tfoot></table></div>`
      :`<p class="note">가입 담보 정보나 영수증·진단 내용이 없어 예상 금액을 계산하지 못했습니다. 고객관리에 보장분석을 저장하고 서류 글자 읽기를 하면 다음부터 표시됩니다.</p>`}
    <p class="cp-warn" style="margin-top:10px">상담용 예상 금액입니다. 실제 지급은 약관과 보험사 심사(면책·감액기간, 보장개시일, 고지 여부, 중복 실손 비례보상 등)로 정해집니다.</p>
    <div class="cp-a"><button type="button" class="btn" data-cp="alim">청구접수 알림톡 보내기</button><button type="button" class="btn primary" data-cp="close">닫기</button></div>`);
  w.addEventListener("click",e=>{ const b=e.target.closest("[data-cp]"); if(!b&&e.target!==w) return; w.remove(); if(b&&b.dataset.cp==="alim"){ const a=document.getElementById("cl-alim"); if(a) a.click(); } }); }

const css=document.createElement("style");
css.textContent=`.cpk-box{text-align:left;margin:10px 0 12px;width:auto;max-width:none;box-shadow:none;display:block;padding:12px 14px;border:1px solid var(--line,#D6E6DF);border-radius:12px;background:#F4FBF8}
.cpk-box p{text-align:left}.cpk-pdf{cursor:pointer;font-size:12.5px;white-space:nowrap}.cpk-step{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px dashed #CFE3DA}.cpk-step:first-child{border-top:0;padding-top:0}.cpk-box .itemgrid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}.cpk-box{font-size:13px}.cpk-box b{font-size:13.5px}.cpk-c{flex:1;min-width:0}.cpk-r{display:flex;align-items:center;justify-content:space-between;gap:8px}.cpk-btn{white-space:nowrap;flex:none;display:inline-flex;align-items:center;height:30px;min-height:0;padding:0 12px;line-height:1;font-size:12.5px}.cpk-box .cp-t td{white-space:normal;word-break:keep-all;padding:7px 6px}.cpk-box .cp-t td:first-child{width:30%}.cpk-box .cp-t .cp-act{white-space:nowrap;width:1%}.cpk-s{font-size:12px;color:var(--muted,#5B6B66);margin-top:2px}.cpk-s.err{color:#B45309}.cpk-seg{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.cpk-seg .btn{white-space:nowrap;font-size:13px;padding:6px 12px;min-height:0}.cpk-box .itemc{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:7px 9px}.cpk-box .cp-msg{font-size:12.5px}.cpk-list{margin-top:6px}.cpk-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #E3EEE9}.cpk-row.no{opacity:.6}.cpk-co{flex:1;min-width:0}.cpk-row .btn{white-space:nowrap;flex:none;font-size:12.5px;padding:5px 12px;min-height:0}.cpk-on{color:var(--accent,#0E9A72);border-color:var(--accent,#0E9A72)}.cpk-n{color:var(--accent,#0E9A72);font-size:14px}.cp-h{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline}.cp-msg{margin:6px 0 0;font-size:13.5px;color:var(--accent,#0E9A72);font-weight:600}
.cp-t{width:100%;font-size:12.5px;text-align:left}.cp-t td,.cp-t th{vertical-align:top}.cp-t tr.cp-no td{opacity:.65}.cp-t .cp-act{white-space:nowrap;text-align:right}.cp-t tr.cp-co td{background:#F2F8F5}
.cp-m{position:fixed;inset:0;z-index:9998;display:grid;place-items:center;background:rgba(10,30,25,.45);padding:14px}
.cp-mb{background:#fff;color:#17211E;border-radius:16px;max-width:620px;width:100%;max-height:90vh;overflow:auto;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.25)}
.cp-mb h2{margin:0 0 8px;font-size:19px}.cp-warn{margin:0 0 10px;padding:8px 10px;border-radius:8px;background:#FFF4E5;color:#9A3412;font-size:13px}
.cp-dl{display:grid;grid-template-columns:76px 1fr;gap:4px 10px;margin:0 0 10px;font-size:13.5px}.cp-dl dt{color:#5B6B66}.cp-dl dd{margin:0}
.cp-chk{display:flex;gap:8px;align-items:center;margin:12px 0 0;padding:10px;border:2px solid var(--accent,#0E9A72);border-radius:10px;font-weight:600;font-size:14px;cursor:pointer}
.cp-chk input{width:20px;height:20px}.cp-time{display:flex;align-items:baseline;gap:8px;margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#E9F7F1}.cp-time b{font-size:22px;color:#0E7A5F}.cp-time span{font-size:12.5px;color:#3B4A45}
.cp-a{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.cp-a .btn[disabled]{opacity:.45;cursor:not-allowed}`;
document.head.appendChild(css);

window.CP={html,auto,analyze,confirmSend,afterSend,hitsOf};
})();
