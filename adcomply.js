/* 보잇 · 광고 안전장치 (2026-12-03 대표 지시)
   근거: 금소법 제22조 — 보험대리점·소속 설계사의 업무광고(상담 연락처·카톡 제공 포함)는 준법감시인 사전심의 필수,
         소속 등록되지 않은 설계사는 업무광고 불가 (금융위 2026.11.30 첫 제재 발표)
   - BOIT_AD.simOk(): 심의필 번호 문구 확인 / BOIT_AD.regOk(): 설계사 등록번호 확인
   - 개인페이지·홍보 랜딩·이벤트는 둘 다 있어야 공개 (index.html hp-pub, landing.js, event.js 에서 사용)
   - 고객잇기·개인페이지·이벤트 화면 위에 '보잇 안전장치' 띠를 보여 줌 → 지키는 것을 장점으로 */
(function(){
"use strict";
const simOk=s=>{ s=String(s||"").trim(); return s.length>=6&&/심의|준법감시|협회/.test(s)&&/\d/.test(s); };
const regOk=r=>String(r||"").replace(/\D/g,"").length>=6;
/* 심의 받은 내용 지문: 심의필 번호를 넣는 순간의 내용을 기억 → 그 뒤 내용이 바뀌면 재심의 필요로 공개 막음 (날짜는 제외) */
const KEYS={ev:["title","sub","body","gift","cta","imgs"],lp:["cat","tpl","img","title","sub","pts","faq","form","btn"],hp:["title","greet","kakao","email","office","tags","career","showClaim","showNews","showCheck"]};
function hash(o,k){ const t=JSON.stringify((KEYS[k]||[]).map(x=>{ const v=o&&o[x]; return Array.isArray(v)?v.map(y=>typeof y==="string"&&y.length>200?y.length+":"+y.slice(-40):y):v; })); let h=5381; for(let i=0;i<t.length;i++) h=((h<<5)+h+t.charCodeAt(i))|0; return (h>>>0).toString(36); }
const changed=(o,k)=>!!(o&&o.sim&&o.simHash&&o.simHash!==hash(o,k));
/* 심의필 유효기간 1년 — 기준은 '심의 받은 날'(설계사가 입력). 넣은 날 아님 (2026-12-03 대표 지시)
   내용을 조금 고치는 것은 같은 번호 사용 가능 → 내용이 바뀌어도 막지 않고 안내만 (글 흐름을 크게 벗어나면 재심의) */
const D8=/^\d{4}-\d{2}-\d{2}$/;
const t8=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const dateOk=d=>D8.test(String(d||""))&&!isNaN(new Date(d+"T00:00:00Z"))&&d<=t8();
const addY=d=>{ const t=new Date(d+"T00:00:00Z"); t.setUTCFullYear(t.getUTCFullYear()+1); t.setUTCDate(t.getUTCDate()-1); return t.toISOString().slice(0,10); };
const until=o=>o&&dateOk(o.simDate)?addY(o.simDate):"";
const expired=o=>{ const u=until(o); return !!u&&t8()>u; };
const stamp=(o,k)=>{ if(o) o.simHash=hash(o,k); };
/* 공개 막는 이유 (없으면 "") */
const block=o=>{ if(!simOk(o&&o.sim)) return "광고 심의필 번호를 넣어 주세요"; if(!dateOk(o.simDate)) return "심의 받은 날짜를 넣어 주세요 (예: 20261201)"; if(expired(o)) return `심의필 유효기간(심의일부터 1년, ${until(o)}까지)이 지났습니다. 다시 심의를 받아 주세요`; return ""; };
window.BOIT_AD={simOk,regOk,hash,changed,KEYS,until,expired,stamp,block,dateOk};
/* ===== 심의용 내려받기 (2026-12-03 대표 지시) =====
   심의필이 없으면 공개가 안 되므로, 고객이 볼 화면 전체를 한 장 이미지로 저장해 준법감시인에게 보낼 수 있게 함.
   맨 위에 '광고 심의용 · 미공개'·종류·제목·게시기간·설계사·등록번호·작성일, 이벤트는 아래에 발송 문구까지 넣음 */
const H2C="https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js"; /* 최신 CSS(color-mix 등)도 브라우저가 그대로 그림 */
const load=(u,g)=>window[g]?Promise.resolve():new Promise((ok,no)=>{ const t=document.createElement("script"); t.src=u; t.onload=ok; t.onerror=()=>no(new Error("lib")); document.head.appendChild(t); });
const lib=()=>load(H2C,"htmlToImage"), PDFLIB="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js";
const today8=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const v=sel=>{ const x=document.querySelector(sel); return x?String(x.value||"").trim():""; };
function info(kind){ const M=(typeof ME!=="undefined"?ME:{}), P=(typeof PGo==="function"?PGo():{})||{};
  const who=[M.name,[M.company,M.branch].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  if(kind==="hp") return {el:"#hp2-prev",type:"개인페이지",title:P.title?`${M.name||""} ${P.title}`:(M.name||"")+" 개인페이지",period:"상시 게시",who,reg:P.reg||"",secs:[]};
  if(kind==="ev"){ const s=v('[data-evf="start"]'), e=v('[data-evf="end"]'); const ag=`[필수] 개인정보 수집·이용 동의\n처리자: ${[M.company,M.branch].filter(Boolean).join(" ")} 담당 설계사 ${M.name||""} · 항목: 이름·휴대폰 · 목적: 이벤트 참여 신청 접수와 연락 · 보유: 이벤트 종료 후 최대 1년 · 위탁: 신청 접수 시스템 운영 다온파트너스(보잇) · 동의하지 않으면 신청할 수 없습니다`;
    return {el:"#ev-pv",type:"이벤트 페이지",title:v('[data-evf="title"]')||"이벤트",period:(s||e)?`${s||"?"} ~ ${e||"?"}`:"미정",who,reg:P.reg||"",secs:[["신청 칸 동의 문구 (고객 화면 원문)",ag],["고객에게 보내는 문자·카톡 문구",v("#ev-tpl")]]}; }
  return {el:"#lpb-pv",type:"홍보 랜딩페이지",title:v('[data-lpf="title"]')||"홍보 랜딩",period:"상시 게시(수정 시 재심의)",who,reg:P.reg||"",secs:[]}; }
function wrap(ctx,t,w){ const out=[]; String(t).split("\n").forEach(line=>{ let cur=""; for(const ch of line){ if(ctx.measureText(cur+ch).width>w){ out.push(cur); cur=ch; } else cur+=ch; } out.push(cur); }); return out; }
async function exportAd(kind,btn,fmt){ const I=info(kind), el=document.querySelector(I.el);
  if(!el){ alert("미리보기가 보이는 상태에서 눌러 주세요."); return; }
  const old=btn.textContent; btn.disabled=true; btn.textContent="만드는 중…";
  const keep=[]; const open=x=>{ keep.push([x,x.getAttribute("style")]); x.style.maxHeight="none"; x.style.height="auto"; x.style.overflow="visible"; };
  try{ await lib(); open(el); let pa=el.parentElement; for(let i=0;i<3&&pa;i++,pa=pa.parentElement){ const cs=getComputedStyle(pa); if(cs.overflow!=="visible"||cs.maxHeight!=="none") open(pa); }
    const shot=await htmlToImage.toCanvas(el,{pixelRatio:2,backgroundColor:"#ffffff",cacheBust:true,width:el.scrollWidth,height:el.scrollHeight,filter:n=>!(n.classList&&(n.classList.contains("evp-n")||n.classList.contains("hpv-back")))});
    const S=2, W=Math.max(shot.width+80*S,760*S), F='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif';
    const c0=document.createElement("canvas").getContext("2d"); c0.font=`500 ${14*S}px ${F}`;
    const SEC=(I.secs||[]).filter(z=>z[1]).map(([h,t])=>[h,wrap(c0,t,W-80*S)]), headH=170*S, msgH=SEC.reduce((a,z)=>a+(44+z[1].length*22)*S,0)+(SEC.length?20*S:0);
    const cv=document.createElement("canvas"); cv.width=W; cv.height=headH+shot.height+40*S+msgH+50*S; const x=cv.getContext("2d");
    x.fillStyle="#fff"; x.fillRect(0,0,cv.width,cv.height);
    x.fillStyle="#FFF4E6"; x.fillRect(0,0,W,headH); x.fillStyle="#E8590C"; x.fillRect(0,headH-4*S,W,4*S);
    x.fillStyle="#D9480F"; x.font=`900 ${26*S}px ${F}`; x.fillText("광고 심의용 · 미공개",40*S,48*S);
    x.fillStyle="#1F2A27"; x.font=`700 ${17*S}px ${F}`; x.fillText(`${I.type} · ${I.title}`.slice(0,60),40*S,84*S);
    x.font=`500 ${14*S}px ${F}`; x.fillStyle="#4A5753";
    x.fillText(`게시 기간: ${I.period}   ·   사용 매체: 보잇 개인페이지 링크·QR, 문자·카카오톡 링크 전송`,40*S,114*S);
    x.fillText(`설계사: ${I.who||"-"}   ·   보험설계사 등록번호: ${I.reg||"(미입력)"}   ·   작성일: ${today8()}`,40*S,140*S);
    x.drawImage(shot,(W-shot.width)/2,headH+20*S); x.strokeStyle="#DDE3E0"; x.lineWidth=2; x.strokeRect((W-shot.width)/2,headH+20*S,shot.width,shot.height);
    let y=headH+shot.height+60*S;
    SEC.forEach(([h,L])=>{ x.fillStyle="#1F2A27"; x.font=`800 ${16*S}px ${F}`; x.fillText(h,40*S,y); y+=28*S; x.font=`500 ${14*S}px ${F}`; x.fillStyle="#333"; L.forEach(l=>{ x.fillText(l,40*S,y); y+=22*S; }); y+=16*S; });
    x.fillStyle="#8A9792"; x.font=`500 ${12*S}px ${F}`; x.fillText("보잇 BOIT에서 만든 심의 신청용 화면입니다. 고객에게는 심의필 번호 입력 후 공개되며, 실제 화면과 같습니다.",40*S,cv.height-22*S);
    const base=`심의용_${I.type.replace(/\s/g,"")}_${I.title.replace(/[\\/:*?"<>|\s]+/g,"_").slice(0,24)}_${today8()}`;
    if(fmt==="pdf"){ await load(PDFLIB,"jspdf"); const {jsPDF}=window.jspdf; const pw=210, ph=Math.max(297,cv.height*pw/cv.width); const doc=new jsPDF({unit:"mm",format:[pw,ph]}); doc.addImage(cv.toDataURL("image/jpeg",0.92),"JPEG",0,0,pw,cv.height*pw/cv.width); doc.save(base+".pdf"); }
    else { const a=document.createElement("a"); a.download=base+".png"; a.href=cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove(); }
    const m=btn.parentElement&&btn.parentElement.querySelector(".adx-msg"); if(m) m.textContent="저장했습니다 → 소속 대리점 준법감시인에게 보내고, 받은 심의필 번호를 위 칸에 넣으세요.";
  }catch(e){ console.error("adx",e); alert("이미지를 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
  finally{ keep.reverse().forEach(([n,st])=>{ if(st==null) n.removeAttribute("style"); else n.setAttribute("style",st); }); btn.disabled=false; btn.textContent=old; } }
/* 심의 상태 안내 (유효기간·내용 변경) */
function objOf(k){ try{ if(k==="hp") return typeof PGo==="function"?PGo():null; if(k==="ev") return window.BOIT_EVENT&&BOIT_EVENT.cur&&BOIT_EVENT.cur(); if(k==="lp") return window.BOIT_LPB&&BOIT_LPB.cur(); }catch(_){ } return null; }
function note(){ document.querySelectorAll(".adx[data-k]").forEach(box=>{ const k=box.dataset.k, o=objOf(k), n=box.querySelector(".adx-st"); if(!n) return;
  if(!o){ n.textContent=""; return; } const b=block(o), u=until(o);
  n.className="adx-st "+(b?"bad":changed(o,k)?"warn":u?"ok":"");
  n.textContent=b?("⛔ "+b):changed(o,k)?`ℹ️ 심의 뒤 내용이 바뀌었습니다. 조금 고친 정도면 같은 번호로 쓸 수 있고, 글 흐름을 크게 벗어나면 다시 심의를 받으세요. (유효 ${u}까지)`:u?`✅ 심의필 유효 · ${u}까지`:""; }); }
const DIN=k=>{ const o=objOf(k)||{}, v=String(o.simDate||"").replace(/"/g,""); return k==="hp"?`<input id="hp-simd" data-hp="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`:k==="ev"?`<input data-evf="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`:`<input data-lpf="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`; };
const BTN=k=>`<div class="adx" data-k="${k}"><div class="adx-d"><label>심의 받은 날 <b style="color:#E03131">*</b></label>${DIN(k)}</div><span class="adx-st"></span><b class="adx-t">📄 심의용 내려받기</b><button type="button" class="btn sm adx-btn" data-adx="${k}" data-fmt="png">PNG 이미지</button><button type="button" class="btn sm adx-btn" data-adx="${k}" data-fmt="pdf">PDF</button><span class="adx-msg">고객 화면 전체를 한 장으로 저장 → 준법감시인에게 보내세요. 심의필은 심의 받은 날부터 1년 유효 · 기간 변경이나 글 흐름을 벗어나지 않는 작은 수정은 같은 번호로 쓸 수 있습니다.</span></div>`;
function putBtns(){ setTimeout(note,0); [["#hp-sim","hp"],['[data-evf="sim"]',"ev"],['[data-lpf="sim"]',"lp"]].forEach(([sel,k])=>{ const f=document.querySelector(sel); if(!f) return; const box=f.closest(".field")||f.parentElement; if(box&&!box.querySelector(".adx")) box.insertAdjacentHTML("beforeend",BTN(k)); }); }
document.addEventListener("input",e=>{ if(e.target&&e.target.id==="hp-sim"&&typeof PGo==="function"){ const p=PGo(); p.sim=e.target.value; stamp(p,"hp"); }
  if(e.target&&e.target.id==="hp-simd"&&typeof PGo==="function"){ const d=String(e.target.value).replace(/\D/g,""); if(d.length===8) e.target.value=`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`; PGo().simDate=e.target.value; }
  setTimeout(note,0); });
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-adx]"); if(!b) return; e.preventDefault(); exportAd(b.dataset.adx,b,b.dataset.fmt||"png"); });
const CSS2=`.adx{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px}.adx-btn{background:#FFF4E6!important;border-color:#FFC078!important;color:#D9480F!important;font-weight:800}.adx-msg{font-size:12px;color:#6B5B4B;flex-basis:100%}.adx-t{font-size:13px;color:#D9480F}.adx-d{display:flex;align-items:center;gap:8px;flex-basis:100%}.adx-d label{font-size:13px;font-weight:700;white-space:nowrap}.adx-d input{max-width:160px}.adx-st{flex-basis:100%;font-size:12.5px;font-weight:700;border-radius:8px;padding:0}.adx-st.ok{color:#0B7A57;background:#E6FCF5;padding:5px 9px}.adx-st.warn{color:#8A5A00;background:#FFF9DB;padding:5px 9px}.adx-st.bad{color:#C92A2A;background:#FFF0F0;padding:5px 9px}`;

const BAR=`<div class="adc-bar"><b>🛡️ 보잇 광고 안전장치</b>
  <span>✅ 심의필·등록번호 없으면 공개 안 됨 <small>금소법 제22조</small></span>
  <span>🎁 3만원 넘는 경품·‘가입하면 선물’ 문구 자동 차단 <small>보험업법 제98조</small></span>
  <span>📝 개인정보 동의문 자동</span>
  <span>✅ 고객 화면에 심의필 표시 → 믿을 수 있는 설계사</span></div>`;
const CSS=`.adc-bar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;background:linear-gradient(90deg,#E6FCF5,#EDF2FF);border:1px solid #B2F2DB;border-radius:12px;padding:9px 14px;margin:0 0 12px;font-size:13px;color:#1F3A33}
.adc-bar>b{color:#0B7A57;font-size:13.5px}.adc-bar small{color:#5C7A70;font-size:11px;margin-left:3px}
.ad-ok{background:#E6FCF5;border:1px solid #B2F2DB;border-radius:10px;padding:8px 12px;font-size:13px;color:#1F3A33;line-height:1.5}`;
function put(){ putBtns(); if(!document.getElementById("adc-css")){ const s=document.createElement("style"); s.id="adc-css"; s.textContent=CSS+CSS2; document.head.appendChild(s); }
  ["leads"].forEach(v=>{ const sec=document.querySelector(`section[data-view="${v}"]`); if(!sec||sec.hidden) return;
    if(sec.querySelector(".adc-bar")) return; const h=sec.querySelector("h1"); const host=h&&h.closest(".row")||h;
    if(host) host.insertAdjacentHTML("afterend",BAR); else sec.insertAdjacentHTML("afterbegin",BAR); }); }
new MutationObserver(()=>{ clearTimeout(put.t); put.t=setTimeout(put,60); }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
document.addEventListener("DOMContentLoaded",put); put();
})();
