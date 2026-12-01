/* 보잇 · 문자 더하기 (2026-12-01 대표 지시 — 나인톡 광고 참고)
   문자·카드 › 단·장문 문자 칸 위에 붙는 세 가지
   ① 안부·상식 글 고르기: 주제별 글 묶음 → 누르면 문자 칸에 들어감 (#{이름}·#{설계사}·#{연락처} 자동)
   ② 광고 문자: 켜면 심의필 번호·유효기간·소속·무료 수신거부 방법을 넣어야만 보내기 가능
      - 정보통신망법 제50조: 광고 수신 동의 고객만, 맨 앞 "(광고)", 보내는 사람 이름·연락처, 무료 수신거부 방법, 밤 9시~아침 8시 발송 금지
      - 보험 광고: 심의 받은 문구 그대로 + 심의필 번호 표기, 유효기간 지나면 보내기 막음
      - 심의 받은 광고는 '내 광고 보관함'(ME.adLib)에 저장해 다시 씀
   ③ 첫 7일 안내: 날짜별로 누구에게 무엇을 보낼지 순서대로 (ME.msg7 완료 표시)
   개인 카톡 자동발송은 하지 않음 (카카오 허용 방식만 — 2026-10-15 결정) */
(function(){
"use strict";
if(typeof ME==="undefined") return;
const $=s=>document.querySelector(s), esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dg=s=>String(s||"").replace(/\D/g,"");
const pop=o=>(window.csPop?window.csPop(o):(o&&alert(o.title+(o.sub?"\n\n"+o.sub:""))));
const save=()=>{ try{ if(typeof cloudSave==="function") cloudSave(true); }catch(_){} };
if(typeof cloudSnap==="function"){ const orig=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=orig.apply(this,arguments); if(s&&s.me){ s.me.adLib=ME.adLib||[]; s.me.adSet=ME.adSet||null; s.me.msg7=ME.msg7||{}; } return s; }; }

/* ---------- ① 글 묶음 ---------- */
const N="#{이름}", P="#{설계사}";
const LIB=[
 {k:"season",t:"계절·날씨",c:"#2B8A3E",m:[
  `${N}님, 새해 복 많이 받으세요. 올 한 해도 건강하시고 하시는 일 모두 잘 되시길 바랍니다. ${P} 드림`,
  `${N}님, 1월 한파가 매섭습니다. 아침저녁 빙판길 조심하시고 따뜻하게 지내세요. ${P} 드림`,
  `${N}님, 입춘이 지났지만 아직 바람이 찹니다. 환절기 감기 조심하세요. ${P} 드림`,
  `${N}님, 2월 마지막 주입니다. 남은 겨울 건강하게 보내시고 따뜻한 봄 맞으세요. ${P} 드림`,
  `${N}님, 3월 새봄입니다. 새 학기·새 출발 모두 응원합니다. 일교차 큰 날씨 건강 챙기세요. ${P} 드림`,
  `${N}님, 봄꽃 소식이 들려옵니다. 주말엔 가까운 곳에서 꽃구경하며 쉬어 가세요. ${P} 드림`,
  `${N}님, 4월 황사·미세먼지가 잦은 때입니다. 외출 땐 마스크 챙기시고 귀가 후 손 씻기 잊지 마세요. ${P} 드림`,
  `${N}님, 가정의 달 5월입니다. 소중한 분들과 따뜻한 시간 보내세요. ${P} 드림`,
  `${N}님, 5월 햇볕이 제법 강해졌습니다. 자외선 차단제 챙기시고 수분 충분히 드세요. ${P} 드림`,
  `${N}님, 6월 초여름입니다. 음식이 쉽게 상하는 계절이니 보관에 신경 쓰세요. ${P} 드림`,
  `${N}님, 장마가 시작됩니다. 빗길 운전은 속도를 줄이시고 차간 거리를 넉넉히 두세요. ${P} 드림`,
  `${N}님, 7월 무더위가 본격적입니다. 한낮 야외활동은 줄이시고 물 자주 드세요. ${P} 드림`,
  `${N}님, 휴가철입니다. 즐거운 여행 되시고 물놀이 안전 꼭 챙기세요. ${P} 드림`,
  `${N}님, 8월 열대야에 잠 못 이루시진 않나요? 충분히 쉬시고 건강 지키세요. ${P} 드림`,
  `${N}님, 태풍 소식이 있습니다. 베란다 화분·간판 등 날아갈 물건을 미리 정리해 두세요. ${P} 드림`,
  `${N}님, 9월 아침저녁 바람이 선선해졌습니다. 환절기 건강 유의하세요. ${P} 드림`,
  `${N}님, 풍성한 한가위 보내세요. 귀성길 안전 운전하시고 가족과 행복한 시간 되세요. ${P} 드림`,
  `${N}님, 10월 단풍철입니다. 산행하실 땐 해 지기 전 내려오시고 따뜻한 옷 챙기세요. ${P} 드림`,
  `${N}님, 가을이 깊어갑니다. 바쁜 일상 속에서도 하늘 한 번 올려다보는 여유 가지세요. ${P} 드림`,
  `${N}님, 11월 첫 추위가 찾아왔습니다. 난방기 켜기 전 전선·콘센트 한 번 살펴보세요. ${P} 드림`,
  `${N}님, 수능을 앞둔 가족이 계시면 응원 전합니다. 좋은 결과 있으시길 바랍니다. ${P} 드림`,
  `${N}님, 12월 한 해를 마무리하는 달입니다. 올해도 함께해 주셔서 감사합니다. ${P} 드림`,
  `${N}님, 메리 크리스마스! 따뜻하고 행복한 연말 보내세요. ${P} 드림`,
  `${N}님, 올 한 해 정말 수고 많으셨습니다. 새해에도 곁에서 든든히 돕겠습니다. ${P} 드림`]},
 {k:"weather",t:"날씨 상황",c:"#1971C2",m:[
  `${N}님, 오늘 폭염특보입니다. 낮 12시~5시 야외활동은 피하시고 물 자주 드세요. ${P} 드림`,
  `${N}님, 오늘 한파특보입니다. 수도관 동파 조심하시고 외출 땐 목도리·장갑 꼭 챙기세요. ${P} 드림`,
  `${N}님, 오늘 미세먼지가 나쁨입니다. 창문은 닫아 두시고 외출 땐 마스크 쓰세요. ${P} 드림`,
  `${N}님, 오늘 비 소식이 있습니다. 우산 챙기시고 빗길 운전 조심하세요. ${P} 드림`,
  `${N}님, 오늘 눈 소식이 있습니다. 출근길 미끄럼 조심하시고 대중교통 이용을 권합니다. ${P} 드림`,
  `${N}님, 강풍 예보가 있습니다. 공사장·간판 주변은 피해서 다니세요. ${P} 드림`,
  `${N}님, 오늘 일교차가 10도 넘게 벌어집니다. 겉옷 하나 챙겨 나가세요. ${P} 드림`,
  `${N}님, 짙은 안개가 끼었습니다. 운전하실 땐 전조등 켜고 천천히 다니세요. ${P} 드림`,
  `${N}님, 집중호우 예보입니다. 지하주차장·하천변 주차는 피하시고 안전한 곳에 계세요. ${P} 드림`,
  `${N}님, 맑고 화창한 날입니다. 오늘 하루도 기분 좋게 보내세요. ${P} 드림`]},
 {k:"health",t:"건강 정보",c:"#E8590C",m:[
  `${N}님, 하루 30분 걷기만으로도 혈압·혈당 관리에 도움이 됩니다. 오늘은 한 정거장 먼저 내려 걸어 보세요. ${P} 드림`,
  `${N}님, 물은 목마르기 전에 조금씩 자주 드시는 게 좋습니다. 오늘도 건강 챙기세요. ${P} 드림`,
  `${N}님, 국가건강검진 받으셨나요? 올해 대상자는 12월 31일까지 받으셔야 합니다. ${P} 드림`,
  `${N}님, 오래 앉아 계실 땐 1시간마다 일어나 목·어깨를 풀어 주세요. ${P} 드림`,
  `${N}님, 잠들기 1시간 전 휴대폰을 내려두면 숙면에 도움이 됩니다. 편안한 밤 되세요. ${P} 드림`,
  `${N}님, 짜게 드시는 습관은 혈압에 부담이 됩니다. 국물은 조금 덜 드셔 보세요. ${P} 드림`,
  `${N}님, 독감 예방접종 시기입니다. 어르신·어린이는 무료 접종 대상인지 확인해 보세요. ${P} 드림`,
  `${N}님, 손 씻기는 비누로 30초 이상이 좋습니다. 감기 예방의 첫걸음입니다. ${P} 드림`,
  `${N}님, 허리 건강엔 바른 자세가 기본입니다. 무거운 물건은 무릎을 굽혀 들어 올리세요. ${P} 드림`,
  `${N}님, 눈이 피로할 땐 20분마다 20초씩 먼 곳을 바라보면 좋습니다. ${P} 드림`,
  `${N}님, 아침 식사는 하루 에너지의 시작입니다. 간단하게라도 챙겨 드세요. ${P} 드림`,
  `${N}님, 스트레칭 5분이 몸을 한결 가볍게 해 줍니다. 오늘 하루도 힘내세요. ${P} 드림`,
  `${N}님, 치아 건강을 위해 1년에 한두 번 스케일링 받으세요. 만 19세 이상은 연 1회 건강보험이 적용됩니다. ${P} 드림`,
  `${N}님, 겨울철엔 실내 습도 40~60%를 맞추면 감기 예방에 좋습니다. ${P} 드림`,
  `${N}님, 무리한 다이어트보다 꾸준한 생활 습관이 건강의 비결입니다. 응원합니다. ${P} 드림`]},
 {k:"life",t:"생활 정보",c:"#7048E8",m:[
  `${N}님, 겨울철 차량 배터리는 추위에 약합니다. 오래 세워 두셨다면 시동 한 번 걸어 주세요. ${P} 드림`,
  `${N}님, 장거리 운전 전 타이어 공기압·와이퍼·워셔액을 한 번 점검해 보세요. ${P} 드림`,
  `${N}님, 멀티탭 하나에 전기 제품을 많이 꽂으면 화재 위험이 있습니다. 나눠서 써 주세요. ${P} 드림`,
  `${N}님, 집에 소화기 있으신가요? 압력계 바늘이 초록색에 있는지 확인해 보세요. ${P} 드림`,
  `${N}님, 모르는 번호로 온 링크는 누르지 마세요. 택배·청첩장 사칭 문자가 많습니다. ${P} 드림`,
  `${N}님, 보이스피싱 조심하세요. 금융회사·수사기관은 전화로 돈을 보내라고 하지 않습니다. ${P} 드림`,
  `${N}님, 연말정산 준비 시기입니다. 홈택스 간소화 서비스는 보통 1월 중순에 열립니다. ${P} 드림`,
  `${N}님, 가스레인지 사용 후 중간밸브까지 잠그는 습관이 화재를 막습니다. ${P} 드림`,
  `${N}님, 겨울철 수도 동파를 막으려면 외출 시 수도꼭지를 조금 틀어 두세요. ${P} 드림`,
  `${N}님, 어린이 보호구역에선 시속 30km 이하로 다녀 주세요. 아이들 안전이 먼저입니다. ${P} 드림`,
  `${N}님, 졸음운전은 음주운전만큼 위험합니다. 2시간마다 쉬어 가세요. ${P} 드림`,
  `${N}님, 전기장판은 접어서 보관하면 열선이 상할 수 있습니다. 말아서 보관하세요. ${P} 드림`]},
 {k:"ins",t:"보험 상식",c:"#0E7A5F",m:[
  `${N}님, 보험금은 사고가 난 날부터 3년이 지나면 청구할 수 없습니다(상법 제662조). 지난 병원비 중 청구 안 하신 게 있으면 말씀 주세요. ${P} 드림`,
  `${N}님, 실손보험은 여러 개 가입해도 실제 낸 병원비 안에서 나눠서 보상됩니다. 중복 가입인지 궁금하시면 확인해 드릴게요. ${P} 드림`,
  `${N}님, 이사하시거나 연락처가 바뀌면 보험사에도 꼭 알려 주세요. 중요한 안내를 못 받으실 수 있습니다. ${P} 드림`,
  `${N}님, 보장성 보험료는 연말정산 때 연 100만원까지 12% 세액공제됩니다(소득세법 제59조의4). ${P} 드림`,
  `${N}님, 병원 진료 후 영수증과 진료비 세부내역서를 챙겨 두시면 청구가 쉽습니다. 사진만 보내 주셔도 도와드릴게요. ${P} 드림`,
  `${N}님, 보험을 해지하면 낸 보험료보다 돌려받는 돈이 적거나 없을 수 있습니다. 해지 전에 꼭 한 번 상의해 주세요. ${P} 드림`,
  `${N}님, 일상생활배상책임 보장이 있으면 실수로 남의 물건을 망가뜨리거나 다치게 했을 때 도움이 될 수 있습니다. 가입 여부 확인해 드릴게요. ${P} 드림`,
  `${N}님, 자동차보험은 만기일을 넘기면 무보험 상태가 됩니다. 만기 전에 미리 알려 드릴게요. ${P} 드림`,
  `${N}님, 보험료를 못 내 계약이 해지됐어도 약관에서 정한 기간 안에는 되살리기(부활)를 신청할 수 있습니다. ${P} 드림`,
  `${N}님, 교통사고가 나면 먼저 다친 사람을 살피고, 사진을 여러 장 찍어 두신 뒤 보험사에 접수하세요. 저에게도 연락 주세요. ${P} 드림`,
  `${N}님, 보험금 청구는 제가 서류만 받아 대신 접수해 드립니다. 병원 다녀오시면 편하게 연락 주세요. ${P} 드림`,
  `${N}님, 가입하신 보험 내용이 궁금하시면 언제든 정리해서 보내 드리겠습니다. ${P} 드림`]},
 {k:"thanks",t:"감사·응원",c:"#C2255C",m:[
  `${N}님, 늘 믿고 맡겨 주셔서 감사합니다. 필요하실 때 언제든 편하게 연락 주세요. ${P} 드림`,
  `${N}님, 월요일 아침입니다. 이번 한 주도 좋은 일만 가득하시길 바랍니다. ${P} 드림`,
  `${N}님, 금요일입니다. 한 주 수고 많으셨고 편안한 주말 보내세요. ${P} 드림`,
  `${N}님, 오늘 하루도 고생 많으셨습니다. 따뜻한 저녁 드시고 푹 쉬세요. ${P} 드림`,
  `${N}님, 소개해 주신 덕분에 좋은 인연이 생겼습니다. 진심으로 감사드립니다. ${P} 드림`,
  `${N}님, 힘든 일이 있으시면 혼자 고민하지 마시고 말씀 주세요. 제가 도울 수 있는 건 함께하겠습니다. ${P} 드림`,
  `${N}님, 새 달이 시작됐습니다. 이번 달도 건강하고 행복하시길 바랍니다. ${P} 드림`,
  `${N}님, 오랜만에 안부 전합니다. 별일 없으시죠? 늘 건강하세요. ${P} 드림`]}];
const MP={cat:LIB[0].k};
function libOpen(){ pop({kind:"ask",title:"안부·상식 글 고르기",btns:[{t:"닫기"}]}); const w=$("#cs-pop .cp-box"); if(!w) return; w.classList.add("mp-wide"); libDraw(); }
function libDraw(){ const w=$("#cs-pop .cp-box"); if(!w) return; let b=w.querySelector(".mp-lib"); if(!b){ b=document.createElement("div"); b.className="mp-lib"; w.insertBefore(b,w.querySelector(".cp-btns")); }
  const C=LIB.find(x=>x.k===MP.cat)||LIB[0];
  b.innerHTML=`<div class="mp-cats">${LIB.map(x=>`<button type="button" data-mpcat="${x.k}" class="${x.k===C.k?"on":""}" style="--c:${x.c}">${x.t} <small>${x.m.length}</small></button>`).join("")}</div>
   <p class="note" style="margin:4px 0 6px">누르면 문자 칸에 들어갑니다 · #{이름}·#{설계사}는 보낼 때 자동으로 바뀝니다 · 상품 권유가 없는 안부·정보 글입니다</p>
   <div class="mp-list">${C.m.map((t,i)=>`<div class="mp-it"><button type="button" data-mppick="${C.k}:${i}">${esc(t)}</button><button type="button" class="mp-cp" data-mpcopy="${C.k}:${i}" title="글 복사">복사</button></div>`).join("")}</div>`; }
function putText(t){ const ta=$("#mk-txt"); if(!ta) return; ta.value=t; ta.dispatchEvent(new Event("input",{bubbles:true})); }

/* ---------- ② 광고 문자 ---------- */
const AD={on:false};
const SOL080="080-500-4233"; /* 솔라피 공용 무료 수신거부 번호 — 거부 시 최근 14일 안에 그 고객에게 쓴 발신번호가 자동 차단 (solapi.com/guides/sms-ad-guide) */
const kst=()=>new Date(Date.now()+9*3600e3); // 한국 시각
const today=()=>kst().toISOString().slice(0,10);
const d8=v=>{ const s=dg(v); return s.length===8?`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6)}`:String(v||""); };
function set(){ if(!ME.adSet) ME.adSet={org:"",no:"",from:"",to:"",who:"",tel:"",rej:"",ok:false}; const s=ME.adSet;
  if(!s.who) s.who=[ME.company,ME.branch,ME.name].filter(Boolean).join(" "); if(!s.tel) s.tel=ME.phone||""; if(!s.rej) s.rej=SOL080; return s; }
function adLine(s){ return `${s.org?s.org+" ":""}심의필 제${s.no}호(${s.from.replace(/-/g,".")}~${s.to.replace(/-/g,".")})`; }
function wrap(t){ const s=set(); if(!AD.on||!t) return t; t=String(t).replace(/^\(광고\)\s*/,"");
  return `(광고)${t}\n\n${adLine(s)}\n보내는 사람: ${s.who}${s.tel?" "+s.tel:""}\n무료 수신거부: ${s.rej}`; }
function adProblems(){ const s=set(), p=[];
  if(!s.no.trim()) p.push("심의필 번호를 넣으세요.");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s.from)||!/^\d{4}-\d{2}-\d{2}$/.test(s.to)) p.push("심의 유효기간(시작·끝)을 8자리로 넣으세요. 예: 20261201");
  else if(s.to<today()) p.push(`심의 유효기간이 ${s.to}에 끝났습니다. 새로 심의 받은 문구로 보내세요.`);
  else if(s.from>today()) p.push(`심의 유효기간이 ${s.from}부터입니다.`);
  if(!s.who.trim()) p.push("보내는 사람(소속·이름)을 넣으세요.");
  if(!s.rej.trim()) p.push("무료 수신거부 번호를 넣으세요.");
  if(!s.ok) p.push("'심의 받은 문구 그대로입니다'에 체크하세요.");
  return p; }
function nightAt(dt){ const h=new Date(+dt+9*3600e3).getUTCHours(); return h>=21||h<8; }
/* 문자 글에 광고 표시·심의필·수신거부를 붙여서 내보냄 (보내기·카톡·복사 모두) */
["mkSendText","mkOut"].forEach(fn=>{ const o=window[fn]; if(typeof o!=="function") return; window[fn]=function(){ return wrap(o.apply(this,arguments)); }; });
function adPanel(){ const s=set(), p=AD.on?adProblems():[];
  return `<div class="mp-ad${AD.on?" on":""}">
   <label class="mp-adsw"><input type="checkbox" data-mpad="1" ${AD.on?"checked":""}> <b>📢 광고 문자로 보내기</b> <span class="note">상품·보장·보험료가 들어가면 광고입니다 → 심의 받은 문구만</span></label>
   ${AD.on?`<div class="mp-adf">
     <div class="mp-g2"><div class="field"><label>심의 기관 <small class="note">예: 손해보험협회 / OO화재 준법감시인</small></label><input data-mps="org" value="${esc(s.org)}" autocomplete="off"></div>
       <div class="field"><label class="mp-req">심의필 번호</label><input data-mps="no" value="${esc(s.no)}" placeholder="예: 2026-1234" autocomplete="off"></div></div>
     <div class="mp-g2"><div class="field"><label class="mp-req">유효기간 시작</label><input data-mps="from" value="${esc(s.from)}" placeholder="20261201" inputmode="numeric" maxlength="10" autocomplete="off"></div>
       <div class="field"><label class="mp-req">유효기간 끝</label><input data-mps="to" value="${esc(s.to)}" placeholder="20271130" inputmode="numeric" maxlength="10" autocomplete="off"></div></div>
     <div class="mp-g2"><div class="field"><label class="mp-req">보내는 사람 (소속·이름)</label><input data-mps="who" value="${esc(s.who)}" autocomplete="off"></div>
       <div class="field"><label>연락처</label><input data-mps="tel" value="${esc(s.tel)}" autocomplete="off"></div></div>
     <div class="field"><label class="mp-req">무료 수신거부 번호 <small class="note">기본: 솔라피 무료 080 (고객이 걸면 내 발신번호가 자동 차단)</small></label><div class="row" style="gap:6px"><input data-mps="rej" value="${esc(s.rej)}" placeholder="${SOL080}" autocomplete="off" style="flex:1">${s.rej!==SOL080?`<button type="button" class="btn sm" data-mp080="1">솔라피 080 쓰기</button>`:""}</div></div>
     <label class="mp-chk"><input type="checkbox" data-mpok="1" ${s.ok?"checked":""}> 문자 칸의 글은 <b>심의 받은 문구 그대로</b>입니다 (고치면 다시 심의 대상)</label>
     <div class="mp-ab"><button type="button" class="btn sm" data-mpsave="1">💾 이 광고 보관함에 저장</button>${(ME.adLib||[]).length?`<button type="button" class="btn sm" data-mplib="1">📂 내 광고 보관함 (${ME.adLib.length})</button>`:""}</div>
     <p class="note" style="margin:0">보낼 때 자동으로: 맨 앞 <b>(광고)</b> · 끝에 심의필 · 보내는 사람 · 무료 수신거부 · <b>광고 수신 동의 고객만</b> · 밤 9시~아침 8시 발송 불가</p>
     ${p.length?`<div class="mp-warn">${p.map(x=>"⚠ "+esc(x)).join("<br>")}</div>`:`<div class="mp-okm">✓ 광고 표기 준비 완료 · ${esc(adLine(s))}</div>`}
   </div>`:""}</div>`; }
function libAds(){ const L=ME.adLib||[];
  pop({kind:"ask",title:"내 광고 보관함",sub:L.length?"누르면 문자 칸·심의 정보가 함께 채워집니다":"저장한 광고가 없습니다",btns:[{t:"닫기"}]});
  const w=$("#cs-pop .cp-box"); if(!w) return; w.classList.add("mp-wide"); const b=document.createElement("div"); b.className="mp-list"; w.insertBefore(b,w.querySelector(".cp-btns"));
  b.innerHTML=L.map((a,i)=>{ const exp=a.set.to<today(); return `<div class="mp-adi${exp?" exp":""}"><button type="button" data-mpuse="${i}"><b>${esc(a.name)}</b><span>${esc(adLine(a.set))}${exp?" · 기간 끝남":""}</span><em>${esc(a.text.slice(0,80))}${a.text.length>80?"…":""}</em></button><button type="button" class="mp-del" data-mpdel="${i}">삭제</button></div>`; }).join(""); }

/* ---------- ③ 첫 7일 ---------- */
const D7=[
 {t:"보유고객 전체에 감사 인사",who:"관리",cat:"thanks",i:0,tip:"받는 고객에서 [보유고객] → 감사 글"},
 {t:"오늘 날씨에 맞춘 안부",who:"all",cat:"weather",i:9,tip:"오늘 날씨 상황 글 하나 골라 보내기"},
 {t:"보험금 청구 3년 안내",who:"관리",cat:"ins",i:0,tip:"지난 병원비 청구를 떠올리게 하는 정보 글"},
 {t:"생일 자동 문자 켜기",who:"",cat:"",auto:true,tip:"[⚙ 솔라피 설정] › 자동 발송에서 생일·명절·월초를 켜 두면 알아서 나갑니다"},
 {t:"건강 정보 한 통",who:"all",cat:"health",i:0,tip:"가볍고 쓸모 있는 건강 글"},
 {t:"가망고객에게 안부",who:"가망",cat:"thanks",i:7,tip:"오래 연락 못 한 가망고객에게 부담 없는 안부"},
 {t:"(심의 받았으면) 광고 문자",who:"mkt",cat:"",ad:true,tip:"광고 수신 동의 고객에게만 · 심의 받은 문구로"}];
function d7Panel(){ const M=ME.msg7||{}, n=D7.filter((_,i)=>M[i]).length;
  return `<details class="mp-7" ${n<7?"":""}><summary>🗓 처음 7일, 이렇게 보내 보세요 <b>${n}/7</b></summary><ol>${D7.map((d,i)=>`<li class="${M[i]?"done":""}"><label><input type="checkbox" data-mp7="${i}" ${M[i]?"checked":""}> <b>${i+1}일째</b> ${esc(d.t)}</label><span class="note">${esc(d.tip)}</span>${d.cat?`<button type="button" class="btn sm" data-mp7go="${i}">글 넣기</button>`:d.ad?`<button type="button" class="btn sm" data-mp7ad="1">광고 켜기</button>`:`<button type="button" class="btn sm" data-mfset="1">설정 열기</button>`}</li>`).join("")}</ol></details>`; }

/* ---------- 화면에 붙이기 ---------- */
function bar(){ return `<div class="mp-bar" id="mp-bar"><div class="mp-btns"><button type="button" class="btn mp-lb" data-mplibopen="1">📚 안부·상식 글 고르기</button></div>${adPanel()}${d7Panel()}</div>`; }
function mount(){ const ta=$("#mk-txt"); if(!ta||!ta.closest(".cs-box")) return; const cur=$("#mp-bar"); if(cur&&cur.nextElementSibling===ta) return; if(cur) cur.remove(); ta.insertAdjacentHTML("beforebegin",bar()); }
function redraw(){ const b=$("#mp-bar"); if(b){ b.outerHTML=bar(); } }
new MutationObserver(()=>mount()).observe(document.body,{childList:true,subtree:true});

document.addEventListener("input",e=>{ const t=e.target; if(!t.dataset) return;
  if(t.dataset.mps){ const s=set(), k=t.dataset.mps; let v=t.value; if(k==="from"||k==="to"){ const x=dg(v); if(x.length===8){ v=d8(x); t.value=v; } } s[k]=v.trim(); save(); const w=$("#mp-bar .mp-warn,#mp-bar .mp-okm"); if(w){ const p=adProblems(); w.className=p.length?"mp-warn":"mp-okm"; w.innerHTML=p.length?p.map(x=>"⚠ "+esc(x)).join("<br>"):"✓ 광고 표기 준비 완료 · "+esc(adLine(s)); }
    const ta=$("#mk-txt"); if(ta) ta.dispatchEvent(new Event("input",{bubbles:true})); } });
document.addEventListener("change",e=>{ const t=e.target; if(!t.dataset) return;
  if(t.dataset.mpad){ AD.on=t.checked; redraw(); const ta=$("#mk-txt"); if(ta) ta.dispatchEvent(new Event("input",{bubbles:true})); if(AD.on) pop({kind:"ok",title:"광고 문자로 바꿨습니다",sub:"심의필 번호·유효기간·수신거부 방법을 넣어야 보낼 수 있습니다.\n광고 수신 동의 고객에게만 나갑니다.",btns:[{t:"확인",primary:true}]}); }
  if(t.dataset.mpok){ set().ok=t.checked; save(); redraw(); }
  if(t.dataset.mp7!=null){ ME.msg7=ME.msg7||{}; ME.msg7[t.dataset.mp7]=t.checked; save(); redraw(); const d=$("#mp-bar .mp-7"); if(d) d.open=true; } });
document.addEventListener("click",e=>{ const t=e.target; if(!t.closest) return;
  if(t.closest("[data-mplibopen]")){ libOpen(); return; }
  const c=t.closest("[data-mpcat]"); if(c){ MP.cat=c.dataset.mpcat; libDraw(); return; }
  const cp=t.closest("[data-mpcopy]"); if(cp){ const [k,i]=cp.dataset.mpcopy.split(":"), C=LIB.find(x=>x.k===k); const nm=(typeof ME!=="undefined"&&ME.name)||"담당 설계사";
    const txt=C.m[+i].replace(/#\{이름\}님, /g,"").replace(/#\{설계사\}/g,nm);
    (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{ cp.textContent="복사됨 ✓"; setTimeout(()=>{ cp.textContent="복사"; },1200); }).catch(()=>{}); return; }
  const pk=t.closest("[data-mppick]"); if(pk){ const [k,i]=pk.dataset.mppick.split(":"), C=LIB.find(x=>x.k===k); putText(C.m[+i]); pop({kind:"ok",title:"문자 칸에 넣었습니다",sub:"받는 고객을 고르고 [문자 보내기]를 누르세요. 글은 고쳐 써도 됩니다.",btns:[{t:"확인",primary:true}]}); return; }
  if(t.closest("[data-mpsave]")){ const ta=$("#mk-txt"), txt=ta?ta.value.trim():""; const p=adProblems();
    if(!txt){ pop({kind:"warn",title:"문자 칸에 심의 받은 문구를 먼저 넣으세요",btns:[{t:"확인",primary:true}]}); return; }
    if(p.length){ pop({kind:"warn",title:"심의 정보가 덜 채워졌습니다",sub:p.join("\n"),btns:[{t:"확인",primary:true}]}); return; }
    const name=prompt("광고 이름 (예: 12월 운전자보험 안내)", (txt.split("\n")[0]||"").slice(0,20)); if(name==null) return;
    (ME.adLib=ME.adLib||[]).unshift({name:name.trim()||"광고",text:txt.replace(/^\(광고\)\s*/,""),set:{...set()},at:today()}); save(); redraw();
    pop({kind:"ok",title:"광고 보관함에 저장했습니다",btns:[{t:"확인",primary:true}]}); return; }
  if(t.closest("[data-mplib]")){ libAds(); return; }
  const u=t.closest("[data-mpuse]"); if(u){ const a=ME.adLib[+u.dataset.mpuse]; ME.adSet={...a.set}; AD.on=true; putText(a.text); save(); redraw();
    pop({kind:a.set.to<today()?"warn":"ok",title:a.set.to<today()?"심의 기간이 끝난 광고입니다":"광고를 불러왔습니다",sub:a.set.to<today()?"이 문구로는 보낼 수 없습니다. 새로 심의 받으세요.":adLine(a.set),btns:[{t:"확인",primary:true}]}); return; }
  const dl=t.closest("[data-mpdel]"); if(dl){ const i=+dl.dataset.mpdel; if(!confirm(`'${ME.adLib[i].name}' 광고를 보관함에서 지울까요?`)) return; ME.adLib.splice(i,1); save(); redraw(); pop({kind:"ok",title:"지웠습니다",btns:[{t:"확인",primary:true}]}); return; }
  const g7=t.closest("[data-mp7go]"); if(g7){ const d=D7[+g7.dataset.mp7go], C=LIB.find(x=>x.k===d.cat); putText(C.m[d.i]); if(AD.on){ AD.on=false; redraw(); }
    pop({kind:"ok",title:`${+g7.dataset.mp7go+1}일째 글을 넣었습니다`,sub:`받는 고객: ${d.who==="관리"?"보유고객":d.who==="가망"?"가망고객":"전체"} 버튼으로 고르세요.\n보낸 뒤 체크해 두면 다음 날 할 일을 알 수 있습니다.`,btns:[{t:"확인",primary:true}]}); return; }
  if(t.closest("[data-mp7ad]")){ AD.on=true; redraw(); return; }
  if(t.closest("[data-mp080]")){ set().rej=SOL080; save(); redraw(); const ta=$("#mk-txt"); if(ta) ta.dispatchEvent(new Event("input",{bubbles:true})); return; }
}, false);

/* 광고 문자는 보잇(솔라피)으로만 — 카톡·복사로 내 휴대폰에서 보내면 080 거부가 적용되지 않음 */
document.addEventListener("click",e=>{ if(!AD.on) return; const f=e.target.closest&&e.target.closest(".mk-free button,.mk-free a"); if(!f) return;
  e.stopImmediatePropagation(); e.preventDefault(); pop({kind:"warn",title:"광고 문자는 [문자 보내기]로만 보낼 수 있습니다",sub:"카톡·복사로 내 휴대폰에서 보내면 080 수신거부가 적용되지 않습니다.\n안부 글로 보내려면 [광고 문자로 보내기] 체크를 끄세요.",btns:[{t:"확인",primary:true}]}); },true);

/* 보내기 버튼 앞에서 광고 조건 점검 (capture: cardsend 발송보다 먼저) */
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest('[data-cssend="sms"]'); if(!b||!AD.on) return;
  const p=adProblems(); if(p.length){ e.stopImmediatePropagation(); e.preventDefault(); pop({kind:"warn",title:"광고 문자를 보낼 수 없습니다",sub:p.join("\n"),btns:[{t:"확인",primary:true}]}); return; }
  const when=(document.querySelector('[name="cs-when-sms"]:checked')||{}).value, atv=(document.getElementById("cs-at-sms")||{}).value;
  const at=when==="at"&&atv?new Date(atv):new Date(); if(nightAt(at)){ e.stopImmediatePropagation(); e.preventDefault(); pop({kind:"warn",title:"밤 9시~아침 8시에는 광고 문자를 보낼 수 없습니다",sub:"정보통신망법 제50조 — 이 시간대는 별도 동의가 필요합니다.\n아침 8시 이후로 예약해 보내세요.",btns:[{t:"확인",primary:true}]}); return; }
  const SEL=window.MF_SEL; if(!SEL||typeof CUSTOMERS==="undefined") return;
  const no=[...SEL].map(id=>CUSTOMERS.find(c=>c.id===id)).filter(c=>c&&!c.mkt);
  if(no.length){ e.stopImmediatePropagation(); e.preventDefault();
    pop({kind:"warn",title:`광고 수신 미동의 ${no.length}명이 들어 있습니다`,sub:`광고 문자는 동의한 고객에게만 보낼 수 있습니다.\n${no.slice(0,5).map(c=>c.name).join(", ")}${no.length>5?` 외 ${no.length-5}명`:""}`,
      btns:[{t:"취소"},{t:`${no.length}명 빼고 계속`,primary:true,act:()=>{ no.forEach(c=>SEL.delete(c.id)); setTimeout(()=>{ const nb=document.querySelector('[data-cssend="sms"]'); if(!SEL.size){ pop({kind:"warn",title:"보낼 고객이 남지 않았습니다",btns:[{t:"확인",primary:true}]}); return; } if(nb) nb.click(); },50); }}]}); } }, true);

const css=document.createElement("style"); css.textContent=`
.mp-bar{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}.mp-btns{display:flex;gap:8px;flex-wrap:wrap}.mp-lb{border:2px solid #0E7A5F;color:#0E7A5F;font-weight:800;background:#F0FAF5}
.mp-ad{border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;background:#fff}.mp-ad.on{border:2px solid #E8590C;background:#FFF6EF}
.mp-adsw{display:flex;align-items:center;gap:8px;flex-wrap:wrap;cursor:pointer}.mp-adsw b{color:#C2410C}
.mp-adf{display:flex;flex-direction:column;gap:6px;margin-top:8px}.mp-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mp-adf input{width:100%;box-sizing:border-box}
.mp-req::after{content:" *";color:#E03131}.mp-chk{display:flex;gap:6px;align-items:center;font-size:13.5px;background:#FFF3BF;border-radius:8px;padding:6px 8px}
.mp-ab{display:flex;gap:6px;flex-wrap:wrap}.mp-warn{background:#FFE3E3;color:#A51111;border-radius:8px;padding:7px 9px;font-size:13px;line-height:1.6}.mp-okm{background:#D3F9D8;color:#1B5E20;border-radius:8px;padding:7px 9px;font-size:13px;font-weight:700}
.mp-7{border:1.5px solid #B7E1CF;border-radius:12px;padding:6px 10px;background:#F7FCFA}.mp-7 summary{cursor:pointer;font-weight:800;color:#0E5A46}.mp-7 ol{margin:6px 0 2px;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.mp-7 li{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;background:#fff;border-radius:8px;padding:6px 8px}.mp-7 li .note{grid-column:1;font-size:12px;margin:0}.mp-7 li .btn{grid-row:1/3;grid-column:2}.mp-7 li.done{opacity:.55}.mp-7 li.done label{text-decoration:line-through}
#cs-pop .cp-box.mp-wide{max-width:760px;width:96vw;text-align:left}.mp-cats{display:flex;gap:6px;flex-wrap:wrap}.mp-cats button{border:1.5px solid var(--c);color:var(--c);background:#fff;border-radius:99px;padding:5px 12px;font:inherit;font-weight:800;cursor:pointer}.mp-cats button.on{background:var(--c);color:#fff}.mp-cats small{font-weight:500;opacity:.8}
.mp-list{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:52vh;overflow:auto;padding:2px}.mp-it{display:flex;gap:4px}.mp-it>button:first-child{flex:1}.mp-cp{border:1px solid #9FD5BF;background:#F0FAF5;color:#0E7A5F;border-radius:8px;padding:0 10px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
.mp-it>button:first-child,.mp-list>button{text-align:left;border:1px solid var(--line);background:#fff;border-radius:10px;padding:9px 10px;font:inherit;font-size:13.5px;line-height:1.55;cursor:pointer}.mp-list>button:hover{border-color:#0E7A5F;background:#F0FAF5}
.mp-adi{display:flex;gap:6px;grid-column:1/-1}.mp-adi>button:first-child{flex:1;display:flex;flex-direction:column;gap:2px;text-align:left;border:1px solid var(--line);background:#fff;border-radius:10px;padding:8px 10px;font:inherit;cursor:pointer}.mp-adi span{font-size:12px;color:var(--muted)}.mp-adi em{font-style:normal;font-size:13px}.mp-adi.exp{opacity:.55}.mp-del{border:1px solid #FFC9C9;background:#fff;color:#C92A2A;border-radius:8px;padding:0 10px;font:inherit;cursor:pointer}
@media(max-width:760px){.mp-g2,.mp-list{grid-template-columns:1fr}}`; document.head.appendChild(css);
})();
