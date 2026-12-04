/* 보잇 · 이용 안내 창 (2026-12-03 대표 지시)
   - 체험회원(가입 후 7일): 무엇이 되고 무엇이 안 되는지 (팩스 발송·유료 조회 안 됨, AI 비서 체험 기간 2회)
   - 무료회원(7일 이후·결제 전): 쓸 수 있는 것만 (AI 비서 월 2회 등), 나머지는 이용권 결제 후
   - 로그인 후 하루 1번 자동으로 띄움 + 화면 위 띠의 [자세히]로 언제든 다시 보기
   - 이용권·관리자·테스터 회원에게는 띄우지 않음 */
(function(){
"use strict";
const q=s=>document.querySelector(s);
const kind=()=>{ const a=window.BOIT_ACCESS; if(!a||(typeof ME!=="undefined"&&ME.demo)) return ""; if(a.paid||a.admin||a.tester) return ""; return a.beta?"beta":a.trial?"trial":"free"; };
const ymd=d=>new Date(d.getTime()+9*3600e3).toISOString().slice(0,10);
function dleft(){ const e=window.BOIT_TRIAL_END; if(!e) return 0; return Math.max(0,Math.ceil((e.getTime()-Date.now())/864e5)); }
const FREE_OK=["보험사 전산 주소·연락처","의료기관 찾기","월간 판매전략","안부·상식 글 보기·복사","AI 보잇비서 <b>월 3회</b>"];
const TRIAL_OK=["고객관리 — 고객·계약 등록, 상담·활동 이력, 관련 고객","보험금 청구서 자동작성·미리보기 (보험사 자동 선택까지)","제안서·보장분석 리포트·제안서 꾸미기","고객잇기(랜딩페이지) — 개인페이지·상담 신청 링크·이벤트·신청 DB·성과","문자 문구·안부 카드 만들기, 고지의무 체크","보험사 전산·의료기관·월간 판매전략","AI 보잇비서 <b>체험 기간 2회</b>"];
const TRIAL_NO=["보험금 청구 <b>팩스 실제 발송</b> — 이용권 결제 후","고객 자료 불러오기(진료내역·의료비·보험가입내역 <b>유료 조회</b>) — 이용권 결제 후"];
function html(k){
  const li=(a,ic)=>a.map(t=>`<li><i>${ic}</i><span>${t}</span></li>`).join("");
  if(k==="beta"){ const BOK=TRIAL_OK.map(t=>t.replace(/AI 보잇비서[^,<]*(<b>[^<]*<\/b>)?[^,]*/,"").trim()).filter(Boolean);
    return `<div class="ai-h"><span class="ai-tag b">베타 서비스</span><h2>12월 10일까지 모든 기능을 열어 드립니다</h2><p>팩스 발송·유료 조회만 빼고 보잇의 모든 기능을 마음껏 써 보세요</p></div>
    <h3 class="ok">베타 기간에 되는 것</h3><ul class="ai-l">${li(BOK.concat(["AI 보잇비서 <b>1인당 2회</b>"]),"✓")}</ul>
    <h3 class="no">베타 기간에도 안 되는 것 (비용이 드는 기능)</h3><ul class="ai-l no">${li(["보험금 청구 <b>팩스 실제 발송</b> — 이용권 결제 후","심평원 진료내역 등 <b>유료 조회</b>(고객 자료 불러오기) — 이용권 결제 후"],"✕")}</ul>
    <div class="ai-next"><b>12월 11일부터</b>는 무료회원·이용권 회원 두 가지로 바뀝니다(무료회원은 AI 비서 월 3회와 일부 메뉴만, 나머지는 열람만). 넣어 둔 고객·자료는 그대로 남고, 자동 결제는 없습니다. 써 보시고 불편한 점은 알려 주세요.</div>`; }
  if(k==="trial"){ const e=window.BOIT_TRIAL_END, d=dleft();
    return `<div class="ai-h"><span class="ai-tag t">7일 무료 체험</span><h2>체험 중 · ${d?`${d}일 남음`:"오늘 종료"}</h2><p>${e?`${+ymd(e).slice(5,7)}월 ${+ymd(e).slice(8,10)}일까지 · `:""}끝나도 자동으로 결제되지 않습니다</p></div>
    <h3 class="ok">체험 기간에 되는 것</h3><ul class="ai-l">${li(TRIAL_OK,"✓")}</ul>
    <h3 class="no">체험 기간에 안 되는 것</h3><ul class="ai-l no">${li(TRIAL_NO,"✕")}</ul>
    <div class="ai-next"><b>7일이 지나면 무료회원</b>으로 바뀝니다 → ${FREE_OK.map(t=>t.replace(/<[^>]+>/g,"")).join(" · ")}만 쓸 수 있고, 나머지는 열람만 됩니다. 넣어 둔 고객·자료는 그대로 남습니다.</div>`; }
  return `<div class="ai-h"><span class="ai-tag f">무료회원</span><h2>지금 쓸 수 있는 것</h2><p>결제 전 무료회원 이용 범위입니다</p></div>
    <ul class="ai-l">${li(FREE_OK,"✓")}</ul>
    <div class="ai-next"><b>그 밖의 기능은 열람만</b> 되고, 이용권 결제 후 쓸 수 있습니다 — 고객관리 입력·저장, 보험금 청구서·<b>팩스 발송</b>, 심평원 조회·숨은보험금 찾기, 제안서 꾸미기, 고객잇기(개인페이지·랜딩·이벤트·신청 DB). 넣어 둔 고객·자료는 볼 수 있습니다.</div>`;
}
function show(k){ k=k||kind(); if(!k) return; let d=q("#acc-dlg"); if(d) d.remove();
  d=document.createElement("div"); d.id="acc-dlg"; d.setAttribute("data-demo-ok",""); d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","이용 안내");
  d.innerHTML=`<div class="ai-bg" data-accx></div><div class="ai-box">${html(k)}<div class="ai-btn"><button type="button" class="btn primary" data-go="mypage" data-accx>이용권 보기</button><button type="button" class="btn" data-accx>확인</button></div></div>`;
  document.body.appendChild(d); const b=d.querySelector(".ai-btn .btn:last-child"); if(b) b.focus(); }
window.showAccessInfo=show;
document.addEventListener("click",e=>{ const t=e.target;
  const a=t.closest&&t.closest("[data-accinfo]"); if(a){ show(/^(trial|beta)$/.test(a.dataset.accinfo)?a.dataset.accinfo:kind()||"free"); return; }
  if(t.closest&&t.closest("[data-accx]")){ const d=q("#acc-dlg"); if(d) d.remove(); } });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ const d=q("#acc-dlg"); if(d) d.remove(); } });

/* 체험 중 띠 (무료회원 띠는 index.html lockBar) */
function trialBar(){ let b=q("#trial-bar"); const on=kind()==="trial"||kind()==="beta";
  if(!on){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="trial-bar"; b.setAttribute("data-demo-ok",""); const m=q("main")||document.body; m.insertBefore(b,m.firstChild); }
  b.innerHTML=kind()==="beta"?`<b>베타 서비스 · 12월 10일까지 모든 기능 공개</b><span>팩스 발송·유료 조회 제외 · AI 비서 1인당 2회</span><button class="btn sm" type="button" data-accinfo="beta" style="margin-left:auto">자세히</button><button class="btn primary sm" type="button" data-go="mypage">이용권 보기</button>`:`<b>7일 무료 체험 · ${dleft()}일 남음</b><span>팩스 발송·유료 조회는 이용권 결제 후 · AI 비서 체험 기간 2회</span><button class="btn sm" type="button" data-accinfo="trial" style="margin-left:auto">무엇이 되나요?</button><button class="btn primary sm" type="button" data-go="mypage">이용권 결제</button>`; }

/* 로그인 후 접근 권한이 정해지면 하루 1번 띄움 */
let last="";
setInterval(()=>{ const k=kind(), sig=k+"|"+(typeof CLOUD!=="undefined"&&CLOUD&&CLOUD.user?CLOUD.user.id:"");
  if(sig===last) return; last=sig; trialBar(); if(!k) return;
  const key="boit_accinfo_"+sig+"_"+ymd(new Date()); try{ if(localStorage.getItem(key)) return; localStorage.setItem(key,"1"); }catch(e){}
  setTimeout(()=>show(k),600); },1000);

const st=document.createElement("style"); st.textContent=`
#trial-bar{position:sticky;top:0;z-index:50;background:#E7F5FF;border:1px solid #4DABF7;border-radius:12px;padding:10px 14px;margin:0 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px}#trial-bar b{color:#1864AB}
#acc-dlg{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px}
#acc-dlg .ai-bg{position:absolute;inset:0;background:rgba(10,30,25,.45)}
#acc-dlg .ai-box{position:relative;background:#fff;border-radius:20px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:22px 22px 18px;box-shadow:0 30px 80px rgba(0,0,0,.25)}
.ai-h h2{margin:6px 0 2px;font-size:21px}.ai-h p{margin:0;color:var(--muted,#5A6B66);font-size:13.5px}
.ai-tag{display:inline-block;font-size:12px;font-weight:800;border-radius:99px;padding:3px 10px}.ai-tag.t{background:#E7F5FF;color:#1864AB}.ai-tag.f{background:#FFF3D1;color:#8A5A00}.ai-tag.b{background:#0E7A5F;color:#fff}
#acc-dlg h3{font-size:14.5px;margin:16px 0 6px}#acc-dlg h3.ok{color:#0B6B4F}#acc-dlg h3.no{color:#C92A2A}
.ai-l{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}.ai-l li{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;line-height:1.45}
.ai-l i{flex:none;width:22px;height:22px;border-radius:50%;background:#D3F9D8;color:#0B6B4F;font-style:normal;font-weight:900;font-size:13px;display:flex;align-items:center;justify-content:center;margin-top:1px}
.ai-l.no i{background:#FFE3E3;color:#C92A2A}
.ai-next{margin-top:14px;background:#F4F7F6;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.5;color:#3C4A46}
.ai-btn{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}`;
document.head.appendChild(st);
})();
