/* 보잇 · 관계 고객 (2026-12-03 대표 요청: 가족·친구·소개 등 서로 연관된 고객 표시)
   - 고객 상세 '관계' 줄: 연결된 고객을 칩으로 표시(누르면 그 고객으로 이동), [+ 연결]로 이름·전화 뒷자리 검색 → 관계 선택
   - 양쪽에 함께 저장: 부모↔자녀, 소개해 줌↔소개받음 처럼 반대 관계를 자동으로 넣음
   - 같은 휴대폰 번호 또는 같은 주소인 고객은 '가족일 수 있음'으로 추천 → [연결] 한 번
   - 고객 목록 이름 옆에 연결 수(👪2) 표시
   저장: c.rel=[{id, r}] (CUSTOMERS와 함께 클라우드 저장) */
(function(){
  if(typeof CUSTOMERS==="undefined") return;
  const q=s=>document.querySelector(s);
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const dg=s=>String(s||"").replace(/\D/g,"");
  const R=["배우자","자녀","부모","형제·자매","친척","친구","지인","직장동료","소개해 줌","소개받음","기타"];
  const REV={"자녀":"부모","부모":"자녀","소개해 줌":"소개받음","소개받음":"소개해 줌"};
  const COL={"배우자":"#E8590C","자녀":"#E8590C","부모":"#E8590C","형제·자매":"#E8590C","친척":"#E8590C","친구":"#1C7ED6","지인":"#1C7ED6","직장동료":"#1C7ED6","소개해 줌":"#7048E8","소개받음":"#7048E8","기타":"#6B7773"};
  const byId=id=>CUSTOMERS.find(c=>c.id===id);
  const save=()=>{ if(typeof cloudSave==="function") try{ cloudSave(); }catch(_){} };
  const rels=c=>(c.rel||[]).filter(x=>byId(x.id));
  function link(a,b,r){ if(!a||!b||a===b) return; a.rel=(a.rel||[]).filter(x=>x.id!==b.id); b.rel=(b.rel||[]).filter(x=>x.id!==a.id);
    a.rel.push({id:b.id,r}); b.rel.push({id:a.id,r:REV[r]||r}); save(); }
  function unlink(a,b){ a.rel=(a.rel||[]).filter(x=>x.id!==b.id); b.rel=(b.rel||[]).filter(x=>x.id!==a.id); save(); }
  const addrKey=c=>String(c.addr1||"").replace(/\s+/g,"")+"|"+String(c.addr2||"").replace(/\s+/g,"");
  function suggest(c){ const ph=dg(c.phone), ak=c.addr1?addrKey(c):"", have=new Set(rels(c).map(x=>x.id));
    return CUSTOMERS.filter(o=>o!==c&&!have.has(o.id)&&((ph.length>=10&&dg(o.phone)===ph)||(ak&&ak.length>8&&o.addr1&&addrKey(o)===ak))).slice(0,6)
      .map(o=>({o,why:dg(o.phone)===ph?"같은 번호":"같은 주소"})); }

  function cell(c){ const L=rels(c), S=suggest(c);
    return `<span class="cr-wrap">${L.map(x=>{ const o=byId(x.id); return `<span class="cr-chip" style="--k:${COL[x.r]||"#6B7773"}"><button type="button" class="cr-go" data-open="${o.id}">${esc(o.name)}</button><em>${esc(x.r)}</em><button type="button" class="cr-x" data-crdel="${o.id}" title="연결 끊기">×</button></span>`; }).join("")}
      <button type="button" class="btn sm" data-cradd="1">+ 연결</button>
      ${S.length?`<span class="cr-sug">가족일 수 있음: ${S.map(s=>`<button type="button" class="cr-s" data-crsug="${s.o.id}">${esc(s.o.name)} <small>${s.why}</small> + 연결</button>`).join("")}</span>`:(L.length?"":'<span class="note" style="margin:0">가족·친구·소개해 준 고객을 연결해 두세요</span>')}</span>`; }

  function picker(c,preset){ let m=q("#cr-dlg"); if(!m){ m=document.createElement("div"); m.id="cr-dlg"; document.body.appendChild(m); }
    m.innerHTML=`<div class="cr-box" role="dialog" aria-label="관계 고객 연결"><h3>${esc(c.name)} 고객과 연결</h3>
      <input id="cr-q" placeholder="이름 또는 전화번호 뒷자리" autocomplete="off" value="${preset?esc(preset.name):""}">
      <div id="cr-list"></div>
      <div class="cr-rs">${R.map((r,i)=>`<button type="button" class="btn sm" data-crr="${r}" aria-pressed="${i===0}">${r}</button>`).join("")}</div>
      <p class="note" id="cr-msg" style="margin:0"></p>
      <div class="row" style="gap:8px"><button class="btn primary" type="button" id="cr-ok">연결</button><button class="btn" type="button" id="cr-x">닫기</button></div></div>`;
    m.hidden=false; let pick=preset||null, rel=R[0];
    const draw=()=>{ const v=q("#cr-q").value.trim(), d=dg(v);
      const L=v?CUSTOMERS.filter(o=>o!==c&&(o.name.includes(v)||(d.length>=3&&dg(o.phone).endsWith(d)))).slice(0,8):[];
      q("#cr-list").innerHTML=L.map(o=>`<button type="button" class="cr-o${pick===o?" on":""}" data-cro="${o.id}"><b>${esc(o.name)}</b> <span class="num">${esc(o.phone||"")}</span> <small>${esc(o.birth||"")}</small></button>`).join("")||(v?'<p class="note" style="margin:4px 0">찾는 고객이 없습니다</p>':""); };
    draw(); q("#cr-q").oninput=()=>{ pick=null; draw(); }; setTimeout(()=>q("#cr-q").focus(),30);
    m.onclick=e=>{ if(e.target===m||e.target.id==="cr-x"){ m.hidden=true; return; }
      const o=e.target.closest("[data-cro]"); if(o){ pick=byId(+o.dataset.cro); draw(); return; }
      const r=e.target.closest("[data-crr]"); if(r){ rel=r.dataset.crr; m.querySelectorAll("[data-crr]").forEach(b=>b.setAttribute("aria-pressed",b===r)); return; }
      if(e.target.id==="cr-ok"){ if(!pick){ q("#cr-msg").textContent="연결할 고객을 고르세요."; return; } link(c,pick,rel); m.hidden=true; if(typeof renderCust==="function") renderCust(); } };
  }

  if(typeof renderCInfo==="function"){ const o=renderCInfo; window.renderCInfo=renderCInfo=function(c){ o.apply(this,arguments); const el=q("#cd-info"); if(!el||!c) return;
    const mm=[...el.querySelectorAll("dt")].find(d=>d.textContent.trim()==="메모");
    const html=`<dt>관계</dt><dd class="cr-dd" data-crc="${c.id}">${cell(c)}</dd>`;
    if(mm) mm.insertAdjacentHTML("beforebegin",html); else el.insertAdjacentHTML("beforeend",html); }; }

  document.addEventListener("click",e=>{
    const dd=e.target.closest("[data-crc]"); const c=dd?byId(+dd.dataset.crc):null; if(!c) return;
    if(e.target.closest("[data-cradd]")){ picker(c); return; }
    const s=e.target.closest("[data-crsug]"); if(s){ picker(c,byId(+s.dataset.crsug)); return; }
    const x=e.target.closest("[data-crdel]"); if(x){ const o=byId(+x.dataset.crdel); if(o&&confirm(`${c.name} ↔ ${o.name} 연결을 끊을까요?`)){ unlink(c,o); if(typeof renderCust==="function") renderCust(); } return; }
  });

  /* 고객 목록: 이름 옆 연결 수 */
  function marks(){ document.querySelectorAll("#cm-list [data-open]").forEach(b=>{ if(b.dataset.crm) return; const c=byId(+b.dataset.open); b.dataset.crm="1"; const n=c?rels(c).length:0; if(n) b.insertAdjacentHTML("afterend",` <span class="cr-n" title="연결된 고객 ${n}명">👪${n}</span>`); }); }
  new MutationObserver(marks).observe(document.body,{childList:true,subtree:true});

  const st=document.createElement("style"); st.textContent=`
#cd-info dd.cr-dd{grid-column:2/-1}.cr-wrap{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cr-chip{display:inline-flex;align-items:center;gap:4px;border:1.5px solid color-mix(in srgb,var(--k) 45%,transparent);background:color-mix(in srgb,var(--k) 9%,#fff);border-radius:99px;padding:2px 4px 2px 10px;font-size:13px}
.cr-chip em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--k)}.cr-go{border:0;background:none;font:inherit;font-weight:700;cursor:pointer;padding:0;color:var(--ink,#18221F);text-decoration:underline}
.cr-x{border:0;background:none;cursor:pointer;color:#98A2A0;font-size:15px;line-height:1;padding:0 4px}.cr-x:hover{color:#C92A2A}
.cr-sug{display:inline-flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:12.5px;color:#8A5A00}.cr-s{border:1px dashed #E0A400;background:#FFF9DB;border-radius:99px;padding:2px 9px;font:inherit;font-size:12.5px;cursor:pointer}.cr-s small{color:#8A5A00}
.cr-n{font-size:11.5px;font-weight:700;color:#E8590C;background:#FFF0E6;border-radius:6px;padding:0 5px;vertical-align:middle}
#cr-dlg{position:fixed;inset:0;background:rgba(10,20,16,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px}#cr-dlg[hidden]{display:none}
.cr-box{background:var(--surface,#fff);border-radius:14px;padding:16px;width:min(440px,100%);display:flex;flex-direction:column;gap:10px;box-shadow:0 16px 40px rgba(0,0,0,.2)}.cr-box h3{margin:0;font-size:17px}
#cr-q{font:inherit;padding:9px 11px;border:1.5px solid var(--line,#dfe5e2);border-radius:10px}#cr-list{display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}
.cr-o{text-align:left;border:1px solid var(--line,#dfe5e2);background:#fff;border-radius:9px;padding:7px 10px;font:inherit;font-size:13.5px;cursor:pointer}.cr-o.on{border-color:#0E7A5F;background:#E9F7F1}.cr-o small{color:#6B7773}
.cr-rs{display:flex;flex-wrap:wrap;gap:5px}.cr-rs .btn{padding:4px 10px;font-size:12.5px;min-height:0}`;
  document.head.appendChild(st);
})();
