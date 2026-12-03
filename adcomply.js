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
const KEYS={ev:["title","sub","body","gift","cta","imgs"],lp:["cat","tpl","img","imgs","title","sub","pts","faq","form","btn"],hp:["title","greet","kakao","email","office","tags","career","showClaim","showNews","showCheck"]};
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
  const keep=[]; el&&el.classList.remove("adx-cap"); const open=x=>{ keep.push([x,x.getAttribute("style")]); x.style.maxHeight="none"; x.style.height="auto"; x.style.overflow="visible"; };
  try{ await lib(); open(el); let pa=el.parentElement; for(let i=0;i<3&&pa;i++,pa=pa.parentElement){ const cs=getComputedStyle(pa); if(cs.overflow!=="visible"||cs.maxHeight!=="none") open(pa); }
    /* 2026-12-03 대표 지시: 머리표 없이 고객 화면만. 웹글꼴이 그림 안에서 빠지면 글자가 넘치므로 캡처하는 동안만 컴퓨터 기본 한글 글꼴로 맞춘 뒤 찍음 */
    el.classList.add("adx-cap"); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const shot=await htmlToImage.toCanvas(el,{pixelRatio:2,backgroundColor:"#ffffff",cacheBust:true,skipFonts:true,width:el.scrollWidth,height:el.scrollHeight,filter:n=>!(n.classList&&(n.classList.contains("evp-n")||n.classList.contains("hpv-back")))});
    el.classList.remove("adx-cap");
    const S=2, PAD=16*S, cv=document.createElement("canvas"); cv.width=shot.width+PAD*2; cv.height=shot.height+PAD*2; const x=cv.getContext("2d");
    x.fillStyle="#fff"; x.fillRect(0,0,cv.width,cv.height); x.drawImage(shot,PAD,PAD);
    const base=`심의용_${I.type.replace(/\s/g,"")}_${I.title.replace(/[\\/:*?"<>|\s]+/g,"_").slice(0,24)}_${today8()}`;
    if(fmt==="pdf"){ await load(PDFLIB,"jspdf"); const {jsPDF}=window.jspdf; const pw=120, ph=cv.height*pw/cv.width; const doc=new jsPDF({unit:"mm",format:[pw,ph],orientation:ph>pw?"p":"l"}); doc.addImage(cv.toDataURL("image/jpeg",0.92),"JPEG",0,0,pw,cv.height*pw/cv.width); doc.save(base+".pdf"); }
    else { const a=document.createElement("a"); a.download=base+".png"; a.href=cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove(); }
    const m=btn.parentElement&&btn.parentElement.querySelector(".adx-msg"); if(m) m.textContent="저장했습니다 → 소속 대리점 준법감시인에게 보내고, 받은 심의필 번호를 위 칸에 넣으세요.";
  }catch(e){ console.error("adx",e); alert("이미지를 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
  finally{ el.classList.remove("adx-cap"); keep.reverse().forEach(([n,st])=>{ if(st==null) n.removeAttribute("style"); else n.setAttribute("style",st); }); btn.disabled=false; btn.textContent=old; } }
/* 심의 상태 안내 (유효기간·내용 변경) */
function objOf(k){ try{ if(k==="hp") return typeof PGo==="function"?PGo():null; if(k==="ev") return window.BOIT_EVENT&&BOIT_EVENT.cur&&BOIT_EVENT.cur(); if(k==="lp") return window.BOIT_LPB&&BOIT_LPB.cur(); }catch(_){ } return null; }
function myReg(){ try{ return (typeof PGo==="function"?PGo().reg:"")||(typeof ME!=="undefined"&&ME.reg)||""; }catch(_){ return ""; } }
function regRow(){ const r=myReg(), ok=regOk(r), st=ok?"ok:"+r:"no"; document.querySelectorAll(".adx-reg").forEach(n=>{ if(n.dataset.st===st) return; n.dataset.st=st;
  n.innerHTML=ok?`<span class="adx-rok">✅ 보험설계사 등록번호 <b>${String(r).replace(/[<>&"]/g,"")}</b> · 마이페이지에 등록된 번호가 자동으로 들어갑니다</span>`:`<div class="field adx-d"><label>보험설계사 등록번호 <b style="color:#E03131">*</b></label><div class="adx-rr"><input class="adx-rin" inputmode="numeric" maxlength="20" placeholder="협회 등록번호 (숫자)"><button type="button" class="btn primary adx-rsv">등록</button></div></div><div class="adx-sw"><span class="adx-rmsg">한 번만 넣으면 마이페이지에 저장되고, 모든 페이지에 자동으로 들어갑니다</span></div>`; }); }
function note(){ regRow(); document.querySelectorAll(".adx[data-k]").forEach(box=>{ const k=box.dataset.k, o=objOf(k), n=box.querySelector(".adx-st"); if(!n) return;
  if(!o){ n.textContent=""; return; } const b=block(o), u=until(o);
  n.className="adx-st "+(b?"bad":changed(o,k)?"warn":u?"ok":"");
  n.textContent=b?("⛔ "+b):changed(o,k)?`ℹ️ 심의 뒤 내용이 바뀌었습니다. 조금 고친 정도면 같은 번호로 쓸 수 있고, 글 흐름을 크게 벗어나면 다시 심의를 받으세요. (유효 ${u}까지)`:u?`✅ 심의필 유효 · ${u}까지`:""; }); }
const DIN=k=>{ const o=objOf(k)||{}, v=String(o.simDate||"").replace(/"/g,""); return k==="hp"?`<input id="hp-simd" data-hp="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`:k==="ev"?`<input data-evf="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`:`<input data-lpf="simDate" class="sim-date" value="${v}" placeholder="20261201" inputmode="numeric" maxlength="10">`; };
const BTN=k=>`<div class="adx" data-k="${k}"><div class="field adx-d"><label>심의 받은 날 <b style="color:#E03131">*</b></label>${DIN(k)}</div><div class="adx-sw"><span class="adx-st"></span></div>${k==="hp"?"":'<div class="adx-reg"></div>'}<div class="adx-dl"><b class="adx-t">📄 심의용 내려받기</b><button type="button" class="btn sm adx-btn" data-adx="${k}" data-fmt="png">PNG 이미지</button><button type="button" class="btn sm adx-btn" data-adx="${k}" data-fmt="pdf">PDF</button><span class="adx-msg">고객 화면 전체를 한 장으로 저장해 준법감시인에게 보내세요. 심의필은 심의 받은 날부터 1년 유효 · 기간 변경이나 작은 수정은 같은 번호로 쓸 수 있습니다.</span></div></div>`;
function putBtns(){ setTimeout(note,0); [["#hp-sim","hp"],['[data-evf="sim"]',"ev"],['[data-lpf="sim"]',"lp"]].forEach(([sel,k])=>{ const f=document.querySelector(sel); if(!f) return; const fd=f.closest(".field"), host=fd?fd.parentElement:f.parentElement; if(host&&!host.querySelector(`.adx[data-k="${k}"]`)) (fd||f).insertAdjacentHTML("afterend",BTN(k)); }); }
document.addEventListener("input",e=>{ if(e.target&&e.target.id==="hp-sim"&&typeof PGo==="function"){ const p=PGo(); p.sim=e.target.value; stamp(p,"hp"); }
  if(e.target&&e.target.id==="hp-simd"&&typeof PGo==="function"){ const d=String(e.target.value).replace(/\D/g,""); if(d.length===8) e.target.value=`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6)}`; PGo().simDate=e.target.value; }
  setTimeout(note,0); });
document.addEventListener("click",e=>{ const rs=e.target.closest&&e.target.closest(".adx-rsv"); if(rs){ const box=rs.closest(".adx-reg"), v=(box.querySelector(".adx-rin").value||"").trim(), m=box.querySelector(".adx-rmsg"); if(!regOk(v)){ m.textContent="등록번호를 숫자 6자리 이상으로 넣어 주세요."; m.style.color="#C92A2A"; return; } ME.reg=v; if(typeof PGo==="function") PGo().reg=v; try{ if(typeof saveLocal==="function") saveLocal(); if(typeof cloudSave==="function") cloudSave(); }catch(_){ } if(typeof pop==="function") pop({kind:"ok",title:"등록번호를 저장했습니다",sub:"마이페이지에 저장되어 개인페이지·홍보 랜딩·이벤트 페이지에 자동으로 들어갑니다."}); document.querySelectorAll("[data-lpf=title],[data-evf=title]").forEach(i=>i.dispatchEvent(new Event("input",{bubbles:true}))); note(); return; }
  const b=e.target.closest&&e.target.closest("[data-adx]"); if(!b) return; e.preventDefault(); exportAd(b.dataset.adx,b,b.dataset.fmt||"png"); });
const CSS2=`.adx-cap,.adx-cap *{font-family:"Malgun Gothic","맑은 고딕","Apple SD Gothic Neo","Noto Sans KR",sans-serif!important}.adx{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 12px;align-items:end;margin-top:6px}.adx-d{margin:0}.adx-d input{width:100%}.adx-sw{display:flex;align-items:flex-end;min-height:44px}.adx-reg{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 12px;align-items:end}.adx-reg:empty{display:none}.adx-reg .adx-rok{grid-column:1/-1}.adx-rr{display:flex;gap:6px}.adx-rr .adx-rin{flex:1;min-width:0;width:auto!important}.adx-rr .btn{flex:none}.adx-rmsg{display:flex;align-items:center;min-height:44px;padding:0 12px;font-size:12.5px;color:#6B7672;line-height:1.5}.adx-rok{font-size:12.5px;color:#0B7A57;background:#E6FCF5;border-radius:8px;padding:7px 10px;width:100%;box-sizing:border-box}.adx-dl{grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#FFF8F0;border:1px solid #FFE0C2;border-radius:10px;padding:8px 12px}.adx-btn{background:#fff!important;border-color:#FFC078!important;color:#D9480F!important;font-weight:800}.adx-msg{font-size:12px;color:#6B5B4B;flex:1 1 280px;line-height:1.5}.adx-t{font-size:13px;color:#D9480F;white-space:nowrap}.adx-st{display:block;width:100%;font-size:12.5px;font-weight:700;border-radius:8px;padding:0}.adx-st.ok{color:#0B7A57;background:#E6FCF5;padding:10px 12px}.adx-st.warn{color:#8A5A00;background:#FFF9DB;padding:10px 12px}.adx-st.bad{color:#C92A2A;background:#FFF0F0;padding:10px 12px}@media(max-width:700px){.adx{grid-template-columns:1fr}}`;


/* ===== 홈 대시보드: 광고 심의 현황 (2026-12-03 대표 지시) =====
   개인페이지·홍보 랜딩·이벤트마다 심의 상태를 한 줄로: ⛔ 공개 안 됨 / ⏰ 30일 안에 만료 / ℹ️ 내용 바뀜 / ✅ 유효 */
const dDay=u=>Math.round((new Date(u+"T00:00:00Z")-new Date(t8()+"T00:00:00Z"))/864e5);
function adRows(){ if(typeof ME==="undefined") return []; const R=[], P=ME.page||{};
  const row=(kind,lab,title,o,k,go)=>{ const b=block(o), u=until(o), d=u?dDay(u):null;
    const lv=b?0:(d!=null&&d<=30)?1:changed(o,k)?2:3;
    const st=b?(simOk(o.sim)?b.replace(/ \(.*$/,""):"심의필 없음 → 공개 안 됨"):(d!=null&&d<=30)?`${u}에 만료 · D-${d}`:changed(o,k)?"심의 뒤 내용 바뀜 · 큰 변경이면 재심의":`유효 · ${u}까지 (D-${d})`;
    R.push({kind,lab,title:title||lab,lv,st,go}); };
  if(P.published||P.slug) row("hp","개인페이지",P.title?`${ME.name||""} ${P.title}`:"내 개인페이지",P,"hp","hp");
  (Array.isArray(ME.lands)?ME.lands:[]).forEach(e=>{ if(e.on!==false) row("lp","홍보 랜딩",e.title,e,"lp","lp"); });
  const t=t8(); (Array.isArray(ME.events)?ME.events:[]).forEach(e=>{ if(e.on&&!(e.end&&t>e.end)) row("ev","이벤트",e.title,e,"ev","ev:"+e.id); });
  return R.sort((a,b)=>a.lv-b.lv); }
const IC=["⛔","⏰","ℹ️","✅"], CL=["bad","soon","chg","ok"];
function homeCard(){ const home=document.querySelector('section[data-view="home"]'); if(!home||home.hidden) return; const lead=home.querySelector("#hb-lead"); if(!lead) return;
  let c=home.querySelector("#hb-ad"); if(!c){ lead.insertAdjacentHTML("beforebegin",'<section class="panel hb-card" id="hb-ad" aria-label="광고 심의 현황"></section>'); c=home.querySelector("#hb-ad"); }
  const R=adRows(), n=[0,1,2,3].map(i=>R.filter(r=>r.lv===i).length), sig=JSON.stringify(R);
  if(c.dataset.sig===sig) return; c.dataset.sig=sig;
  c.innerHTML=`<div class="had-h"><h2>🛡️ 광고 심의 현황</h2><span class="had-n">${n[0]?`<b class="bad">공개 안 됨 ${n[0]}</b>`:""}${n[1]?`<b class="soon">곧 만료 ${n[1]}</b>`:""}${n[2]?`<b class="chg">내용 바뀜 ${n[2]}</b>`:""}<b class="ok">유효 ${n[3]}</b></span><span class="note">심의필은 심의 받은 날부터 1년</span></div>
  ${R.length?`<div class="had-l">${R.map(r=>`<button type="button" class="had-r ${CL[r.lv]}" data-adgo="${r.go}"><span class="had-k">${r.lab}</span><b>${String(r.title).replace(/[&<>"]/g,"")}</b><span class="had-s">${IC[r.lv]} ${r.st}</span><span class="had-go">›</span></button>`).join("")}</div>`
  :`<p class="note" style="margin:6px 0 0">아직 만든 개인페이지·이벤트가 없습니다. <a href="#" data-adgo="hp">개인페이지 만들기 ›</a></p>`}`; }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-adgo]"); if(!b) return; e.preventDefault();
  const g=b.dataset.adgo, tab=g.startsWith("ev")?"event":g; if(typeof go==="function") go("leads");
  setTimeout(()=>{ const t=[...document.querySelectorAll(`[data-lptab="${tab}"]`)].find(x=>x.offsetParent); if(t) t.click();
    if(g.startsWith("ev:")) setTimeout(()=>{ const s=document.querySelector(`[data-evsel="${g.slice(3)}"]`); if(s) s.click(); },150);
    setTimeout(()=>{ const f=document.querySelector(".adx"); if(f) f.scrollIntoView({block:"center",behavior:"smooth"}); },400); },80); });
const CSS3=`#hb-ad{margin-top:16px}.had-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.had-h h2{margin:0;font-size:20px}.had-n{display:flex;gap:6px}.had-n b{font-size:12.5px;border-radius:99px;padding:3px 10px}
.had-n .bad,.had-r.bad .had-s{color:#C92A2A;background:#FFF0F0}.had-n .soon,.had-r.soon .had-s{color:#D9480F;background:#FFF4E6}.had-n .chg,.had-r.chg .had-s{color:#8A5A00;background:#FFF9DB}.had-n .ok,.had-r.ok .had-s{color:#0B7A57;background:#E6FCF5}
.had-h .note{margin-left:auto;font-size:12px}.had-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px;margin-top:12px}
.had-r{display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;gap:4px 10px;align-items:center;text-align:left;border:1px solid #E4E9E7;border-left:5px solid #12B886;background:#fff;border-radius:12px;padding:10px 12px;font:inherit;cursor:pointer}
.had-r.bad{border-left-color:#E03131}.had-r.soon{border-left-color:#F76707}.had-r.chg{border-left-color:#F59F00}
.had-k{font-size:11.5px;font-weight:800;color:#5C7A70;background:#F1F5F3;border-radius:6px;padding:2px 7px}.had-r b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.had-s{grid-column:1/3;font-size:12.5px;font-weight:700;border-radius:7px;padding:3px 8px;justify-self:start}.had-go{grid-row:1/3;grid-column:3;font-size:22px;color:#9AA9A4}`;


/* ===== 홍보 랜딩 vs 이벤트 페이지 차이 안내 (2026-12-04 대표 지시) ===== */
const CMP=t=>`<details id="lpev-cmp" class="lec"><summary><span class="${t==="lp"?"on":""}">📢 <b>홍보 랜딩</b> 기간 없이 계속 거는 상품 안내</span><span class="${t==="event"?"on":""}">🎉 <b>이벤트</b> 기간·참여 선물이 있는 행사</span><em>차이 자세히 ▾</em></summary>
<table><thead><tr><th></th><th class="${t==="lp"?"on":""}">📢 홍보 랜딩</th><th class="${t==="event"?"on":""}">🎉 이벤트 페이지</th></tr></thead><tbody>
<tr><td>기간</td><td class="${t==="lp"?"on":""}">없음 · 계속 게시</td><td class="${t==="event"?"on":""}">시작~종료일 · 끝나면 자동으로 내려감</td></tr>
<tr><td>혜택</td><td class="${t==="lp"?"on":""}">없음</td><td class="${t==="event"?"on":""}">참여 선물 가능 (3만원 이하)</td></tr>
<tr><td>걸어두는 곳</td><td class="${t==="lp"?"on":""}">블로그·인스타 프로필, 명함 QR, 문자 서명</td><td class="${t==="event"?"on":""}">문자·카톡 안내, 매장 포스터 QR, 개인페이지 '이벤트 진행 중' 띠</td></tr>
<tr><td>예시</td><td class="${t==="lp"?"on":""}">"실손보험 점검" 상품 안내</td><td class="${t==="event"?"on":""}">"12월 가족 보험 무료 점검"</td></tr>
</tbody></table><small class="note">공통: 신청은 신청 DB로 · 둘 다 광고라 심의필 필요</small></details>`;
function cmpBox(){ const sec=document.querySelector('section[data-view="leads"]'); const t=window.LPTAB; const old=document.getElementById("lpev-cmp");
  if(!sec||sec.hidden||(t!=="lp"&&t!=="event")){ if(old) old.remove(); return; }
  if(old&&old.dataset.t===t) return; if(old) old.remove();
  const why=[...sec.querySelectorAll(".lptabs")].find(x=>x.offsetParent); if(!why) return;
  why.insertAdjacentHTML("afterend",CMP(t)); const n=document.getElementById("lpev-cmp"); if(n) n.dataset.t=t; }
const CSS4=`.lec{margin:8px 0 0;border:1px solid #E1E8E5;border-radius:9px;background:#fff;padding:0 12px}.lec summary{display:flex;align-items:center;gap:6px 16px;flex-wrap:wrap;padding:7px 0;cursor:pointer;list-style:none;font-size:12.5px;color:#4A5753}.lec summary::-webkit-details-marker{display:none}.lec summary span.on{color:#0B7A57;background:#EAF7F1;border-radius:6px;padding:2px 8px}.lec summary em{margin-left:auto;font-style:normal;font-size:12px;color:#0E7A5F;font-weight:700}.lec[open] summary em{visibility:hidden}.lec table{width:100%;table-layout:fixed;border-collapse:collapse;margin:2px 0 6px;font-size:12.5px}.lec th,.lec td{padding:4px 8px;border-top:1px solid #EEF2F0;text-align:left;vertical-align:top}.lec td:first-child,.lec th:first-child{width:90px;color:#5C6B66;font-weight:700;white-space:nowrap}.lec .on{background:#EAF7F1}.lec th.on{color:#0B7A57}.lec .note{display:block;padding-bottom:8px;font-size:11.5px}`;

const BAR=`<div class="adc-bar">🛡️ <b>광고 안전장치</b><span>심의필·등록번호 없으면 공개 안 됨</span><span>3만원 넘는 경품 자동 차단</span><span>동의문 자동</span><span>고객 화면에 심의필 표시</span></div>`;
const CSS=`.adc-bar{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;background:#F1FBF7;border:1px solid #CDEFE0;border-radius:9px;padding:5px 12px;margin:0 0 8px;font-size:12px;color:#2C4A41}.adc-bar span::before{content:"✓ ";color:#12B886;font-weight:800}
.adc-bar>b{color:#0B7A57;font-size:13.5px}.adc-bar small{color:#5C7A70;font-size:11px;margin-left:3px}
.ad-ok{background:#E6FCF5;border:1px solid #B2F2DB;border-radius:10px;padding:8px 12px;font-size:13px;color:#1F3A33;line-height:1.5}`;
function put(){ putBtns(); try{ homeCard(); }catch(_){ } try{ cmpBox(); }catch(_){ } if(!document.getElementById("adc-css")){ const s=document.createElement("style"); s.id="adc-css"; s.textContent=CSS+CSS2+CSS3+CSS4; document.head.appendChild(s); }
  ["leads"].forEach(v=>{ const sec=document.querySelector(`section[data-view="${v}"]`); if(!sec||sec.hidden) return;
    if(sec.querySelector(".adc-bar")) return; const h=sec.querySelector("h1"); const host=h&&h.closest(".row")||h;
    if(host) host.insertAdjacentHTML("afterend",BAR); else sec.insertAdjacentHTML("afterbegin",BAR); }); }
new MutationObserver(()=>{ clearTimeout(put.t); put.t=setTimeout(put,60); }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
document.addEventListener("DOMContentLoaded",put); put();
})();
