/* 보잇 · 월간 판매전략 요약 (2026-12-01 대표 결정: 무료회원도 볼 수 있음)
   자료: GROW ON 이달의 영업전략 게시판(daonpartners/grow board/strategy.json)의 글 요약본만 (PDF 원문은 보여주지 않음)
   - '○월 보험사별 판매전략(손보)', '(생보)', '○월 이달의 영업이슈·관심상품' 글을 달별로 묶어 보여줌
   - 그로우 게시판에 새 달 글이 올라오면 자동으로 반영 */
(function(){
"use strict";
const SRC="https://raw.githubusercontent.com/daonpartners/grow/main/board/strategy.json";
const $=s=>document.querySelector(s), esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const S={data:null,err:"",mon:"",tab:"issue",co:"",q:""};
function mount(){
  if(!$('section[data-view="strategy"]')){
    const ref=$('section[data-view="insdesk"]'); if(!ref) return;
    ref.insertAdjacentHTML("beforebegin",'<section data-view="strategy" hidden><div class="row between"><div><h1>월간 판매전략</h1></div><span class="note">손보·생보 보험사별 요약 · 매월 초 갱신</span></div><div id="st-root" style="margin-top:12px"></div></section>');
  }
  const nav=document.querySelector('nav [data-go="disclose"]');
  if(nav&&!document.querySelector('nav [data-go="strategy"]')) nav.insertAdjacentHTML("beforebegin",'<button data-go="strategy"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5h16v14z"/><path d="M8 15l3-3 2 2 4-5"/></svg><span>월간 판매전략</span></button>');
}
async function load(){ if(S.data||S.err) return; try{ const r=await fetch(SRC+"?t="+Math.floor(Date.now()/36e5),{cache:"no-store"}); const j=await r.json();
  const items=(j.items||[]).filter(x=>(x.content||"").length>150&&/판매전략|영업이슈/.test(x.title||""));
  const by={}; items.forEach(x=>{ const m=(x.title.match(/^(\d{1,2})월/)||[])[1]; if(!m) return; const y=(String(x.date||"").match(/^(\d{4})/)||[])[1]||"";
    const key=`${y}-${String(m).padStart(2,"0")}`; const o=by[key]||(by[key]={key,label:`${y?y+"년 ":""}${m}월`});
    if(/영업이슈/.test(x.title)) o.issue=x; else if(/생보/.test(x.title)) o.life=x; else o.nonlife=x; });
  S.data=Object.values(by).sort((a,b)=>b.key.localeCompare(a.key)); S.mon=S.data[0]?S.data[0].key:"";
 }catch(e){ S.err="자료를 불러오지 못했습니다. 인터넷 연결을 확인하세요."; } render(); }
function parse(txt){ const out=[]; let cur=null; String(txt||"").split("\n").forEach(l=>{ l=l.trim(); if(!l) return;
  const h=l.match(/^■\s*(.+)$/); if(h){ cur={co:h[1].trim(),lines:[]}; out.push(cur); return; }
  if(!cur){ cur={co:"",lines:[]}; out.push(cur); } cur.lines.push(l.replace(/^[·•\-]\s*/,"")); }); return out; }
function hl(t){ return esc(t).replace(/(\d[\d,.]*\s*(?:억|천만|만원|만|천|%|세|일|종|년납|년))/g,"<b>$1</b>"); }
function render(){ const root=$("#st-root"); if(!root) return; if(!$("#st-css")){ const c=document.createElement("style"); c.id="st-css"; c.textContent=CSS; document.head.appendChild(c); }
  if(S.err){ root.innerHTML=`<p class="note">${esc(S.err)}</p>`; return; } if(!S.data){ root.innerHTML='<p class="note">불러오는 중…</p>'; return; }
  if(!S.data.length){ root.innerHTML='<p class="note">아직 올라온 자료가 없습니다.</p>'; return; }
  const M=S.data.find(x=>x.key===S.mon)||S.data[0]; const src=S.tab==="issue"?M.issue:S.tab==="life"?M.life:M.nonlife;
  const secs=parse(src&&src.content); const q=S.q.replace(/\s+/g,"").toLowerCase();
  const list=secs.filter(s=>!q||(s.co+s.lines.join("")).replace(/\s+/g,"").toLowerCase().includes(q));
  const cur=list.find(s=>s.co===S.co)||list[0];
  root.innerHTML=`<div class="st-top"><select id="st-mon">${S.data.map(m=>`<option value="${m.key}" ${m.key===M.key?"selected":""}>${esc(m.label)}</option>`).join("")}</select>
    <div class="st-tabs">${[["issue","이달 이슈"],["nonlife","손해보험"],["life","생명보험"]].map(([k,t])=>`<button type="button" data-sttab="${k}" class="${S.tab===k?"on":""}" ${(k==="issue"?M.issue:k==="life"?M.life:M.nonlife)?"":"disabled"}>${t}</button>`).join("")}</div>
    <input id="st-q" type="search" placeholder="보험사·상품·담보 검색" value="${esc(S.q)}" autocomplete="off"></div>
  ${!src?'<p class="note">이 달 자료가 없습니다.</p>':S.tab==="issue"?`<div class="st-issue">${secs.map(s=>`<div class="st-card">${s.co?`<h3>${esc(s.co)}</h3>`:""}${s.lines.map(l=>`<p>${hl(l)}</p>`).join("")}</div>`).join("")}</div>`:
  `<div class="st-two"><div class="st-cos">${list.map(s=>`<button type="button" data-stco="${esc(s.co)}" class="${cur&&s.co===cur.co?"on":""}"><b>${esc(s.co)}</b><span>${esc((s.lines[0]||"").slice(0,40))}…</span></button>`).join("")||'<p class="note">검색 결과가 없습니다.</p>'}</div>
   <div class="st-det">${cur?`<h2>${esc(cur.co)}</h2><span class="st-tag">${S.tab==="life"?"생명보험":"손해보험"} · ${esc(M.label)}</span><ul>${cur.lines.map(l=>`<li>${hl(l)}</li>`).join("")}</ul>`:""}</div></div>`}
  <p class="note" style="margin-top:10px">보험사 판매자료를 요약한 설계사 참고용입니다. 고객 안내 전 보험사 최신 자료·약관으로 확인하세요. 고객에게 그대로 배포하면 안 됩니다.</p>`; }
document.addEventListener("change",e=>{ if(e.target.id==="st-mon"){ S.mon=e.target.value; S.co=""; render(); } });
document.addEventListener("input",e=>{ if(e.target.id==="st-q"){ S.q=e.target.value; const p=e.target.selectionStart; render(); const i=$("#st-q"); if(i){ i.focus(); try{ i.setSelectionRange(p,p); }catch(_){} } } });
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("[data-sttab],[data-stco]"); if(!t) return; if(t.dataset.sttab){ S.tab=t.dataset.sttab; S.co=""; } else S.co=t.dataset.stco; render(); });
mount(); new MutationObserver(()=>{ mount(); const s=$('section[data-view="strategy"]'); if(s&&!s.hidden&&$("#st-root")&&!$("#st-root").children.length){ render(); load(); } }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]});
const CSS=`.st-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#14201C;border-radius:14px;padding:12px 14px}.st-top select{padding:8px 10px;border-radius:10px;font:inherit;font-weight:800}
.st-tabs{display:flex;gap:4px}.st-tabs button{border:0;background:transparent;color:#C9D6D1;font:inherit;font-weight:800;padding:8px 14px;border-radius:10px;cursor:pointer}.st-tabs button.on{background:#0E7A5F;color:#fff}.st-tabs button:disabled{opacity:.35;cursor:default}
#st-q{flex:1;min-width:180px;padding:9px 12px;border-radius:10px;border:0;font:inherit}
.st-issue{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px;margin-top:12px}.st-card{background:#fff;border:1px solid var(--line);border-top:4px solid #0E7A5F;border-radius:14px;padding:14px}.st-card h3{margin:0 0 6px;font-size:16px}.st-card p{margin:4px 0;line-height:1.65;font-size:14px}
.st-two{display:grid;grid-template-columns:300px 1fr;gap:12px;margin-top:12px;align-items:start}.st-cos{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px;max-height:70vh;overflow:auto}
.st-cos button{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:10px;border-left:4px solid transparent}.st-cos button span{font-size:12px;color:var(--muted)}.st-cos button.on{background:#E7F6EF;border-left-color:#0E7A5F}.st-cos button:hover{background:#F4F7F6}
.st-det{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px 20px}.st-det h2{margin:0 0 6px;font-size:22px}.st-tag{display:inline-block;background:#E7F0FF;color:#1C4FA0;border-radius:8px;padding:3px 10px;font-size:12.5px;font-weight:700}.st-det ul{margin:12px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:9px}.st-det li{line-height:1.7;font-size:15px}.st-det b,.st-card b{color:#0E5A46}
@media(max-width:760px){.st-two{grid-template-columns:1fr}.st-cos{max-height:none}}`;
})();
