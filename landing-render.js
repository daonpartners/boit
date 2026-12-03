/* 보잇 · 홍보 랜딩페이지 화면 그리기 (2026-12-01 대표 지시: 랜딩페이지를 더 전문적·상세하게)
   보잇 앱 미리보기(landing.js)와 고객이 여는 p.html?u=주소&ev=랜딩ID 가 같은 그림을 씀
   신청 폼은 이벤트와 같은 방식(data-evform) → 서버 apply(act:event) → 보잇 상담접수 DB */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const CATS={
 hidden:{n:"숨은보험금 찾기",ic:"🔍",c:"#1F6FEB",title:"놓친 보험금, 함께 확인해 드립니다",sub:"가입한 보험과 최근 진료 기록을 비교해 아직 청구하지 않은 보험금이 있는지 살펴봅니다.",pts:["가입한 보험을 한 번에 정리","최근 진료·수술 기록과 대조","청구 서류 준비까지 안내"],faq:[["비용이 드나요?","상담과 확인은 무료입니다."],["보험금을 꼭 받을 수 있나요?","지급 여부와 금액은 보험회사가 약관과 심사에 따라 정합니다. 청구 가능성을 함께 살펴보는 상담입니다."],["언제까지 청구할 수 있나요?","보험금 청구권은 사고가 난 날부터 3년이 지나면 소멸합니다(상법 제662조)."]]},
 analysis:{n:"보장분석",ic:"📋",c:"#0E7A5F",title:"내 보험, 제대로 준비돼 있을까요?",sub:"흩어진 보험을 한 장으로 정리해 겹치는 보장과 비어 있는 보장을 쉽게 설명해 드립니다.",pts:["가입 보험 한 장 요약","겹치는 보장·부족한 보장 확인","보험료 대비 보장 점검"],faq:[["비용이 드나요?","보장분석 상담은 무료입니다."],["꼭 새로 가입해야 하나요?","아닙니다. 지금 보험을 유지하는 것이 나은지부터 함께 봅니다."]]},
 silson:{n:"실손보험 점검",ic:"🏥",c:"#0B7285",title:"내 실손보험, 몇 세대인지 아시나요?",sub:"가입 시기에 따라 자기부담금과 보장 범위가 다릅니다. 지금 실손을 유지하는 것이 나은지 함께 확인해 드립니다.",pts:["가입 세대·자기부담금 확인","갱신 보험료 흐름 점검","청구 방법 안내"],faq:[["실손을 바꾸는 게 좋은가요?","사람마다 다릅니다. 기존 계약을 해지하면 다시 가입하지 못하거나 조건이 달라질 수 있어 신중히 비교해야 합니다."]]},
 car:{n:"자동차보험",ic:"🚗",c:"#E8590C",title:"자동차보험 만기, 미리 비교해 보세요",sub:"만기 전에 보장 내용과 특약 할인을 점검해 드립니다.",pts:["만기일 미리 알림","보장·특약 할인 점검","사고 때 처리 방법 안내"],faq:[["언제 상담하면 좋나요?","만기 한 달 전쯤이 좋습니다."]]},
 driver:{n:"운전자보험",ic:"🛡️",c:"#5F3DC4",title:"운전자보험, 지금 보장으로 충분할까요?",sub:"교통사고처리지원금·벌금·변호사선임비용 한도와 조건을 쉽게 비교해 드립니다.",pts:["지금 운전자보험 한도 확인","최근 바뀐 보장 기준 안내","중복 가입 여부 점검"],faq:[["운전자보험이 여러 개면 다 받나요?","비용을 실제로 보상하는 담보는 여러 계약이 있어도 실제 손해액 안에서 나눠 보상될 수 있습니다."]]},
 care:{n:"간병·치매",ic:"🤝",c:"#C2255C",title:"간병비, 미리 준비하고 계신가요?",sub:"간병인 사용 일당과 치매 보장을 지금 보험과 비교해 쉽게 설명해 드립니다.",pts:["간병인 사용 보장 확인","치매 진단·간병 보장 점검","부모님 보험 함께 상담"],faq:[["부모님 보험도 상담되나요?","네. 가족 보험도 함께 정리해 드립니다."]]},
 ccd:{n:"암·뇌·심 보장",ic:"❤️",c:"#E03131",title:"암·뇌·심장 보장, 진단비만으로 충분할까요?",sub:"진단비와 치료비 보장이 어떻게 다른지, 지금 보험에 무엇이 있는지 함께 확인해 드립니다.",pts:["진단비·치료비 구분 확인","지금 보험의 보장 범위 점검","가족력에 맞춘 상담"],faq:[["뇌졸중 진단비가 있으면 충분한가요?","보장 범위(질병 코드)에 따라 다릅니다. 약관 기준으로 확인해 드립니다."]]},
 kids:{n:"어린이보험",ic:"🧸",c:"#F59F00",title:"우리 아이 보험, 지금 준비가 가장 좋습니다",sub:"태아·어린이 보험의 보장과 기간을 쉽게 비교해 드립니다.",pts:["태아·어린이 보장 비교","만기·납입 기간 설계","형제자매 보험 정리"],faq:[["언제 가입하는 게 좋나요?","상품마다 가입 가능 시기가 다릅니다. 상담 때 함께 확인해 드립니다."]]},
 pension:{n:"연금·노후",ic:"🌅",c:"#2F9E44",title:"은퇴 후 매달 받을 돈, 준비되셨나요?",sub:"국민연금과 개인연금을 합쳐 노후에 받을 금액을 쉽게 정리해 드립니다.",pts:["예상 연금 수령액 정리","세제 혜택 확인","납입 기간·방식 비교"],faq:[["연금보험은 원금이 보장되나요?","상품마다 다릅니다. 중도 해지 시 환급금이 납입한 보험료보다 적을 수 있습니다."]]},
 life:{n:"종신·상속",ic:"🏠",c:"#364FC7",title:"가족을 위한 준비, 함께 설계해 드립니다",sub:"사망보장과 상속세 재원 마련을 가족 상황에 맞춰 설명해 드립니다.",pts:["필요한 사망보장 금액 계산","상속세 재원 마련 방법","기존 종신보험 점검"],faq:[["종신보험은 저축인가요?","보장성 보험입니다. 중도 해지 시 환급금이 납입한 보험료보다 적을 수 있습니다."]]},
 biz:{n:"사업장 화재·배상",ic:"🏪",c:"#D9480F",title:"사장님, 의무보험 빠진 것 없으신가요?",sub:"업종별 의무보험과 화재·배상책임 보장을 한 번에 점검해 드립니다.",pts:["업종별 의무보험 확인","화재·배상 보장 점검","만기 관리까지"],faq:[["의무보험을 안 들면 어떻게 되나요?","법령에 따라 과태료 등 제재가 있을 수 있습니다. 업종별로 확인해 드립니다."]]},
 remodel:{n:"보험 리모델링",ic:"🔧",c:"#1098AD",title:"보험료는 그대로, 보장은 꼼꼼하게",sub:"지금 보험을 유지할지, 보완할지 장단점을 비교해 드립니다.",pts:["지금 보험 유지·보완 비교","겹치는 보장 정리","해지 전 꼭 확인할 점 안내"],faq:[["보험을 바꾸면 손해인가요?","기존 계약 해지 시 환급금 손실, 가입 거절, 보장 공백이 생길 수 있어 비교가 꼭 필요합니다."]]},
 me:{n:"본인 소개",ic:"🙋",c:"#0E7A5F",title:"믿고 맡길 수 있는 보험 파트너",sub:"보장 점검부터 보험금 청구까지 끝까지 챙겨 드립니다.",pts:["보장 점검","보험금 청구 도움","가족 보험 관리"],faq:[]}
};
const TPLS={basic:["일반형","처음 쓰기 좋은 기본 구성"],quick:["간편 문의형","제목 아래 바로 신청 칸 · 광고 유입에 적합"],explain:["설명형","특징·진행 순서·질문을 충분히 설명"],cta:["신청 강조형","큰 신청 버튼 + 화면 아래 고정 버튼"],premium:["프리미엄 상담형","진한 배경 · 설계사 프로필 강조"]};
const STEPS=["신청서 작성 (1분)","담당 설계사 연락","맞춤 상담·안내"];
function form(d,e){ return `<form class="evf lp-form" id="lpf" data-evform="${esc(e.id)}"><h3>${esc(e.form||"1:1 상담 신청")}</h3><input name="nm" maxlength="20" placeholder="이름" autocomplete="name"><input name="ph" type="tel" inputmode="numeric" maxlength="13" placeholder="휴대폰번호 010-0000-0000" autocomplete="tel">
  <label class="evag"><input type="checkbox" name="ag"> <span><b>[필수] 개인정보 수집·이용 동의</b><br>처리자: ${esc([d.company,d.branch].filter(Boolean).join(" "))} 담당 설계사 ${esc(d.name||"")} · 항목: 이름·휴대폰 · 목적: 상담 신청 접수와 연락 · 보유: 상담 종료 후 최대 1년 · 위탁: 신청 접수 시스템 운영 다온파트너스(보잇) · 동의하지 않으면 신청할 수 없습니다</span></label>
  <button class="cta" type="submit">${esc(e.btn||"무료 상담 신청하기")}</button><p class="everr"></p></form>`; }
function hero(d,e,C){ const img=e.img==="photo"&&d.photo&&/^(data:image\/|https:)/.test(d.photo)?`<img class="lp-ph" src="${esc(d.photo)}" alt="">`:e.img==="plain"?"":`<span class="lp-ic">${C.ic}</span>`;
  return `<header class="lp-hero"><div class="lp-hh">${img}<span class="lp-cat">${esc(C.n)}</span></div><h1>${esc(e.title||C.title)}</h1><p>${esc(e.sub||C.sub)}</p>${e.tpl==="cta"||e.tpl==="explain"?`<a class="cta lp-go" href="#lpf">${esc(e.btn||"무료 상담 신청하기")}</a>`:""}</header>`; }
function imgs(e){ const L=(e.imgs||[]).filter(u=>/^(data:image\/|https:)/.test(u)).slice(0,4); return L.length?`<div class="lp-imgs n${L.length}">${L.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join("")}</div>`:""; }
function pts(e,C){ const L=(e.pts&&e.pts.filter(Boolean).length?e.pts:C.pts).filter(Boolean); return L.length?`<section class="lp-sec"><h2>이런 점을 확인해 드립니다</h2><div class="lp-pts">${L.map((t,i)=>`<div><b>${String(i+1).padStart(2,"0")}</b><span>${esc(t)}</span></div>`).join("")}</div></section>`:""; }
function steps(){ return `<section class="lp-sec"><h2>진행 순서</h2><ol class="lp-steps">${STEPS.map(t=>`<li><span>${esc(t)}</span></li>`).join("")}</ol></section>`; }
function faq(e,C){ const L=(e.faq&&e.faq.length?e.faq:C.faq).filter(x=>x&&x[0]); return L.length?`<section class="lp-sec"><h2>자주 묻는 질문</h2>${L.map(x=>`<details class="lp-faq"><summary>${esc(x[0])}</summary><p>${esc(x[1]||"")}</p></details>`).join("")}</section>`:""; }
function who(d){ return `<section class="lp-sec lp-who">${d.photo&&/^(data:image\/|https:)/.test(d.photo)?`<img src="${esc(d.photo)}" alt="">`:`<span class="lp-av">${esc((d.name||"?").slice(0,1))}</span>`}<div><b>${esc(d.name||"")} ${esc(d.title||"설계사")}</b><small>${esc([d.company,d.branch].filter(Boolean).join(" "))}</small>${d.greet?`<p>${esc(d.greet)}</p>`:""}</div></section>`; }
function foot(d,e){ return `<footer class="lp-ft">${e.sim?`<span class="lp-adok">✅ 광고심의필 · ${esc(e.sim)}</span><br>`:""}${d.reg?`보험설계사 등록번호 ${esc(d.reg)} · `:""}${esc([d.company,d.branch].filter(Boolean).join(" "))} 소속<br>보험계약 체결 전 상품설명서와 약관을 반드시 읽어 보시기 바랍니다. 기존 계약을 해지하고 새 계약을 체결하면 인수 거절, 보험료 인상, 보장 내용 변경 등 불이익이 생길 수 있습니다. 보험금 지급 여부와 금액은 보험회사가 약관에 따라 정합니다.</footer>`; }
function html(d,e){ e=e||{}; const C=CATS[e.cat]||CATS.analysis, tpl=TPLS[e.tpl]?e.tpl:"basic", col=/^#[0-9a-f]{6}$/i.test(e.color||"")?e.color:C.c;
  const parts= tpl==="quick"?[hero(d,e,C),imgs(e),form(d,e),pts(e,C),who(d),faq(e,C)]
    : tpl==="explain"?[hero(d,e,C),imgs(e),pts(e,C),steps(),faq(e,C),who(d),form(d,e)]
    : tpl==="cta"?[hero(d,e,C),imgs(e),pts(e,C),steps(),form(d,e),who(d),faq(e,C)]
    : tpl==="premium"?[hero(d,e,C),imgs(e),who(d),pts(e,C),form(d,e),faq(e,C)]
    : [hero(d,e,C),imgs(e),pts(e,C),steps(),who(d),form(d,e),faq(e,C)];
  return `<div class="lp lp-${tpl}" style="--lpc:${col}">${parts.join("")}${foot(d,e)}${tpl==="cta"?`<a class="lp-sticky" href="#lpf">${esc(e.btn||"무료 상담 신청하기")}</a>`:""}</div>`; }
const CSS=`.lp{font-family:var(--f-ui,'Pretendard','IBM Plex Sans KR',system-ui,sans-serif);color:#18221F;background:#F3F6F5;font-size:14px;line-height:1.55;padding-bottom:16px;position:relative;word-break:keep-all}
.lp .lp-hero{margin:0;max-width:none;align-items:stretch;padding:20px 16px 18px;background:linear-gradient(165deg,color-mix(in srgb,var(--lpc) 14%,#fff),#fff 75%);display:flex;flex-direction:column;gap:8px;text-align:left}
.lp-hh{display:flex;align-items:center;gap:10px}
.lp-ic{width:44px;height:44px;border-radius:13px;background:#fff;box-shadow:0 4px 12px color-mix(in srgb,var(--lpc) 25%,transparent);display:flex;align-items:center;justify-content:center;font-size:24px;flex:none}
.lp-ph{width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.12);flex:none}
.lp-cat{font-size:12px;font-weight:800;color:var(--lpc);background:color-mix(in srgb,var(--lpc) 12%,#fff);border-radius:99px;padding:3px 10px}
.lp .lp-hero h1{margin:2px 0 0;font-size:21px;line-height:1.35;letter-spacing:-.4px}.lp .lp-hero p{margin:0;color:#4A5753;font-size:13.5px}
.lp .cta{display:block;text-align:center;background:var(--lpc);color:#fff;border:0;border-radius:11px;padding:12px;font:inherit;font-weight:800;font-size:15px;text-decoration:none;cursor:pointer;width:100%;box-sizing:border-box}
.lp-go{margin-top:6px;box-shadow:0 6px 14px color-mix(in srgb,var(--lpc) 30%,transparent)}
.lp-imgs{display:grid;gap:6px;margin:10px 12px 0}.lp-imgs.n1{grid-template-columns:1fr}.lp-imgs.n2,.lp-imgs.n4{grid-template-columns:1fr 1fr}.lp-imgs.n3{grid-template-columns:1fr 1fr}.lp-imgs.n3 img:first-child{grid-column:1/-1}
.lp-imgs img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;display:block;background:#E9EEEC}.lp-imgs.n1 img{aspect-ratio:auto;max-height:320px}
.lp-sec{margin:10px 12px 0;background:#fff;border-radius:14px;padding:14px;border:1px solid #E5EAE8}.lp-sec h2{margin:0 0 10px;font-size:15px;letter-spacing:-.2px}
.lp-pts{display:flex;flex-direction:column;gap:7px}.lp-pts div{display:flex;gap:10px;align-items:center;font-size:14px}.lp-pts b{flex:none;width:26px;height:26px;border-radius:8px;background:color-mix(in srgb,var(--lpc) 12%,#fff);color:var(--lpc);display:flex;align-items:center;justify-content:center;font-size:11.5px}
.lp-steps{margin:0;padding:0;list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.lp-steps li{counter-increment:s;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;background:#F7FAF9;border-radius:10px;padding:9px 4px;font-size:12px;font-weight:600;line-height:1.35}.lp-steps li::before{content:counter(s);width:22px;height:22px;border-radius:50%;background:var(--lpc);color:#fff;font-weight:800;font-size:11.5px;display:flex;align-items:center;justify-content:center}
.lp-faq{border-top:1px solid #EEF1EF;padding:8px 0}.lp-faq:first-of-type{border-top:0;padding-top:0}.lp-faq summary{font-weight:700;cursor:pointer;font-size:13.5px}.lp-faq p{margin:5px 0 0;color:#4A5753;font-size:13px}
.lp-who{display:flex;gap:12px;align-items:center}.lp-who img,.lp-av{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:none;background:var(--lpc);color:#fff;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800}.lp-who b{font-size:14.5px}.lp-who small{display:block;color:#6B7773;font-size:12px}.lp-who p{margin:4px 0 0;font-size:12.5px;color:#4A5753}
.lp-form{margin:10px 12px 0;background:#fff;border-radius:14px;padding:14px;border:2px solid var(--lpc);display:flex;flex-direction:column;gap:7px}.lp-form h3{margin:0 0 2px;font-size:15.5px}
.lp-form input[name=nm],.lp-form input[name=ph]{padding:11px 12px;border:1.5px solid #D5DDD9;border-radius:10px;font:inherit;font-size:14px;width:100%;box-sizing:border-box}.lp-form .evag{font-size:11px;color:#5A6662;display:flex;gap:6px;line-height:1.45}.lp-form .everr{color:#C92A2A;margin:0;font-size:12.5px}
.lp-adok{display:inline-block;margin-bottom:4px;padding:2px 8px;border-radius:999px;background:#E6FCF5;color:#0B7A57;font-size:11px;font-weight:700;border:1px solid #B2F2DB}
.lp-ft{margin:12px 14px 0;font-size:10.5px;color:#7A8682;line-height:1.6}.lp-ft b{color:#4A5753}
.lp-quick .lp-form{box-shadow:0 8px 20px rgba(0,0,0,.07)}
.lp-cta{padding-bottom:70px}.lp-sticky{position:sticky;bottom:8px;display:block;margin:12px 12px 0;text-align:center;background:var(--lpc);color:#fff;border-radius:12px;padding:12px;font-weight:800;font-size:15px;text-decoration:none;box-shadow:0 8px 20px rgba(0,0,0,.2)}
.lp-premium{background:#0F1513}.lp.lp-premium .lp-hero{background:linear-gradient(165deg,color-mix(in srgb,var(--lpc) 55%,#000),#0F1513);color:#fff}.lp.lp-premium .lp-hero p{color:#DDE5E1}.lp.lp-premium .lp-hero h1{color:#fff}.lp-premium .lp-cat{background:rgba(255,255,255,.12);color:#fff}
.lp-premium .lp-sec{background:#182020;border-color:#26302D;color:#EEF2F0}.lp-premium .lp-pts b{background:rgba(255,255,255,.08);color:#fff}.lp-premium .lp-steps li{background:#202A27}.lp-premium .lp-faq p,.lp-premium .lp-who small,.lp-premium .lp-who p{color:#AEB8B4}.lp-premium .lp-form{background:#fff;color:#18221F}.lp-premium .lp-ft{color:#7E8A86}
.lp-explain .lp-pts div{background:#F7FAF9;border-radius:10px;padding:9px 10px}`;
window.BOIT_LP={CATS,TPLS,html,CSS};
})();
