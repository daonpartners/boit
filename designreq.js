/* 보잇 · 설계의뢰 (2026-12-01 대표 지시)
   - 설계사마다 매니저가 다르고 자주 바뀜 → 매니저 여러 명 저장, 보낼 때 고름 (ME.mgrs)
   - 현장 방식 그대로: 고객 이름(생년월일) + 병력 등을 한 덩어리 글로 만들어 매니저에게 카톡으로 보냄
     → [복사하기] 후 카톡 대화방에 붙여넣기 / 휴대폰은 [공유] 로 카톡 바로 / [문자로]
   - 보잇은 글만 만들어 주고 직접 보내지 않음(설계사 본인 카톡·문자로 전송)
   - 의뢰 기록(ME.dreq)에는 고객 이름·생년월일·상품·매니저·상태만 남기고 병력 글은 저장하지 않음 */
(function(){
"use strict";
if(typeof ME==="undefined") return;
const $=s=>document.querySelector(s), esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dg=s=>String(s||"").replace(/\D/g,"");
const save=()=>{ try{ if(typeof cloudSave==="function") cloudSave(true); }catch(_){} };
const pop=o=>(window.csPop?window.csPop(o):(o&&alert(o.title+(o.sub?"\n"+o.sub:""))));
const okPop=(t,s)=>pop({kind:"ok",title:t,sub:s||"",btns:[{t:"확인",primary:true}]});
if(typeof cloudSnap==="function"){ const orig=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=orig.apply(this,arguments); if(s&&s.me){ s.me.mgrs=ME.mgrs||[]; s.me.dreq=(ME.dreq||[]).slice(0,300); } return s; }; }
const PRODS=["암·뇌·심","실손","간병·치매","수술비","운전자","어린이","종신","연금","치아","화재·배상","자동차","기타"];
const ST=["의뢰함","설계서 받음","고객 제안","계약","보류"], FLOW=ST.slice(0,4);
const MOB=!!navigator.share&&/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const NEXT={"의뢰함":"설계서 받았어요","설계서 받음":"고객에게 제안했어요","고객 제안":"계약됐어요"};
/* 계약 자동 표시: 의뢰한 날 이후 시작일로 그 고객 계약이 등록되면 '계약' */
function autoSt(){ let ch=0; (ME.dreq||[]).forEach(h=>{ if(h.cust==null&&h.name){ const L=(typeof CUSTOMERS!=="undefined"?CUSTOMERS:[]).filter(c=>c.name===h.name); if(L.length===1){ h.cust=L[0].id; ch=1; } }
  if(h.cust==null||h.st==="계약"||h.st==="보류"||typeof CONTRACTS==="undefined") return;
  if(CONTRACTS.some(k=>k.cust===h.cust&&String(k.start||"")>=String(h.at||"").slice(0,10))){ h.st="계약"; h.auto=1; ch=1; } }); if(ch) save(); }
const F={cust:null,name:"",birth:"",sex:"",job:"",prods:[],budget:"",hx:"",memo:"",mgr:null};
const d8=v=>{ const s=dg(v); return s.length===8?`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6)}`:v; };
const age=b=>{ const m=String(b||"").match(/^(\d{4})-(\d{2})-(\d{2})$/); if(!m) return ""; const n=new Date(Date.now()+9*3600e3); let a=n.getUTCFullYear()-m[1]; if(n.getUTCMonth()+1<+m[2]||(n.getUTCMonth()+1==+m[2]&&n.getUTCDate()<+m[3])) a--; return a; };
const mgrs=()=>(ME.mgrs=ME.mgrs||[]);
function text(){ const a=age(F.birth), m=mgrs().find(x=>x.id===F.mgr);
  return [`[설계의뢰] 매니저님, 설계 부탁드립니다.`,
    `■ 고객: ${F.name||"(이름)"}${F.birth?` (${F.birth.replace(/-/g,".")}${a!==""?` · 만 ${a}세`:""})`:""}${F.sex?` · ${F.sex}`:""}`,
    F.job?`■ 직업: ${F.job}`:"", F.prods.length?`■ 원하는 보장: ${F.prods.join(", ")}`:"", F.budget?`■ 예산: 월 ${F.budget}`:"",
    `■ 병력·고지사항: ${F.hx.trim()?"\n"+F.hx.trim():"없음"}`, F.memo.trim()?`■ 요청사항: ${F.memo.trim()}`:"",
    `— ${[ME.name,ME.company,ME.phone].filter(Boolean).join(" · ")}`].filter(Boolean).join("\n"); }
function mount(){
  const ch=document.querySelector('section[data-view="cust"] [data-cardcust]');
  if(ch&&!document.querySelector("[data-drfor]")) ch.insertAdjacentHTML("beforebegin",'<button class="btn" type="button" data-drfor="1">✍ 설계의뢰</button>');
  if(!$('section[data-view="designreq"]')){ const ref=$('section[data-view="insdesk"]'); if(!ref) return;
    ref.insertAdjacentHTML("beforebegin",'<section data-view="designreq" hidden><div class="row between"><div><h1>설계의뢰</h1></div><span class="note">고객 정보·병력을 정리해 내 매니저에게 카톡으로 보냅니다</span></div><div id="dr-root" style="margin-top:12px"></div></section>'); }
  const nav=document.querySelector('nav [data-go="disclose"]');
  if(nav&&!document.querySelector('nav [data-go="designreq"]')) nav.insertAdjacentHTML("afterend",'<button data-go="designreq"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/></svg><span>설계의뢰</span></button>');
}
function custList(q){ q=dg(q)||String(q||"").trim(); if(!q||typeof CUSTOMERS==="undefined") return [];
  return CUSTOMERS.filter(c=>(c.name||"").includes(q)||dg(c.phone).endsWith(q)).slice(0,8); }
function pick(c){ F.cust=c.id; F.name=c.name||""; F.birth=c.birth||""; F.job=c.job||"";
  const r=dg(c.rrn7||""); F.sex=r.length===7?(/[1357]/.test(r[6])?"남":"여"):F.sex; render(); }
function fit(){ const o=$("#dr-out"); if(!o) return; o.style.minHeight="0"; o.style.minHeight=Math.max(200,o.scrollHeight+4)+"px"; }
function render(){ setTimeout(fit,0); const root=$("#dr-root"); if(!root) return; if(!$("#dr-css")){ const s=document.createElement("style"); s.id="dr-css"; s.textContent=CSS; document.head.appendChild(s); }
  if(F.mgr==null){ const d=mgrs().find(x=>x.def)||mgrs()[0]; F.mgr=d?d.id:null; }
  autoSt(); const H=(ME.dreq||[]);
  root.innerHTML=`<div class="dr-two"><div class="panel dr-l">
    <h2>① 고객</h2>
    <div class="field"><label>저장된 고객에서 찾기 <small class="note">(없으면 아래에 바로 입력)</small></label><input id="dr-q" placeholder="고객 이름 또는 전화번호 뒷자리" autocomplete="off"><div id="dr-hits"></div></div>
    <div class="dr-g3"><div class="field"><label class="dr-req">이름</label><input data-dr="name" value="${esc(F.name)}" autocomplete="off"></div>
      <div class="field"><label class="dr-req">생년월일</label><input data-dr="birth" value="${esc(F.birth)}" placeholder="19800101" inputmode="numeric" maxlength="10" autocomplete="off"></div>
      <div class="field"><label>성별</label><div class="dr-seg">${["남","여"].map(x=>`<button type="button" data-drsex="${x}" class="${F.sex===x?"on":""}">${x}</button>`).join("")}</div></div>
    <div class="field"><label>직업</label><input data-dr="job" value="${esc(F.job)}" autocomplete="off"></div><div class="field"><label>예산 (월)</label><input data-dr="budget" value="${esc(F.budget)}" placeholder="예: 10만원" autocomplete="off"></div></div>
    <h2>② 원하는 보장</h2><div class="dr-chips">${PRODS.map(p=>`<button type="button" data-drp="${p}" class="${F.prods.includes(p)?"on":""}">${p}</button>`).join("")}</div>
    <h2>③ 병력·고지사항 <small class="note">병력고지의무 체크 결과를 복사해 붙여넣으세요</small></h2>
    <textarea data-dr="hx" rows="3" placeholder="예) 2024.03 고혈압 진단·투약 중&#10;2023.08 대장용종 제거(내시경)">${esc(F.hx)}</textarea>
    <div class="field"><label>요청사항</label><textarea data-dr="memo" rows="1" placeholder="예: 간편보험도 같이 비교, 갱신형 제외">${esc(F.memo)}</textarea></div>
  </div><div class="dr-r">
    <div class="panel"><h2 style="margin:0 0 6px">④ 보낼 글 <span class="dr-edit">✏️ 직접 고쳐 쓸 수 있어요</span></h2><textarea id="dr-out" rows="9" title="눌러서 글을 직접 고칠 수 있습니다">${esc(text())}</textarea>
      <div class="dr-send"><button type="button" class="btn dr-kakao" data-drgo="kakao">💬 카톡으로 의뢰하기</button></div>
      <p class="dr-how">${MOB?`<b>노란 버튼</b> → 공유 창에서 <b>카카오톡</b> → <b>매니저 방</b> 고르고 전송`:`<b>노란 버튼</b>(자동 복사) → 카톡 <b>매니저 방</b> → <b>Ctrl+V</b> → 전송`}</p>
      <p class="note dr-fine">병력은 고객 동의 범위에서만 보내세요 · 의뢰 기록에 병력은 남기지 않습니다</p></div>
    <div class="panel"><h2 style="margin:0 0 8px">의뢰 진행판 <small class="note">${H.length}건</small></h2>
      <div class="dr-sum">${FLOW.map((s,k)=>`<div class="dr-sb s${k}"><b>${H.filter(h=>h.st===s).length}</b><span>${s}</span></div>`).join('<i class="dr-ar">›</i>')}</div>
      <div class="dr-add"><input id="dr-addn" placeholder="카톡으로 직접 보낸 건: 고객 이름" autocomplete="off"><button type="button" class="btn sm" data-dradd="1">+ 직접 추가</button></div>
      <div class="dr-hist">${H.slice(0,30).map((h,i)=>{ const k=FLOW.indexOf(h.st), hold=h.st==="보류", done=h.st==="계약";
        return `<div class="dr-h${hold?" hold":""}"><div class="dr-ht"><span class="dr-d">${esc(String(h.at).slice(5,10).replace("-","."))}</span><b>${esc(h.name)}</b><span class="dr-badge s${hold?"h":k}">${esc(h.st)}${h.auto?" (자동)":""}</span><span class="note">${esc(h.prods||"")}</span></div>
        <div class="dr-act">${done||hold?"":`<button type="button" class="dr-next s${k+1}" data-drnext="${i}">✓ ${NEXT[h.st]}</button>`}<span class="dr-mini">${k>0||hold?`<button type="button" class="lnk" data-drback="${i}">되돌리기</button>`:""}${done||hold?"":`<button type="button" class="lnk" data-drhold="${i}">보류</button>`}</span></div></div>`; }).join("")||`<p class="note dr-empty">의뢰하면 여기에 쌓입니다. 설계서를 받으면 <b>✓ 버튼 한 번</b>만 누르세요. 계약은 그 고객 계약을 등록하면 자동으로 바뀝니다.</p>`}</div></div>
  </div></div>`; }
function mgrEdit(id){ const m=mgrs().find(x=>x.id===id)||{};
  pop({kind:"ask",title:id?"매니저 수정":"매니저 추가",btns:[{t:"취소"}]}); const w=$("#cs-pop .cp-box"); if(!w) return;
  const b=document.createElement("div"); b.className="dr-mf"; b.innerHTML=`<div class="field"><label>이름</label><input id="drm-n" value="${esc(m.name||"")}"></div><div class="field"><label>소속 (선택)</label><input id="drm-o" value="${esc(m.org||"")}" placeholder="예: 다온지사 설계매니저"></div><div class="field"><label>휴대폰 (선택 · [문자로] 보낼 때만)</label><input id="drm-p" value="${esc(m.phone||"")}" inputmode="tel"></div><label class="row note" style="gap:6px"><input type="checkbox" id="drm-d" ${m.def||!mgrs().length?"checked":""}> 기본 매니저로</label>
    <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn primary" id="drm-ok">저장</button>${id?'<button type="button" class="btn" id="drm-del" style="color:#C92A2A">삭제</button>':""}</div>`;
  w.insertBefore(b,w.querySelector(".cp-btns"));
  $("#drm-ok").onclick=()=>{ const n=$("#drm-n").value.trim(); if(!n){ $("#drm-n").focus(); return; } const def=$("#drm-d").checked;
    if(def) mgrs().forEach(x=>x.def=false); if(id){ Object.assign(m,{name:n,org:$("#drm-o").value.trim(),phone:$("#drm-p").value.trim(),def}); } else { const nm={id:Date.now(),name:n,org:$("#drm-o").value.trim(),phone:$("#drm-p").value.trim(),def}; mgrs().push(nm); F.mgr=nm.id; }
    save(); render(); okPop(id?"매니저를 수정했습니다":"매니저를 추가했습니다"); };
  if($("#drm-del")) $("#drm-del").onclick=()=>{ if(!confirm(`${m.name} 매니저를 삭제할까요?`)) return; ME.mgrs=mgrs().filter(x=>x.id!==id); if(F.mgr===id) F.mgr=null; save(); render(); okPop("삭제했습니다"); }; }
function check(){ const p=[]; if(!F.name.trim()) p.push("고객 이름"); if(!/^\d{4}-\d{2}-\d{2}$/.test(F.birth)) p.push("생년월일(8자리)"); 
  if(p.length){ pop({kind:"warn",title:"빠진 것이 있습니다",sub:p.join(", ")+"을(를) 넣어 주세요.",btns:[{t:"확인",primary:true}]}); return false; } return true; }
function log(){ const m=mgrs().find(x=>x.id===F.mgr); (ME.dreq=ME.dreq||[]).unshift({at:new Date(Date.now()+9*3600e3).toISOString().slice(0,16).replace("T"," "),name:F.name,birth:F.birth,cust:F.cust,mgr:"",prods:F.prods.join(","),st:"의뢰함"}); save(); }
async function send(how){ if(!check()) return; const t=$("#dr-out").value; const m=mgrs().find(x=>x.id===F.mgr)||{};
  /* 2026-12-03 대표 지시: 매니저 의뢰는 보통 카톡 → 버튼 하나. 휴대폰(공유 기능 있음)은 공유 창, PC는 복사 */
  if(how==="kakao") how=MOB?"share":"copy"; /* 2026-12-03: 휴대폰은 공유 창으로 카톡 바로, PC는 복사 */
  if(how==="copy"){ try{ await navigator.clipboard.writeText(t); }catch(e){ pop({kind:"warn",title:"복사하지 못했습니다",sub:"글을 직접 선택해 복사하세요.",btns:[{t:"확인",primary:true}]}); return; }
    log(); render(); okPop("글을 복사했습니다 ✓","이제 카카오톡 → 매니저 대화방 → 글 쓰는 칸을 누르고 Ctrl+V(붙여넣기) → 전송하세요."); return; }
  if(how==="share"){ if(!navigator.share){ pop({kind:"warn",title:"이 기기에서는 공유를 쓸 수 없습니다",sub:"PC에서는 [복사하기] 후 카톡 PC에 붙여넣으세요.",btns:[{t:"확인",primary:true}]}); return; }
    try{ await navigator.share({text:t}); log(); render(); okPop("공유 창을 열었습니다","카카오톡을 고르고 매니저 대화방으로 보내세요."); }catch(e){} return; }
  if(how==="sms"){ const ph=dg(m.phone); if(!ph){ pop({kind:"warn",title:"매니저 휴대폰 번호가 없습니다",sub:"매니저 [수정]에서 번호를 넣거나 [복사하기]를 쓰세요.",btns:[{t:"확인",primary:true}]}); return; }
    log(); location.href=`sms:${ph}${/iPhone|iPad/.test(navigator.userAgent)?"&":"?"}body=${encodeURIComponent(t)}`; render(); } }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-drfor]"); if(!b) return;
  const c=(typeof CUR!=="undefined"&&typeof CUSTOMERS!=="undefined")?CUSTOMERS.find(x=>x.id===CUR):null; if(!c) return;
  Object.assign(F,{cust:null,name:"",birth:"",sex:"",job:"",prods:[],budget:"",hx:"",memo:""}); pick(c); if(typeof go==="function") go("designreq"); });
document.addEventListener("input",e=>{ if(e.target&&e.target.id==="dr-out") fit(); });
document.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target&&e.target.id==="dr-addn"){ e.preventDefault(); const b=document.querySelector("[data-dradd]"); if(b) b.click(); } });
document.addEventListener("input",e=>{ const t=e.target; if(!t.closest||!t.closest("#dr-root")) return;
  if(t.id==="dr-q"){ const h=$("#dr-hits"); const L=custList(t.value); h.innerHTML=L.map(c=>`<button type="button" class="dr-hit" data-drc="${c.id}">${esc(c.name)} <small>${esc(c.birth||"")} · ${esc(String(c.phone||"").slice(-4))}</small></button>`).join(""); return; }
  if(t.dataset.dr){ let v=t.value; if(t.dataset.dr==="birth"&&dg(v).length===8){ v=d8(v); t.value=v; } F[t.dataset.dr]=v; const o=$("#dr-out"); if(o){ o.value=text(); fit(); } } });
document.addEventListener("click",e=>{ const t=e.target; if(!t.closest||!t.closest("#dr-root, #cs-pop")) return;
  const c=t.closest("[data-drc]"); if(c){ const cu=CUSTOMERS.find(x=>x.id===+c.dataset.drc); if(cu) pick(cu); return; }
  const sx=t.closest("[data-drsex]"); if(sx){ F.sex=F.sex===sx.dataset.drsex?"":sx.dataset.drsex; render(); return; }
  const p=t.closest("[data-drp]"); if(p){ const v=p.dataset.drp; F.prods=F.prods.includes(v)?F.prods.filter(x=>x!==v):[...F.prods,v]; render(); return; }
  const nx=t.closest("[data-drnext]"); if(nx){ const h=ME.dreq[+nx.dataset.drnext]; if(h){ h.st=FLOW[FLOW.indexOf(h.st)+1]||h.st; delete h.auto; save(); render(); } return; }
  const bk=t.closest("[data-drback]"); if(bk){ const h=ME.dreq[+bk.dataset.drback]; if(h){ h.st=h.st==="보류"?(h.prev||"의뢰함"):FLOW[Math.max(0,FLOW.indexOf(h.st)-1)]; delete h.auto; save(); render(); } return; }
  const hd=t.closest("[data-drhold]"); if(hd){ const h=ME.dreq[+hd.dataset.drhold]; if(h){ h.prev=h.st; h.st="보류"; save(); render(); } return; }
  if(t.closest("[data-dradd]")){ const n=($("#dr-addn").value||"").trim(); if(!n){ $("#dr-addn").focus(); return; }
    const L=(typeof CUSTOMERS!=="undefined"?CUSTOMERS:[]).filter(c=>c.name===n);
    (ME.dreq=ME.dreq||[]).unshift({at:new Date(Date.now()+9*3600e3).toISOString().slice(0,16).replace("T"," "),name:n,birth:L.length===1?L[0].birth||"":"",cust:L.length===1?L[0].id:null,mgr:"",prods:"카톡 직접",st:"의뢰함"}); save(); render(); return; }
  if(t.closest("[data-drmadd]")){ mgrEdit(null); return; }
  const me=t.closest("[data-drmed]"); if(me){ e.preventDefault(); mgrEdit(+me.dataset.drmed); return; }
  const g=t.closest("[data-drgo]"); if(g){ send(g.dataset.drgo); return; } });
document.addEventListener("change",e=>{ const t=e.target; if(!t.closest||!t.closest("#dr-root")) return;
  if(t.dataset.drm){ F.mgr=+t.dataset.drm; render(); }
  if(false&&t.dataset.drst!=null){ const h=ME.dreq[+t.dataset.drst]; if(h){ h.st=t.value; save(); okPop("상태를 바꿨습니다",`${h.name} · ${t.value}`); } } });
mount(); new MutationObserver(()=>{ mount(); const s=$('section[data-view="designreq"]'); if(s&&!s.hidden&&$("#dr-root")&&!$("#dr-root").children.length) render(); }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]});
const CSS=`.dr-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.dr-l h2{font-size:16px;margin:14px 0 6px;color:#0E5A46}.dr-l h2:first-child{margin-top:0}.dr-r{display:flex;flex-direction:column;gap:12px}
.dr-g3{display:grid;grid-template-columns:1.2fr 1fr .8fr;gap:8px}.dr-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dr-req::after{content:" *";color:#E03131}
.dr-seg{display:flex;gap:4px}.dr-seg button,.dr-chips button{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer}.dr-seg button.on,.dr-chips button.on{background:#0E7A5F;border-color:#0E7A5F;color:#fff}.dr-chips{display:flex;gap:6px;flex-wrap:wrap}
.dr-l textarea,#dr-out{width:100%;box-sizing:border-box;font:inherit;font-size:14px;line-height:1.6;padding:10px;border:1.5px solid #B7E1CF;border-radius:10px}#dr-out{background:#FBFFFD}
#dr-hits{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.dr-hit{border:1px solid #9FD5BF;background:#F0FAF5;border-radius:10px;padding:6px 10px;font:inherit;cursor:pointer}.dr-hit small{color:var(--muted)}
.dr-mgrs{display:flex;flex-direction:column;gap:6px;margin-top:8px}.dr-m{display:flex;align-items:center;gap:10px;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer}.dr-m.on{border-color:#0E7A5F;background:#F0FAF5}.dr-m span{flex:1;display:flex;flex-direction:column}.dr-m small{color:var(--muted)}.dr-m em{align-self:flex-start;font-style:normal;font-size:11px;background:#0E7A5F;color:#fff;border-radius:6px;padding:1px 6px}
.dr-warn{background:#FFF3BF;border-radius:8px;padding:8px 10px;margin:0}.dr-send{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.dr-send .btn.primary{flex:1}.dr-how{margin:10px 0 0;padding:10px 12px 10px 30px;background:#FFFBE0;border:1.5px solid #F5D90A;border-radius:12px;display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.5}.dr-how li::marker{font-weight:800;color:#8A6D00}.dr-how small{display:block;color:#7A6A2A;font-size:12.5px}.dr-kakao{flex:1;background:#FEE500!important;border-color:#FEE500!important;color:#3A1D1D!important;font-weight:800;font-size:15px}
.dr-hist{display:flex;flex-direction:column;gap:8px;max-height:520px;overflow:auto;margin-top:10px}
.dr-h{border:1px solid #E9ECEF;border-radius:12px;padding:9px 10px;background:#fff}.dr-h.hold{background:#F8F9FA;opacity:.75}
.dr-ht{display:flex;gap:8px;align-items:baseline;margin-bottom:6px}.dr-d{color:#868E96;font-size:12px;min-width:38px}.dr-ht .note{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dr-step{display:flex;gap:4px;flex-wrap:wrap}.dr-step button{border:1px solid #DEE2E6;background:#F8F9FA;color:#868E96;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;cursor:pointer}
.dr-step button.on{color:#fff;border-color:transparent}.dr-step button.cur{box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(0,0,0,.15)}
.dr-step button.on.s0{background:#4C6EF5}.dr-step button.on.s1{background:#7048E8}.dr-step button.on.s2{background:#F08C00}.dr-step button.on.s3{background:#0CA678}
.dr-step .dr-hold{margin-left:auto}.dr-step .dr-hold.on{background:#868E96;color:#fff}
.dr-add{display:flex;gap:6px;margin-top:10px}.dr-add input{flex:1;min-width:0;padding:7px 10px;border:1px solid #DEE2E6;border-radius:8px}
.dr-badge{font-size:11.5px;font-weight:800;color:#fff;border-radius:999px;padding:2px 8px;white-space:nowrap}.dr-badge.s0{background:#4C6EF5}.dr-badge.s1{background:#7048E8}.dr-badge.s2{background:#F08C00}.dr-badge.s3{background:#0CA678}.dr-badge.sh{background:#868E96}
.dr-act{display:flex;align-items:center;gap:8px}.dr-next{border:0;border-radius:10px;padding:8px 12px;font-weight:800;font-size:13.5px;color:#fff;cursor:pointer;flex:1;max-width:260px}
.dr-next.s1{background:#7048E8}.dr-next.s2{background:#F08C00}.dr-next.s3{background:#0CA678}.dr-mini{margin-left:auto;display:flex;gap:10px;font-size:12px}.dr-mini .lnk{color:#868E96;font-size:12px}
.dr-empty{text-align:left;border:1px dashed #CED4DA;border-radius:12px;padding:10px 12px;margin:0}
.dr-sum{display:flex;align-items:center;gap:4px}.dr-ar{color:#ADB5BD;font-style:normal;font-weight:800}
.dr-sb{flex:1;text-align:center;border-radius:10px;padding:6px 2px;color:#fff}.dr-sb b{display:block;font-size:20px;line-height:1.1}.dr-sb span{font-size:11.5px;font-weight:700}
.dr-sb.s0{background:#4C6EF5}.dr-sb.s1{background:#7048E8}.dr-sb.s2{background:#F08C00}.dr-sb.s3{background:#0CA678}
.dr-empty{border:1px dashed #CED4DA;border-radius:12px;padding:12px;text-align:center}.dr-empty b{display:block;margin-bottom:8px;color:#495057;font-size:13.5px}.dr-empty .dr-step{justify-content:center}
.dr-mf{display:flex;flex-direction:column;gap:6px;text-align:left}
/* 2026-12-03 한 화면에 들어오게 */
#dr-root .panel{padding:14px 16px}#dr-root .field{margin:0 0 6px}#dr-root .field label{margin-bottom:3px;font-size:13px}#dr-root input{padding:7px 10px}
.dr-l h2{font-size:15px!important;margin:10px 0 5px!important}.dr-l h2:first-child{margin-top:0!important}#dr-root h2 .note{font-size:12px;font-weight:500}
.dr-g3{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}
.dr-seg button,.dr-chips button{padding:5px 11px;font-size:13.5px}.dr-chips{gap:5px}
.dr-l textarea,#dr-out{font-size:13.5px;line-height:1.5;padding:8px 10px}
.dr-send{margin-top:6px}.dr-kakao{padding:9px!important}
#dr-root .dr-how{display:block;margin:6px 0 0;padding:7px 10px;font-size:13px;border-width:1px;border-radius:8px}
.dr-fine{margin:5px 0 0;font-size:12px}
.dr-sb{padding:4px 2px}.dr-sb b{font-size:16px}.dr-sb span{font-size:11px}
.dr-add{margin-top:8px}.dr-hist{max-height:none;gap:6px;margin-top:8px}.dr-h{padding:7px 9px}.dr-ht{margin-bottom:5px}.dr-next{padding:6px 10px;font-size:13px}
@media(min-width:1300px){.dr-two{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,.8fr);align-items:stretch}.dr-r{display:contents}}
.dr-edit{display:inline-block;font-size:12px;font-weight:800;color:#D9480F;background:#FFF4E6;border:1px solid #FFD8A8;border-radius:999px;padding:2px 9px;vertical-align:middle;margin-left:4px}
@media(min-width:1300px){.dr-r>.panel:first-child{display:flex;flex-direction:column}.dr-r>.panel:first-child #dr-out{flex:1}}
#dr-out{border:1.5px dashed #F59F00!important;background:#FFFDF5!important;resize:vertical;overflow:hidden}#dr-out:focus{border-style:solid!important;outline:none;box-shadow:0 0 0 3px rgba(245,159,0,.2)}

@media(max-width:900px){.dr-two{grid-template-columns:1fr}.dr-g3{grid-template-columns:1fr 1fr}}`;
})();
