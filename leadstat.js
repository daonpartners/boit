/* 보잇 · 고객잇기(랜딩페이지) › [📊 성과] 탭 (2026-12-03 대표 지시: 랜딩·이벤트로 들어온 상담을 주 기능으로)
   페이지별로 조회 → 신청 → 고객등록 → 계약 이 몇 명인지 한 표로.
   - 조회: boit_views (서버 apply act:view 가 하루 단위로 셈. 같은 접속이 30분 안에 다시 열면 1번)
   - 신청: LEADS (신청 DB). ev(이벤트·랜딩 ID) → 없으면 출처 글자('이벤트: 제목')로 연결
   - 고객등록: 신청 상태 '고객등록' 또는 같은 휴대폰번호 고객이 있음 / 계약: 그 고객에게 보험계약이 1건 이상 */
(function(){
"use strict";
if(typeof LEADS==="undefined") return;
const q=s=>document.querySelector(s);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dig=p=>String(p||"").replace(/\D/g,"");
let DAYS=30, VIEWS=null, VAT=0, VERR=false;

function host(){ const h=q("#leads-host"); if(!h) return null; let b=q("#lpst"); if(!b){ b=document.createElement("div"); b.id="lpst"; b.hidden=true; h.appendChild(b); } return b; }
function sync(){ const b=host(); if(!b) return; const sec=q('section[data-view="leads"]'), on=window.LPTAB==="stat"&&!!sec&&!sec.hidden; if(b.hidden!==!on) b.hidden=!on; if(on) draw(); }

async function loadViews(force){ if(!force&&VIEWS&&Date.now()-VAT<60e3) return;
  VIEWS={}; VERR=false; VAT=Date.now();
  try{ if(typeof CLOUD==="undefined"||!CLOUD.sb||!CLOUD.user) { VERR=true; return; }
    const from=new Date(Date.now()-366*864e5).toISOString().slice(0,10);
    const {data,error}=await CLOUD.sb.from("boit_views").select("k,day,n").gte("day",from).limit(5000);
    if(error){ VERR=true; return; } (data||[]).forEach(r=>{ (VIEWS[r.k]=VIEWS[r.k]||[]).push(r); }); }catch(e){ VERR=true; } }
const vsum=(k,from)=>(VIEWS&&VIEWS[k]||[]).filter(r=>r.day>=from).reduce((a,r)=>a+(r.n||0),0);

function rows(from){
  const evs=(Array.isArray(ME.events)?ME.events:[]).map(e=>({k:"ev:"+e.id,id:e.id,kind:"이벤트",title:e.title||"(제목 없음)"}));
  const lps=(Array.isArray(ME.lands)?ME.lands:[]).map(e=>({k:"ev:"+e.id,id:e.id,kind:"홍보 랜딩",title:e.title||"(제목 없음)"}));
  const R=[{k:"hp",kind:"개인페이지",title:"내 개인페이지"},{k:"apply",kind:"고객 동의 링크",title:"보장분석 설계 동의"},...evs,...lps];
  R.forEach(r=>r.L=[]);
  const other={};
  LEADS.filter(x=>(x.date||"")>=from).forEach(x=>{ let r=null;
    if(x.ev) r=R.find(y=>y.id===x.ev);
    if(!r&&/^이벤트: /.test(x.src||"")){ const t=x.src.slice(5); r=R.find(y=>y.id&&y.title===t); }
    if(!r&&(!x.src||x.src==="상담신청 링크"||x.src==="고객 동의 링크"||x.src==="상담접수")) r=R[1];
    if(!r){ const t=x.src||"기타"; r=other[t]=other[t]||{k:"",kind:t==="직접입력"?"직접 입력":"기타",title:t.replace(/^이벤트: /,""),L:[]}; }
    r.L.push(x); });
  const all=R.concat(Object.values(other));
  all.forEach(r=>{ r.v=r.k?vsum(r.k,from):null; r.n=r.L.length;
    r.reg=0; r.ct=0;
    r.L.forEach(x=>{ const d=dig(x.phone), c=d&&CUSTOMERS.find(c=>dig(c.phone)===d);
      if(x.status==="고객등록"||c) r.reg++;
      if(c&&CONTRACTS.some(k=>k.cust===c.id)) r.ct++; }); });
  return all.filter(r=>r.n||r.v||r.k==="hp"||r.k==="apply"); }

const pct=(a,b)=>b?Math.round(a/b*1000)/10+"%":"—";
async function draw(){ const b=host(); if(!b||b.hidden) return;
  if(!VIEWS) b.innerHTML='<p class="note" style="padding:14px">불러오는 중…</p>';
  await loadViews(); if(b.hidden) return;
  const from=new Date(Date.now()+9*3600e3-(DAYS-1)*864e5).toISOString().slice(0,10);
  const R=rows(from), T=R.reduce((a,r)=>({v:a.v+(r.v||0),n:a.n+r.n,reg:a.reg+r.reg,ct:a.ct+r.ct}),{v:0,n:0,reg:0,ct:0});
  const max=Math.max(1,...R.map(r=>r.n));
  b.innerHTML=`<div class="ls-top"><div><h2 style="margin:0">성과</h2><p class="note" style="margin:2px 0 0">어떤 페이지·이벤트에서 고객이 들어와 계약까지 갔는지 봅니다.</p></div>
    <div class="ls-per" role="group" aria-label="기간">${[[30,"최근 30일"],[90,"90일"],[365,"1년"]].map(([d,t])=>`<button type="button" data-lsd="${d}" aria-pressed="${d===DAYS}">${t}</button>`).join("")}</div></div>
  <div class="ls-k">${[["조회",VERR?"—":T.v,"#1C4FA0","#E6F1FF"],["신청",T.n,"#0E7A5F","#E3F4EE"],["고객등록",T.reg,"#7A4BD1","#F0EAFC"],["계약",T.ct,"#B4530F","#FFEBDC"]].map(([t,n,c,bg],i)=>`<div class="ls-kc" style="--c:${c};--bg:${bg}"><span>${t}</span><b>${n}</b>${i===1?`<small>조회 대비 ${VERR?"—":pct(T.n,T.v)}</small>`:i===2?`<small>신청 대비 ${pct(T.reg,T.n)}</small>`:i===3?`<small>신청 대비 ${pct(T.ct,T.n)}</small>`:"<small>열어 본 횟수</small>"}</div>`).join('<i class="ls-ar" aria-hidden="true">›</i>')}</div>
  <div class="ls-tbl" role="table" aria-label="페이지별 성과"><div class="ls-r ls-h" role="row"><span role="columnheader">페이지</span><span role="columnheader">조회</span><span role="columnheader">신청</span><span role="columnheader">신청률</span><span role="columnheader">고객등록</span><span role="columnheader">계약</span></div>
  ${R.map(r=>`<div class="ls-r" role="row"><span role="cell" class="ls-nm"><em>${E(r.kind)}</em><b title="${E(r.title)}">${E(r.title)}</b>${r.n?`<i class="ls-bar" style="width:${Math.round(r.n/max*100)}%"></i>`:""}</span><span role="cell">${r.v==null||VERR?"—":r.v}</span><span role="cell"><b>${r.n}</b></span><span role="cell">${r.v&&!VERR?pct(r.n,r.v):"—"}</span><span role="cell">${r.reg}</span><span role="cell"${r.ct?' class="ls-ct"':""}>${r.ct}</span></div>`).join("")}</div>
  <p class="note" style="margin:8px 2px 0">조회수는 2026-12-03부터 셉니다. 같은 사람이 30분 안에 다시 열면 1번으로 셉니다. 계약은 신청한 휴대폰번호로 등록된 고객에게 보험계약이 있으면 1로 셉니다.</p>`; }

document.addEventListener("click",e=>{ const t=e.target;
  const d=t.closest("[data-lsd]"); if(d){ DAYS=+d.dataset.lsd; draw(); return; }
  if(t.closest("[data-lptab]")) setTimeout(sync,40); });
const sec=q('section[data-view="leads"]'); if(sec) new MutationObserver(()=>setTimeout(sync,40)).observe(sec,{attributes:true,attributeFilter:["hidden"]});

const css=document.createElement("style"); css.textContent=`
#lpst{margin-top:10px}.ls-top{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap}
.ls-per{display:flex;border:1.5px solid #CFDCD7;border-radius:99px;overflow:hidden}.ls-per button{border:0;background:#fff;font:inherit;font-size:13.5px;font-weight:700;padding:8px 14px;min-height:38px;cursor:pointer;color:#3C4A46}.ls-per button[aria-pressed=true]{background:#0E7A5F;color:#fff}
.ls-k{display:flex;align-items:stretch;gap:6px;margin-top:12px}.ls-kc{flex:1;min-width:0;background:var(--bg);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}.ls-kc span{font-size:13px;font-weight:700;color:var(--c)}.ls-kc b{font-size:26px;color:var(--c);line-height:1.15}.ls-kc small{font-size:12px;color:#4A5753}
.ls-ar{align-self:center;font-style:normal;color:#9AA6A2;font-size:20px}
.ls-tbl{margin-top:12px;border:1px solid #DCE5E1;border-radius:14px;overflow:hidden;background:#fff}
.ls-r{display:grid;grid-template-columns:minmax(0,3fr) repeat(5,minmax(52px,1fr));align-items:center;border-top:1px solid #EEF2F0;font-size:14px}.ls-r>span{padding:9px 10px;text-align:right}.ls-r>span:first-child{text-align:left}
.ls-h{border-top:0;background:#F4F7F6;font-size:12.5px;font-weight:700;color:#4A5753}
.ls-nm{position:relative;display:flex;flex-direction:column;min-width:0}.ls-nm em{font-style:normal;font-size:11.5px;color:#6B7A75;font-weight:700}.ls-nm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}
.ls-bar{display:block;height:4px;border-radius:99px;background:#0E7A5F;opacity:.55;margin-top:4px;min-width:2px}.ls-ct{color:#B4530F;font-weight:800}
@media(max-width:760px){.ls-k{flex-wrap:wrap}.ls-ar{display:none}.ls-kc{flex:1 1 40%}.ls-r{grid-template-columns:minmax(0,2fr) repeat(5,minmax(38px,1fr));font-size:12.5px}.ls-r>span{padding:8px 5px}}`;
document.head.appendChild(css);
})();
