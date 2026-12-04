/* 보잇 · 홈 대시보드 'AI 사무실형' (2026-12-03 대표 승인 시안 적용)
   위에서부터: AI 보잇비서 아침 브리핑 → 고객 검색 → 핵심 3버튼(core-ux.js) → 오늘 할 일 체크리스트 | 이번 주 일정 → 보험금 청구 진행판
   - 데이터: CUSTOMERS(생일) · CONTRACTS(만기) · ACTS(연락 예정) · S.history(청구) · ME.todos(직접 추가한 할 일)
   - 할 일 체크 상태: ME.todoDone {키: 날짜} — 클라우드 저장에 함께 실림
   - PC 홈만 바꿈. 모바일 홈(#mhome)은 그대로 */
(function(){
"use strict";
if(typeof renderHome!=="function") return;
const q=s=>document.querySelector(s);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dayMs=864e5, kd=d=>{ const x=new Date(d); return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"); };
const diff=(a,b)=>Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/dayMs);
const save=()=>{ try{ if(typeof cloudSave==="function") cloudSave(); }catch(e){} };
let SEL=null, WX=null, WXT=0;

/* 클라우드 저장에 할 일 포함 */
if(typeof cloudSnap==="function"){ const o=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=o.apply(this,arguments); if(s&&s.me){ s.me.todos=(ME.todos||[]).slice(-200); s.me.todoDone=ME.todoDone||{}; } return s; }; }

/* ---- 화면 틀 ---- */
function mount(){ const sec=q('section[data-view="home"]'); if(!sec||q("#hb-brief")) return;
  const head=sec.querySelector(".hm-head"); if(head){ head.insertAdjacentHTML("beforebegin",'<div id="hb-brief"></div>'); head.hidden=true; }
  const st=sec.querySelector(".hstat"), gr=sec.querySelector(".hgrid"); if(st) st.classList.add("hb-off"); if(gr) gr.classList.add("hb-off");
  const old=q("#h-todo")&&q("#h-todo").closest(".cols"); if(old){ old.classList.add("hb-off");
    old.insertAdjacentHTML("beforebegin",'<div class="hb-two"><section class="panel hb-card" id="hb-todo" aria-label="오늘 할 일"></section><section class="panel hb-card" id="hb-week" aria-label="이번 주 일정"></section></div><section class="panel hb-card" id="hb-lead" aria-label="상담 진행판"></section><section class="panel hb-card" id="hb-flow" aria-label="보험금 청구 진행판"></section>'); } }

/* ---- 데이터 모으기 ---- */
function bdayOn(c,d){ return c.birth&&String(c.birth).slice(5,10)===d.slice(5); }
function dayItems(d){ const t=today(), L=[];
  CUSTOMERS.forEach(c=>{ if(bdayOn(c,d)) L.push({k:"bday",key:"b"+c.id+d,c:c.id,t:"생일"}); });
  CONTRACTS.forEach(k=>{ if(k.end===d) L.push({k:"exp",key:"e"+(k.id||k.cust+k.end),c:k.cust,t:`${k.kind||"보험"} 만기${k.insurer?" · "+k.insurer:""}`}); });
  ACTS.forEach(a=>{ if(a.type==="연락 예정"&&!a.done&&(a.date===d||(d===t&&a.date<t))) L.push({k:"call",key:"a"+a.cust+a.date+a.memo,c:a.cust,t:`연락 예정 · ${a.memo||""}`,late:a.date<t}); });
  if(d===t) LEADS.filter(x=>x.status==="신규").slice(0,8).forEach(x=>L.push({k:"lead",key:"l"+x.id,lid:x.id,t:`${x.name} · 상담 신청${x.src?" ("+String(x.src).replace(/^이벤트: /,"")+")":""}`}));
  (ME.todos||[]).forEach(x=>{ if(x.date===d||(d===t&&x.date<t&&!x.done)) L.push({k:"mine",key:"m"+x.id,id:x.id,t:x.text,mine:true}); });
  return L; }
function expSoon(){ const t=today(); return CONTRACTS.filter(k=>k.end&&diff(t,k.end)>=0&&diff(t,k.end)<=30); }
function badClaims(){ const lim=Date.now()-30*dayMs; return S.history.filter(h=>h.res==="bad"&&(h.ts||0)>=lim); }
const isDone=x=>x.k==="lead"?false:x.mine?!!((ME.todos||[]).find(y=>y.id===x.id)||{}).done:!!(ME.todoDone||{})[x.key];

/* ---- 날씨 (기본 충남 아산, 30분 보관) ---- */
const WMO={0:"맑음",1:"대체로 맑음",2:"구름 조금",3:"흐림",45:"안개",48:"안개",51:"이슬비",53:"이슬비",55:"이슬비",61:"비",63:"비",65:"강한 비",71:"눈",73:"눈",75:"많은 눈",80:"소나기",81:"소나기",82:"소나기",95:"뇌우"};
async function wx(){ if(WX&&Date.now()-WXT<1800e3) return WX; try{ const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=36.79&longitude=127.0&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1"); const d=await r.json(), c=d.current||{}, y=d.daily||{};
  const rain=(y.precipitation_probability_max||[])[0]||0, tmp=Math.round(c.temperature_2m);
  WX=`충남 아산 ${tmp}℃ ${WMO[c.weather_code]||""} · 최저 ${Math.round((y.temperature_2m_min||[])[0])}℃ 최고 ${Math.round((y.temperature_2m_max||[])[0])}℃${rain>=50?" · 우산 챙기세요":tmp<=5?" · 외근 시 따뜻하게":""}`; WXT=Date.now(); }catch(e){ WX=""; } return WX; }

/* ---- 그리기 ---- */
const ROBOT='<svg width="72" height="72" viewBox="0 0 40 40" aria-hidden="true" class="hb-robot"><line x1="20" y1="4" x2="20" y2="9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="4" r="2.6" fill="#FFD43B"/><rect x="6" y="9" width="28" height="23" rx="8" fill="#fff"/><rect x="2.5" y="16" width="4" height="9" rx="2" fill="#fff"/><rect x="33.5" y="16" width="4" height="9" rx="2" fill="#fff"/><rect x="10" y="14" width="20" height="11" rx="5.5" fill="#0B4F5C"/><circle cx="15.5" cy="19.5" r="2.4" fill="#5CF2C2"/><circle cx="24.5" cy="19.5" r="2.4" fill="#5CF2C2"/><path d="M15 28.2q5 2.8 10 0" fill="none" stroke="#FF6B4A" stroke-width="2" stroke-linecap="round"/></svg>';
function brief(){ const el=q("#hb-brief"); if(!el) return; const t=today(), d=new Date();
  const nl=LEADS.filter(x=>x.status==="신규"), bd=CUSTOMERS.filter(c=>bdayOn(c,t)), ex=expSoon(), bad=badClaims(), calls=ACTS.filter(a=>a.type==="연락 예정"&&!a.done&&a.date<=t);
  const parts=[]; if(nl.length) parts.push(`<em class="g">새 상담 신청 ${nl.length}건</em>`); if(bd.length) parts.push(`<em class="y">생일 고객 ${bd.length}명</em>`); if(ex.length) parts.push(`<em class="o">만기 30일 이내 ${ex.length}건</em>`); if(calls.length) parts.push(`<em class="b">연락 예정 ${calls.length}건</em>`); if(bad.length) parts.push(`<em class="r">전송 실패 청구 ${bad.length}건</em>`);
  const msg=parts.length?`오늘은 ${parts.join(", ")}이 있어요.`:"오늘은 급한 일이 없어요. 고객 안부 문자로 하루를 시작해 보세요.";
  const btn=[]; if(nl.length) btn.push(`<button type="button" class="hb-b g" data-hblead="1">새 상담 신청 보기 ${nl.length}</button>`); if(bd.length) btn.push(`<button type="button" class="hb-b y" data-hbbday="1">생일 카드 보내기 ${bd.length}</button>`); if(ex.length) btn.push(`<button type="button" class="hb-b o" data-hbexp="1">만기 고객 보기 ${ex.length}</button>`); if(calls.length) btn.push(`<button type="button" class="hb-b b" data-go="activity">연락할 고객 ${calls.length}</button>`); if(bad.length) btn.push(`<button type="button" class="hb-b r" data-go="history">실패 청구 다시 보내기 ${bad.length}</button>`);
  el.innerHTML=`<div class="hb-hero">${ROBOT}<div class="hb-txt"><small>${d.getMonth()+1}월 ${d.getDate()}일 ${"일월화수목금토"[d.getDay()]}요일 · AI 보잇비서 아침 브리핑</small><h1>${E(ME.name||"설계사")}님, ${msg}</h1><p class="hb-wx" id="hb-wx">${WX?E(WX):""}</p>${btn.length?`<div class="hb-bs">${btn.join("")}</div>`:""}</div></div>`;
  if(!WX) wx().then(w=>{ const p=q("#hb-wx"); if(p) p.textContent=w; }); }
const KL={lead:["신청","#DDF5EA","#0B6B4F"],bday:["생일","#FFF4CC","#7A5A00"],exp:["만기","#FFE8D9","#A33D00"],call:["연락","#E6F1FF","#1C4FA0"],mine:["할 일","#EEF2F0","#3C4A46"]};
function todo(){ const el=q("#hb-todo"); if(!el) return; const t=today(), L=dayItems(t); const n=L.length, dn=L.filter(isDone).length, pct=n?Math.round(dn/n*100):0;
  const who=x=>x.c!=null?`<button type="button" class="lnk" data-open="${x.c}">${E(typeof custName==="function"?custName(x.c):"")}</button> `:"";
  el.innerHTML=`<div class="row between"><h2>오늘 할 일</h2><span class="hb-cnt">${n?`${n}개 중 ${dn}개 완료`:""}</span></div><div class="hb-bar"><i style="width:${pct}%"></i></div>
  <div class="hb-list">${L.slice().sort((a,b)=>isDone(a)-isDone(b)).map(x=>{ const k=KL[x.k], dn=isDone(x); return `<div class="hb-it${dn?" done":""}"><input type="checkbox" aria-label="완료" data-hbtd="${E(x.key)}" ${dn?"checked":""}><span class="hb-tag" style="background:${k[1]};color:${k[2]}">${k[0]}</span><span class="hb-t" title="${E((x.c!=null&&typeof custName==="function"?custName(x.c)+" · ":"")+x.t)}">${who(x)}${E(x.t)}</span>${x.late&&!dn?'<b class="hb-late">지남</b>':""}${x.k==="bday"&&!dn?`<button type="button" class="btn sm" data-cardb="${x.c}">생일 카드</button>`:""}${x.mine?`<button type="button" class="hb-x" data-hbdel="${x.id}" aria-label="삭제">×</button>`:""}</div>`; }).join("")||'<p class="empty" style="margin:6px 0">오늘 할 일이 없습니다.</p>'}</div>
  <form class="hb-add" id="hb-add"><label for="hb-new" class="sr">할 일 추가</label><input id="hb-new" maxlength="80" autocomplete="off" placeholder="+ 할 일 추가 (예: 김○○ 증권 전달)"><input id="hb-newd" type="date" aria-label="날짜" value="${SEL||t}"><button class="btn primary" type="submit">추가</button></form>`; }
function week(){ const el=q("#hb-week"); if(!el) return; const t=today(), d0=new Date(t+"T00:00:00"); const mon=new Date(d0); mon.setDate(d0.getDate()-((d0.getDay()+6)%7));
  const days=[...Array(7)].map((_,i)=>{ const x=new Date(mon); x.setDate(mon.getDate()+i); return kd(x); }); if(!SEL||!days.includes(SEL)) SEL=t;
  const cell=d=>{ const L=dayItems(d), c={}; L.forEach(x=>c[x.k]=(c[x.k]||0)+1); const dt=new Date(d+"T00:00:00");
    return `<button type="button" class="hb-day${d===SEL?" sel":""}${d===t?" now":""}" data-hbday="${d}" aria-pressed="${d===SEL}"><span class="dw">${"일월화수목금토"[dt.getDay()]}</span><b>${dt.getMonth()+1}/${dt.getDate()}</b><span class="dots">${["lead","bday","exp","call","mine"].filter(k=>c[k]).map(k=>`<i class="dt ${k}" title="${KL[k][0]} ${c[k]}">${c[k]}</i>`).join("")}</span>${d===t?'<span class="now-l">오늘</span>':""}</button>`; };
  const S2=dayItems(SEL), sd=new Date(SEL+"T00:00:00");
  el.innerHTML=`<div class="row between"><h2>이번 주 일정</h2><span class="hb-lg">${["lead","bday","exp","call","mine"].map(k=>`<span><i class="dt ${k}"></i>${KL[k][0]}</span>`).join("")}</span></div><div class="hb-days">${days.map(cell).join("")}</div>
  ${SEL===t?'<p class="hb-hint">날짜를 누르면 그날 일정을 볼 수 있어요 · 오늘 일정은 왼쪽 오늘 할 일에 있어요</p>':`<div class="hb-sel"><b>${sd.getMonth()+1}월 ${sd.getDate()}일 (${"일월화수목금토"[sd.getDay()]})</b>${S2.length?S2.map(x=>`<div class="hb-si"><span class="hb-tag" style="background:${KL[x.k][1]};color:${KL[x.k][2]}">${KL[x.k][0]}</span>${x.c!=null?`<button type="button" class="lnk" data-open="${x.c}">${E(custName(x.c))}</button>`:""} <span class="hb-st">${E(x.t)}</span></div>`).join(""):'<p class="note" style="margin:4px 0 0">일정 없음</p>'}</div>`}`; }
/* 2026-12-04 대표 지시: 진행판을 카드 대신 표로 — 한 고객 한 줄, 단계는 위 칩으로 거르기 */
let FST="all", LST="all";
const chips=(C,cur,attr,tot)=>`<div class="hb-fs"><button type="button" ${attr}="all" class="${cur==="all"?"on":""}">전체 <em>${tot}</em></button>${C.map(([k,nm,n])=>`<button type="button" ${attr}="${k}" class="${cur===k?"on":""}">${nm} <em>${n}</em></button>`).join("")}</div>`;
function flow(){ const el=q("#hb-flow"); if(!el) return; const lim=Date.now()-60*dayMs, H=S.history.filter(h=>(h.ts||Date.now())>=lim&&h.res!=="cancel");
  const C=[["sign","서명·입력 대기",h=>h.res==="signwait"||h.res==="wait"],["fax","팩스 발송",h=>!["signwait","wait","ok","cancel"].includes(h.res)],["ok","접수 완료",h=>h.res==="ok"&&!h.paid],["paid","지급 확인",h=>h.res==="ok"&&h.paid]];
  const stOf=h=>(C.find(c=>c[2](h))||[])[1]||"";
  const R=H.filter(h=>FST==="all"||(C.find(c=>c[0]===FST)||[])[2](h)).sort((a,b)=>(b.res==="bad")-(a.res==="bad")||(b.ts||0)-(a.ts||0)), N=8;
  el.innerHTML=`<div class="row between"><h2>보험금 청구 진행판 <small class="note">최근 60일</small></h2><button class="lnk" type="button" data-go="history">청구내역 전체 보기 ›</button></div>
  ${chips(C.map(c=>[c[0],c[1],H.filter(c[2]).length]),FST,"data-hbfs",H.length)}
  ${R.length?`<table class="hb-tb"><thead><tr><th style="width:110px">발송일</th><th style="width:22%">고객</th><th>보험사</th><th style="width:130px">단계</th><th style="width:120px">결과</th></tr></thead><tbody>${R.slice(0,N).map(h=>`<tr class="${h.res==="bad"?"bad":""}"><td class="num">${E(h.at||"")}</td><td><b>${E(h.cust)}</b>${h.by==="cust"?' <span class="hb-mini">고객 직접</span>':""}</td><td>${E(h.ins)}</td><td>${E(stOf(h))}</td><td>${h.paid?`<span class="pill ok">지급 ${h.paidAmt?Number(h.paidAmt).toLocaleString()+"원":"확인"}</span>`:typeof pill==="function"?pill(h.res):""}</td></tr>`).join("")}</tbody></table>${R.length>N?`<button type="button" class="lnk hb-more" data-go="history">외 ${R.length-N}건 더 보기 ›</button>`:""}`:'<p class="note" style="margin:10px 2px 0">해당하는 청구가 없습니다.</p>'}`; }
function leadBoard(){ const el=q("#hb-lead"); if(!el) return; const cut=kd(Date.now()-30*dayMs);
  const C=[["신규","새 신청","연락함으로"],["연락함","연락함","상담중으로"],["상담중","상담중",""],["고객등록","고객등록 (30일)",""]];
  const L=LEADS.filter(x=>x.status!=="보류"&&(x.status!=="고객등록"||(x.date||"")>=cut));
  const R=L.filter(x=>LST==="all"||x.status===LST).sort((a,b)=>(b.status==="신규")-(a.status==="신규")||String(b.date).localeCompare(String(a.date))), N=8;
  el.innerHTML=`<div class="row between"><h2>상담 진행판 <small class="note">이벤트·홍보 랜딩·고객 동의 링크로 들어온 고객</small></h2><span class="row" style="gap:12px"><button class="lnk" type="button" data-hbstat="1">성과 보기 ›</button><button class="lnk" type="button" data-hblead="1">신청 DB 전체 ›</button></span></div>
  ${LEADS.length?chips(C.map(c=>[c[0],c[1],L.filter(x=>x.status===c[0]).length]),LST,"data-hbls",L.length):`<p class="note" style="margin:8px 0 0">아직 들어온 신청이 없습니다. <button type="button" class="lnk" data-hbmk="1">이벤트·홍보 랜딩 만들기 ›</button></p>`}
  ${R.length?`<table class="hb-tb"><thead><tr><th style="width:110px">신청일</th><th style="width:22%">이름</th><th>들어온 곳</th><th style="width:130px">단계</th><th style="width:120px">다음</th></tr></thead><tbody>${R.slice(0,N).map(x=>{ const c=C.find(y=>y[0]===x.status)||[]; return `<tr class="${x.status==="신규"?"new":""}"><td class="num">${E(x.date||"")}</td><td><b>${E(x.name)}</b></td><td class="hb-src">${E(String(x.src||"").replace(/^이벤트: /,""))}</td><td>${E(c[1]||x.status)}</td><td>${c[2]?`<button type="button" class="hb-nx" data-hbnx="${x.id}">${c[2]} ›</button>`:x.status==="상담중"?`<button type="button" class="hb-nx" data-hblead="1">고객 등록 ›</button>`:""}</td></tr>`; }).join("")}</tbody></table>${R.length>N?`<button type="button" class="lnk hb-more" data-hblead="1">외 ${R.length-N}건 더 보기 ›</button>`:""}`:LEADS.length?'<p class="note" style="margin:10px 2px 0">해당하는 신청이 없습니다.</p>':""}`; }
document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("[data-hbfs],[data-hbls]"); if(!a) return; if(a.dataset.hbfs){ FST=a.dataset.hbfs; flow(); } else { LST=a.dataset.hbls; leadBoard(); } });

/* ---- 모바일 홈: AI 브리핑 + 오늘 할 일 (2026-12-04 대표 요청) ---- */
function mdraw(){ const mh=q("#mhome"); if(!mh) return; const me=mh.querySelector(".mh-me"); if(!me) return;
  if(!q("#mh-brief")) me.insertAdjacentHTML("afterend",'<section id="mh-brief" aria-label="AI 보잇비서 브리핑"></section><section id="mh-todo" class="mh-td" aria-label="오늘 할 일"></section>');
  const t=today(), d=new Date(), nl=LEADS.filter(x=>x.status==="신규"), bd=CUSTOMERS.filter(c=>bdayOn(c,t)), ex=expSoon(), bad=badClaims(), calls=ACTS.filter(a=>a.type==="연락 예정"&&!a.done&&a.date<=t);
  const parts=[]; if(nl.length) parts.push(`<em class="g">새 상담 신청 ${nl.length}건</em>`); if(bd.length) parts.push(`<em class="y">생일 고객 ${bd.length}명</em>`); if(ex.length) parts.push(`<em class="o">만기 30일 이내 ${ex.length}건</em>`); if(calls.length) parts.push(`<em class="b">연락 예정 ${calls.length}건</em>`); if(bad.length) parts.push(`<em class="r">전송 실패 청구 ${bad.length}건</em>`);
  const msg=parts.length?`오늘은 ${parts.join(", ")}이 있어요.`:"오늘은 급한 일이 없어요. 고객 안부 문자로 하루를 시작해 보세요.";
  const btn=[]; if(nl.length) btn.push(`<button type="button" class="hb-b g" data-hblead="1">상담 신청 ${nl.length}</button>`); if(bd.length) btn.push(`<button type="button" class="hb-b y" data-hbbday="1">생일 카드 ${bd.length}</button>`); if(ex.length) btn.push(`<button type="button" class="hb-b o" data-hbexp="1">만기 고객 ${ex.length}</button>`); if(calls.length) btn.push(`<button type="button" class="hb-b b" data-go="activity">연락할 고객 ${calls.length}</button>`);
  q("#mh-brief").innerHTML=`<div class="mhb">${ROBOT}<div class="mhb-t"><small>${d.getMonth()+1}월 ${d.getDate()}일 ${"일월화수목금토"[d.getDay()]}요일 · AI 보잇비서 브리핑</small><p>${msg}</p><span class="mhb-wx" id="mhb-wx">${WX?E(WX):""}</span></div></div>${btn.length?`<div class="mhb-bs">${btn.join("")}</div>`:""}`;
  if(!WX) wx().then(w=>{ const p=q("#mhb-wx"); if(p) p.textContent=w; });
  const L=dayItems(t), n=L.length, dn=L.filter(isDone).length, pct=n?Math.round(dn/n*100):0;
  q("#mh-todo").innerHTML=`<div class="mh-tdh"><b>오늘 할 일</b><span>${n?`${n}개 중 ${dn}개 완료`:"없음"}</span></div>${n?`<div class="hb-bar"><i style="width:${pct}%"></i></div>`:""}
    <div class="mh-tdl">${L.slice(0,5).map(x=>{ const kk=KL[x.k], dd=isDone(x); return `<label class="mh-ti${dd?" done":""}"><input type="checkbox" data-hbtd="${E(x.key)}" ${dd?"checked":""}><span class="hb-tag" style="background:${kk[1]};color:${kk[2]}">${kk[0]}</span><span class="mh-tt">${x.c!=null&&typeof custName==="function"?E(custName(x.c))+" · ":""}${E(x.t)}</span></label>`; }).join("")||'<p class="mh-tde">오늘 챙길 일이 없습니다.</p>'}${n>5?`<p class="mh-tde">외 ${n-5}개 · 아래 고객 목록에서 확인</p>`:""}</div>`; }
function draw(){ mount(); brief(); todo(); week(); leadBoard(); flow(); try{ mdraw(); }catch(e){ console.error("mhome",e); } }

/* ---- 연결 ---- */
const orig=renderHome; window.renderHome=renderHome=function(){ orig.apply(this,arguments); try{ draw(); }catch(e){ console.error("home2",e); } };
const leadsGo=t=>{ window.LPTAB=t; go("leads"); setTimeout(()=>{ const b=document.querySelector(`section[data-view="leads"] [role=tab][data-lptab="${t}"]`); if(b) b.click(); },60); };
const leadStep=id=>{ const x=LEADS.find(y=>String(y.id)===String(id)); if(!x) return; x.status=x.status==="신규"?"연락함":x.status==="연락함"?"상담중":x.status; save(); draw(); };
document.addEventListener("change",e=>{ const c=e.target.closest&&e.target.closest("[data-hbtd]"); if(!c) return; const key=c.dataset.hbtd;
  if(key[0]==="l"){ leadStep(key.slice(1)); return; }
  if(key[0]==="m"){ const it=(ME.todos||[]).find(x=>"m"+x.id===key); if(it) it.done=c.checked; }
  else { ME.todoDone=ME.todoDone||{}; if(c.checked) ME.todoDone[key]=today(); else delete ME.todoDone[key];
    const cut=kd(Date.now()-60*dayMs); Object.keys(ME.todoDone).forEach(k=>{ if(ME.todoDone[k]<cut) delete ME.todoDone[k]; }); }
  save(); todo(); week(); try{ mdraw(); }catch(_){ } });
document.addEventListener("submit",e=>{ if(e.target.id!=="hb-add") return; e.preventDefault(); const v=q("#hb-new").value.trim(); if(!v) return;
  (ME.todos=ME.todos||[]).push({id:Date.now(),text:v,date:q("#hb-newd").value||today(),done:false}); save(); todo(); week(); const n=q("#hb-new"); if(n) n.focus(); });
document.addEventListener("click",e=>{ const t=e.target;
  const dy=t.closest("[data-hbday]"); if(dy){ SEL=dy.dataset.hbday; week(); const nd=q("#hb-newd"); if(nd) nd.value=SEL; return; }
  const nx=t.closest("[data-hbnx]"); if(nx){ leadStep(nx.dataset.hbnx); return; }
  if(t.closest("[data-hblead]")){ leadsGo("db"); return; } if(t.closest("[data-hbstat]")){ leadsGo("stat"); return; } if(t.closest("[data-hbmk]")){ leadsGo("event"); return; }
  const dl=t.closest("[data-hbdel]"); if(dl){ ME.todos=(ME.todos||[]).filter(x=>x.id!==+dl.dataset.hbdel); save(); todo(); week(); return; }
  if(t.closest("[data-hbbday]")){ const L=CUSTOMERS.filter(c=>bdayOn(c,today())).map(c=>({c})); if(L.length&&typeof openCard==="function") openCard("bday",L); return; }
  if(t.closest("[data-hbexp]")){ const L=expSoon().sort((a,b)=>a.end.localeCompare(b.end)); if(typeof infoDlg==="function") infoDlg(`만기 30일 이내 ${L.length}건`,`<div class="list">${L.map(k=>`<div class="it"><span><button class="lnk" data-open="${k.cust}">${E(custName(k.cust))}</button> ${E(k.kind||"")} ${E(k.insurer||"")}</span><span class="pill warn">${k.end} · D-${diff(today(),k.end)}</span></div>`).join("")}</div>`); return; }
});

const css=document.createElement("style"); css.textContent=`
.hb-off{display:none!important}.sr{position:absolute;left:-9999px}
#hb-brief{margin-bottom:14px}
.hb-hero{background:#0C3B33;color:#fff;border-radius:22px;padding:24px 28px;display:flex;gap:22px;align-items:center;flex-wrap:wrap}
.hb-robot{flex:none}.hb-txt{flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:8px}
.hb-txt small{font-size:13px;color:#9FE3CC;font-weight:700}.hb-txt h1{margin:0;font-size:24px;line-height:1.4;font-weight:800;color:#fff;word-break:keep-all}
.hb-txt em{font-style:normal}.hb-txt em.g{color:#7CF0BE}.hb-txt em.y{color:#FFD43B}.hb-txt em.o{color:#FFB08A}.hb-txt em.b{color:#9FD4FF}.hb-txt em.r{color:#FF9B9B}
.hb-wx{margin:0;font-size:13.5px;color:#C5DDD6;min-height:1em}
.hb-bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.hb-b{min-height:42px;padding:0 16px;border-radius:99px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;background:transparent}
.hb-b.g{border:1.5px solid #7CF0BE;color:#D2FBE8}.hb-b.y{background:#FFD43B;border:0;color:#3A2E00}.hb-b.o{border:1.5px solid #FFB08A;color:#FFD8C7}.hb-b.b{border:1.5px solid #9FD4FF;color:#D6ECFF}.hb-b.r{border:1.5px solid #FF9B9B;color:#FFD6D6}
.hb-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:16px;margin-top:16px;align-items:start}
.hb-card h2{margin:0;font-size:17px}.hb-card h2 small{font-weight:400}.hb-cnt{font-size:12.5px;color:var(--muted);font-weight:700}
#hb-flow,#hb-lead{margin-top:16px}.hb-k.new{border:1.5px solid #12B886}.hb-nx{align-self:flex-start;margin-top:4px;border:1px solid #CFDCD7;background:#fff;border-radius:99px;font:inherit;font-size:12.5px;font-weight:700;padding:4px 10px;min-height:30px;cursor:pointer;color:#0E7A5F}.hb-nx:hover{border-color:#0E7A5F}
.hb-bar{height:8px;border-radius:99px;background:#E4ECE9;overflow:hidden;margin:10px 0 6px}.hb-bar i{display:block;height:100%;background:#0E7A5F;border-radius:99px;transition:width .3s}
.hb-list{display:flex;flex-direction:column;max-height:340px;overflow:auto}
.hb-it{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 2px;border-bottom:1px solid #EEF2F0}.hb-it input[type=checkbox]{width:19px;height:19px;accent-color:#0E7A5F;flex:none;cursor:pointer}
.hb-t{flex:1;min-width:0;font-size:14.5px;overflow-wrap:anywhere}.hb-it.done .hb-t{text-decoration:line-through;color:#8A9692}.hb-late{color:#C92A2A;font-size:12px}
.hb-tag{flex:none;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:700}.hb-x{border:0;background:none;color:#98A2A0;font-size:18px;cursor:pointer;padding:0 4px}
.hb-add{display:flex;gap:6px;margin-top:10px}.hb-add #hb-new{flex:1 1 120px;min-width:0;min-height:42px;padding:0 12px;border:1.5px solid #C9D8D2;border-radius:10px;font:inherit;font-size:14px}.hb-add #hb-newd{width:136px;flex:none;min-height:42px}.hb-add .btn{flex:none}
.hb-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:10px}
.hb-day{min-width:0;min-height:96px;border-radius:12px;border:1px solid #DCE5E1;background:#F4F7F6;color:#17211E;cursor:pointer;font:inherit;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;overflow:hidden}
.hb-day .dw{font-size:12px;font-weight:700;opacity:.8}.hb-day b{font-size:16px}.hb-day.now{border:2px solid #0E7A5F;background:#fff}.hb-day.sel{background:#0E7A5F;color:#fff;border-color:#0E7A5F}
.hb-day .dots{display:flex;flex-direction:column;align-items:stretch;gap:2px;width:100%;padding:0 3px;box-sizing:border-box;margin-top:2px}
.hb-day .dt{font-size:10.5px;line-height:1.35;font-weight:700;border-radius:5px;padding:0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
.dt.lead{background:#DDF5EA;color:#0B6B4F}.dt.bday{background:#FFF4CC;color:#7A5A00}.dt.exp{background:#FFE8D9;color:#A33D00}.dt.call{background:#E6F1FF;color:#1C4FA0}.dt.mine{background:#EEF2F0;color:#3C4A46}.dt.none{color:inherit;opacity:.5}
.hb-sel{margin-top:10px;padding:10px 12px;border-radius:12px;background:#F2F7F5;font-size:14px;display:flex;flex-direction:column;gap:6px;max-height:200px;overflow:auto}.hb-si{display:flex;align-items:baseline;gap:6px}.hb-si .hb-tag,.hb-si .lnk{flex:none}.hb-st{flex:1;min-width:0;overflow-wrap:anywhere}
.hb-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}
.hb-col{background:#F4F7F6;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:7px;min-height:120px}.hb-ch{display:flex;justify-content:space-between;font-size:13.5px;font-weight:700}
.hb-k{background:#fff;border:1px solid #DCE5E1;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px;font-size:13px}.hb-k b{font-size:14px}.hb-k span{color:#4A5753}.hb-k .pill{align-self:flex-start;margin-top:2px}.hb-k.bad{border:1.5px solid #E03131}
@media(max-width:1000px){.hb-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.hb-two{grid-template-columns:1fr}.hb-txt h1{font-size:19px}}
#mh-brief{display:flex;flex-direction:column;gap:10px;background:#0C3B33;color:#fff;border-radius:18px;padding:14px 16px}
.mhb{display:flex;gap:12px;align-items:flex-start}.mhb .hb-robot{width:44px;height:44px;flex:none}.mhb-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.mhb-t small{font-size:11.5px;color:#9FE3CC;font-weight:700}.mhb-t p{margin:0;font-size:15.5px;line-height:1.45;font-weight:800;word-break:keep-all}
.mhb-t em{font-style:normal}.mhb-t em.g{color:#7CF0BE}.mhb-t em.y{color:#FFD43B}.mhb-t em.o{color:#FFB08A}.mhb-t em.b{color:#9FD4FF}.mhb-t em.r{color:#FF9B9B}
.mhb-wx{font-size:12px;color:#CFE9E0}.mhb-wx:empty{display:none}
.mhb-bs{display:flex;gap:6px;overflow-x:auto;padding-left:56px;scrollbar-width:none}.mhb-bs::-webkit-scrollbar{display:none}.mhb-bs .hb-b{flex:none;min-height:34px;padding:0 12px;font-size:13px}
.mh-td{background:var(--surface,#fff);border:1px solid var(--line);border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:8px}
.mh-tdh{display:flex;justify-content:space-between;align-items:baseline}.mh-tdh b{font-size:15px}.mh-tdh span{font-size:12px;color:var(--muted)}
.mh-tdl{display:flex;flex-direction:column}.mh-ti{display:flex;align-items:center;gap:8px;min-height:38px;border-top:1px solid #EEF1EF;font-size:13.5px}.mh-ti:first-child{border-top:0}
.mh-ti input{width:18px;height:18px;flex:none;margin:0}.mh-ti .hb-tag{flex:none;font-size:11px;font-weight:700;border-radius:6px;padding:2px 6px}.mh-tt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mh-ti.done .mh-tt{text-decoration:line-through;color:#98A29E}
.mh-tde{margin:4px 0 0;font-size:12.5px;color:var(--muted)}.mh-td .hb-bar{margin:0}
@media(max-width:760px){#mhome .core3.m{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0}#mhome .core3.m .c3{flex-direction:column;align-items:center;text-align:center;gap:6px;padding:12px 6px}#mhome .core3.m .c3t small,#mhome .core3.m .c3a{display:none}#mhome .core3.m .c3t b{font-size:13.5px;white-space:nowrap}#mhome .core3.m .c3i{width:40px;height:40px}#mhome .core3.m .c3i svg{width:22px;height:22px}}
/* 좁은 화면(휴대폰 글자 크게 설정 시 화면 폭이 300px 안팎으로 줄어듦) 2026-12-04 */
#mhome .mh-hi small,#mhome .mh-hi span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mhome .core3.m .c3t b{white-space:normal;word-break:keep-all;line-height:1.25}
#mhome .mh-t b{word-break:keep-all;line-height:1.3}
@media(max-width:380px){
 #mhome{gap:10px}
 #mhome .mh-me{padding:12px;gap:10px}#mhome .mh-av{width:46px;height:46px;border-radius:13px;font-size:20px}
 #mhome .mh-hi small{font-size:11px}#mhome .mh-hi b{font-size:15px}#mhome .mh-hi span{font-size:11px}
 #mhome .mh-c{width:auto;min-width:44px;font-size:10.5px;gap:3px}#mhome .mh-c>span{width:36px;height:36px}#mhome .mh-c svg{width:18px;height:18px}
 #mh-brief{padding:12px 13px;gap:8px}.mhb{gap:10px}.mhb .hb-robot{width:34px;height:34px}.mhb-t small{font-size:10.5px}.mhb-t p{font-size:13.5px}.mhb-wx{font-size:11px}
 .mhb-bs{padding-left:0}.mhb-bs .hb-b{min-height:30px;padding:0 10px;font-size:12px}
 .mh-td{padding:10px 12px}.mh-tdh b{font-size:14px}.mh-ti{font-size:12.5px;min-height:34px;gap:6px}.mh-ti .hb-tag{font-size:10.5px;padding:1px 5px}
 #mhome .core3.m{gap:6px}#mhome .core3.m .c3{padding:10px 4px;gap:5px;border-radius:13px}#mhome .core3.m .c3i{width:34px;height:34px;border-radius:10px}#mhome .core3.m .c3i svg{width:19px;height:19px}#mhome .core3.m .c3t b{font-size:11.5px}
 #mhome .mh-grid{gap:8px}#mhome .mh-t{min-height:76px;padding:10px;border-radius:13px}#mhome .mh-i{width:28px;height:28px;top:9px;left:9px;border-radius:8px}#mhome .mh-i svg{width:16px;height:16px}#mhome .mh-t b{font-size:13.5px}#mhome .mh-t small{font-size:11px}
 #mhome .mh-f select,#mhome .mh-f input{font-size:12.5px!important;padding:9px 8px!important;height:auto}
 #mhome .mh-r{padding:10px 2px;gap:8px}#mhome .mh-r .n b{font-size:14px}#mhome .mh-r .n small{font-size:11px}#mhome .mh-r .t{font-size:12px}#mhome .mh-r .new{font-size:10px}
}

/* ===== PC 홈 정리 (2026-12-04 대표: 조잡함 → 차분하게) ===== */
@media(min-width:761px){
 #hb-brief{margin-bottom:12px}
 .hb-hero{padding:18px 24px;gap:18px;border-radius:18px}.hb-hero .hb-robot{width:56px;height:56px}
 .hb-txt{gap:6px}.hb-txt small{font-size:12px}.hb-txt h1{font-size:20px;line-height:1.4}.hb-wx{font-size:12.5px}
 .hb-bs{gap:6px;margin-top:2px}.hb-b{min-height:34px;padding:0 14px;font-size:13px}
 section[data-view="home"] .hsearch input{font-size:15px;padding:11px 14px 11px 44px;border-width:1.5px;border-radius:12px;background-position:14px center;background-size:19px;box-shadow:none}
 .core3{gap:10px;margin:12px 0 0}.c3{padding:12px 16px;gap:12px;border-radius:14px;box-shadow:none}.c3i{width:40px;height:40px;border-radius:11px}.c3i svg{width:22px;height:22px}.c3t b{font-size:15.5px}.c3t small{font-size:12.5px}.c3a{font-size:20px}
 .hb-two{gap:12px;margin-top:12px}#hb-flow,#hb-lead,#hb-ad{margin-top:12px}
 .hb-card{padding:18px 20px}.hb-card h2,#hb-ad h2{font-size:16px!important}#hb-ad h2 + *{font-size:12px}
}
.hb-it{gap:10px;min-height:42px}.hb-it .hb-tag{min-width:42px;text-align:center;padding:2px 8px;font-size:11.5px}
.hb-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal;font-size:14px}.hb-it.done{opacity:.55}.hb-it.done .hb-tag{filter:grayscale(1)}
.hb-late{flex:none;font-size:11.5px;color:#C92A2A;background:#FFF0F0;border-radius:6px;padding:1px 6px}
.hb-lg{display:flex;gap:10px;font-size:12px;color:var(--muted);font-weight:600}.hb-lg span{display:flex;align-items:center;gap:4px}.hb-lg i.dt{width:8px;height:8px;border-radius:50%;padding:0;font-size:0}
.hb-day{min-height:78px;padding:8px 2px;gap:3px;background:#F7F9F8;border-color:#E3EAE7}.hb-day b{font-size:15px}
.hb-day.sel{background:#fff;color:#0E7A5F;border:2px solid #0E7A5F}.hb-day.now:not(.sel){border:1px solid #9FCFBF;background:#fff}
.hb-day .dots{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:3px;margin-top:2px;padding:0}
.hb-day .dt{min-width:18px;height:18px;border-radius:99px;padding:0 5px;font-size:10.5px;line-height:18px;font-style:normal;font-weight:800;text-align:center}
.dt.lead{background:#12B886;color:#fff}.dt.bday{background:#F59F00;color:#fff}.dt.exp{background:#F76707;color:#fff}.dt.call{background:#339AF0;color:#fff}.dt.mine{background:#868E96;color:#fff}
.hb-day .now-l{margin-top:auto;font-size:10.5px;font-weight:800;color:#0E7A5F}
.hb-hint{margin:10px 2px 0;font-size:12.5px;color:var(--muted)}
.hb-sel{background:#F7F9F8}

.hb-fs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 4px}.hb-fs button{border:1px solid #DCE5E1;background:#fff;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;font-weight:700;color:#3C4A46;cursor:pointer}.hb-fs button em{font-style:normal;color:#0E7A5F;margin-left:2px}.hb-fs button.on{background:#0E7A5F;border-color:#0E7A5F;color:#fff}.hb-fs button.on em{color:#D2FBE8}
.hb-tb{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:6px;font-size:13.5px}.hb-tb th{text-align:left;font-size:12px;font-weight:700;color:var(--muted);padding:8px 10px;border-bottom:1px solid #DCE5E1;background:#F7F9F8}
.hb-tb td{padding:0 10px;height:40px;border-bottom:1px solid #EEF2F0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}.hb-tb tr:hover td{background:#FAFCFB}.hb-tb td .pill{font-size:11.5px}
.hb-tb tr.bad td{background:#FFF5F5}.hb-tb tr.new td:first-child{box-shadow:inset 3px 0 0 #12B886}.hb-tb .hb-nx{margin:0;min-height:28px;padding:2px 10px;font-size:12px}
.hb-mini{font-size:11px;font-weight:700;color:#0B7A57;background:#E6FCF5;border-radius:6px;padding:1px 6px;margin-left:4px}.hb-src{color:#4A5753}.hb-more{display:block;margin:8px auto 0;font-size:13px}
`;
document.head.appendChild(css);
})();
