/* 보잇 · 보험사 전산·연락처 (2026-11-25 대표 지시)
   자료: grow.ai.kr 보험사 업무지원(보험회사전산) 목록과 같은 내용. 바뀐 번호는 이 파일 DESK만 고치면 됨 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DESK=[{"n":"KB손해보험","c":"손해보험","col":"#FFB81C","cs":"1544-0114","im":"1544-0019","hd":"1544-8119","fax":"0505-136-6500","dfax":"","card":"구분: 초회,계속분 가능 / 수납: 계속분 설계사수납 / 카드범위: 계약자,배우자,직계가족","sys":"https://nsales.kbinsure.co.kr/eus/ch/ch_index.jsp","form":"https://www.kbinsure.co.kr/CG205020001.ec","terms":"https://www.kbinsure.co.kr/CG802030001.ec","addr":"서울 마포구 양화로 19, (합정동) KB손해보험 합정빌딩 19층 인보험사고접수센터 (04027)"},{"n":"삼성화재","c":"손해보험","col":"#1428A0","cs":"1588-5114","im":"1566-0553","hd":"1899-5005","fax":"0505-162-0872","dfax":"","card":"","sys":"https://erp.samsungfire.com/","form":"https://www.samsungfire.com/claim/P_P03_01_02_009.html","terms":"https://www.samsungfire.com/page/VH.REIF0011.do","addr":"서울 영등포구 영등포로5길 19, 동아프라임밸리 504호 삼성화재 장기보험접수팀 (07275)"},{"n":"현대해상","c":"손해보험","col":"#004EA2","cs":"1588-5656","im":"1577-3223","hd":"02-2628-4567","fax":"0507-774-6060","dfax":"","card":"","sys":"https://sp.hi.co.kr","form":"https://www.hi.co.kr/serviceAction.do?menuId=100631","terms":"https://www.hi.co.kr/serviceAction.do?menuId=100931","addr":"서울 영등포구 국회대로 543, (당산동4가) 동양타워빌딩 7층 (07219)"},{"n":"DB손해보험","c":"손해보험","col":"#F58220","cs":"1588-0100","im":"1566-0757","hd":"02-2262-1241","fax":"0505-181-4862","dfax":"","card":"","sys":"https://www.mdbins.com/","form":"https://www.idbins.com/pc/bizxpress/ct/dc/FWCUSV1301.shtm","terms":"https://www.idbins.com/FWMAIV1534.do","addr":"전북 전주시 완산구 서원로 99, 전주우체국 사서함 15호 DB손해보험 사고접수팀 (54966)"},{"n":"메리츠화재","c":"손해보험","col":"#E4032E","cs":"1566-7711","im":"1577-7711","hd":"02-3786-2777","fax":"0505-021-3400","dfax":"","card":"","sys":"http://sales.meritzfire.com","form":"https://m.meritzfire.com/compensation/longterm-insurance/request.do","terms":"https://www.meritzfire.com/disclosure/product-announcement/product-list.do?vMode=PC","addr":"경기 부천시 원미구 송내대로 80, 메리츠화재빌딩 6층 사고접수파트 (14623)"},{"n":"한화손해보험","c":"손해보험","col":"#FF4800","cs":"1566-8000","im":"1670-1882","hd":"02-316-0111","fax":"0502-779-1004","dfax":"","card":"","sys":"https://portal.hwgeneralins.com/","form":"https://www.hwgeneralins.com/fplaza/compensation/receipt01.do","terms":"https://www.hwgeneralins.com/notice/ir/product-main.do?mtoh=Y","addr":"서울 영등포구 은행로 30, 한화손해보험 장기보험심사팀 (사고보험금 접수담당자) (07327)"},{"n":"흥국화재","c":"손해보험","col":"#F7941D","cs":"1688-1688","im":"1688-6997","hd":"031-786-8088","fax":"0504-800-0700","dfax":"","card":"","sys":"https://sales.heungkukfire.co.kr/#/login","form":"https://www.heungkukfire.co.kr/FRW/compensation/accidentDocInfo.do","terms":"https://www.heungkukfire.co.kr/FRW/announce/insGoodsGongsiSale.do","addr":"서울시 영등포구 버드나루로 2길 7, 흥국생명빌딩 9층 접수담당자 (07254)"},{"n":"NH농협손해보험","c":"손해보험","col":"#00A366","cs":"1644-9000","im":"1644-9600","hd":"1644-0090","fax":"0505-060-7000","dfax":"","card":"","sys":"https://www.nhfire.co.kr/fc/fd.nhfire","form":"https://www.nhfire.co.kr/customer/bilgdcm/retrieveBilgDcmList.nhfire","terms":"https://www.nhfire.co.kr/announce/productAnnounce/retrieveInsuranceProductsAnnounce.nhfire","addr":"서울 서대문구 경기대로58, 경기빌딩 503호 농협손해보험 사고접수팀 (03736)"},{"n":"라이나손해보험","c":"손해보험","col":"#003D6E","cs":"1566-5800","im":"","hd":"","fax":"02-6742-3992","dfax":"02-6742-3991~2","card":"","sys":"https://ga.linagi.com/","form":"https://www.chubb.com/kr-kr/claims/report-a-claim.html","terms":"https://www.lina.co.kr","addr":"서울 종로구 종로6, 광화문 우체국 사서함 386(서린동) (03187)"},{"n":"롯데손해보험","c":"손해보험","col":"#ED1C24","cs":"1588-3344","im":"1600-5182","hd":"1599-8260","fax":"0507-333-9999","dfax":"","card":"","sys":"https://lottero.lotteins.co.kr/ncrmwebroot/webfw/html/nawlogon.jsp","form":"https://www.lotteins.co.kr/web/C/D/C/cdc_claim_0502.jsp","terms":"https://www.lotteins.co.kr/web/C/D/H/cdh170.jsp","addr":"서울 용산구 원효로90길 11, 용산더프라임빌딩 업무동 20층 롯데손해보험 장기사고접수파트(04315)"},{"n":"하나손해보험","c":"손해보험","col":"#009490","cs":"1566-3000","im":"1566-3000 (3번)","hd":"02-2127-2308","fax":"0504-3764-0765","dfax":"","card":"","sys":"https://sfa.saleshana.com","form":"https://www.hanainsure.co.kr/w/claim/carReward/rewardDocumentGuide","terms":"https://m.hanainsure.co.kr/w/disclosure/product/saleProduct","addr":"서울 종로구 창경궁로 158, (인의동) 하나손해보험 보상팀 (03137)"},{"n":"미래에셋생명","c":"생명보험","col":"#0068B7","cs":"1588-0220","im":"","hd":"02-3271-5108","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"http://www.loveageplan.com","form":"https://life.miraeasset.com/Cmmn/lifePage.do?cp=MNT-CC-012","terms":"https://life.miraeasset.com/Cmmn/lifePage.do?cp=MNT-CC-012","addr":"서울 영등포구 선유로 49길 23, 아이에스비즈타워 13층 미래에셋생명 보험금 접수 담당자 (07208)"},{"n":"삼성생명","c":"생명보험","col":"#1428A0","cs":"1588-3114","im":"","hd":"02-311-4500","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://ga.samsunglife.com","form":"https://www.samsunglife.com/individual/cs/guide/MDP-CURDO010100M","terms":"https://www.samsunglife.com/individual/products/disclosure/sales/PDO-PRPRI010110M","addr":"부산우체국 사서함 189호 삼성생명 사고보험금 접수담당자"},{"n":"교보생명","c":"생명보험","col":"#0066B3","cs":"1588-1001","im":"","hd":"","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"http://ga.kyobo.com","form":"https://www.kyobo.com/dgt/web/customer/support/need-papers/list","terms":"https://www.kyobo.com/dgt/web/product-official/information","addr":"서울 영등포구 영등포로 96, 교보생명빌딩 6층, 교보생명 사고보험금 우편청구 담당자 (07291)"},{"n":"한화생명","c":"생명보험","col":"#FF4800","cs":"1588-6363","im":"","hd":"1522-6379","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://hmp.hanwhalife.com/online/ga","form":"https://www.hanwhalife.com/static/main/myPage/insurance/accident/document/MY_INAPADC_T10000.jsp","terms":"https://www.hanwhalife.com/main/disclosure/goods/disclosurenotice/DF_GDDN000_P10000.do","addr":"서울 마포구 마포대로 155, LG마포빌딩 3층 한화생명 사고보험금 우편청구 심사 담당자 (04143)"},{"n":"KDB생명","c":"생명보험","col":"#004EA2","cs":"1588-4040","im":"","hd":"02-6303-2771","fax":"02-2669-6500","dfax":"","card":"","sys":"http://kss.kdblife.co.kr","form":"https://www.kdblife.co.kr/ajax.do?scrId=HCSCT006M01P","terms":"https://www.kdblife.co.kr","addr":"광주 서구 천변좌로 268, KDB생명빌딩 15층 사고보험금 우편청구 담당자 (61925)"},{"n":"신한라이프","c":"생명보험","col":"#0046FF","cs":"1588-5580","im":"","hd":"02-3455-4119","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://ga.shinhanlife.co.kr","form":"https://www.shinhanlife.co.kr/hp/cdhf0020t02.do","terms":"https://www.shinhanlife.co.kr/hp/cdhi0020t01.do","addr":"서울 중구 소공로 70, 서울중앙우체국 사서함 160호 신한라이프 보험금접수 담당자 (04535)"},{"n":"라이나생명","c":"생명보험","col":"#003D6E","cs":"1588-0058","im":"","hd":"","fax":"02-6944-1200","dfax":"","card":"","sys":"https://ga.lina.co.kr/html/gap/GA/GAZ910M0.html","form":"https://www.lina.co.kr/cms/upload/upload/cms/wss/insrmoney_doc/1/A0124.pdf","terms":"https://www.lina.co.kr/disclosure/product-public-announcement/product-guide","addr":"서울 종로구 삼봉로 48, (청진동 188) 라이나타워 보험금 담당자 (03156)"},{"n":"메트라이프생명","c":"생명보험","col":"#00A9E0","cs":"1588-9600","im":"","hd":"1899-0751","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://metplus.metlife.co.kr/","form":"https://cyber.metlife.co.kr/claim/requiredDocumentNotice","terms":"https://brand.metlife.co.kr/pn/paReal/insuProductDisclMain.do","addr":"서울 강남구 테헤란로 316, 메트라이프타워 클레임서비스팀 (06211)"},{"n":"동양생명","c":"생명보험","col":"#FF6600","cs":"1577-1004","im":"","hd":"02-728-9900","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"http://1004.myangel.co.kr/","form":"https://www.myangel.co.kr/Mn","terms":"https://www.myangel.co.kr","addr":"서울 영등포구 선유로49길 23, 아이에스비즈타워 2차 12층 동양생명 보험심사팀 (07208)"},{"n":"ABL생명","c":"생명보험","col":"#002856","cs":"1588-6500","im":"","hd":"02-3787-8583","fax":"02-3299-5544","dfax":"","card":"","sys":"https://ga.abllife.co.kr","form":"https://www.abllife.co.kr/st/custDesk/insSrvcGudn/acdtInsmClamGudn/acdtInsmClamGudn3?page=index","terms":"https://www.abllife.co.kr","addr":""},{"n":"흥국생명","c":"생명보험","col":"#F7941D","cs":"1588-2288","im":"","hd":"031-786-8088","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://sales.heungkuklife.co.kr/","form":"https://www.heungkuklife.co.kr/jsps/front/help/customer_require_tab.jsp","terms":"https://www.heungkuklife.co.kr","addr":"서울 영등포구 버드나루로2길 7, 2층 흥국생명 사고접수센터 (07254)"},{"n":"DB생명","c":"생명보험","col":"#F58220","cs":"1588-3131","im":"","hd":"02-2119-5151","fax":"0505-129-3134","dfax":"","card":"","sys":"http://etopia.dongbulife.com","form":"https://www.idblife.com/support/guide/acbf_clm","terms":"https://www.idblife.com/notice/product/sale","addr":"서울 성동구 아차산로 17길 48, SK V1 401호 DB생명 보험금 접수 담당자 (04799)"},{"n":"IM라이프","c":"생명보험","col":"#00AEEF","cs":"","im":"","hd":"02-2087-9594","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://fgs.imlifeins.co.kr:8443/","form":"","terms":"https://www.imlifeins.co.kr/BA/BA_A010.do","addr":"서울 중구 통일로 2길 16 (순화동 216) AIA타워 25층 AIA생명 보험금팀 (04511)"},{"n":"하나생명","c":"생명보험","col":"#009490","cs":"1577-1112","im":"","hd":"02-6719-6722","fax":"콜센터 가상번호 부여","dfax":"","card":"","sys":"https://ga.hanalife.co.kr","form":"","terms":"https://www.hanalife.co.kr/anm/product/productIntro.do","addr":"서울 중구 을지로 66, 하나생명 보험금 접수담당자 (04538)"},{"n":"KB라이프생명","c":"생명보험","col":"#FFB81C","cs":"1588-9922","im":"","hd":"1899-3899","fax":"02-390-4629","dfax":"","card":"","sys":"http://sfa.kblife.co.kr","form":"https://www.kblife.co.kr/customer-center/informRequiredDocument.do","terms":"","addr":"서울 영등포구 국제금융로 2길 28, KB금융타워 15층 보험금심사팀 (07325)"},{"n":"푸본현대생명","c":"생명보험","col":"#005BAC","cs":"1577-3311","im":"","hd":"080-860-1212","fax":"0505-106-0311","dfax":"","card":"구분: 초회, 계속분 가능","sys":"https://www.fubonhyundai.com","form":"","terms":"https://www.fubonhyundai.com","addr":"서울 영등포구 여의나루로 57, 푸본현대생명 보험금팀 (07327)"},{"n":"우체국보험","c":"공제","col":"#E8380D","cs":"1599-0100","im":"","hd":"","fax":"","dfax":"","card":"해당사항 없음","sys":"","form":"https://www.epostbank.go.kr","terms":"https://www.epostbank.go.kr","addr":"우편 청구 : 관할 우체국"},{"n":"수협보험","c":"공제","col":"#0B4DA2","cs":"1588-4119","im":"","hd":"","fax":"","dfax":"","card":"해당사항 없음","sys":"","form":"https://www.suhyup-bank.com","terms":"https://www.suhyup-bank.com","addr":"서울 영등포구 은행로 54, 수협재단빌딩 (공제보상실 앞) (07241)"},{"n":"신협","c":"공제","col":"#E5B200","cs":"1544-3030","im":"","hd":"","fax":"","dfax":"","card":"해당사항 없음","sys":"","form":"https://www.cu.co.kr","terms":"https://www.cu.co.kr","addr":"대전 서구 한밭대로 745, 신협중앙회 17층 고객지원센터 보상지원 담당자 (35209)"}];
const D={q:"",cat:"전체",open:{}};
const lk=(u,t)=>u?`<a class="dk-l" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`:"";
/* 홈 화면과 같은 보험사 로고(insName) 사용, 없으면 색 원 + 첫 글자 */
function logo(x){ try{ if(typeof INSURERS!=="undefined"&&typeof insName==="function"){ const k=x.n.replace(/\s/g,"");
  const i=INSURERS.find(v=>{ const m=v.name.replace(/\(.*?\)|\s/g,""); return m===k||m.startsWith(k)||k.startsWith(m); }); if(i) return insName(i,24,170); } }catch(e){}
  return `<span class="dk-ini" style="background:${esc(x.col||"#0E7A5F")}">${esc(x.n.slice(0,1))}</span><b class="dk-nm">${esc(x.n)}</b>`; }
function tile(t,v,main){ if(!v) return `<div class="dk-t off"><span>${t}</span><b>-</b></div>`;
  const d=String(v).replace(/[^\d]/g,""), num=/^\d{8,12}$/.test(d);
  return `<button type="button" class="dk-t${main?" main":""}" data-dkcp="${esc(v)}" title="눌러서 복사"><span>${t}</span><b>${esc(v)}</b><i>복사</i></button>`; }

/* ===== 내 전산 계정 (2026-12-01 대표 지시) =====
   설계사마다 보험사 전산 코드·아이디·비밀번호가 다름 → 카드에 저장해 두고 [전산 ↗] 누를 때 바로 복사.
   보안: 설계사가 정한 '계정 잠금 비밀번호'(8자 이상 영문+숫자)로 브라우저에서 암호화(PBKDF2 310,000회 → AES-GCM 256).
   서버(app_state)에는 암호문만 저장 → 다온파트너스·관리자도 볼 수 없음. 잠금 해제는 10분 유지 후 자동 잠김, 새로고침·로그아웃 시 잠김.
   잠금 비밀번호를 잊으면 복구 불가(재설정 시 저장된 계정 모두 삭제).
   저장 위치: ME.insAcct={v,salt,chk:{enc,iv},box:{enc,iv},names:[보험사명…]}  (names는 '저장됨' 표시용, 아이디·비번 없음) */
const V=(function(){
  const te=new TextEncoder(), td=new TextDecoder();
  const b64e=a=>btoa(String.fromCharCode(...new Uint8Array(a))), b64d=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
  const ITER=310000, CHK="boit-acct-ok", UNLOCK_MS=10*60e3, PW_SHOW=20e3, CLIP_CLEAR=30e3;
  let KEY=null, KEY_AT=0, BOX=null, timer=null;
  const uid=()=>(typeof CLOUD!=="undefined"&&CLOUD.user&&CLOUD.user.id)||"demo";
  const me=()=>(typeof ME!=="undefined"?ME:{});
  if(typeof cloudSnap==="function"){ const orig=cloudSnap; window.cloudSnap=cloudSnap=function(){ const s=orig.apply(this,arguments); if(s&&s.me) s.me.insAcct=me().insAcct||null; return s; }; }
  const save=()=>{ if(typeof cloudSave==="function") try{ cloudSave(true); }catch(_){} };
  async function derive(pin,salt){ const base=await crypto.subtle.importKey("raw",te.encode(pin),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",salt:te.encode(uid()+":acct:"+salt),iterations:ITER,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]); }
  async function enc(k,t){ const iv=crypto.getRandomValues(new Uint8Array(12)); return {enc:b64e(await crypto.subtle.encrypt({name:"AES-GCM",iv},k,te.encode(t))),iv:b64e(iv)}; }
  async function dec(k,o){ return td.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:b64d(o.iv)},k,b64d(o.enc))); }
  const open=()=>KEY&&Date.now()-KEY_AT<UNLOCK_MS;
  function lock(){ KEY=null; BOX=null; clearTimeout(timer); }
  function touch(){ KEY_AT=Date.now(); clearTimeout(timer); timer=setTimeout(()=>{ lock(); toast("🔒 10분이 지나 내 전산 계정을 잠갔습니다"); rr(); },UNLOCK_MS); }
  const rr=()=>{ try{ render(); }catch(_){} };
  function has(n){ const A=me().insAcct; return !!(A&&Array.isArray(A.names)&&A.names.includes(n)); }

  /* --- 화면 조각 --- */
  function toast(t,bad){ let b=document.getElementById("dk-toast"); if(!b){ b=document.createElement("div"); b.id="dk-toast"; document.body.appendChild(b); }
    b.textContent=t; b.className=bad?"bad":""; b.hidden=false; clearTimeout(b._t); b._t=setTimeout(()=>{ b.hidden=true; },2200); }
  function modal(html){ let m=document.getElementById("dk-modal"); if(!m){ m=document.createElement("div"); m.id="dk-modal"; document.body.appendChild(m); }
    m.innerHTML=`<div class="panel dk-mb" role="dialog" aria-modal="true">${html}</div>`; m.hidden=false; m.onclick=e=>{ if(e.target===m) close(); }; return m; }
  function close(){ const m=document.getElementById("dk-modal"); if(m){ m.hidden=true; m.innerHTML=""; } }
  function bar(){ const A=me().insAcct, n=A&&A.names?A.names.length:0;
    if(!A) return `<button type="button" class="dk-vb" data-dkv="setup">🔑 내 전산 아이디·비번 저장하기</button>`;
    return open()?`<span class="dk-vb on">🔓 내 계정 열림 <small>(${n}곳 · 10분 뒤 자동 잠김)</small><button type="button" data-dkv="lock">지금 잠그기</button></span>`
                 :`<button type="button" class="dk-vb" data-dkv="unlock">🔒 내 계정 ${n}곳 저장됨 · 열기</button>`; }
  function row(x){ const A=me().insAcct;
    if(!has(x.n)) return `<button type="button" class="dk-add" data-dkadd="${esc(x.n)}">+ 내 아이디·비번 저장</button>`;
    if(!open()) return `<button type="button" class="dk-acc lk" data-dkv="unlock"><span>내 계정</span><b>🔒 저장됨 · 눌러서 열기</b></button>`;
    const a=(BOX&&BOX[x.n])||{};
    return `<div class="dk-acc"><span>내 계정</span><div class="dk-ab">${a.code?`<button type="button" data-dkcpv="code" data-n="${esc(x.n)}">코드 <b>${esc(a.code)}</b></button>`:""}${a.id?`<button type="button" data-dkcpv="id" data-n="${esc(x.n)}">아이디 <b>${esc(a.id)}</b></button>`:""}${a.pw?`<button type="button" data-dkcpv="pw" data-n="${esc(x.n)}">비밀번호 <b>••••••</b></button>`:""}</div><button type="button" class="dk-ed" data-dkadd="${esc(x.n)}" title="수정">수정</button></div>`; }

  /* --- 잠금 해제 / 처음 설정 --- */
  function unlock(){ return new Promise(res=>{
    if(open()){ touch(); return res(true); }
    if(me().demo){ toast("체험 모드에서는 계정을 저장할 수 없습니다",true); return res(false); }
    const A=me().insAcct;
    if(!A){
      modal(`<h2>내 전산 아이디·비번 저장 켜기</h2>
        <div class="dk-rule"><b>이렇게 보관됩니다</b><br>
        · 지금 정하는 <b>잠금 비밀번호</b>로 이 기기에서 암호화한 뒤 저장합니다. 보잇·다온파트너스 관리자도 내용을 볼 수 없습니다.<br>
        · 열면 10분 동안만 보이고 자동으로 잠깁니다.<br>
        · <b>잠금 비밀번호를 잊으면 저장한 계정을 되살릴 수 없습니다</b> (다시 정하면 모두 지워짐).<br>
        · 보험사 전산 계정은 본인만 쓰는 것입니다. 다른 사람과 같이 쓰는 PC에서는 다 쓰고 [지금 잠그기]를 누르세요.</div>
        <div class="field"><label for="dkv-p1">잠금 비밀번호 (8자 이상, 영문+숫자)</label><input id="dkv-p1" type="password" autocomplete="new-password" maxlength="40"></div>
        <div class="field"><label for="dkv-p2">잠금 비밀번호 확인</label><input id="dkv-p2" type="password" autocomplete="new-password" maxlength="40"></div>
        <p class="note" style="margin:0">보잇 로그인 비밀번호·보험사 전산 비밀번호와 다른 것으로 정하세요.</p>
        <p class="note err" id="dkv-msg"></p>
        <div class="dk-btns"><button class="btn primary" type="button" id="dkv-ok">켜기</button><button class="btn" type="button" id="dkv-x">취소</button></div>`);
      document.getElementById("dkv-p1").focus();
      document.getElementById("dkv-x").onclick=()=>{ close(); res(false); };
      document.getElementById("dkv-ok").onclick=async()=>{ const p1=document.getElementById("dkv-p1").value, p2=document.getElementById("dkv-p2").value, m=document.getElementById("dkv-msg");
        if(p1.length<8||!/[A-Za-z]/.test(p1)||!/\d/.test(p1)){ m.textContent="8자 이상, 영문과 숫자를 섞어 주세요."; return; }
        if(p1!==p2){ m.textContent="두 번 입력한 비밀번호가 다릅니다."; return; }
        m.textContent="설정 중…"; const salt=b64e(crypto.getRandomValues(new Uint8Array(16))), k=await derive(p1,salt);
        BOX={}; me().insAcct={v:1,salt,chk:await enc(k,CHK),box:await enc(k,"{}"),names:[],at:new Date().toISOString()}; save();
        KEY=k; touch(); close(); toast("✅ 내 계정 저장을 켰습니다"); res(true); };
      return;
    }
    modal(`<h2>내 전산 계정 열기</h2>
      <div class="field"><label for="dkv-p">잠금 비밀번호</label><input id="dkv-p" type="password" autocomplete="current-password" maxlength="40"></div>
      <p class="note err" id="dkv-msg"></p>
      <div class="dk-btns"><button class="btn primary" type="button" id="dkv-ok">열기</button><button class="btn" type="button" id="dkv-x">취소</button><button class="lnk" type="button" id="dkv-reset" style="margin-left:auto">잠금 비밀번호를 잊었어요</button></div>`);
    const inp=document.getElementById("dkv-p"); inp.focus();
    const go=async()=>{ const m=document.getElementById("dkv-msg"); m.textContent="확인 중…";
      try{ const k=await derive(inp.value,A.salt); if(await dec(k,A.chk)!==CHK) throw 0; BOX=JSON.parse(await dec(k,A.box)||"{}"); KEY=k; touch(); close(); toast("🔓 내 계정을 열었습니다 (10분)"); res(true); }
      catch(e){ m.textContent="잠금 비밀번호가 맞지 않습니다."; } };
    document.getElementById("dkv-ok").onclick=go; inp.onkeydown=e=>{ if(e.key==="Enter") go(); };
    document.getElementById("dkv-x").onclick=()=>{ close(); res(false); };
    document.getElementById("dkv-reset").onclick=()=>{ const n=(A.names||[]).length;
      if(!confirm(`잠금 비밀번호를 새로 정하면 저장한 보험사 계정 ${n}곳이 모두 지워집니다 (다시 열 방법이 없기 때문). 계속할까요?`)) return;
      me().insAcct=null; lock(); save(); close(); toast(`🗑 저장한 계정 ${n}곳을 지웠습니다`); unlock().then(res); };
  }); }
  async function persist(){ const A=me().insAcct; A.box=await enc(KEY,JSON.stringify(BOX)); A.names=Object.keys(BOX); A.at=new Date().toISOString(); save(); }

  /* --- 보험사 계정 입력·수정 --- */
  async function edit(n){ if(!(await unlock())) return; const a=BOX[n]||{};
    modal(`<h2>${esc(n)} · 내 전산 계정</h2>
      <div class="field"><label for="dka-code">설계사 코드·사번 <small class="note">(있으면)</small></label><input id="dka-code" value="${esc(a.code||"")}" autocomplete="off" maxlength="40"></div>
      <div class="field"><label for="dka-id">아이디</label><input id="dka-id" value="${esc(a.id||"")}" autocomplete="off" maxlength="60"></div>
      <div class="field"><label for="dka-pw">비밀번호</label><div class="dk-pwr"><input id="dka-pw" type="password" value="${esc(a.pw||"")}" autocomplete="new-password" maxlength="80"><button type="button" class="btn sm" id="dka-eye">보기</button></div></div>
      <div class="field"><label for="dka-memo">메모 <small class="note">(예: 2차 비번 힌트, 인증서 위치 — 비밀번호 자체는 적지 마세요)</small></label><input id="dka-memo" value="${esc(a.memo||"")}" autocomplete="off" maxlength="100"></div>
      <p class="note err" id="dka-msg"></p>
      <div class="dk-btns"><button class="btn primary" type="button" id="dka-ok">암호화해서 저장</button><button class="btn" type="button" id="dka-x">취소</button>${BOX[n]?`<button class="lnk" type="button" id="dka-del" style="margin-left:auto;color:var(--bad,#C92A2A)">이 계정 삭제</button>`:""}</div>`);
    const g=id=>document.getElementById(id);
    g("dka-code").focus();
    g("dka-eye").onclick=()=>{ const p=g("dka-pw"); p.type=p.type==="password"?"text":"password"; g("dka-eye").textContent=p.type==="password"?"보기":"가리기"; };
    g("dka-x").onclick=close;
    if(g("dka-del")) g("dka-del").onclick=async()=>{ if(!confirm(`${n} 계정을 삭제할까요?`)) return; delete BOX[n]; await persist(); close(); toast(`🗑 ${n} 계정을 삭제했습니다`); rr(); };
    g("dka-ok").onclick=async()=>{ const v={code:g("dka-code").value.trim(),id:g("dka-id").value.trim(),pw:g("dka-pw").value,memo:g("dka-memo").value.trim()};
      if(!v.code&&!v.id&&!v.pw){ g("dka-msg").textContent="코드·아이디·비밀번호 중 하나는 넣어 주세요."; return; }
      if(!open()){ g("dka-msg").textContent="10분이 지나 잠겼습니다. 다시 열어 주세요."; return; }
      g("dka-msg").textContent="저장 중…"; BOX[n]=v; touch(); await persist(); close(); toast(`✅ ${n} 계정을 저장했습니다`); rr(); };
  }

  /* --- [전산 ↗]: 내 계정 창 + 전산 열기 --- */
  async function go(x){ if(!(await unlock())){ return; } const a=BOX[x.n]||{};
    modal(`<h2>${esc(x.n)} 전산 로그인</h2>
      <p class="note" style="margin:0">① 복사 → ② [전산 열기] → ③ 로그인 칸에 붙여넣기(Ctrl+V)</p>
      <div class="dk-lg2">${a.code?`<div class="dk-li"><span>코드·사번</span><b>${esc(a.code)}</b><button class="btn sm" type="button" data-dkcpv="code" data-n="${esc(x.n)}">복사</button></div>`:""}
      ${a.id?`<div class="dk-li"><span>아이디</span><b>${esc(a.id)}</b><button class="btn sm" type="button" data-dkcpv="id" data-n="${esc(x.n)}">복사</button></div>`:""}
      ${a.pw?`<div class="dk-li"><span>비밀번호</span><b id="dkg-pw">••••••••</b><button class="btn sm" type="button" data-dkcpv="pw" data-n="${esc(x.n)}">복사</button><button class="lnk" type="button" id="dkg-eye">보기</button></div>`:""}
      ${a.memo?`<div class="dk-li"><span>메모</span><b class="m">${esc(a.memo)}</b><span></span></div>`:""}</div>
      <div class="dk-btns"><a class="btn primary" href="${esc(x.sys)}" target="_blank" rel="noopener" id="dkg-open">전산 열기 ↗</a><button class="btn" type="button" data-dkadd="${esc(x.n)}">수정</button><button class="btn" type="button" id="dkg-x" style="margin-left:auto">닫기</button></div>`);
    document.getElementById("dkg-x").onclick=close;
    const eye=document.getElementById("dkg-eye"); if(eye) eye.onclick=()=>{ const b=document.getElementById("dkg-pw"); b.textContent=a.pw; b.classList.add("show"); eye.hidden=true; touch();
      setTimeout(()=>{ if(document.getElementById("dkg-pw")===b){ b.textContent="••••••••"; b.classList.remove("show"); eye.hidden=false; } },PW_SHOW); };
  }
  function copy(n,k,btn){ if(!open()){ unlock().then(ok=>{ if(ok) rr(); }); return; } const v=(BOX[n]||{})[k]; if(!v) return; touch();
    (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>{
      toast(k==="pw"?"🔑 비밀번호를 복사했습니다 (30초 뒤 지움)":k==="id"?"아이디를 복사했습니다":"코드를 복사했습니다");
      if(btn){ btn.classList.add("ok"); setTimeout(()=>btn.classList.remove("ok"),1200); }
      if(k==="pw") setTimeout(()=>{ try{ if(document.hasFocus()) navigator.clipboard.writeText("").catch(()=>{}); }catch(_){} },CLIP_CLEAR);
    }).catch(()=>toast("복사하지 못했습니다",true)); }
  document.addEventListener("click",async e=>{ const t=e.target; if(!t.closest) return;
    const v=t.closest("[data-dkv]"); if(v){ const a=v.dataset.dkv; if(a==="lock"){ lock(); toast("🔒 내 계정을 잠갔습니다"); rr(); } else if(await unlock()) rr(); return; }
    const ad=t.closest("[data-dkadd]"); if(ad){ edit(ad.dataset.dkadd); return; }
    const g=t.closest("[data-dkgo]"); if(g){ const x=DESK.find(d=>d.n===g.dataset.dkgo); if(x) go(x); return; }
    const c=t.closest("[data-dkcpv]"); if(c){ copy(c.dataset.n,c.dataset.dkcpv,c); return; } });
  window.addEventListener("pagehide",lock);
  return {has,bar,row,lock};
})();
const acctRow=x=>V.row(x);
function render(){ const root=$("#dk-root"); if(!root) return;
  if(!$("#dk-css")){ const s=document.createElement("style"); s.id="dk-css"; s.textContent=CSS; document.head.appendChild(s); }
  const q=D.q.replace(/\s+/g,"").toLowerCase();
  const L=DESK.filter(x=>(D.cat==="전체"||x.c===D.cat)&&(!q||(x.n+x.cs+x.fax+x.hd).replace(/\s+/g,"").toLowerCase().includes(q)));
  root.innerHTML=`<div class="dk-top panel"><input id="dk-q" value="${esc(D.q)}" placeholder="보험사 이름·번호 검색" autocomplete="off"><div class="dk-cats">${["전체","손해보험","생명보험","공제"].map(c=>`<button type="button" data-dkc="${c}" aria-pressed="${D.cat===c}">${c}</button>`).join("")}</div><span class="note">${L.length}곳 · 번호를 누르면 복사</span>${V.bar()}</div>
  <div class="dk-grid">${L.map(x=>{ const op=!!D.open[x.n], more=x.im||x.addr||x.card||x.dfax||x.form||x.terms;
    return `<div class="dk-c" style="--k:${esc(x.col||"#0E7A5F")}"><div class="dk-h"><div class="dk-lg">${logo(x)}</div>${x.sys?(V.has(x.n)?`<button type="button" class="dk-sys" data-dkgo="${esc(x.n)}">전산 ↗</button>`:`<a class="dk-sys" href="${esc(x.sys)}" target="_blank" rel="noopener">전산 ↗</a>`):""}</div>
    <div class="dk-ts">${tile("청구 팩스",x.fax,1)}${tile("고객센터",x.cs)}${tile("헬프데스크",x.hd)}</div>
    ${x.sys?acctRow(x):""}
    ${more?`<button type="button" class="dk-more" data-dko="${esc(x.n)}" aria-expanded="${op}">${op?"접기":"주소·모니터링·서류 안내"}</button>`:""}
    ${op?`<div class="dk-x">${x.im?`<div class="dk-r"><span>완전판매 모니터링</span><b>${esc(x.im)}</b><button type="button" class="dk-cp" data-dkcp="${esc(x.im)}">복사</button></div>`:""}${x.dfax?`<div class="dk-r"><span>치과 청구 팩스</span><b>${esc(x.dfax)}</b><button type="button" class="dk-cp" data-dkcp="${esc(x.dfax)}">복사</button></div>`:""}${x.addr?`<div class="dk-r"><span>우편 청구</span><b class="a">${esc(x.addr)}</b><button type="button" class="dk-cp" data-dkcp="${esc(x.addr)}">복사</button></div>`:""}${x.card?`<div class="dk-r"><span>카드 수납</span><b class="a">${esc(x.card)}</b><span></span></div>`:""}<div class="dk-ls">${lk(x.form,"청구 서류 안내")}${lk(x.terms,"상품 약관 공시")}</div></div>`:""}</div>`; }).join("")||'<p class="note">찾는 보험사가 없습니다.</p>'}</div>
  <p class="note" style="margin:8px 2px">번호·주소는 보험사 사정으로 바뀔 수 있습니다.</p>`; }
document.addEventListener("input",e=>{ if(e.target.id!=="dk-q") return; D.q=e.target.value; const p=e.target.selectionStart; render(); const i=$("#dk-q"); i.focus(); try{ i.setSelectionRange(p,p); }catch(_){} });
document.addEventListener("click",e=>{ const t=e.target;
  const c=t.closest&&t.closest("[data-dkc]"); if(c){ D.cat=c.dataset.dkc; render(); return; }
  const o=t.closest&&t.closest("[data-dko]"); if(o){ const n=o.dataset.dko; D.open[n]=!D.open[n]; render(); return; }
  const cp=t.closest&&t.closest("[data-dkcp]"); if(cp){ const v=cp.dataset.dkcp, lab=cp.querySelector("i")||cp, old=lab.textContent;
    (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>{ lab.textContent="복사됨 ✓"; cp.classList.add("ok"); setTimeout(()=>{ lab.textContent=old; cp.classList.remove("ok"); },1200); }).catch(()=>{}); return; } });
new MutationObserver(()=>{ const sec=document.querySelector('section[data-view="insdesk"]'); if(sec&&!sec.hidden&&!$("#dk-root").children.length) render(); }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]});
const CSS=`#dk-root{display:flex;flex-direction:column;gap:14px}.dk-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 14px!important}.dk-top input{flex:1;min-width:220px;padding:9px 12px;border:1.5px solid #B7E1CF;border-radius:10px;font:inherit}
.dk-cats{display:flex;gap:6px}.dk-cats button{border:1.5px solid var(--line);background:#fff;border-radius:99px;padding:6px 14px;font:inherit;font-weight:700;cursor:pointer}.dk-cats button[aria-pressed="true"]{background:var(--accent,#0E7A5F);border-color:var(--accent,#0E7A5F);color:#fff}
.dk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px;align-items:start}
.dk-c{background:var(--surface,#fff);border:1px solid var(--line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 1px 2px rgba(0,0,0,.04);position:relative;overflow:hidden}
.dk-c::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--k)}
.dk-h{display:flex;align-items:center;gap:8px;min-height:32px}.dk-lg{flex:1;min-width:0;display:flex;align-items:center;gap:8px}
.dk-ini{width:28px;height:28px;border-radius:8px;color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex:none}.dk-nm{font-size:16px}
.dk-sys{flex:none;font-size:12.5px;font-weight:700;color:var(--k);border:1.5px solid color-mix(in srgb,var(--k) 45%,#fff);border-radius:99px;padding:4px 11px;text-decoration:none;white-space:nowrap}.dk-sys:hover{background:color-mix(in srgb,var(--k) 10%,#fff)}
.dk-ts{display:grid;grid-template-columns:1fr 1fr;gap:6px}.dk-ts .main{grid-column:1/-1;flex-direction:row;align-items:center;gap:10px}.dk-ts .main b{font-size:17px;flex:1}
.dk-t{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:2px;padding:8px 9px;border-radius:10px;background:#F4F7F6;min-width:0;position:relative}
.dk-t span{font-size:11px;color:var(--muted)}.dk-t b{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}
.dk-t i{font-style:normal;font-size:10.5px;color:var(--muted);opacity:0;transition:opacity .15s}.dk-t:hover i,.dk-t.ok i{opacity:1}.dk-t:hover{background:#EAF1EE}
.dk-t.main{background:color-mix(in srgb,var(--k) 11%,#fff)}.dk-t.main b{color:#14201C}.dk-t.ok{outline:2px solid var(--accent,#0E7A5F)}
.dk-t.off{cursor:default;opacity:.5}.dk-t.off:hover{background:#F4F7F6}
.dk-more{all:unset;cursor:pointer;font-size:12px;color:var(--muted);align-self:flex-start}.dk-more::after{content:" ▾"}.dk-more[aria-expanded="true"]::after{content:" ▴"}
.dk-x{display:flex;flex-direction:column;gap:2px;border-top:1px dashed var(--line);padding-top:6px}
.dk-r{display:grid;grid-template-columns:100px 1fr auto;gap:6px;align-items:center;font-size:12.5px;padding:3px 0}.dk-r span{color:var(--muted);font-size:12px}.dk-r b.a{font-weight:500;line-height:1.45}
.dk-cp{border:1px solid var(--line);background:#fff;border-radius:6px;padding:2px 7px;font:inherit;font-size:11px;cursor:pointer}.dk-ls{display:flex;gap:12px;margin-top:4px}.dk-l{font-size:12px;color:var(--accent,#0E7A5F)}
.dk-vb{border:1.5px solid #E8B931;background:#FFF8E1;color:#5C4500;border-radius:99px;padding:6px 14px;font:inherit;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:8px}
.dk-vb.on{background:#E7F6EF;border-color:#0E7A5F;color:#0E5A46;cursor:default}.dk-vb small{font-weight:500;color:var(--muted)}.dk-vb.on button{border:1px solid #0E7A5F;background:#fff;color:#0E7A5F;border-radius:99px;padding:2px 10px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
button.dk-sys{background:#fff;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}
.dk-add{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;color:#0E7A5F;border:1.5px dashed #9FD5BF;border-radius:10px;padding:7px 10px;text-align:center}.dk-add:hover{background:#F0FAF5}
.dk-acc{display:flex;align-items:center;gap:8px;border:1.5px solid #E8B931;background:#FFFBEA;border-radius:10px;padding:6px 8px;min-width:0}.dk-acc>span{font-size:11px;font-weight:800;color:#8A6A00;flex:none}
button.dk-acc.lk{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:8px;border:1.5px solid #E8B931;background:#FFFBEA;border-radius:10px;padding:8px 10px}button.dk-acc.lk span{font-size:11px;font-weight:800;color:#8A6A00}button.dk-acc.lk b{font-size:12.5px;color:#5C4500}
.dk-ab{display:flex;gap:5px;flex:1;min-width:0;flex-wrap:wrap}.dk-ab button{border:1px solid #E6D28A;background:#fff;border-radius:8px;padding:3px 8px;font:inherit;font-size:11.5px;color:var(--muted);cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dk-ab button b{color:#14201C;font-size:12.5px}.dk-ab button:hover,.dk-ab button.ok{background:#0E7A5F;color:#fff;border-color:#0E7A5F}.dk-ab button:hover b,.dk-ab button.ok b{color:#fff}
.dk-ed{border:0;background:none;font:inherit;font-size:11.5px;color:var(--muted);cursor:pointer;text-decoration:underline;flex:none}
#dk-modal{position:fixed;inset:0;background:rgba(10,20,16,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}#dk-modal[hidden]{display:none}
.dk-mb{max-width:460px;width:100%;max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px}.dk-mb h2{margin:0}
.dk-rule{background:#FFF8E1;border:1px solid #F0D98A;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.65}
.dk-btns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.dk-pwr{display:flex;gap:6px}.dk-pwr input{flex:1}
.dk-lg2{display:flex;flex-direction:column;gap:6px}.dk-li{display:grid;grid-template-columns:80px 1fr auto auto;gap:8px;align-items:center;background:#F4F7F6;border-radius:10px;padding:9px 10px}.dk-li span{font-size:12px;color:var(--muted)}.dk-li b{font-size:16px;letter-spacing:.3px;word-break:break-all}.dk-li b.m{font-size:13px;font-weight:500}.dk-li b.show{color:#C92A2A}.dk-li .btn.ok{background:#0E7A5F;color:#fff}
#dk-toast{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#14201C;color:#fff;padding:12px 20px;border-radius:12px;font-weight:700;font-size:15px;z-index:10000;box-shadow:0 6px 20px rgba(0,0,0,.25)}#dk-toast.bad{background:#C92A2A}#dk-toast[hidden]{display:none}
`;
window.DESK={render};
})();
