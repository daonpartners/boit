/* 보잇 · 고객관리 재정비 (2026-12-01 대표 지시: 법인고객 추가, 고객관리 정리)
   - 고객 등록: [개인 | 법인] 선택. 법인 = 상호(법인명)·사업자등록번호·대표자·업종·대표 연락처(유선 가능)·담당자·직원 수
   - 개인·법인 공통: 고객 등급(일반·VIP·휴면), 고객 출처(소개·지인·개척·DB·랜딩·행사·기존계약·기타), 등록 전 중복 확인
   - 고객 목록: [법인] 탭·뱃지, 등급 뱃지
   저장: 고객 c.kind="corp", c.corp={no,ceo,biz,staff,mgr,mgrPhone}, c.grade, c.src (src는 기존 '출처'와 같은 칸) */
(function(){
"use strict";
if(typeof CUSTOMERS==="undefined") return;
const $=s=>document.querySelector(s), esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dg=s=>String(s||"").replace(/\D/g,"");
const pop=o=>(window.csPop?window.csPop(o):(o&&alert(o.title+(o.sub?"\n"+o.sub:""))));
const okPop=(t,s)=>pop({kind:"ok",title:t,sub:s||"",btns:[{t:"확인",primary:true}]});
const SRC=["","소개","지인","개척","DB","랜딩·상담신청","행사","기존계약","기타"], GRADE=["일반","VIP","휴면"];
let KIND="person";
const bizNo=v=>{ const s=dg(v).slice(0,10); return s.length>5?`${s.slice(0,3)}-${s.slice(3,5)}-${s.slice(5)}`:s.length>3?`${s.slice(0,3)}-${s.slice(3)}`:s; };
const telFmt=v=>{ const s=dg(v).slice(0,11); if(s.startsWith("02")) return s.length>9?`02-${s.slice(2,6)}-${s.slice(6)}`:s.length>5?`02-${s.slice(2,5)}-${s.slice(5)}`:s; return s.length>10?`${s.slice(0,3)}-${s.slice(3,7)}-${s.slice(7)}`:s.length>6?`${s.slice(0,3)}-${s.slice(3,6)}-${s.slice(6)}`:s; };
/* 1) 등록 폼에 개인/법인·등급·출처·중복확인 붙이기 */
function mountForm(){ const f=$("#f-cust"); if(!f||$("#cp-kind")) return;
  f.querySelector("h2").insertAdjacentHTML("afterend",`<div class="cp-kind" id="cp-kind"><button type="button" data-cpk="person" class="on">개인</button><button type="button" data-cpk="corp">법인·사업자</button></div>
   <div class="fgrid cp-corp" id="cp-corp" hidden>
    <div class="field"><label for="cp-no">사업자등록번호</label><input id="cp-no" inputmode="numeric" maxlength="12" placeholder="000-00-00000" autocomplete="off"></div>
    <div class="field"><label for="cp-ceo">대표자</label><input id="cp-ceo" maxlength="20" autocomplete="off"></div>
    <div class="field"><label for="cp-biz">업종</label><input id="cp-biz" maxlength="40" placeholder="예: 음식점, 제조업, 학원" autocomplete="off"></div>
    <div class="field"><label for="cp-staff">직원 수</label><input id="cp-staff" inputmode="numeric" maxlength="6" placeholder="예: 12" autocomplete="off"></div>
    <div class="field"><label for="cp-mgr">담당자 이름</label><input id="cp-mgr" maxlength="20" autocomplete="off"></div>
    <div class="field"><label for="cp-mgrp">담당자 휴대폰</label><input id="cp-mgrp" inputmode="tel" maxlength="13" autocomplete="off"></div></div>`);
  f.querySelector(".fgrid2").insertAdjacentHTML("afterend",`<div class="fgrid2"><div class="field"><label for="cp-grade">고객 등급</label><select id="cp-grade">${GRADE.map(g=>`<option>${g}</option>`).join("")}</select></div>
   <div class="field"><label for="cp-src">고객 출처</label><select id="cp-src">${SRC.map(s=>`<option value="${s}">${s||"선택 안 함"}</option>`).join("")}</select></div></div>
   <div class="cp-dup"><button type="button" class="btn sm" id="cp-dupbtn">중복 확인</button><span class="note" id="cp-dupmsg">이름·연락처가 같은 고객이 있는지 확인합니다</span></div>`);
  setKind("person"); }
function setKind(k){ KIND=k; document.querySelectorAll("[data-cpk]").forEach(b=>b.classList.toggle("on",b.dataset.cpk===k));
  const corp=k==="corp", box=$("#cp-corp"); if(box) box.hidden=!corp;
  const L=(id,t)=>{ const l=document.querySelector(`label[for="${id}"]`); if(l) l.textContent=t; };
  L("nc-name",corp?"상호(법인명)":"이름"); L("nc-birth",corp?"개업일 (선택)":"생년월일"); L("nc-phone",corp?"대표 연락처 (유선 가능)":"휴대폰번호"); L("nc-addr1",corp?"사업장 주소":"주소"); L("nc-job",corp?"주요 취급품목·메모":"직업");
  const ph=$("#nc-phone"); if(ph) ph.placeholder=corp?"02-000-0000 또는 010-0000-0000":"010-0000-0000"; }
function dupCheck(){ const n=($("#nc-name")||{}).value||"", p=dg(($("#nc-phone")||{}).value), no=dg(($("#cp-no")||{}).value);
  const hit=CUSTOMERS.filter(c=>(n&&c.name===n.trim())||(p.length>=9&&dg(c.phone)===p)||(no.length===10&&c.corp&&dg(c.corp.no)===no));
  const m=$("#cp-dupmsg"); if(m){ m.innerHTML=hit.length?`⚠ 비슷한 고객 ${hit.length}명: ${hit.slice(0,3).map(c=>`<button type="button" class="lnk" data-open="${c.id}">${esc(c.name)} ${esc(String(c.phone||"").slice(-4))}</button>`).join(", ")}`:"✓ 같은 고객이 없습니다"; m.className=hit.length?"note cp-bad":"note cp-ok"; } return hit; }
/* 2) 저장: 법인은 여기서 직접 저장(유선번호 허용), 개인은 기존 저장 뒤 등급·출처만 덧붙임 */
document.addEventListener("submit",e=>{ if(e.target.id!=="f-cust") return;
  const grade=($("#cp-grade")||{}).value||"일반", src=($("#cp-src")||{}).value||"";
  if(KIND!=="corp"){ const before=CUSTOMERS[0]; setTimeout(()=>{ const c=CUSTOMERS[0]; if(c&&c!==before){ c.kind="person"; if(grade!=="일반") c.grade=grade; if(src) c.src=src; try{ cloudSave(true); }catch(_){} } },0); return; }
  e.preventDefault(); e.stopImmediatePropagation();
  const msg=$("#nc-msg"), name=$("#nc-name").value.trim(), tel=dg($("#nc-phone").value), no=dg($("#cp-no").value);
  if(!name){ msg.textContent="상호(법인명)를 입력하세요."; return; }
  if(tel.length<9){ msg.textContent="대표 연락처를 확인하세요."; return; }
  if(no&&no.length!==10){ msg.textContent="사업자등록번호는 10자리입니다."; return; }
  if(CUSTOMERS.some(c=>(no&&c.corp&&dg(c.corp.no)===no)||(c.name===name&&dg(c.phone)===tel))){ msg.textContent="같은 사업자번호 또는 같은 상호·연락처 고객이 이미 있습니다."; return; }
  const id=typeof nextCustId==="function"?nextCustId():Date.now();
  CUSTOMERS.unshift({id,kind:"corp",name,type:$("#nc-type").value,birth:$("#nc-birth").value,phone:telFmt(tel),addr1:$("#nc-addr1").value.trim(),addr2:"",job:($("#nc-job").value||"").trim(),grade:grade!=="일반"?grade:undefined,src:src||undefined,
    corp:{no:no?bizNo(no):"",ceo:$("#cp-ceo").value.trim(),biz:$("#cp-biz").value.trim(),staff:dg($("#cp-staff").value),mgr:$("#cp-mgr").value.trim(),mgrPhone:telFmt($("#cp-mgrp").value)}});
  try{ cloudSave(true); }catch(_){}
  e.target.reset(); msg.textContent=""; setKind("person"); e.target.hidden=true;
  try{ renderCustomers(); }catch(_){} okPop("법인 고객을 등록했습니다",name); },true);
document.addEventListener("click",e=>{ const t=e.target; if(!t.closest) return;
  const k=t.closest("[data-cpk]"); if(k){ setKind(k.dataset.cpk); return; }
  if(t.closest("#cp-dupbtn")){ dupCheck(); return; } });
document.addEventListener("input",e=>{ const t=e.target; if(t.id==="cp-no") t.value=bizNo(t.value); if(t.id==="cp-mgrp"||(t.id==="nc-phone"&&KIND==="corp")) t.value=telFmt(t.value); });
/* 3) 목록: [법인] 탭, 법인·VIP·휴면 뱃지 */
function mountTab(){ const tabs=$("#cm-tabs"); if(!tabs||tabs.querySelector('[data-cmt="corp"]')) return; const p=tabs.querySelector('[data-cmt="pros"]'); if(p) p.insertAdjacentHTML("afterend",'<button class="btn" type="button" data-cmt="corp">법인</button><button class="btn" type="button" data-cmt="vip">VIP</button>'); }
if(typeof renderCustomers==="function"){ const o=renderCustomers; window.renderCustomers=renderCustomers=function(){ const t=window.CMT;
  if(t==="corp"||t==="vip"){ const L=(typeof matchCust==="function"?matchCust($("#cm-q").value):CUSTOMERS).filter(c=>t==="corp"?c.kind==="corp":c.grade==="VIP");
    $("#cm-list").innerHTML=(typeof selBar==="function"?selBar("cust"):"")+custTable(L,"open"); } else o.apply(this,arguments); badges(); }; }
function badges(){ document.querySelectorAll("#cm-list [data-open]").forEach(b=>{ if(b.dataset.cpb) return; const c=CUSTOMERS.find(x=>x.id===+b.dataset.open); if(!c) return; b.dataset.cpb="1";
  const tags=[c.kind==="corp"?'<span class="cp-tag corp">법인</span>':"",c.grade==="VIP"?'<span class="cp-tag vip">VIP</span>':"",c.grade==="휴면"?'<span class="cp-tag rest">휴면</span>':""].join("");
  if(tags) b.insertAdjacentHTML("afterend"," "+tags); }); }
/* 4) 고객 상세: 법인 정보 줄 */
if(typeof renderCInfo==="function"){ const o=renderCInfo; window.renderCInfo=renderCInfo=function(c){ o.apply(this,arguments); const el=$("#cd-info"); if(!el||!c) return;
  if(c.kind==="corp"){ [...el.querySelectorAll("dt")].forEach(dt=>{ if(/주민등록번호|^직업$/.test(dt.textContent)){ const dd=dt.nextElementSibling; dt.remove(); if(dd&&dd.tagName==="DD") dd.remove(); } }); }
  if(c.kind==="corp"&&c.corp){ const k=c.corp; el.insertAdjacentHTML("afterbegin",`<dt>구분</dt><dd><span class="cp-tag corp">법인·사업자</span></dd>${k.no?`<dt>사업자등록번호</dt><dd class="num">${esc(k.no)}</dd>`:""}${k.ceo?`<dt>대표자</dt><dd>${esc(k.ceo)}</dd>`:""}${k.biz?`<dt>업종</dt><dd>${esc(k.biz)}</dd>`:""}${k.staff?`<dt>직원 수</dt><dd>${esc(k.staff)}명</dd>`:""}${k.mgr||k.mgrPhone?`<dt>담당자</dt><dd>${esc(k.mgr||"")} ${k.mgrPhone?`<a href="tel:${dg(k.mgrPhone)}">${esc(k.mgrPhone)}</a>`:""}</dd>`:""}`); }
  if(c.grade) el.insertAdjacentHTML("beforeend",`<dt>고객 등급</dt><dd>${esc(c.grade)}</dd>`); }; }
new MutationObserver(()=>{ mountForm(); mountTab(); }).observe(document.body,{childList:true,subtree:true});
mountForm(); mountTab();
const css=document.createElement("style"); css.textContent=`.cp-kind{display:inline-flex;border:1.5px solid var(--line);border-radius:12px;overflow:hidden;align-self:flex-start}.cp-kind button{border:0;background:#fff;padding:9px 22px;font:inherit;font-weight:800;cursor:pointer}.cp-kind button.on{background:#0E7A5F;color:#fff}
.cp-corp{background:#F4F8FF;border:1.5px solid #C5D7F5;border-radius:12px;padding:10px}.cp-dup{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cp-bad{color:#C92A2A!important;font-weight:700}.cp-ok{color:#0E7A5F!important;font-weight:700}
.cp-tag{display:inline-block;font-size:11px;font-weight:800;border-radius:6px;padding:1px 6px;vertical-align:middle}.cp-tag.corp{background:#E7F0FF;color:#1C4FA0}.cp-tag.vip{background:#FFF3BF;color:#8A5A00}.cp-tag.rest{background:#EEF1EF;color:#6B7773}`; document.head.appendChild(css);
})();
