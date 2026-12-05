/* 보잇 · 소상공인 개척 (2026-11-11)
   설계사가 동네 사장님을 만나 마케팅 도움으로 신뢰를 쌓고, 사업장 위험 점검으로 이어가는 도구 모음.
   탭: 개척 가게 / 홍보 글 만들기(AI, n8n boit-shop-post) / 가게 진단 리포트 / 소식글·리뷰 답글 / 리뷰 요청 QR / 접촉 문구 / 지원사업 바로가기
   저장: ME.bo (app_state 클라우드 저장에 포함)
   원칙
   - 가게 진단: [자동 진단]으로 카카오맵 공식 API(등록 정보·주변 검색 순위·경쟁 가게)를 가져옴. 네이버 자동 수집은 하지 않으며 네이버 리뷰 수는 선택 입력.
   - 허위·대가성 리뷰는 만들지 않는다. 리뷰 요청은 실제 손님에게만, 좋은 리뷰를 조건으로 혜택을 걸지 않는다.
   - 마케팅 도움을 보험 가입 조건으로 제공하지 않는다 (보험업법 제98조 특별이익 제공 금지).
*/
(function(){
"use strict";
const $=s=>document.querySelector(s);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const td=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const N=v=>{const n=parseInt(String(v==null?"":v).replace(/[^\d]/g,""),10);return isNaN(n)?null:n;};
const fmt8=v=>{ const d=String(v||"").replace(/\D/g,""); return d.length===8?d.slice(0,4)+"-"+d.slice(4,6)+"-"+d.slice(6):(/^\d{4}-\d{2}-\d{2}$/.test(v||"")?v:""); };
const daysTo=d=>{ if(!/^\d{4}-\d{2}-\d{2}$/.test(d||"")) return null; return Math.round((new Date(d)-new Date(td()))/864e5); };
const daysAgo=d=>{ if(!/^\d{4}-\d{2}-\d{2}$/.test(d||"")) return null; return Math.round((new Date(td())-new Date(d))/864e5); };
const meName=()=>"○○○"; // 2026-12-03 대표 지시: 예시 문구에 실제 이름·전화번호 넣지 않음(복사 후 직접 고쳐 씀)
const mePhone=()=>"010-○○○○-○○○○";
// 사장님께 실제로 드리는 리포트 맨 아래 담당자 표시는 로그인한 본인 정보
const realName=()=>{ try{ return (ME&&ME.name)||"담당 설계사"; }catch(e){ return "담당 설계사"; } };
const realPhone=()=>{ try{ return (ME&&ME.phone&&!/0000-0000/.test(ME.phone))?ME.phone:""; }catch(e){ return ""; } };

const STAGES=[
  ["후보","찾아갈 가게"],["진단 전달","리포트 드림"],["도움 진행","첫 달 도움"],["관리 중","계속 관리"],["사업장 점검","보험 점검 상담"],["소개","다른 가게 소개"],["보류","지금은 아님"]
];
const BIZ=["식당·카페","미용·네일·피부","학원·교육","인테리어·청소","병의원·약국","판매·서비스","숙박","제조·공장","기타"];
const INFO=[["hours","영업시간·휴무일"],["menu","메뉴·가격"],["photo","최근 사진(3개월 이내)"],["book","예약·톡톡·주문 연결"],["news","소식글(최근 2주)"],["cat","업종 카테고리 구체적"]];

function D(){ try{ if(!ME.bo||!Array.isArray(ME.bo.shops)) ME.bo={shops:[]}; return ME.bo; }catch(e){ window.__BO=window.__BO||{shops:[]}; return window.__BO; } }
const shopBy=id=>D().shops.find(s=>s.id===id);
let SF_STAGE="";
let TAB="shops", CUR=null, DI=null; /* DI: 진단 입력 중인 가게 id */

/* ---------- 틀 ---------- */
function root(){ return $("#bo-root"); }
/* 2026-12-03 메뉴 정리: 개척 가게 목록 / 재난배상 / 놀이시설 / 승강기 / 스크립트(접촉 문구+개척 스크립트) / 사장님 서비스(진단 리포트·블로그·소식글·리뷰·QR) / 지원사업 */
const SVC=[["diag","가게 진단 리포트"],["post","블로그 글 (AI)"],["write","소식글·리뷰 답글"],["qr","리뷰 요청 QR"],["self","사장님 도우미 링크"]];
/* 2026-12-05 개척레이더(메뉴명 '개척레이더', 보잇 영업 메뉴): 사업장·사장님 의무보험 개척을 한 곳에 — 의무보험(재난배상·승강기·놀이시설·특수건물 화재) / 중대재해(공장 리스트·의무가입 대상) */
const DUTY=[["dis","🔥 재난배상"],["elev","🛗 승강기"],["pfc","🧸 어린이놀이시설"],["spb","🏭 특수건물 화재"]];
/* 2026-12-05 대표: 의무가 아닌 화재보험 개척은 별도 탭(의무보험 / 중대재해 / 화재보험) */
const FIRE=[["acc","🏨 숙박업소 만기"]];
const SAPA=[["fac","공장 리스트"],["facd","의무가입 대상"]];
const GRP={duty:DUTY,sapa:SAPA,fire:FIRE,svc:SVC};
const LAST={duty:"dis",sapa:"fac",fire:"acc",svc:"diag"};
let SVC_LAST="diag";
function render(){
  const R=root(); if(!R) return;
  const T=[["shops","📋 내 개척 목록"],["duty","🛡 의무보험"],["sapa","⚠ 중대재해"],["fire","🧯 화재보험"],["script","💬 스크립트"],["svc","🏪 사장님 서비스"],["fund","🎁 지원사업"]];
  const grpOf=k=>Object.keys(GRP).find(g=>GRP[g].some(([x])=>x===k))||"";
  const cur=grpOf(TAB); if(cur) LAST[cur]=TAB; SVC_LAST=LAST.svc;
  /* 2026-12-06: 왼쪽 개척레이더 메뉴(큰 묶음)에서 지금 탭만 표시 */
  setTimeout(()=>document.querySelectorAll('[data-go="bizopen"][data-botgo]').forEach(b=>{ if(!b.closest("#nav,#msheet")) return; if(b.dataset.botgo===(cur||TAB)) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current"); }),0);
  R.innerHTML=`<div class="tabs">${T.map(([k,t])=>{ const g=GRP[k]; return `<button class="btn" type="button" data-bot="${g?LAST[k]:k}" data-botm="${k}" aria-pressed="${g?cur===k:TAB===k}">${t}${g?" ▾":""}</button>`; }).join("")}</div>
  ${cur?`<div class="tabs sub">${GRP[cur].map(([k,t])=>`<button class="btn" type="button" data-bot="${k}" aria-pressed="${TAB===k}">${t}</button>`).join("")}</div>`:""}
  ${cur==="svc"||TAB==="shops"?`<div class="bo-rule">마케팅 도움은 <b>보험 가입과 무관하게</b> 드립니다. 가입을 조건으로 무료 도움·혜택을 약속하면 특별이익 제공(보험업법 제98조)이 될 수 있습니다. · 가짜 리뷰는 만들지 않습니다.</div>`:""}
  <div id="bo-body" style="margin-top:12px"></div>`;
  ({shops:vShops,self:vSelf,dis:vDis,pfc:vPfc,elev:vElev,spb:vSpb,acc:vAcc,fac:vFac,facd:vFacd,post:vPost,diag:vDiag,write:vWrite,qr:vQr,talk:vScript,fund:vFund,script:vScript}[TAB]||vShops)();
}

/* ---------- 1. 개척 가게 ---------- */
function vShops(){
  const B=$("#bo-body"), L=D().shops;
  const cnt=k=>L.filter(s=>s.stage===k).length;
  if(CUR&&shopBy(CUR)) return vShop(shopBy(CUR));
  const F=SF_STAGE;
  B.innerHTML=`<div class="bo-chips"><button class="bo-chip" type="button" data-bofl="" aria-pressed="${!F}">전체 <b>${L.length}</b></button>${STAGES.map(([k,d])=>`<button class="bo-chip${cnt(k)?"":" zero"}" type="button" data-bofl="${k}" aria-pressed="${F===k}" title="${d}">${k} <b>${cnt(k)}</b></button>`).join("")}</div>
  <div class="panel" style="margin-top:10px;padding:10px 12px">
    <div class="bo-bar">
      <span class="bo-sec">+ 가게 추가</span>
      <input id="bo-n" placeholder="상호 *" maxlength="40" style="width:140px" aria-label="상호">
      <select id="bo-b" style="width:120px" aria-label="업종">${BIZ.map(b=>`<option>${b}</option>`).join("")}</select>
      <input id="bo-a" placeholder="지역·주소" maxlength="80" style="width:170px" aria-label="지역·주소">
      <input id="bo-o" placeholder="사장님" maxlength="20" style="width:80px" aria-label="사장님 이름">
      <input id="bo-p" placeholder="연락처" inputmode="tel" maxlength="13" style="width:120px" aria-label="연락처">
      <input id="bo-r" placeholder="사업자번호" inputmode="numeric" maxlength="12" style="width:115px" aria-label="사업자번호">
      <input id="bo-u" placeholder="네이버 플레이스 주소" maxlength="300" style="width:150px" aria-label="네이버 플레이스 주소">
      <button class="btn primary" type="button" id="bo-add">추가</button><span class="note" id="bo-msg"></span>
    </div>
  </div>
  <div class="panel" style="margin-top:10px;padding:10px 12px">
    <div class="bo-bar"><span class="bo-sec">${F?E(F)+" ":""}가게 목록</span><input id="bo-q" placeholder="상호·지역 검색" style="width:180px" aria-label="검색"><button class="btn sm" type="button" id="bo-bsall" title="사업자번호를 넣은 가게만 국세청에 휴·폐업 여부를 확인합니다">휴·폐업 일괄 확인</button><span class="note" id="bo-bsmsg"></span><span class="note" style="margin-left:auto">줄을 누르면 상세 화면</span></div>
    <div class="tbl-wrap" style="margin-top:8px"><table><thead><tr><th>상호</th><th>업종</th><th>지역</th><th>연락처</th><th>영업상태</th><th>단계</th><th>최근 기록</th></tr></thead><tbody id="bo-list"></tbody></table></div>
  </div>`;
  list();
}
function list(){
  const q=(($("#bo-q")||{}).value||"").trim(), L=D().shops.filter(s=>(!SF_STAGE||s.stage===SF_STAGE)&&(!q||(s.name+" "+(s.area||"")+" "+(s.phone||"")).includes(q)));
  const tb=$("#bo-list"); if(!tb) return;
  tb.innerHTML=L.length?L.map(s=>{ const lg=(s.log||[])[0];
    return `<tr data-boopen="${s.id}"><td><b>${E(s.name)}</b>${s.ins&&s.ins.end?` <span class="pill ${daysTo(s.ins.end)!=null&&daysTo(s.ins.end)<=60?"warn":"ok"}" title="놀이시설 보험 만기">만기 ${E(s.ins.end.slice(2))}</span>`:""}</td><td>${E(s.biz)}</td><td>${E(s.area||"")}</td><td>${s.phone?`<a href="tel:${E(s.phone.replace(/\D/g,""))}" onclick="event.stopPropagation()">${E(s.phone)}</a>`:""}</td><td>${bsPill(s)}</td><td><span class="pill ${s.stage==="보류"?"ex":s.stage==="후보"?"warn":"ok"}">${E(s.stage)}</span></td><td class="note">${lg?E(lg.date+" "+lg.text):""}</td></tr>`; }).join("")
    :`<tr><td colspan="7" class="empty">${SF_STAGE?"이 단계의 가게가 없습니다.":"아직 가게가 없습니다. 위 한 줄에 상호를 넣고 [추가]를 누르세요."}</td></tr>`;
}
function addShop(){
  const n=$("#bo-n").value.trim(); if(!n){ $("#bo-msg").textContent="상호를 입력하세요."; return; }
  const s={id:"s"+Date.now().toString(36),name:n,biz:$("#bo-b").value,area:$("#bo-a").value.trim(),owner:$("#bo-o").value.trim(),phone:$("#bo-p").value.trim(),place:$("#bo-u").value.trim(),brno:$("#bo-r").value.replace(/\D/g,"").slice(0,10),stage:"후보",created:td(),diag:[],log:[{date:td(),text:"후보 등록"}]};
  D().shops.unshift(s); $("#bo-msg").textContent=n+" 추가됨"; ["#bo-n","#bo-a","#bo-o","#bo-p","#bo-u","#bo-r"].forEach(x=>$(x).value=""); vShops(); const mm=$("#bo-msg"); if(mm) mm.textContent=n+" 추가됨"; try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
}
/* ---------- 사업자 휴·폐업 확인 (국세청 사업자등록 상태조회, 2026-12-02) ---------- */
function brnoF2(s){ s=String(s||"").replace(/\D/g,""); return s.length===10?s.slice(0,3)+"-"+s.slice(3,5)+"-"+s.slice(5):s; }
function bsPill(s){ const b=s.bs; if(!b||!b.stt) return `<span class="note">${s.brno?"미확인":"-"}</span>`;
  const cls=/계속/.test(b.stt)?"ok":/휴업/.test(b.stt)?"warn":"ex"; return `<span class="pill ${cls}">${E(b.stt)}</span>`; }
async function bsCheck(list){
  const nos=[...new Set(list.map(s=>String(s.brno||"").replace(/\D/g,"")).filter(n=>n.length===10))];
  if(!nos.length) return {error:"none",message:"사업자번호 10자리를 넣은 가게가 없습니다."};
  const r=await disApi({action:"bizstatus",b_no:nos.slice(0,100)});
  if(!r||!r.ok) return r||{error:"bad",message:"확인하지 못했습니다."};
  const map={}; (r.rows||[]).forEach(x=>map[x.b_no]=x);
  list.forEach(s=>{ const x=map[String(s.brno||"").replace(/\D/g,"")]; if(!x) return;
    const prev=s.bs&&s.bs.stt; s.bs={stt:x.stt||"국세청에 등록되지 않은 번호",tax:x.tax||"",end:x.end||"",at:td()};
    if(prev!==s.bs.stt){ s.log=s.log||[]; s.log.unshift({date:td(),text:"영업상태 확인: "+s.bs.stt}); } });
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  return {ok:true,n:nos.length};
}
function vShopsKpi(){ if(TAB==="shops"&&!CUR) vShops(); }

function vShop(s){
  const B=$("#bo-body"); const dg=s.diag||[];
  B.innerHTML=`<div class="row" style="gap:8px"><button class="btn sm" type="button" id="bo-back">← 목록</button></div>
  <div class="panel" style="margin-top:12px">
    <div class="row between" style="align-items:flex-start;flex-wrap:wrap;gap:10px">
      <div><h2 style="margin:0">${E(s.name)}</h2><p class="note" style="margin:4px 0 0">${E(s.biz)} · ${E(s.area||"지역 미입력")}${s.owner?" · 사장님 "+E(s.owner):""}${s.phone?` · <a href="tel:${E(s.phone.replace(/\D/g,""))}">${E(s.phone)}</a>`:""}${s.place?` · <a href="${E(s.place)}" target="_blank" rel="noopener">플레이스 열기</a>`:""}</p></div>
      <div class="row" style="gap:6px;flex-wrap:wrap">
        <button class="btn primary sm" type="button" data-bodiag="${s.id}">진단 입력</button>
        ${dg.length?`<button class="btn sm" type="button" data-boprint="${s.id}">리포트 출력</button>`:""}
        <button class="btn sm" type="button" data-boqr="${s.id}">리뷰 QR</button>
        <button class="btn sm" type="button" data-bocust="${s.id}">고객(가망) 등록</button>
        <button class="btn sm" type="button" data-boliab="1">사업장 보험 점검</button>
        <button class="btn sm" type="button" data-bodel="${s.id}" style="color:var(--bad)">삭제</button>
      </div>
    </div>
    <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap;align-items:center">
      <label for="bo-brno" class="note">사업자번호</label><input id="bo-brno" inputmode="numeric" maxlength="12" value="${E(brnoF2(s.brno))}" placeholder="000-00-00000" style="max-width:150px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface)">
      <button class="btn sm" type="button" data-bobs="${s.id}">휴·폐업 확인</button> ${bsPill(s)}${s.bs&&s.bs.at?` <span class="note">${E(s.bs.at)} 확인${s.bs.tax?" · "+E(s.bs.tax):""}${s.bs.end?" · 폐업일 "+E(s.bs.end):""}</span>`:""}
    </div>
    ${s.pfct?`<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap;align-items:center">
      <span class="note">놀이시설 보험</span><a class="btn sm" href="${cpfUrl(s.pfct)}" target="_blank" rel="noopener">보험 보기</a>
      <input id="bo-insco" value="${E((s.ins&&s.ins.co)||"")}" placeholder="보험사" maxlength="20" style="max-width:110px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface)">
      <input id="bo-insend" data-d8 inputmode="numeric" maxlength="10" value="${E((s.ins&&s.ins.end)||"")}" placeholder="만기 20270519" style="max-width:130px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface)">
      <button class="btn sm" type="button" data-boins="${s.id}">저장</button>${s.ins&&s.ins.end?` <span class="pill ${daysTo(s.ins.end)!=null&&daysTo(s.ins.end)<=60?"warn":"ok"}">만기 ${E(s.ins.end)}${daysTo(s.ins.end)!=null?` (D-${daysTo(s.ins.end)})`:""}</span>`:""}
    </div>`:""}
    <div style="margin-top:14px"><div class="note" style="margin-bottom:6px">단계</div><div class="seg">${STAGES.map(([k,d])=>`<button class="btn sm" type="button" data-bostage="${k}" aria-pressed="${s.stage===k}" title="${d}">${k}</button>`).join("")}</div></div>
  </div>
  <div class="panel" style="margin-top:14px">
    <h2 style="margin:0 0 10px">진단 기록</h2>
    ${dg.length?`<div class="tbl-wrap"><table><thead><tr><th>날짜</th><th>대표 키워드 순위</th><th>방문자 리뷰</th><th>블로그 리뷰</th><th>기본정보</th></tr></thead><tbody>${dg.map((d,i)=>`<tr><td>${E(d.date)}${i===0&&dg.length>1?' <span class="pill ok">최근</span>':""}</td><td>${(d.kw||[]).filter(k=>k.k).map(k=>E(k.k)+" "+(k.r?k.r+"위":"순위밖")).join(" · ")||"-"}</td><td class="num">${d.rv&&d.rv.visit!=null?d.rv.visit:"-"}</td><td class="num">${d.rv&&d.rv.blog!=null?d.rv.blog:"-"}</td><td>${infoScore(d)}/${INFO.length}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note" style="margin:0">아직 진단 기록이 없습니다. [진단 입력]으로 시작하세요.</p>`}
  </div>
  <div class="panel" style="margin-top:14px">
    <h2 style="margin:0 0 10px">활동 기록</h2>
    <div class="row" style="gap:8px"><input id="bo-lg" placeholder="예) 진단 리포트 전달, 3일 뒤 재방문" style="flex:1;border:1px solid var(--line);border-radius:8px;padding:9px 11px;background:var(--surface)"><button class="btn" type="button" id="bo-lgadd">기록</button></div>
    <ul class="bo-log">${(s.log||[]).map(l=>`<li><span class="num">${E(l.date)}</span> ${E(l.text)}</li>`).join("")}</ul>
  </div>`;
}
const infoScore=d=>INFO.filter(([k])=>d.info&&d.info[k]==="있음").length;

/* ---------- 2. 진단 리포트 ---------- */
/* 2026-12-03 가게 진단 리포트 개편: 설계사 입력 최소화 — [자동 진단] 한 번으로 카카오맵 공식 API에서 등록 정보·검색 순위(가게 주변, 최대 45위)·근처 경쟁 가게를 가져옴.
   네이버 리뷰 수 등은 공식 API가 없어 '더 자세히(선택)'에만 둠. */
const DG={info:{},ad:"",auto:null,busy:false};
function vDiag(){
  const B=$("#bo-body"), L=D().shops;
  const s=shopBy(DI)||L[0]||null; if(s) DI=s.id;
  const A=DG.auto&&s&&DG.auto.sid===s.id?DG.auto:null;
  const done=!!(s&&(s.diag||[]).length);
  const rk=r=>r?`<span class="dg-rk ${r<=3?"g":r<=10?"m":"b"}">${r}위</span>`:`<span class="dg-rk b">45위 밖</span>`;
  B.innerHTML=`<style>
    .dg-hero{display:flex;gap:14px;align-items:center;padding:16px 18px;border-radius:16px;background:linear-gradient(120deg,#e7f6ef,#eef2ff);margin-bottom:12px}
    .dg-hero .ic{font-size:34px}.dg-hero b{font-size:18px}.dg-hero p{margin:4px 0 0;font-size:13.5px;color:#334}
    .dg-steps{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}.dg-steps span{padding:6px 14px;border-radius:999px;background:#eef1ef;color:#8a958f;font-size:13px;font-weight:700}.dg-steps span.on{background:#0f7a5f;color:#fff}
    .dg-go{min-height:46px!important;font-size:16px!important;padding:0 22px!important;border-radius:12px!important}
    .dg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-top:12px}
    .dg-card{background:#fff;border:1px solid #e3e8e5;border-top:4px solid var(--c);border-radius:14px;padding:14px 16px}
    .dg-card h4{margin:0 0 10px;font-size:15px;color:var(--c)}
    .dg-row{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:14px}
    .dg-row input{flex:1;min-width:0;height:34px;border:1px solid #d7dfda;border-radius:8px;padding:0 8px;font-size:13.5px}
    .dg-rk{min-width:64px;text-align:center;padding:4px 8px;border-radius:999px;font-weight:800;font-size:13px}.dg-rk.g{background:#e3f6ea;color:#1e7b45}.dg-rk.m{background:#fff4dc;color:#a86600}.dg-rk.b{background:#fde8e8;color:#c0392b}
    .dg-ok{color:#1e7b45;font-weight:700}.dg-no{color:#c0392b;font-weight:700}
    .dg-more{margin-top:12px;background:#fff;border:1px dashed #cfd8d3;border-radius:14px;padding:10px 14px}.dg-more summary{cursor:pointer;font-weight:700;color:#5f3dc4}
    .dg-more .bo-bar{margin-top:8px}
  </style>
  <div class="dg-hero"><div class="ic">🩺</div><div><b>가게 진단 리포트</b><p>가게를 고르고 <b>[🔍 자동 진단]</b>만 누르세요. 카카오맵에서 <b>검색 순위·근처 경쟁 가게·등록 정보</b>를 찾아 사장님께 드릴 한 장짜리 리포트를 만들어 줍니다.</p></div></div>
  <div class="dg-steps"><span class="on">① 가게 고르기</span><span class="${A||done?"on":""}">② 자동 진단</span><span class="${done?"on":""}">③ 리포트 출력·카톡 전달</span></div>
  <div class="panel" style="padding:12px 14px"><div class="bo-bar">
    ${L.length?`<select id="dg-shop" style="min-width:220px" aria-label="진단할 가게">${L.map(x=>`<option value="${x.id}" ${s&&x.id===s.id?"selected":""}>${E(x.name)}${x.area?" · "+E(String(x.area).split(/\s+/).slice(1,3).join(" ")):""}</option>`).join("")}</select><span class="note">또는 새 가게</span>`:`<span class="note">진단할 가게</span>`}
    <input id="dg-nn" placeholder="상호" maxlength="40" style="width:130px" aria-label="새 가게 상호">
    <input id="dg-na" placeholder="지역 예) 아산시 배방읍" maxlength="60" style="width:170px" aria-label="새 가게 지역">
    <button class="btn primary dg-go" type="button" id="dg-auto"${DG.busy?" disabled":""}>${DG.busy?"진단 중…":"🔍 자동 진단"}</button>
    <span class="note" id="dg-msg"></span>
  </div></div>
  ${A?(A.found?`<div class="dg-grid">
    <div class="dg-card" style="--c:#0f7a5f"><h4>📍 카카오맵 등록 정보</h4>
      <div class="dg-row"><span class="dg-ok">✓ 카카오맵에 등록됨</span></div>
      <div class="dg-row">업종: <b>${E(A.place.cat.split(">").slice(1).join(" › ")||A.place.cat)}</b></div>
      <div class="dg-row">전화번호: ${A.place.phone?`<span class="dg-ok">✓ ${E(A.place.phone)}</span>`:`<span class="dg-no">✕ 등록 안 됨</span>`}</div>
      <div class="dg-row"><a class="btn sm" href="${E(A.place.url)}" target="_blank" rel="noopener">카카오맵에서 보기</a></div></div>
    <div class="dg-card" style="--c:#1971c2"><h4>🔎 손님이 검색하면 몇 번째?</h4>
      ${A.kw.map((k,i)=>`<div class="dg-row"><input data-kw="${i}" value="${E(k.k)}" aria-label="키워드 ${i+1}">${rk(k.r)}</div>`).join("")}
      <div class="dg-row"><button class="btn sm" type="button" id="dg-re">키워드 바꿔 다시 확인</button><span class="note" style="font-size:12px">카카오맵 · 가게 주변 검색 기준</span></div></div>
    <div class="dg-card" style="--c:#e8590c"><h4>🏪 근처 경쟁 가게 (같은 키워드 상위)</h4>
      ${A.comp.length?A.comp.map((c,i)=>`<div class="dg-row">${i+1}. <b>${E(c.name)}</b> <span class="note">${E(c.cat)}</span></div>`).join(""):`<p class="note">찾지 못했습니다.</p>`}</div>
  </div>
  <details class="dg-more"><summary>➕ 더 자세히 넣기 (선택) — 네이버 리뷰 수·가게 정보 체크</summary>
    <p class="note" style="margin:6px 0 0;font-size:12.5px">네이버 리뷰 수는 자동으로 가져올 수 없어 원하면 직접 넣습니다. 비워 두면 리포트에서 빠집니다.</p>
    <div class="bo-bar"><b style="width:120px">${E(s.name)}</b><input id="dg-v" inputmode="numeric" placeholder="방문자 리뷰 수" style="width:120px"><input id="dg-b" inputmode="numeric" placeholder="블로그 리뷰 수" style="width:120px"><input id="dg-l" data-date maxlength="10" placeholder="최근 리뷰일 8자리" style="width:140px"></div>
    ${A.comp.map((c,i)=>`<div class="bo-bar"><span style="width:120px">${E(c.name)}</span><input data-cv="${i}" inputmode="numeric" placeholder="방문자 리뷰 수" style="width:120px"><input data-cb="${i}" inputmode="numeric" placeholder="블로그 리뷰 수" style="width:120px"></div>`).join("")}
    <div style="margin-top:8px">${INFO.map(([k,t])=>`<div class="row between bo-chk"><span>${t}</span><div class="seg">${["있음","없음"].map(v=>`<button class="btn sm" type="button" data-info="${k}" data-v="${v}" aria-pressed="${(DG.info[k]||"")===v}">${v}</button>`).join("")}</div></div>`).join("")}</div>
    <input id="dg-note" placeholder="눈에 띈 점 (선택) 예) 대표 사진이 어두움" style="width:100%;margin-top:8px;height:36px;border:1px solid #d7dfda;border-radius:8px;padding:0 10px">
  </details>
  <div class="row" style="margin-top:12px;gap:8px;align-items:center"><button class="btn primary dg-go" type="button" id="dg-save">📄 리포트 만들기</button><span class="note">만든 리포트는 A4 출력·PDF 저장·카톡용 요약 복사가 됩니다</span></div>`
  :`<div class="dg-card" style="--c:#c0392b;margin-top:12px"><h4>📍 카카오맵에서 이 가게를 찾지 못했습니다</h4><p style="margin:0;font-size:14px">상호나 지역이 다르면 고쳐서 다시 진단하세요. 정말 등록이 안 된 가게라면 <b>'지도 앱에 가게 등록'</b> 자체가 사장님께 드릴 첫 번째 개선 포인트입니다.</p><div class="row" style="margin-top:10px"><button class="btn primary" type="button" id="dg-save">📄 '미등록' 리포트 만들기</button></div></div>`):""}
  <div id="dg-out" style="margin-top:14px"></div>`;
  if(s&&done) $("#dg-out").innerHTML=reportHTML(s,true);
}
async function diagRun(re){
  if(DG.busy) return; const m=()=>$("#dg-msg");
  let s=shopBy(($("#dg-shop")||{}).value)||null;
  const nn=(($("#dg-nn")||{}).value||"").trim(), na=(($("#dg-na")||{}).value||"").trim();
  if(nn){ s={id:"s"+Date.now().toString(36),name:nn,biz:"기타",area:na,owner:"",phone:"",place:"",stage:"후보",created:td(),diag:[],log:[{date:td(),text:"가게 진단에서 추가"}]}; D().shops.unshift(s); }
  if(!s){ if(m()) m().textContent="상호를 넣거나 가게를 고르세요."; return; }
  DI=s.id;
  const kws=re?[0,1,2].map(i=>(($(`[data-kw="${i}"]`)||{}).value||"").trim()).filter(Boolean):[];
  DG.busy=true; vDiag();
  const r=await disApi({action:"diag",name:s.name,area:s.area||"",kws});
  DG.busy=false;
  if(r&&r.ok){ DG.auto=Object.assign({sid:s.id},r); DG.info={}; DG.ad="";
    if(r.found){ if(!s.phone&&r.place.phone) s.phone=r.place.phone; if(!s.area&&r.place.addr) s.area=r.place.addr; if(s.biz==="기타"&&/음식점|카페/.test(r.place.cat)) s.biz="식당·카페"; }
    try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
    vDiag(); }
  else { vDiag(); const mm=$("#dg-msg"); if(mm) mm.textContent=(r&&r.message)||"진단하지 못했습니다. 잠시 후 다시 해 보세요."; }
}
function saveDiag(){
  const A=DG.auto, s=A&&shopBy(A.sid); if(!s) return;
  const kw=A.found?A.kw.map((k,i)=>{ const v=(($(`[data-kw="${i}"]`)||{}).value||"").trim()||k.k; return {k:v,r:v===k.k?k.r:null}; }):[];
  const comp=(A.comp||[]).map((c,i)=>({name:c.name,cat:c.cat,visit:N(($(`[data-cv="${i}"]`)||{}).value),blog:N(($(`[data-cb="${i}"]`)||{}).value)}));
  const g=id=>(($(id)||{}).value||"");
  const d={date:td(),src:"kakao",found:!!A.found,place:A.place||null,kw,rv:{visit:N(g("#dg-v")),blog:N(g("#dg-b")),last:fmt8(g("#dg-l"))},comp,info:Object.assign({},DG.info),ad:DG.ad,note:g("#dg-note").trim()};
  s.diag=s.diag||[]; s.diag.unshift(d); s.log=s.log||[]; s.log.unshift({date:td(),text:(s.diag.length>1?"애프터":"첫")+" 진단 리포트"});
  if(s.stage==="후보") s.stage="진단 전달";
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  DG.auto=null; vDiag(); const o=$("#dg-out"); if(o) o.scrollIntoView({behavior:"smooth"});
}
const avg=a=>{ const v=a.filter(x=>x!=null); return v.length?Math.round(v.reduce((p,c)=>p+c,0)/v.length):null; };
function advice(d,s){
  const out=[]; const best=Math.min(...(d.kw||[]).map(k=>k.r||99));
  const cv=avg((d.comp||[]).map(c=>c.visit)), cb=avg((d.comp||[]).map(c=>c.blog));
  const miss=INFO.filter(([k])=>d.info&&d.info[k]==="없음").map(([,t])=>t);
  const lastAgo=daysAgo(d.rv&&d.rv.last);
  if(d.src==="kakao"&&!d.found) out.push(["지도 앱에 가게부터 등록하기","카카오맵에서 가게가 검색되지 않습니다. 손님이 지도에서 찾을 수 없는 상태입니다. 카카오맵·네이버 지도에 가게를 등록(무료)하는 것이 가장 먼저 할 일입니다."]);
  if(d.src==="kakao"&&d.found&&d.place&&!d.place.phone) out.push(["지도에 전화번호 넣기","카카오맵 가게 정보에 전화번호가 없습니다. 손님이 지도에서 바로 전화할 수 있게 번호를 등록하세요."]);
  if(miss.length) out.push(["기본 정보부터 채우기",`${miss.join(", ")} 항목이 비어 있습니다. 정보가 빠진 가게는 손님이 그냥 지나칩니다. 오늘 바로 채울 수 있는 가장 쉬운 개선입니다.`]);
  if(cv!=null&&d.rv&&d.rv.visit!=null&&d.rv.visit<cv) out.push(["실제 손님 리뷰가 쌓이는 동선 만들기",`방문자 리뷰가 근처 가게 평균(${cv}개)보다 ${cv-d.rv.visit}개 적습니다. 계산대·테이블에 리뷰 요청 QR을 두고, 리뷰마다 답글을 달아 주세요. 좋은 리뷰를 조건으로 혜택을 주지는 않습니다.`]);
  if(lastAgo!=null&&lastAgo>30) out.push(["리뷰가 멈춘 가게로 보이지 않게",`가장 최근 리뷰가 ${lastAgo}일 전입니다. 최근 리뷰가 없으면 손님은 영업을 안 하는 가게로 느낍니다. 소식글을 주 1회 올리고 리뷰 요청을 시작하세요.`]);
  if(best>5&&(d.kw||[]).length) out.push(["대표 키워드에서 눈에 띄기",best===99?`넣은 검색어에서 ${d.src==="kakao"?"45":"20"}위 안에 보이지 않습니다.`+" 업종 카테고리를 구체적으로 바꾸고(예: 음식점 → 파스타 전문점), 메뉴명에 손님이 검색하는 말을 넣어 보세요.":`대표 키워드 최고 순위가 ${best}위입니다. 업종 카테고리·메뉴명·소식글에 손님이 검색하는 말을 꾸준히 넣으면 노출에 도움이 됩니다.`]);
  if(cb!=null&&d.rv&&d.rv.blog!=null&&d.rv.blog<cb) out.push(["블로그에서 우리 가게 이야기 늘리기",`블로그 리뷰가 근처 평균(${cb}개)보다 적습니다. 가게 소개 글을 직접 올리거나, 체험 협찬을 할 때는 글 첫머리에 '광고·협찬' 표시를 꼭 넣게 하세요.`]);
  if(d.ad==="안 함"&&best>3) out.push(["소액 검색광고 검토","하루 몇천 원 단위의 소액으로 핵심 키워드 노출을 시험해 볼 수 있습니다. 광고 계정과 결제는 사장님 명의로 합니다."]);
  if(d.ad==="하는 중") out.push(["광고 키워드 점검","광고를 하고 있다면 실제 문의로 이어지지 않는 키워드에 돈이 새고 있지 않은지 함께 점검해 보세요."]);
  const weak=(d.kw||[]).filter(k=>!k.r||k.r>10);
  if(d.src==="kakao"&&weak.length&&best<=5) out.push(["약한 검색어 보강하기",`'${weak[0].k}' 검색에서는 ${weak[0].r?weak[0].r+"위":"45위 안에 보이지 않습니다"}${weak[0].r?"입니다":""}. 가게 소개·메뉴명·소식글에 이 말을 자연스럽게 넣으면 이 검색어로 찾는 손님에게도 보일 수 있습니다.`]);
  if(out.length<3&&d.rv&&d.rv.visit==null) out.push(["리뷰가 꾸준히 쌓이게 하기","계산대·테이블에 리뷰 요청 QR을 두고 리뷰마다 답글을 달아 주세요. 최근 리뷰가 많을수록 손님이 믿고 찾아옵니다. 좋은 리뷰를 조건으로 혜택을 주지는 않습니다."]);
  if(out.length<3) out.push(["소식글 주 1회 올리기","이번 주 메뉴·영업 소식을 짧게 올리면 손님에게 '지금 영업 중인 가게'로 보입니다. 사장님 서비스의 소식글 만들기로 1분이면 됩니다."]);
  if(!out.length) out.push(["지금 상태 유지하기","기본이 잘 되어 있습니다. 소식글과 리뷰 답글을 꾸준히 이어가는 것이 가장 중요합니다."]);
  return out.slice(0,3);
}
function reportHTML(s,screen){
  const d=s.diag[0], prev=s.diag[1]; const cv=avg((d.comp||[]).map(c=>c.visit)), cb=avg((d.comp||[]).map(c=>c.blog));
  const cmp=(a,b)=>prev&&a!=null&&b!=null?(a===b?"":` <small style="color:${a>b?"#1E9E5A":"#D93A3F"}">(${a>b?"+":""}${a-b})</small>`):"";
  const pkw=k=>prev&&(prev.kw||[]).find(x=>x.k===k.k);
  const adv=advice(d,s);
  const body=`<div class="bo-a4">
    <div class="bo-h"><div><small>가게 진단 리포트${prev?" · 전후 비교":""}</small><h1>${E(s.name)}</h1><p>${E(s.biz)} · ${E(s.area||"")} · 확인일 ${E(d.date)}${prev?` (이전 ${E(prev.date)})`:""}</p></div></div>
    ${d.src==="kakao"?`<h3>① 지도 앱에 우리 가게가 잘 나오나요?</h3><p class="sm">${d.found?`카카오맵 등록 <b>✓</b> · 업종 ${E(((d.place||{}).cat||"").split(">").slice(1).join(" › "))} · 전화번호 ${(d.place||{}).phone?"<b>✓</b>":"<b style=\"color:#D93A3F\">✕ 미등록</b>"}`:`<b style="color:#D93A3F">카카오맵에서 가게를 찾을 수 없습니다.</b> 손님이 지도에서 검색해도 나오지 않습니다.`}</p>`:""}
    ${(d.kw||[]).length?`<h3>${d.src==="kakao"?"② 손님이 지도에서 검색하면 우리 가게는 몇 번째?":"① 손님이 검색할 때 우리 가게는 몇 번째?"}</h3>
    <table><tr><th>검색어</th><th>순위</th>${prev?"<th>이전</th>":""}</tr>${(d.kw||[]).map(k=>{const p=pkw(k);return `<tr><td>${E(k.k)}</td><td><b>${k.r?k.r+"위":(d.src==="kakao"?"45위 밖":"20위 밖")}</b></td>${prev?`<td>${p?(p.r?p.r+"위":"밖"):"-"}</td>`:""}</tr>`;}).join("")}</table>`:""}
    ${(d.rv&&(d.rv.visit!=null||d.rv.blog!=null))||(d.comp||[]).some(c=>c.visit!=null||c.blog!=null)?`<h3>③ 리뷰는 근처 가게와 비교해 어떤가?</h3>
    <table><tr><th></th><th>방문자 리뷰</th><th>블로그 리뷰</th></tr>
      <tr class="mine"><td><b>${E(s.name)}</b></td><td><b>${d.rv&&d.rv.visit!=null?d.rv.visit:"-"}</b>${prev?cmp(d.rv.visit,prev.rv&&prev.rv.visit):""}</td><td><b>${d.rv&&d.rv.blog!=null?d.rv.blog:"-"}</b>${prev?cmp(d.rv.blog,prev.rv&&prev.rv.blog):""}</td></tr>
      ${(d.comp||[]).map(c=>`<tr><td>${E(c.name)}</td><td>${c.visit!=null?c.visit:"-"}</td><td>${c.blog!=null?c.blog:"-"}</td></tr>`).join("")}
      ${cv!=null||cb!=null?`<tr><td>근처 평균</td><td>${cv!=null?cv:"-"}</td><td>${cb!=null?cb:"-"}</td></tr>`:""}
    </table>
    `:(d.comp||[]).length?`<h3>③ 같은 검색어에서 앞에 나오는 근처 가게</h3><p class="sm">${(d.comp||[]).map((c,i)=>`${i+1}. ${E(c.name)}`).join(" · ")}</p>`:""}
    ${d.rv&&d.rv.last?`<p class="sm">가장 최근 리뷰: ${E(d.rv.last)}${daysAgo(d.rv.last)!=null?` (${daysAgo(d.rv.last)}일 전)`:""}</p>`:""}
    ${INFO.some(([k])=>(d.info||{})[k]==="있음"||(d.info||{})[k]==="없음")?`<h3>④ 손님이 보는 가게 정보</h3>
    <div class="chips">${INFO.filter(([k])=>(d.info||{})[k]==="있음"||(d.info||{})[k]==="없음").map(([k,t])=>{const v=d.info[k];return `<span class="${v==="있음"?"y":"n"}">${v==="있음"?"✓":"✕"} ${t}</span>`;}).join("")}</div>`:""}
    ${d.ad&&d.ad!=="모름"?`<p class="sm">네이버 검색광고: <b>${E(d.ad)}</b></p>`:""}
    ${d.note?`<p class="sm">눈에 띈 점: ${E(d.note)}</p>`:""}
    <h3>바로 할 수 있는 개선 ${adv.length}가지</h3>
    <ol class="adv">${adv.map(([t,x])=>`<li><b>${E(t)}</b><span>${E(x)}</span></li>`).join("")}</ol>
    <div class="bo-f">사장님 가게가 지금 놓치고 있는 기회를 정리했습니다. 이 리포트는 무료이며, 받아보신 뒤 아무것도 하지 않으셔도 됩니다. 궁금한 점은 편하게 연락 주세요.<br><b>${E(realName())}</b>${realPhone()?" · "+E(realPhone()):""}<br><small>${d.src==="kakao"?"순위·등록 정보는 확인일 기준 카카오맵 검색(가게 주변) 결과이며, 리뷰 수는 직접 확인한 값입니다. 시간·위치에 따라 달라질 수 있습니다.":"순위·리뷰 수는 확인일 기준 휴대폰 검색 결과이며 시간·위치에 따라 달라질 수 있습니다."}</small></div>
  </div>`;
  return screen?`<div class="panel"><div class="row between"><h2 style="margin:0">리포트 미리보기</h2><div class="row" style="gap:6px"><button class="btn primary sm" type="button" data-boprint="${s.id}">A4 출력·PDF 저장</button><button class="btn sm" type="button" data-bocopy="${s.id}">카톡용 요약 복사</button></div></div><div class="bo-prev">${body}</div></div>`:body;
}
const A4CSS=`*{box-sizing:border-box}body{margin:0;font-family:"Pretendard",-apple-system,"Malgun Gothic",sans-serif;color:#191F28;background:#fff}
.bo-a4{width:190mm;margin:0 auto;padding:6mm 0;font-size:12.5px;line-height:1.55}
.bo-h{border-bottom:3px solid #0B1E42;padding-bottom:8px;margin-bottom:6px}.bo-h small{color:#A85F6C;font-weight:700}.bo-h h1{margin:2px 0;font-size:24px;color:#0B1E42}.bo-h p{margin:0;color:#4E5968}
h3{font-size:14px;margin:14px 0 6px;color:#0B1E42}table{width:100%;border-collapse:collapse}th,td{border:1px solid #E5E8EB;padding:5px 8px;text-align:left}th{background:#F3F4F7;font-weight:700}tr.mine td{background:#FBEFF1}
.sm{margin:6px 0 0;font-size:12px;color:#4E5968}.chips{display:flex;flex-wrap:wrap;gap:6px}.chips span{border-radius:99px;padding:3px 10px;font-size:12px;border:1px solid #E5E8EB}.chips .y{background:#EAF7F0;color:#1E9E5A}.chips .n{background:#FDECEC;color:#D93A3F}.chips .u{color:#8B95A1}
.adv{margin:0;padding-left:18px}.adv li{margin:0 0 7px}.adv b{display:block;color:#0B1E42}.adv span{color:#4E5968}
.bo-f{margin-top:14px;padding:10px 12px;background:#F3F4F7;border-radius:8px;font-size:12px;color:#4E5968}.bo-f b{color:#191F28}
@page{size:A4;margin:10mm}`;
function printHTML(title,html){
  const w=window.open("","_blank"); if(!w){ alert("팝업이 막혔습니다. 브라우저에서 팝업을 허용하세요."); return; }
  w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${E(title)}</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><style>${A4CSS}</style></head><body>${html}<script>setTimeout(function(){print()},600)<\/script></body></html>`);
  w.document.close();
}
function summaryText(s){
  const d=s.diag[0]; const adv=advice(d,s);
  return `[${s.name} 가게 진단 요약 · ${d.date}]\n`+
    (d.src==="kakao"&&!d.found?"· 카카오맵에서 가게가 검색되지 않습니다\n":"")+(d.kw||[]).map(k=>`· ${d.src==="kakao"?"지도에서 ":""}'${k.k}' 검색 ${k.r?k.r+"위":(d.src==="kakao"?"45위 밖":"20위 밖")}`).join("\n")+
    `\n· 방문자 리뷰 ${d.rv.visit!=null?d.rv.visit:"-"}개 / 블로그 리뷰 ${d.rv.blog!=null?d.rv.blog:"-"}개\n\n바로 할 수 있는 개선\n`+adv.map((a,i)=>`${i+1}. ${a[0]}`).join("\n")+
    `\n\n자세한 리포트는 따로 드릴게요. 비용 없고, 보시기만 하셔도 됩니다.\n${meName()}${mePhone()?" "+mePhone():""}`;
}

/* ---------- 3. 소식글·리뷰 답글 (문장 틀) ---------- */
const NEWS={
  "신메뉴":(n,x)=>[`[신메뉴] ${x||"새 메뉴"}가 나왔습니다 🍽\n${n}에서 오래 준비한 메뉴예요. 처음 드셔 보시는 분들 의견을 듣고 싶습니다. 방문하시면 직원에게 편하게 말씀 주세요.`,`${n} 새 소식 ✨\n이번 주부터 ${x||"새 메뉴"}를 시작합니다. 재료부터 직접 고르고 준비했어요. 맛있게 드시고 솔직한 후기 남겨 주시면 큰 힘이 됩니다.`],
  "이벤트":(n,x)=>[`[이벤트] ${x||"이번 달 이벤트"} 🎁\n${n}을 찾아 주시는 손님께 감사한 마음을 담았습니다. 자세한 내용은 매장에서 안내해 드려요.`,`${n} 이벤트 안내\n${x||"이벤트 내용"}\n기간·조건은 매장 안내문을 확인해 주세요. 늘 찾아 주셔서 감사합니다.`],
  "계절 인사":(n,x)=>[`날이 많이 ${x||"추워졌어요"} ☕\n${n}에서 따뜻하게 쉬어 가세요. 이번 주도 정성껏 준비하겠습니다.`,`${x||"계절이 바뀌었습니다"}.\n${n}은 이번 주도 변함없이 문을 엽니다. 오시는 길 조심히 오세요.`],
  "영업시간 안내":(n,x)=>[`[영업 안내] ${x||"이번 주 영업시간"}\n${n} 방문 전 참고해 주세요. 변동이 있으면 바로 소식으로 알려 드리겠습니다.`],
  "감사 인사":(n,x)=>[`${n}을 찾아 주신 모든 손님께 감사드립니다 🙏\n${x||"남겨 주신 리뷰 하나하나 다 읽고 있어요."} 더 좋은 맛과 서비스로 보답하겠습니다.`]
};
function replies(star,txt,tone,n,sign){
  const pol=tone==="친근"; const s=sign?`\n- ${sign}`:"";
  const mention="";
  if(star>=4) return [
    pol?`와 좋은 리뷰 정말 감사해요! ${mention?mention+" 좋아해 주셔서 기뻐요. ":""}다음에 오시면 더 맛있게 준비해 둘게요 😊${s}`:`소중한 리뷰 감사합니다. ${mention?mention+"을(를) 좋게 봐주셔서 기쁩니다. ":""}다음 방문 때도 만족하실 수 있도록 정성껏 준비하겠습니다.${s}`,
    pol?`찾아와 주시고 후기까지 남겨 주셔서 감사합니다! 덕분에 오늘 하루 힘이 나네요. 또 뵐게요 🙌${s}`:`${n}을 찾아 주셔서 감사합니다. 남겨 주신 말씀이 저희에게 큰 힘이 됩니다. 또 뵙기를 바랍니다.${s}`];
  if(star===3) return [
    `방문해 주시고 솔직한 의견 남겨 주셔서 감사합니다. 아쉬우셨던 부분은 꼭 살펴서 다음엔 더 만족하실 수 있게 하겠습니다.${s}`,
    `소중한 후기 감사합니다. 말씀해 주신 점 직원들과 함께 확인하고 고치겠습니다. 다시 한번 기회를 주시면 더 나은 모습 보여드리겠습니다.${s}`];
  return [
    `불편을 드려 정말 죄송합니다. 말씀해 주신 부분은 바로 확인해서 고치겠습니다. 괜찮으시다면 매장으로 연락 주시면 직접 사과드리고 자세히 듣고 싶습니다.${s}`,
    `기대하고 오셨을 텐데 실망을 드려 죄송합니다. 남겨 주신 내용 그대로 받아들이고 개선하겠습니다. 다음에 다시 찾아 주신다면 꼭 달라진 모습 보여드리겠습니다.${s}`];
}
function vWrite(){
  const B=$("#bo-body"); const L=D().shops; const s=shopBy(CUR)||L[0];
  B.innerHTML=`<div class="bo-two">
  <div class="panel"><h2 style="margin:0 0 10px">플레이스 소식글</h2>
    <div class="fgrid"><div class="field"><label for="nw-n">상호</label><input id="nw-n" value="${E(s?s.name:"")}"></div><div class="field"><label for="nw-t">종류</label><select id="nw-t">${Object.keys(NEWS).map(k=>`<option>${k}</option>`).join("")}</select></div></div>
    <div class="field" style="margin-top:10px"><label for="nw-x">넣을 내용</label><input id="nw-x" placeholder="예) 굴국밥 / 12월 매주 화요일 음료 서비스 / 추워졌어요"></div>
    <button class="btn primary" type="button" id="nw-go" style="margin-top:10px">소식글 만들기</button>
    <div id="nw-out" class="bo-outs"></div>
  </div>
  <div class="panel"><h2 style="margin:0 0 10px">리뷰 답글</h2>
    <div class="field"><label for="rp-t">손님 리뷰 붙여넣기</label><textarea id="rp-t" rows="3" placeholder="리뷰 내용을 그대로 붙여넣으세요"></textarea></div>
    <div class="fgrid" style="margin-top:10px"><div class="field"><label>별점·느낌</label><div class="seg" id="rp-s">${[["5","좋음"],["3","보통"],["1","불만"]].map(([v,t],i)=>`<button class="btn sm" type="button" data-rps="${v}" aria-pressed="${i===0}">${t}</button>`).join("")}</div></div>
    <div class="field"><label>말투</label><div class="seg" id="rp-o">${["정중","친근"].map((t,i)=>`<button class="btn sm" type="button" data-rpo="${t}" aria-pressed="${i===0}">${t}</button>`).join("")}</div></div>
    <div class="field"><label for="rp-g">서명</label><input id="rp-g" value="${E(s?s.name+" 사장 드림":"")}"></div></div>
    <button class="btn primary" type="button" id="rp-go" style="margin-top:10px">답글 만들기</button>
    <div id="rp-out" class="bo-outs"></div>
  </div></div>
  <p class="note" style="margin-top:10px">고친 뒤 [복사] → 스마트플레이스·배달앱에 붙여넣기</p>`;
}
const RP={s:5,o:"정중"};
function outs(id,arr){ $(id).innerHTML=arr.map((t,i)=>`<div class="bo-o"><textarea rows="4" data-oi="${id}${i}">${E(t)}</textarea><button class="btn sm" type="button" data-bocp="${id}${i}">복사</button></div>`).join(""); }


/* ---------- 2. 홍보 글 만들기 (AI) ----------
   n8n '보잇 가게 홍보 글 AI' (POST boit-shop-post): write = 네이버 블로그용 글·실사 이미지 프롬프트·플레이스 소식·인스타 글,
   publish = daon.io.kr/store/p/<id>.html 정적 발행. 로그인 토큰으로 본인 확인. */
const SP_API="https://daonpartners.app.n8n.cloud/webhook/boit-shop-post";
const PS={kind:"가게 소개",tone:"친근",writer:"owner",out:null,photos:[],busy:false,id:""};
async function spCall(body){
  try{
    const tok=(typeof CLOUD!=="undefined"&&CLOUD.sb)?(await CLOUD.sb.auth.getSession()).data.session?.access_token:null;
    if(!tok) return {ok:false,error:"보잇에 로그인해야 쓸 수 있습니다. (AI 글쓰기는 로그인한 설계사만)"};
    const r=await fetch(SP_API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign({token:tok},body))});
    const t=await r.text(); try{ return JSON.parse(t); }catch(e){ return {ok:false,error:"서버 응답을 읽지 못했습니다. ("+r.status+")"}; }
  }catch(e){ return {ok:false,error:"연결에 실패했습니다. 인터넷 연결을 확인해 주세요."}; }
}
function segH(id,key,opts){ return `<div class="seg" id="${id}">${opts.map(([v,t])=>`<button class="btn sm" type="button" data-sp="${key}" data-v="${E(v)}" aria-pressed="${PS[key]===v}">${t}</button>`).join("")}</div>`; }
function vPost(){
  const B=$("#bo-body"), L=D().shops, s=shopBy(CUR)||L[0]||{};
  const F=s.post||{};
  B.innerHTML=`<div class="panel">
    <h2 style="margin:0 0 4px">가게 홍보 글 만들기</h2>
    <p class="note" style="margin:0 0 12px">확인한 사실만 입력 · 빠진 내용은 <b>[확인 필요]</b>로 표시</p>
    ${L.length?`<div class="field" style="max-width:360px"><label for="sp-shop">개척 가게에서 불러오기</label><select id="sp-shop"><option value="">직접 입력</option>${L.map(x=>`<option value="${x.id}" ${x.id===s.id?"selected":""}>${E(x.name)}</option>`).join("")}</select></div>`:""}
    <h3 class="sp-h">1. 가게 정보</h3>
    <div class="fgrid">
      <div class="field"><label for="sp-n">상호 *</label><input id="sp-n" maxlength="40" value="${E(s.name||"")}"></div>
      <div class="field"><label for="sp-b">업종</label><input id="sp-b" maxlength="30" value="${E(s.biz||"")}" placeholder="예) 국밥집, 네일샵"></div>
      <div class="field"><label for="sp-a">지역</label><input id="sp-a" maxlength="60" value="${E(s.area||"")}" placeholder="예) 아산 탕정"></div>
      <div class="field"><label for="sp-ad">주소</label><input id="sp-ad" maxlength="120" value="${E(F.addr||"")}" placeholder="선택"></div>
      <div class="field"><label for="sp-h">영업시간·휴무</label><input id="sp-h" maxlength="200" value="${E(F.hours||"")}" placeholder="예) 매일 10:30~21:00, 월요일 휴무"></div>
      <div class="field"><label for="sp-t">가게 전화</label><input id="sp-t" maxlength="20" value="${E(F.tel||"")}" placeholder="선택"></div>
      <div class="field"><label for="sp-pk">주차</label><input id="sp-pk" maxlength="120" value="${E(F.park||"")}" placeholder="예) 건물 뒤 5대"></div>
      <div class="field"><label for="sp-pl">네이버 플레이스 주소</label><input id="sp-pl" maxlength="300" value="${E(s.place||"")}" placeholder="선택"></div>
    </div>
    <h3 class="sp-h">2. 검색 키워드</h3>
    <div class="fgrid">
      <div class="field"><label for="sp-k">대표 키워드 *</label><input id="sp-k" maxlength="30" value="${E(F.kw||"")}" placeholder="예) 탕정 국밥"></div>
      <div class="field" style="grid-column:span 2"><label for="sp-k2">보조 키워드</label><input id="sp-k2" maxlength="120" value="${E(F.kw2||"")}" placeholder="예) 탕정 점심, 아산 해장국, 탕정역 맛집 (쉼표로)"></div>
    </div>
    <p class="note" style="margin:6px 0 0">대표 키워드는 '지역 + 업종/메뉴' 2~3단어가 좋습니다. 사람들이 실제로 치는 말로 (예: 탕정 국밥 O, 아산시 탕정면 최고 국밥집 X).</p>
    <h3 class="sp-h">3. 사장님께 확인한 사실</h3>
    <div class="field"><label for="sp-f">가게 강점·사실 * <small>AI는 여기 적힌 것만 씁니다</small></label><textarea id="sp-f" class="bo-ta" rows="4" maxlength="1500" placeholder="예) 사골을 매일 아침 12시간 끓임 / 혼밥 1인석 6석 / 사장님이 직접 담근 깍두기 / 포장 가능">${E(F.facts||"")}</textarea></div>
    <div class="fgrid" style="margin-top:10px">
      <div class="field" style="grid-column:span 2"><label for="sp-m">메뉴·가격</label><textarea id="sp-m" class="bo-ta" rows="2" maxlength="800" placeholder="예) 순대국밥 9,000원, 특 11,000원 (가격은 정확할 때만)">${E(F.menu||"")}</textarea></div>
      <div class="field"><label for="sp-g">주로 오는 손님</label><input id="sp-g" maxlength="200" value="${E(F.target||"")}" placeholder="예) 근처 공장 직원, 가족 단위"></div>
    </div>
    <div class="field" style="margin-top:10px"><label for="sp-e">이벤트·신메뉴 <small>있을 때만</small></label><input id="sp-e" maxlength="400" value="${E(F.event||"")}" placeholder="예) 12월 한 달 포장 시 공깃밥 무료"></div>
    <h3 class="sp-h">4. 글 방식</h3>
    <div class="fgrid">
      <div class="field"><label>글 종류</label>${segH("sp-kind","kind",[["가게 소개","가게 소개"],["신메뉴·이벤트","신메뉴·이벤트"],["계절·정보 글","계절·정보"]])}</div>
      <div class="field"><label>말투</label>${segH("sp-tone","tone",[["친근","친근"],["전문","전문"],["감성","감성"]])}</div>
      <div class="field"><label>어디에 올리나요</label>${segH("sp-wr","writer",[["owner","사장님 블로그"],["third","다온·설계사 블로그"]])}</div>
    </div>
    <p class="note" style="margin:6px 0 0">다온·설계사 블로그(제3자)에 올리는 글은 첫 줄에 <b>[광고]</b> 표시가 자동으로 붙습니다 (공정위 추천·보증 심사지침). daon.io.kr 발행은 '다온·설계사 블로그'로 만든 글을 권장합니다.</p>
    <div class="row" style="margin-top:14px;gap:8px"><button class="btn primary" type="button" id="sp-go">AI로 글 만들기</button><span class="note" id="sp-msg"></span></div>
  </div>
  <div id="sp-out"></div>`;
  if(PS.out) spOut();
}
function spForm(){ const v=id=>($("#"+id)||{}).value||""; return {name:v("sp-n").trim(),biz:v("sp-b").trim(),area:v("sp-a").trim(),addr:v("sp-ad").trim(),hours:v("sp-h").trim(),tel:v("sp-t").trim(),park:v("sp-pk").trim(),place:v("sp-pl").trim(),kw:v("sp-k").trim(),kw2:v("sp-k2").trim(),facts:v("sp-f").trim(),menu:v("sp-m").trim(),target:v("sp-g").trim(),event:v("sp-e").trim()}; }
async function spGo(){
  if(PS.busy) return; const f=spForm(), m=$("#sp-msg");
  if(!f.name) return void(m.textContent="상호를 적어 주세요.");
  if(f.kw.length<2) return void(m.textContent="대표 키워드를 적어 주세요.");
  if(f.facts.length<10) return void(m.textContent="가게 강점·사실을 한두 줄 이상 적어 주세요.");
  const s=shopBy(($("#sp-shop")||{}).value); if(s) s.post=Object.assign({},s.post||{},f);
  PS.busy=true; const btn=$("#sp-go"); btn.disabled=true; m.textContent="AI가 글을 쓰는 중입니다. 30초~1분 걸립니다…";
  const r=await spCall({action:"write",kind:PS.kind,tone:PS.tone,writer:PS.writer,kw:f.kw,kw2:f.kw2,facts:f.facts,target:f.target,event:f.event,shop:{name:f.name,biz:f.biz,area:f.area,addr:f.addr,hours:f.hours,phone:f.tel,park:f.park,place:f.place,menu:f.menu}});
  PS.busy=false; btn.disabled=false;
  if(!r||!r.ok){ m.textContent=(r&&r.error)||"글을 만들지 못했습니다."; return; }
  m.textContent="완성됐습니다. 아래에서 고치고 복사하세요."; PS.out=r; PS.out.shop={name:f.name,biz:f.biz,area:f.area,addr:f.addr,hours:f.hours,phone:f.tel,place:f.place}; PS.photos=[]; PS.id="";
  if(s){ s.log=s.log||[]; s.log.unshift({date:td(),text:"AI 홍보 글 작성: "+r.title}); }
  spOut(); const o=$("#sp-out"); if(o) o.scrollIntoView({behavior:"smooth",block:"start"});
}
function spOut(){
  const o=PS.out, B=$("#sp-out"); if(!o||!B) return;
  const tags=(o.tags||[]).map(t=>"#"+t).join(" ");
  B.innerHTML=`<div class="panel" style="margin-top:14px">
    <h2 style="margin:0 0 10px">완성된 글</h2>
    ${(o.warn||[]).length?`<div class="bo-rule" style="margin:0 0 12px">${o.warn.map(E).join("<br>")}</div>`:""}
    <div class="field"><label for="so-title">제목 <small>${E(o.keywords&&o.keywords.main||"")} 앞쪽 배치</small></label><input id="so-title" maxlength="80" value="${E(o.title)}"></div>
    ${(o.titles_alt||[]).length?`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><span class="note">다른 제목:</span>${o.titles_alt.map(t=>`<button class="btn sm" type="button" data-sptitle="${E(t)}">${E(t)}</button>`).join("")}</div>`:""}
    <div class="field" style="margin-top:12px"><label for="so-body">블로그 본문 <small id="so-stat"></small></label><textarea id="so-body" class="bo-ta" rows="22">${E(o.body)}</textarea></div>
    <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
      <button class="btn primary" type="button" data-spcp="all">제목+본문+태그 복사</button>
      <button class="btn" type="button" data-spcp="body">본문만 복사</button>
      <a class="btn" href="https://blog.naver.com/GoBlogWrite.naver" target="_blank" rel="noopener">네이버 블로그 글쓰기 열기</a>
    </div>
    <p class="note" style="margin:8px 0 0">블로그에 붙여넣은 뒤 <b>[사진1]</b> 같은 표시 자리에 사진을 넣고 표시 글자는 지우세요. 소제목(## 줄)은 글쓰기 화면에서 '소제목' 서식으로 바꾸면 좋습니다.</p>
    <h3 class="sp-h">사진 자리별 안내 · 실사 이미지 프롬프트</h3>
    <p class="note" style="margin:0 0 8px">가장 좋은 사진은 <b>가게에서 직접 찍은 실제 사진</b>입니다(네이버는 직접 찍은 사진을 더 좋게 봅니다). AI 이미지를 쓸 때는 실제 메뉴·매장과 다르게 보이지 않게 분위기 컷에만 쓰고, 사진 아래에 'AI 생성 이미지'라고 적어 주세요.</p>
    <div class="sp-imgs">${(o.images||[]).map(x=>`<div class="sp-img"><b>사진${x.no}</b><span>${E(x.alt)}</span>${x.shot?`<small>📷 직접 찍을 때: ${E(x.shot)}</small>`:""}<div class="bo-o"><textarea rows="3" data-oi="spp${x.no}" readonly>${E(x.prompt)}</textarea><button class="btn sm" type="button" data-bocp="spp${x.no}">프롬프트 복사</button></div></div>`).join("")}</div>
    <h3 class="sp-h">태그</h3>
    <div class="bo-o"><textarea rows="2" data-oi="sptag">${E(tags)}</textarea><button class="btn sm" type="button" data-bocp="sptag">복사</button></div>
    <div class="bo-two" style="margin-top:12px">
      <div><h3 class="sp-h" style="margin-top:0">네이버 플레이스 소식글</h3><div class="bo-o"><textarea rows="7" data-oi="spnews">${E(o.place_news)}</textarea><button class="btn sm" type="button" data-bocp="spnews">복사</button></div></div>
      <div><h3 class="sp-h" style="margin-top:0">인스타그램 글</h3><div class="bo-o"><textarea rows="7" data-oi="spinsta">${E(o.insta)}</textarea><button class="btn sm" type="button" data-bocp="spinsta">복사</button></div></div>
    </div>
    ${(o.checklist||[]).length?`<h3 class="sp-h">올리기 전에 사장님께 확인할 것</h3><ul class="bo-log">${o.checklist.map(c=>`<li>☐ ${E(c)}</li>`).join("")}</ul>`:""}
  </div>
  <div class="panel" style="margin-top:14px">
    <h2 style="margin:0 0 6px">daon.io.kr 제휴업체 페이지에 발행</h2>
    <p class="note" style="margin:0 0 10px">다온파트너스 홈페이지(daon.io.kr/store)에 이 가게 소개 페이지가 생깁니다. 페이지 맨 위에 '광고 · 제휴업체 소개' 표시가 붙고, 구글·네이버 검색에 잡히도록 사이트맵에 자동 등록됩니다. <b>사장님 동의를 받은 가게만</b> 발행하세요.</p>
    <label class="btn" style="cursor:pointer">가게 사진 고르기 (최대 5장)<input type="file" id="sp-ph" accept="image/*" multiple hidden></label>
    <div class="sp-thumbs" id="sp-thumbs">${PS.photos.map((p,i)=>`<span><img src="${p}" alt=""><button type="button" data-sprm="${i}" aria-label="빼기">×</button></span>`).join("")}</div>
    <p class="note" style="margin:6px 0 0">사진은 본문 [사진1]·[사진2]… 순서대로 들어갑니다. 사진이 없으면 글만 올라갑니다.</p>
    <label class="row" style="gap:8px;margin-top:10px;font-size:14px"><input type="checkbox" id="sp-ok"> 사장님께 글 내용과 홈페이지 게시를 확인받았습니다.</label>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" type="button" id="sp-pub">${PS.id?"고친 내용으로 다시 발행":"daon.io.kr에 발행"}</button><span class="note" id="sp-pmsg"></span></div>
    ${spPubList()}
  </div>`;
  spStat();
}
function spPubList(){ const L=(D().posts||[]); if(!L.length) return ""; return `<h3 class="sp-h">내가 발행한 글</h3><ul class="bo-log">${L.slice(0,30).map(p=>`<li class="row" style="gap:8px;flex-wrap:wrap"><span>${E(p.date)} · <b>${E(p.shop)}</b> · ${E(p.title)}</span><a href="${E(p.url)}" target="_blank" rel="noopener">열기</a><button class="btn sm" type="button" data-spoff="${E(p.id)}">내리기</button></li>`).join("")}</ul>`; }
function spStat(){ const b=$("#so-body"), st=$("#so-stat"); if(!b||!st) return; const kw=(PS.out.keywords&&PS.out.keywords.main)||""; const n=kw?b.value.split(kw).length-1:0; st.textContent=`${b.value.length.toLocaleString()}자 · 대표 키워드 ${n}회 · 사진 자리 ${(b.value.match(/\[사진\s*\d+/g)||[]).length}곳`; }
function spPhotos(files){
  const left=5-PS.photos.length; Array.from(files||[]).slice(0,Math.max(0,left)).forEach(f=>{
    const rd=new FileReader(); rd.onload=()=>{ const im=new Image(); im.onload=()=>{ const k=Math.min(1,1280/Math.max(im.width,im.height)); const c=document.createElement("canvas"); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext("2d").drawImage(im,0,0,c.width,c.height); PS.photos.push(c.toDataURL("image/jpeg",0.82)); spOut(); }; im.src=rd.result; }; rd.readAsDataURL(f);
  });
}
async function spPub(){
  const m=$("#sp-pmsg"); if(!PS.out) return;
  if(!$("#sp-ok").checked) return void(m.textContent="사장님 확인 체크를 해 주세요.");
  const title=$("#so-title").value.trim(), body=$("#so-body").value;
  if(/\[확인 필요/.test(title+body)) return void(m.textContent="[확인 필요] 표시를 먼저 고쳐 주세요.");
  const btn=$("#sp-pub"); btn.disabled=true; m.textContent="발행 중입니다… (사진이 많으면 20~40초)";
  const r=await spCall({action:"publish",id:PS.id,photos:PS.photos,shop:PS.out.shop,post:{title,summary:PS.out.summary,body,tags:PS.out.tags,images:PS.out.images}});
  btn.disabled=false;
  if(!r||!r.ok){ m.textContent=(r&&r.error)||"발행하지 못했습니다."; return; }
  PS.id=r.id; const d=D(); d.posts=d.posts||[]; d.posts=d.posts.filter(p=>p.id!==r.id); d.posts.unshift({id:r.id,shop:PS.out.shop.name,title,url:r.url,date:td()});
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  spOut(); $("#sp-pmsg").innerHTML=`발행했습니다. 1~3분 뒤 열립니다: <a href="${E(r.url)}" target="_blank" rel="noopener">${E(r.url)}</a>`;
}
async function spOff(id,btn){
  if(!confirm("이 글을 daon.io.kr에서 내릴까요?")) return; btn.disabled=true;
  const r=await spCall({action:"unpublish",id}); btn.disabled=false;
  if(!r||!r.ok){ alert((r&&r.error)||"내리지 못했습니다."); return; }
  const d=D(); d.posts=(d.posts||[]).filter(p=>p.id!==id); if(PS.id===id) PS.id=""; try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){} TAB==="post"&&PS.out?spOut():render();
}

/* ---------- 4. 리뷰 요청 QR ---------- */
function vQr(){
  const B=$("#bo-body"); const s=shopBy(CUR)||D().shops[0];
  B.innerHTML=`<div class="panel">
    <div class="fgrid"><div class="field"><label for="qr-n">상호</label><input id="qr-n" value="${E(s?s.name:"")}"></div>
    <div class="field" style="grid-column:span 2"><label for="qr-u">리뷰 남기는 주소</label><input id="qr-u" value="${E(s&&s.place||"")}" placeholder="네이버 플레이스 주소 (리뷰 탭 주소면 더 좋습니다)"></div></div>
    <div class="field" style="margin-top:10px"><label for="qr-m">안내 문구</label><input id="qr-m" value="오늘 식사 어떠셨나요? 솔직한 리뷰가 저희에게 큰 힘이 됩니다."></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" type="button" id="qr-go">QR 만들기</button><button class="btn" type="button" id="qr-pr">안내문 출력 (A5 2장)</button></div>
    <p class="note" style="margin:10px 0 0">좋은 리뷰를 조건으로 혜택을 주면 안 됩니다. 혜택을 걸 때는 '리뷰 작성' 자체에만 연결하세요(별점 무관).</p>
    <div id="qr-box" style="margin-top:14px;display:flex;justify-content:center"></div>
  </div>`;
}
function loadQR(cb){ if(window.QRCode) return cb(); const sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"; sc.onload=cb; sc.onerror=()=>alert("QR 도구를 불러오지 못했습니다."); document.head.appendChild(sc); }
function makeQR(target,url,size){ target.innerHTML=""; new window.QRCode(target,{text:url,width:size,height:size,correctLevel:window.QRCode.CorrectLevel.M}); }
function qrGo(print){
  const u=$("#qr-u").value.trim(); if(!/^https?:\/\//.test(u)&&!/^naver\.me\//.test(u)){ alert("리뷰 남기는 주소(https://...)를 넣어 주세요."); return; }
  const url=/^https?:/.test(u)?u:"https://"+u;
  loadQR(()=>{ const box=$("#qr-box"); makeQR(box,url,220);
    if(!print) return;
    setTimeout(()=>{ const img=box.querySelector("img")||box.querySelector("canvas"); const src=img.tagName==="CANVAS"?img.toDataURL():img.src;
      const card=`<div class="qc"><b>${E($("#qr-n").value)}</b><img src="${src}"><p>${E($("#qr-m").value)}</p><small>휴대폰 카메라로 비춰 주세요</small></div>`;
      const w=window.open("","_blank"); if(!w) return alert("팝업이 막혔습니다.");
      w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>리뷰 요청 안내문</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"><style>body{margin:0;font-family:Pretendard,sans-serif}.pg{display:grid;grid-template-rows:1fr 1fr;height:277mm}.qc{display:flex;flex-direction:column;align-items:center;justify-content:center;border-bottom:1px dashed #ccc;text-align:center;padding:10mm}.qc b{font-size:30px;color:#0B1E42}.qc img{width:70mm;height:70mm;margin:8mm 0}.qc p{font-size:18px;margin:0 0 4mm;max-width:150mm}.qc small{color:#888;font-size:13px}@page{size:A4;margin:10mm}</style></head><body><div class="pg">${card}${card}</div><script>setTimeout(function(){print()},500)<\/script></body></html>`);
      w.document.close(); },300);
  });
}

/* ---------- 5. 접촉 문구 ---------- */
/* ---------- 스크립트 (2026-12-03): 접촉 문구 + 개척 스크립트 통합. 상황·보험별 분류, 색 구분
   원칙: 법령 근거만 말하고 과장·겁주기·가입 조건 혜택 약속은 하지 않음(보험업법 제98조) ---------- */
let SC_CAT="";
function vScript(){
  const s=shopBy(CUR)||null, shop=s?s.name:"○○", me=meName(), ph=mePhone();
  const end=s&&s.ins&&s.ins.end?s.ins.end:"○월 ○일", co=s&&s.ins&&s.ins.co?s.ins.co:"현재 보험사";
  const C=[
    ["rel","첫 만남·관계","#0f7a5f","🤝",[
      ["첫 방문 인사 (말로)",`사장님, 잠깐 괜찮으세요? 이 동네에서 일하는 ${me}입니다. 요즘 동네 가게들 네이버 상태를 봐 드리고 있는데, ${shop} 검색해 보다가 눈에 띄는 게 있어서 한 장으로 정리해 왔어요. 그냥 드리는 거고 따로 하실 건 없습니다. 보시고 궁금한 것만 물어봐 주세요.`],
      ["카톡·문자 첫 연락",`사장님 안녕하세요, 이 동네에서 일하는 ${me}입니다. ${shop}을 네이버에서 찾아보다가 손님들이 보는 정보 중 아쉬운 부분이 보여서 연락드렸어요. 정리한 진단 내용을 보내드려도 될까요? 비용은 없고, 보시기만 하셔도 됩니다.${ph?"\n"+ph:""}`],
      ["진단 리포트 전달",`사장님, 말씀드린 ${shop} 진단 내용 보내드립니다. 숫자는 오늘 휴대폰으로 직접 확인한 거예요. 이 중에 바로 하실 수 있는 건 맨 아래 개선 3가지예요. 도움이 필요하시면 편하게 말씀 주세요.`],
      ["한 달 뒤 변화 보고",`사장님, 한 달 전이랑 비교해 봤어요. 숫자로 정리한 전후 비교 보내드립니다. 앞으로 직접 하셔도 되고, 계속 봐 드리길 원하시면 그것도 괜찮습니다. 편하게 정하세요.`]]],
    ["risk","사업장 보험 점검","#5f3dc4","🛡️",[
      ["보험 이야기 꺼내기",`사장님, 가게를 한 달 넘게 보다 보니 하나 여쭤보고 싶은 게 있어요. 혹시 화재보험이나 손님이 다쳤을 때 배상해 주는 보험은 어떻게 되어 있으세요? 업종·면적에 따라 법으로 꼭 들어야 하는 보험도 있어서요. 지금 비어 있는 게 있는지만 확인해 드릴게요. 가입하시라는 얘기는 아닙니다.`]]],
    ["dis","재난배상책임보험","#e8590c","🔥",[
      ["만기 임박 · 전화 첫마디",`사장님 안녕하세요, ${me}입니다. ${shop} 재난배상책임보험 만기가 ${end}로 확인돼서 연락드렸어요. 이 보험은 재난안전법 제76조의5에 따라 의무가입이라 만기 전에 갱신이 필요합니다. 지금 조건 그대로 갱신할지, 다른 곳과 보험료 비교해 볼지 정해 드리려고요. 5분만 시간 괜찮으세요?`],
      ["만기 임박 · 방문",`사장님, ${me}입니다. 재난배상책임보험 만기가 다가와서 들렀어요. 이 보험은 가게에 불이 나거나 무너져서 손님이 다치거나 돌아가셨을 때 배상하는 의무보험입니다. 지금 가입하신 조건을 보여 주시면 같은 보장으로 보험료를 비교해 드릴게요. 비교만 하셔도 되고, 바꾸실지는 사장님이 정하시면 됩니다.`],
      ["미가입 명단 · 확인",`사장님, ${me}입니다. 행정안전부 공개 자료에 ${shop}이 재난배상책임보험 미가입으로 나와 있어서 확인차 왔어요. 행정 반영이 늦어서 실제로는 가입돼 있는 경우도 많습니다. 혹시 보험증권 있으시면 같이 확인해 보실래요? 가입돼 있으면 그걸로 끝이고, 아니면 의무가입 대상인지부터 같이 보겠습니다.`]]],
    ["pfc","어린이놀이시설","#c2255c","🧸",[
      ["신규 설치 가게",`사장님, ${me}입니다. 공개 자료에 가게 놀이시설이 새로 등록된 걸 봤어요. 어린이놀이시설 안전관리법 제21조에 따라 놀이시설을 넘겨받은 날부터 30일 안에 사고배상책임보험에 가입해야 하고, 사망 시 8천만 원 이상 보상되는 조건이어야 합니다. 이미 드셨는지 확인만 해 드릴게요.`],
      ["만기 안내",`사장님, ${me}입니다. ${shop} 놀이시설 보험(${co})이 ${end}에 만기예요. 놀이시설 보험은 법정 의무라 끊기면 안 돼서 미리 연락드렸습니다. 같은 보장으로 갱신 비교해 드릴까요?`]]],
    ["elv","승강기","#1971c2","🛗",[
      ["미갱신 확인",`안녕하세요, ${me}입니다. 승강기안전공단 공개 자료에 건물 승강기 책임보험이 ${end}에 끝난 뒤 새 가입 신고가 아직 안 보여서 연락드렸어요. 승강기 안전관리법 제30조에 따라 관리주체는 승강기 사고배상책임보험에 가입해야 합니다. 이미 갱신하셨는데 신고만 늦은 거라면 괜찮고요, 아니면 바로 견적 드리겠습니다.`],
      ["만기 임박",`안녕하세요, ${me}입니다. 건물 승강기 책임보험이 ${end} 만기로 확인됩니다. 갱신 전에 같은 보장 기준으로 보험료 비교해 드릴 수 있는데, 관리 담당자분 연락처를 여쭤봐도 될까요?`]]],
    ["obj","거절·질문 대응","#495057","💬",[
      ["\"뭐 파는 거 아니에요?\"",`솔직히 말씀드리면 저는 보험 일을 합니다. 그래도 이건 보험이랑 상관없이 동네 사장님들 알고 지내려고 드리는 거예요. 보험 얘기는 사장님이 먼저 물어보시기 전에는 꺼내지 않겠습니다.`],
      ["\"이미 아는 설계사 있어요\"",`네, 그러시면 그분께 맡기시는 게 맞죠. 다만 만기 때 보험료 비교만 한 번 해 보시라고 제 연락처 두고 갈게요. 필요 없으시면 안 하셔도 됩니다.${ph?" "+ph:""}`],
      ["\"보험료가 부담돼요\"",`의무보험이라 안 들 수는 없지만, 같은 보장이라도 회사마다 보험료가 다를 수 있어요. 지금 조건 그대로 비교만 해서 더 싼 곳이 있으면 알려 드릴게요.`]]],
    ["ref","소개 부탁","#2b8a3e","🌱",[
      ["소개 부탁",`사장님 덕분에 일이 재밌습니다. 혹시 주변에 네이버 때문에 고민하시는 사장님 계시면 소개해 주세요. 똑같이 무료로 진단해 드릴게요.`]]]
  ];
  const show=C.filter(c=>!SC_CAT||c[0]===SC_CAT);
  $("#bo-body").innerHTML=`<style>
    .sc-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
    .sc-chip{display:inline-flex;align-items:center;gap:5px;min-height:34px;padding:0 13px;border-radius:999px;border:1.5px solid var(--c);background:#fff;color:var(--c);font-weight:700;font-size:13px;cursor:pointer}
    .sc-chip[aria-pressed="true"]{background:var(--c);color:#fff}
    .sc-sec{margin:18px 0 8px;display:flex;align-items:center;gap:8px;font-size:15px;font-weight:800;color:var(--c)}
    .sc-sec span.n{font-size:12px;font-weight:600;color:#8a958f}
    .sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
    .sc-card{background:#fff;border:1px solid #e3e8e5;border-left:5px solid var(--c);border-radius:12px;padding:12px 14px;box-shadow:0 1px 3px rgba(0,0,0,.04);display:flex;flex-direction:column;gap:8px}
    .sc-card h4{margin:0;font-size:14px;color:#1d2b25;display:flex;justify-content:space-between;align-items:center;gap:8px}
    .sc-txt{font-size:13.5px;line-height:1.7;color:#333;white-space:pre-wrap;outline:none;border-radius:8px;padding:8px 10px;background:var(--bg)}
    .sc-txt:focus{box-shadow:0 0 0 2px var(--c) inset;background:#fff}
    .sc-cp{border:0;border-radius:999px;background:var(--c);color:#fff;font-size:12px;font-weight:700;padding:5px 12px;cursor:pointer;white-space:nowrap}
    .sc-head{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,#eef7f2,#f3f0ff)}
  </style>
  <div class="sc-head"><span style="font-size:13px">${s?`<b>${E(shop)}</b> 기준 — 상호·보험사·만기가 문구에 자동으로 들어갑니다`:"개척 가게 목록에서 가게를 열고 오면 상호·보험사·만기가 자동으로 들어갑니다"}</span><span class="note" style="font-size:12px">○○○·전화번호는 본인 것으로 고친 뒤 [복사] · 법령 근거만, 과장·가입 조건 혜택 약속 금지</span></div>
  <div class="sc-chips"><button class="sc-chip" style="--c:#1d2b25" type="button" data-sccat="" aria-pressed="${!SC_CAT}">전체</button>${C.map(([k,t,c,ic])=>`<button class="sc-chip" style="--c:${c}" type="button" data-sccat="${k}" aria-pressed="${SC_CAT===k}">${ic} ${t}</button>`).join("")}</div>
  ${show.map(([k,t,c,ic,L])=>`<div class="sc-sec" style="--c:${c}">${ic} ${t} <span class="n">${L.length}개</span></div>
  <div class="sc-grid">${L.map(([h,x],i)=>`<div class="sc-card" style="--c:${c};--bg:${c}0d"><h4>${E(h)}<button class="sc-cp" type="button" data-sccp="${k}${i}">복사</button></h4><div class="sc-txt" contenteditable="true" data-sct="${k}${i}">${E(x)}</div></div>`).join("")}</div>`).join("")}`;
}
function vTalk(){
  const s=shopBy(CUR)||D().shops[0]; const shop=s?s.name:"○○", me=meName(), ph=mePhone();
  const T=[
    ["첫 방문 인사 (말로)",`사장님, 잠깐 괜찮으세요? 이 동네에서 일하는 ${me}입니다. 요즘 동네 가게들 네이버 상태를 봐 드리고 있는데, ${shop} 검색해 보다가 눈에 띄는 게 있어서 한 장으로 정리해 왔어요. 그냥 드리는 거고 따로 하실 건 없습니다. 보시고 궁금한 것만 물어봐 주세요.`],
    ["카톡·문자 첫 연락",`사장님 안녕하세요, 이 동네에서 일하는 ${me}입니다. ${shop}을 네이버에서 찾아보다가 손님들이 보는 정보 중 아쉬운 부분이 보여서 연락드렸어요. 정리한 진단 내용을 보내드려도 될까요? 비용은 없고, 보시기만 하셔도 됩니다.${ph?"\n"+ph:""}`],
    ["진단 리포트 전달",`사장님, 말씀드린 ${shop} 진단 내용 보내드립니다. 숫자는 오늘 휴대폰으로 직접 확인한 거예요. 이 중에 바로 하실 수 있는 건 맨 아래 개선 3가지예요. 도움이 필요하시면 편하게 말씀 주세요.`],
    ["'뭐 파는 거 아니에요?' 물으면",`솔직히 말씀드리면 저는 보험 일을 합니다. 그래도 이건 보험이랑 상관없이 동네 사장님들 알고 지내려고 드리는 거예요. 보험 얘기는 사장님이 먼저 물어보시기 전에는 꺼내지 않겠습니다.`],
    ["한 달 뒤 변화 보고",`사장님, 한 달 전이랑 비교해 봤어요. 숫자로 정리한 전후 비교 보내드립니다. 앞으로 직접 하셔도 되고, 계속 봐 드리길 원하시면 그것도 괜찮습니다. 편하게 정하세요.`],
    ["사업장 위험 점검 제안",`사장님, 가게를 한 달 넘게 보다 보니 하나 여쭤보고 싶은 게 있어요. 혹시 화재보험이나 손님이 다쳤을 때 배상해 주는 보험은 어떻게 되어 있으세요? 업종·면적에 따라 법으로 꼭 들어야 하는 보험도 있어서요. 마케팅 진단처럼 지금 비어 있는 게 있는지만 확인해 드릴게요. 가입하시라는 얘기는 아닙니다.`],
    ["소개 부탁",`사장님 덕분에 일이 재밌습니다. 혹시 주변에 네이버 때문에 고민하시는 사장님 계시면 소개해 주세요. 똑같이 무료로 진단해 드릴게요.`]
  ];
  $("#bo-body").innerHTML=`<p class="note" style="margin:0 0 10px">${E(shop)} · ${E(me)} 기준으로 바뀌어 나옵니다. 상황에 맞게 고쳐 쓰세요. 보험 가입을 조건으로 무료 도움을 약속하는 말은 하지 않습니다.</p>
  <div class="bo-two">${T.map(([t,x],i)=>`<div class="panel"><h2 style="margin:0 0 8px;font-size:16px">${t}</h2><textarea rows="5" class="bo-ta" data-oi="tk${i}">${E(x)}</textarea><button class="btn sm" type="button" data-bocp="tk${i}" style="margin-top:6px">복사</button></div>`).join("")}</div>`;
}

/* ---------- 6. 지원사업 바로가기 ---------- */

/* ---------- 재난배상책임보험 대상 (2026-11-25) ----------
   서버 'pubdata' → 행정안전부_재난배상책임보험 사업장 정보(공공데이터포털 15125655)
   만기 임박 = 가입시설물보험정보의 보험 종료일이 오늘~N일 / 미가입 = 미가입 시설물 중 계속사업자 */
const SIDO=["서울특별시","부산광역시","대구광역시","인천광역시","전남광주통합특별시","광주광역시","대전광역시","울산광역시","세종특별자치시","경기도","강원특별자치도","충청북도","충청남도","전북특별자치도","전라남도","경상북도","경상남도","제주특별자치도"];
const DTP=[["","업종 전체"],["05","음식점"],["06","숙박업"],["14","관광숙박업"],["21","농어촌민박"],["02","주유소"],["07","물류창고"],["08","공동주택"],["03","장례식장"],["01","지하상가"],["04","여객자동차터미널"],["19","전시시설"]];
/* 2026-12-05: 행안부 재난배상 API — 만기 임박(insrInfo) · 장기계약(insrInfo 중 장기·오래된 곳) · 갱신 시기(renewFacilInfo) · 가입기록 없음(newFacilInfo) · 미가입(closeBizStatus)
   2026-12-05 대표 요청: 엑셀표처럼 한 칸에 한 값, 빈 공간 줄이기, 조회 중/완료 표시 */
const DMODE=[["expire","만기 임박"],["long","장기계약 점검"],["renew","갱신 시기"],["new","가입기록 없음"],["lapse","미가입"]];
const DNOTE={expire:"지금 유효한 보험 중 만기가 가까운 곳 (만기일 가까운 순).",
  long:"<b>보험기간이 1년보다 긴 계약을 오래전에 든 곳</b>. 오래 가입한 순. 보장·보험료 점검 제안용.",
  renew:"공공데이터에 <b>마지막 만기만 남은 곳</b>. 공공데이터에 2024년 2월 이후 계약이 거의 반영되지 않아(전국 확인) 대부분은 실제로 갱신 중입니다. 마지막 만기와 같은 월·일을 <b>매년 갱신일</b>로 보고 가까운 순.",
  new:"가입 대상인데 행안부에 <b>가입 기록이 한 번도 없는 곳</b>(행안부 '신규가입대상'). 새 가게만이 아니라 오래된 곳도 섞여 있어 인허가일 최근 순.",
  lapse:"행안부 미가입 시설 명단. 행정 반영이 늦을 수 있어 가입 여부 확인 필요."};
const DS={mode:"expire",bsf:"all",sido:"",gu:"",road:"",tp:"",days:60,age:3,page:1,res:null,busy:false,msg:"",t0:0,done:""};
const ymd8=s=>/^\d{8}$/.test(s||"")?s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6):"";
const brnoF=s=>/^\d{10}$/.test(s||"")?s.slice(0,3)+"-"+s.slice(3,5)+"-"+s.slice(5):"-";
const dUTC=s=>/^\d{8}$/.test(s||"")?Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6)):NaN;
const termY=(a,z)=>{ const d=(dUTC(z)-dUTC(a))/864e5; return isNaN(d)?0:Math.max(1,Math.round(d/365.25)); }; // 계약기간(년)
const sinceY=a=>{ const d=(Date.now()-dUTC(a))/864e5; return isNaN(d)?"":(d/365.25).toFixed(1); }; // 가입 후 경과(년)
const leftD=z=>{ const d=Math.ceil((dUTC(z)-Date.now())/864e5); return isNaN(d)?"":d; };
const snY=sn=>{ const m=/^C(\d{2})/.exec(sn||""); return m?"20"+m[1]:""; }; // 행안부 시설번호 앞자리 = 시스템 등록 연도
/* 2026-12-05 대표 요청: 조회 중이면 화면 가운데 '조회 중' 팝업(경과 초) — 개척레이더 공공데이터 조회 전부 */
const LD={n:0,t0:0,sub:"",tick:null,hide:null};
const LD_SUB={ndms:"재난배상 공공데이터 받고 휴·폐업 확인 중 · 보통 10~40초",licsync:"구청 인허가 자료 받는 중",elev:"승강기·보험 정보 받는 중 · 보통 10~20초",pfc:"어린이놀이시설 목록 받는 중",pfcsync:"전국 어린이놀이시설 목록 받는 중",spb:"특수건물 후보 목록 만드는 중",spbsync:"건축물대장 받는 중",accom:"숙박시설 화재보험 목록 확인 중",accomsync:"숙박시설 목록 받는 중",factory:"공장 목록 받는 중",facsync:"공장등록정보 받는 중",bldg:"건축물대장 연면적 확인 중",diag:"가게 진단 중",bizstatus:"국세청 휴·폐업 확인 중"};
function ldDraw(){ let o=document.getElementById("boit-ld");
  if(!o){ o=document.createElement("div"); o.id="boit-ld"; o.setAttribute("role","alert"); o.setAttribute("aria-live","assertive");
    o.innerHTML=`<style>#boit-ld{position:fixed;inset:0;background:rgba(20,30,26,.35);display:flex;align-items:center;justify-content:center;z-index:9999}#boit-ld .bx{background:#fff;border-radius:10px;padding:22px 28px;min-width:300px;max-width:90vw;box-shadow:0 10px 30px rgba(0,0,0,.2);text-align:center}#boit-ld .sp{width:34px;height:34px;margin:0 auto 12px;border:4px solid #d6e9e0;border-top-color:#0f7a5f;border-radius:50%;animation:ldsp .8s linear infinite}@keyframes ldsp{to{transform:rotate(360deg)}}#boit-ld b{font-size:17px}#boit-ld .s{font-size:13px;color:#5d6862;margin-top:6px}</style><div class="bx"><div class="sp"></div><b id="boit-ld-t">조회 중</b><div class="s" id="boit-ld-s"></div></div>`;
    document.body.appendChild(o); }
  const t=document.getElementById("boit-ld-t"), su=document.getElementById("boit-ld-s");
  if(t) t.textContent=`조회 중 · ${Math.round((Date.now()-LD.t0)/1000)}초`; if(su) su.textContent=LD.sub; }
function ldOn(sub){ clearTimeout(LD.hide); if(!LD.n&&!document.getElementById("boit-ld")){ LD.t0=Date.now(); } LD.n++; if(sub) LD.sub=sub; ldDraw(); if(!LD.tick) LD.tick=setInterval(ldDraw,1000); }
function ldOff(){ LD.n=Math.max(0,LD.n-1); if(LD.n) return; clearTimeout(LD.hide); LD.hide=setTimeout(()=>{ if(LD.n) return; clearInterval(LD.tick); LD.tick=null; const o=document.getElementById("boit-ld"); if(o) o.remove(); LD.sub=""; },250); }
async function disApi(body){
  ldOn(body&&/^(licsync|pfcsync|spbsync|accomsync|facsync)$/.test(body.action)&&LD.sub?LD.sub:body&&body.action==="licsync"?LD_SUB.licsync:(LD_SUB[body&&body.action]||"공공데이터 받는 중"));
  try{ return await disApi0(body); } finally { ldOff(); } }
async function disApi0(body){
  try{ const tok=(typeof CLOUD!=="undefined"&&CLOUD.sb)?(await CLOUD.sb.auth.getSession()).data.session?.access_token:null;
    if(!tok) return {error:"login_required",message:"보잇에 로그인한 뒤 조회할 수 있습니다."};
    const r=await fetch(BOIT_CLOUD.url+"/functions/v1/pubdata",{method:"POST",headers:{"Content-Type":"application/json",apikey:BOIT_CLOUD.key,Authorization:"Bearer "+tok},body:JSON.stringify(body)});
    return await r.json().catch(()=>({error:"bad",message:"응답을 읽지 못했습니다."}));
  }catch(e){ return {error:"net",message:"인터넷 연결을 확인하세요."}; } }

/* 2026-12-05 대표 요청: 겹치는 업체 — 다른 개척 자료(재난배상·숙박 화재보험·특수건물·어린이놀이시설)에도 있으면 '겹침' 표시, 누르면 그 보험 내용을 아래 줄에 펼침 (서버가 x.ov로 보냄) */
const OVO=new Set();
(function(){ if(document.getElementById("ov-css")) return; const st=document.createElement("style"); st.id="ov-css";
  st.textContent=`.ov-b{margin-left:4px;padding:0 6px;height:20px;border:1px solid #c9d6f0;border-radius:10px;background:#eef3ff;color:#2a4a8a;font-size:11px;cursor:pointer;white-space:nowrap}.ov-b.must{border-color:#f0c4c4;background:#fff0f0;color:#a12a2a}[data-ov]{cursor:pointer}tr.ov-r td{background:#f7f9fd;font-size:12.5px;line-height:1.7}tr.ov-r .ov-s{display:inline-block;min-width:92px;font-weight:700}`;
  document.head.appendChild(st); })();
const ovTag=(x,k)=>x.ov&&x.ov.length?`<button class="ov-b${x.ov.some(v=>v.must)?" must":""}" type="button" data-ov="${E(k)}" title="다른 개척 자료에도 있는 업체 — 눌러서 보험 내용 보기">겹침 ${x.ov.map(v=>v.src.replace(" 화재보험","").replace("어린이",""))[0]}${x.ov.length>1?" 외 "+(x.ov.length-1):""} ${OVO.has(k)?"▲":"▼"}</button>`:"";
const ovRow=(x,k,n)=>x.ov&&x.ov.length&&OVO.has(k)?`<tr class="ov-r"><td></td><td colspan="${n-1}">${x.ov.map(v=>{ const d=v.e?leftD(v.e):""; return `<div><span class="ov-s">${E(v.src)}</span> ${E(v.nm||"")}${v.co?` · 보험사 <b>${E(v.co)}</b>`:""}${v.s||v.e?` · 보험기간 ${ymd8(v.s||"")||"-"} ~ <b>${ymd8(v.e||"")||"-"}</b>`:""}${d!==""?` <span class="pill ${d<0?"ex":d<=60?"warn":"ok"}">${d<0?"만료":"D-"+d}</span>`:""}${v.note?` · <span class="mute">${E(v.note)}</span>`:""}</div>`; }).join("")}</td></tr>`:"";
const ovName=(nm,x,k)=>x.ov&&x.ov.length?`<b data-ov="${E(k)}" title="눌러서 겹치는 보험 보기">${E(nm)}</b>`:`<b>${E(nm)}</b>`;
/* 2026-12-05 대표: 쪽 넘김은 표 아래 가운데 (모든 표 같은 모양) */
const pager=(attr,page,last)=>`<div class="row" style="margin-top:10px;gap:10px;justify-content:center;align-items:center"><button class="btn" type="button" data-${attr}="-1"${page<=1?" disabled":""}>◀ 이전</button><b style="min-width:80px;text-align:center">${page} / ${last}쪽</b><button class="btn" type="button" data-${attr}="1"${page>=last?" disabled":""}>다음 ▶</button></div>`;
// 모드별 칸: [제목, 화면 값(html), 엑셀 값]
function disCols(m){
  const yr=(a,z)=>{ const y=termY(a,z); return y?y+"년":""; };
  const yrH=(a,z)=>yr(a,z); // 2026-12-05 대표: '장기' 표현 없이 보험기간만
  if(m==="expire") return [["보험 시작",x=>ymd8(x.start),x=>ymd8(x.start)],["보험 만기",x=>`<b>${ymd8(x.end)}</b>`,x=>ymd8(x.end)],["남은 일",x=>{const d=leftD(x.end);return d===""?"":d+"일";},x=>leftD(x.end)],["보험기간",x=>yrH(x.start,x.end),x=>yr(x.start,x.end)]];
  if(m==="long") return [["보험 시작",x=>`<b>${ymd8(x.start)}</b>`,x=>ymd8(x.start)],["보험 만기",x=>ymd8(x.end),x=>ymd8(x.end)],["보험기간",x=>yrH(x.start,x.end),x=>yr(x.start,x.end)],["가입 후",x=>sinceY(x.start)+"년",x=>sinceY(x.start)]];
  if(m==="renew") return [["갱신 예상일",x=>`<b>${ymd8(x.next||"")}</b>`,x=>ymd8(x.next||"")],["마지막 시작",x=>ymd8(x.start),x=>ymd8(x.start)],["마지막 만기",x=>ymd8(x.end),x=>ymd8(x.end)],["보험기간",x=>yrH(x.start,x.end),x=>yr(x.start,x.end)]];
  if(m==="new") return [["행안부 등록",x=>snY(x.sn),x=>snY(x.sn)],["인허가일",x=>x.licYmd?`<b>${ymd8(x.licYmd)}</b>`:`<span class="mute">확인 안 됨</span>`,x=>x.licYmd?ymd8(x.licYmd):""],["가입 기록",x=>x.ins==="가입"?`<span class="pill ok">가입 중</span>`:x.ins==="만료"?`<span class="pill warn">만료</span>`:x.ins?`<span class="pill ex">없음</span>`:"",x=>x.ins==="가입"?"가입 중":x.ins||""],["기록상 만기",x=>ymd8(x.insE||""),x=>ymd8(x.insE||"")]];
  return [];
}
function vDis(){
  const B=$("#bo-body");
  const sel=(id,opts,cur,w,lab)=>`<select id="${id}" style="width:${w}" aria-label="${lab||id}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${t}</option>`).join("")}</select>`;
  B.innerHTML=`<style>
    .ds-tabs{display:flex;gap:0;border-bottom:2px solid #0f7a5f;margin-bottom:8px;flex-wrap:wrap}
    .ds-tabs button{border:1px solid #cfd8d3;border-bottom:none;background:#f4f7f5;padding:7px 14px;font-size:14px;font-weight:600;cursor:pointer;border-radius:6px 6px 0 0;margin-right:2px;color:#4a5550}
    .ds-tabs button[aria-pressed="true"]{background:#0f7a5f;color:#fff;border-color:#0f7a5f}
    .ds-bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
    .ds-bar select,.ds-bar input{height:32px;padding:0 6px;border:1px solid #cfd8d3;border-radius:4px;background:#fff;font-size:13px}
    .ds-bar .btn{height:32px;padding:0 14px}
    .ds-note{font-size:12px;color:#5d6862;margin:6px 0 0;line-height:1.5}
    .ds-stat{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:4px;font-size:13px;margin-top:8px}
    .ds-stat.run{background:#fff7e0;border:1px solid #f0d58a;color:#7a5a00}
    .ds-stat.ok{background:#e8f5ee;border:1px solid #b5dcc6;color:#0f5f47}
    .ds-stat.err{background:#fdecec;border:1px solid #f0b8b8;color:#9b2222}
    .ds-spin{width:14px;height:14px;border:2px solid #e0c46a;border-top-color:#7a5a00;border-radius:50%;animation:dsspin .8s linear infinite}
    @keyframes dsspin{to{transform:rotate(360deg)}}
  </style>
  <div class="panel" style="padding:10px 12px">
    <div class="ds-tabs" role="tablist">${DMODE.map(([k,t])=>`<button type="button" data-dism="${k}" aria-pressed="${DS.mode===k}">${t}</button>`).join("")}</div>
    <div class="ds-bar">
      ${sel("ds-s",[["","시·도 선택"]].concat(SIDO.map(x=>[x,x])),DS.sido,"124px","시·도")}
      <input id="ds-g" value="${E(DS.gu)}" placeholder="시·군·구" maxlength="20" style="width:96px" aria-label="시·군·구">
      <input id="ds-r" value="${E(DS.road)}" placeholder="도로명(선택)" maxlength="30" style="width:110px" aria-label="도로명">
      ${sel("ds-t",DTP,DS.tp,"112px","업종")}
      ${DS.mode==="expire"?sel("ds-d",[[30,"만기 30일 안"],[60,"만기 60일 안"],[90,"만기 90일 안"],[180,"만기 6개월 안"],[365,"만기 1년 안"]],DS.days,"118px","만기 기간"):""}
      ${DS.mode==="long"?sel("ds-age",[[1,"가입 1년 넘음"],[3,"가입 3년 넘음"],[5,"가입 5년 넘음"],[10,"가입 10년 넘음"]],DS.age,"118px","가입 후 기간"):""}
      ${sel("ds-bsf",[["all","휴업 포함"],["nohyu","휴업 빼기"],["open","영업 중만"]],DS.bsf||"all","96px","휴업")}
      ${sel("ds-pp",[[30,"30곳씩"],[100,"100곳씩"]],DS.per||100,"82px","쪽당")}
      <button class="btn primary" type="button" id="ds-go"${DS.busy?" disabled":""}>${DS.busy?"조회 중…":"조회"}</button>
    </div>
    <p class="ds-note">${DNOTE[DS.mode]||""} 폐업은 자동으로 뺌(국세청·구청 인허가). <a href="#" id="ds-help" class="note">근거·출처</a></p>
    <p class="ds-note" id="ds-helpbox" hidden>근거 재난안전법 제76조의5·시행령 별표3, 과태료 시행령 별표5(최대 300만원) · 출처 행정안전부 재난배상책임보험 API(공공데이터포털) · 영업상태: 사업자번호 있으면 국세청, 없으면 구청 인허가(상호+도로명주소 일치할 때만) · 전화: 카카오 지도 등록 번호 · 행안부 등록 = 행안부 시설번호 앞자리 연도</p>
    <div id="ds-stat"></div>
  </div>
  <div id="ds-out" style="margin-top:8px"></div>`;
  disStat(); disOut();
}
// 조회 상태 줄: 조회 중(경과 초) / 완료(시각·건수) / 오류
let disTick=null;
function disStat(){
  const S=$("#ds-stat"); if(!S) return;
  clearInterval(disTick); disTick=null;
  S.innerHTML=(!DS.busy&&DS.msg)?`<div class="ds-stat err">${E(DS.msg)}</div>`:""; // 조회 중은 가운데 팝업, 완료 표시는 없음(2026-12-05 대표)
}
function disOut(){
  const O=$("#ds-out"); if(!O) return; const r=DS.res;
  if(!r){ O.innerHTML=""; return; }
  if(!r.rows.length){ O.innerHTML=`<div class="panel note" style="padding:10px 12px">조건에 맞는 사업장이 없습니다.</div>`; return; }
  const last=Math.max(1,Math.ceil((r.total||0)/r.per)), mlab=(DMODE.find(m=>m[0]===r.mode)||DMODE[0])[1], cols=disCols(r.mode);
  const saved=new Set(D().shops.map(x=>x.dis).filter(Boolean));
  DS.sel=DS.sel||new Set();
  const map=x=>`https://map.kakao.com/?q=${encodeURIComponent(x.name+" "+x.addr.split(/\s+/).slice(1,3).join(" "))}`;
  const bsC=s=>!s?"":/계속|영업/.test(s)?"ok":/휴업/.test(s)?"warn":"ex";
  const nSel=r.rows.filter((x,i)=>DS.sel.has(i)&&!saved.has(x.name+"|"+x.addr)).length;
  const bs=r.bsSum;
  O.innerHTML=`<style>
    .xl-wrap{overflow:auto;max-height:72vh;border:1px solid #b9c6bf;background:#fff}
    .xl{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap}
    .xl th,.xl td{border:1px solid #d9e0dc;padding:4px 7px;text-align:left;vertical-align:middle;line-height:1.35}
    .xl thead th{position:sticky;top:0;background:#e4ece8;font-weight:700;z-index:1;font-size:12px;color:#33403a}
    .xl tbody tr:nth-child(even) td{background:#f8faf9}.xl tbody tr:hover td{background:#eaf5ef}
    .xl td.n{color:#8a958f;text-align:right;width:1%}.xl td.c,.xl th.c{width:1%;text-align:center}
    .xl td.addr{white-space:normal;min-width:200px;max-width:320px}.xl .sv{color:#0f7a5f;font-weight:700}
    .xl .lg{color:#b45309}.xl .mute{color:#9aa49f}.xl .pill{padding:1px 6px;font-size:12px}
    .ds-top{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:8px 10px;border:1px solid #b9c6bf;border-bottom:none;background:#f4f7f5;font-size:13px}
    .ds-top .btn{height:30px;padding:0 10px;font-size:13px}
    .ds-top .sp{flex:1}
  </style>
  <div class="ds-top">
    <b style="font-size:15px">${mlab} ${Number(r.total||0).toLocaleString()}곳</b>
    ${bs?`<span>영업 ${bs.open} · 휴업 ${bs.hyu}${r.bsf!=="all"?"(뺌)":""} · <span style="color:#9b2222">폐업 ${bs.closed}(뺌)</span> · 확인 불가 ${bs.none}${r.bsf==="open"?"(뺌)":""}</span>`:""}
    ${r.licMsg?`<b style="color:#9b2222">${E(r.licMsg)}</b>`:""}
    <span class="sp"></span>
    <button class="btn primary" type="button" id="ds-savesel"${nSel?"":" disabled"}>선택 ${nSel}곳 저장</button>
    <button class="btn" type="button" id="ds-xls">엑셀 받기</button>
  </div>
  ${r.capped?`<div class="ds-note" style="padding:4px 10px;border:1px solid #b9c6bf;border-bottom:none;background:#fff7e0;margin:0">결과가 많아 앞쪽 ${Number(r.total).toLocaleString()}곳만 정렬했습니다. 시·군·구로 좁혀 보세요.</div>`:""}
  <div class="xl-wrap"><table class="xl"><thead><tr><th class="c"><input type="checkbox" id="ds-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>상호</th><th>업종</th><th>면적㎡</th><th>주소</th><th>연락처</th><th>번호 출처</th><th>영업상태</th>${cols.map(c=>`<th>${c[0]}</th>`).join("")}<th>저장</th></tr></thead><tbody>
  ${r.rows.map((x,i)=>{ const k=x.name+"|"+x.addr, sv=saved.has(k); return `<tr><td class="c">${sv?"":`<input type="checkbox" data-dsel="${i}"${DS.sel.has(i)?" checked":""} aria-label="${E(x.name)} 선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td><td>${ovName(x.name,x,k)}${ovTag(x,k)}${frBtn("dis",i)}</td><td>${E(x.biz)}</td><td style="text-align:right">${x.area?(x.area>=100?`<b>${x.area}</b>`:x.area):""}</td><td class="addr">${E(x.addr)}</td><td>${x.tel?`<a href="tel:${E(x.tel)}"${/^01/.test(x.tel)?' style="font-weight:700"':""}>${E(x.tel)}</a>`:`<a class="mute" href="${map(x)}" target="_blank" rel="noopener">지도</a>`}</td><td class="mute">${E(x.telSrc||"")}</td><td>${x.bs?`<span class="pill ${bsC(x.bs)}">${E(x.bs)}</span>`:`<span class="mute">${(x.st&&x.st!=="null")?E(x.st):"확인 불가"}</span>`}</td>${cols.map(c=>`<td>${c[1](x)}</td>`).join("")}<td>${sv?`<span class="sv">저장됨</span>`:`<button class="btn sm" type="button" data-dsave="${i}">저장</button>`}</td></tr>${ovRow(x,k,10+cols.length)}`; }).join("")}
  </tbody></table></div>${pager("dpg",r.page,last)}`;
  const all=$("#ds-all"); if(all){ const can=r.rows.map((x,i)=>i).filter(i=>!saved.has(r.rows[i].name+"|"+r.rows[i].addr)); all.checked=can.length>0&&can.every(i=>DS.sel.has(i)); }
}
function disXls(){
  const r=DS.res; if(!r||!r.rows.length) return; const cols=disCols(r.mode);
  const head=["상호","업종","면적(㎡)","주소","연락처","번호 출처","사업자번호","영업상태"].concat(cols.map(c=>c[0]));
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.name,x.biz,x.area||"",x.addr,x.tel||"",x.telSrc||"",x.brno?brnoF(x.brno):"",x.bs||((x.st&&x.st!=="null")?x.st:"")].concat(cols.map(c=>c[2](x))).map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`재난배상_${({expire:"만기임박",long:"장기계약",renew:"갱신시기",new:"가입기록없음",lapse:"미가입"})[r.mode]||"목록"}_${(DS.sido||"").slice(0,2)}${DS.gu||""}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function disRead(){ const v=id=>{const x=$(id);return x?x.value:"";}; DS.sido=v("#ds-s"); DS.gu=v("#ds-g").trim(); DS.road=v("#ds-r").trim(); DS.tp=v("#ds-t"); if($("#ds-d")) DS.days=+v("#ds-d")||60; if($("#ds-age")) DS.age=+v("#ds-age")||3; DS.per=+v("#ds-pp")||100; DS.bsf=v("#ds-bsf")||"all"; }
async function disGo(page){
  if(DS.busy) return; disRead(); if(!DS.sido){ DS.msg="시·도를 고르세요."; DS.done=""; vDis(); return; }
  DS.busy=true; DS.msg=""; DS.done=""; DS.t0=Date.now(); vDis();
  const r=await disApi({action:"ndms",mode:DS.mode,sido:DS.sido,gu:DS.gu,road:DS.road,tpbiz:DS.tp,days:DS.days,age:DS.age,bsf:DS.bsf||"all",per:DS.per||100,page:page||1});
  DS.busy=false;
  const fin=()=>{ const t=new Date(); DS.done=`${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")} · ${Number(DS.res.total||0).toLocaleString()}곳 · ${Math.round((Date.now()-DS.t0)/1000)}초 걸림 · 오늘 남은 조회 ${DS.res.left}회`; };
  if(r&&r.ok){ DS.res=r; DS.page=r.page; DS.msg=""; DS.sel=new Set(); fin(); } else { DS.msg=(r&&r.message)||"조회하지 못했습니다."; }
  // 2026-12-05: 이 지역 구청 인허가 자료를 처음 받는 중이면 끝까지 받은 뒤 한 번 더 조회 (첫 1회만, 이후 하루 동안 바로 확인)
  if(r&&r.ok&&r.licPending&&!DS.licLoop){ DS.licLoop=true; DS.busy=true; DS.done=""; let pct=r.licPct||0, done=false;
    ldOn(); for(let i=0;i<60&&!done;i++){ LD.sub=`구청 인허가 자료 받는 중 ${pct}% · 이 지역 처음 한 번만 1~2분`; ldDraw();
      const s=await disApi({action:"licsync",sido:DS.sido,gu:DS.gu}); if(!s||!s.ok){ ldOff(); DS.busy=false; DS.licLoop=false; DS.msg=(s&&s.message)||"인허가 자료를 받지 못했습니다."; vDis(); return; } pct=s.pct||pct; done=!!s.done; }
    DS.busy=false; DS.licLoop=false; DS.msg=""; if(done){ await disGo(page); ldOff(); return; } ldOff(); }
  vDis();
}
function disSave(i, many){
  const x=DS.res&&DS.res.rows[i]; if(!x) return;
  const k=x.name+"|"+x.addr; if(D().shops.some(s=>s.dis===k)) return;
  const biz=/음식점/.test(x.biz)?"식당·카페":/숙박|민박/.test(x.biz)?"숙박":"기타";
  const m=DS.res.mode, note=m==="expire"?`재난배상 만기 ${ymd8(x.end)}`:m==="long"?`재난배상 보험기간 ${ymd8(x.start)}~${ymd8(x.end)}(${termY(x.start,x.end)}년) — 점검 제안`:m==="renew"?`재난배상 갱신 예상일 ${ymd8(x.next||"")}(마지막 기록 ${ymd8(x.start)}~${ymd8(x.end)})`:m==="new"?`재난배상 가입기록 없음${x.licYmd?" · 인허가 "+ymd8(x.licYmd):""}`:"재난배상 미가입 명단(가입 여부 확인 필요)";
  D().shops.unshift({id:"s"+Date.now().toString(36)+i,name:x.name||"(상호 없음)",biz,area:x.addr,owner:"",phone:x.tel||"",place:"",stage:"후보",created:td(),diag:[],dis:k,brno:x.brno,bs:x.bs?{stt:x.bs,at:td()}:undefined,log:[{date:td(),text:note+(x.brno?` · 사업자 ${brnoF(x.brno)}`:"")+(x.bs?` · ${x.bs}`:"")}]});
  if(DS.sel) DS.sel.delete(i);
  if(many) return;
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  disOut();
}
function disSaveSel(){
  const ids=[...(DS.sel||[])].sort((a,b)=>b-a); if(!ids.length) return;
  ids.forEach(i=>disSave(i,true));
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  disOut(); const m=$("#ds-msg"); if(m) m.textContent=ids.length+"곳을 개척 가게에 저장했습니다.";
}
/* 2026-12-03: 공공자료에 사업자번호가 없는 줄(음식점·숙박 등)은 설계사가 번호를 넣고 바로 국세청 휴·폐업 조회 */
async function disBno(i,btn){
  const x=DS.res&&DS.res.rows[i]; if(!x) return; const inp=document.querySelector(`[data-dsbn="${i}"]`);
  const no=((inp&&inp.value)||"").replace(/\D/g,""); if(no.length!==10){ alert("사업자번호 10자리를 넣어 주세요."); if(inp) inp.focus(); return; }
  btn.disabled=true; btn.textContent="…";
  const r=await disApi({action:"bizstatus",b_no:[no]});
  if(r&&r.ok&&r.rows&&r.rows[0]){ x.brno=no; x.brnoIn=true; x.bs=r.rows[0].stt||"확인 불가"; DS.res.left=r.left;
    const sh=D().shops.find(s=>s.dis===x.name+"|"+x.addr); if(sh){ sh.brno=no; sh.bs={stt:x.bs,tax:r.rows[0].tax||"",end:r.rows[0].end||"",at:td()}; try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){} }
    disOut(); }
  else { btn.disabled=false; btn.textContent="조회"; alert((r&&r.message)||"조회하지 못했습니다."); }
}

/* ---------- 어린이놀이시설 대상 (2026-12-02) ----------
   서버 'pubdata' action pfc → 행정안전부_어린이놀이시설 정보서비스(공공데이터포털 15124519)
   공공데이터에는 보험사·만기가 없음 → 줄마다 [보험 보기](어린이놀이시설 안전관리시스템 상세 화면)로 확인 후 개척 가게에 적어 둠
   근거: 어린이놀이시설 안전관리법 제21조(관리주체 사고배상책임보험 가입 의무) */
const PPLACE=[["ALL","설치장소 전체"],["A004","식품접객업소(식당·카페)"],["A013","놀이제공영업소(키즈카페)"],["A006","어린이집"],["A007","유치원"],["A012","학원"],["A001","목욕장업소"],["A008","대규모점포"],["A009","의료기관"],["A002","도로휴게시설"],["A005","아동복지시설"],["A023","종교시설"],["A032","야영장"],["A020","주상복합"],["A010","주택단지"],["A011","학교"],["A003","도시공원"]];
const CPS_URL="https://cps.kstar.or.kr/playgroundState";
const PF={cps:false,ins:{},sido:"",gu:"",kw:"",place:"ALL",prvt:"민간",per:100,page:1,res:null,busy:false,msg:"",sel:new Set()};
const cpfUrl=sn=>"https://www.cpf.go.kr/cpf/ko/nori/0006/index.jsp?qr=y&pfctSn="+encodeURIComponent(sn);
const pfKey=x=>"pfc:"+x.sn;
function vPfc(){
  const B=$("#bo-body");
  const sel=(id,opts,cur,w)=>`<select id="${id}" style="width:${w}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${t}</option>`).join("")}</select>`;
  B.innerHTML=`<style>
    .ds-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .ds-bar select,.ds-bar input{height:36px;padding:0 8px;border:1px solid var(--line,#d7dfda);border-radius:8px;background:var(--surface,#fff);font-size:14px}
    .ds-bar .btn{height:36px;padding:0 12px}
  </style>
  <div class="row" style="gap:6px;margin-bottom:8px;flex-wrap:wrap;align-items:center">
    <button class="btn sm${PF.cps?" primary":""}" type="button" id="pf-cpsfold">보험 조회 (CPS) ${PF.cps?"▲ 닫기":"▼ 열기"}</button>
    <a class="btn sm" href="${CPS_URL}" target="_blank" rel="noopener">새 창</a>
    <span class="note" style="font-size:12px">보험사·만기 확인용 외부 화면(한국안전기술협회 CPS)</span>
  </div>
  ${PF.cps?`<div class="panel" style="padding:8px 10px;margin-bottom:10px">
    <iframe src="${CPS_URL}" title="CPS 놀이시설현황조회" style="width:100%;height:560px;border:1px solid var(--line,#d7dfda);border-radius:8px;background:#fff" loading="lazy"></iframe>
    <div class="ds-bar" style="margin-top:8px">
      <span class="note">목록에 없는 곳 직접 저장:</span>
      <input id="pfi-sn" inputmode="numeric" maxlength="10" placeholder="시설번호" style="width:90px" aria-label="시설번호">
      <input id="pfi-nm" maxlength="40" placeholder="시설명(상호)" style="width:150px" aria-label="시설명">
      <input id="pfi-ad" maxlength="80" placeholder="주소" style="width:190px" aria-label="주소">
      <input id="pfi-tel" inputmode="tel" maxlength="20" placeholder="전화" style="width:100px" aria-label="전화">
      <input id="pfi-co" maxlength="20" placeholder="보험사" style="width:80px" aria-label="보험사">
      <input id="pfi-st" data-d8 inputmode="numeric" maxlength="10" placeholder="가입일" style="width:100px" aria-label="가입일">
      <input id="pfi-en" data-d8 inputmode="numeric" maxlength="10" placeholder="만기일" style="width:100px" aria-label="만기일">
      <button class="btn primary" type="button" id="pfi-save">저장</button>
      <span class="note" id="pfi-msg"></span>
    </div>
  </div>`:""}
  <div class="panel" style="padding:12px 14px">
    <div class="ds-bar">
      ${sel("pf-s",[["","시·도"]].concat(SIDO.map(x=>[x,x])),PF.sido,"128px")}
      <input id="pf-g" value="${E(PF.gu)}" placeholder="시·군·구·읍면동" maxlength="20" style="width:130px" aria-label="시·군·구">
      ${sel("pf-p",PPLACE,PF.place,"190px")}
      ${sel("pf-v",[["민간","민간"],["공공","공공"],["","민간+공공"]],PF.prvt,"100px")}
      <input id="pf-k" value="${E(PF.kw)}" placeholder="상호(선택)" maxlength="30" style="width:110px" aria-label="상호">
      ${sel("pf-pp",[[30,"30곳씩"],[100,"100곳씩"]],PF.per,"90px")}
      <button class="btn primary" type="button" id="pf-go"${PF.busy?" disabled":""}>${PF.busy?"조회 중…":"조회"}</button>
      <span class="note" id="pf-msg">${E(PF.msg)}</span>
    </div>
    <p class="note" style="margin:8px 0 0;font-size:12px">운영 중인 <b>의무 설치·관리 대상</b>만 · 최근 설치 순 · 줄마다 <b>[보험 보기]</b>로 확인 → 보험사·만기 칸에 적고 [저장] · 근거 어린이놀이시설 안전관리법 제21조 · 출처 행정안전부(공공데이터포털)</p>
  </div>
  <div id="pf-out" style="margin-top:14px"></div>`;
  pfOut();
}
function pfOut(){
  const O=$("#pf-out"); if(!O) return; const r=PF.res;
  if(!r){ O.innerHTML=PF.busy?`<div class="panel note">그날 처음 조회하는 설치장소는 전국 목록을 받느라 10~60초 걸릴 수 있습니다(설치장소 전체는 더 걸림).</div>`:""; return; }
  if(!r.rows.length){ O.innerHTML=`<div class="panel note">조건에 맞는 놀이시설이 없습니다.</div>`; return; }
  const last=Math.max(1,Math.ceil((r.total||0)/r.per));
  const saved=new Set(D().shops.map(x=>x.dis).filter(Boolean));
  const map=x=>`https://map.kakao.com/?q=${encodeURIComponent(x.nm+" "+x.addr.split(/\s+/).slice(1,3).join(" "))}`;
  const nSel=r.rows.filter((x,i)=>PF.sel.has(i)&&!saved.has(pfKey(x))).length;
  O.innerHTML=`<style>
    .xl-wrap{overflow:auto;max-height:70vh;border:1px solid #cfd8d3;border-radius:6px;background:#fff}
    .xl{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap}
    .xl th,.xl td{border:1px solid #dfe5e1;padding:6px 8px;text-align:left;vertical-align:middle}
    .xl thead th{position:sticky;top:0;background:#eef3f0;font-weight:700;z-index:1}
    .xl tbody tr:nth-child(even) td{background:#fafcfb}.xl tbody tr:hover td{background:#eef7f2}
    .xl td.n{color:#8a958f;text-align:right;width:1%}.xl td.c,.xl th.c{width:1%;text-align:center}
    .xl td.addr{white-space:normal;min-width:220px}.xl .sv{color:#0f7a5f;font-weight:700}
    .xl .pf-in{height:30px;padding:0 6px;border:1px solid #cfd8d3;border-radius:6px;font-size:13px}
  </style>
  <div class="panel"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${E(r.place||"놀이시설")} ${Number(r.total||0).toLocaleString()}곳</b><span class="note">최근 설치 순 · ${r.page} / ${last}쪽 · 오늘 남은 조회 ${r.left}회</span></div>
  <div class="row" style="margin:10px 0 8px;gap:8px;flex-wrap:wrap;align-items:center">
    <button class="btn primary" type="button" id="pf-savesel"${nSel?"":" disabled"}>선택 ${nSel}곳 개척 가게에 저장</button>
    <button class="btn" type="button" id="pf-xls">엑셀로 받기 (이 쪽 ${r.rows.length}곳)</button>
    <span class="note">전화번호: ${r.tel===false?"[지도]로 확인":"카카오 지도 등록 번호(없으면 빈칸)"} · 보험사·만기: [보험 보기]를 눌러 확인</span>
  </div>
  <div class="xl-wrap"><table class="xl fit"><thead><tr><th class="c"><input type="checkbox" id="pf-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>시설명</th><th>주소</th><th>전화</th><th>설치일</th><th style="width:96px">보험사</th><th style="width:150px">보험 만기</th><th>보험 확인</th><th>저장</th></tr></thead><tbody>
  ${r.rows.map((x,i)=>{ const sv=saved.has(pfKey(x)); const sh=sv?D().shops.find(z=>z.dis===pfKey(x)):null; const iv=PF.ins[i]||{co:(sh&&sh.ins&&sh.ins.co)||"",end:(sh&&sh.ins&&sh.ins.end)||""}; const dd=fmt8(iv.end)?daysTo(fmt8(iv.end)):null; const ad=x.addr+(x.daddr&&x.daddr!==x.nm?" "+x.daddr:""); return `<tr><td class="c">${sv?"":`<input type="checkbox" data-pfsel="${i}"${PF.sel.has(i)?" checked":""} aria-label="${E(x.nm)} 선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td><td>${ovName(x.nm,x,pfKey(x))}${ovTag(x,pfKey(x))}${frBtn("pf",i)}<span class="sub">${E(x.place_nm)} · ${E(x.idrodr)}${x.fcar?" · "+E(x.fcar)+"㎡":""}</span></td><td>${E(ad)}</td><td class="nw">${x.tel?`<a href="tel:${E(x.tel)}">${E(x.tel)}</a>`:`<a class="note" href="${map(x)}" target="_blank" rel="noopener">지도</a>`}</td><td class="nw">${ymd8(x.instl_ymd)}</td><td><input class="pf-in" data-pfco="${i}" value="${E(iv.co)}" placeholder="보험사" maxlength="20"></td><td class="nw"><input class="pf-in" data-pfen="${i}" data-d8 inputmode="numeric" value="${E(iv.end)}" placeholder="8자리" maxlength="10" style="width:96px;min-width:0">${dd!=null?` <span class="pill ${dd<0?"ex":dd<=60?"warn":"ok"}">${dd<0?"지남":"D-"+dd}</span>`:""}</td><td class="nw"><a class="btn sm" href="${cpfUrl(x.sn)}" target="_blank" rel="noopener">보험 보기</a></td><td class="nw">${sv?`<button class="btn sm" type="button" data-pfsave="${i}">수정</button> <span class="sv">저장됨</span>`:`<button class="btn sm primary" type="button" data-pfsave="${i}">저장</button>`}</td></tr>${ovRow(x,pfKey(x),10)}`; }).join("")}
  </tbody></table></div>
  ${pager("pfpg",r.page,last)}</div>`;
  const all=$("#pf-all"); if(all){ const can=r.rows.map((x,i)=>i).filter(i=>!saved.has(pfKey(r.rows[i]))); all.checked=can.length>0&&can.every(i=>PF.sel.has(i)); }
}
function pfRead(){ const v=id=>{const x=$(id);return x?x.value:"";}; PF.sido=v("#pf-s"); PF.gu=v("#pf-g").trim(); PF.kw=v("#pf-k").trim(); PF.place=v("#pf-p")||"A004"; PF.prvt=v("#pf-v"); PF.per=+v("#pf-pp")||100; }
async function pfGo(page){
  if(PF.busy) return; pfRead(); if(!PF.sido){ PF.msg="시·도를 고르세요."; vPfc(); return; }
  PF.busy=true; PF.msg=""; PF.res=page>1?PF.res:null; vPfc();
  let r=await disApi({action:"pfc",sido:PF.sido,gu:PF.gu,kw:PF.kw,place:PF.place,prvt:PF.prvt,per:PF.per,page:page||1});
  // 2026-12-05: 전국 놀이시설 목록을 처음(또는 하루 지나) 받는 중이면 다 받은 뒤 다시 조회
  if(r&&r.ok&&r.pending){ let pct=r.pct||0; ldOn(); try{ for(let i=0;i<40&&r&&r.ok&&r.pending;i++){ LD.sub=`전국 어린이놀이시설 목록 받는 중 ${pct}% · 하루 한 번만 1~3분`; ldDraw();
      const s=await disApi({action:"pfcsync",place:PF.place}); if(!s||!s.ok){ r=s; break; } pct=s.pct||pct;
      if(s.done) r=await disApi({action:"pfc",sido:PF.sido,gu:PF.gu,kw:PF.kw,place:PF.place,prvt:PF.prvt,per:PF.per,page:page||1}); } } finally { ldOff(); } }
  PF.busy=false;
  if(r&&r.ok){ PF.res=r; PF.page=r.page; PF.msg=""; PF.sel=new Set(); PF.ins={}; } else { PF.msg=(r&&r.message)||"조회하지 못했습니다."; }
  if(TAB==="pfc") vPfc();
}
function pfXls(){
  const r=PF.res; if(!r||!r.rows.length) return;
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const head=["시설명","설치장소","주소","상세주소","전화번호","실내·외","면적㎡","설치일","민간·공공","시설번호","보험 확인 링크"];
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.nm,x.place_nm,x.addr,x.daddr,x.tel||"",x.idrodr,x.fcar,ymd8(x.instl_ymd),x.prvt,x.sn,cpfUrl(x.sn)].map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`어린이놀이시설_${(r.place||"").replace(/[^\w가-힣]/g,"")}_${(PF.sido||"").slice(0,2)}${PF.gu||""}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function pfSave(i,many){
  const x=PF.res&&PF.res.rows[i]; if(!x) return;
  const k=pfKey(x), iv=PF.ins[i]||{}, co=(iv.co||"").trim().slice(0,20), en=fmt8(iv.end);
  const old=D().shops.find(s=>s.dis===k);
  if(old){ if(!many){ const o=old.ins||{}; old.ins={co:co||o.co||"",start:o.start||"",end:en||o.end||"",at:td()}; (old.log=old.log||[]).unshift({date:td(),text:`놀이시설 보험 ${old.ins.co||"보험사 미입력"} · 만기 ${old.ins.end||"-"}`}); try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){} delete PF.ins[i]; pfOut(); const m=$("#pf-msg"); if(m) m.textContent=old.name+" 보험 정보를 고쳤습니다."; } return; }
  const biz=x.place_nm==="식품접객업소"?"식당·카페":/학원|어린이집|유치원/.test(x.place_nm)?"학원·교육":/의료/.test(x.place_nm)?"병의원·약국":"기타";
  const name=(x.daddr&&x.daddr.length<=30&&!/^\(?\d/.test(x.daddr))?x.daddr:x.nm;
  D().shops.unshift({id:"s"+Date.now().toString(36)+i,name:name||"(시설명 없음)",biz,area:x.addr,owner:"",phone:x.tel||"",place:"",stage:"후보",created:td(),diag:[],dis:k,pfct:x.sn,ins:{co,start:"",end:en,at:td()},log:[{date:td(),text:`어린이놀이시설 명단 · ${x.nm} (${x.place_nm}, 설치 ${ymd8(x.instl_ymd)}) · ${co||en?`보험 ${co||"보험사 미입력"} · 만기 ${en||"-"}`:"보험사·만기 확인 필요"}`}]});
  PF.sel.delete(i); delete PF.ins[i];
  if(many) return;
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  pfOut();
}
function pfSaveSel(){
  const ids=[...PF.sel].sort((a,b)=>b-a); if(!ids.length) return;
  ids.forEach(i=>pfSave(i,true));
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  pfOut(); const m=$("#pf-msg"); if(m) m.textContent=ids.length+"곳을 개척 가게에 저장했습니다.";
}
function pfInSave(){
  const v=id=>(($(id)||{}).value||"").trim(), m=$("#pfi-msg");
  const sn=v("#pfi-sn").replace(/\D/g,""), nm=v("#pfi-nm"), ad=v("#pfi-ad"), tel=v("#pfi-tel"), co=v("#pfi-co"), st=fmt8(v("#pfi-st")), en=fmt8(v("#pfi-en"));
  if(!nm&&!sn){ m.textContent="시설명이나 시설번호를 넣어 주세요."; return; }
  if(v("#pfi-en")&&!en){ m.textContent="만기일은 8자리(예: 20270519)로 넣어 주세요."; return; }
  const ins={co,start:st,end:en,at:td()}, txt=`놀이시설 보험 ${co||"보험사 미입력"}${st?" · 가입 "+st:""} · 만기 ${en||"-"}`;
  let s=sn?D().shops.find(x=>x.pfct===sn):null;
  if(s){ const o=s.ins||{}; s.ins={co:co||o.co||"",start:st||o.start||"",end:en||o.end||"",at:td()}; if(tel&&!s.phone) s.phone=tel; (s.log=s.log||[]).unshift({date:td(),text:txt}); }
  else{ s={id:"s"+Date.now().toString(36),name:nm||("놀이시설 "+sn),biz:"기타",area:ad,owner:"",phone:tel,place:"",stage:"후보",created:td(),diag:[],dis:sn?"pfc:"+sn:undefined,pfct:sn||undefined,ins,log:[{date:td(),text:txt}]}; D().shops.unshift(s); }
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  ["#pfi-sn","#pfi-nm","#pfi-ad","#pfi-tel","#pfi-co","#pfi-st","#pfi-en"].forEach(id=>{ const x=$(id); if(x) x.value=""; });
  m.textContent=`${s.name} 저장했습니다${en?` (만기 ${en})`:""}.`; pfOut();
}

/* ---------- 승강기 대상 (2026-12-02) ----------
   서버 'pubdata' action elev → 한국승강기안전공단 건물별승강기운행정보 + 승강기보험가입신고정보(공공데이터포털)
   근거: 승강기 안전관리법 제30조(관리주체 책임보험 가입 의무) */
const EV={sido:"",gu:"",dong:"",kind:"",btype:"",addr:"",bld:"",per:30,res:null,busy:false,msg:"",sel:new Set()};
const evKey=x=>"elv:"+x.bld+"|"+x.addr;
const EVBT=[["","건물 유형 전체"],["apt","아파트"],["offi","오피스텔"],["mall","상가·빌딩·센터"],["hosp","병원·요양"],["hotel","호텔·모텔·리조트"],["school","학교·학원·어린이집"],["rel","교회·성당·사찰"],["fac","공장·창고·물류"],["park","주차장"],["pub","관공서·복지관"]];
const EVK=[["","종류 전체"],["승객용","승객용"],["화물용","화물용"],["침대용","침대용"],["자동차용","자동차용"],["에스컬레이터","에스컬레이터"],["휠체어리프트","휠체어리프트"]];
const dLeft=s=>{ const d=ymd8(s); return d?daysTo(d):null; };
function vElev(){
  const B=$("#bo-body");
  B.innerHTML=`<div class="panel" style="padding:10px 12px">
    <div class="bo-bar">
      <select id="ev-s" style="width:128px" aria-label="시·도"><option value="">시·도</option>${SIDO.map(x=>`<option${EV.sido===x?" selected":""}>${x}</option>`).join("")}</select>
      <input id="ev-g" value="${E(EV.gu)}" placeholder="시·군·구 예) 아산시" maxlength="20" style="width:140px" aria-label="시·군·구">
      <input id="ev-a" value="${E(EV.dong)}" placeholder="읍면동·도로명(선택)" maxlength="30" style="width:150px" aria-label="읍면동·도로명">
      <select id="ev-t" style="width:150px" aria-label="건물 유형">${EVBT.map(([v,t])=>`<option value="${v}"${EV.btype===v?" selected":""}>${t}</option>`).join("")}</select>
      <select id="ev-k" style="width:120px" aria-label="승강기 종류">${EVK.map(([v,t])=>`<option value="${v}"${EV.kind===v?" selected":""}>${t}</option>`).join("")}</select>
      <input id="ev-b" value="${E(EV.bld)}" placeholder="건물명(선택)" maxlength="30" style="width:120px" aria-label="건물명">
      <select id="ev-pp" style="width:90px" aria-label="한 쪽 수"><option value="30"${EV.per==30?" selected":""}>30대씩</option><option value="100"${EV.per==100?" selected":""}>100대씩</option></select>
      <button class="btn primary" type="button" id="ev-go"${EV.busy?" disabled":""}>${EV.busy?"조회 중…":"조회"}</button>
      <span class="note" id="ev-msg">${E(EV.msg)}</span>
    </div>
    <p class="note" style="margin:6px 0 0;font-size:12px">건물 유형은 건물명 글자로 고릅니다(공단 자료에 업종 항목이 없음) · 승강기마다 <b>보험사·보험 만기</b>를 공단 신고 자료로 붙입니다 · <b>미갱신</b> = 보험이 끝났는데 새 보험 신고가 없는 곳 · 만기 지난 곳·가까운 곳 먼저 · 근거 승강기 안전관리법 제30조 · 출처 한국승강기안전공단(공공데이터포털)</p>
  </div>
  <div id="ev-out" style="margin-top:10px"></div>`;
  evOut();
}
function evOut(){
  const O=$("#ev-out"); if(!O) return; const r=EV.res;
  if(!r){ O.innerHTML=""; return; }
  if(!r.rows.length){ O.innerHTML=`<div class="panel note">이 주소로 찾은 승강기가 없습니다. 주소를 짧게(예: 아산시 배방읍) 넣어 보세요.</div>`; return; }
  const last=r.filtered?(r.hasMore?r.page+1:r.page):Math.max(1,Math.ceil((r.total||0)/r.per));
  const saved=new Set(D().shops.map(x=>x.dis).filter(Boolean));
  const map=x=>`https://map.kakao.com/?q=${encodeURIComponent(x.bld+" "+x.addr.split(/\s+/).slice(1,3).join(" "))}`;
  const nSel=r.rows.filter((x,i)=>EV.sel.has(i)&&!saved.has(evKey(x))).length;
  const pill=s=>{ const d=dLeft(s); if(d==null) return `<span class="note">-</span>`; return `<span class="pill ${d<0?"ex":d<=60?"warn":"ok"}">${ymd8(s)}${d<0?" 지남":` D-${d}`}</span>`; };
  O.innerHTML=`<style>
    .xl-wrap{overflow:auto;max-height:70vh;border:1px solid #cfd8d3;border-radius:6px;background:#fff}
    .xl{border-collapse:collapse;width:100%;font-size:13px;white-space:nowrap}
    .xl th,.xl td{border:1px solid #dfe5e1;padding:6px 8px;text-align:left;vertical-align:middle}
    .xl thead th{position:sticky;top:0;background:#eef3f0;font-weight:700;z-index:1}
    .xl tbody tr:nth-child(even) td{background:#fafcfb}.xl tbody tr:hover td{background:#eef7f2}
    .xl td.n{color:#8a958f;text-align:right;width:1%}.xl td.c,.xl th.c{width:1%;text-align:center}
    .xl td.addr{white-space:normal;min-width:200px}.xl .sv{color:#0f7a5f;font-weight:700}
  </style>
  <div class="panel" style="padding:10px 12px"><div class="bo-bar"><b>승강기 ${Number(r.total||0).toLocaleString()}대${r.filtered&&r.scanned<0?" 이상":""}</b><span class="note">${r.filtered?(r.scanned<0?`앞쪽 ${(-r.scanned).toLocaleString()}대 중 조건에 맞는 것 · `:""):""}이 쪽 보험 만기 가까운 순 · ${r.page}${r.filtered?"":" / "+last}쪽 · 오늘 남은 조회 ${r.left}회</span>
    <button class="btn primary" type="button" id="ev-savesel"${nSel?"":" disabled"}>선택 ${nSel}건 개척 가게에 저장</button>
    <button class="btn" type="button" id="ev-xls">엑셀로 받기</button>
    ${r.insOk===false?`<span class="note err">보험 정보: '승강기보험가입신고정보' 사용 신청 필요</span>`:""}${r.maintOk===false?`<span class="note err">유지관리업체 전화: 공공데이터포털 '행정안전부_기타_승강기유지관리업체 조회서비스' 활용신청 필요</span>`:""}</div>
  <div class="xl-wrap" style="margin-top:8px"><table class="xl fit"><thead><tr><th class="c"><input type="checkbox" id="ev-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>유지관리업체</th><th>업체 전화</th><th>건물명</th><th>주소</th><th>건물 전화</th><th>보험사</th><th>보험 만기</th><th>검사 만료</th><th>저장</th></tr></thead><tbody>
  ${r.rows.map((x,i)=>{ const sv=saved.has(evKey(x)); return `<tr><td class="c">${sv?"":`<input type="checkbox" data-evsel="${i}"${EV.sel.has(i)?" checked":""} aria-label="${E(x.bld)} 선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td><td><b>${E(x.maint)}</b></td><td class="nw">${x.maintTel?`<a href="tel:${E(x.maintTel)}" style="font-weight:700">${E(x.maintTel)}</a>${x.maintHq?' <span class="note" title="이 지사의 구청 등록을 찾지 못해 같은 회사 본사 번호입니다">본사</span>':""}`:`<span class="note">${r.maintOk===false?"신청 필요":"-"}</span>`}</td><td><b>${E(x.bld)}</b>${frBtn("ev",i)}<span class="sub">${E(x.hogi)}호기 · ${E(x.kind)}</span></td><td>${E(x.addr+(x.addr2?" "+x.addr2:""))}</td><td class="nw">${x.tel?`<a href="tel:${E(x.tel)}">${E(x.tel)}</a>`:`<a class="note" href="${map(x)}" target="_blank" rel="noopener">지도</a>`}</td><td>${x.insCo?E(x.insCo)+(x.lapsed?` <span class="pill ex" title="오늘 기준 유효한 보험 신고가 없습니다">미갱신</span>`:""):`<span class="note">${x.insNone?"신고 없음":"-"}</span>`}</td><td class="nw">${pill(x.insEn)}</td><td class="nw">${ymd8(x.inspEnd)}</td><td class="nw">${sv?`<span class="sv">저장됨</span>`:`<button class="btn sm" type="button" data-evsave="${i}">저장</button>`}</td></tr>`; }).join("")}
  </tbody></table></div>
  ${pager("evpg",r.page,last)}</div>`;
  const all=$("#ev-all"); if(all){ const can=r.rows.map((x,i)=>i).filter(i=>!saved.has(evKey(r.rows[i]))); all.checked=can.length>0&&can.every(i=>EV.sel.has(i)); }
}
async function evGo(page){
  if(EV.busy) return; const v=id=>(($(id)||{}).value||"").trim();
  EV.sido=v("#ev-s"); EV.gu=v("#ev-g"); EV.dong=v("#ev-a"); EV.btype=v("#ev-t"); EV.kind=v("#ev-k"); EV.bld=v("#ev-b"); EV.per=+v("#ev-pp")||30;
  if(!EV.sido&&(EV.gu+EV.dong).length<2){ EV.msg="시·도를 고르세요."; vElev(); return; }
  EV.busy=true; EV.msg=""; vElev();
  EV.msg="보험 정보까지 붙이느라 10~20초 걸립니다…"; const m0=$("#ev-msg"); if(m0) m0.textContent=EV.msg;
  const r=await disApi({action:"elev",sido:EV.sido,gu:EV.gu,dong:EV.dong,btype:EV.btype,kind:EV.kind,bld:EV.bld,per:EV.per,page:page||1});
  EV.busy=false;
  if(r&&r.ok){ EV.res=r; EV.msg=""; EV.sel=new Set(); } else { EV.msg=(r&&r.message)||"조회하지 못했습니다."; }
  if(TAB==="elev") vElev();
}
function evXls(){
  const r=EV.res; if(!r||!r.rows.length) return;
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const head=["유지관리업체","업체 전화","건물명","주소","상세주소","건물 전화","승강기번호","호기","종류","설치장소","보험사","보험 시작","보험 만기","검사 만료"];
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.maint,(x.maintTel||"")+(x.maintHq?" (본사)":""),x.bld,x.addr,x.addr2,x.tel||"",x.no,x.hogi,x.kind,x.place,x.insCo||"",ymd8(x.insSt),ymd8(x.insEn),ymd8(x.inspEnd)].map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`승강기_${(EV.gu+EV.dong).replace(/\s+/g,"")||EV.sido}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
function evSave(i,many){
  const r=EV.res, x=r&&r.rows[i]; if(!x) return;
  const k=evKey(x); if(D().shops.some(s=>s.dis===k)) return;
  const same=r.rows.filter(y=>evKey(y)===k), ends=same.map(y=>ymd8(y.insEn)).filter(Boolean).sort();
  const co=[...new Set(same.map(y=>y.insCo).filter(Boolean))].join("·");
  D().shops.unshift({id:"s"+Date.now().toString(36)+i,name:x.bld||"(건물명 없음)",biz:"기타",area:x.addr,owner:x.maint?("유지관리 "+x.maint):"",phone:x.maintTel||x.tel||"",place:"",stage:"후보",created:td(),diag:[],dis:k,elv:same.map(y=>y.no),ins:{co,start:"",end:ends[0]||"",at:td()},log:[{date:td(),text:`승강기 ${same.length}대 · 보험 ${co||"신고 없음"}${ends[0]?" · 가장 빠른 만기 "+ends[0]:""}${x.maint?" · 유지관리 "+x.maint:""}`}]});
  same.forEach(y=>EV.sel.delete(r.rows.indexOf(y)));
  if(many) return;
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  evOut();
}
function evSaveSel(){
  const ids=[...EV.sel].sort((a,b)=>b-a); if(!ids.length) return;
  ids.forEach(i=>evSave(i,true));
  try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  evOut(); const m=$("#ev-msg"); if(m) m.textContent="개척 가게에 저장했습니다.";
}
document.addEventListener("input",e=>{ const x=e.target; if(x&&x.dataset&&x.dataset.pfen!=null){ const i=+x.dataset.pfen; PF.ins[i]=PF.ins[i]||{co:"",end:""}; PF.ins[i].end=x.value; } });
document.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target&&/^(ev-a|ev-b|ev-g|pf-g|pf-k)$/.test(e.target.id)){ e.preventDefault(); e.target.id.startsWith("ev")?evGo(1):pfGo(1); } });
document.addEventListener("keydown",e=>{ if(e.key!=="Enter"||!e.target) return; if(/^(fc-g|fc-k)$/.test(e.target.id)){ e.preventDefault(); facGo(1); } else if(e.target.id==="sb-a"){ e.preventDefault(); spbGo(); } else if(/^(sp-g|sp-k)$/.test(e.target.id)){ e.preventDefault(); spGo(1); } else if(/^(ac-g|ac-k)$/.test(e.target.id)){ e.preventDefault(); acGo(1); } });
document.addEventListener("input",e=>{ const x=e.target; if(x&&x.dataset&&(x.dataset.pfco!=null||x.dataset.pfen!=null)){ const i=+(x.dataset.pfco??x.dataset.pfen); const row=x.closest("tr"); PF.ins[i]={co:(row.querySelector("[data-pfco]")||{}).value||"",end:(row.querySelector("[data-pfen]")||{}).value||""}; } });
document.addEventListener("input",e=>{ const x=e.target; if(!x||!x.matches||!x.matches("#bo-root [data-d8]")) return; const d=x.value.replace(/\D/g,"").slice(0,8); x.value=d.length>6?d.slice(0,4)+"-"+d.slice(4,6)+"-"+d.slice(6):d.length>4?d.slice(0,4)+"-"+d.slice(4):d; });

function vFund(){
  const L=[["소상공인24","https://www.sbiz24.kr","소진공 지원사업 공고 조회·신청 (바우처·교육·고용보험료 지원 등)"],
    ["소상공인 정책자금","https://ols.semas.or.kr","경영안정자금 등 정책자금 융자 온라인 접수"],
    ["기업마당","https://www.bizinfo.go.kr","중기부 등 정부 지원사업 공고 모음"],
    ["소상공인시장진흥공단","https://www.semas.or.kr","정책자금 금리·공지, 지역센터 안내"],
    ["희망리턴패키지","https://hope.sbiz.or.kr","폐업·재기 지원 (사업정리 컨설팅·채무조정 등)"]];
  $("#bo-body").innerHTML=`<div class="bo-two">${L.map(([t,u,d])=>`<a class="panel bo-link" href="${u}" target="_blank" rel="noopener"><b>${t}</b><span>${d}</span><small>${u.replace("https://","")}</small></a>`).join("")}</div>
  <p class="note" style="margin-top:10px">지원 조건·기간은 해마다 바뀝니다. 사장님께는 공고 원문 링크를 함께 보내 드리세요. 신청 대행이 아니라 안내만 합니다.</p>`;
}


/* ---------- 개척레이더 · 중대재해 (2026-12-05) ----------
   서버 'pubdata' action factory → boit_factory (한국산업단지공단 공장등록 공공데이터, 지금은 충청남도 아산시 · 기준일 2026-09-01)
   종업원수는 공장등록 신고값 → 중대재해 대상은 '추정'으로만 표시. 0·빈칸 = 인원 미기재(확인 필요)
   근거: 중대재해처벌법 제3조(상시근로자 5명 미만 적용 제외) · 화재보험법 시행령 제2조(공장 연면적 합계 3천㎡ 이상 = 특수건물) */
const FC={sido:"충청남도",gu:"아산시",cx:"",emp:"",area:"",kw:"",per:100,res:null,busy:false,msg:"",sel:new Set(),view:"fac"};
const facKey=x=>"fac:"+x.id;
const num=n=>Number(n||0).toLocaleString();
const sapaOf=x=>x.emp==null?["확인 필요","인원 미기재"]:x.emp>=5?["대상(추정)",x.emp>=50?"50인 이상":"5~49인"]:["-","5인 미만"];
const spbOf=x=>x.area_tot==null?["미조회",""]:x.area_tot>=3000?["해당 가능",num(Math.round(x.area_tot))+"㎡"]:["기준 미만",num(Math.round(x.area_tot))+"㎡"];
function vFac(){ FC.view="fac"; facView(); }
function vFacd(){ FC.view="duty"; if(!FC.res&&!FC.emp) FC.emp="5"; facView(); }
function facView(){
  const B=$("#bo-body"), duty=FC.view==="duty";
  const sel=(id,opts,cur,w,lab)=>`<select id="${id}" style="width:${w}" aria-label="${lab}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${t}</option>`).join("")}</select>`;
  const cxs=(FC.res&&FC.res.complexes)||[];
  B.innerHTML=`${duty?`<div class="panel fc-law"><b>의무가입 대상 판정 기준</b><span><b>중대재해처벌법</b> 상시근로자 5명 이상 사업장 적용 (법 제3조, 5~49인은 2024.1.27.부터)</span><span><b>특수건물 화재보험</b> 공장 연면적 합계 3천㎡ 이상 (화재보험법 시행령 제2조) — [연면적 조회]로 건축물대장 확인</span><span class="note">인원은 공장등록 신고값이라 실제 상시근로자 수와 다를 수 있습니다. 상담 때 확인하세요. 보험은 벌금·형사책임을 대신하지 않습니다.</span></div>`:""}
  <div class="panel" style="padding:10px 12px"><div class="bo-bar">
    ${sel("fc-s",[["","시·도"]].concat(SIDO.map(x=>[x,x])),FC.sido,"128px","시·도")}
    <input id="fc-g" value="${E(FC.gu)}" placeholder="시·군·구" maxlength="20" style="width:100px" aria-label="시·군·구">
    ${sel("fc-c",[["","산업·농공단지 전체"]].concat(cxs.map(x=>[x,x])),FC.cx,"190px","단지")}
    ${sel("fc-e",[["","인원 전체"],["u5","5인 미만"],["5to49","5~49인"],["50","50인 이상"],["none","인원 미기재"]].concat(FC.emp==="5"?[["5","5인 이상 전체"]]:[]),FC.emp,"150px","인원")}
    ${sel("fc-a",[["","연면적 전체"],["3000","3천㎡ 이상"],["todo","연면적 미조회"]],FC.area,"130px","연면적")}
    <input id="fc-k" value="${E(FC.kw)}" placeholder="회사명·업종·생산품" maxlength="30" style="width:150px" aria-label="검색">
    <button class="btn primary" type="button" id="fc-go"${FC.busy?" disabled":""}>${FC.busy?"조회 중…":"조회"}</button>
    <span class="note" id="fc-msg">${E(FC.msg)}</span>
  </div></div>
  <div id="fc-out" style="margin-top:10px"></div>`;
  facOut();
}
function facOut(){
  const O=$("#fc-out"); if(!O) return; const r=FC.res, duty=FC.view==="duty";
  if(!r){ O.innerHTML=`<div class="panel note">시·도와 시·군·구를 고르고 [조회]를 누르세요. <b>전국 공장</b>(산업단지 밖 개별 공장 포함)이 조회됩니다. 시·군·구를 넣으면 한국산업단지공단 공장등록정보에서 <b>종업원 수·전화·업종</b>을 받아 옵니다(그 지역 처음 한 번만 1~3분).</div>`; return; }
  const s=r.sum||{};
  if(!r.covered){ O.innerHTML=`<div class="panel note">이 지역에서 찾은 등록공장이 없습니다. 시·군·구 이름을 확인하세요(예: 천안시, 수원시 장안구).</div>`; return; }
  const saved=new Set(D().shops.map(x=>x.dis).filter(Boolean));
  const nSel=r.rows.filter(x=>FC.sel.has(x.id)&&!saved.has(facKey(x))).length;
  const last=Math.max(1,Math.ceil((r.total||0)/r.per));
  const map=x=>`https://map.kakao.com/?q=${encodeURIComponent(x.addr)}`;
  O.innerHTML=`<style>
    .xl-wrap{overflow:auto;max-height:70vh;border:1px solid #cfd8d3;border-radius:6px;background:#fff}
    .xl{border-collapse:collapse;width:100%;font-size:12.5px;white-space:nowrap}
    .xl th,.xl td{border:1px solid #dfe5e1;padding:5px 7px;text-align:left;vertical-align:middle}
    .xl thead th{position:sticky;top:0;background:#eef3f0;font-weight:700;z-index:1}
    .xl tbody tr:nth-child(even) td{background:#fafcfb}.xl tbody tr:hover td{background:#eef7f2}
    .xl td.n{color:#8a958f;text-align:right;width:1%}.xl td.c,.xl th.c{width:1%;text-align:center}.xl td.r{text-align:right}
    .xl td.w{white-space:normal;min-width:150px;max-width:260px}.xl .sub{display:block;color:#8a958f;font-size:11.5px;white-space:normal}.xl .sv{color:#0f7a5f;font-weight:700}
  </style>
  <div class="panel">
    <div class="fc-sum"><span>전체 <b>${num(s.all)}</b>곳</span><span>5인 미만 <b>${num(s.u5)}</b></span><span>5~49인 <b>${num(s.m5)}</b></span><span>50인 이상 <b>${num(s.e50)}</b></span><span>인원 미기재 <b>${num(s.none)}</b></span><span>특수건물(연면적 3천㎡↑) <b>${num(s.a3)}</b></span><span class="note" style="margin-left:auto">조건에 맞는 곳 ${num(r.total)}곳 · ${r.page}/${last}쪽 · 오늘 남은 조회 ${r.left}회</span></div>
    <div class="row" style="margin:8px 0;gap:8px;flex-wrap:wrap;align-items:center">
      <button class="btn primary" type="button" id="fc-savesel"${nSel?"":" disabled"}>선택 ${nSel}곳 내 개척 목록에 저장</button>
      <button class="btn" type="button" id="fc-xls">엑셀로 받기 (이 쪽 ${r.rows.length}곳)</button>
      <span class="note">출처: 한국산업단지공단 공장등록정보(팩토리온 · 인원은 신고값) · 특수건물 = 건축물대장 같은 필지 연면적 합계 3천㎡ 이상(화재보험법 시행령 제2조) · 전화 없는 곳은 카카오 지도 번호${r.fonMsg?` · <b style="color:#b42318">${E(r.fonMsg)}</b>`:""}</span>
    </div>
    <div class="xl-wrap"><table class="xl"><thead><tr><th class="c"><input type="checkbox" id="fc-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>회사명</th><th class="c">진단서</th><th>단지</th><th>인원</th><th>중대재해</th><th>특수건물</th><th style="width:1%">대표자</th><th>전화</th><th style="min-width:260px">주소</th>${duty?"":"<th>생산품</th>"}</tr></thead><tbody>
    ${r.rows.map((x,i)=>{ const sv=saved.has(facKey(x)), [sj,sn]=sapaOf(x), [pj,pa]=spbOf(x);
      return `<tr><td class="c">${sv?'<span class="sv" title="저장됨">✓</span>':`<input type="checkbox" data-fsel="${x.id}"${FC.sel.has(x.id)?" checked":""} aria-label="${E(x.name)} 선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td>
      <td class="w"><b>${E(x.name)}</b><span class="sub">${E(x.industry||"")}</span></td><td class="c"><button class="btn" type="button" data-frep="fac:${x.id}" style="padding:3px 8px;font-size:12px">진단서</button></td><td class="w" style="min-width:70px;max-width:110px">${E((x.complex||"").replace(/일반산업단지$/,"산단").replace(/농공단지$/,"농공"))}</td>
      <td class="r">${x.emp==null?'<span class="note">미기재</span>':num(x.emp)+"명"}</td>
      <td>${sj==="대상(추정)"?`<b>${sj}</b>`:sj==="확인 필요"?`<span class="fc-chk">${sj}</span>`:'<span class="note">-</span>'}<span class="sub">${sn}</span></td>
      <td>${x.area_tot!=null&&x.area_tot>=3000?'<b>특수건물</b>':'<span class="note">-</span>'}</td><td style="width:1%">${ceoCell(x.ceo)}</td>
      <td>${x.tel?`<a href="tel:${E(x.tel.replace(/[^\d]/g,""))}">${E(x.tel)}</a>`:'<span class="note">-</span>'}</td>
      <td class="w" style="min-width:260px;max-width:340px">${E(x.addr.replace(/^충청남도\s/,""))} <a href="${map(x)}" target="_blank" rel="noopener" class="note">지도</a></td>${duty?"":`<td class="w" style="min-width:120px;max-width:180px">${E(x.product||"")}</td>`}</tr>`; }).join("")}
    </tbody></table></div>
    ${pager("fpg",r.page,last)}
  </div>`;
  const all=$("#fc-all"); if(all){ const can=r.rows.filter(x=>!saved.has(facKey(x))); all.checked=can.length>0&&can.every(x=>FC.sel.has(x.id)); }
}
/* 2026-12-05 법적 리스크 진단서 (회사·가게·숙박·건물) — 기획: 개척무기 기획 문서(판정 규칙). 법 의무 문장은 고정, 설계사 한 마디만 수정 가능.
   근거(프로젝트 문서 일반보험_길잡이_근거자료·일반보험_설계도우미_중대재해_근거):
   중대재해처벌법 제3조·제6조·제7조 / 산업안전보건법 제36조(위험성평가 과태료 50인↑ 2027.1.1.·50인↓ 2028.1.1.) /
   화재보험법 제5조·제23조(미가입 500만원 이하 벌금), 시행령 제2조·제5조 / 재난안전법 제76조의5·제82조(300만원 이하 과태료), 시행령 별표3 /
   승강기안전관리법 제30조·제82조(500만원 이하 과태료), 시행령 제27조 / 어린이놀이시설 안전관리법 제21조·제31조(500만원 이하 과태료), 시행령 별표7 /
   민법 제750조·실화책임법 제3조 */
const FR_FIRE=/플라스틱|합성수지|수지|고무|화학|도료|페인트|섬유|직물|방적|목재|가구|종이|펄프|스티로폼|발포|인쇄|접착|윤활|석유|용제|비닐|필름/;
const FR_SAPA={t:"중대재해처벌법 적용 여부 확인",d:"상시근로자가 5명 이상이면 업종과 관계없이 적용 대상입니다. 경영책임자에게 안전보건관리체계 구축 의무가 있습니다.",b:"중대재해처벌법 제3조"};
const FR_FREE1="위험성평가표·안전보건교육 기록 양식(법정 기록 항목 포함)", FR_FREE2="기존 보험증권 5분 요약 — 중복된 담보와 빠진 담보를 표로 정리";
const frD=e=>{ const d=leftD(e); return d===""?"":d<0?" (만기 지남)":` (D-${d})`; };
function frOvCur(x){ return (x.ov||[]).map(v=>({t:v.src,d:[v.nm,v.co?"보험사 "+v.co:"",(v.s||v.e)?`보험기간 ${ymd8(v.s||"")||"-"} ~ ${ymd8(v.e||"")||"-"}${v.e?frD(v.e):""}`:"",v.note||""].filter(Boolean).join(" · ")})); }
function frModel(kind,x,i){
  const m={kind,name:"",meta:"",law:[],chk:[],cur:[],gap:[],free:[FR_FREE2],src:"",loc:""};
  if(kind==="fac"){
    m.label="회사"; m.name=x.name; m.loc=(x.addr||"").split(/\s+/).slice(0,2).join(" ");
    m.meta=`업종 ${x.industry||"-"} · 인원 ${x.emp!=null?num(x.emp)+"명(공장등록 신고 기준)":"미기재"}${x.complex?" · "+x.complex:""}${x.product?" · 생산품 "+x.product:""}`;
    if(x.emp!=null&&x.emp>=5) m.law.push({t:"중대재해처벌법 적용 대상",d:`공장등록 신고 기준 ${num(x.emp)}명으로 상시근로자 5명 이상입니다. 경영책임자에게 안전보건관리체계 구축 의무가 있습니다.`,p:"사망사고 시 1년 이상 징역 또는 10억원 이하 벌금(법인 50억원 이하)",b:"중대재해처벌법 제3조·제4조·제6조·제7조"});
    else if(x.emp==null) m.chk.push({t:"중대재해처벌법 적용 여부 확인",d:"공장등록 정보에 인원이 없습니다. 상시근로자가 5명 이상이면 적용 대상입니다.",b:"중대재해처벌법 제3조"});
    if(x.emp==null||x.emp>=1) m.law.push({t:"위험성평가 실시·기록",d:"유해·위험요인, 위험성 결정 내용, 조치 내용을 기록하고 3년 보존해야 합니다. 개정법으로 미실시 과태료가 생겼습니다.",p:`미실시 과태료 1천만원 이하 (${x.emp!=null&&x.emp>=50?"2027.1.1.":"50인 미만 2028.1.1."}부터 적용)`,b:"산업안전보건법 제36조, 시행규칙 제37조"});
    if(x.area_tot!=null&&x.area_tot>=3000) m.law.push({t:"특수건물 — 특약부 화재보험 가입 의무",d:"같은 필지 건축물 연면적 합계가 3천㎡ 이상인 공장입니다. 건물 소유자에게 신체손해배상특약부 화재보험 가입 의무가 있습니다(임차라면 건물주 가입 여부 확인).",p:"미가입 시 500만원 이하 벌금",b:"화재보험법 제5조·제23조, 시행령 제2조"});
    const fire=FR_FIRE.test((x.industry||"")+" "+(x.product||""));
    m.gap=[{t:"옆 공장으로 불이 번진 손해",d:"불이 이웃 공장으로 번지면 원칙적으로 배상 책임이 있습니다(중과실이 아니면 법원에 배상액 경감 청구만 가능). 화재보험의 배상 특약 한도를 점검해 보시길 권합니다."+(fire?" 업종명으로 볼 때 불에 잘 타는 원료를 다루는 업종입니다.":""),b:"민법 제750조, 실화책임법 제3조"},
      {t:"불이 난 뒤 쉬는 기간의 손해",d:"의무보험은 공장이 멈춘 동안의 고정비·이익을 보상하지 않습니다. 휴업손해 담보 여부를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"},
      {t:"직원이 일하다 다친 경우",d:"일반 배상책임 특약은 직원의 업무 중 부상을 보상하지 않습니다. 산재보험 초과분 대비 여부를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"}];
    m.free=[FR_FREE1,FR_FREE2]; m.src="한국산업단지공단 공장등록정보, 국토교통부 건축물대장";
  } else if(kind==="dis"||kind==="acc"){
    const acc=kind==="acc", food=!acc&&/음식|카페|제과|휴게/.test(x.biz||""), lodge=acc||/숙박|민박/.test(x.biz||"");
    m.label=lodge?"숙박":"가게"; m.name=acc?x.nm:x.name; m.loc=(x.addr||"").split(/\s+/).slice(0,2).join(" ");
    m.meta=acc?`숙박업 · 관할 ${x.station||"-"}${x.apr?" · 사용승인 "+ymd8(x.apr):""}`:`업종 ${x.biz||"-"}${x.area?" · 영업장 면적 "+num(x.area)+"㎡":""}`;
    let st="";
    if(!acc){ const md=DS.res&&DS.res.mode;
      st=md==="expire"?`공공데이터상 보험 만기 ${ymd8(x.end)}${frD(x.end)}`:md==="long"?`공공데이터상 보험기간 ${ymd8(x.start)} ~ ${ymd8(x.end)}`:md==="renew"?`마지막 기록 만기 ${ymd8(x.end)} — 그 뒤 갱신 기록이 확인되지 않습니다`:md==="new"?(x.ins==="가입"?"가입 기록 있음":x.ins==="만료"?`기록상 만기 ${ymd8(x.insE||"")} — 만료`:"공공데이터에 가입 기록이 없습니다"):"공공데이터 미가입 명단에 있습니다(실제 가입 여부 확인 필요)"; }
    else { const dv=(x.ov||[]).find(v=>/재난/.test(v.src)); st=dv?`${dv.nm||"재난배상 기록"}${dv.e?" · 만기 "+ymd8(dv.e)+frD(dv.e):""}`:"재난배상 가입 기록은 상담 때 확인"; }
    m.law.push({t:"재난배상책임보험 가입 의무",d:`${lodge?"숙박업":food?"영업장 바닥면적 100㎡ 이상 음식점":"재난취약시설"}은 화재·붕괴·폭발로 다른 사람이 입은 피해를 보상하는 보험에 가입해야 합니다. ${st}.`,p:"미가입 과태료 300만원 이하",b:"재난안전법 제76조의5·제82조, 시행령 별표3"});
    const big=!acc&&x.area&&((food&&x.area>=2000)||(lodge&&x.area>=3000));
    if(big) m.law.push({t:"특수건물 — 특약부 화재보험 가입 의무 가능",d:`${food?"음식점 바닥면적 합계 2천㎡":"숙박업 바닥면적 합계 3천㎡"} 이상이면 특수건물입니다. 건물 소유자에게 가입 의무가 있습니다(임차라면 건물주 가입 여부 확인).`,p:"미가입 시 500만원 이하 벌금",b:"화재보험법 제5조·제23조, 시행령 제2조"});
    else m.chk.push({t:"특수건물 해당 여부 확인",d:lodge?"숙박업 바닥면적 합계 3천㎡ 이상이면 특약부 화재보험 가입 의무가 있습니다.":"휴게·일반음식점 바닥면적 합계 2천㎡ 이상이면 특약부 화재보험 가입 의무가 있습니다.",b:"화재보험법 시행령 제2조"});
    m.chk.push(FR_SAPA);
    if(acc) m.cur.push({t:"소방청 화재보험 기록",d:[x.ins_co?"보험사 "+x.ins_co:"",x.ins_e?`만기 ${ymd8(x.ins_e)}${frD(x.ins_e)}`:"기록 없음"].filter(Boolean).join(" · ")});
    m.cur=m.cur.concat(frOvCur(x));
    m.gap=[{t:"내 "+(lodge?"건물·객실 시설":"가게 시설·집기·재고")+" 손해",d:"재난배상은 다른 사람의 피해를 보상하는 보험이라 내 재산 손해는 보상하지 않습니다. 화재보험 가입 금액을 점검해 보시길 권합니다.",b:"재난안전법 제76조의5 (보상 대상: 타인 손해)"},
      {t:lodge?"투숙객 일상 사고":"손님 일상 사고·음식물 사고",d:`재난배상은 화재·붕괴·폭발 등 재난 사고 배상입니다. ${lodge?"객실·욕실에서 넘어지는":"매장에서 넘어지거나 음식으로 탈이 나는"} 사고는 시설${lodge?"":"·음식물"} 배상책임 담보를 점검해 보시길 권합니다.`,b:"임의보험 — 점검 권장"},
      {t:"쉬는 기간의 손해",d:"불이 난 뒤 영업을 못 하는 동안의 고정비·이익은 의무보험이 보상하지 않습니다. 휴업손해 담보 여부를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"}];
    m.free=[FR_FREE1,FR_FREE2]; m.src=acc?"소방청 특정소방대상물(숙박) 정보, 행정안전부 재난배상책임보험 정보":"행정안전부 재난배상책임보험 정보, 지자체 인허가 정보";
  } else if(kind==="spb"){
    m.label="건물"; m.name=x.nm||"(건물명 없음)"; m.loc=(x.road||x.addr||"").split(/\s+/).slice(0,2).join(" ");
    m.meta=`주용도 ${x.use||"-"}${x.fl?" · "+x.fl+"층":""}${x.apr?" · 사용승인 "+ymd8(x.apr):""} · 판정 ${(x.why||[]).join(", ")}`;
    m.law.push({t:"특수건물 — 특약부 화재보험 가입 의무",d:`건축물대장 기준 ${(x.why||[]).join(", ")}로 특수건물에 해당합니다. 건물 소유자는 신체손해배상특약부 화재보험에 가입하고 매년 갱신해야 합니다.`,p:"미가입 시 500만원 이하 벌금",b:"화재보험법 제5조·제23조, 시행령 제2조"});
    m.cur=frOvCur(x);
    m.gap=[{t:"의무 한도를 넘는 피해",d:"의무 보상한도는 사망 1명당 1억5천만원, 재물 사고당 10억원입니다. 그 이상 피해와 건물 휴업손해는 가입 금액·특약을 점검해 보시길 권합니다.",b:"화재보험법 시행령 제5조"},
      {t:"화재 외 시설 사고",d:"주차장·계단 등에서 생기는 일상 사고 배상은 시설소유관리자 배상책임 담보를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"}];
    m.src="국토교통부 건축물대장";
  } else if(kind==="ev"){
    m.label="건물"; m.name=x.bld; m.loc=(x.addr||"").split(/\s+/).slice(0,2).join(" ");
    m.meta=`승강기 ${x.hogi||""}호기 · ${x.kind||""}${x.maint?" · 유지관리 "+x.maint:""}`;
    const en=ymd8(x.insEn||"")||x.insEn||"";
    m.law.push({t:"승강기 사고배상책임보험 가입 의무",d:`관리주체는 승강기 사고로 다른 사람이 입은 피해를 보상하는 보험에 가입해야 합니다. ${x.insCo?`신고 기록: ${x.insCo}${en?" · 만기 "+en:""}${x.lapsed?" — 오늘 기준 유효한 신고 없음":""}`:"공공데이터에 보험 신고 기록이 없습니다"}.`,p:"미가입 과태료 500만원 이하",b:"승강기안전관리법 제30조·제82조"});
    m.gap=[{t:"의무 한도를 넘는 피해",d:"의무 보상한도는 사망 1명당 8천만원, 재산 사고당 1천만원입니다. 한도를 넘는 배상은 가입 금액을 점검해 보시길 권합니다.",b:"승강기안전관리법 시행령 제27조"},
      {t:"건물 화재·시설 사고",d:"승강기 보험은 승강기 사고만 보상합니다. 건물 화재와 일반 시설 사고 대비를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"}];
    m.src="행정안전부 승강기 정보(국가승강기정보센터)";
  } else if(kind==="pf"){
    const iv=(PF.ins&&PF.ins[i])||{}; m.label="시설"; m.name=x.nm; m.loc=(x.addr||"").split(/\s+/).slice(0,2).join(" ");
    m.meta=`어린이놀이시설 · ${x.place_nm||""} · ${x.idrodr||""}${x.instl_ymd?" · 설치 "+ymd8(x.instl_ymd):""}`;
    m.law.push({t:"어린이놀이시설 배상책임보험 가입 의무",d:`관리주체는 놀이시설 사고로 어린이가 입은 피해를 보상하는 보험에 가입해야 합니다. ${iv.co||iv.end?`확인한 기록: ${iv.co||""}${iv.end?" 만기 "+fmt8(iv.end):""}`:"가입 내용은 상담 때 확인"}.`,p:"미가입 과태료 500만원 이하",b:"어린이놀이시설 안전관리법 제21조·제31조"});
    m.cur=frOvCur(x);
    m.gap=[{t:"의무 한도를 넘는 피해",d:"의무 보상한도는 사망 1억원, 재산 250만원입니다. 한도를 넘는 배상은 가입 금액을 점검해 보시길 권합니다.",b:"어린이놀이시설 안전관리법 시행령 별표7"},
      {t:"놀이시설 밖 매장 사고",d:"놀이시설 보험은 놀이시설 사고만 보상합니다. 매장·음식물 사고 배상은 영업배상 담보를 점검해 보시길 권합니다.",b:"임의보험 — 점검 권장"}];
    m.src="행정안전부 어린이놀이시설 정보";
  }
  return m;
}
function frMe(){ let m={}; try{ m={name:ME.name||"",phone:(ME.phone&&!/0000-0000/.test(ME.phone))?ME.phone:"",company:ME.company||"",branch:ME.branch||"",reg:ME.reg||(ME.page&&ME.page.reg)||""}; }catch(e){} return m; }
function frHtml(m,memo){
  const me=frMe(), n=m.law.length, d=td();
  const box=(o,tag)=>`<div style="border:1px solid #dfe5e1;border-radius:6px;padding:9px 11px;margin:6px 0;break-inside:avoid"><b style="font-size:14px">${tag?tag+" ":""}${E(o.t)}</b><div style="margin-top:3px">${E(o.d)}</div>${o.p?`<div style="margin-top:3px;color:#b42318;font-weight:700">${E(o.p)}</div>`:""}${o.b?`<div style="margin-top:3px;color:#6b7670;font-size:11.5px">근거: ${E(o.b)}</div>`:""}</div>`;
  const top=m.law.find(o=>/징역/.test(o.p))||m.law.find(o=>/벌금/.test(o.p))||m.law[0];
  const h=t=>`<div style="font-size:15px;font-weight:800;margin-top:14px">${t}</div>`;
  return `<div class="fr-doc" style="font-family:'Pretendard','Noto Sans KR',sans-serif;color:#1d2420;font-size:12.5px;line-height:1.55;max-width:760px;margin:0 auto;background:#fff;padding:22px 26px">
  <div style="border-bottom:3px solid #0f7a5f;padding-bottom:10px"><div style="font-size:21px;font-weight:800">${E(m.name)} 법적 리스크 진단서</div>
  <div style="font-size:15px;font-weight:700;color:#b42318;margin-top:2px">과태료·처벌 해당 ${n}건</div>
  <div style="color:#6b7670;margin-top:6px">기준일 ${d} · ${E(m.meta)}</div></div>
  ${top?`<div style="background:#fdf3f2;border-radius:6px;padding:9px 11px;margin:12px 0"><b>한 줄 요약</b> · 법으로 정해진 의무 ${n}건에 해당합니다. 가장 큰 리스크: ${E(top.t)} — ${E(top.p)}</div>`:`<div style="background:#f3f6f4;border-radius:6px;padding:9px 11px;margin:12px 0"><b>한 줄 요약</b> · 공공데이터 기준으로 확인된 법정 의무는 없습니다. 아래 확인 항목을 점검해 보세요.</div>`}
  ${h("1. 법으로 정해진 의무")}${m.law.map(o=>box(o,"✔")).join("")||'<div style="color:#6b7670">해당 없음</div>'}${m.chk.map(o=>box(o,"?")).join("")}
  ${m.cur.length?h("2. 공공데이터에 있는 보험 기록")+m.cur.map(o=>box(o)).join(""):""}
  ${h(`${m.cur.length?3:2}. 의무보험으로도 비는 손해 (가입은 선택, 점검 권장)`)}${m.gap.map(o=>box(o)).join("")}
  ${h(`${m.cur.length?4:3}. 무료로 드리는 것`)}<div style="border:1px solid #dfe5e1;border-radius:6px;padding:9px 11px;margin:6px 0">${m.free.map(f=>"· "+E(f)).join("<br>")}</div>
  ${memo?`<div style="border-left:3px solid #0f7a5f;padding:6px 10px;margin:12px 0;white-space:pre-wrap">${E(memo)}</div>`:""}
  <div style="border-top:1px solid #dfe5e1;margin-top:16px;padding-top:9px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
    <div><b>${E(me.name||"담당 설계사")}</b>${me.company?" · "+E(me.company):""}${me.branch?" "+E(me.branch):""}${me.reg?" · 등록번호 "+E(me.reg):""}${me.phone?"<br>연락처 "+E(me.phone):""}</div>
    <div style="color:#6b7670;font-size:11px;max-width:380px">자료: ${E(m.src)}(${d} 조회). 공공데이터 기준이며 실제와 다를 수 있습니다. 보험은 벌금·형사책임을 대신하지 않습니다.</div></div></div>`;
}
function frKakao(m){
  const me=frMe(), top=m.law[0];
  return [`안녕하세요, ${me.name||"담당 설계사"}입니다.`,
    `${m.loc} ${m.name} 기준으로 공공데이터를 정리해 보니 법으로 정해진 의무가 ${m.law.length}건 해당됩니다.`,
    top?`특히 ${top.t}(${top.b})입니다.`:"",
    m.free.length>1?"안전서류 양식과 기존 보험증권 5분 요약을 무료로 드리고 있습니다. 필요하시면 답장 주세요.":"기존 보험증권 5분 요약을 무료로 드리고 있습니다. 필요하시면 답장 주세요.",
    `${me.name||""}${me.company?" · "+me.company:""}${me.reg?" · 등록번호 "+me.reg:""}${me.phone?" · "+me.phone:""}`].filter(Boolean).join("\n");
}
const frBtn=(k,i)=>` <button class="btn" type="button" data-frep="${k}:${i}" style="padding:1px 7px;font-size:11.5px;height:auto;vertical-align:middle">진단서</button>`;
function frOpen(key){
  const [kind,id]=String(key).split(/:(.*)/s);
  const src={fac:()=>FC.res&&FC.res.rows.find(y=>String(y.id)===id),dis:()=>DS.res&&DS.res.rows[+id],acc:()=>AC.res&&AC.res.rows[+id],spb:()=>SB.res&&SB.res.rows[+id],ev:()=>EV.res&&EV.res.rows[+id],pf:()=>PF.res&&PF.res.rows[+id]}[kind];
  const x=src&&src(); if(!x) return; const m=frModel(kind,x,+id);
  let ov=document.getElementById("fr-ov"); if(ov) ov.remove();
  ov=document.createElement("div"); ov.id="fr-ov";
  ov.style.cssText="position:fixed;inset:0;background:rgba(20,30,25,.55);z-index:9999;overflow:auto;padding:24px 12px";
  const me=frMe(), miss=!me.reg||!me.name;
  ov.innerHTML=`<div style="max-width:820px;margin:0 auto;background:#f6f8f7;border-radius:10px;padding:14px">
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
      <button class="btn primary" type="button" data-fr="kakao">카톡 전송용 문구 열기</button>
      <button class="btn" type="button" data-fr="print">PDF 저장 / 인쇄</button>
      <button class="btn" type="button" data-fr="close" style="margin-left:auto">닫기</button></div>
    ${miss?`<div style="background:#fff7e6;border-radius:6px;padding:8px 10px;margin-bottom:8px;font-size:12.5px">내 정보에 이름·등록번호를 넣으면 진단서 아래에 자동으로 표시됩니다(모집 자료 표기).</div>`:""}
    <div id="fr-kk" hidden style="background:#fff;border-radius:6px;padding:10px;margin-bottom:10px">
      <div style="color:#b42318;font-weight:700;font-size:12.5px;margin-bottom:6px">수신 동의를 받은 분에게만 보내세요. 동의 없는 광고성 문자·카톡은 정보통신망법 제50조 위반입니다.</div>
      <textarea id="fr-kt" rows="6" style="width:100%;box-sizing:border-box;font-size:13px">${E(frKakao(m))}</textarea>
      <button class="btn" type="button" data-fr="copy" style="margin-top:6px">문구 복사</button></div>
    <div style="background:#fff;border-radius:6px;padding:10px;margin-bottom:10px"><label style="font-size:12.5px;font-weight:700" for="fr-memo">설계사 한 마디 (선택 · 진단서에 들어감)</label>
      <textarea id="fr-memo" rows="2" maxlength="200" style="width:100%;box-sizing:border-box;font-size:13px" placeholder="예: 다음 주 화요일 오전에 방문드리겠습니다."></textarea>
      <div style="color:#6b7670;font-size:11.5px">법 의무·근거 문장은 수정할 수 없습니다. 상품명·보험료·보험사는 넣지 마세요.</div></div>
    <div id="fr-doc" style="border-radius:6px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.08)">${frHtml(m,"")}</div></div>`;
  document.body.appendChild(ov);
  const memo=()=>(ov.querySelector("#fr-memo").value||"").trim();
  ov.querySelector("#fr-memo").addEventListener("input",()=>{ ov.querySelector("#fr-doc").innerHTML=frHtml(m,memo()); });
  ov.addEventListener("click",e=>{
    if(e.target===ov) return ov.remove();
    const b=e.target.closest("[data-fr]"); if(!b) return; const a=b.dataset.fr;
    if(a==="close") ov.remove();
    else if(a==="kakao"){ const k=ov.querySelector("#fr-kk"); k.hidden=!k.hidden; }
    else if(a==="copy") copy(ov.querySelector("#fr-kt").value,b);
    else if(a==="print"){ const w=window.open("","_blank"); if(!w){ alert("팝업이 막혔습니다. 브라우저에서 팝업을 허용해 주세요."); return; }
      w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${E(m.name)} 법적 리스크 진단서</title><style>@page{size:A4;margin:12mm}body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${frHtml(m,memo())}<script>setTimeout(function(){window.print()},300)<\/script></body></html>`); w.document.close(); }
  });
}
const ceoCell=c=>{ const a=String(c||"").split(/\s*[,，·\/]\s*|\s{2,}/).map(v=>v.trim()).filter(Boolean); if(a.length<2) return E(a[0]||"");
  return `${E(a[0])} <button type="button" class="lnk" data-ceo="${E(a.join(", "))}" title="${E(a.join(", "))}" style="font-size:11.5px;color:#0f7a5f;padding:0;border:0;background:none;cursor:pointer;white-space:nowrap">외 ${a.length-1}</button>`; };
function facRead(){ const v=id=>{const x=$(id);return x?x.value:"";}; FC.sido=v("#fc-s"); FC.gu=v("#fc-g").trim(); FC.cx=v("#fc-c"); FC.emp=v("#fc-e"); FC.area=v("#fc-a"); FC.kw=v("#fc-k").trim(); }
async function facGo(page){
  if(FC.busy) return; if($("#fc-s")) facRead(); if(!FC.sido){ FC.msg="시·도를 고르세요."; facView(); return; }
  FC.busy=true; FC.msg=""; facView();
  const q=()=>disApi({action:"factory",sido:FC.sido,gu:FC.gu,complex:FC.cx,emp:FC.emp,area:FC.area,kw:FC.kw,per:FC.per,page:page||1});
  let r=await q();
  // 2026-12-05: 시·군·구 처음 조회 때 팩토리온 공장등록정보(인원·전화·업종)를 다 받은 뒤 다시 조회
  if(r&&r.ok&&r.pending){ let pct=r.pct||0; ldOn(); try{ for(let i=0;i<60&&r&&r.ok&&r.pending;i++){ LD.sub=`${FC.gu} 공장·건축물대장 받는 중 ${pct}% · 이 지역 처음 한 번만 몇 분`; ldDraw();
      const s=await disApi({action:"facsync",sido:FC.sido,gu:FC.gu}); if(!s||!s.ok){ r=s; break; } pct=s.pct||pct; if(s.done) r=await q(); } } finally { ldOff(); } }
  FC.busy=false;
  if(r&&r.ok){ if(FC.cx&&r.complexes&&!r.complexes.includes(FC.cx)) FC.cx=""; FC.res=r; FC.sel=new Set(); } else FC.msg=(r&&r.message)||"조회하지 못했습니다.";
  facView();
}
async function facAreaAll(){
  const r=FC.res; if(!r) return; const ids=r.rows.filter(x=>x.area_tot==null).map(x=>x.id); let ok=0;
  ldOn(); try{ for(let i=0;i<ids.length;i++){ LD.sub=`건축물대장 연면적 조회 ${i+1}/${ids.length}`; ldDraw();
    const a=await disApi0({action:"bldg",id:ids[i]}); if(a&&a.error==="day_limit"){ bnote(a.message); break; }
    if(a&&a.ok&&a.found){ const x=r.rows.find(y=>y.id===ids[i]); if(x){ x.area_tot=a.total; x.area_note=a.note; ok++; } } } } finally { ldOff(); }
  facOut(); bnote(`연면적 ${ok}곳 확인 (${ids.length}곳 조회)`);
}
async function facArea(id,btn){
  btn.disabled=true; btn.textContent="조회 중…";
  const r=await disApi({action:"bldg",id});
  if(r&&r.ok&&r.found){ const x=FC.res&&FC.res.rows.find(y=>y.id===id); if(x){ x.area_tot=r.total; x.area_note=r.note; } facOut(); bnote(`건축물대장 ${r.dongs.length}동 · 연면적 합계 ${num(r.total)}㎡ (공장 용도 ${num(r.fac)}㎡)`); }
  else { btn.disabled=false; btn.textContent="연면적 조회"; alert((r&&r.message)||"이 주소로 건축물대장을 찾지 못했습니다. 특수건물 화재 탭에서 지번 주소로 직접 조회해 보세요."); }
}
function bnote(t){ const m=$("#fc-msg")||$("#sb-msg"); if(m) m.textContent=t; }
function facSaveSel(){
  const r=FC.res; if(!r) return; let n=0;
  r.rows.filter(x=>FC.sel.has(x.id)).forEach(x=>{ const k=facKey(x); if(D().shops.some(s=>s.dis===k)) return; const [sj,sn]=sapaOf(x), [pj,pa]=spbOf(x);
    D().shops.unshift({id:"s"+Date.now().toString(36)+x.id,name:x.name,biz:"제조·공장",area:x.addr,owner:"",phone:x.tel||"",place:"",stage:"후보",created:td(),diag:[],dis:k,
      log:[{date:td(),text:`중대재해 ${sj}(${sn}${x.emp!=null?" · 신고 인원 "+x.emp+"명":""}) · 특수건물 ${pj}${pa?" "+pa:""} · ${x.complex||""} · ${x.industry||""}`}]}); n++; });
  FC.sel=new Set(); try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  facOut(); bnote(n+"곳을 내 개척 목록에 저장했습니다.");
}
function facXls(){
  const r=FC.res; if(!r||!r.rows.length) return;
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const head=["회사명","대표자","단지","업종","생산품","인원(신고)","중대재해","특수건물","연면적합계(㎡)","전화번호","팩스","주소","최초등록일","자료기준일"];
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.name,x.ceo||"",x.complex,x.industry,x.product,x.emp==null?"미기재":x.emp,sapaOf(x)[0],x.area_tot>=3000?"특수건물":"",x.area_tot?Math.round(x.area_tot):"",x.tel,x.fax||"",x.addr,x.reg_date,x.base_date].map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`중대재해_공장_${(FC.gu||FC.sido||"").replace(/\s/g,"")}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}

/* ---------- 개척레이더 · 특수건물 화재보험 (2026-12-05) ----------
   기준은 화재보험법 시행령 제2조에서 확인한 항목만 표시. 연면적은 국토교통부 건축HUB 건축물대장(표제부) — 서버 action bldg */
const SPB_RULES=[["공장","연면적 합계 3천㎡ 이상 (한 부지 여러 동 합산)"],["병원급 의료기관","연면적 합계 3천㎡ 이상"],["관광숙박업","연면적 합계 3천㎡ 이상"],["숙박업","해당 부분 바닥면적 합계 3천㎡ 이상"],["대규모점포","해당 부분 바닥면적 합계 3천㎡ 이상"],["공연장 · 방송사업","연면적 합계 3천㎡ 이상"],["학원","해당 부분 바닥면적 합계 2천㎡ 이상"],["목욕장업 · 영화상영관","해당 부분 바닥면적 합계 2천㎡ 이상"],["도시철도 역사·역 시설","해당 부분 바닥면적 합계 3천㎡ 이상"],["실내사격장","면적 기준 없음"]];
const SB={addr:"",busy:false,res:null,msg:"",sido:"",gu:"",cat:"ALL",kw:"",per:100,page:1,list:null,lbusy:false,lmsg:"",sel:new Set(),one:false};
/* 2026-12-05 대표 요청: 특수건물도 전국 지역 조회 — 서버 action spb(건축HUB 건축물대장 표제부를 시·군·구별로 받아 필지별 연면적·층수 합산, boit_bld)
   기준: 화재보험법 시행령 제2조 (3천㎡: 공장·병원·숙박·대규모점포·학교·공연장·역사 / 2천㎡: 학원·목욕장·영화관·다중이용업소 / 11층 이상 건물 / 16층 이상 아파트) */
const SPB_CATS=[["ALL","전체 후보"],["fac","공장"],["high","11층 이상"],["apt","16층↑ 아파트"],["hosp","병원"],["lodg","숙박"],["sale","판매·역사"],["edu","학교·학원"],["cul","공연·영화·다중이용"]];
const spbKey=x=>"spb|"+x.lot;
function vSpb(){
  const B=$("#bo-body"), r=SB.res;
  const sel=(id,opts,cur,w)=>`<select id="${id}" style="width:${w}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${t}</option>`).join("")}</select>`;
  const verdict=r&&r.found?(r.fac>=3000?["공장 용도 연면적 3천㎡ 이상 — 특수건물 해당 가능","ok"]:r.total>=3000?["전체 연면적은 3천㎡ 이상 — 용도별로 기준 확인 필요","warn"]:["이 필지 연면적은 3천㎡ 미만 — 다른 필지 동이 있는지 확인","ex"]):null;
  B.innerHTML=`<style>.ds-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ds-bar select,.ds-bar input{height:36px;padding:0 8px;border:1px solid var(--line,#d7dfda);border-radius:8px;background:var(--surface,#fff);font-size:14px}.ds-bar .btn{height:36px;padding:0 12px}.sp-w{display:inline-block;margin:1px 3px 1px 0;padding:1px 6px;border-radius:9px;background:#fff1e6;color:#a34a00;font-size:12px;white-space:nowrap}</style>
  <div class="panel" style="padding:12px 14px">
    <div class="ds-bar">
      ${sel("sp-s",[["","시·도"]].concat(SIDO.map(x=>[x,x])),SB.sido,"128px")}
      <input id="sp-g" value="${E(SB.gu)}" placeholder="시·군·구 (필수)" maxlength="20" style="width:130px" aria-label="시·군·구">
      ${sel("sp-c",SPB_CATS,SB.cat,"150px")}
      <input id="sp-k" value="${E(SB.kw)}" placeholder="건물명·동·용도(선택)" maxlength="30" style="width:150px" aria-label="검색어">
      ${sel("sp-pp",[[30,"30곳씩"],[100,"100곳씩"]],SB.per,"90px")}
      <button class="btn primary" type="button" id="sp-go"${SB.lbusy?" disabled":""}>${SB.lbusy?"조회 중…":"조회"}</button>
      <button class="btn sm" type="button" id="sp-rule">${SB.one?"기준·주소 조회 닫기 ▲":"기준·주소로 조회 ▼"}</button>
      <span class="note err" id="sp-msg">${E(SB.lmsg)}</span>
    </div>
    <p class="note" style="margin:8px 0 0;font-size:12px">건축물대장에서 <b>연면적 2천㎡ 이상 또는 11층 이상</b>인 필지를 찾아 특수건물 기준에 맞는 <b>후보</b>를 보여 줍니다 · 큰 건물 순 · 시·군·구를 처음 조회할 때만 건축물대장을 받느라 몇 분 걸립니다(30일마다 새로 받음) · 보험 가입·만기는 공개 자료가 없어 상담으로 확인 · 근거 화재보험법 시행령 제2조 · 출처 국토교통부 건축HUB</p>
  </div>
  ${SB.one?`<div class="sb-grid" style="margin-top:10px">
  <div class="panel">
    <h3 style="margin:0 0 6px;font-size:15px">특수건물 기준 (화재보험법 시행령 제2조)</h3>
    <table class="sb-t"><tbody>${SPB_RULES.map(([a,b])=>`<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>
    <p class="note" style="margin:8px 0 0;font-size:12px">특수건물 소유자는 신체손해배상특약부 화재보험에 가입해야 합니다(화재보험법 제5조). 학교·지자체 건물은 공제 가입 시 제외됩니다(시행령 제2조 단서).</p>
    <button class="btn" type="button" data-bot="fac" id="sb-tofac" style="margin-top:8px">공장 리스트에서 연면적 조회하기 ›</button>
  </div>
  <div class="panel">
    <h3 style="margin:0 0 6px;font-size:15px">주소로 연면적 조회 (건축물대장)</h3>
    <div class="bo-bar"><input id="sb-a" value="${E(SB.addr)}" placeholder="지번 주소 예) 충청남도 아산시 득산동 312-55" maxlength="80" style="flex:1;min-width:220px" aria-label="지번 주소"><button class="btn primary" type="button" id="sb-go"${SB.busy?" disabled":""}>${SB.busy?"조회 중…":"조회"}</button></div>
    <p class="note" id="sb-msg" style="margin:6px 0 0">${E(SB.msg)}</p>
    ${r&&r.found?`<div class="sb-v ${verdict[1]}"><b>${verdict[0]}</b><span>연면적 합계 <b>${num(r.total)}㎡</b> · 공장 용도 ${num(r.fac)}㎡ · ${r.dongs.length}동</span></div>
    <div class="xl-wrap" style="margin-top:8px;max-height:46vh"><table class="xl"><thead><tr><th>건물명·동</th><th>주용도</th><th>연면적</th><th>지상층</th><th>사용승인일</th></tr></thead><tbody>
    ${r.dongs.map(d=>`<tr><td>${E([d.nm,d.dong].filter(Boolean).join(" ")||"-")}<span class="sub">${E(d.main)}</span></td><td>${E(d.use||"-")}${d.etc?`<span class="sub">${E(d.etc)}</span>`:""}</td><td class="r">${num(d.area)}㎡</td><td class="r">${E(d.floors||"-")}</td><td>${E((d.apr||"").replace(/^(\d{4})(\d{2})(\d{2})$/,"$1-$2-$3")||"-")}</td></tr>`).join("")}
    </tbody></table></div><p class="note" style="margin:6px 0 0;font-size:12px">이 지번(${E(r.addr)})의 표제부만 합산했습니다. 공장이 여러 필지에 걸쳐 있으면 다른 필지도 조회해 더하세요.</p>`
    :r&&!r.found?`<div class="panel note" style="margin-top:8px">${E(r.message||"이 주소로 건축물대장 표제부를 찾지 못했습니다.")}</div>`:""}
  </div></div>`:""}
  <div id="sp-out" style="margin-top:12px"></div>`;
  spOut();
}
function spOut(){
  const O=$("#sp-out"); if(!O) return; const r=SB.list; if(!r){ O.innerHTML=""; return; }
  const saved=new Set(D().shops.map(z=>z.dis)); const last=Math.max(1,Math.ceil(r.total/r.per));
  O.innerHTML=`<div class="panel" style="padding:10px 12px">
  <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
    <b>${E(r.region)} · ${num(r.total)}곳</b>
    ${SPB_CATS.slice(1).map(([c,t])=>`<button class="btn sm${SB.cat===c?" primary":""}" type="button" data-spcat="${c}">${t} ${num((r.cnt||{})[c]||0)}</button>`).join("")}
    ${SB.cat!=="ALL"?`<button class="btn sm" type="button" data-spcat="ALL">전체</button>`:""}
    <span style="flex:1"></span>
    <button class="btn sm primary" type="button" id="sp-save"${SB.sel.size?"":" disabled"}>선택 ${SB.sel.size}곳 저장</button>
    <button class="btn sm" type="button" id="sp-xls">엑셀</button>
  </div>
  <div class="xl-wrap"><table class="xl fit"><thead><tr><th class="c"><input type="checkbox" id="sp-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>건물명</th><th>주소</th><th>해당 기준(후보)</th><th>연면적 합계</th><th>지상층</th><th>주용도</th><th>동 수</th><th>사용승인</th><th>저장</th></tr></thead><tbody>
  ${r.rows.map((x,i)=>{ const sv=saved.has(spbKey(x)); return `<tr><td class="c">${sv?"":`<input type="checkbox" data-spsel="${i}"${SB.sel.has(i)?" checked":""} aria-label="선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td><td>${ovName(x.nm||"(건물명 없음)",x,spbKey(x))}${ovTag(x,spbKey(x))}${frBtn("spb",i)}</td><td>${E(x.road||x.addr)}${x.road?`<span class="sub">${E(x.addr)}</span>`:""}</td><td>${x.why.map(w=>`<span class="sp-w">${E(w)}</span>`).join("")}</td><td class="r nw"><b>${num(Math.round(x.area))}㎡</b></td><td class="r">${x.fl||"-"}</td><td>${E(x.use||"")}${x.uses&&x.uses.length>1?`<span class="sub">${E(x.uses.filter(u=>u!==x.use).join(", "))}</span>`:""}</td><td class="r">${x.cnt}</td><td class="nw">${ymd8(x.apr||"")}</td><td class="nw">${sv?`<span class="sv">저장됨</span>`:`<button class="btn sm primary" type="button" data-spsave="${i}">저장</button>`}</td></tr>${ovRow(x,spbKey(x),11)}`; }).join("")}
  </tbody></table></div>${pager("sppg",r.page,last)}
  <p class="note" style="margin:6px 0 0;font-size:12px">연면적은 같은 지번(필지)의 건물을 모두 더한 값입니다. 기준은 용도별 바닥면적이라 실제 해당 여부는 건축물대장 층별 용도로 확인하세요. 학교·지자체 건물은 공제 가입 시 제외.</p></div>`;
  const all=$("#sp-all"); if(all){ const can=r.rows.map((x,i)=>i).filter(i=>!saved.has(spbKey(r.rows[i]))); all.checked=can.length>0&&can.every(i=>SB.sel.has(i)); }
}
function spRead(){ const v=id=>{const x=$(id);return x?x.value:"";}; SB.sido=v("#sp-s"); SB.gu=v("#sp-g").trim(); SB.cat=v("#sp-c")||"ALL"; SB.kw=v("#sp-k").trim(); SB.per=+v("#sp-pp")||100; }
async function spGo(page,keep){
  if(SB.lbusy) return; if(!keep) spRead();
  if(!SB.sido||!SB.gu){ SB.lmsg="시·도와 시·군·구를 넣어 주세요."; vSpb(); return; }
  SB.lbusy=true; SB.lmsg=""; vSpb();
  const q=()=>disApi({action:"spb",sido:SB.sido,gu:SB.gu,cat:SB.cat,kw:SB.kw,per:SB.per,page:page||1});
  let r=await q();
  if(r&&r.ok&&r.pending){ let pct=r.pct||0; ldOn(); try{ for(let i=0;i<120&&r&&r.ok&&r.pending;i++){ LD.sub=`${SB.gu} 건축물대장 받는 중 ${pct}% · 이 지역 처음 한 번만 몇 분`; ldDraw();
      const s=await disApi({action:"spbsync",sido:SB.sido,gu:SB.gu}); if(!s||!s.ok){ r=s; break; } pct=s.pct||pct;
      if(s.done) r=await q(); } } finally { ldOff(); } }
  SB.lbusy=false;
  if(r&&r.ok&&!r.pending){ SB.list=r; SB.sel=new Set(); } else { SB.lmsg=(r&&r.message)||(r&&r.pending?"아직 받는 중입니다. [조회]를 한 번 더 누르면 이어서 받습니다.":"조회하지 못했습니다."); }
  if(TAB==="spb") vSpb();
}
function spSave(idx){
  const r=SB.list; if(!r) return 0; let n=0;
  idx.forEach(i=>{ const x=r.rows[i]; if(!x) return; const k=spbKey(x); if(D().shops.some(s=>s.dis===k)) return;
    const biz=/공장/.test(x.use)?"제조·공장":/숙박/.test(x.use)?"숙박":"기타";
    D().shops.unshift({id:"s"+Date.now().toString(36)+i,name:x.nm||x.addr,biz,area:x.road||x.addr,owner:"",phone:"",place:"",stage:"후보",created:td(),diag:[],dis:k,
      log:[{date:td(),text:`특수건물 후보(화재보험법 시행령 제2조) · ${x.why.join(" · ")} · 연면적 합계 ${num(Math.round(x.area))}㎡ · 지상 ${x.fl}층 · ${x.use} · ${x.addr}`}]}); n++; });
  SB.sel=new Set(); try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  spOut(); return n;
}
function spXls(){
  const r=SB.list; if(!r||!r.rows.length) return;
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const head=["건물명","도로명주소","지번주소","해당 기준(후보)","연면적합계(㎡)","지상층","주용도","용도 전체","동 수","사용승인일"];
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.nm,x.road,x.addr,x.why.join(" / "),Math.round(x.area),x.fl,x.use,(x.uses||[]).join(" / "),x.cnt,ymd8(x.apr||"")].map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`특수건물후보_${(SB.gu||"").replace(/\s/g,"")}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}
async function spbGo(){
  const a=$("#sb-a"); SB.addr=a?a.value.trim():""; if(SB.addr.length<6){ SB.msg="지번 주소를 넣어 주세요."; vSpb(); return; }
  SB.busy=true; SB.msg=""; vSpb();
  const r=await disApi({action:"bldg",addr:SB.addr});
  SB.busy=false; if(r&&r.ok){ SB.res=r; } else { SB.res=null; SB.msg=(r&&r.message)||"조회하지 못했습니다."; }
  vSpb();
}


/* ---------- 개척레이더 · 숙박시설 화재보험 만기 (2026-12-05 대표 요청) ----------
   서버 action accom/accomsync — 소방청_특정소방대상물정보서비스(공공데이터포털 15155780) 숙박시설: 화재보험 가입일·만기일·보험사(소방청 신고값) */
const AC={sido:"",gu:"",kw:"",mode:"soon",days:90,per:100,res:null,busy:false,msg:"",sel:new Set()};
const acKey=x=>"acc|"+x.id;
function vAcc(){
  const B=$("#bo-body");
  const sel=(id,opts,cur,w)=>`<select id="${id}" style="width:${w}">${opts.map(([v,t])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${t}</option>`).join("")}</select>`;
  B.innerHTML=`<style>.ds-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ds-bar select,.ds-bar input{height:36px;padding:0 8px;border:1px solid var(--line,#d7dfda);border-radius:8px;background:var(--surface,#fff);font-size:14px}.ds-bar .btn{height:36px;padding:0 12px}</style>
  <div class="panel" style="padding:12px 14px">
    <div class="ds-bar">
      ${sel("ac-s",[["","시·도"]].concat(SIDO.map(x=>[x,x])),AC.sido,"150px")}
      <input id="ac-g" value="${E(AC.gu)}" placeholder="시·군·구(선택)" maxlength="20" style="width:120px" aria-label="시·군·구">
      ${sel("ac-m",[["soon","만기 임박"],["past","만기 지남"],["none","보험 기록 없음"],["all","전체"]],AC.mode,"130px")}
      ${sel("ac-d",[[30,"30일 안"],[60,"60일 안"],[90,"90일 안"],[180,"180일 안"],[365,"1년 안"]],AC.days,"100px")}
      <input id="ac-k" value="${E(AC.kw)}" placeholder="상호(선택)" maxlength="30" style="width:110px" aria-label="상호">
      ${sel("ac-pp",[[30,"30곳씩"],[100,"100곳씩"]],AC.per,"90px")}
      <button class="btn primary" type="button" id="ac-go"${AC.busy?" disabled":""}>${AC.busy?"조회 중…":"조회"}</button>
      <span class="note err" id="ac-msg">${E(AC.msg)}</span>
    </div>
    <p class="note" style="margin:8px 0 0;font-size:12px"><b>임의보험</b>(특수건물 해당 숙박시설만 특약부 화재보험 의무 — 화재보험법 제5조·시행령 제2조, 숙박업은 재난배상책임보험 의무) · 숙박시설(모텔·여관·민박·호텔 등)의 <b>화재보험 가입일·만기일·보험사</b> · 소방청에 신고된 값이라 빈 곳·옛 값이 있을 수 있으니 상담 때 확인 · 주소는 동·리까지만 공개 · 시·도를 처음 조회할 때만 목록을 받느라 잠시 걸림(하루 1번 새로) · 출처 소방청 특정소방대상물정보(공공데이터포털)</p>
  </div>
  <div id="ac-out" style="margin-top:12px"></div>`;
  acOut();
}
function acOut(){
  const O=$("#ac-out"); if(!O) return; const r=AC.res; if(!r){ O.innerHTML=""; return; }
  const saved=new Set(D().shops.map(z=>z.dis)); const last=Math.max(1,Math.ceil(r.total/r.per)); const sm=r.sum||{};
  const tab=(m,t,n)=>`<button class="btn sm${AC.mode===m?" primary":""}" type="button" data-acmode="${m}">${t} ${num(n||0)}</button>`;
  O.innerHTML=`<div class="panel" style="padding:10px 12px">
  <div class="row" style="gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
    ${tab("soon",`만기 ${r.days}일 안`,sm.soon)}${tab("past","만기 지남",sm.past)}${tab("none","기록 없음",sm.none)}${tab("all","전체",sm.all)}
    <span style="flex:1"></span>
    <button class="btn sm primary" type="button" id="ac-save"${AC.sel.size?"":" disabled"}>선택 ${AC.sel.size}곳 저장</button>
    <button class="btn sm" type="button" id="ac-xls">엑셀</button>
  </div>
  <div class="xl-wrap"><table class="xl fit"><thead><tr><th class="c"><input type="checkbox" id="ac-all" aria-label="이 쪽 전체 선택"></th><th>#</th><th>상호</th><th>주소</th><th>연락처</th><th>보험사</th><th>가입일</th><th>만기일</th><th>남은 일</th><th>사용승인</th><th>관할 소방서</th><th>저장</th></tr></thead><tbody>
  ${r.rows.map((x,i)=>{ const sv=saved.has(acKey(x)); const d=x.ins_e?leftD(x.ins_e):""; return `<tr><td class="c">${sv?"":`<input type="checkbox" data-acsel="${i}"${AC.sel.has(i)?" checked":""} aria-label="선택">`}</td><td class="n">${(r.page-1)*r.per+i+1}</td><td>${ovName(x.nm,x,acKey(x))}${ovTag(x,acKey(x))}${frBtn("acc",i)}${x.chk?`<span class="sub">${E(x.chk)}</span>`:""}</td><td>${E(x.addr)}</td><td class="nw">${x.tel?`<a href="tel:${E(x.tel)}">${E(x.tel)}</a>`:""}</td><td>${E(x.ins_co||"")}</td><td class="nw">${ymd8(x.ins_s||"")}</td><td class="nw"><b>${ymd8(x.ins_e||"")}</b></td><td class="nw">${d===""?"":`<span class="pill ${d<0?"ex":d<=60?"warn":"ok"}">${d<0?"지남":"D-"+d}</span>`}</td><td class="nw">${ymd8(x.apr||"")}</td><td>${E(x.station||"")}</td><td class="nw">${sv?`<span class="sv">저장됨</span>`:`<button class="btn sm primary" type="button" data-acsave="${i}">저장</button>`}</td></tr>${ovRow(x,acKey(x),12)}`; }).join("")}
  </tbody></table></div>${pager("acpg",r.page,last)}</div>`;
  const all=$("#ac-all"); if(all){ const can=r.rows.map((x,i)=>i).filter(i=>!saved.has(acKey(r.rows[i]))); all.checked=can.length>0&&can.every(i=>AC.sel.has(i)); }
}
function acRead(){ const v=id=>{const x=$(id);return x?x.value:"";}; AC.sido=v("#ac-s"); AC.gu=v("#ac-g").trim(); AC.kw=v("#ac-k").trim(); AC.mode=v("#ac-m")||"soon"; AC.days=+v("#ac-d")||90; AC.per=+v("#ac-pp")||100; }
async function acGo(page,keep){
  if(AC.busy) return; if(!keep) acRead(); if(!AC.sido){ AC.msg="시·도를 고르세요."; vAcc(); return; }
  AC.busy=true; AC.msg=""; vAcc();
  const q=()=>disApi({action:"accom",sido:AC.sido,gu:AC.gu,kw:AC.kw,mode:AC.mode,days:AC.days,per:AC.per,page:page||1});
  let r=await q();
  if(r&&r.ok&&r.pending){ let pct=r.pct||0; ldOn(); try{ for(let i=0;i<30&&r&&r.ok&&r.pending;i++){ LD.sub=`${AC.sido} 숙박시설 목록 받는 중 ${pct}% · 하루 한 번만`; ldDraw();
      const s=await disApi({action:"accomsync",sido:AC.sido}); if(!s||!s.ok){ r=s; break; } pct=s.pct||pct; if(s.done) r=await q(); } } finally { ldOff(); } }
  AC.busy=false;
  if(r&&r.ok&&!r.pending){ AC.res=r; AC.sel=new Set(); } else AC.msg=(r&&r.message)||"조회하지 못했습니다.";
  if(TAB==="acc") vAcc();
}
function acSave(idx){
  const r=AC.res; if(!r) return 0; let n=0;
  idx.forEach(i=>{ const x=r.rows[i]; if(!x) return; const k=acKey(x); if(D().shops.some(s=>s.dis===k)) return;
    D().shops.unshift({id:"s"+Date.now().toString(36)+i,name:x.nm,biz:"숙박",area:x.addr,owner:"",phone:x.tel||"",place:"",stage:"후보",created:td(),diag:[],dis:k,ins:{co:x.ins_co||"",start:ymd8(x.ins_s||""),end:ymd8(x.ins_e||""),at:td()},
      log:[{date:td(),text:`숙박시설 화재보험(소방청 신고값) · ${x.ins_co||"보험사 없음"} · ${x.ins_e?"만기 "+ymd8(x.ins_e):"보험 기록 없음"} · ${x.addr}`}]}); n++; });
  AC.sel=new Set(); try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){}
  acOut(); return n;
}
function acXls(){
  const r=AC.res; if(!r||!r.rows.length) return;
  const q=v=>{ v=String(v==null?"":v); return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; };
  const head=["상호","주소","시군구","연락처","보험사","가입일","만기일","사용승인일","관할소방서","점검대상"];
  const lines=[head.join(",")].concat(r.rows.map(x=>[x.nm,x.addr,x.sgg,x.tel||"",x.ins_co,ymd8(x.ins_s||""),ymd8(x.ins_e||""),ymd8(x.apr||""),x.station,x.chk].map(q).join(",")));
  const blob=new Blob(["﻿"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`숙박화재보험_${(AC.gu||AC.sido).replace(/\s/g,"")}_${td()}_${r.page}쪽.csv`; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
}

/* ---------- 사장님 도우미 링크 (2026-11-27) ----------
   사장님이 직접 여는 셀프 점검 화면 boit.ai.kr/shop/?a=내 상담신청 코드
   결과 화면의 [무료 점검 상담 신청] → 내 /apply/ 링크로 연결 → 신청 DB에 쌓임 */
const SF={code:null,msg:"",busy:false};
async function selfLoad(){
  if(SF.busy) return; SF.busy=true;
  try{
    if(typeof CLOUD==="undefined"||!CLOUD.user||!CLOUD.sb||(ME&&ME.demo)) SF.msg="회원가입(로그인) 후 쓸 수 있습니다. 체험 화면에서는 아래 공용 링크로 화면만 확인하세요.";
    else{ const {data,error}=await CLOUD.sb.from("boit_apply").select("code,active").eq("user_id",CLOUD.user.id).maybeSingle();
      if(error) SF.msg="불러오지 못했습니다: "+error.message;
      else if(!data||!data.code) SF.msg="아직 상담신청 링크가 없습니다. 왼쪽 메뉴 '상담신청'에서 링크를 먼저 만들어 주세요. 만든 뒤 이 탭을 다시 누르면 내 링크가 나옵니다.";
      else if(data.active===false) SF.msg="상담신청 링크가 꺼져 있습니다. '상담신청' 메뉴에서 켜 주세요.";
      else SF.code=data.code; }
  }catch(e){ SF.msg="불러오지 못했습니다."; }
  SF.busy=false; if(TAB==="self") vSelf(true);
}
function vSelf(loaded){
  if(!loaded&&SF.code===null&&!SF.msg){ $("#bo-body").innerHTML=`<div class="panel"><p class="note" style="margin:0">내 링크 불러오는 중…</p></div>`; selfLoad(); return; }
  const url=SF.code?"https://boit.ai.kr/shop/?a="+SF.code:"https://boit.ai.kr/shop/";
  const msg=`사장님, 우리 가게가 법으로 꼭 들어야 하는 보험(의무보험)과 과태료, 화재보험료 지원사업을 1분 만에 확인해 보세요. 이름·전화번호는 묻지 않습니다.\n${url}\n- ${meName()} 드림`;
  $("#bo-body").innerHTML=`<div class="panel">
    <h3 style="margin:0 0 6px">사장님 도우미 · 우리 가게 보험 셀프 점검</h3>
    <p class="note" style="margin:0 0 10px">사장님이 업종·면적만 고르면 의무보험(재난배상·다중이용업소 화재배상·가스 등)의 대상 여부, 과태료, 근거 법령, 지원사업을 보여줍니다. 결과 화면 아래 <b>[무료 점검 상담 신청]</b>을 누르면 내 <b>상담신청 DB</b>로 들어옵니다.</p>
    ${SF.msg?`<p class="note err" style="margin:0 0 10px">${E(SF.msg)}</p>`:""}
    <div class="field"><label>내 사장님 도우미 링크</label><input id="sf-u" readonly value="${E(url)}"></div>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
      <button class="btn primary" type="button" data-bocp="sf-m">문자·카톡 문구 복사</button>
      <button class="btn" type="button" id="sf-cp">링크만 복사</button>
      <a class="btn" href="${E(url)}" target="_blank" rel="noopener">사장님 화면 미리보기</a>
      <button class="btn" type="button" id="sf-qr">QR 만들기</button>
    </div>
    <div class="field" style="margin-top:12px"><label>보낼 문구</label><textarea data-oi="sf-m" rows="5">${E(msg)}</textarea></div>
    <div id="sf-qrbox" style="margin-top:14px;display:flex;justify-content:center"></div>
    <p class="note" style="margin:12px 0 0">현장 사용법: 가게 방문 → 사장님 휴대폰으로 QR 찍기 → 업종 선택 30초 → "의무 대상" 결과를 같이 보며 상담 연결.<br>이 화면은 의무보험 안내이며 특정 상품 권유가 아닙니다. 블로그·카페 등에 홍보물로 게시할 때는 소속 GA 준법감시 확인을 받으세요.</p>
  </div>`;
}

/* ---------- 이벤트 ---------- */
document.addEventListener("click",e=>{
  const t=e.target; if(!t.closest) return;
  const nav=t.closest('[data-go="bizopen"]'); if(nav){ const k=nav.dataset.botgo; if(k){ CUR=null; TAB=GRP[k]?LAST[k]:k; } setTimeout(render,0); return; }
  if(!t.closest("#bo-root")) return;
  const fl=t.closest("[data-bofl]"); if(fl){ SF_STAGE=fl.dataset.bofl; vShops(); return; }
  const b=t.closest("[data-bot]"); if(b){ if(b.dataset.bot==="shops"&&TAB==="shops") CUR=null; TAB=b.dataset.bot; render(); return; }
  if(t.closest("#bo-add")) return addShop();
  if(t.id==="ds-help"){ e.preventDefault(); const h=$("#ds-helpbox"); if(h) h.hidden=!h.hidden; return; }
  const dm=t.closest("[data-dism]"); if(dm){ disRead(); DS.mode=dm.dataset.dism; DS.res=null; DS.msg=""; DS.done=""; vDis(); return; }
  if(t.closest("#ds-go")) return disGo(1);
  const dp=t.closest("[data-dpg]"); if(dp&&DS.res) return disGo(DS.res.page+(+dp.dataset.dpg));
  const dv=t.closest("[data-dsave]"); if(dv) return disSave(+dv.dataset.dsave);
  if(t.closest("#ds-savesel")) return disSaveSel();
  if(t.closest("#ds-xls")) return disXls();
  const dbs=t.closest("[data-dsbs]"); if(dbs) return disBno(+dbs.dataset.dsbs, dbs);
  if(t.closest("#fc-go")) return facGo(1);
  const fpg=t.closest("[data-fpg]"); if(fpg&&FC.res) return facGo(FC.res.page+(+fpg.dataset.fpg));
  const far=t.closest("[data-farea]"); if(far) return facArea(+far.dataset.farea, far);
  if(t.closest("#fc-savesel")) return facSaveSel();
  if(t.closest("#fc-xls")) return facXls();
  const ceo=t.closest("[data-ceo]"); if(ceo){ const td=ceo.parentElement; td.style.whiteSpace="normal"; td.style.minWidth="120px"; td.textContent=ceo.dataset.ceo; return; }
  const frp=t.closest("[data-frep]"); if(frp) return frOpen(frp.dataset.frep);
  if(t.closest("#fc-areaall")) return facAreaAll();
  if(t.closest("#sb-go")) return spbGo();
  { const o=t.closest("[data-ov]"); if(o){ const k=o.dataset.ov; OVO.has(k)?OVO.delete(k):OVO.add(k); const f={acc:acOut,spb:spOut,dis:disOut,pfc:pfOut}[TAB]; if(f) f(); return; } }
  if(t.closest("#ac-go")) return acGo(1);
  if(t.closest("#ac-xls")) return acXls();
  if(t.closest("#ac-save")){ const n=acSave([...AC.sel]); const m=$("#ac-msg"); if(m) m.textContent=n+"곳을 내 개척 목록에 저장했습니다."; return; }
  { const c=t.closest("[data-acmode]"); if(c&&AC.res){ AC.mode=c.dataset.acmode; const ms=$("#ac-m"); if(ms) ms.value=AC.mode; return acGo(1,true); } }
  { const g=t.closest("[data-acpg]"); if(g&&AC.res) return acGo(AC.res.page+(+g.dataset.acpg),true); }
  { const v=t.closest("[data-acsave]"); if(v){ acSave([+v.dataset.acsave]); return; } }
  if(t.closest("#sp-go")) return spGo(1);
  if(t.closest("#sp-rule")){ spRead(); SB.one=!SB.one; return vSpb(); }
  if(t.closest("#sp-xls")) return spXls();
  if(t.closest("#sp-save")){ const n=spSave([...SB.sel]); const m=$("#sp-msg"); if(m) m.textContent=n+"곳을 내 개척 목록에 저장했습니다."; return; }
  { const c=t.closest("[data-spcat]"); if(c&&SB.list){ SB.cat=c.dataset.spcat; const cs=$("#sp-c"); if(cs) cs.value=SB.cat; return spGo(1,true); } }
  { const g=t.closest("[data-sppg]"); if(g&&SB.list) return spGo(SB.list.page+(+g.dataset.sppg),true); }
  { const v=t.closest("[data-spsave]"); if(v){ spSave([+v.dataset.spsave]); return; } }
  if(t.closest("#pf-go")) return pfGo(1);
  if(t.closest("#ev-go")) return evGo(1);
  const eg=t.closest("[data-evpg]"); if(eg&&EV.res) return evGo(EV.res.page+(+eg.dataset.evpg));
  const es=t.closest("[data-evsave]"); if(es) return evSave(+es.dataset.evsave);
  if(t.closest("#ev-savesel")) return evSaveSel();
  if(t.closest("#ev-xls")) return evXls();
  const ek=t.closest("[data-evsel]"); if(ek){ ek.checked?EV.sel.add(+ek.dataset.evsel):EV.sel.delete(+ek.dataset.evsel); evOut(); return; }
  if(t.id==="ev-all"){ const sv=new Set(D().shops.map(x=>x.dis)); (EV.res?EV.res.rows:[]).forEach((x,i)=>{ if(sv.has(evKey(x))) return; t.checked?EV.sel.add(i):EV.sel.delete(i); }); evOut(); return; }
  if(t.closest("#pf-cpsfold")){ PF.cps=!PF.cps; pfRead(); vPfc(); return; }
  if(t.closest("#pfi-save")) return pfInSave();
  const pg=t.closest("[data-pfpg]"); if(pg&&PF.res) return pfGo(PF.res.page+(+pg.dataset.pfpg));
  const pv=t.closest("[data-pfsave]"); if(pv) return pfSave(+pv.dataset.pfsave);
  if(t.closest("#pf-savesel")) return pfSaveSel();
  if(t.closest("#pf-xls")) return pfXls();
  const pk=t.closest("[data-pfsel]"); if(pk){ pk.checked?PF.sel.add(+pk.dataset.pfsel):PF.sel.delete(+pk.dataset.pfsel); pfOut(); return; }
  { const k=t.closest("[data-spsel]"); if(k){ k.checked?SB.sel.add(+k.dataset.spsel):SB.sel.delete(+k.dataset.spsel); spOut(); return; } }
  { const k=t.closest("[data-acsel]"); if(k){ k.checked?AC.sel.add(+k.dataset.acsel):AC.sel.delete(+k.dataset.acsel); acOut(); return; } }
  if(t.id==="ac-all"){ const sv=new Set(D().shops.map(x=>x.dis)); (AC.res?AC.res.rows:[]).forEach((x,i)=>{ if(sv.has(acKey(x))) return; t.checked?AC.sel.add(i):AC.sel.delete(i); }); acOut(); return; }
  if(t.id==="sp-all"){ const sv=new Set(D().shops.map(x=>x.dis)); (SB.list?SB.list.rows:[]).forEach((x,i)=>{ if(sv.has(spbKey(x))) return; t.checked?SB.sel.add(i):SB.sel.delete(i); }); spOut(); return; }
  if(t.id==="pf-all"){ const sv=new Set(D().shops.map(x=>x.dis)); (PF.res?PF.res.rows:[]).forEach((x,i)=>{ if(sv.has(pfKey(x))) return; t.checked?PF.sel.add(i):PF.sel.delete(i); }); pfOut(); return; }
  const ins=t.closest("[data-boins]"); if(ins){ const s=shopBy(ins.dataset.boins); if(!s) return; const co=($("#bo-insco").value||"").trim().slice(0,20), en=fmt8($("#bo-insend").value); s.ins={co,end:en,at:td()}; (s.log=s.log||[]).unshift({date:td(),text:`놀이시설 보험 ${co||"보험사 미입력"} · 만기 ${en||"-"}`}); try{ if(typeof cloudSave==="function") cloudSave(true); }catch(e){} vShop(s); return; }
  const fk=t.closest("[data-fsel]"); if(fk){ fk.checked?FC.sel.add(+fk.dataset.fsel):FC.sel.delete(+fk.dataset.fsel); facOut(); return; }
  if(t.id==="fc-all"){ const sv=new Set(D().shops.map(x=>x.dis)); (FC.res?FC.res.rows:[]).forEach(x=>{ if(sv.has(facKey(x))) return; t.checked?FC.sel.add(x.id):FC.sel.delete(x.id); }); facOut(); return; }
  const ck=t.closest("[data-dsel]"); if(ck){ DS.sel=DS.sel||new Set(); ck.checked?DS.sel.add(+ck.dataset.dsel):DS.sel.delete(+ck.dataset.dsel); disOut(); return; }
  if(t.id==="ds-all"){ DS.sel=DS.sel||new Set(); const sv=new Set(D().shops.map(x=>x.dis)); (DS.res?DS.res.rows:[]).forEach((x,i)=>{ if(sv.has(x.name+"|"+x.addr)) return; t.checked?DS.sel.add(i):DS.sel.delete(i); }); disOut(); return; }
  const bs1=t.closest("[data-bobs]"); if(bs1){ const s=shopBy(bs1.dataset.bobs); if(!s) return; s.brno=($("#bo-brno").value||"").replace(/\D/g,"").slice(0,10);
    if(s.brno.length!==10){ alert("사업자번호 10자리를 넣어 주세요."); return; } bs1.disabled=true; bs1.textContent="확인 중…";
    bsCheck([s]).then(r=>{ if(!r.ok) alert(r.message||"확인하지 못했습니다."); vShop(s); }); return; }
  if(t.closest("#bo-bsall")){ const m=$("#bo-bsmsg"); if(m) m.textContent="확인 중…"; bsCheck(D().shops).then(r=>{ list(); const m2=$("#bo-bsmsg"); if(m2) m2.textContent=r.ok?r.n+"곳 확인 완료":(r.message||"확인하지 못했습니다."); }); return; }
  const o=t.closest("[data-boopen]"); if(o){ CUR=o.dataset.boopen; vShops(); return; }
  if(t.closest("#bo-back")){ CUR=null; vShops(); return; }
  const st=t.closest("[data-bostage]"); if(st){ const s=shopBy(CUR); if(s&&s.stage!==st.dataset.bostage){ s.stage=st.dataset.bostage; s.log=s.log||[]; s.log.unshift({date:td(),text:"단계 → "+s.stage}); vShop(s);} return; }
  if(t.closest("#bo-lgadd")){ const s=shopBy(CUR), v=$("#bo-lg").value.trim(); if(s&&v){ s.log.unshift({date:td(),text:v}); vShop(s);} return; }
  const dl=t.closest("[data-bodel]"); if(dl){ const s=shopBy(dl.dataset.bodel); if(s&&confirm(s.name+" 가게를 삭제할까요?")){ D().shops.splice(D().shops.indexOf(s),1); CUR=null; vShops(); } return; }
  const dg=t.closest("[data-bodiag]"); if(dg){ DI=dg.dataset.bodiag; TAB="diag"; render(); return; }
  const pr=t.closest("[data-boprint]"); if(pr){ const s=shopBy(pr.dataset.boprint); if(s&&s.diag&&s.diag.length) printHTML(s.name+" 가게 진단 리포트",reportHTML(s,false)); return; }
  const cp=t.closest("[data-bocopy]"); if(cp){ const s=shopBy(cp.dataset.bocopy); copy(summaryText(s),cp); return; }
  const qr=t.closest("[data-boqr]"); if(qr){ CUR=qr.dataset.boqr; TAB="qr"; render(); return; }
  if(t.closest("[data-boliab]")){ try{ go("liab"); }catch(x){} return; }
  const cu=t.closest("[data-bocust]"); if(cu){ toCustomer(shopBy(cu.dataset.bocust)); return; }
  if(t.closest("#dg-auto")) return diagRun(false);
  if(t.closest("#dg-re")) return diagRun(true);
  if(t.closest("#dg-save")) return saveDiag();
  if(t.closest("#sp-go")) return spGo();
  const sp=t.closest("[data-sp]"); if(sp){ PS[sp.dataset.sp]=sp.dataset.v; sp.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===sp)); return; }
  const stt=t.closest("[data-sptitle]"); if(stt){ const i=$("#so-title"); const old=i.value; i.value=stt.dataset.sptitle; stt.dataset.sptitle=old; stt.textContent=old; return; }
  const spc=t.closest("[data-spcp]"); if(spc){ const ti=$("#so-title").value, bd=$("#so-body").value, tg=(PS.out.tags||[]).map(x=>"#"+x).join(" "); copy(spc.dataset.spcp==="all"?ti+"\n\n"+bd+"\n\n"+tg:bd,spc); return; }
  if(t.closest("#sp-pub")) return spPub();
  const rm=t.closest("[data-sprm]"); if(rm){ PS.photos.splice(+rm.dataset.sprm,1); spOut(); return; }
  const off=t.closest("[data-spoff]"); if(off) return spOff(off.dataset.spoff,off);
  const inf=t.closest("[data-info]"); if(inf){ DG.info[inf.dataset.info]=inf.dataset.v; inf.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===inf)); return; }
  const ad=t.closest("[data-ad]"); if(ad){ DG.ad=ad.dataset.ad; ad.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===ad)); return; }
  if(t.closest("#nw-go")){ const n=$("#nw-n").value.trim()||"저희 가게"; outs("#nw-out",NEWS[$("#nw-t").value](n,$("#nw-x").value.trim())); return; }
  const rs=t.closest("[data-rps]"); if(rs){ RP.s=+rs.dataset.rps; rs.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===rs)); return; }
  const ro=t.closest("[data-rpo]"); if(ro){ RP.o=ro.dataset.rpo; ro.parentNode.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===ro)); return; }
  if(t.closest("#rp-go")){ { const sh=shopBy(CUR)||D().shops[0]; outs("#rp-out",replies(RP.s,$("#rp-t").value,RP.o,sh?sh.name:"저희 가게",$("#rp-g").value.trim())); } return; }
  const scc=t.closest("[data-sccat]"); if(scc){ SC_CAT=scc.dataset.sccat; vScript(); return; }
  const scp=t.closest("[data-sccp]"); if(scp){ const el=document.querySelector(`[data-sct="${scp.dataset.sccp}"]`); if(el) copy(el.innerText,scp); return; }
  const c2=t.closest("[data-bocp]"); if(c2){ const ta=document.querySelector(`[data-oi="${c2.dataset.bocp}"]`); if(ta) copy(ta.value,c2); return; }
  if(t.closest("#sf-cp")){ copy($("#sf-u").value,t.closest("#sf-cp")); return; }
  if(t.closest("#sf-qr")){ loadQR(()=>makeQR($("#sf-qrbox"),$("#sf-u").value,220)); return; }
  if(t.closest("#qr-go")) return qrGo(false);
  if(t.closest("#qr-pr")) return qrGo(true);
});
document.addEventListener("change",e=>{ if(e.target&&e.target.id==="dg-shop"){ DI=e.target.value; DG.auto=null; vDiag(); }
  if(e.target&&e.target.id==="sp-shop"){ CUR=e.target.value||null; vPost(); }
  if(e.target&&e.target.id==="sp-ph"){ spPhotos(e.target.files); e.target.value=""; } });
document.addEventListener("input",e=>{ const t=e.target; if(!t||!t.closest||!t.closest("#bo-root")) return;
  if(t.id==="bo-q") list();
  if(t.id==="so-body") spStat();
  if(t.id==="bo-p"){ const d=t.value.replace(/\D/g,"").slice(0,11); t.value=d.length>=8?d.replace(/(\d{3})(\d{3,4})(\d{4})/,"$1-$2-$3"):d; }
  if(t.matches("[data-date]")){ const d=t.value.replace(/\D/g,""); if(d.length===8&&t.value.replace(/[\d\-]/g,"")==="") t.value=d.slice(0,4)+"-"+d.slice(4,6)+"-"+d.slice(6,8); }
});
function copy(text,btn){ const done=()=>{ const o=btn.textContent; btn.textContent="복사됨"; setTimeout(()=>btn.textContent=o,1400); };
  (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(done).catch(()=>window.prompt("복사하세요",text)); }
function toCustomer(s){
  if(!s) return; if(!s.owner||!s.phone){ alert("사장님 이름과 연락처가 있어야 고객으로 등록할 수 있습니다. 가게 정보를 다시 추가해 주세요."); return; }
  try{
    const ph=s.phone.replace(/\D/g,""); const ex=CUSTOMERS.find(c=>String(c.phone||"").replace(/\D/g,"")===ph);
    if(ex){ alert(s.owner+" 사장님은 이미 고객 목록에 있습니다."); return; }
    const id=nextCustId(); CUSTOMERS.unshift({id,name:s.owner,type:"가망",birth:"",phone:fmtPhone(ph),addr1:s.area||"",addr2:"",job:s.biz+" 사장 ("+s.name+")",memo:"소상공인 개척 · "+s.name,src:"소상공인 개척"});
    const dl=document.getElementById("dl-cust"); if(dl) dl.innerHTML="";
    s.log.unshift({date:td(),text:"고객(가망) 등록"}); alert(s.owner+" 사장님을 가망고객으로 등록했습니다. 고객관리에서 확인하세요.");
  }catch(x){ alert("고객 등록에 실패했습니다."); }
}

/* 스타일 */
const css=document.createElement("style"); css.textContent=`
#bo-root .tbl{width:100%;border-collapse:collapse;font-size:13px}#bo-root .tbl th,#bo-root .tbl td{border-bottom:1px solid var(--line,#e3e8e6);padding:7px 8px;text-align:left;vertical-align:top}#bo-root .tbl th{white-space:nowrap;font-weight:700}#bo-root .tbl td:last-child{white-space:nowrap}
.nav .grp[data-g="6"]{--g:#DB2777}
.bo-rule{margin-top:12px;padding:10px 14px;border-radius:10px;background:var(--warn-soft);color:var(--warn);font-size:13.5px}
.bo-rule b{color:inherit}
.bo-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
@media(max-width:900px){.bo-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}
/* 2026-12-02 화면 정리: 작게·한 줄·누르기 쉽게 */
#bo-root .tabs{display:flex;flex-wrap:wrap;gap:5px}
#bo-root .tabs:not(.sub) .btn[aria-pressed="true"]{background:var(--accent,#0f7a5f);color:#fff;border-color:var(--accent,#0f7a5f);box-shadow:0 2px 6px rgba(15,122,95,.25)}#bo-root .tabs .btn{font-weight:700}
#bo-root .tabs.sub{margin-top:6px;padding:6px 8px;background:var(--surface-2,#f3f6f4);border-radius:12px}#bo-root .tabs.sub .btn{min-height:30px;font-size:12.5px}
#bo-root .fc-law{display:flex;flex-direction:column;gap:3px;padding:10px 14px;margin-bottom:10px;border-left:4px solid #E8590C;font-size:13px}#bo-root .fc-law>b{font-size:14px;color:#C2410C}
#bo-root .fc-sum{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;font-size:13px}#bo-root .fc-sum b{font-size:15px}
#bo-root .fc-chk{color:#B45309;font-weight:700}
#bo-root .sb-grid{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:12px;align-items:start}@media(max-width:860px){#bo-root .sb-grid{grid-template-columns:1fr}}
#bo-root .sb-grid .xl-wrap{overflow:auto;border:1px solid #cfd8d3;border-radius:6px;background:#fff}#bo-root .sb-grid .xl{border-collapse:collapse;width:100%;font-size:12.5px;white-space:nowrap}#bo-root .sb-grid .xl th,#bo-root .sb-grid .xl td{border:1px solid #dfe5e1;padding:5px 7px;text-align:left}#bo-root .sb-grid .xl thead th{background:#eef3f0;font-weight:700}#bo-root .sb-grid .xl td.r{text-align:right}#bo-root .sb-grid .xl .sub{display:block;color:#8a958f;font-size:11.5px}
#bo-root .sb-t{width:100%!important;min-width:0!important;table-layout:fixed;border-collapse:collapse;font-size:12.5px;white-space:normal}#bo-root .sb-t th,#bo-root .sb-t td{white-space:normal;word-break:keep-all;border:1px solid #dfe5e1;padding:5px 8px;text-align:left}#bo-root .sb-t th{background:#eef3f0;width:38%;font-weight:700}
#bo-root .sb-v{display:flex;flex-direction:column;gap:2px;margin-top:10px;padding:10px 12px;border-radius:8px;border:1.5px solid #dfe5e1;font-size:13px}#bo-root .sb-v.ok{border-color:#12B886;background:#F0FBF6}#bo-root .sb-v.warn{border-color:#F59F00;background:#FFF9DB}#bo-root .sb-v.ex{background:#F8F9FA}
#bo-root .tabs .btn{flex:0 0 auto;min-height:34px;padding:0 11px;font-size:13px;border-radius:999px;white-space:nowrap}
#bo-root .bo-rule{margin-top:8px;padding:6px 12px;font-size:12.5px}
.xl.fit{white-space:normal;table-layout:auto;font-size:12.5px}.xl.fit th{white-space:nowrap}.xl.fit td{padding:5px 6px}.xl.fit .sub{display:block;color:#7b8781;font-size:11.5px;margin-top:2px}.xl.fit td.nw{white-space:nowrap}.xl.fit .pf-in{width:100%;min-width:64px;box-sizing:border-box}
.bo-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.bo-bar input,.bo-bar select{height:38px;padding:0 10px;border:1px solid var(--line,#d7dfda);border-radius:8px;background:var(--surface,#fff);font-size:14px;min-width:0}
.bo-bar .btn{min-height:38px;padding:0 14px}
.bo-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.bo-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border:1px solid var(--line,#d7dfda);border-radius:999px;background:var(--surface,#fff);font-size:14px;cursor:pointer;color:inherit}
.bo-chip b{font-size:15px}.bo-chip:hover{border-color:var(--accent,#0f7a5f)}
.bo-chip[aria-pressed="true"]{background:var(--accent,#0f7a5f);border-color:var(--accent,#0f7a5f);color:#fff}
.bo-chip.zero{opacity:.55}
.bo-sec{font-size:15px;font-weight:700;margin:0}
#bo-list tr{cursor:pointer}#bo-list tr:hover td{background:#eef7f2}
.bo-log{margin:10px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font-size:14px}
.bo-log li{padding:6px 0;border-bottom:1px solid var(--line)}
.bo-chk{padding:8px 0;border-bottom:1px solid var(--line);gap:10px;flex-wrap:wrap}
.bo-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.bo-outs{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.bo-o{display:flex;gap:6px;align-items:flex-start}.bo-o textarea,.bo-ta{flex:1;width:100%;border:1px solid var(--line);border-radius:8px;padding:9px 11px;background:var(--surface);font:inherit;resize:vertical}
.bo-link{display:flex;flex-direction:column;gap:4px;text-decoration:none;color:inherit}.bo-link:hover{border-color:var(--accent)}.bo-link b{font-size:16px}.bo-link span{color:var(--muted);font-size:14px}.bo-link small{color:var(--accent)}
.sp-h{font-size:15px;margin:16px 0 8px}
.sp-imgs{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}
.sp-img{border:1px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:4px}.sp-img span{font-size:14px}.sp-img small{color:var(--muted);font-size:12.5px}
.sp-thumbs{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.sp-thumbs span{position:relative}.sp-thumbs img{width:84px;height:84px;object-fit:cover;border-radius:8px;display:block}.sp-thumbs button{position:absolute;top:2px;right:2px;width:22px;height:22px;border-radius:50%;border:0;background:#000a;color:#fff;cursor:pointer}
.bo-prev{margin-top:12px;background:#fff;color:#191F28;border-radius:8px;padding:14px;overflow:auto}
.bo-prev ${""}.bo-a4{width:auto;padding:0}
${A4CSS.replace(/@page[^}]*}/,"").replace(/(^|})\s*([^{}@]+)\{/g,(m,a,sel)=>a+sel.split(",").map(x=>".bo-prev "+x.trim()).join(",")+"{")}
`; document.head.appendChild(css);

window.BIZOPEN={render};
if(document.readyState!=="loading") render(); else document.addEventListener("DOMContentLoaded",render);
})();
