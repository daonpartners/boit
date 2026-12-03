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
window.BOIT_AD={simOk,regOk};
const BAR=`<div class="adc-bar"><b>🛡️ 보잇 광고 안전장치</b>
  <span>✅ 심의필·등록번호 없으면 공개 안 됨 <small>금소법 제22조</small></span>
  <span>🎁 3만원 넘는 경품·‘가입하면 선물’ 문구 자동 차단 <small>보험업법 제98조</small></span>
  <span>📝 개인정보 동의문 자동</span>
  <span>✅ 고객 화면에 심의필 표시 → 믿을 수 있는 설계사</span></div>`;
const CSS=`.adc-bar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;background:linear-gradient(90deg,#E6FCF5,#EDF2FF);border:1px solid #B2F2DB;border-radius:12px;padding:9px 14px;margin:0 0 12px;font-size:13px;color:#1F3A33}
.adc-bar>b{color:#0B7A57;font-size:13.5px}.adc-bar small{color:#5C7A70;font-size:11px;margin-left:3px}
.ad-ok{background:#E6FCF5;border:1px solid #B2F2DB;border-radius:10px;padding:8px 12px;font-size:13px;color:#1F3A33;line-height:1.5}`;
function put(){ if(!document.getElementById("adc-css")){ const s=document.createElement("style"); s.id="adc-css"; s.textContent=CSS; document.head.appendChild(s); }
  ["leads"].forEach(v=>{ const sec=document.querySelector(`section[data-view="${v}"]`); if(!sec||sec.hidden) return;
    if(sec.querySelector(".adc-bar")) return; const h=sec.querySelector("h1"); const host=h&&h.closest(".row")||h;
    if(host) host.insertAdjacentHTML("afterend",BAR); else sec.insertAdjacentHTML("afterbegin",BAR); }); }
new MutationObserver(()=>{ clearTimeout(put.t); put.t=setTimeout(put,60); }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden"]});
document.addEventListener("DOMContentLoaded",put); put();
})();
