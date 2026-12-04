/* 보잇 · 고객 상담신청 링크 (설계사 화면)
   - 고객관리 › [상담신청 링크]: 보험사(메리츠·KB) 골라 고객에게 링크 문자·카톡·QR 보내기, 동의 링크 설정
   - 고객 링크: boit.ai.kr/apply/?a=코드&i=mz|kb|mi
   - 고객이 boit.ai.kr/apply/?a=코드&i=보험사 에서 신청하면 boit_leads 에 저장(문자 없음) → 보험사 공식 인증 화면으로 이동
   - 설계사 보잇: 1분마다 가져와 '상담신청 DB'(LEADS, 고객목록과 별도)에 추가 · 추가/수정/삭제/고객으로 등록 → 여기서 1분마다 가져와 고객목록(구분: 가망)에 등록
   서버: server/apply.ts (Edge Function 'apply'), 표: server/apply.sql */
(function(){
  if(typeof CLOUD==="undefined") return;
  const BASE="https://boit.ai.kr/apply/?a=";
  const INS=[["mz","메리츠화재","내 조직코드 (숫자)"],["kb","KB손해보험","내 설계사(LC) 코드"]];
  const HOSTS=/(^|\.)(meritzfire\.com|kbinsure\.co\.kr|miraeasset\.com)$/i;
  const q=s=>document.querySelector(s);
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  let ROW=null;
  function linkOk(k,v){ v=String(v||"").trim(); if(!v) return true; if(k==="mz"&&/^\d{6,12}$/.test(v)) return true; if((k==="kb"||k==="mi")&&/^[a-z]?\d{6,8}$/i.test(v)) return true;
    try{ const u=new URL(v); return u.protocol==="https:"&&HOSTS.test(u.hostname); }catch(e){ return false; } }
  function newCode(){ const a="abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>a[x%a.length]).join(""); }

  /* ---- 화면 ---- */
  /* 2026-11-22: 고객관리에서 분리 → 왼쪽 메뉴 '상담신청' 화면(#leads-host)에 링크 설정 + 상담신청 DB */
  const host=q("#leads-host"), sec=q('section[data-view="leads"]'); if(!host) return;
  const pn=document.createElement("div"); pn.className="panel"; pn.id="apl"; pn.style.cssText="margin-top:14px;display:flex;flex-direction:column;gap:12px";
  pn.innerHTML=`<style>.apl-2col{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start}@media(max-width:900px){.apl-2col{grid-template-columns:1fr}}
    .apl-pvw{position:sticky;top:12px}.apl-phone{margin-top:6px;border:1px solid #E4E7EB;border-radius:22px;padding:14px 12px;background:#F4F6F8}.apl-bub{background:#fff;border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:13px;line-height:1.55;white-space:pre-wrap;word-break:break-all;box-shadow:0 1px 2px rgba(0,0,0,.06)}
    .apl-one{background:#EEF6FF;border:1px solid #C5DDF8;border-radius:12px;padding:10px 14px;font-size:13.5px;line-height:1.55;margin-bottom:14px}.apl-one a{font-weight:700}.apl-modes{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;margin-bottom:14px}.apl-mode{text-align:left;border:1.5px solid #D9DEE3;border-radius:12px;background:#fff;padding:12px 14px;cursor:pointer;display:flex;flex-direction:column;gap:3px;font:inherit;color:inherit}.apl-mode b{font-size:15px}.apl-mode span{font-size:12.5px;color:#6B7684}.apl-mode.on{border-color:#1B64DA;background:#EEF4FF;box-shadow:0 0 0 2px rgba(27,100,218,.12)}@media(max-width:560px){.apl-modes{grid-template-columns:1fr}}
    .apl-phone iframe{width:100%;height:560px;border:1px solid #E4E7EB;border-radius:14px;background:#fff}</style>
    <h2>고객 동의 링크 <span class="note" style="font-weight:400">설계를 원하거나 동의서를 요청한 고객에게 1:1로 보내는 보험사 보장분석 동의 링크 · 동의한 고객은 신청 DB에 기록됩니다</span></h2>
    <p class="note" style="margin:0">① 보험사 고르기 → ② 문구 확인 → ③ 오른쪽에서 고객 화면 확인 → ④ 그 고객에게 1:1로 문자·카톡 보내기. 고객이 동의하면 <b>신청 DB</b>에 기록됩니다.</p>
    <div id="apl-body"><p class="note" style="margin:0">불러오는 중…</p></div>`;
  host.append(pn);
  let LOADED=false; const onShow=()=>{ if(sec&&!sec.hidden){ drawLeads(); if(!LOADED){ LOADED=true; load(); } } };
  if(sec) new MutationObserver(onShow).observe(sec,{attributes:true,attributeFilter:["hidden"]});

  function bodyMsg(t){ q("#apl-body").innerHTML=`<p class="note err" style="margin:0">${esc(t)}</p>`; }
  async function load(){
    if(ME.demo||!CLOUD.user||!CLOUD.sb) return bodyMsg("체험 화면에서는 링크를 만들 수 없습니다. 회원가입(로그인) 후 쓸 수 있습니다.");
    const u=CLOUD.user; if(!(u.phone&&u.phone_confirmed_at)) return bodyMsg("링크를 만들려면 휴대폰 인증이 필요합니다. 휴대폰 인증을 마친 회원만 만들 수 있습니다.");
    let {data,error}=await CLOUD.sb.from("boit_apply").select("*").eq("user_id",u.id).maybeSingle();
    if(error) return bodyMsg("불러오지 못했습니다: "+error.message);
    if(!data){ const org=[ME.company,ME.branch].filter(Boolean).join(" ");
      for(let i=0;i<3&&!data;i++){ const r=await CLOUD.sb.from("boit_apply").insert({user_id:u.id,code:newCode(),name:(ME.name||"").slice(0,20),org:org.slice(0,60),show:[]}).select().maybeSingle(); if(r.error&&!/duplicate|unique/i.test(r.error.message)) return bodyMsg("만들지 못했습니다: "+r.error.message); data=r.data; } }
    ROW=data; draw();
  }
  let PICK="", CPH="", CNM="";
  const urlOf=k=>BASE+ROW.code+(k?"&i="+k:"");
  const insName=k=>(INS.find(x=>x[0]===k)||[])[1]||"";
  // 보낼 수 있는 보험사: 메리츠(조직코드·링크), KB(LC 코드·링크)
  const usable=(k,v)=>{ v=String(v||"").trim(); if(!v) return false; if(k==="mi") return /^https:/i.test(v); return true; };
  /* 보낼 문구: 설계사가 고칠 수 있는 틀(이 기기에 저장). {고객}·{설계사}·{보험사}·{링크}는 자동으로 바뀜 (2026-11-22) */
  const TPL={ins:["boit_apl_tpl_v1","{고객}안녕하세요. {설계사}입니다.\n요청하신 보장분석(보험 설계) 동의 링크를 보내드립니다.\n이름·휴대폰 입력 후, 보장분석 동의는 {보험사} 공식 화면에서 본인인증으로 진행됩니다.\n{링크}"],
    lp:["boit_apl_ltpl_v1","{설계사}입니다.\n보험 상담이 필요하시면 아래 링크로 신청해 주세요. 확인 후 직접 연락드립니다.\n{링크}"]};
  let MODE="ins"; /* 2026-12-04 대표 결정: 이 화면은 1:1 고객 동의 전용(광고 아님 → 심의 불필요). 공개 상담 유입은 이벤트·홍보 랜딩으로 */
  const tplGet=()=>{ const [k,d]=TPL[MODE]; try{ return localStorage.getItem(k)||d; }catch(e){ return d; } };
  const tplSet=v=>{ const [k,d]=TPL[MODE]; try{ if(v&&v!==d) localStorage.setItem(k,v); else localStorage.removeItem(k); }catch(e){} };
  const curUrl=()=>MODE==="lp"?urlOf(""):urlOf(PICK);
  const curNm=()=>{ const i=q("#apl-name"); return i?i.value.trim():ROW.name||""; }, curOrg=()=>{ const i=q("#apl-org"); return i?i.value.trim():ROW.org||""; };
  function msgText(){ const nm=curNm(), who=[curOrg(),nm?nm+" 설계사":""].filter(Boolean).join(" "), u=curUrl();
    let t=tplGet().replace(/\{고객\}/g,MODE==="ins"&&CNM?CNM+"님, ":"").replace(/\{설계사\}/g,who).replace(/\{보험사\}/g,insName(PICK)).replace(/\{링크\}/g,u);
    if(!t.includes(u)) t+="\n"+u; return t; }
  /* 오른쪽 미리보기의 신청 페이지에 저장 전 이름·소속을 바로 보여 줌 (같은 boit.ai.kr 주소라 가능) */
  function ifrPv(){ const f=q("#apl-ifr"); try{ const d=f&&f.contentDocument, $=id=>d&&d.getElementById(id); if(!$("advNm")||!$("advNm").textContent) return;
    const nm=curNm()||"설계사"; $("advNm").textContent=nm+" 설계사"; $("advOrg").textContent=curOrg();
    const av=$("advAv"), ph=typeof ME!=="undefined"&&ME.photo; if(ph){ let im=av.querySelector("img"); if(!im){ av.textContent=""; im=d.createElement("img"); im.alt=""; im.style.cssText="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block"; av.style.overflow="hidden"; av.appendChild(im); } if(im.src!==ph) im.src=ph; } else if(!av.querySelector("img")) av.textContent=nm.slice(0,1); }catch(e){} }
  function draw(){
    const r=ROW, L=r.links||{};
    if(PICK&&!usable(PICK,L[PICK])) PICK="";
    if(!PICK){ const f=INS.find(x=>usable(x[0],L[x[0]])); PICK=f?f[0]:""; }
    const lp=MODE==="lp", ok=lp||PICK;
    const nameOrg=`<div class="fgrid2"><div class="field"><label for="apl-name">고객 화면에 보일 이름</label><input id="apl-name" maxlength="20" value="${esc(r.name)}"></div>
          <div class="field"><label for="apl-org">소속</label><input id="apl-org" maxlength="60" value="${esc(r.org)}" placeholder="예) 미래에셋금융서비스 그로우사업부 다온지사"></div></div>`;
    const SETBOX=lp?`<details ${ok?"":"open"} style="border-top:1px solid #E4E7EB;padding-top:10px"><summary style="cursor:pointer;font-weight:700;font-size:14px">${lp?"내 보험사 코드 설정":"내 보험사 코드·이름 설정"}</summary>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
        ${lp?"":nameOrg}
        ${INS.map(([k,n,ph])=>`<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span style="min-width:110px;font-weight:600">${n}</span>
          <input class="apl-link" data-k="${k}" style="flex:1;min-width:220px;height:42px;border:1px solid #D9DEE3;border-radius:10px;padding:0 12px;font-size:14px;background:#fff" placeholder="${esc(ph)}" value="${esc(L[k]||"")}"></div>`).join("")}
        <div style="background:#FFF8E6;border:1px solid #F3DFA8;border-radius:10px;padding:8px 12px;font-size:12.5px;line-height:1.6;color:#5A4A1A"><b>왜 넣나요?</b> 코드를 넣으면 고객 동의가 <b>각 보험사에 내 담당으로 연결되어 저장</b>됩니다. 동의는 보험사 공식 화면에서 본인인증으로 진행되고, 보험사는 이 코드로 어느 설계사의 고객인지 구분합니다.<br>· <b>메리츠</b> 조직코드 → 링크에 미리 들어가 고객은 입력할 필요 없음<br>· <b>KB</b> 설계사(LC) 코드 → 보험사가 미리 채우기를 막아, 고객 화면에 코드와 [복사] 버튼을 보여 줌</div>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="apl-on" ${r.active?"checked":""}>신청 받기 (끄면 내 링크가 모두 잠시 멈춥니다)</label>
        <div class="row"><button class="btn primary" type="button" ${lp?'data-aplsave="1"':'id="apl-save"'}>설정 저장</button></div></div></details>`:`<details class="apl-setsm" ${ok?"":"open"} style="margin-top:8px;font-size:13px"><summary style="cursor:pointer;color:var(--muted,#6B7672);font-size:12.5px;font-weight:600">${lp?"내 보험사 코드 설정":"⚙ 내 보험사 코드·이름 설정"}</summary>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
        ${lp?"":nameOrg}
        ${INS.map(([k,n,ph])=>`<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><span style="min-width:110px;font-weight:600">${n}</span>
          <input class="apl-link" data-k="${k}" style="flex:1;min-width:220px;height:42px;border:1px solid #D9DEE3;border-radius:10px;padding:0 12px;font-size:14px;background:#fff" placeholder="${esc(ph)}" value="${esc(L[k]||"")}"></div>`).join("")}
        <div style="background:#FFF8E6;border:1px solid #F3DFA8;border-radius:10px;padding:8px 12px;font-size:12.5px;line-height:1.6;color:#5A4A1A"><b>왜 넣나요?</b> 코드를 넣으면 고객 동의가 <b>각 보험사에 내 담당으로 연결되어 저장</b>됩니다. 동의는 보험사 공식 화면에서 본인인증으로 진행되고, 보험사는 이 코드로 어느 설계사의 고객인지 구분합니다.<br>· <b>메리츠</b> 조직코드 → 링크에 미리 들어가 고객은 입력할 필요 없음<br>· <b>KB</b> 설계사(LC) 코드 → 보험사가 미리 채우기를 막아, 고객 화면에 코드와 [복사] 버튼을 보여 줌</div>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="apl-on" ${r.active?"checked":""}>신청 받기 (끄면 내 링크가 모두 잠시 멈춥니다)</label>
        <div class="row"><button class="btn primary" type="button" ${lp?'data-aplsave="1"':'id="apl-save"'}>설정 저장</button></div></div></details>`;
    const tplBox=`<div class="field" style="margin-top:8px"><label for="apl-tpl">${lp?"홍보 문구 (블로그·인스타·문자 서명에 붙여넣기)":"고객에게 갈 문자 내용"} — 고칠 수 있음</label><textarea id="apl-tpl" rows="6" style="font-size:13.5px;line-height:1.55">${esc(tplGet())}</textarea>
          <p class="note" style="margin:4px 0 0">${lp?"":"<b>{고객}</b> 고객 이름 · "}<b>{설계사}</b> 소속·이름 · ${lp?"":"<b>{보험사}</b> 고른 보험사 · "}<b>{링크}</b> 신청 주소 — 자동으로 바뀝니다 · 이 기기에 저장 <button class="lnk" type="button" id="apl-tplreset">기본 문구로</button></p></div>`;
    q("#apl-body").innerHTML=`
      <div class="apl-one">🔒 <b>1:1 전용 링크</b> — 설계를 원하는 고객, 동의서를 보내 달라고 한 고객에게만 보내세요. 블로그·오픈채팅·단체문자에 올리면 광고가 되어 심의가 필요합니다. 여러 사람에게 알릴 때는 <a href="#" data-lptab="event">이벤트 페이지</a>·<a href="#" data-lptab="lp">홍보 랜딩</a>을 쓰세요.</div>
      <div class="apl-2col"><div style="display:flex;flex-direction:column;gap:10px">
      ${lp?`<div><b style="font-size:14px">1. 페이지에 보일 내 정보</b><div style="margin-top:8px">${nameOrg}</div>
          <div class="row" style="gap:8px;margin-top:8px;align-items:center"><button class="btn primary" type="button" id="apl-save">저장 (고객 화면에 반영)</button><span class="note">저장 전에는 오른쪽 미리보기에만 보입니다.</span></div></div>
        <div><b style="font-size:14px">2. 홍보 문구·주소</b>${tplBox}
          <div class="note" style="word-break:break-all;margin-top:6px">주소: ${esc(urlOf(""))}</div>
          <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn primary" type="button" id="apl-copy">문구 복사</button><button class="btn" type="button" id="apl-lcopy">주소만 복사</button><button class="btn" type="button" id="apl-qr">QR 보기</button><a class="btn" href="${esc(urlOf(""))}" target="_blank" rel="noopener">새 창으로 열기</a></div>
          <p class="note" style="margin:6px 0 0">이 페이지는 상담 신청만 받습니다 (보험사 인증 없음). 신청은 신청 DB 탭으로 들어옵니다. 상품 광고 문구를 넣으려면 소속 GA·협회 심의가 필요합니다.</p></div>`
      :`<div><b style="font-size:14px">1. 보낼 보험사 고르기</b>
        <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">${INS.map(([k,n])=>`<button type="button" class="btn ${PICK===k?"primary":""}" data-apk="${k}" ${usable(k,L[k])?"":"disabled"}>${n}${usable(k,L[k])?"":L[k]?" (동의 화면 주소 확인 중)":" (미등록)"}</button>`).join("")}</div>
        <p class="note" style="margin:6px 0 0;font-size:12.5px">✅ 내 보험사 코드를 넣어 두면 고객 동의가 <b>각 보험사에 내 담당으로 연결되어 저장</b>됩니다.</p>
        ${SETBOX}</div>
      ${PICK?`<div><b style="font-size:14px">2. 고객에게 보내기</b>
        <div class="fgrid2" style="margin-top:8px"><div class="field"><label for="apl-cnm">고객 이름 (선택)</label><input id="apl-cnm" maxlength="20" value="${esc(CNM)}" list="dl-cust" autocomplete="off"></div>
          <div class="field"><label for="apl-cph">고객 휴대폰</label><input id="apl-cph" inputmode="tel" maxlength="13" placeholder="010-0000-0000" value="${esc(CPH)}" autocomplete="off"></div></div>
        ${tplBox}
        <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn primary" type="button" id="apl-send">문자 보내기</button><button class="btn" type="button" id="apl-copy">문구 복사 (카톡)</button><button class="btn" type="button" id="apl-lcopy">링크만 복사</button><button class="btn" type="button" id="apl-qr">QR 보기</button><a class="btn" href="${esc(urlOf(PICK))}" target="_blank" rel="noopener">새 창으로 열기</a></div>
        <div id="apl-gate" class="note" style="margin:6px 0 0"></div></div>`
      :`<p class="note err" style="margin:0">위 [⚙ 내 보험사 코드·이름 설정]에 코드를 입력하면 보낼 수 있습니다.</p>`}`}
        <div id="apl-qrbox" hidden style="text-align:center"><div id="apl-qrc" style="display:inline-block;padding:10px;background:#fff"></div><div><button class="btn" type="button" id="apl-qrsave">QR 이미지 저장</button></div></div>
      </div>
      <div class="apl-pvw"><b style="font-size:13px">미리보기 — 고객이 보는 화면</b>${ok?`<div class="apl-phone"><div class="apl-bub" id="apl-pv">${esc(msgText())}</div><p class="note" style="margin:8px 0 4px;text-align:center">링크를 누르면 ↓</p><iframe id="apl-ifr" src="${esc(curUrl())}" title="고객 신청 화면 미리보기"></iframe></div>`:`<p class="note">보험사 코드를 등록하면 여기에 보입니다.</p>`}</div></div>
      ${lp?SETBOX:""}
      <span class="note" id="apl-msg"></span>`;
    document.querySelectorAll("[data-apm]").forEach(b=>b.onclick=()=>{ keep(); MODE=b.dataset.apm; try{ localStorage.setItem("boit_apl_mode",MODE); }catch(e){} draw(); });
    document.querySelectorAll("[data-apk]").forEach(b=>b.onclick=()=>{ PICK=b.dataset.apk; keep(); draw(); });
    document.querySelectorAll("#apl-save,[data-aplsave]").forEach(b=>b.onclick=save);
    const cp=(t,m)=>{ const ta=document.createElement("textarea"); ta.value=t; ta.style.cssText="position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); let ok2=false; try{ ok2=document.execCommand("copy"); }catch(e){} ta.remove(); if(!ok2&&navigator.clipboard) navigator.clipboard.writeText(t); q("#apl-msg").textContent=m; };
    if(!ok) return;
    const pv=()=>{ q("#apl-pv").textContent=msgText(); };
    const ifr=q("#apl-ifr"); if(ifr) ifr.onload=()=>{ ifrPv(); setTimeout(ifrPv,800); setTimeout(ifrPv,2000); };
    ["#apl-name","#apl-org"].forEach(s=>{ const i=q(s); if(i) i.addEventListener("input",()=>{ pv(); ifrPv(); }); });
    q("#apl-tpl").oninput=e=>{ tplSet(e.target.value); pv(); };
    q("#apl-tplreset").onclick=()=>{ tplSet(""); q("#apl-tpl").value=TPL[MODE][1]; pv(); };
    q("#apl-copy").onclick=()=>cp(msgText(),lp?"문구를 복사했습니다. 블로그·인스타·문자 서명에 붙여넣으세요.":"문구를 복사했습니다. 카카오톡·문자에 붙여넣으세요.");
    q("#apl-lcopy").onclick=()=>cp(curUrl(),lp?"랜딩페이지 주소를 복사했습니다.":"링크를 복사했습니다.");
    q("#apl-qr").onclick=()=>{ const b=q("#apl-qrbox"); b.hidden=!b.hidden; if(!b.hidden) qr(curUrl(),"#apl-qrc",200); };
    q("#apl-qrsave").onclick=()=>qr(curUrl(),null,1000).then(c=>{ if(!c) return; const a=document.createElement("a"); a.href=c.toDataURL("image/png"); a.download=`상담신청_${lp?"랜딩페이지":insName(PICK)}_${ROW.name||"보잇"}.png`; document.body.appendChild(a); a.click(); a.remove(); });
    if(lp) return;
    q("#apl-cph").oninput=e=>{ e.target.value=fmtPhone(e.target.value); CPH=e.target.value; };
    q("#apl-cnm").oninput=e=>{ CNM=e.target.value.trim(); const c=CUSTOMERS.find(x=>x.name===CNM&&x.phone); if(c&&!digits(CPH)){ CPH=fmtPhone(c.phone); q("#apl-cph").value=CPH; } pv(); };
    q("#apl-send").onclick=()=>{ const ph=digits(CPH); if(!/^01\d{8,9}$/.test(ph)){ q("#apl-msg").textContent="고객 휴대폰번호를 입력하세요."; q("#apl-cph").focus(); return; }
      const g=q("#apl-gate"); g.innerHTML="";
      if(typeof smsGate==="function") smsGate({cost:(typeof SMS_PRICE!=="undefined"&&SMS_PRICE.lms)||45,memo:`상담신청 링크(${insName(PICK)})`,el:g,text:msgText(),phone:ph});
      else location.href=`sms:${ph}?body=${encodeURIComponent(msgText())}`; };
  }
  function keep(){ const a=q("#apl-cph"), b=q("#apl-cnm"); if(a) CPH=a.value; if(b) CNM=b.value.trim(); }
  function libQR(){ return window.QRCode?Promise.resolve():new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"; s.onload=ok; s.onerror=no; document.head.appendChild(s); }); }
  function qr(text,sel,size){ return libQR().then(()=>{ const box=sel?q(sel):document.createElement("div"); box.innerHTML=""; if(!sel){ box.style.cssText="position:fixed;left:-9999px"; document.body.appendChild(box); }
      new QRCode(box,{text,width:size,height:size,correctLevel:QRCode.CorrectLevel.M});
      return new Promise(r=>setTimeout(()=>{ const c=box.querySelector("canvas"); if(!sel) box.remove(); r(c); },120)); })
    .catch(()=>{ q("#apl-msg").textContent="QR을 만들지 못했습니다. 새로고침 후 다시 시도하세요."; return null; }); }
  async function save(){
    const m=q("#apl-msg"), links={}; let bad="";
    document.querySelectorAll(".apl-link").forEach(i=>{ const k=i.dataset.k, v=i.value.trim(); if(!linkOk(k,v)) bad=bad||insName(k); if(v) links[k]=v; });
    if(bad){ m.textContent=bad+" 링크가 공식 주소(https)가 아닙니다. 다시 확인해 주세요."; return; }
    const name=curNm(); if(name.length<2){ m.textContent="고객 화면에 보일 이름을 입력하세요."; return; }
    keep(); m.textContent="저장 중…";
    const {data,error}=await CLOUD.sb.from("boit_apply").update({name,org:curOrg(),links,show:Object.keys(links),active:q("#apl-on").checked,updated_at:new Date().toISOString()}).eq("user_id",CLOUD.user.id).select().maybeSingle();
    if(error){ m.textContent="저장하지 못했습니다: "+error.message; return; }
    ROW=data; draw(); q("#apl-msg").textContent="설정을 저장했습니다.";
  }
  /* ---- 상담신청 DB: 고객목록과 따로 관리 (추가·수정·삭제·고객으로 등록) ---- */
  const PRODS=["간병인","치매치료","치아","펫","암","건강종합","어린이","운전자","화재","연금"];
  const LSTAT=["신규","연락함","상담중","고객등록","보류"];
  const LSEL=new Set(); let LEDIT=null, LQ="";
  const nextLeadId=()=>LEADS.reduce((m,x)=>Math.max(m,+x.id||0),0)+1;
  const lp=document.createElement("div"); lp.className="panel"; lp.id="leads"; lp.style.cssText="margin-top:14px";
  pn.before(lp); /* 들어온 상담이 먼저, 링크 설정은 아래 */
  function drawLeads(){
    const qd=LQ.replace(/\D/g,""), list=LEADS.filter(x=>!LQ||x.name.includes(LQ)||(qd&&String(x.phone).replace(/\D/g,"").includes(qd)));
    const nNew=LEADS.filter(x=>x.status==="신규").length, n=LSEL.size;
    { const bd=document.getElementById("nav-leadn"); if(bd){ bd.hidden=!nNew; bd.textContent=nNew?String(nNew):""; } } document.querySelectorAll(".lp-dbn").forEach(x=>{ x.hidden=!nNew; x.textContent=nNew?String(nNew):""; });
    const f=LEDIT?(LEDIT==="new"?{name:"",phone:"",products:[],ins:"",status:"신규",memo:"",date:today()}:LEADS.find(x=>x.id===LEDIT)):null;
    const sdt=d=>{ const m=String(d||"").match(/^(\d{4})-(\d{2})-(\d{2})/); return m?(m[1]===today().slice(0,4)?`${m[2]}.${m[3]}`:`${m[1].slice(2)}.${m[2]}.${m[3]}`):String(d||""); };
    const td=(v,c="")=>`<td${c?` class="${c}"`:""} title="${esc(v)}">${esc(v)}</td>`;
    lp.innerHTML=`<style>
#leads{padding:14px 16px}
#leads .ld-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
#leads .ld-bar h2{margin:0;font-size:17px;white-space:nowrap}
#leads .ld-bar h2 .note{font-weight:500;font-size:13px}
#leads .ld-bar .ld-q{width:220px;height:34px;min-height:34px;padding:0 10px;font-size:13.5px}
#leads .ld-bar .ld-hint{font-size:12.5px;color:#667085;white-space:nowrap}
#leads .ld-bar .ld-btns{margin-left:auto;display:flex;gap:6px}
#leads .ld-bar .btn{height:34px;min-height:34px;padding:0 12px;font-size:13.5px}
#leads .ld-tbl{overflow-x:auto;border:1px solid #E4E7EC;border-radius:8px}
#leads .ld-tbl table{table-layout:fixed;width:100%;min-width:720px;border-collapse:collapse;font-size:13.5px}
#leads .ld-tbl th{background:#F7F9FA;font-weight:600;color:#475467;height:34px;padding:0 8px;text-align:left;border-bottom:1px solid #E4E7EC;white-space:nowrap}
#leads .ld-tbl td{height:36px;padding:0 8px;border-bottom:1px solid #F0F2F5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
#leads .ld-tbl tr:last-child td{border-bottom:0}
#leads .ld-tbl tr.sel td{background:#F0FAF6}
#leads .ld-tbl th:first-child,#leads .ld-tbl td:first-child{text-align:center;padding:0}
#leads .ld-tbl td.num{font-variant-numeric:tabular-nums}
#leads .ld-tbl td.ld-empty{text-align:center;color:#667085;height:44px;white-space:normal}
#leads .ld-tbl .lnk{font-size:13px}
#leads .ld-form{margin:0 0 8px;padding:10px 12px;background:#F7F9FA;border:1px solid #E4E7EC;border-radius:8px;display:flex;flex-direction:column;gap:8px}
#leads .ld-fg{display:grid;grid-template-columns:110px 140px 140px 100px 150px minmax(0,1fr);gap:8px}
#leads .ld-fg .field label{font-size:12.5px;margin-bottom:2px}
#leads .ld-form input,#leads .ld-form select{height:34px;min-height:34px;font-size:13.5px}
#leads .ld-ps{display:flex;gap:4px 12px;flex-wrap:wrap;font-size:13.5px;align-items:center}
#leads .ld-ps label{display:flex;gap:4px;align-items:center}
@media(max-width:900px){#leads .ld-fg{grid-template-columns:1fr 1fr}#leads .ld-bar .ld-q{width:100%}#leads .ld-bar .ld-btns{margin-left:0}#leads .ld-bar .ld-hint{display:none}}
</style>
      <div class="ld-bar"><h2>상담신청 DB <span class="note">${LEADS.length}건${nNew?` · 신규 <b>${nNew}</b>`:""}</span></h2>
        <input id="ld-q" class="ld-q" placeholder="이름 · 전화번호 뒷자리" value="${esc(LQ)}" autocomplete="off">
        <span class="ld-hint">[고객으로 등록]해야 고객목록에 들어갑니다</span>
        <div class="ld-btns"><button class="btn" type="button" data-ld="add">추가</button><button class="btn" type="button" data-ld="tocust" ${n?"":"disabled"}>고객으로 등록${n?` (${n})`:""}</button><button class="btn" type="button" data-ld="del" ${n?"":"disabled"} style="color:#b42318">삭제</button></div></div>
      ${f?`<div class="ld-form"><b style="font-size:14px">${LEDIT==="new"?"상담접수 추가":"상담접수 수정"}</b>
        <div class="ld-fg"><div class="field"><label for="ld-name">이름</label><input id="ld-name" maxlength="20" value="${esc(f.name)}"></div>
          <div class="field"><label for="ld-phone">휴대폰</label><input id="ld-phone" inputmode="tel" maxlength="13" value="${esc(f.phone)}"></div>
          <div class="field"><label for="ld-date">접수일</label><input id="ld-date" type="date" value="${esc(f.date)}"></div>
          <div class="field"><label for="ld-status">상태</label><select id="ld-status">${LSTAT.map(s=>`<option ${s===f.status?"selected":""}>${s}</option>`).join("")}</select></div>
          <div class="field"><label for="ld-ins">보험사</label><select id="ld-ins">${["","메리츠화재","KB손해보험","미래에셋생명"].map(s=>`<option value="${s}" ${s===(f.ins||"")?"selected":""}>${s||"선택 안 함"}</option>`).join("")}</select></div>
          <div class="field"><label for="ld-memo">메모</label><input id="ld-memo" maxlength="200" value="${esc(f.memo||"")}"></div></div>
        <div class="ld-ps"><b style="font-size:12.5px;color:#475467">상담 상품</b>${PRODS.map(p=>`<label><input type="checkbox" class="ld-p" value="${p}" ${(f.products||[]).includes(p)?"checked":""}>${p}</label>`).join("")}</div>
        <div class="row" style="gap:6px"><button class="btn primary" type="button" data-ld="save">저장</button><button class="btn" type="button" data-ld="cancel">취소</button><span class="note err" id="ld-msg"></span></div></div>`:""}
      <div class="ld-tbl"><table><colgroup><col style="width:34px"><col style="width:70px"><col style="width:84px"><col style="width:124px"><col style="width:150px"><col><col style="width:104px"><col style="width:72px"><col><col style="width:82px"></colgroup>
        <thead><tr><th><input type="checkbox" data-ld="all" aria-label="모두 선택" ${list.length&&list.every(x=>LSEL.has(x.id))?"checked":""}></th><th>접수일</th><th>이름</th><th>휴대폰</th><th>출처</th><th>상담 상품</th><th>보험사</th><th>상태</th><th>메모</th><th></th></tr></thead>
        <tbody>${list.length?list.map(x=>`<tr class="${LSEL.has(x.id)?"sel":""}"><td><input type="checkbox" data-lsel="${x.id}" ${LSEL.has(x.id)?"checked":""} aria-label="${esc(x.name)} 선택"></td><td class="num" title="${esc(x.date)}">${esc(sdt(x.date))}</td><td title="${esc(x.name)}"><b>${esc(x.name)}</b></td>${td(x.phone,"num")}${td(x.src||"직접 입력")}${td((x.products||[]).join("·"))}${td(x.ins||"")}<td>${x.status==="신규"?"<b>신규</b>":esc(x.status)}</td>${td(x.memo||"")}<td><button class="lnk" type="button" data-ledit="${x.id}">수정</button> · <button class="lnk" type="button" data-ldel="${x.id}">삭제</button></td></tr>`).join("")
          :`<tr><td class="ld-empty" colspan="10">${LEADS.length?"검색 결과가 없습니다.":"아직 들어온 신청이 없습니다. [고객 동의 링크]·[홍보 랜딩]·[이벤트 페이지] 링크를 고객에게 보내면 여기에 쌓입니다."}</td></tr>`}</tbody></table></div>
      <span class="note" id="ld-out"></span>`;
    const qi=q("#ld-q"); if(qi) qi.oninput=e=>{ LQ=e.target.value.trim(); const p=e.target.selectionStart; drawLeads(); const n2=q("#ld-q"); n2.focus(); try{ n2.setSelectionRange(p,p); }catch(_){} };
    const ph=q("#ld-phone"); if(ph) ph.oninput=e=>{ e.target.value=fmtPhone(e.target.value); };
  }
  function delLeads(ids){ const names=LEADS.filter(x=>ids.includes(x.id)).map(x=>x.name);
    if(!names.length||!confirm(`${names.slice(0,3).join(", ")}${names.length>3?` 외 ${names.length-3}명`:""} 상담접수를 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const k=LEADS.filter(x=>!ids.includes(x.id)); LEADS.splice(0,LEADS.length,...k); ids.forEach(i=>LSEL.delete(i)); if(ids.includes(LEDIT)) LEDIT=null; drawLeads(); }
  function toCustomers(ids){ let add=0, upd=0;
    LEADS.filter(x=>ids.includes(x.id)).forEach(x=>{ const d=String(x.phone).replace(/\D/g,""), line=`상담접수 ${x.date}${x.ins?"("+x.ins+")":""}: ${(x.products||[]).join("·")}${x.memo?" / "+x.memo:""}`;
      const c=d&&CUSTOMERS.find(c=>String(c.phone||"").replace(/\D/g,"")===d);
      if(c){ c.memo=(c.memo?c.memo+"\n":"")+line; upd++; } else { CUSTOMERS.unshift({id:nextCustId(),name:x.name,type:"가망",birth:"",phone:fmtPhone(d),addr1:"",addr2:"",memo:line,src:"상담접수"}); add++; }
      x.status="고객등록"; });
    LSEL.clear(); const dl=q("#dl-cust"); if(dl) dl.innerHTML=""; if(typeof renderCustomers==="function") renderCustomers(); else drawLeads();
    const o=q("#ld-out"); if(o) o.textContent=`고객목록에 새로 ${add}명 등록${upd?`, 기존 고객 ${upd}명은 메모에 추가`:""}했습니다.`; }
  lp.addEventListener("change",e=>{ const c=e.target.closest("[data-lsel]"); if(c){ const id=+c.dataset.lsel; c.checked?LSEL.add(id):LSEL.delete(id); drawLeads(); return; }
    if(e.target.closest('[data-ld="all"]')){ const on=e.target.checked; lp.querySelectorAll("[data-lsel]").forEach(x=>{ const id=+x.dataset.lsel; on?LSEL.add(id):LSEL.delete(id); }); drawLeads(); } });
  lp.addEventListener("click",e=>{ const b=e.target.closest("[data-ld],[data-ledit],[data-ldel]"); if(!b||b.matches('[data-ld="all"]')) return;
    if(b.dataset.ledit){ LEDIT=+b.dataset.ledit; drawLeads(); return; }
    if(b.dataset.ldel){ delLeads([+b.dataset.ldel]); return; }
    const a=b.dataset.ld;
    if(a==="add"){ LEDIT="new"; drawLeads(); q("#ld-name").focus(); }
    else if(a==="cancel"){ LEDIT=null; drawLeads(); }
    else if(a==="del") delLeads([...LSEL]);
    else if(a==="tocust") toCustomers([...LSEL]);
    else if(a==="save"){ const nm=q("#ld-name").value.trim(), ph=q("#ld-phone").value, m=q("#ld-msg");
      if(nm.length<2){ m.textContent="이름을 입력하세요."; return; } if(ph&&!/^01\d{8,9}$/.test(ph.replace(/\D/g,""))){ m.textContent="휴대폰번호를 확인하세요."; return; }
      const v={name:nm,phone:fmtPhone(ph),date:q("#ld-date").value||today(),status:q("#ld-status").value,products:[...lp.querySelectorAll(".ld-p:checked")].map(x=>x.value),ins:q("#ld-ins").value,memo:q("#ld-memo").value.trim()};
      if(LEDIT==="new") LEADS.unshift({id:nextLeadId(),src:"직접입력",...v}); else Object.assign(LEADS.find(x=>x.id===LEDIT)||{},v);
      LEDIT=null; drawLeads(); } });
  if(typeof renderCustomers==="function"){ const orig=renderCustomers; window.renderCustomers=renderCustomers=function(){ orig.apply(this,arguments); drawLeads(); }; }
  drawLeads();

  /* ---- 신청 가져오기: 상담신청 DB에 추가 (고객목록에는 자동으로 넣지 않음) ---- */
  let pulling=false;
  async function pull(){
    if(pulling||ME.demo||!CLOUD.user||!CLOUD.sb) return; pulling=true;
    try{
      let {data,error}=await CLOUD.sb.from("boit_leads").select("id,name,phone,products,ins,created_at,src,ref,ev").eq("taken",false).order("created_at").limit(100);
      if(error&&/ev/.test(error.message||"")) ({data,error}=await CLOUD.sb.from("boit_leads").select("id,name,phone,products,ins,created_at,src,ref").eq("taken",false).order("created_at").limit(100)); /* ev 칸 생기기 전 대비 */
      if(error||!data||!data.length) return;
      let added=0;
      for(const L of data){
        if(LEADS.some(x=>x.srv===L.id)) continue;
        const day=new Date(new Date(L.created_at).getTime()+9*3600e3).toISOString().slice(0,10);
        LEADS.unshift({id:nextLeadId(),srv:L.id,name:L.name,phone:fmtPhone(String(L.phone)),products:L.products||[],ins:L.ins||"",date:day,status:"신규",memo:L.ref?`소개 코드 ${L.ref}`:"",src:L.src||(L.ins?"고객 동의 링크":"상담신청 링크"),ev:L.ev||""}); added++;
      }
      if(added){ await cloudSave(true); if(CLOUD.last!==JSON.stringify(cloudSnap())) return; } // 저장 실패·대기 → 다음 번에 다시
      await CLOUD.sb.from("boit_leads").update({taken:true}).in("id",data.map(x=>x.id));
      drawLeads();
      if(added) cloudBadge(`새 상담접수 ${added}건 — 왼쪽 메뉴 상담신청`);
    }catch(e){ /* 다음 번에 다시 */ } finally{ pulling=false; }
  }
  setInterval(pull,60000);
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) pull(); });
  const t=setInterval(()=>{ if(CLOUD.user&&CLOUD.last){ clearInterval(t); pull(); drawLeads(); } },2000);
  window.boitApplyPull=pull;
  onShow();
})();
