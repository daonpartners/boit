/* 보잇 · AI 비서 '보잇' (2026-11-25 대표 지시)
   - 화면 오른쪽 아래 버튼 → 질문 창. 그로우 AI 보험비서와 같은 서버(n8n daon-ai-v2: 약관 저장소 + 판매·참고자료)
   - 보내기 전에 주민번호·전화·이메일·고객 이름(○○님/고객) 자동 삭제
   - 답의 **굵게**·==형광펜== 표시만 살리고 나머지는 글자 그대로 (HTML 실행 안 함) */
(function(){
"use strict";
const API="https://daonpartners.app.n8n.cloud/webhook/daon-ai-v2";
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const SURN="김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예봉경봉사부황보";
function mask(s){ s=String(s||"");
  s=s.replace(/\d{6}\s*-?\s*[1-8]\d{6}/g,"[주민번호 삭제]").replace(/01[016789][\s-]?\d{3,4}[\s-]?\d{4}/g,"[연락처 삭제]").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,"[이메일 삭제]");
  try{ s=s.replace(new RegExp("(?<![가-힣])(?!고객|어머|아버|설계|보험|담당|사장)(["+SURN+"][가-힣]{1,2})(?=\\s?(고객님|고객|님|씨|어머님|아버님))","g"),"[이름 삭제]"); }catch(e){}
  return s; }
const H=[]; let busy=false;
function fmt(t){ return esc(String(t||"")).replace(/\*\*([^*\n]{1,200})\*\*/g,"<b>$1</b>").replace(/==([^=\n]{1,80})==/g,"<mark>$1</mark>").replace(/\n/g,"<br>"); }
function add(role,html){ const b=$("#bt-body"); const d=document.createElement("div"); d.className="bt-m "+role; d.innerHTML=html; b.appendChild(d); b.scrollTop=b.scrollHeight; return d; }
const EX=["오늘 날씨에 맞는 점심 메뉴 추천해줘","교통사고처리지원금 6주 미만 보장하는 회사 알려줘","4세대 실손 도수치료 자기부담금은?","정육점은 일반보험 설계할 때 어떤 업종으로 봐야 해?","화재보험 급배수 누출 특약 보장개시일"];
function hello(){ $("#bt-body").innerHTML=`<div class="bt-hi"><b>안녕하세요, AI 보잇비서입니다.</b><span>보험 질문은 등록된 약관·자료를 근거로, 그 밖의 궁금한 것도 편하게 물어보세요.</span><div class="bt-ex">${EX.map(q=>`<button type="button" data-btq="${esc(q)}">${esc(q)}</button>`).join("")}</div><small>고객 이름·연락처·주민번호는 자동으로 지우고 보냅니다. 답은 참고용이며, 최종 판단은 약관·원수사 확인이 기준입니다.</small></div>`; }
function open(){ $("#bt-box").hidden=false; left(); $("#bt-fab").classList.add("on"); { const r=$("#bt-rail"); if(r) r.classList.add("on"); } if(!$("#bt-body").children.length) hello(); setTimeout(()=>{ const i=$("#bt-in"); if(i) i.focus(); },30); }
function close(){ $("#bt-box").hidden=true; $("#bt-fab").classList.remove("on"); { const r=$("#bt-rail"); if(r) r.classList.remove("on"); } }
/* 하루 3회 (2026-11-25 대표 지시) — 이 기기·계정 기준, 자정에 초기화 */
/* 2026-12-01 대표 결정: 결제 전 무료회원은 월 3회 (이번 달 기준) */
/* 2026-12-03 대표 결정: 체험회원(가입 후 7일) 체험 기간 통틀어 2회 · 무료회원(결제 전) 월 2회 · 이용권·관리자·테스터 제한 없음
   횟수는 계정에 저장(ME.botUse → 클라우드)하고 이 기기 기록과 큰 쪽을 씀 */
/* 2026-12-04 대표 결정: 12.11부터 무료회원 월 3회 · 베타(~12.10)는 1인당 2회 */
const MAX_T=2, MAX_F=3;
const isFree=()=>window.BOIT_LOCKED===true&&!(typeof ME!=="undefined"&&ME.demo);
const isTrial=()=>{ const a=window.BOIT_ACCESS; return !!(a&&a.trial&&!a.paid&&!a.admin&&!a.tester)&&!(typeof ME!=="undefined"&&ME.demo); };
const limited=()=>isFree()||isTrial();
/* 2026-12-04: 베타 서비스(~12.10) 기간은 1인당 통틀어 2회 */
const maxN=()=>isTrial()?MAX_T:MAX_F;
const isBeta=()=>isTrial()&&!!(window.BOIT_ACCESS&&window.BOIT_ACCESS.beta);
const ukey=()=>isBeta()?"beta":isTrial()?"trial":"m"+new Date(Date.now()+9*3600e3).toISOString().slice(0,7);
const dkey=()=>"boit_bot_"+((typeof CLOUD!=="undefined"&&CLOUD&&CLOUD.user&&CLOUD.user.id)||"me")+"_"+ukey();
const usedToday=()=>{ let a=0,b=0; try{ a=+localStorage.getItem(dkey())||0; }catch(e){} try{ b=+((ME.botUse||{})[ukey()])||0; }catch(e){} return Math.max(a,b); };
const useOne=()=>{ const n=usedToday()+1; try{ localStorage.setItem(dkey(),n); }catch(e){} try{ ME.botUse=ME.botUse||{}; ME.botUse[ukey()]=n; if(typeof cloudSave==="function") cloudSave(); }catch(e){} };
if(typeof cloudSnap==="function"){ const _cs=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=_cs.apply(this,arguments); if(s&&s.me&&typeof ME!=="undefined") s.me.botUse=ME.botUse||{}; return s; }; }
/* 관리자(boit_admin)는 횟수 제한 없음 (2026-11-26 대표 지시) */
const isAdm=()=>!!(window.BOIT_ACCESS&&window.BOIT_ACCESS.admin);
/* 2026-12-03 대표 지시: 관리자·유료회원(이용권)은 횟수 제한 없음, 무료회원만 월 3회 */
/* 2026-12-03 대표 지적: 로그인 안 한 첫 화면에서 아무나 질문 가능했던 문제 → 로그인 회원만 */
/* 서버가 로그인 회원인지 확인하도록 로그인 토큰을 함께 보냄 (2026-12-03) */
async function tokenOf(){ try{ const r=await CLOUD.sb.auth.getSession(); return (r&&r.data&&r.data.session&&r.data.session.access_token)||""; }catch(e){ return ""; } }
const authed=()=>typeof CLOUD!=="undefined"&&!!(CLOUD&&CLOUD.user);
function left(){ const el=document.getElementById("bt-left"); if(!authed()){ if(el) el.textContent="로그인 후 사용"; return 0; } if(isAdm()){ if(el) el.textContent="관리자 · 제한 없음"; return Infinity; }
  if(!limited()){ if(el) el.textContent="이용권 · 제한 없음"; return Infinity; }
  const n=Math.max(0,maxN()-usedToday()); if(el) el.textContent=(isBeta()?"베타 기간 ":isTrial()?"체험 기간 ":"무료회원 이번 달 ")+n+"/"+maxN()+"회 남음"; return n; }
/* 오늘 날씨 (2026-12-03 대표 지시): 날씨·음식·옷 관련 질문일 때만 Open-Meteo(무료·키 없음)에서 가져와 함께 보낸다. 위치는 브라우저 위치 허용 시 현재 위치, 아니면 충남 아산 */
const WX_ASK=/날씨|기온|춥|추워|더워|덥|비\s*와|비\s*오|눈\s*와|눈\s*오|우산|미세먼지|옷|점심|저녁|아침|메뉴|먹을|뭐\s*먹|외출|나들이|산책/;
const WMO={0:"맑음",1:"대체로 맑음",2:"구름 조금",3:"흐림",45:"안개",48:"안개",51:"약한 이슬비",53:"이슬비",55:"강한 이슬비",61:"약한 비",63:"비",65:"강한 비",66:"어는 비",67:"어는 비",71:"약한 눈",73:"눈",75:"많은 눈",77:"싸락눈",80:"소나기",81:"소나기",82:"강한 소나기",85:"눈발",86:"많은 눈발",95:"뇌우",96:"뇌우·우박",99:"뇌우·우박"};
function myPos(){ return new Promise(res=>{ if(!navigator.geolocation) return res(null); let done=false; const t=setTimeout(()=>{ if(!done){ done=true; res(null); } },4000);
  try{ navigator.geolocation.getCurrentPosition(p=>{ if(done) return; done=true; clearTimeout(t); res({lat:p.coords.latitude,lon:p.coords.longitude}); },()=>{ if(done) return; done=true; clearTimeout(t); res(null); },{timeout:4000,maximumAge:1800000}); }catch(e){ res(null); } }); }
async function weather(){ try{ const p=await myPos(), lat=p?p.lat:36.79, lon=p?p.lon:127.0, where=p?"현재 위치":"충남 아산";
  const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1`);
  const d=await r.json(), c=d.current||{}, y=d.daily||{};
  return `${where} · 지금 ${c.temperature_2m}℃(체감 ${c.apparent_temperature}℃) ${WMO[c.weather_code]||"날씨 코드 "+c.weather_code} · 오늘 최저 ${(y.temperature_2m_min||[])[0]}℃ 최고 ${(y.temperature_2m_max||[])[0]}℃ · 강수확률 ${(y.precipitation_probability_max||[])[0]}% · 바람 ${c.wind_speed_10m}km/h (Open-Meteo)`; }catch(e){ return ""; } }
async function ask(q0){ if(busy) return; const q=mask(q0).trim().slice(0,500); if(!q) return;
  if(!authed()){ add("b","AI 보잇비서는 <b>보잇 회원 전용</b>입니다. 로그인하거나 무료 회원가입 후 이용해 주세요."); return; }
  if(left()<=0){ add("b",(isBeta()?"베타 기간 AI 질문 1인당 ":isTrial()?"체험 기간 AI 질문 ":"무료회원 이번 달 AI 질문 ")+maxN()+"회를 모두 쓰셨습니다. 이용권을 결제하면 횟수 제한 없이 쓸 수 있습니다. <button class='btn sm' type='button' data-go='mypage' data-demo-ok>이용권 보기</button>"); return; }
  if(typeof ME!=="undefined"&&ME.demo){ add("b","둘러보기에서는 질문할 수 없습니다. 회원가입하면 7일 동안 무료로 쓸 수 있습니다."); return; }
  const hi=$("#bt-body .bt-hi"); if(hi) hi.remove();
  add("u",esc(q)); busy=true; $("#bt-in").disabled=true; $("#bt-send").disabled=true;
  const L=add("b wait","보잇이 답을 만드는 중… 0초"), t0=Date.now(), tk=setInterval(()=>{ L.textContent="보잇이 답을 만드는 중… "+Math.round((Date.now()-t0)/1000)+"초"; },1000);
  try{ const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:q,history:H.slice(-2),app:"boit",token:await tokenOf(),weather:WX_ASK.test(q)?await weather():""})}); const d=await r.json().catch(()=>({}));
    L.remove(); if(d.success&&d.answer){ if(limited()) useOne(); left(); H.push({q,a:String(d.answer).slice(0,1500)}); if(H.length>4) H.shift(); const M=add("b",fmt(d.answer)+'<div class="bt-ai">AI가 만든 답변입니다 · 약관 원문으로 확인하세요</div>'+(TTS?`<div class="bt-say"><button type="button" class="bt-tts" data-bttts>🔊 읽어주기</button></div>`:"")); M._raw=String(d.answer); }
    else add("b",esc(d.answer||d.error||"답을 가져오지 못했습니다. 잠시 후 다시 물어봐 주세요.")); }
  catch(e){ L.remove(); add("b","인터넷 연결 문제로 답을 가져오지 못했습니다."); }
  finally{ clearInterval(tk); busy=false; $("#bt-in").disabled=false; $("#bt-send").disabled=false; $("#bt-in").focus(); } }

/* 음성 (2026-11-27 대표 요청): 브라우저 내장 기능만 사용 — 말로 묻기(받아쓴 글자를 보고 고친 뒤 보내기) · 답 읽어주기. 비용·서버 없음 */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition, TTS=("speechSynthesis" in window)&&typeof SpeechSynthesisUtterance!=="undefined";
let REC=null, micWarned=false;
function micStop(){ try{ REC&&REC.stop(); }catch(e){} }
function micStart(){ if(!SR||busy) return; if(REC){ micStop(); return; }
  if(!micWarned){ micWarned=true; add("b","🎤 말소리는 글자로 바뀔 때 브라우저 회사(구글·애플 등) 서버를 거칩니다. <b>고객 이름·주민번호·연락처는 말하지 마세요.</b> 받아쓴 글자를 확인하고 [보내기]를 누르세요."); }
  const i=$("#bt-in"), base=i.value?i.value.trim()+" ":"", r=new SR(); REC=r; r.lang="ko-KR"; r.interimResults=true; r.continuous=false; r.maxAlternatives=1;
  const m=$("#bt-mic"); m.classList.add("on"); m.textContent="■"; m.title="멈추기"; i.placeholder="듣는 중… 말씀하세요";
  r.onresult=e=>{ let t=""; for(let k=0;k<e.results.length;k++) t+=e.results[k][0].transcript; i.value=base+t; };
  r.onerror=e=>{ if(e.error==="not-allowed"||e.error==="service-not-allowed") add("b","마이크 사용이 막혀 있습니다. 주소창 왼쪽 자물쇠 → 마이크 → 허용으로 바꾼 뒤 다시 눌러 주세요."); else if(e.error==="no-speech") add("b","소리가 들리지 않았습니다. 🎤를 다시 누르고 말해 주세요."); };
  r.onend=()=>{ REC=null; m.classList.remove("on"); m.textContent="🎤"; m.title="말로 묻기"; i.placeholder="🎤를 누르고 말하거나 적어 주세요"; i.focus(); };
  try{ r.start(); }catch(e){ r.onend(); } }
let SAY=null;
/* 읽어주기 (2026-12-03 대표 지시: 어색한 기계음·안내문까지 읽는 문제) — 답 본문만 읽음(근거 줄·※ 안내·'AI가 만든 답변' 제외), 문장 단위로 끊어 자연스럽게, 가장 자연스러운 한국어 목소리 우선 */
function koVoice(){ const V=speechSynthesis.getVoices().filter(v=>/^ko/i.test(v.lang)); const pri=[/Natural/i,/Online/i,/Google/i,/Yuna|유나/i,/SunHi|InJoon|선희|인준/i];
  for(const re of pri){ const v=V.find(v=>re.test(v.name)); if(v) return v; } return V[0]||null; }
if(TTS){ try{ speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices(); }catch(e){} }
function speakText(raw){ const N=["","첫째, ","둘째, ","셋째, "];
  let t=String(raw||"").split("\n").filter(l=>!/^\s*(보잇 답변|※)/.test(l)).join("\n")
    .replace(/[①②③]/g,m=>N["①②③".indexOf(m)+1]).replace(/\*\*|==|■|▶|└|#+/g,"").replace(/^\s*[-•·]\s*/gm,"")
    .replace(/(\d),(\d{3})/g,"$1$2").replace(/℃/g,"도").replace(/km\/h/g,"킬로미터").replace(/~/g," 에서 ").replace(/\s*\/\s*/g,", ").replace(/[()]/g,", ").replace(/[ \t]+/g," ").replace(/\s+,/g,",").replace(/,(\s*,)+/g,",");
  return t.split(/\n+|(?<=[.!?。]|다\.|요\.)\s+/).map(x=>x.replace(/^[,\s]+|[,\s]+$/g,"").trim()).filter(x=>x.length>1).slice(0,40); }
function say(btn){ if(!TTS) return; const was=SAY===btn; speechSynthesis.cancel(); document.querySelectorAll(".bt-tts").forEach(b=>b.textContent="🔊 읽어주기"); SAY=null; if(was) return;
  const m=btn.closest(".bt-m"), parts=speakText(m&&m._raw?m._raw:(m.innerText||"").replace(/AI가 만든 답변입니다.*$/m,"")); if(!parts.length) return;
  const v=koVoice(); SAY=btn; btn.textContent="■ 멈추기";
  parts.forEach((x,i)=>{ const u=new SpeechSynthesisUtterance(x); u.lang="ko-KR"; u.rate=1.0; u.pitch=1.0; if(v) u.voice=v;
    if(i===parts.length-1) u.onend=()=>{ if(SAY===btn){ btn.textContent="🔊 읽어주기"; SAY=null; } }; u.onerror=()=>{ if(SAY===btn){ btn.textContent="🔊 읽어주기"; SAY=null; } }; speechSynthesis.speak(u); }); }
const ROBOT=`<svg class="bt-rb" viewBox="0 0 40 40" aria-hidden="true"><line x1="20" y1="4" x2="20" y2="9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="4" r="2.6" fill="#FFD43B"/><rect x="6" y="9" width="28" height="23" rx="8" fill="#fff"/><rect x="2.5" y="16" width="4" height="9" rx="2" fill="#fff"/><rect x="33.5" y="16" width="4" height="9" rx="2" fill="#fff"/><rect x="10" y="14" width="20" height="11" rx="5.5" fill="#0B4F5C"/><circle cx="15.5" cy="19.5" r="2.4" fill="#5CF2C2"/><circle cx="24.5" cy="19.5" r="2.4" fill="#5CF2C2"/><path d="M15 28.2q5 2.8 10 0" fill="none" stroke="#FF4D6D" stroke-width="2" stroke-linecap="round"/><rect x="13" y="32" width="14" height="5" rx="2.5" fill="#fff" opacity=".85"/></svg>`;
function mount(){ if($("#bt-fab")) return;
  const w=document.createElement("div"); w.innerHTML=`<button type="button" id="bt-fab" aria-label="AI 보잇비서"><span class="bt-ic">${ROBOT}</span><b>AI 보잇비서</b></button>
  <section id="bt-box" hidden role="dialog" aria-label="AI 비서 보잇"><header><span class="bt-ic">${ROBOT}</span><div><b>AI 보잇비서</b><small>무엇이든 편하게 물어보세요 · <span id="bt-left">하루 3회</span></small></div><button type="button" id="bt-new" title="새 질문">새 질문</button><button type="button" id="bt-x" aria-label="닫기">✕</button></header>
  <div id="bt-body"></div><form id="bt-f">${SR?`<button type="button" id="bt-mic" title="말로 묻기" aria-label="말로 묻기">🎤</button>`:""}<textarea id="bt-in" rows="2" placeholder="${SR?"🎤를 누르고 말하거나 적어 주세요":"예: KB 운전자보험 변호사선임비용 경찰조사 단계도 되나요?"}"></textarea><button type="submit" id="bt-send" class="btn primary">보내기</button></form></section>`;
  document.body.append(...w.children);
  /* 2026-12-03 대표 지시: 왼쪽 메뉴바에 'AI 보잇비서'(로봇) — PC는 메뉴바 버튼, 모바일(860px 이하)은 오른쪽 아래 둥근 버튼 */
  const nav=document.querySelector(".rail #nav"); if(nav&&!$("#bt-rail")){ const b=document.createElement("button"); b.type="button"; b.id="bt-rail"; b.innerHTML=`<span class="bt-ic">${ROBOT}</span><span><b>AI 보잇비서</b><small>보험부터 일상까지 편하게</small></span>`; nav.parentNode.insertBefore(b,nav); } }
document.addEventListener("click",e=>{ const t=e.target;
  if(t.closest("#bt-fab")||t.closest("#bt-rail")){ $("#bt-box").hidden?open():close(); return; }
  if(t.closest("#bt-x")){ micStop(); if(TTS) speechSynthesis.cancel(); close(); return; }
  if(t.closest("#bt-mic")){ micStart(); return; }
  const sb=t.closest("[data-bttts]"); if(sb){ say(sb); return; }
  if(t.closest("#bt-new")){ H.length=0; hello(); return; }
  const x=t.closest("[data-btq]"); if(x){ ask(x.dataset.btq); return; } });
document.addEventListener("submit",e=>{ if(e.target.id!=="bt-f") return; e.preventDefault(); micStop(); const i=$("#bt-in"), v=i.value; i.value=""; ask(v); });
document.addEventListener("keydown",e=>{ if(e.target.id==="bt-in"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); $("#bt-f").requestSubmit(); } if(e.key==="Escape"&&$("#bt-box")&&!$("#bt-box").hidden) close(); });

const st=document.createElement("style"); st.textContent=`
#bt-fab{position:fixed;right:22px;bottom:22px;z-index:900;display:flex;align-items:center;gap:8px;border:0;border-radius:99px;padding:10px 16px 10px 10px;background:linear-gradient(135deg,#FF8A00,#FF4D6D 55%,#C13CFF);color:#fff;font:inherit;font-size:14px;cursor:pointer;box-shadow:0 6px 18px rgba(255,77,109,.4)}
#bt-fab:hover{filter:brightness(1.08)}#bt-fab.on{opacity:.85}
.bt-ic{width:34px;height:34px;border-radius:11px;background:rgba(255,255,255,.18);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex:none}.bt-rb{width:30px;height:30px;display:block}
#bt-rail{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:14px;padding:10px 12px;background:linear-gradient(135deg,#FF8A00,#FF4D6D 55%,#C13CFF);color:#fff;font:inherit;text-align:left;cursor:pointer;box-shadow:0 6px 18px rgba(255,77,109,.38);transition:transform .15s,filter .15s;animation:btglow 2.6s ease-in-out infinite}
@keyframes btglow{50%{box-shadow:0 6px 24px rgba(255,77,109,.6),0 0 0 3px rgba(255,138,0,.18)}}
#bt-rail:hover{transform:translateY(-1px);filter:brightness(1.07)}#bt-rail.on{outline:2px solid #FF4D6D;outline-offset:2px}
#bt-rail>span:last-child{display:flex;flex-direction:column;line-height:1.25}#bt-rail b{font-size:14.5px}#bt-rail small{font-size:11.5px;opacity:.85}
#bt-rail .bt-rb{animation:btbob 3s ease-in-out infinite}@keyframes btbob{50%{transform:translateY(-2px)}}
@media(min-width:861px){body:has(#app:not([hidden])) #bt-fab{display:none}body:has(#app:not([hidden])) #bt-box{left:248px;right:auto;bottom:22px}}
@media(max-width:860px){#bt-rail{display:none}}
#bt-box{position:fixed;right:22px;bottom:80px;z-index:901;width:min(420px,calc(100vw - 24px));height:min(620px,calc(100vh - 110px));background:var(--surface,#fff);border:1px solid var(--line,#dfe5e2);border-radius:16px;box-shadow:0 16px 40px rgba(0,0,0,.18);display:flex;flex-direction:column;overflow:hidden}
#bt-box[hidden]{display:none}
#bt-box header{display:flex;align-items:center;gap:10px;padding:10px 12px;background:linear-gradient(135deg,#FF8A00,#FF4D6D 55%,#C13CFF);color:#fff}#bt-box header div{flex:1;display:flex;flex-direction:column}#bt-box header small{opacity:.85;font-size:11.5px}
#bt-box header button{border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff;border-radius:8px;padding:4px 9px;font:inherit;font-size:12.5px;cursor:pointer}
#bt-body{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#F5F8F7}
.bt-m{max-width:92%;padding:9px 12px;border-radius:12px;font-size:13.5px;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere}.bt-m.u{align-self:flex-end;background:#0E7A5F;color:#fff;border-bottom-right-radius:4px}
.bt-ai{margin-top:6px;font-size:11px;color:#7A8682;border-top:1px dashed #E1E8E5;padding-top:4px}
.bt-m.b{align-self:flex-start;background:#fff;border:1px solid #E1E8E5;border-bottom-left-radius:4px;color:#18221F}.bt-m.wait{color:#6B7773}.bt-m mark{background:#FFF176;padding:0 2px;border-radius:2px}
.bt-hi{display:flex;flex-direction:column;gap:6px;background:#fff;border:1px solid #E1E8E5;border-radius:12px;padding:12px;font-size:13.5px}.bt-hi small{color:#6B7773;font-size:11.5px;line-height:1.5}
.bt-ex{display:flex;flex-direction:column;gap:5px;margin:4px 0}.bt-ex button{text-align:left;border:1.5px solid #B7E1CF;background:#F0F8F5;color:#0B5C47;border-radius:8px;padding:6px 9px;font:inherit;font-size:12.5px;cursor:pointer}.bt-ex button:hover{background:#E2F1EB}
#bt-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#dfe5e2);background:var(--surface,#fff)}#bt-in{flex:1;resize:none;border:1.5px solid #B7E1CF;border-radius:10px;padding:8px 10px;font:inherit;font-size:13.5px}#bt-in:focus{outline:none;border-color:#0E7A5F}
#bt-mic{flex:none;width:44px;border:1.5px solid #B7E1CF;border-radius:10px;background:#F2FBF7;font-size:20px;cursor:pointer}#bt-mic.on{background:#E5484D;border-color:#E5484D;color:#fff;font-size:16px;animation:btp 1.2s infinite}
@keyframes btp{50%{box-shadow:0 0 0 6px rgba(229,72,77,.18)}}
.bt-say{margin-top:6px}.bt-tts{border:1px solid #B7E1CF;background:#fff;border-radius:99px;padding:3px 10px;font:inherit;font-size:12.5px;color:#0E7A5F;cursor:pointer}
@media(max-width:700px){#bt-fab b{display:none}#bt-fab{padding:8px;right:14px;bottom:14px}#bt-box{right:12px;bottom:64px}}
@media print{#bt-fab,#bt-box{display:none!important}}
body:has(#app[hidden]) #bt-fab,body:has(#app[hidden]) #bt-box{display:none!important}`;
document.head.appendChild(st);
if(document.readyState!=="loading") mount(); else document.addEventListener("DOMContentLoaded",mount);
window.BOTI={open,ask};
})();
