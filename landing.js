/* 보잇 · 홍보 랜딩 만들기 (2026-12-01 대표 지시: 랜딩페이지를 더 전문적·상세하게)
   랜딩페이지 › [홍보 랜딩] 탭. 왼쪽 ①카테고리 ②템플릿 ③이미지 ④문구 ⑤심의필 / 오른쪽 휴대폰 미리보기
   - 저장: ME.lands  · 공개: 개인페이지 데이터(boit_pages.data.events)에 kind:"lp"로 실어 p.html?u=주소&ev=ID 로 열림
   - 신청은 이벤트와 같은 길(서버 apply act:event) → 랜딩페이지 › 신청 DB
   - 본인 소개를 뺀 모든 카테고리는 광고 심의필 문구를 넣어야 공개됨 */
(function(){
"use strict";
if(typeof ME==="undefined"||!window.BOIT_LP) return;
const $=s=>document.querySelector(s), esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LP=window.BOIT_LP;
const pop=o=>(window.csPop?window.csPop(o):(o&&alert(o.title+(o.sub?"\n"+o.sub:""))));
const okPop=(t,s)=>pop({kind:"ok",title:t,sub:s||"",btns:[{t:"확인",primary:true}]});
const save=()=>{ try{ if(typeof cloudSave==="function") cloudSave(true); }catch(_){} };
if(typeof cloudSnap==="function"){ const orig=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=orig.apply(this,arguments); if(s&&s.me) s.me.lands=ME.lands||[]; return s; }; }
const lands=()=>{ ME.lands=ME.lands||[]; ME.lands.forEach(e=>{ if(e&&e.tpl==="cta") e.tpl="explain"; }); return ME.lands; };
const needSim=e=>true; /* 2026-12-03: 본인 소개도 상담 연락처가 있으면 업무광고 → 모두 심의필 필요 */
const ready=e=>(window.BOIT_AD?!BOIT_AD.block(e):/심의필|준법감시|협회/.test(e.sim||""))&&(!window.BOIT_AD||BOIT_AD.regOk((typeof PGo==="function"?PGo():{}).reg));
/* 공개 데이터에 랜딩을 함께 실음 */
if(typeof pgData==="function"){ const o=pgData; window.pgData=pgData=function(){ const d=o.apply(this,arguments);
  const L=lands().filter(e=>e.on&&ready(e)).map(e=>({id:e.id,kind:"lp",title:e.title||(LP.CATS[e.cat]||{}).title||"",sub:e.sub,cat:e.cat,tpl:e.tpl,img:e.img,imgs:(e.imgs||[]).slice(0,4),pts:e.pts,faq:e.faq,form:e.form,btn:e.btn,sim:e.sim,color:e.color}));
  d.events=(d.events||[]).concat(L); return d; }; }
let CUR=null, SHOW="list";
function blank(){ return {id:"lp"+Date.now().toString(36),cat:"hidden",tpl:"basic",img:"icon",title:"",sub:"",pts:["","",""],faq:[],form:"1:1 상담 신청",btn:"무료 상담 신청하기",sim:"",color:"",on:false,at:new Date().toISOString().slice(0,10)}; }
function host(){ const h=$("#leads-host"); if(!h) return null; let b=$("#lpb"); if(!b){ b=document.createElement("div"); b.id="lpb"; b.hidden=true; h.appendChild(b); } return b; }
function sync(){ const b=host(); if(!b) return; const sec=$('section[data-view="leads"]'), on=window.LPTAB==="lp"&&!!sec&&!sec.hidden; if(b.hidden!==!on) b.hidden=!on; if(on&&!b.dataset.r){ b.dataset.r="1"; render(); } if(!on) b.dataset.r=""; }
function link(e){ const p=ME.page; return p&&p.slug&&p.published?`${location.origin}${location.pathname.replace(/[^/]*$/,"")}p.html?u=${encodeURIComponent(p.slug)}&ev=${encodeURIComponent(e.id)}`:""; }
function d(){ try{ return pgData(); }catch(e){ return {name:ME.name,company:ME.company,branch:ME.branch,photo:ME.photo}; } }
function render(){ const b=host(); if(!b) return; if(!$("#lp-css")){ const s=document.createElement("style"); s.id="lp-css"; s.textContent=LP.CSS+CSS; document.head.appendChild(s); }
  if(SHOW==="list"||!CUR){ const L=lands();
    const nOn=L.filter(x=>x.on&&ready(x)).length;
    b.innerHTML=`<div class="lpb-home"><section class="lpb-box"><div class="lpb-bh"><b>＋ 새 랜딩 만들기</b><small>주제를 고르면 기본 문구가 채워진 만들기 화면이 열립니다</small></div>
    <div class="lpb-ncats">${Object.entries(LP.CATS).map(([k,C])=>`<button type="button" data-lpnewcat="${k}" style="--lpc:${esc(C.c)}"><span>${C.ic}</span><b>${esc(C.n)}</b></button>`).join("")}</div></section>
    <section class="lpb-box"><div class="lpb-bh"><b>내 랜딩 <em>${L.length}</em></b><small>${L.length?`공개 중 ${nOn}개 · 비공개 ${L.length-nOn}개`:"만든 랜딩이 여기에 모입니다"}</small></div>
    <div class="lpb-list">${L.map((e,i)=>{ const C=LP.CATS[e.cat]||{}, u=link(e); return `<div class="lpb-it" style="--lpc:${esc(e.color||C.c)}"><span class="lpb-ic">${C.ic||"📄"}</span><div class="lpb-tx"><b>${esc(e.title||C.title)}</b><small>${esc(C.n||"")} · ${esc((LP.TPLS[e.tpl]||[])[0]||"")} · ${e.on&&ready(e)?'<span class="lpb-on">공개 중</span>':'<span class="lpb-off">비공개</span>'}</small></div>
      <div class="lpb-ac"><button type="button" class="btn sm" data-lped="${i}">수정</button>${u&&e.on&&ready(e)?`<button type="button" class="btn sm primary" data-lpsend="${i}">보내기</button><button type="button" class="btn sm" data-lpcp="${i}">링크 복사</button>`:""}<button type="button" class="btn sm lpb-del" data-lpdel="${i}">삭제</button></div></div>`; }).join("")||'<div class="lpb-none">아직 만든 랜딩이 없습니다.<br>왼쪽에서 주제를 고르면 바로 만들 수 있습니다.</div>'}</div></section></div>`; return; }
  const e=CUR, C=LP.CATS[e.cat];
  b.innerHTML=`<div class="lpb-top"><button type="button" class="btn sm" data-lpback>← 목록</button><b style="flex:1">${esc(e.title||C.title)}</b><button type="button" class="btn" data-lpsave>저장</button><button type="button" class="btn primary" data-lppub>${e.on?"수정 내용 공개":"저장하고 공개"}</button></div>
  <div class="lpb-ed"><div class="lpb-l">
   <div class="panel lpb-pick"><div class="lpb-row"><span class="lpb-rl"><i>1</i>카테고리</span><div class="lpb-cats">${Object.entries(LP.CATS).map(([k,c])=>`<button type="button" data-lpcat="${k}" class="${e.cat===k?"on":""}" style="--lpc:${c.c}"><span>${c.ic}</span>${esc(c.n)}</button>`).join("")}</div></div>
   <div class="lpb-row"><span class="lpb-rl"><i>2</i>템플릿</span><div class="lpb-tpls">${Object.entries(LP.TPLS).map(([k,t])=>`<button type="button" data-lptpl="${k}" class="${e.tpl===k?"on":""}" title="${esc(t[1])}"><b>${esc(t[0])}</b></button>`).join("")}<small class="lpb-tdesc">${esc((LP.TPLS[e.tpl]||[])[1]||"")}</small></div></div>
   <div class="lpb-row"><span class="lpb-rl"><i>3</i>대표 이미지</span><div class="lpb-imgs">${[["icon",`${C.ic} 주제 아이콘`],["photo","🙂 내 프로필 사진"],["plain","글자만"]].map(([k,t])=>`<button type="button" data-lpimg="${k}" class="${e.img===k?"on":""}">${t}</button>`).join("")}<label class="lpb-col">색 <input type="color" data-lpf="color" value="${esc(e.color||C.c)}"></label></div>${e.img==="photo"&&!ME.photo?'<p class="note lpb-warn">프로필 사진이 없습니다. 개인페이지에서 사진을 올리세요.</p>':""}</div>
   <div class="lpb-row" style="margin-top:-2px"><span class="lpb-rl"><i>+</i>사진·그림</span><div class="lpb-ims">${(e.imgs||[]).map((u,i)=>`<span class="lpb-th"><img src="${u}" alt=""><button type="button" data-lpimdel="${i}" aria-label="사진 빼기">✕</button></span>`).join("")}${(e.imgs||[]).length<4?`<label class="lpb-add">+ 사진 넣기<input type="file" accept="image/*" multiple data-lpimadd hidden></label>`:""}<small class="note">최대 4장 · 제목 아래에 들어갑니다 · 사람 얼굴·남의 사진은 동의를 받은 것만</small></div></div></div>
   <div class="panel"><h3><i>4</i>문구 <small class="note">비워 두면 기본 문구가 들어갑니다</small></h3>
    <div class="field"><label>대표 제목</label><input data-lpf="title" value="${esc(e.title)}" placeholder="${esc(C.title)}"></div>
    <div class="field"><label>대표 설명</label><textarea data-lpf="sub" rows="2" placeholder="${esc(C.sub)}">${esc(e.sub)}</textarea></div>
    <div class="field"><label>확인해 드리는 것 3가지</label>${[0,1,2].map(i=>`<input data-lppt="${i}" value="${esc((e.pts||[])[i]||"")}" placeholder="${esc(C.pts[i]||"")}" style="margin-top:4px">`).join("")}</div>
    <div class="lpb-g2"><div class="field"><label>신청 칸 제목</label><input data-lpf="form" value="${esc(e.form)}"></div><div class="field"><label>버튼 글자</label><input data-lpf="btn" value="${esc(e.btn)}"></div></div>
    <div class="field"><label>자주 묻는 질문 <small class="note">${(e.faq||[]).length?"직접 입력":"기본 질문 "+C.faq.length+"개 사용 중"}</small></label>${(e.faq||[]).map((f,i)=>`<div class="lpb-faq"><input data-lpfq="${i}:0" value="${esc(f[0])}" placeholder="질문"><textarea data-lpfq="${i}:1" rows="2" placeholder="답변">${esc(f[1])}</textarea><button type="button" class="lnk" data-lpfqdel="${i}">빼기</button></div>`).join("")}<button type="button" class="btn sm" data-lpfqadd style="margin-top:6px">+ 질문 추가</button></div></div>
   <div class="panel ${needSim(e)&&!ready(e)?"lpb-need":""}"><h3><i>5</i>광고 심의필 ${needSim(e)?'<span class="lpb-req">공개하려면 꼭 필요</span>':'<small class="note">본인 소개는 선택</small>'}</h3>
    <input data-lpf="sim" value="${esc(e.sim)}" placeholder="예: 손해보험협회 심의필 제2026-1234호(2026.12.01~2027.11.30)" style="width:100%;box-sizing:border-box">
    <p class="note" style="margin:6px 0 0">보험 상품·상담을 알리는 페이지는 광고입니다. 소속 GA·보험회사 또는 협회 심의를 받은 문구와 심의필 번호를 넣으세요. 심의필은 심의 받은 날부터 1년 유효하며, 글 흐름을 크게 바꾸면 다시 심의를 받으세요.</p></div>
  </div><div class="lpb-r"><div class="lpb-phone"><div class="lpb-scr" id="lpb-pv"></div></div><p class="note" style="text-align:center;margin:6px 0 0">고객이 보는 화면 · 신청 칸은 미리보기에서 보내지지 않습니다</p></div></div>`;
  pv(); }
function pv(){ const el=$("#lpb-pv"); if(el&&CUR) el.innerHTML=LP.html(d(),CUR); }
/* 카톡 공유용 카드 이미지 (1080×1080) — 캔버스로 직접 그림 */
function wrapLines(x,t,maxW,maxL){ const out=[]; let line=""; const words=String(t||"").split(/(\s+)/).filter(w=>w!=="");
  for(const w of words){ const tt=line+w; if(x.measureText(tt.trimEnd()).width<=maxW||!line.trim()){ if(x.measureText(tt).width>maxW&&!line.trim()){ for(const ch of w){ if(x.measureText(line+ch).width>maxW&&line){ out.push(line); line=""; } line+=ch; } } else line=tt; } else { out.push(line.trimEnd()); line=w.trim()?w:""; } }
  if(line.trim()) out.push(line.trimEnd()); if(out.length>maxL){ const keep=out.slice(0,maxL); let l=keep[maxL-1]; while(l&&x.measureText(l+"…").width>maxW) l=l.slice(0,-1); keep[maxL-1]=l+"…"; return keep; } return out; }
function rr(x,X,Y,W,H,R){ x.beginPath(); x.moveTo(X+R,Y); x.arcTo(X+W,Y,X+W,Y+H,R); x.arcTo(X+W,Y+H,X,Y+H,R); x.arcTo(X,Y+H,X,Y,R); x.arcTo(X,Y,X+W,Y,R); x.closePath(); }
function loadImg(src){ return new Promise(ok=>{ if(!src) return ok(null); const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>ok(null); i.src=src; }); }
async function cardBlob(e){ const C=LP.CATS[e.cat]||{}, col=/^#[0-9a-f]{6}$/i.test(e.color||"")?e.color:(C.c||"#0E7A5F"), d0=d();
  const S=1080, P=72, cv=document.createElement("canvas"); cv.width=cv.height=S; const x=cv.getContext("2d"), F='"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const g=x.createLinearGradient(0,0,0,S); g.addColorStop(0,col+"26"); g.addColorStop(.55,"#FFFFFF"); x.fillStyle="#FFFFFF"; x.fillRect(0,0,S,S); x.fillStyle=g; x.fillRect(0,0,S,S);
  // 아이콘·주제
  x.save(); x.shadowColor=col+"55"; x.shadowBlur=30; x.fillStyle="#fff"; rr(x,P,P,112,112,30); x.fill(); x.restore();
  x.font=`64px ${F}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText(C.ic||"📄",P+56,P+60);
  x.font=`700 34px ${F}`; x.textAlign="left"; const cw=x.measureText(C.n||"").width+48; x.fillStyle=col+"1F"; rr(x,P+136,P+33,cw,48,24); x.fill(); x.fillStyle=col; x.fillText(C.n||"",P+160,P+58);
  x.font=`600 26px ${F}`; x.textAlign="right"; x.fillStyle="#8A9591"; x.fillText("광고",S-P,P+58); x.textAlign="left";
  // 제목·설명
  let y=P+190; x.fillStyle="#141C19"; x.font=`800 66px ${F}`; x.textBaseline="alphabetic";
  wrapLines(x,e.title||C.title,S-P*2,2).forEach(l=>{ y+=78; x.fillText(l,P,y); });
  y+=20; x.fillStyle="#4A5753"; x.font=`400 34px ${F}`; wrapLines(x,e.sub||C.sub,S-P*2,2).forEach(l=>{ y+=50; x.fillText(l,P,y); });
  y+=44; const bottom=S-P-120-32, boxH=bottom-y;
  const im=await loadImg((e.imgs||[]).find(u=>/^(data:image\/|https:)/.test(u)));
  if(im&&boxH>160){ x.save(); rr(x,P,y,S-P*2,boxH,28); x.clip(); const k=Math.max((S-P*2)/im.width,boxH/im.height); x.drawImage(im,P+(S-P*2-im.width*k)/2,y+(boxH-im.height*k)/2,im.width*k,im.height*k); x.restore(); }
  else if(boxH>120){ const L=(e.pts&&e.pts.filter(Boolean).length?e.pts:C.pts||[]).filter(Boolean).slice(0,3); x.fillStyle="#fff"; x.save(); x.shadowColor="rgba(0,0,0,.06)"; x.shadowBlur=24; rr(x,P,y,S-P*2,boxH,28); x.fill(); x.restore(); x.strokeStyle="#E5EAE8"; x.lineWidth=2; rr(x,P,y,S-P*2,boxH,28); x.stroke();
    const rowH=Math.min(84,(boxH-40)/Math.max(L.length,1)); let yy=y+20+(boxH-40-rowH*L.length)/2;
    L.forEach((t,i)=>{ const cy=yy+rowH/2; x.fillStyle=col+"1F"; rr(x,P+32,cy-26,52,52,14); x.fill(); x.fillStyle=col; x.font=`800 24px ${F}`; x.textAlign="center"; x.textBaseline="middle"; x.fillText(String(i+1).padStart(2,"0"),P+58,cy+1);
      x.textAlign="left"; x.fillStyle="#18221F"; x.font=`600 34px ${F}`; x.fillText(wrapLines(x,t,S-P*2-140,1)[0]||"",P+108,cy+1); yy+=rowH; }); x.textBaseline="alphabetic"; }
  // 아래: 설계사 + 신청 버튼
  const by=S-P-120; x.fillStyle=col; rr(x,P,by,S-P*2,120,28); x.fill(); x.fillStyle="#fff"; x.textBaseline="middle";
  x.font=`800 38px ${F}`; x.fillText(wrapLines(x,`${d0.name||""} 보험설계사`,520,1)[0]||"",P+36,by+44); x.font=`400 26px ${F}`; x.globalAlpha=.9; x.fillText(wrapLines(x,[d0.company,d0.branch].filter(Boolean).join(" "),520,1)[0]||"",P+36,by+86); x.globalAlpha=1;
  x.font=`800 34px ${F}`; x.textAlign="right"; x.fillText((e.btn||"무료 상담 신청")+" ▶",S-P-36,by+62); x.textAlign="left";
  return await new Promise(r=>cv.toBlob(r,"image/jpeg",.92)); }
const KREADY={}; const kk=e=>[e.id,e.cat,e.color,e.title,e.sub,e.btn,(e.imgs||[]).length,(e.pts||[]).join("|")].join("~");
async function prepKakao(e){ const k=kk(e); if(KREADY[k]&&KREADY[k].img&&Date.now()-KREADY[k].t<30*60000) return KREADY[k];
  if(!(window.Kakao&&Kakao.Share&&Kakao.isInitialized&&Kakao.isInitialized())) return null;
  const tmo=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(new Error("timeout")),ms))]);
  try{ const blob=await tmo(cardBlob(e),15000); const f=new File([blob],"landing.jpg",{type:"image/jpeg"}); const up=await tmo(Kakao.Share.uploadImage({file:[f]}),20000);
    const img=up&&up.infos&&up.infos.original&&up.infos.original.url; if(!img) return null; return KREADY[k]={img,t:Date.now()}; }catch(_){ return null; } }
window.BOIT_LPCARD=cardBlob;
function shareMsg(e){ const d0=d(), C=LP.CATS[e.cat]||{}, u=link(e), org=[d0.company,d0.branch].filter(Boolean).join(" "), reg=(typeof PGo==="function"&&PGo().reg)||ME.reg||"";
  return `(광고) ${e.title||C.title}\n${e.sub||C.sub||""}\n▶ ${u}\n${org?org+" ":""}${d0.name||""} 보험설계사${reg?` (등록번호 ${reg})`:""}`; }
const mob=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
function sharePop(e,first){ const u=link(e), t=shareMsg(e);
  pop({kind:"ok",title:first?"공개했습니다 · 고객에게 보내세요":"고객에게 보내기",sub:"보낼 문구 (링크 포함)\n\n"+t+"\n\n※ 상품 안내 광고라 문자·카톡은 광고 수신에 동의한 고객에게만 보내세요 (정보통신망법 제50조).",
    btns:[{t:"카톡 보내기",primary:true,keep:true,act:()=>kakao(e,t)},{t:"문자 보내기",keep:true,act:()=>sms(t)},{t:"문구 복사",keep:true,act:()=>copy(t,"문구를 복사했습니다 · 카톡·블로그에 붙여넣기(Ctrl+V)")},{t:"닫기"}]});
  const bx=document.querySelector("#cs-pop .cp-box"); if(!bx) return; bx.classList.add("lpsh"); const pp=bx.querySelector("p");
  const kb=[...bx.querySelectorAll(".cp-btns .btn")].find(x=>x.textContent==="카톡 보내기");
  if(kb&&window.Kakao&&Kakao.Share&&Kakao.isInitialized&&Kakao.isInitialized()&&!(KREADY[kk(e)]&&KREADY[kk(e)].img)){ kb.disabled=true; kb.textContent="카톡 카드 준비 중…"; prepKakao(e).then(()=>{ if(kb.isConnected){ kb.disabled=false; kb.textContent="카톡 보내기"; } }); }
  if(pp) pp.innerHTML=`<span class="lpsh-l">보낼 문구 · 링크 포함</span><span class="lpsh-m">${esc(t)}</span><span class="lpsh-n">상품 안내 광고라 문자·카톡은 광고 수신에 동의한 고객에게만 보내세요 (정보통신망법 제50조)</span>`; }
async function copy(t,msg){ try{ await navigator.clipboard.writeText(t); }catch(_){ prompt("복사해서 쓰세요",t); return; } okPop(msg); }
async function kakao(e,t){ const u=link(e);
  const K=KREADY[kk(e)], C=LP.CATS[e.cat]||{}, d0=d(), reg=(typeof PGo==="function"&&PGo().reg)||ME.reg||"";
  if(window.Kakao&&Kakao.Share&&Kakao.isInitialized&&Kakao.isInitialized()){ try{
    if(K&&K.img) Kakao.Share.sendDefault({objectType:"feed",content:{title:("(광고) "+(e.title||C.title)).slice(0,60),description:`${d0.name||""} 보험설계사${reg?" · 등록번호 "+reg:""}`.slice(0,80),imageUrl:K.img,imageWidth:1080,imageHeight:1080,link:{webUrl:u,mobileWebUrl:u}},buttons:[{title:(e.btn||"무료 상담 신청하기").slice(0,14),link:{webUrl:u,mobileWebUrl:u}}]});
    else Kakao.Share.sendDefault({objectType:"text",text:t.length>200?t.slice(0,198)+"…":t,link:{webUrl:u,mobileWebUrl:u},buttonTitle:"자세히 보기"});
    pop(null); return; }catch(_){ } }
  if(mob()&&navigator.share){ try{ await navigator.share({text:t}); pop(null); return; }catch(err){ if(err&&err.name==="AbortError") return; } }
  copy(t,"문구를 복사했습니다 · 카카오톡 대화방에 붙여넣기(Ctrl+V) 하세요"); }
async function sms(t){ if(mob()){ pop(null); location.href="sms:?body="+encodeURIComponent(t); return; }
  try{ await navigator.clipboard.writeText(t); }catch(_){ }
  pop(null); go("sms"); setTimeout(()=>{ const kit=document.querySelector('#sv-tabs [data-sv="kit"]'); if(kit) kit.click(); setTimeout(()=>{ const ta=document.querySelector("#mk-txt"); if(ta){ ta.value=t; ta.dispatchEvent(new Event("input",{bubbles:true})); ta.scrollIntoView({block:"center"}); ta.focus(); } okPop("문자 화면에 문구를 넣었습니다","고객을 고르고 보내기를 누르세요. (문구는 복사도 해 두었습니다)"); },250); },250); }
async function publish(){ const e=CUR; if(!e) return;
  if(needSim(e)&&!ready(e)){ pop({kind:"warn",title:"심의필·등록번호를 확인해 주세요",sub:(window.BOIT_AD&&BOIT_AD.block(e)?BOIT_AD.block(e)+"\n\n":"")+"① 광고 심의필 번호와 심의 받은 날(예: 준법감시인 심의필 제2026-123호)\n② 보험설계사 등록번호 (아래 심의 칸 또는 마이페이지에서 한 번만 등록)\n둘 다 있어야 공개됩니다(금소법 제22조). 저장은 됩니다.",btns:[{t:"확인",primary:true}]}); return; }
  const p=ME.page; if(!p||!p.slug||!p.published){ pop({kind:"warn",title:"개인페이지를 먼저 공개해 주세요",sub:"랜딩 주소는 개인페이지 주소 뒤에 붙습니다.",btns:[{t:"닫기"},{t:"개인페이지로",primary:true,act:()=>{ window.LPTAB="hp"; go("homepage"); }}]}); return; }
  e.on=true; keep(); pop({kind:"wait",title:"공개하는 중…"});
  let error=null; try{ ({error}=await CLOUD.sb.from("boit_pages").upsert({slug:p.slug,user_id:CLOUD.user.id,data:pgData(),updated_at:new Date().toISOString()},{onConflict:"user_id"})); }catch(err){ error=err||{message:"연결 오류"}; }
  if(error){ e.on=false; keep(); pop({kind:"warn",title:"공개하지 못했습니다",sub:String(error.message||""),btns:[{t:"확인",primary:true}]}); return; }
  render(); sharePop(e,true); }
function keep(){ const L=lands(), i=L.findIndex(x=>x.id===CUR.id); if(i<0) L.unshift(CUR); else L[i]=CUR; save(); }
function shrink(f){ return new Promise(ok=>{ const fr=new FileReader(); fr.onload=()=>{ const im=new Image(); im.onload=()=>{ const m=900, r=Math.min(1,m/Math.max(im.width,im.height)), c=document.createElement("canvas"); c.width=Math.round(im.width*r); c.height=Math.round(im.height*r); c.getContext("2d").drawImage(im,0,0,c.width,c.height); ok(c.toDataURL("image/jpeg",0.8)); }; im.onerror=()=>ok(""); im.src=fr.result; }; fr.onerror=()=>ok(""); fr.readAsDataURL(f); }); }
document.addEventListener("change",async ev=>{ const t=ev.target; if(!t||!t.matches||!t.matches("[data-lpimadd]")||!CUR) return; const fs=[...t.files].filter(f=>/^image\//.test(f.type)); t.value=""; CUR.imgs=CUR.imgs||[]; for(const f of fs){ if(CUR.imgs.length>=4) break; const u=await shrink(f); if(u) CUR.imgs.push(u); } render(); });
document.addEventListener("click",async ev=>{ const t=ev.target; if(!t.closest) return;
  const imd=t.closest("[data-lpimdel]"); if(imd&&CUR){ (CUR.imgs||[]).splice(+imd.dataset.lpimdel,1); render(); return; }
  if(t.closest("[data-lptab]")) setTimeout(sync,30);
  if(!t.closest("#lpb")) return;
  const nc=t.closest("[data-lpnewcat]"); if(nc){ CUR=blank(); CUR.cat=nc.dataset.lpnewcat; SHOW="ed"; render(); window.scrollTo({top:0}); return; }
  if(t.closest("[data-lpnew]")){ CUR=blank(); SHOW="ed"; render(); return; }
  if(t.closest("[data-lpback]")){ SHOW="list"; render(); return; }
  const ed=t.closest("[data-lped]"); if(ed){ CUR=JSON.parse(JSON.stringify(lands()[+ed.dataset.lped])); SHOW="ed"; render(); return; }
  const sd=t.closest("[data-lpsend]"); if(sd){ sharePop(lands()[+sd.dataset.lpsend],false); return; }
  const cp=t.closest("[data-lpcp]"); if(cp){ const u=link(lands()[+cp.dataset.lpcp]); try{ await navigator.clipboard.writeText(u); okPop("링크를 복사했습니다",u); }catch(_){ prompt("링크",u); } return; }
  const dl=t.closest("[data-lpdel]"); if(dl){ const e=lands()[+dl.dataset.lpdel]; if(!confirm(`'${e.title||LP.CATS[e.cat].title}' 랜딩을 삭제할까요?${e.on?"\n공개 중인 링크도 다음 공개 때 사라집니다.":""}`)) return; lands().splice(+dl.dataset.lpdel,1); save(); render(); okPop("삭제했습니다"); return; }
  const c=t.closest("[data-lpcat]"); if(c){ CUR.cat=c.dataset.lpcat; CUR.title=""; CUR.sub=""; CUR.pts=["","",""]; CUR.faq=[]; CUR.color=""; render(); return; }
  const tp=t.closest("[data-lptpl]"); if(tp){ CUR.tpl=tp.dataset.lptpl; render(); return; }
  const im=t.closest("[data-lpimg]"); if(im){ CUR.img=im.dataset.lpimg; render(); return; }
  if(t.closest("[data-lpfqadd]")){ (CUR.faq=CUR.faq||[]).push(["",""]); render(); return; }
  const fd=t.closest("[data-lpfqdel]"); if(fd){ CUR.faq.splice(+fd.dataset.lpfqdel,1); render(); return; }
  if(t.closest("[data-lpsave]")){ keep(); okPop("저장했습니다",CUR.on?"공개 중인 페이지에 반영하려면 [수정 내용 공개]를 누르세요.":"아직 공개 전입니다."); return; }
  if(t.closest("[data-lppub]")){ publish(); return; } });
document.addEventListener("input",ev=>{ const t=ev.target; if(!t.closest||!t.closest("#lpb")||!CUR) return;
  if(t.dataset.lpf){ if(t.dataset.lpf==="simDate"){ const d8=String(t.value).replace(/\D/g,""); if(d8.length===8) t.value=`${d8.slice(0,4)}-${d8.slice(4,6)}-${d8.slice(6)}`; } CUR[t.dataset.lpf]=t.value; if(t.dataset.lpf==="simDate"){ const pn=t.closest(".panel"); if(pn) pn.classList.toggle("lpb-need",needSim(CUR)&&!ready(CUR)); } if(t.dataset.lpf==="sim"){ if(window.BOIT_AD) BOIT_AD.stamp(CUR,"lp"); const pn=t.closest(".panel"); if(pn) pn.classList.toggle("lpb-need",needSim(CUR)&&!ready(CUR)); } }
  if(t.dataset.lppt){ CUR.pts=CUR.pts||["","",""]; CUR.pts[+t.dataset.lppt]=t.value; }
  if(t.dataset.lpfq){ const [i,j]=t.dataset.lpfq.split(":"); CUR.faq[+i][+j]=t.value; }
  pv(); });
document.addEventListener("submit",ev=>{ if(ev.target.closest&&ev.target.closest("#lpb")){ ev.preventDefault(); okPop("미리보기입니다","실제 신청은 공개된 링크에서 받습니다."); } },true);
new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden","aria-selected"]});
const CSS=`#lpb{margin-top:12px}.lpb-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
#cs-pop .cp-box.lpsh{max-width:460px}.lpsh>p{display:flex;flex-direction:column;gap:8px;text-align:left!important;width:100%}.lpsh-l{font-size:12px;font-weight:700;color:#6B7672}.lpsh-m{display:block;white-space:pre-wrap;word-break:break-all;background:#F4F7F6;border:1px solid #E2E8E5;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.6;color:#18221F}.lpsh-n{font-size:12px;color:#B35C00;line-height:1.5}.lpsh .cp-btns{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}.lpsh .cp-btns .btn{width:100%;margin:0}.lpsh .cp-btns .btn:last-child{grid-column:1/-1;background:transparent;border-color:transparent;color:#6B7672;min-height:auto;padding:4px}.lpb-tx b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lpb-home{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:1100px){.lpb-home{grid-template-columns:1fr}}.lpb-box{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:12px}.lpb-bh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.lpb-bh b{font-size:16px}.lpb-bh em{font-style:normal;color:var(--brand,#0E7A5F);margin-left:2px}.lpb-bh small{color:var(--muted,#6B7672);font-size:12.5px}.lpb-ncats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.lpb-ncats button{display:flex;align-items:center;gap:8px;height:44px;padding:0 12px;border:1.5px solid #E2E8E5;border-radius:11px;background:#fff;font:inherit;cursor:pointer;text-align:left;color:inherit}.lpb-ncats button span{font-size:18px;line-height:1;flex:none;width:22px;text-align:center}.lpb-ncats button b{font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lpb-ncats button:hover{border-color:var(--lpc);background:color-mix(in srgb,var(--lpc) 7%,#fff)}.lpb-box .lpb-list .lpb-it{border-radius:12px;padding:10px 12px}.lpb-ac{display:flex;gap:6px;align-items:center}.lpb-del{color:#C92A2A!important;border-color:#F3C6C6!important;background:#fff!important}.lpb-none{padding:26px 10px;text-align:center;color:var(--muted,#6B7672);font-size:13.5px;line-height:1.6;border:1.5px dashed #DCE3E0;border-radius:12px}
.lpb-list{display:flex;flex-direction:column;gap:8px}.lpb-it{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--line);border-left:5px solid var(--lpc);border-radius:14px;padding:12px 14px}.lpb-ic{font-size:28px}.lpb-tx{flex:1;min-width:0;display:flex;flex-direction:column}.lpb-tx small{color:var(--muted)}.lpb-on{color:#0E7A5F;font-weight:800}.lpb-off{color:#9AA4A0}.lpb-ac{display:flex;gap:6px;align-items:center}
.lpb-empty{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;background:#fff;border:2px dashed #B7E1CF;border-radius:16px;padding:30px}
.lpb-ed{display:grid;grid-template-columns:minmax(0,1fr) 390px;gap:14px;align-items:start}.lpb-l{display:flex;flex-direction:column;gap:10px}.lpb-l h3{margin:0 0 8px;font-size:16px;display:flex;align-items:center;gap:8px}.lpb-l h3 i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#0E7A5F;color:#fff;font-size:13px;display:inline-flex;align-items:center;justify-content:center}
.lpb-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.lpb-cats button{display:flex;align-items:center;gap:6px;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:9px 10px;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer;text-align:left}.lpb-cats button.on{border-color:var(--lpc);background:color-mix(in srgb,var(--lpc) 10%,#fff);color:var(--lpc)}
.lpb-tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.lpb-tpls button{display:flex;flex-direction:column;gap:2px;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:10px;font:inherit;cursor:pointer;text-align:left}.lpb-tpls small{color:var(--muted);font-size:12px}.lpb-tpls button.on{border-color:#0E7A5F;background:#F0FAF5}
.lpb-imgs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lpb-imgs button{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer}.lpb-imgs button.on{border-color:#0E7A5F;background:#0E7A5F;color:#fff}.lpb-col{display:flex;gap:6px;align-items:center;margin-left:auto;font-weight:700}.lpb-col input{width:44px;height:32px;padding:0;border:0}
.lpb-l input,.lpb-l textarea{width:100%;box-sizing:border-box;font:inherit}.lpb-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.lpb-faq{display:flex;flex-direction:column;gap:4px;border:1px solid #EEF1EF;border-radius:10px;padding:8px;margin-top:6px}
.lpb-need{border:2px solid #E8590C!important;background:#FFF6EF!important}.lpb-req{font-size:12px;background:#E8590C;color:#fff;border-radius:6px;padding:2px 8px}.lpb-warn{background:#FFF3BF;border-radius:8px;padding:6px 8px}
.lpb-r{position:sticky;top:12px}.lpb-phone{border:10px solid #18221F;border-radius:34px;overflow:hidden;background:#fff;box-shadow:0 20px 40px rgba(0,0,0,.15)}.lpb-scr{height:720px;overflow:auto}
.lpb-l label{display:block;font-weight:800;color:#1F2A27;font-size:13.5px;margin:12px 0 5px}.lpb-l h3+label{margin-top:2px}.lpb-l input,.lpb-l textarea{color:#13231E;font-weight:600}
.lpb-pick{display:flex;flex-direction:column;gap:10px;padding:12px 14px!important}.lpb-row{display:grid;grid-template-columns:96px minmax(0,1fr);gap:8px;align-items:start}.lpb-rl{font-weight:800;font-size:13.5px;display:flex;align-items:center;gap:6px;padding-top:5px;white-space:nowrap}.lpb-rl i{font-style:normal;width:20px;height:20px;border-radius:50%;background:#0E7A5F;color:#fff;font-size:11.5px;display:inline-flex;align-items:center;justify-content:center}
.lpb-cats{display:flex!important;flex-wrap:wrap;gap:5px!important}.lpb-cats button{padding:5px 10px!important;border-radius:99px!important;font-size:13px!important;white-space:nowrap;gap:4px!important}
.lpb-tpls{display:flex!important;flex-wrap:wrap;gap:5px!important;align-items:center}.lpb-tpls button{padding:5px 12px!important;border-radius:99px!important;flex-direction:row!important;font-size:13px}.lpb-tdesc{flex-basis:100%;font-size:12px;color:var(--muted)}
.lpb-imgs button{padding:5px 12px!important;font-size:13px}.lpb-l>.panel{padding:12px 14px}.lpb-l h3{margin:0 0 6px!important}.lpb-l label{margin:8px 0 4px!important}
.lpb-ims{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.lpb-th{position:relative;width:64px;height:64px;border-radius:10px;overflow:hidden;border:1px solid var(--line)}.lpb-th img{width:100%;height:100%;object-fit:cover}.lpb-th button{position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;cursor:pointer;line-height:20px;padding:0}.lpb-l label.lpb-add{display:inline-flex!important;align-items:center;margin:0!important;border:1.5px dashed #9BB5AB;border-radius:10px;padding:0 14px;height:64px;font-size:13px;font-weight:700;color:#0E7A5F;cursor:pointer}.lpb-ims .note{flex-basis:100%;font-size:11.5px}
.lpb-l label.lpb-col{display:flex;margin:0 0 0 auto!important;font-size:13px}.lpb-l .lpb-col input{width:44px!important;height:32px!important;min-height:0!important;padding:0!important;border:0!important;border-radius:6px}.lpb-l input:not([type=color]):not([type=checkbox]){min-height:40px;padding:0 12px;border-radius:10px}
@media(max-width:700px){.lpb-row{grid-template-columns:1fr}}
@media(max-width:1000px){.lpb-ed{grid-template-columns:1fr}.lpb-r{position:static}}`;
setTimeout(sync,500);
window.BOIT_LPB={cur:()=>CUR};
})();

