// 보잇 · 공공데이터 조회 서버 기능 (Supabase Edge Function 'pubdata') — 2026-11-25
// 2026-12-05 개척라이더: 중대재해 공장 리스트(action factory, boit_factory) · 특수건물 연면적(action bldg, 건축HUB 건축물대장) · 특수건물 후보 지역 목록(action spb/spbsync, boit_bld)
// 지금 기능: 가게 자동 진단(action diag, 카카오) · 승강기(action elev) · 어린이놀이시설 목록(action pfc, 2026-12-02) · 재난배상책임보험 대상 사업장 (행정안전부_재난배상책임보험 사업장 정보, 공공데이터포털 15125655, Base URL apis.data.go.kr/1741000/ndms)
//   mode "expire" = /insrInfo        가입시설물보험정보에서 만기(insrnc_end_ymd)가 오늘~N일 안인 곳
//   mode "lapse"  = /closeBizStatus  미가입 시설물 중 폐업·휴업자 뺀 곳 (음식점·숙박은 영업상태 빈칸이 대부분)
// 비밀값: DATA_GO_KR_KEY (공공데이터포털 일반 인증키 Decoding, 대표가 대시보드에서 직접 입력)
// 배포: supabase functions deploy pubdata --no-verify-jwt (로그인 확인은 함수 안에서 직접: 보잇 로그인 또는 다온지사 접속코드)
// 원칙: 인증키는 응답·로그에 남기지 않음. 재난배상 조회 결과는 서버에 저장하지 않음. 놀이시설은 공개 시설 목록만 boit_pfct에 하루 단위로 받아 둠(개인정보 없음).
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) || "";
const KEY = env("DATA_GO_KR_KEY");
const KAKAO = env("KAKAO_REST_KEY"); // 2026-12-02 전화번호 붙이기: 카카오 로컬 키워드 검색 (developers.kakao.com REST API 키, 대표가 대시보드에서 입력)
const SORT_MAX = 1000; // 한 번에 받는 수. 최대 5묶음(5,000곳)까지 받아 정렬
const DAY_LIMIT = 100; // 회원 1명 하루 조회 횟수 (개발계정 전체 한도 하루 10,000건)
const PER_OK = [30, 100]; // 한 쪽에 보여 줄 수 (2026-12-02: 엑셀형 표, 기본 100)
const BASE = "https://apis.data.go.kr/1741000/ndms";
// 2026-12-05 확인: 2026.7.1. 광주광역시·전라남도 폐지 → 전남광주통합특별시(놀이시설 자료 지역코드 12). 옛 이름도 받음
const SIDO = ["서울특별시","부산광역시","대구광역시","인천광역시","전남광주통합특별시","광주광역시","대전광역시","울산광역시","세종특별자치시","경기도","강원특별자치도","충청북도","충청남도","전북특별자치도","전라남도","경상북도","경상남도","제주특별자치도"];
const TPBIZ = new Set(["01","02","03","04","05","06","07","08","09","10","11","12","13","14","15","16","17","18","19","20","21"]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-daon-code",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const ymd = (d: Date) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, "");
const clean = (s: unknown, n: number) => String(s ?? "").replace(/[^\p{L}\p{N}\s\-·]/gu, "").replace(/\s+/g, " ").trim().slice(0, n);

async function useOne(uid: string) {
  // 2026-12-05 대표: 관리자(boit_admin)는 하루 조회 횟수 제한 없음 (999로 표시)
  const { data: adm } = await db.from("boit_admin").select("user_id").eq("user_id", uid).maybeSingle();
  if (adm) return 999;
  const day = ymd(new Date()).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3");
  const { data } = await db.from("boit_pubdata_use").select("n").eq("user_id", uid).eq("day", day).maybeSingle();
  const n = (data?.n || 0) + 1;
  if (n > DAY_LIMIT) return -1;
  await db.from("boit_pubdata_use").upsert({ user_id: uid, day, n });
  return DAY_LIMIT - n;
}

// 다온지사 접속코드 확인: 지사페이지 로그인과 같은 n8n(grow-crm-v2 action auth)에 물어보고 10분 기억
const DAON_API = "https://daonpartners.app.n8n.cloud/webhook/grow-crm-v2";
const daonSeen = new Map<string, { id: string; at: number }>();
async function daonUser(code: string) {
  code = code.slice(0, 64);
  const hit = daonSeen.get(code);
  if (hit && Date.now() - hit.at < 600e3) return { id: hit.id };
  try {
    const r = await fetch(DAON_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ action: "auth", code }) });
    const j: any = await r.json().catch(() => null);
    if (!j || !j.ok || !j.name) return null;
    // 하루 조회 횟수 기록용 고정 ID (접속코드에서 만든 값, 접속코드 자체는 저장 안 함)
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("daon-branch:" + code)));
    const x = [...h.slice(0, 16)].map((v) => v.toString(16).padStart(2, "0")).join("");
    const id = `${x.slice(0, 8)}-${x.slice(8, 12)}-5${x.slice(13, 16)}-a${x.slice(17, 20)}-${x.slice(20, 32)}`;
    daonSeen.set(code, { id, at: Date.now() });
    return { id };
  } catch (_) { return null; }
}

// 상호 + 주소(시군구·도로명)로 카카오 장소를 찾아, 주소가 맞는 곳의 전화번호만 붙임 (못 찾으면 빈칸)
const norm = (s: string) => s.replace(/\s+/g, "").replace(/[()·\-]/g, "");
async function phoneOf(name: string, addr: string) {
  if (!KAKAO || !name) return "";
  const parts = addr.split(/\s+/);
  const area = parts.slice(1, 3).join(" "); // 예) 아산시 탕정면
  const road = (addr.match(/\S+(로|길)\s*\d+(-\d+)?/) || [""])[0].replace(/\s+/g, " ");
  try {
    const q = new URLSearchParams({ query: `${area} ${name}`.trim(), size: "5" });
    const r = await fetch("https://dapi.kakao.com/v2/local/search/keyword.json?" + q, { headers: { Authorization: "KakaoAK " + KAKAO } });
    if (!r.ok) return "";
    const j: any = await r.json();
    const docs: any[] = j?.documents || [];
    const hit = docs.find((d) => road && norm(d.road_address_name || "").includes(norm(road)))
      || docs.find((d) => norm(d.place_name || "").includes(norm(name)) && norm(d.address_name || d.road_address_name || "").includes(norm(parts[1] || "")));
    return hit?.phone || "";
  } catch (_) { return ""; }
}

// 국세청 사업자 상태조회 (공공데이터포털 15081808). 실패하면 null
async function ntsStatus(nos: string[]): Promise<Record<string, string> | null> {
  try {
    const r = await fetch("https://api.odcloud.kr/api/nts-businessman/v1/status?" + new URLSearchParams({ serviceKey: KEY, returnType: "JSON" }), {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ b_no: nos.slice(0, 100) }) });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j || !Array.isArray(j.data)) return null;
    const m: Record<string, string> = {};
    for (const x of j.data) m[String(x.b_no || "").replace(/\D/g, "")] = String(x.b_stt || "").trim() || (/등록되지/.test(String(x.tax_type || "")) ? "국세청 미등록 번호" : "");
    return m;
  } catch (_) { return null; }
}

// 2026-12-05: 목록 전체(최대 5,000곳)를 국세청에 100개씩 나눠 조회. 같은 번호는 하루 동안 기억해 다시 묻지 않음
const ntsSeen = new Map<string, { s: string; at: number }>();
async function ntsMany(all: string[]): Promise<Record<string, string> | null> {
  const out: Record<string, string> = {}; const need: string[] = [];
  for (const n of all) { const h = ntsSeen.get(n); if (h && Date.now() - h.at < 24 * 3600e3) out[n] = h.s; else need.push(n); }
  const chunks: string[][] = []; for (let i = 0; i < need.length; i += 100) chunks.push(need.slice(i, i + 100));
  let fail = 0;
  for (let i = 0; i < chunks.length; i += 5) {
    const got = await Promise.all(chunks.slice(i, i + 5).map(ntsStatus));
    got.forEach((m, k) => { if (!m) { fail++; return; } for (const n of chunks[i + k]) { const v = m[n] || ""; out[n] = v; if (v) ntsSeen.set(n, { s: v, at: Date.now() }); } });
    if (fail && fail === i + got.length) return null; // 처음부터 계속 실패하면(사용 신청 안 됨 등) 중단
  }
  return chunks.length && fail === chunks.length ? null : out;
}

// ---------- 어린이놀이시설 (2026-12-02) ----------
// 행정안전부_어린이놀이시설 정보서비스 pfc3/getPfctInfo3 (공공데이터포털 15124519). 조건은 설치장소(instlPlaceCd)·시설명만 되고 지역 조건이 없어
// 설치장소별로 하루 1번 전체를 받아 boit_pfct에 두고 지역(rgn_cd 앞자리)으로 고름. 한 번에 최대 1,000곳씩.
// 보험 가입 정보(보험사·만기)는 이 API에 없음 → 화면에서 cpf.go.kr 상세 화면 링크로 확인.
const PFC = "https://apis.data.go.kr/1741000/pfc3/getPfctInfo3";
const PLACE: Record<string, string> = { A004: "식품접객업소", A013: "놀이제공영업소", A006: "어린이집", A007: "유치원", A012: "학원", A001: "목욕장업소", A008: "대규모점포", A009: "의료기관", A002: "도로휴게시설", A005: "아동복지시설", A010: "주택단지", A020: "주상복합", A023: "종교시설", A032: "야영장", A003: "도시공원", A011: "학교" };
const SIDO_CD: Record<string, string[]> = { "서울특별시": ["11"], "부산광역시": ["26"], "대구광역시": ["27"], "인천광역시": ["28"], "전남광주통합특별시": ["12", "29", "46"], "광주광역시": ["29", "12"], "대전광역시": ["30"], "울산광역시": ["31"], "세종특별자치시": ["36"], "경기도": ["41"], "강원특별자치도": ["42", "51"], "충청북도": ["43"], "충청남도": ["44"], "전북특별자치도": ["45", "52"], "전라남도": ["46", "12"], "경상북도": ["47"], "경상남도": ["48"], "제주특별자치도": ["50"] };
// 2026-12-05: 주택단지(A010, 4.6만 곳)·학교·도시공원을 한 번에 받으면 서버 자원 한도 초과 → 설치장소별로 6쪽(6,000곳)씩 나눠 받고 이어서 받음(boit_pfct_sync.next_pg)
const PFC_STEP = 6;
const pfcBusy = new Set<string>();
const pfcRow = (x: any, cd: string, at: string) => ({ sn: String(x.pfctSn), nm: x.pfctNm || "", addr: x.ronaAddr || x.lotnoAddr || "", daddr: x.ronaDaddr || x.lotnoDaddr || "", rgn_cd: x.rgnCd || "", rgn_nm: x.rgnCdNm || "",
  place_cd: x.instlPlaceCd || cd, place_nm: x.instlPlaceCdNm || "", duty: x.dutyCdNm || "", prvt: x.prvtPblcYnCdNm || "", oper: x.operYnCdNm || "", idrodr: x.idrodrCdNm || "",
  fcar: String(x.fcar || ""), instl_ymd: String(x.instlYmd || "").trim(), lat: x.latCrtsVl || "", lng: x.lotCrtsVl || "", synced_at: at });
async function pfcStep(cd: string): Promise<{ done: boolean }> {
  const { data: st } = await db.from("boit_pfct_sync").select("*").eq("place_cd", cd).maybeSingle();
  if (st?.synced_at && st.done !== false && Date.now() - new Date(st.synced_at).getTime() < 24 * 3600e3) return { done: true };
  if (pfcBusy.has(cd)) return { done: false };
  pfcBusy.add(cd);
  try {
    const one = async (pg: number) => {
      for (let k = 0; ; k++) {
        const r = await fetch(PFC + "?" + new URLSearchParams({ serviceKey: KEY, type: "json", pageIndex: String(pg), recordCountPerPage: "1000", instlPlaceCd: cd }));
        const j: any = await r.json().catch(() => null);
        if (j?.response?.body) return j.response.body;
        if (k >= 1) throw new Error("pfc_upstream");
      }
    };
    const save = async (items: any[], at: string) => { const seen = new Set<string>(); const rows = items.map((x) => pfcRow(x, cd, at)).filter((x) => x.sn && !seen.has(x.sn) && seen.add(x.sn)); for (let i = 0; i < rows.length; i += 1000) await db.from("boit_pfct").upsert(rows.slice(i, i + 1000)); };
    let run: any = st && st.done === false && st.run_at && Date.now() - new Date(st.run_at).getTime() < 6 * 3600e3 ? st : null;
    if (!run) {
      const at = new Date().toISOString(); const first = await one(1);
      await save(first.items || [], at);
      run = { place_cd: cd, run_at: at, next_pg: 2, pages: Math.min(Number(first.totalPageCnt) || 1, 300), done: false, synced_at: st?.synced_at || null, total: st?.total || 0 };
    }
    const to = Math.min(run.pages, run.next_pg + PFC_STEP - 1);
    for (let pg = run.next_pg; pg <= to; pg += 3) {
      const got = await Promise.all([0, 1, 2].map((k) => pg + k).filter((n) => n <= to).map(one));
      await save(got.flatMap((g: any) => g.items || []), run.run_at);
    }
    run.next_pg = to + 1;
    if (run.next_pg > run.pages) {
      await db.from("boit_pfct").delete().eq("place_cd", cd).lt("synced_at", run.run_at); // 없어진 시설 정리
      const { count } = await db.from("boit_pfct").select("sn", { count: "exact", head: true }).eq("place_cd", cd);
      await db.from("boit_pfct_sync").upsert({ ...run, done: true, synced_at: run.run_at, total: count || 0 });
      return { done: true };
    }
    await db.from("boit_pfct_sync").upsert(run);
    return { done: false };
  } finally { pfcBusy.delete(cd); }
}
// ms 동안 이어 받기. pending = 한 번도 다 받은 적 없는 설치장소가 남음(이때는 목록을 보여 주지 않음). 하루 지난 자료는 보여 주면서 뒤에서 새로 받음
async function pfcRun(cds: string[], ms: number) {
  const end = Date.now() + ms;
  for (const c of cds) { let r: { done: boolean } | null = null; do { if (Date.now() > end) break; r = await pfcStep(c).catch(() => null); } while (r && !r.done); if (Date.now() > end) break; }
  const { data } = await db.from("boit_pfct_sync").select("place_cd,synced_at,done,next_pg,pages").in("place_cd", cds);
  const m = new Map((data || []).map((x: any) => [x.place_cd, x]));
  const pct = Math.round(cds.reduce((a, c) => { const x: any = m.get(c); return a + (x?.synced_at && x.done !== false ? 100 : x?.synced_at ? 100 : x?.pages ? ((x.next_pg || 1) - 1) / x.pages * 100 : 0); }, 0) / cds.length);
  return { pending: cds.some((c) => !(m.get(c) as any)?.synced_at), pct };
}
// 시설명에서 '실내놀이시설·놀이터' 같은 말을 빼고 상호만 남겨 전화번호 찾기
const shopName = (nm: string) => nm.replace(/\(.*?\)/g, " ").replace(/(실내|실외)?\s*(어린이)?\s*(놀이시설|놀이터|놀이방|키즈존|키즈룸|놀이공간)\s*\d*$/g, "").trim() || nm;
async function pfc(b: Record<string, any>, uid: string) {
  const sido = SIDO.includes(b.sido) ? b.sido : "";
  if (!sido) return json({ error: "need_sido", message: "시·도를 고르세요." }, 400);
  const cd = b.place === "ALL" ? "ALL" : PLACE[b.place] ? b.place : "A004"; // 2026-12-02 설치장소 전체 추가
  const gu = clean(b.gu, 20), kw = clean(b.kw, 30);
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500);
  const PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 100;
  const cds = cd === "ALL" ? Object.keys(PLACE) : [cd];
  const sy = await pfcRun(cds, 25e3);
  if (sy.pending) return json({ ok: true, pending: true, pct: sy.pct, mode: "pfc" }); // 화면이 pfcsync로 이어 받은 뒤 다시 조회 (조회 횟수에 안 셈)
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  let q = db.from("boit_pfct").select("sn,nm,addr,daddr,rgn_nm,place_nm,duty,prvt,oper,idrodr,fcar,instl_ymd", { count: "exact" }).in("place_cd", cd === "ALL" ? Object.keys(PLACE) : [cd])
    .or(SIDO_CD[sido].map((c) => `rgn_cd.like.${c}%`).join(","));
  if (gu) q = q.or(`rgn_nm.ilike.%${gu}%,addr.ilike.%${gu}%`);
  if (kw) q = q.or(`nm.ilike.%${kw}%,daddr.ilike.%${kw}%`);
  if (b.prvt === "민간" || b.prvt === "공공") q = q.eq("prvt", b.prvt);
  if (b.oper !== false) q = q.eq("oper", "운영");
  if (b.duty !== false) q = q.eq("duty", "의무");
  const { data, count, error } = await q.order("instl_ymd", { ascending: false }).order("nm").range((page - 1) * PER, page * PER - 1);
  if (error) return json({ error: "db", message: "목록을 읽지 못했습니다. 잠시 후 다시 조회하세요." });
  let rows: any[] = data || [];
  if (KAKAO) {
    const phones: string[] = [];
    for (let i = 0; i < rows.length; i += 10) phones.push(...await Promise.all(rows.slice(i, i + 10).map((x: any) => phoneOf(shopName(x.nm), x.addr))));
    rows = rows.map((x: any, i: number) => ({ ...x, tel: phones[i] }));
  }
  await overlap(rows, (x) => x.nm, (x) => x.addr, sido, "pfc", ["05"]);
  return json({ ok: true, mode: "pfc", rows, total: count || 0, page, per: PER, left, tel: !!KAKAO, place: cd === "ALL" ? "놀이시설" : PLACE[cd] });
}

// ---------- 승강기 (2026-12-02) ----------
// 한국승강기안전공단 공공데이터: 건물별승강기운행정보(15151292, ElevatorOperationService/getOperationInfoListV1, 건물주소로 조회)
//   + 승강기보험가입신고정보(15151200, ElevatorInsuranceService/getElvtrInsurance, 승강기고유번호+보장기준월 YYYYMM)
// 근거: 승강기 안전관리법 제30조(관리주체 책임보험 가입)
const ELV = "https://apis.data.go.kr/B553664";
const xmlItems = (t: string) => [...t.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => Object.fromEntries([...m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map((x) => [x[1], x[2].replace(/<!\[CDATA\[|\]\]>/g, "").trim()])));
async function elvGet(path: string, params: Record<string, string>) {
  const url = ELV + path + "?serviceKey=" + encodeURIComponent(KEY) + "&" + new URLSearchParams({ ...params, _type: "json" });
  let r = await fetch(url), t = await r.text();
  for (let k = 0; k < 3 && r.status === 429; k++) { await new Promise((ok) => setTimeout(ok, 700 * (k + 1))); r = await fetch(url); t = await r.text(); } // 초당 요청 제한 → 잠시 쉬고 다시
  let items: any[] = [], total = 0, err = "";
  try {
    const j = JSON.parse(t); const b = j?.response?.body || j?.body || {};
    const it = b?.items?.item ?? b?.items ?? [];
    items = Array.isArray(it) ? it : it ? [it] : [];
    total = Number(b?.totalCount) || items.length;
    const code = j?.response?.header?.resultCode ?? j?.header?.resultCode;
    if (code && code !== "00" && code !== "0000") err = String(j?.response?.header?.resultMsg || j?.header?.resultMsg || code);
  } catch (_) {
    err = (t.match(/<errMsg>(.*?)<\/errMsg>/) || t.match(/<resultMsg>(.*?)<\/resultMsg>/) || [])[1] || "";
    if (/NORMAL|OK/i.test(err)) err = "";
    items = xmlItems(t); total = Number((t.match(/<totalCount>(\d+)<\/totalCount>/) || [])[1]) || items.length;
  }
  return { status: r.status, items, total, err };
}
// 2026-12-03: 시·도/시·군·구/읍면동 + 승강기 종류 + 건물 유형(건물명 글자 기준)으로 조회. 공단 API 조건은 주소(포함 검색)뿐이라 종류·유형은 받아 온 뒤 거름
const BTYPE: Record<string, RegExp> = { apt: /아파트|apt|주공|빌리지/i, offi: /오피스텔/, hosp: /병원|의원|메디|클리닉|요양/, hotel: /호텔|모텔|리조트|콘도|펜션/, school: /학교|대학|학원|유치원|어린이집/, rel: /교회|성당|사찰|절$|선원/, mall: /상가|빌딩|타워|프라자|플라자|센터|스퀘어|몰|마트/, fac: /공장|창고|물류|산업|테크노|지식산업/, park: /주차/, pub: /청사|행정복지|주민센터|도서관|체육관|복지관|경로당/ };
// 유지관리업체 이름 → 구청 등록 업체 전화. 활용신청 전이면 null, 못 찾으면 빈 값. 하루 기억
const maintSeen = new Map<string, { v: { tel: string; addr: string; hq?: boolean }; at: number }>();
async function maintTel(nm: string): Promise<{ tel: string; addr: string; hq?: boolean } | null> {
  const h = maintSeen.get(nm); if (h && Date.now() - h.at < 24 * 3600e3) return h.v;
  const key = nmKey(nm.replace(/\(.*?\)/g, "")); // 예: 오티스엘리베이터(유)충북 → 오티스엘리베이터충북
  const base = nm.replace(/\(.*?\)|주식회사|㈜|\(주\)|\(유\)/g, " ").trim().split(/\s+/)[0] || nm;
  try {
    const r = await fetch("https://apis.data.go.kr/1741000/elevator_maintenance/info?" + new URLSearchParams({ serviceKey: KEY, returnType: "json", pageNo: "1", numOfRows: "100", "cond[BPLC_NM::LIKE]": base.slice(0, 20) }));
    const t = await r.text(); if (r.status === 401 || r.status === 403 || /NOT_REGISTERED|ACCESS_DENIED/.test(t)) return null;
    let j: any = null; try { j = JSON.parse(t); } catch (_) { return { tel: "", addr: "" }; }
    const { items } = licItems(j);
    const live = items.filter((x) => !/폐업|취소|말소/.test(licStts(x)));
    // 지사 이름(예: '충북')이 들어간 등록을 먼저, 없으면 같은 회사 본사 등록(번호 옆에 '본사' 표시)
    const branch = key.replace(nmKey(base), "");
    const nk = (x: any) => nmKey(gv(x, "BPLC_NM"));
    const exact = live.find((x) => nk(x) === key);
    const br = branch ? live.find((x) => nk(x).includes(nmKey(base)) && nk(x).includes(branch)) : null;
    const hq = live.find((x) => key.includes(nk(x)) || nk(x).includes(key)) || live.find((x) => nk(x).includes(nmKey(base)));
    const best = exact || br || hq || null;
    const v = best ? { tel: gv(best, "TELNO", "SITE_TEL"), addr: gv(best, "ROAD_NM_ADDR") || gv(best, "LOTNO_ADDR"), hq: !(exact || br) && !!branch } : { tel: "", addr: "" };
    maintSeen.set(nm, { v, at: Date.now() }); return v;
  } catch (_) { return { tel: "", addr: "" }; }
}
async function elev(b: Record<string, any>, uid: string) {
  const sido = SIDO.includes(b.sido) ? b.sido : "";
  const addr = [sido, clean(b.gu, 20), clean(b.dong, 30) || clean(b.addr, 40)].filter(Boolean).join(" ").trim(), bld = clean(b.bld, 30);
  if (addr.length < 2) return json({ error: "need_addr", message: "시·도를 고르거나 주소를 넣으세요. 예) 충청남도 + 아산시 + 배방읍" }, 400);
  const kind = clean(b.kind, 10), btype = BTYPE[b.btype] ? b.btype : "";
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500);
  const PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 30;
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  try {
    const mapRow = (x: any) => ({ no: String(x.elevatorNo || ""), bld: String(x.buldNm || "").trim(), addr: String(x.address1 || "").trim(), addr2: String(x.address2 || "").trim(),
      hogi: String(x.elvtrAsignNo || ""), kind: String(x.elvtrKindNm || x.elvtrDiv || ""), div: String(x.elvtrDiv || ""), form: String(x.elvtrForm || ""), place: String(x.installationPlace || ""), floors: String(x.shuttleFloorCnt || ""),
      stts: String(x.elvtrSttsNm || ""), inspEnd: String(x.applcEnDt || "").replace(/\D/g, ""), maint: String(x.companyNm || ""), inst: String(x.installationDe || "").replace(/\D/g, "") });
    const keep = (x: any) => (!bld || x.bld.includes(bld)) && (!kind || (x.kind + " " + x.div).includes(kind)) && (!btype || BTYPE[btype].test(x.bld)) && !/폐지|철거/.test(x.stts);
    const filtering = !!(bld || kind || btype);
    let rows: any[] = [], total = 0, hasMore = false, scanned = 0;
    const fail = (L: any) => {
      const notReg = /NOT_REGISTERED|ACCESS_DENIED|등록되지/.test(L.err) || L.status === 401 || L.status === 403;
      return json({ error: "upstream", message: notReg ? "승강기 공공데이터 사용 신청이 아직 승인되지 않았습니다." : "승강기 정보를 받지 못했습니다: " + (L.err || L.status), status: L.status });
    };
    if (!filtering) {
      const L = await elvGet("/ElevatorOperationService/getOperationInfoListV1", { pageNo: String(page), numOfRows: String(PER), buld_address: addr, elevator_no: "" });
      if (L.err || L.status >= 400) return fail(L);
      rows = L.items.map(mapRow); total = L.total; hasMore = page * PER < total;
    } else { // 조건이 있으면 앞에서부터 100대씩 최대 1,000대를 훑어 맞는 것만 모음
      const got: any[] = []; let pg = 1, end = false;
      while (got.length < page * PER + 1 && pg <= 10) {
        const L = await elvGet("/ElevatorOperationService/getOperationInfoListV1", { pageNo: String(pg), numOfRows: "100", buld_address: addr, elevator_no: "" });
        if (L.err || L.status >= 400) return fail(L);
        total = L.total; scanned += L.items.length;
        got.push(...L.items.map(mapRow).filter(keep));
        if (L.items.length < 100 || scanned >= total) { end = true; break; }
        pg++;
      }
      rows = got.slice((page - 1) * PER, page * PER); hasMore = got.length > page * PER;
      total = got.length; // 다 훑지 못했으면 화면에 '이상'으로 표시 (scanned 음수)
      if (!end) scanned = -scanned;
    }
    // 2026-12-03 확인: cont_ymd(보장기준일자)는 그 날짜에 유효한 보험만 돌려줌(YYYYMMDD 가능). 오늘 기준으로 없으면 1년 전 기준으로 한 번 더 → 끝난 보험(미갱신) 표시
    const today = ymd(new Date()), yearAgo = ymd(new Date(Date.now() - 330 * 86400e3));
    let insOk: boolean | null = null;
    const insOf = async (no: string, day: string) => {
      const I = await elvGet("/ElevatorInsuranceService/getElvtrInsurance", { pageNo: "1", numOfRows: "5", elevator_no: no, cont_ymd: day });
      if (I.err || I.status >= 400) { if (insOk === null) insOk = false; return null; }
      insOk = true;
      return I.items.sort((a: any, b: any) => String(b.contEnDe || "").localeCompare(String(a.contEnDe || "")))[0] || null;
    };
    for (let i = 0; i < rows.length; i += 3) { // 공단 서버 초당 요청 제한 때문에 3개씩 천천히
      await Promise.all(rows.slice(i, i + 3).map(async (x: any) => {
        if (!x.no) return;
        try {
          let it = await insOf(x.no, today);
          if (!it && insOk !== false) { it = await insOf(x.no, yearAgo); if (it) x.lapsed = true; }
          if (it) { x.insCo = String(it.companyNm || "").trim(); x.insSt = String(it.contStDe || "").replace(/\D/g, ""); x.insEn = String(it.contEnDe || "").replace(/\D/g, ""); }
          else if (insOk) x.insNone = true;
        } catch (_) { /* 보험 조회 실패는 빈칸 */ }
      }));
      await new Promise((ok) => setTimeout(ok, 350));
    }
    // 2026-12-05 대표: 승강기는 유지관리업체 담당 연락처가 우선 — 행정안전부_기타_승강기유지관리업체 조회서비스(15155095, /1741000/elevator_maintenance)의 업체 전화
    let maintOk: boolean | null = null;
    { const names = [...new Set(rows.map((x: any) => x.maint).filter(Boolean))] as string[];
      for (const nm of names) {
        const t = await maintTel(nm);
        if (t === null) { maintOk = false; break; }
        maintOk = true; for (const x of rows) if (x.maint === nm && t) { x.maintTel = t.tel; x.maintAddr = t.addr; x.maintHq = !!t.hq; }
      } }
    if (KAKAO) {
      const keys = [...new Set(rows.map((x: any) => x.bld + "|" + x.addr))] as string[];
      const tel: Record<string, string> = {};
      for (let i = 0; i < keys.length; i += 10) await Promise.all(keys.slice(i, i + 10).map(async (k) => { const [n, a] = k.split("|"); tel[k] = await phoneOf(n, a); }));
      rows = rows.map((x: any) => ({ ...x, tel: tel[x.bld + "|" + x.addr] || "" }));
    }
    rows.sort((a: any, b: any) => (a.insEn || "99999999").localeCompare(b.insEn || "99999999") || a.bld.localeCompare(b.bld, "ko") || a.hogi.localeCompare(b.hogi, "ko", { numeric: true }));
    return json({ ok: true, mode: "elev", rows, total, page, per: PER, left, tel: !!KAKAO, insOk, maintOk, hasMore, filtered: filtering, scanned, addr });
  } catch (_) {
    return json({ error: "upstream", message: "승강기 공공데이터에 연결하지 못했습니다. 잠시 후 다시 조회하세요." });
  }
}

// ---------- 가게 자동 진단 (2026-12-03) ----------
// 카카오 로컬 공식 API(키워드 검색)만 사용: 가게 찾기 → 업종·전화·지도 주소, 가게 주변에서 키워드 검색 시 몇 번째인지(최대 45위), 근처 경쟁 가게.
// 네이버 플레이스 순위·리뷰 수는 공식 API가 없어 자동으로 가져오지 않음(설계사 선택 입력).
async function kk(q: Record<string, string>) {
  const r = await fetch("https://dapi.kakao.com/v2/local/search/keyword.json?" + new URLSearchParams(q), { headers: { Authorization: "KakaoAK " + KAKAO } });
  if (!r.ok) return { docs: [] as any[], end: true };
  const j: any = await r.json().catch(() => null);
  return { docs: (j?.documents || []) as any[], end: !!j?.meta?.is_end };
}
async function diag(b: Record<string, any>, uid: string) {
  if (!KAKAO) return json({ error: "not_configured", message: "카카오 키가 설정되지 않았습니다." });
  const name = clean(b.name, 40), area = clean(b.area, 80);
  if (name.length < 1) return json({ error: "need_name", message: "상호를 넣어 주세요." }, 400);
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 하세요.` });
  const at = area.split(/\s+/).filter(Boolean);
  const where = (at.length >= 3 ? at.slice(1, 3) : at.slice(0, 2)).join(" ");
  let cand = (await kk({ query: `${where} ${name}`.trim(), size: "15" })).docs;
  if (!cand.length && where) cand = (await kk({ query: name, size: "15" })).docs;
  const nn = norm(name);
  const self = cand.find((d) => { const p = norm(d.place_name || ""); return p.includes(nn) || nn.includes(p); }) || null;
  if (!self) return json({ ok: true, found: false, left });
  const path = String(self.category_name || "").split(">").map((x: string) => x.trim()).filter(Boolean);
  const catLast = (path[path.length - 1] || "").split(",")[0], catParent = path[1] || catLast;
  const jibun = String(self.address_name || "").split(/\s+/);
  const city = (jibun[1] || "").replace(/(특별자치시|특별시|광역시|시|군|구)$/, ""), dong = jibun[2] || city;
  const food = path[0] === "음식점";
  let kws = (Array.isArray(b.kws) ? b.kws : []).map((x: unknown) => clean(x, 30)).filter(Boolean).slice(0, 3);
  if (!kws.length) kws = [...new Set([`${dong} ${catLast}`, `${city} ${catLast}`, food ? `${dong} 맛집` : `${city} ${catParent}`])].slice(0, 3);
  const kwOut: any[] = []; let comp: any[] = [];
  for (const k of kws) {
    let r: number | null = null, seen: any[] = [];
    for (let pg = 1; pg <= 3 && r === null; pg++) {
      const { docs, end } = await kk({ query: k, x: self.x, y: self.y, radius: "20000", sort: "accuracy", size: "15", page: String(pg) });
      const i = docs.findIndex((d) => d.id === self.id);
      if (i >= 0) r = seen.length + i + 1;
      seen = seen.concat(docs);
      if (end) break;
    }
    kwOut.push({ k, r });
    if (!comp.length) comp = seen.filter((d) => d.id !== self.id).slice(0, 3).map((d) => ({ name: d.place_name, cat: String(d.category_name || "").split(">").pop()?.trim() || "", url: d.place_url }));
  }
  return json({ ok: true, found: true, left, place: { name: self.place_name, cat: self.category_name || "", phone: self.phone || "", url: self.place_url || "", addr: self.road_address_name || self.address_name || "" }, kw: kwOut, comp });
}

// ---------- 지역 → 법정동코드 앞자리 (2026-12-05) ----------
// 대표 지시: 도·시만 넣어도 그 지역은 주소를 어떻게 적었든(경기도/경기, 번지 표기 등) 다 나와야 함 → 주소 글자 대신 법정동코드(stdg_cd)로 찾음
// 시·군·구 이름 → 카카오 주소검색 b_code(10자리) 앞 5자리, 끝 0은 뗌(수원시 4111 → 장안구·권선구 등 구 전체 포함). 강원·전북은 옛 코드(42·45)도 함께
const SIDO_ALIAS: Record<string, string[]> = { "서울특별시": ["서울"], "부산광역시": ["부산"], "대구광역시": ["대구"], "인천광역시": ["인천"], "전남광주통합특별시": ["전남광주통합특별시", "광주특별시", "전라남도", "전남", "광주광역시", "광주"], "광주광역시": ["광주"], "대전광역시": ["대전"], "울산광역시": ["울산"], "세종특별자치시": ["세종"], "경기도": ["경기"], "강원특별자치도": ["강원"], "충청북도": ["충청북도", "충북"], "충청남도": ["충청남도", "충남"], "전북특별자치도": ["전북", "전라북도"], "전라남도": ["전라남도", "전남"], "경상북도": ["경상북도", "경북"], "경상남도": ["경상남도", "경남"], "제주특별자치도": ["제주"] };
const legacyCd = (p: string) => p.startsWith("51") ? "42" + p.slice(2) : p.startsWith("52") ? "45" + p.slice(2) : "";
const rgnCache = new Map<string, string[]>();
async function regionCodes(sido: string, gu: string): Promise<string[] | null> {
  const key = sido + "|" + gu; if (rgnCache.has(key)) return rgnCache.get(key)!;
  if (!KAKAO) return null;
  try {
    const r = await fetch("https://dapi.kakao.com/v2/local/search/address.json?" + new URLSearchParams({ query: `${sido} ${gu}`, size: "10" }), { headers: { Authorization: "KakaoAK " + KAKAO } });
    const j: any = await r.json().catch(() => null);
    const g = norm(gu).replace(/(시|군|구)$/, "");
    const hits = (j?.documents || []).map((d: any) => d.address).filter((a: any) => a && /^\d{10}$/.test(a.b_code || "") && norm(String(a.region_2depth_name || "")).includes(g));
    const codes = hits.map((a: any) => String(a.b_code).slice(0, 5));
    if (!codes.length) return null;
    // '천안시'처럼 구가 있는 시를 시 이름으로만 넣었는데 구 하나만 나온 경우 → 앞 4자리(시 전체)
    const cityWithGu = /시$/.test(gu.trim()) && hits.some((a: any) => /\S+시\s+\S+구/.test(String(a.region_2depth_name || "")));
    // 같은 시의 여러 구가 나오면 공통 앞자리(예: 41111·41113 → 4111), 하나면 끝 0 제거(41210 → 4121)
    let p = codes[0]; for (const c of codes) { let k = 0; while (k < p.length && p[k] === c[k]) k++; p = p.slice(0, k); }
    if (p.length === 5) p = cityWithGu ? p.slice(0, 4) : p.replace(/0$/, "");
    if (p.length < 4 || !(SIDO_CD[sido] || []).some((c) => p.startsWith(c))) return null;
    const out = [p, legacyCd(p)].filter(Boolean); rgnCache.set(key, out); return out;
  } catch (_) { return null; }
}

// ---------- 인허가 영업상태 (2026-12-05) ----------
// 재난배상 데이터에 사업자번호가 없는 음식점·숙박업·농어촌민박은 국세청 확인이 안 됨 → 행정안전부 인허가 공공데이터로 영업/폐업 확인
//   일반음식점 15154916 /1741000/general_restaurants/info · 숙박업 15155124 /1741000/lodgings/info · 관광숙박업 15155090 /1741000/tourist_accommodations/info
//   · 농어촌민박업 15155113 /1741000/rural_homestays/info (매일 갱신, 2일 전 기준). 2026-12-05 실제 응답 확인: BPLC_NM·ROAD_NM_ADDR·SALS_STTS_NM('영업/정상')·CLSBIZ_YMD·MNG_NO·OPN_ATMY_GRP_CD(아산 4520000)
//   시·군·구(개방자치단체코드)별로 하루 1번 전체를 받아 boit_lic에 두고, 상호(같은 이름) + 도로명주소로 맞춤. 이름이 다르면 맞추지 않음(추정 안 함)
const LIC: Record<string, string> = { rest: "general_restaurants", cafe: "rest_cafes", lodg: "lodgings", tour: "tourist_accommodations", rural: "rural_homestays", oil: "oil_retailers", wh: "logistics_warehouses", muse: "museums_and_art_galleries" };
// 2026-12-05 활용신청: cafe 휴게음식점 15154921 · oil 석유판매업(주유소) 15155253 · wh 물류창고업체 15155066 · muse 박물관 및 미술관 15155146
// 재난안전법 시행령 별표3 대상 20종 중 인허가 공공데이터가 있는 업종만. 제과점은 대상 아님(6호는 휴게·일반음식점)
const licKinds = (biz: string): string[] => /음식점/.test(biz) ? ["rest", "cafe"] : /농어촌민박/.test(biz) ? ["rural"] : /숙박/.test(biz) ? ["lodg", "tour"] : /주유/.test(biz) ? ["oil"] : /물류창고/.test(biz) ? ["wh"] : /박물관|미술관/.test(biz) ? ["muse"] : [];
const nmKey = (s: unknown) => String(s || "").replace(/\(.*?\)|\[.*?\]/g, "").replace(/주식회사|㈜/g, "").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const roadKey = (a: unknown) => { const m = String(a || "").match(/(\S+(?:로|길))\s*(\d+(?:-\d+)?)/); return m ? norm(m[1] + m[2]) : ""; };
const gv = (o: any, ...ks: string[]) => { for (const k of ks) { const c = k.toLowerCase().replace(/_(\w)/g, (_, x) => x.toUpperCase()); const v = o?.[k] ?? o?.[k.toLowerCase()] ?? o?.[c]; if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim(); } return ""; };
function licItems(j: any) {
  let items: any[] = [], total = 0;
  const walk = (o: any, d = 0) => {
    if (!o || typeof o !== "object" || d > 7) return;
    if (Array.isArray(o)) { if (o.length && typeof o[0] === "object" && gv(o[0], "BPLC_NM") !== undefined && ("BPLC_NM" in o[0] || "bplcNm" in o[0] || "bplc_nm" in o[0])) { items = o; return; } o.forEach((x) => walk(x, d + 1)); return; }
    for (const [k, v] of Object.entries(o)) { if (/^total_?count$/i.test(k)) total = Number(v) || total; walk(v, d + 1); }
  };
  walk(j); return { items, total: total || items.length };
}
const licStts = (o: any) => { const n = gv(o, "SALS_STTS_NM", "DTL_SALS_STTS_NM", "TRD_STATE_NM"); if (n) return n; const c = gv(o, "SALS_STTS_CD", "TRD_STATE_GBN"); return ({ "01": "영업/정상", "02": "휴업", "03": "폐업", "04": "취소/말소/만료/정지/중지" } as Record<string, string>)[c] || c; };
async function licGet(kind: string, params: Record<string, string>) {
  const r = await fetch(`https://apis.data.go.kr/1741000/${LIC[kind]}/info?` + new URLSearchParams({ serviceKey: KEY, returnType: "json", ...params }));
  const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch (_) { /* XML 오류 */ }
  const errMsg = (t.match(/"errMsg"\s*:\s*"([^"]+)"/) || t.match(/<errMsg>(.*?)<\/errMsg>/) || [])[1] || "";
  if (!r.ok || !j || errMsg) throw new Error(/NOT_REGISTERED|ACCESS_DENIED|PERMISSION/.test(errMsg) || r.status === 403 ? "lic_not_registered" : "lic_upstream:" + (errMsg || r.status));
  return licItems(j);
}
async function licOpnCd(sido: string, gu: string) {
  const rkey = sido + "|" + gu;
  const { data } = await db.from("boit_lic_rgn").select("opn_cd").eq("rkey", rkey).maybeSingle();
  if (data?.opn_cd) return data.opn_cd as string;
  const tries = [`${sido} ${gu}`, ...(SIDO_ALIAS[sido] || []).map((v) => `${v} ${gu}`)];
  for (const a of tries) {
    const { items } = await licGet("rest", { pageNo: "1", numOfRows: "5", "cond[ROAD_NM_ADDR::LIKE]": a });
    const cd = items.map((x) => gv(x, "OPN_ATMY_GRP_CD")).find(Boolean);
    if (cd) { await db.from("boit_lic_rgn").upsert({ rkey, opn_cd: cd, at: new Date().toISOString() }); return cd; }
  }
  return "";
}
// 2026-12-05 확인: 아산 일반음식점 12,330건(영업 4,842) — 한 번에 다 받으면 서버 자원 한도 초과 → 30쪽(3,000건)씩 나눠 받고 이어서 받음
const LIC_STEP = 30;
const licRow = (kind: string, opn: string, x: any, at: string) => {
  const name = gv(x, "BPLC_NM"), addr = gv(x, "ROAD_NM_ADDR") || gv(x, "LOTNO_ADDR"), lc = gv(x, "LCPMT_YMD");
  return { kind, opn_cd: opn, uid: (gv(x, "MNG_NO", "MGT_NO") || [name, addr, lc].join("|")).slice(0, 200), name, nname: nmKey(name), addr, road: roadKey(gv(x, "ROAD_NM_ADDR")), stts: licStts(x), close_ymd: gv(x, "CLSBIZ_YMD", "DCB_YMD").replace(/\D/g, ""), lcpmt_ymd: lc.replace(/\D/g, ""), tel: gv(x, "TELNO", "SITE_TEL").replace(/[^\d-]/g, "").slice(0, 20), area: parseFloat(gv(x, "LCTN_AREA", "FCLT_TOTAL_SCL", "SITE_AREA").replace(/,/g, "")) || null, synced_at: at };
};
const licBusy = new Set<string>();
// 한 단계 받기. 반환: { done, pct }
async function licStep(kind: string, opn: string): Promise<{ done: boolean; pct: number }> {
  const { data: st } = await db.from("boit_lic_sync").select("*").eq("kind", kind).eq("opn_cd", opn).maybeSingle();
  if (st?.done && st.synced_at && Date.now() - new Date(st.synced_at).getTime() < 24 * 3600e3) return { done: true, pct: 100 };
  const key = kind + "|" + opn; if (licBusy.has(key)) return { done: false, pct: st?.pages ? Math.round(((st.next_pg || 1) - 1) / st.pages * 100) : 0 };
  licBusy.add(key);
  try {
    let run = st && !st.done && st.run_at && Date.now() - new Date(st.run_at).getTime() < 6 * 3600e3 ? st : null;
    const base = { numOfRows: "100", "cond[OPN_ATMY_GRP_CD::EQ]": opn };
    if (!run) {
      const at = new Date().toISOString();
      const first = await licGet(kind, { ...base, pageNo: "1" });
      const pages = Math.max(1, Math.min(Math.ceil(first.total / 100), 600));
      await db.from("boit_lic").upsert(first.items.map((x) => licRow(kind, opn, x, at)).filter((x) => x.nname));
      run = { kind, opn_cd: opn, run_at: at, next_pg: 2, pages, done: false, synced_at: st?.synced_at || null, total: st?.total || 0 };
    }
    const from = run.next_pg, to = Math.min(run.pages, from + LIC_STEP - 1);
    for (let pg = from; pg <= to; pg += 6) {
      const got = await Promise.all([0, 1, 2, 3, 4, 5].map((k) => pg + k).filter((n) => n <= to).map((n) => licGet(kind, { ...base, pageNo: String(n) }).catch(() => licGet(kind, { ...base, pageNo: String(n) }))));
      const seen = new Set<string>();
      const rows = got.flatMap((g) => g.items.map((x) => licRow(kind, opn, x, run.run_at))).filter((x) => x.nname && !seen.has(x.uid) && seen.add(x.uid));
      if (rows.length) await db.from("boit_lic").upsert(rows);
    }
    run.next_pg = to + 1;
    if (run.next_pg > run.pages) {
      await db.from("boit_lic").delete().eq("kind", kind).eq("opn_cd", opn).lt("synced_at", run.run_at);
      const { count } = await db.from("boit_lic").select("uid", { count: "exact", head: true }).eq("kind", kind).eq("opn_cd", opn);
      await db.from("boit_lic_sync").upsert({ ...run, done: true, synced_at: run.run_at, total: count || 0 });
      return { done: true, pct: 100 };
    }
    await db.from("boit_lic_sync").upsert(run);
    return { done: false, pct: Math.round((run.next_pg - 1) / run.pages * 100) };
  } finally { licBusy.delete(key); }
}
// rows 중 사업자번호 없는 음식점·숙박·민박에 인허가 영업상태(bs)를 붙임. 결과 요약을 돌려줌
async function licMatch(rows: any[], sido: string, gu: string) {
  const out = { ok: null as boolean | null, msg: "", tried: 0, matched: 0, opn: "", pending: false, pct: 0 };
  // 2026-12-05: 사업자번호(국세청) 확인된 곳도 구청 전화·면적·인허가일은 붙임. 영업상태는 국세청 결과를 그대로 둠
  const tg = rows.filter((x) => licKinds(x.biz).length);
  if (!tg.length) return out;
  if (!gu) { out.msg = "시·군·구를 넣어야 인허가 영업상태를 확인합니다"; return out; }
  try {
    const opn = await licOpnCd(sido, gu); out.opn = opn;
    if (!opn) { out.ok = false; out.msg = "인허가 지역코드를 찾지 못했습니다"; return out; }
    const want = [...new Set(tg.flatMap((x) => licKinds(x.biz)))];
    // 자료를 다 받은 업종만 맞춤 (덜 받은 상태로 맞추면 폐업 기록만 보고 잘못 뺄 수 있음). 덜 받았으면 pending → 화면이 이어 받기(action licsync) 후 다시 조회
    const steps = await Promise.all(want.map((k) => k === "rest" ? licStep(k, opn) : licStep(k, opn).catch(() => ({ done: true, pct: 100 }))));
    const kinds = want.filter((_, i) => steps[i].done);
    const pend = steps.filter((x) => !x.done);
    if (pend.length) { out.pending = true; out.pct = Math.round(steps.reduce((a, x) => a + x.pct, 0) / steps.length); }
    if (!kinds.length) { out.ok = true; return out; }
    const names = [...new Set(tg.map((x) => nmKey(x.name)).filter(Boolean))];
    // 이름이 많으면 주소창 길이 한도를 넘어 조회가 빈 값으로 끝남(2026-12-05 확인) → rpc(POST)로 한 번에
    const found: any[] = [];
    for (let i = 0; i < names.length; i += 250) { // 한 번에 돌려받는 줄 수 한도(1,000) 때문에 250개 이름씩
      const { data, error: fe } = await db.rpc("boit_lic_lookup", { p_opn: opn, p_kinds: kinds, p_names: names.slice(i, i + 250) });
      if (fe) throw new Error("lic_lookup"); found.push(...(data || []));
    }
    const by = new Map<string, any[]>(); for (const f of found) { const k = f.kind + "|" + f.nname; by.set(k, [...(by.get(k) || []), f]); }
    for (const x of tg) {
      if (!licKinds(x.biz).some((k) => kinds.includes(k))) continue;
      const hadBs = !!x.bs; if (!hadBs) out.tried++;
      let c = licKinds(x.biz).flatMap((k) => by.get(k + "|" + nmKey(x.name)) || []);
      const rk = roadKey(x.addr); const sameRoad = rk ? c.filter((f) => f.road === rk) : [];
      if (sameRoad.length) c = sameRoad; else if (c.length > 1 && rk) { const sts = new Set(c.map((f) => f.stts)); if (sts.size > 1) c = []; } // 같은 이름 여러 곳 + 주소 불일치 + 상태가 갈리면 판단 안 함
      if (!c.length) continue;
      const open = c.find((f) => /영업|정상/.test(f.stts)), hyu = c.find((f) => /휴업/.test(f.stts)), cl = c.find((f) => /폐업|취소|말소|만료/.test(f.stts));
      const pick = open || hyu || cl; if (!pick) continue;
      if (!hadBs) { x.bs = (open ? "영업" : hyu ? "휴업" : "폐업") + "(인허가)"; if (!open && !hyu && pick.close_ymd) x.bsEnd = pick.close_ymd; x.bsSrc = "lic"; }
      if (pick.lcpmt_ymd) x.licYmd = pick.lcpmt_ymd; // 인허가일자(구청)
      if (pick.tel) x.licTel = pick.tel; // 2026-12-05: 구청에 신고된 사업장 전화(TELNO) — 휴대폰이면 최우선
      if (pick.area) x.area = Number(pick.area); // 영업장 면적(㎡) — 음식점 100㎡ 판정용
      if (!hadBs) out.matched++;
    }
    out.ok = true;
  } catch (e) {
    out.ok = false;
    out.msg = String((e as Error).message || "").startsWith("lic_not_registered") ? "인허가 공공데이터 활용신청이 아직 반영되지 않았습니다(일반음식점)" : "인허가 영업상태 조회에 실패했습니다";
  }
  return out;
}

// ---------- 개척라이더 · 중대재해 공장 리스트 (2026-12-05) ----------
// 한국산업단지공단 공장등록 공공데이터를 boit_factory에 적재(현재 충청남도 아산시, 데이터기준일 2026-09-01). 서버만 읽음.
// 종업원수: 원자료 "1,222"처럼 쉼표가 있는 값을 숫자로 바로잡아 넣음. 원자료 0·빈칸 = null(미기재, 인원 확인 필요)
// 근거: 중대재해처벌법 제3조(상시근로자 5명 미만 사업 적용 제외). 공장등록 종업원수는 신고값이라 '추정'으로만 표시
async function factory(b: Record<string, any>, uid: string) {
  const sido = SIDO.includes(b.sido) ? b.sido : "";
  if (!sido) return json({ error: "need_sido", message: "시·도를 고르세요." }, 400);
  const gu = clean(b.gu, 20), kw = clean(b.kw, 30), cx = clean(b.complex, 40);
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500);
  // 2026-12-05: 전국 등록공장(한국산업단지공단 20251231, src kicox2025) 추가. 전남광주통합특별시는 옛 광주·전남 주소도 함께
  const sl = sido === "전남광주통합특별시" ? ["전남광주통합특별시", "광주광역시", "전라남도"] : [sido];
  const PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 100;
  // 시·군·구가 있으면 팩토리온 최신 자료(인원·전화·업종)를 먼저 받음. 처음이면 pending → 화면이 facsync로 이어 받은 뒤 다시 조회
  let fonMsg = "";
  if (gu && gu.length >= 2) {
    const fk = fonKey(sido, gu);
    try { const r0 = await fonStep(fk.rkey, fk.adres, Date.now() + 20e3); if (!r0.done) return json({ ok: true, pending: true, pct: Math.round(r0.pct / 2), mode: "factory" });
      const a0 = await facAreaStep(sido, gu, fk.rkey, Date.now() + 15e3); if (!a0.done) return json({ ok: true, pending: true, pct: 50 + Math.round(a0.pct / 2), mode: "factory" }); }
    catch (e) { const m = String((e as Error).message || e); fonMsg = m === "fon_not_registered" ? "공장등록정보 API 승인 반영 전입니다" : m === "fon_limit" ? "공장등록정보 API 오늘 사용량을 다 썼습니다" : "공장등록정보 최신 자료를 받지 못했습니다"; }
  }
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  const base = () => { let q = db.from("boit_factory").select("*", { count: "exact", head: true }).in("sido", sl); if (gu) q = q.ilike("gu", `%${gu}%`); if (cx) q = q.eq("complex", cx); return q; };
  let q = db.from("boit_factory").select("id,name,ceo,addr,industry,product,reg_date,tel,fax,emp,complex,base_date,area_tot,area_note,src", { count: "exact" }).in("sido", sl);
  if (gu) q = q.ilike("gu", `%${gu}%`);
  if (cx) q = q.eq("complex", cx);
  if (kw) q = q.or(`name.ilike.%${kw}%,industry.ilike.%${kw}%,product.ilike.%${kw}%,addr.ilike.%${kw}%`);
  if (b.emp === "5") q = q.gte("emp", 5); else if (b.emp === "50") q = q.gte("emp", 50); else if (b.emp === "u5") q = q.lt("emp", 5); else if (b.emp === "5to49") q = q.gte("emp", 5).lt("emp", 50); else if (b.emp === "none") q = q.is("emp", null);
  if (b.area === "3000") q = q.gte("area_tot", 3000); else if (b.area === "todo") q = q.is("area_tot", null);
  const ord = b.sort === "name" ? "name" : "emp";
  const { data, count, error } = await q.order(ord, { ascending: ord === "name", nullsFirst: false }).order("name").range((page - 1) * PER, page * PER - 1);
  if (error) return json({ error: "db", message: "공장 목록을 읽지 못했습니다. 잠시 후 다시 조회하세요." });
  const [all, e5, e50, en, a3, u5, m5] = await Promise.all([base(), base().gte("emp", 5), base().gte("emp", 50), base().is("emp", null), base().gte("area_tot", 3000), base().lt("emp", 5), base().gte("emp", 5).lt("emp", 50)]);
  let cxs: string[] = [];
  { let c = db.from("boit_factory").select("complex").in("sido", sl); if (gu) c = c.ilike("gu", `%${gu}%`); const { data: cd } = await c.limit(5000); cxs = [...new Set((cd || []).map((x: any) => x.complex).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko")); }
  let frows: any[] = data || [];
  if (KAKAO) { const need = frows.map((x, i) => (x.tel ? -1 : i)).filter((i) => i >= 0); for (let i = 0; i < need.length; i += 10) await Promise.all(need.slice(i, i + 10).map(async (k) => { frows[k].tel = await phoneOf(String(frows[k].name).replace(/\(주\)|㈜|주식회사|\(유\)/g, "").trim(), frows[k].addr); })); } // 2026-12-05: 전국 자료는 전화가 없어 카카오 지도 번호
  return json({ ok: true, mode: "factory", rows: frows, total: count || 0, page, per: PER, left, complexes: cxs,
    sum: { all: all.count || 0, e5: e5.count || 0, e50: e50.count || 0, none: en.count || 0, a3: a3.count || 0, u5: u5.count || 0, m5: m5.count || 0 },
    base: (data && data[0]?.base_date) || "" , covered: !!(all.count), fonMsg });
}

// ---------- 특수건물 화재보험 · 건축물대장 연면적 (2026-12-05) ----------
// 지번 주소 → 카카오 주소검색(법정동코드·본번·부번) → 국토교통부_건축HUB_건축물대장정보 서비스(공공데이터포털 15134735) 표제부 getBrTitleInfo
// 근거: 화재보험법 시행령 제2조 — 공장은 연면적 합계 3천㎡ 이상이면 특수건물(같은 부지 여러 동은 합산). 다른 필지에 있는 동은 이 조회에 안 들어옴
const BLD = "https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo";
const jibunOf = (s: string) => String(s || "").replace(/\(.*?\)/g, " ").replace(/외\s*\d+\s*필지.*/, "").replace(/(\d)\s*번지.*/, "$1").replace(/(\d+(-\d+)?)\s+\S.*$/, "$1").replace(/\s+/g, " ").trim();
async function bldg(b: Record<string, any>, uid: string) {
  if (!KAKAO) return json({ error: "not_configured", message: "카카오 키가 설정되지 않았습니다." });
  const fid = parseInt(b.id) || 0;
  let addr = clean(b.addr, 80);
  if (fid) { const { data } = await db.from("boit_factory").select("addr").eq("id", fid).maybeSingle(); if (data?.addr) addr = data.addr; }
  addr = jibunOf(addr);
  if (addr.length < 4) return json({ error: "need_addr", message: "지번 주소를 넣어 주세요. 예) 충청남도 아산시 득산동 312-55" }, 400);
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  let ad: any = null;
  try {
    const r = await fetch("https://dapi.kakao.com/v2/local/search/address.json?" + new URLSearchParams({ query: addr, size: "3" }), { headers: { Authorization: "KakaoAK " + KAKAO } });
    const j: any = await r.json().catch(() => null);
    ad = (j?.documents || []).map((d: any) => d.address).find((a: any) => a && /^\d{10}$/.test(a.b_code || "") && a.main_address_no) || null;
  } catch (_) { /* 아래에서 안내 */ }
  if (!ad) return json({ ok: true, found: false, addr, left, message: "주소에서 지번(번지)을 찾지 못했습니다. 지번 주소로 다시 넣어 보세요." });
  const p = { sigunguCd: ad.b_code.slice(0, 5), bjdongCd: ad.b_code.slice(5), platGbCd: ad.mountain_yn === "Y" ? "1" : "0", bun: String(ad.main_address_no).padStart(4, "0"), ji: String(ad.sub_address_no || "0").padStart(4, "0") };
  const url = BLD + "?serviceKey=" + encodeURIComponent(KEY) + "&" + new URLSearchParams({ ...p, _type: "json", numOfRows: "100", pageNo: "1" });
  let items: any[] = [], err = "", status = 0;
  try {
    const r = await fetch(url); status = r.status; const t = await r.text();
    try { const j = JSON.parse(t); const bd = j?.response?.body || {}; const it = bd?.items?.item ?? []; items = Array.isArray(it) ? it : it ? [it] : [];
      const code = j?.response?.header?.resultCode; if (code && code !== "00") err = String(j?.response?.header?.resultMsg || code); }
    catch (_) { err = (t.match(/<returnAuthMsg>(.*?)<\/returnAuthMsg>/) || t.match(/<resultMsg>(.*?)<\/resultMsg>/) || t.match(/<errMsg>(.*?)<\/errMsg>/) || [])[1] || t.slice(0, 80); if (/NORMAL/i.test(err)) err = ""; }
  } catch (_) { return json({ error: "upstream", message: "건축물대장 서비스에 연결하지 못했습니다. 잠시 후 다시 조회하세요." }); }
  if (err || status >= 400) {
    const notReg = status === 401 || status === 403 || /NOT_REGISTERED|Forbidden|Unauthorized|등록되지|신청/i.test(err);
    return json({ error: "upstream", message: notReg ? "건축물대장 공공데이터 사용 신청이 아직 안 되어 있습니다. 공공데이터포털에서 '국토교통부_건축HUB_건축물대장정보 서비스'를 활용신청해 주세요." : "건축물대장 조회에 실패했습니다: " + err, status });
  }
  const dongs = items.map((x: any) => ({ nm: String(x.bldNm || "").trim(), dong: String(x.dongNm || "").trim(), use: String(x.mainPurpsCdNm || "").trim(), etc: String(x.etcPurps || "").trim(),
    area: Number(x.totArea) || 0, floors: String(x.grndFlrCnt || ""), apr: String(x.useAprDay || "").trim(), main: String(x.mainAtchGbCdNm || "").trim() }));
  const total = Math.round(dongs.reduce((a, d) => a + d.area, 0) * 100) / 100;
  const fac = Math.round(dongs.filter((d) => /공장/.test(d.use + d.etc)).reduce((a, d) => a + d.area, 0) * 100) / 100;
  const note = `${p.sigunguCd}-${p.bjdongCd} ${Number(p.bun)}${Number(p.ji) ? "-" + Number(p.ji) : ""} · ${dongs.length}동 · 공장용도 ${fac}㎡`;
  if (fid && dongs.length) await db.from("boit_factory").update({ area_tot: total, area_at: new Date().toISOString(), area_note: note }).eq("id", fid);
  return json({ ok: true, found: dongs.length > 0, addr, left, total, fac, dongs, note });
}


// ---------- 특수건물 후보 지역 목록 (2026-12-05 대표 요청: 전국) ----------
// 건축HUB 건축물대장 표제부(getBrTitleInfo)를 시·군·구 → 법정동(행정안전부 법정동코드 15077871)별로 전부 받아
// 지번(필지)마다 연면적 합계·최고 층수·용도를 모아 boit_bld에 둠. 연면적 2천㎡ 이상 또는 11층 이상 필지만 남김. 30일마다 새로 받음.
// 기준: 화재보험법 시행령 제2조 — 공장·병원·숙박·대규모점포·학교·공연장 등 3천㎡, 학원·목욕장·영화관·다중이용업소 2천㎡, 11층 이상 건물(아파트·창고·전층 주차 제외), 16층 이상 아파트
// 한계: 용도별 '바닥면적'이 아니라 필지 연면적 합계로 거른 '후보'임. 여러 필지에 걸친 건물은 필지별로 나뉨. 보험 가입·만기 정보는 공개 자료 없음.
const STAN = "https://apis.data.go.kr/1741000/StanReginCd/getStanReginCdList";
const nsp = (v: string) => String(v || "").replace(/\s+/g, " ").trim();
async function bldRegion(sido: string, gu: string): Promise<{ sgg: string; nm: string }[] | null> {
  const rkey = nsp(sido + " " + gu);
  const { data: c } = await db.from("boit_bld_rgn").select("sggs,at").eq("rkey", rkey).maybeSingle();
  if (c?.sggs?.length && Date.now() - new Date(c.at).getTime() < 30 * 864e5) {
    const { data } = await db.from("boit_bld_sync").select("sgg,nm").in("sgg", c.sggs); return (data || []).map((x: any) => ({ sgg: x.sgg, nm: x.nm }));
  }
  const tries = [gu, ...(/[시군구]$/.test(gu) ? [] : [gu + "시", gu + "군", gu + "구"])];
  let rows: any[] = [], base = "";
  for (const g of tries) {
    base = nsp(sido + " " + g); rows = [];
    for (let pg = 1; pg <= 10; pg++) {
      const r = await fetch(STAN + "?" + new URLSearchParams({ serviceKey: KEY, type: "json", pageNo: String(pg), numOfRows: "1000", flag: "Y", locatadd_nm: base }));
      const j: any = await r.json().catch(() => null);
      const got = (j?.StanReginCd || []).flatMap((x: any) => x.row || []);
      rows = rows.concat(got);
      if (got.length < 1000) break;
    }
    rows = rows.filter((x) => { const n = nsp(x.locatadd_nm); return n === base || n.startsWith(base + " "); });
    if (rows.length) break;
  }
  if (!rows.length) return null;
  const m = new Map<string, { nm: string; set: Set<string> }>();
  for (const x of rows) {
    if (x.sgg_cd === "000") continue;
    const sgg = String(x.region_cd).slice(0, 5);
    if (!m.has(sgg)) m.set(sgg, { nm: "", set: new Set() });
    const o = m.get(sgg)!;
    if (x.umd_cd === "000") { o.nm = nsp(x.locatadd_nm); continue; }
    o.set.add(String(x.umd_cd) + String(x.ri_cd));
  }
  const out: { sgg: string; nm: string }[] = [];
  for (const [sgg, o] of m) {
    const all = [...o.set];
    const dongs = all.filter((d) => !(d.endsWith("00") && all.some((e) => e !== d && e.slice(0, 3) === d.slice(0, 3)))); // 읍·면 자체 줄은 빼고 리만
    if (!dongs.length) continue;
    out.push({ sgg, nm: o.nm || base });
    await db.from("boit_bld_sync").upsert({ sgg, nm: o.nm || base, dongs }, { onConflict: "sgg", ignoreDuplicates: true });
  }
  if (!out.length) return null;
  await db.from("boit_bld_rgn").upsert({ rkey, sggs: out.map((x) => x.sgg), at: new Date().toISOString() });
  return out;
}
async function hubPage(sgg: string, bjd: string, pg: number): Promise<{ total: number; items: any[] }> {
  const url = BLD + "?serviceKey=" + encodeURIComponent(KEY) + "&" + new URLSearchParams({ sigunguCd: sgg, bjdongCd: bjd, _type: "json", numOfRows: "100", pageNo: String(pg) });
  let msg = "";
  // 2026-12-05 확인: 초당 요청 한도 초과 시 HTTP 429 + errMsg LIMITED_NUMBER_OF_SERVICE_REQUESTS_PER_SECOND_EXCEEDS → 쉬었다가 다시. 하루 한도 초과(…_EXCEEDS_ERROR)만 중단
  for (let k = 0; k < 6; k++) {
    if (k) await new Promise((ok) => setTimeout(ok, 1200 * k + Math.random() * 500));
    const r = await fetch(url).catch(() => null); if (!r) continue;
    const t = await r.text();
    try { const j = JSON.parse(t); const bd = j?.response?.body; if (bd) { const it = bd?.items?.item ?? []; return { total: Number(bd.totalCount) || 0, items: Array.isArray(it) ? it : it ? [it] : [] }; }
      msg = String(j?.OpenAPI_ServiceResponse?.cmmMsgHeader?.errMsg || j?.response?.header?.resultMsg || ""); } catch (_) { msg = (t.match(/<returnAuthMsg>(.*?)<\/returnAuthMsg>/) || t.match(/<errMsg>(.*?)<\/errMsg>/) || t.match(/<resultMsg>(.*?)<\/resultMsg>/) || [])[1] || t.slice(0, 60); }
    if (/LIMITED/.test(msg) && !/PER_SECOND/.test(msg) && r.status !== 429) break; // 하루 한도
  }
  throw new Error(/LIMITED/.test(msg) && !/PER_SECOND/.test(msg) ? "hub_limit" : "hub_fail");
}
const bldAgg = (sgg: string, bjd: string, items: any[]) => {
  const m = new Map<string, any>();
  for (const x of items) {
    const lot = [sgg, bjd, x.platGbCd || "0", String(x.bun || "0").padStart(4, "0"), String(x.ji || "0").padStart(4, "0")].join("-");
    const area = Number(x.totArea) || 0, fl = Number(x.grndFlrCnt) || 0, use = String(x.mainPurpsCdNm || "").trim(), etc = String(x.etcPurps || "").trim(), nm = String(x.bldNm || "").trim(), apr = String(x.useAprDay || "").trim();
    let o = m.get(lot);
    if (!o) { o = { lot, sgg, bjd, addr: nsp(x.platPlc), road: nsp(x.newPlatPlc), nm: "", use: "", uses: [] as string[], area: 0, fl: 0, apt: 0, cnt: 0, big: -1, apr: "" }; m.set(lot, o); }
    o.area += area; o.fl = Math.max(o.fl, fl); if (/아파트/.test(etc + use)) o.apt = Math.max(o.apt, fl); o.cnt++;
    if (use && !o.uses.includes(use)) o.uses.push(use);
    if (area > o.big) { o.big = area; o.use = use; if (nm) o.nm = nm; } else if (!o.nm && nm) o.nm = nm;
    if (/^\d{8}$/.test(apr) && (!o.apr || apr < o.apr)) o.apr = apr;
  }
  return [...m.values()].map((o) => ({ ...o, area: Math.round(o.area * 100) / 100 }));
};
const bldBusy = new Set<string>();
async function bldStep(sgg: string, end: number): Promise<{ done: boolean; pct: number }> {
  const { data: st } = await db.from("boit_bld_sync").select("*").eq("sgg", sgg).maybeSingle();
  if (!st) return { done: true, pct: 100 };
  if (st.done && st.synced_at && Date.now() - new Date(st.synced_at).getTime() < 30 * 864e5) return { done: true, pct: 100 };
  const pctOf = (s: any) => Math.min(99, Math.round(((s.di || 0) + (s.pages ? Math.min(1, ((s.pg || 1) - 1) / s.pages) : 0)) / Math.max(1, s.dongs.length) * 100));
  if (bldBusy.has(sgg)) return { done: false, pct: pctOf(st) };
  bldBusy.add(sgg);
  try {
    const s: any = st.done || !st.run_at ? { ...st, di: 0, pg: 1, pages: null, run_at: new Date().toISOString(), done: false, calls: 0 } : { ...st };
    const add = async (bjd: string, items: any[]) => { const r = bldAgg(sgg, bjd, items); for (let i = 0; i < r.length; i += 500) { const { error } = await db.rpc("boit_bld_add", { r: r.slice(i, i + 500) }); if (error) throw new Error("db"); } };
    while (Date.now() < end) {
      const d = s.dongs[s.di];
      if (!d) {
        const { count } = await db.from("boit_bld").select("lot", { count: "exact", head: true }).eq("sgg", sgg);
        await db.from("boit_bld_sync").upsert({ ...s, done: true, synced_at: s.run_at, total: count || 0 });
        return { done: true, pct: 100 };
      }
      if (s.pg === 1) {
        await db.from("boit_bld").delete().eq("sgg", sgg).eq("bjd", d);
        const f = await hubPage(sgg, d, 1); s.calls++;
        s.pages = Math.ceil(f.total / 100); await add(d, f.items); s.pg = 2;
      } else {
        const to = Math.min(s.pages, s.pg + 2); const pgs = []; for (let p = s.pg; p <= to; p++) pgs.push(p); // 초당 한도 때문에 3쪽씩
        const got = await Promise.all(pgs.map((p) => hubPage(sgg, d, p))); s.calls += pgs.length;
        await add(d, got.flatMap((g) => g.items)); s.pg = to + 1;
      }
      if (s.pg > (s.pages || 0)) { // 이 동 끝 → 기준 미달 필지 정리
        await db.from("boit_bld").delete().eq("sgg", sgg).eq("bjd", d).lt("area", 2000).lt("max_floor", 11);
        s.di++; s.pg = 1; s.pages = null;
      }
      await db.from("boit_bld_sync").upsert(s);
    }
    return { done: false, pct: pctOf(s) };
  } finally { bldBusy.delete(sgg); }
}
async function bldRun(sggs: string[], ms: number) {
  const end = Date.now() + ms; let err = "";
  for (const g of sggs) { try { const r = await bldStep(g, end); if (!r.done) break; } catch (e) { err = String((e as Error).message || e); break; } }
  const { data } = await db.from("boit_bld_sync").select("sgg,done,synced_at,di,pg,pages,dongs").in("sgg", sggs);
  const ok = (x: any) => x.done && x.synced_at;
  const pct = Math.round((data || []).reduce((a: number, x: any) => a + (ok(x) ? 100 : Math.min(99, ((x.di || 0) + (x.pages ? ((x.pg || 1) - 1) / x.pages : 0)) / Math.max(1, x.dongs.length) * 100)), 0) / Math.max(1, sggs.length));
  return { done: (data || []).length === sggs.length && (data || []).every(ok), pct, err };
}
const SPB_CAT: Record<string, string> = { fac: "공장", hosp: "병원", lodg: "숙박", sale: "판매", edu: "학교·학원", cul: "공연·영화·다중이용", high: "11층 이상", apt: "16층 이상 아파트" };
function spbWhy(x: any) {
  const u = (x.uses || []).join(","), a = Number(x.area) || 0, w: [string, string][] = [];
  if (/공장/.test(u) && a >= 3000) w.push(["fac", "공장 3천㎡↑"]);
  if (/의료시설/.test(u) && a >= 3000) w.push(["hosp", "의료시설 3천㎡↑"]);
  if (/숙박시설/.test(u) && a >= 3000) w.push(["lodg", "숙박 3천㎡↑"]);
  if (/판매시설/.test(u) && a >= 3000) w.push(["sale", "판매시설 3천㎡↑"]);
  if (/교육연구시설/.test(u) && a >= 2000 && !/공동주택/.test(x.main_use || "")) w.push(["edu", a >= 3000 ? "교육연구 3천㎡↑" : "교육연구 2천㎡↑(학원)"]); // 아파트 단지 안 유치원 등은 뺌
  if (/문화및집회시설|위락시설/.test(u) && a >= 2000) w.push(["cul", "문화·위락 2천㎡↑"]);
  if (/근린생활시설/.test(x.main_use || "") && a >= 2000) w.push(["cul", "근린생활 2천㎡↑(다중이용·목욕 확인)"]); // 아파트 단지 상가는 빼려고 주용도(가장 큰 동)로만 봄
  if (/운수시설/.test(u) && a >= 3000) w.push(["sale", "운수시설 3천㎡↑"]);
  // 아파트 = 주택으로 쓰는 층수 5개 층 이상인 공동주택(건축법 시행령 별표1). 대장에 '아파트' 글자가 없는 단지도 있어 주용도 공동주택 + 16층 이상도 포함
  const aptF = Math.max(Number(x.apt_floor) || 0, /공동주택/.test(x.main_use || "") ? Number(x.max_floor) || 0 : 0);
  if (aptF >= 16) w.push(["apt", `아파트 ${aptF}층`]);
  if (x.max_floor >= 11 && !/공동주택|창고/.test(x.main_use || "")) w.push(["high", `${x.max_floor}층 건물`]);
  return w;
}
async function spb(b: Record<string, any>, uid: string) {
  const sido = SIDO.includes(b.sido) ? b.sido : "", gu = clean(b.gu, 20), kw = clean(b.kw, 30);
  if (!sido || !gu) return json({ error: "need_gu", message: "시·도와 시·군·구를 넣어 주세요. (건물이 많아 시·군·구 단위로 조회합니다)" }, 400);
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500), PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 100;
  const cat = SPB_CAT[b.cat] ? b.cat : "ALL";
  const rg = await bldRegion(sido, gu).catch(() => null);
  if (!rg) return json({ error: "no_region", message: `'${sido} ${gu}' 지역을 찾지 못했습니다. 시·군·구 이름을 확인하세요.` });
  const sggs = rg.map((x) => x.sgg);
  const sy = await bldRun(sggs, 20e3);
  if (sy.err === "hub_limit") return json({ error: "upstream", message: "건축물대장 공공데이터 오늘 사용량을 다 썼습니다. 내일 이어서 받습니다." });
  if (!sy.done) return json({ ok: true, pending: true, pct: sy.pct, mode: "spb" });
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  let all: any[] = [];
  for (let i = 0; i < 40; i++) {
    const { data, error } = await db.from("boit_bld").select("lot,addr,road,nm,main_use,uses,area,max_floor,apt_floor,cnt,apr").in("sgg", sggs).order("lot").range(i * 1000, i * 1000 + 999);
    if (error) return json({ error: "db", message: "목록을 읽지 못했습니다. 잠시 후 다시 조회하세요." });
    all = all.concat(data || []); if ((data || []).length < 1000) break;
  }
  const k = norm(kw);
  let rows = all.map((x) => ({ ...x, why: spbWhy(x) })).filter((x) => x.why.length && (cat === "ALL" || x.why.some((w: any) => w[0] === cat)));
  if (k) rows = rows.filter((x) => norm(x.nm + x.addr + x.road + (x.uses || []).join("")).includes(k));
  const cnt: Record<string, number> = {}; for (const x of all) for (const c of new Set(spbWhy(x).map((w) => w[0]))) cnt[c] = (cnt[c] || 0) + 1;
  rows.sort((a, z) => z.area - a.area);
  const total = rows.length;
  rows = rows.slice((page - 1) * PER, page * PER).map((x) => ({ lot: x.lot, nm: x.nm, addr: x.addr, road: x.road, use: x.main_use, uses: x.uses, area: x.area, fl: x.max_floor, apt: x.apt_floor, cnt: x.cnt, apr: x.apr, why: x.why.map((w: any) => w[1]) }));
  await overlap(rows, (x) => x.nm, (x) => x.addr, sido, "spb");
  return json({ ok: true, mode: "spb", rows, total, page, per: PER, left, cnt, region: rg.map((x) => x.nm).join(", ") });
}


// ---------- 숙박시설 화재보험 만기 (2026-12-05 대표 요청) ----------
// 소방청_특정소방대상물정보서비스(공공데이터포털 15155780) /1661000/SpecificFireObjectInfoService/getAccomList — 시·도(ctpvNm)별 숙박시설
// 칸: objNm(대상물명) bassAdres(주소, 리·동까지) sggNm fireInsrncSbscrbYmd(화재보험 가입일) fireInsrncEndYmd(만기일) fireInsrncCoNm(보험사) useAprvYmd onslfChckTrgtNm
// 2026-12-05 확인: 충청남도 3,257곳. 보험 칸이 빈 곳도 많음(소방청에 신고된 값만). 시·도별로 하루 1번 받아 boit_accom에 둠
const ACC = "https://apis.data.go.kr/1661000/SpecificFireObjectInfoService/getAccomList";
const ACC_CTPV: Record<string, string[]> = { "전남광주통합특별시": ["전남광주통합특별시", "광주광역시", "전라남도"], "광주광역시": ["광주광역시", "전남광주통합특별시"], "전라남도": ["전라남도", "전남광주통합특별시"], "강원특별자치도": ["강원특별자치도", "강원도"], "전북특별자치도": ["전북특별자치도", "전라북도"] };
const accBusy = new Set<string>();
async function accGet(ctpv: string, pg: number) {
  const url = ACC + "?serviceKey=" + encodeURIComponent(KEY) + "&" + new URLSearchParams({ pageNo: String(pg), numOfRows: "1000", resultType: "json", ctpvNm: ctpv });
  let msg = "";
  for (let k = 0; k < 5; k++) {
    if (k) await new Promise((ok) => setTimeout(ok, 1000 * k));
    const r = await fetch(url).catch(() => null); if (!r) continue;
    const t = await r.text();
    try { const j = JSON.parse(t); const it = j?.body?.items; if (j?.header?.resultCode === "00" || it) { const items = Array.isArray(it) ? it : it?.item ? (Array.isArray(it.item) ? it.item : [it.item]) : []; return { total: Number(j.totalCount ?? j?.body?.totalCount) || 0, items }; }
      msg = String(j?.header?.resultMsg || j?.OpenAPI_ServiceResponse?.cmmMsgHeader?.errMsg || ""); } catch (_) { msg = (t.match(/<errMsg>(.*?)<\/errMsg>/) || t.match(/<returnAuthMsg>(.*?)<\/returnAuthMsg>/) || [])[1] || t.slice(0, 60); }
    if (/NOT_REGISTERED|ACCESS_DENIED|등록되지/.test(msg) || r.status === 401 || r.status === 403) throw new Error("acc_not_registered");
  }
  throw new Error("acc_fail");
}
const ymd8 = (v: unknown) => { const d = String(v ?? "").replace(/\D/g, ""); return /^\d{8}$/.test(d) && d !== "19000101" ? d : ""; };
const accRow = (ctpv: string, x: any, at: string) => ({
  id: (String(x.bildSn || "") + "|" + String(x.objNm || "")).slice(0, 200), ctpv, sgg: String(x.sggNm || "").trim(), dong: String(x.dongNm || "").trim(), nm: String(x.objNm || x.bldgNm || "").trim(),
  addr: String(x.bassAdres || "").trim(), use_nm: String(x.mainPrposNm || "").trim(), apr: ymd8(x.useAprvYmd), reg: ymd8(x.regYmd), ins_s: ymd8(x.fireInsrncSbscrbYmd), ins_e: ymd8(x.fireInsrncEndYmd),
  ins_co: String(x.fireInsrncCoNm || "").trim(), chk: String(x.onslfChckTrgtNm || "").trim(), station: String(x.cmpfrsttNm || "").trim(), center: String(x.cmpn119scNm || "").trim(), big_risk: String(x.lgzFireFrgltyTrgtYn || "").trim(), synced_at: at });
async function accStep(ctpv: string): Promise<{ done: boolean; pct: number }> {
  const { data: st } = await db.from("boit_accom_sync").select("*").eq("ctpv", ctpv).maybeSingle();
  if (st?.done && st.synced_at && Date.now() - new Date(st.synced_at).getTime() < 24 * 3600e3) return { done: true, pct: 100 };
  if (accBusy.has(ctpv)) return { done: false, pct: st?.pages ? Math.round(((st.next_pg || 1) - 1) / st.pages * 100) : 0 };
  accBusy.add(ctpv);
  try {
    const save = async (items: any[], at: string) => { const seen = new Set<string>(); const rows = items.map((x) => accRow(ctpv, x, at)).filter((x) => x.nm && !seen.has(x.id) && seen.add(x.id)); for (let i = 0; i < rows.length; i += 1000) await db.from("boit_accom").upsert(rows.slice(i, i + 1000)); };
    let run: any = st && !st.done && st.run_at && Date.now() - new Date(st.run_at).getTime() < 6 * 3600e3 ? st : null;
    if (!run) {
      const at = new Date().toISOString(); const f = await accGet(ctpv, 1); await save(f.items, at);
      run = { ctpv, run_at: at, next_pg: 2, pages: Math.max(1, Math.min(Math.ceil(f.total / 1000), 100)), done: false, synced_at: st?.synced_at || null, total: st?.total || 0 };
    }
    const to = Math.min(run.pages, run.next_pg + 5);
    for (let pg = run.next_pg; pg <= to; pg += 3) {
      const got = await Promise.all([0, 1, 2].map((k) => pg + k).filter((n) => n <= to).map((n) => accGet(ctpv, n)));
      await save(got.flatMap((g) => g.items), run.run_at);
    }
    run.next_pg = to + 1;
    if (run.next_pg > run.pages) {
      await db.from("boit_accom").delete().eq("ctpv", ctpv).lt("synced_at", run.run_at);
      const { count } = await db.from("boit_accom").select("id", { count: "exact", head: true }).eq("ctpv", ctpv);
      await db.from("boit_accom_sync").upsert({ ...run, done: true, synced_at: run.run_at, total: count || 0 });
      return { done: true, pct: 100 };
    }
    await db.from("boit_accom_sync").upsert(run);
    return { done: false, pct: Math.round((run.next_pg - 1) / run.pages * 100) };
  } finally { accBusy.delete(ctpv); }
}
async function accRun(ctpvs: string[], ms: number) {
  const end = Date.now() + ms; let err = "";
  for (const c of ctpvs) { try { let r; do { r = await accStep(c); } while (!r.done && Date.now() < end); if (!r.done) break; } catch (e) { err = String((e as Error).message || e); break; } if (Date.now() > end) break; }
  const { data } = await db.from("boit_accom_sync").select("ctpv,done,synced_at,next_pg,pages").in("ctpv", ctpvs);
  const m = new Map((data || []).map((x: any) => [x.ctpv, x]));
  const has = (c: string) => !!(m.get(c) as any)?.synced_at;
  const pct = Math.round(ctpvs.reduce((a, c) => { const x: any = m.get(c); return a + (x?.synced_at ? 100 : x?.pages ? ((x.next_pg || 1) - 1) / x.pages * 100 : 0); }, 0) / ctpvs.length);
  return { pending: !ctpvs.every(has), pct, err };
}
async function accom(b: Record<string, any>, uid: string, syncOnly = false) {
  const sido = SIDO.includes(b.sido) ? b.sido : "";
  if (!sido) return json({ error: "need_sido", message: "시·도를 고르세요." }, 400);
  const ctpvs = ACC_CTPV[sido] || [sido];
  const sy = await accRun(ctpvs, syncOnly ? 90e3 : 20e3);
  if (sy.err === "acc_not_registered") return json({ error: "upstream", message: "소방청 숙박시설 공공데이터 사용 승인이 아직 반영되지 않았습니다. 잠시 후 다시 조회하세요." });
  if (syncOnly) return json({ ok: true, done: !sy.pending, pct: sy.pct });
  if (sy.pending) { if (sy.err) return json({ error: "upstream", message: "소방청 숙박시설 목록을 받지 못했습니다. 잠시 후 다시 조회하세요." }); return json({ ok: true, pending: true, pct: sy.pct, mode: "accom" }); }
  const gu = clean(b.gu, 20), kw = clean(b.kw, 30);
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500), PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 100;
  const mode = ["soon", "past", "none", "all"].includes(b.mode) ? b.mode : "soon";
  const days = [30, 60, 90, 180, 365].includes(Number(b.days)) ? Number(b.days) : 90;
  const left = await useOne(uid);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
  const today = ymd(new Date()), until = ymd(new Date(Date.now() + days * 864e5));
  const base = () => { let q: any = db.from("boit_accom").select("id", { count: "exact", head: true }).in("ctpv", ctpvs); if (gu) q = q.or(`sgg.ilike.%${gu}%,addr.ilike.%${gu}%`); return q; };
  let q: any = db.from("boit_accom").select("id,ctpv,sgg,dong,nm,addr,use_nm,apr,ins_s,ins_e,ins_co,chk,station,center", { count: "exact" }).in("ctpv", ctpvs);
  if (gu) q = q.or(`sgg.ilike.%${gu}%,addr.ilike.%${gu}%`);
  if (kw) q = q.or(`nm.ilike.%${kw}%,addr.ilike.%${kw}%`);
  if (mode === "soon") q = q.gte("ins_e", today).lte("ins_e", until).order("ins_e", { ascending: true });
  else if (mode === "past") q = q.lt("ins_e", today).neq("ins_e", "").order("ins_e", { ascending: false });
  else if (mode === "none") q = q.eq("ins_e", "").order("nm");
  else q = q.order("ins_e", { ascending: false });
  const { data, count, error } = await q.order("nm").range((page - 1) * PER, page * PER - 1);
  if (error) return json({ error: "db", message: "목록을 읽지 못했습니다. 잠시 후 다시 조회하세요." });
  const [all, soon, past, none] = await Promise.all([base(), base().gte("ins_e", today).lte("ins_e", until), base().lt("ins_e", today).neq("ins_e", ""), base().eq("ins_e", "")]);
  let rows: any[] = data || [];
  if (KAKAO) { const tel: string[] = []; for (let i = 0; i < rows.length; i += 10) tel.push(...await Promise.all(rows.slice(i, i + 10).map((x: any) => phoneOf(x.nm.replace(/\(.*?\)/g, "").trim(), x.addr || `${x.ctpv} ${x.sgg}`)))); rows = rows.map((x: any, i: number) => ({ ...x, tel: tel[i] })); } // 주소가 비면 시·도+시·군·구로 (다른 지역 같은 이름 번호가 붙지 않게)
  await overlap(rows, (x) => x.nm, (x) => x.addr || `${x.ctpv} ${x.sgg}`, sido, "accom", ["06", "14", "21"]);
  return json({ ok: true, mode: "accom", rows, total: count || 0, page, per: PER, left, days, sum: { all: all.count || 0, soon: soon.count || 0, past: past.count || 0, none: none.count || 0 } });
}


// ---------- 겹치는 업체 (2026-12-05 대표 요청) ----------
// 한 목록의 업체가 다른 개척 자료(재난배상·숙박 화재보험·특수건물·어린이놀이시설)에도 있으면 그 보험 정보를 붙임(x.ov)
// 맞추는 기준: 상호 글자(괄호·'3-' 같은 앞번호·주식회사 빼고)가 같고, 시·군·구가 같을 때만. 추정 안 함
const ovKey = (s: unknown) => String(s || "").replace(/^\s*\d+\s*-\s*/, "").replace(/\([^)]*\)|\[[^\]]*\]|주식회사|㈜/g, "").toLowerCase().replace(/[^가-힣a-z0-9]/g, ""); // DB boit_nkey()와 같은 규칙
const cityOf = (a: unknown) => { const w = String(a || "").split(/\s+/); for (let i = 1; i < w.length; i++) if (/(시|군|구)$/.test(w[i])) return w[i]; return ""; };
async function overlap(rows: any[], nmOf: (x: any) => string, addrOf: (x: any) => string, sido: string, skip: string, tps: string[] = [""]) {
  const items = rows.map((x, i) => ({ i, key: ovKey(nmOf(x)), city: cityOf(addrOf(x)) })).filter((o) => o.key.length >= 2 && o.city);
  if (!items.length) return;
  const keys = [...new Set(items.map((o) => o.key))];
  const add = (i: number, v: any) => { (rows[i].ov = rows[i].ov || []).push(v); };
  const same = (o: any, addr: string) => String(addr || "").includes(o.city);
  const jobs: Promise<void>[] = [];
  if (skip !== "accom") jobs.push((async () => {
    const { data } = await db.from("boit_accom").select("nkey,nm,addr,sgg,ins_s,ins_e,ins_co").in("nkey", keys).limit(2000);
    for (const o of items) for (const v of (data || []).filter((d: any) => d.nkey === o.key && (same(o, d.addr) || String(d.sgg || "") === o.city)))
      add(o.i, { src: "숙박 화재보험", nm: v.nm, co: v.ins_co, s: v.ins_s, e: v.ins_e, note: "소방청 신고값" });
  })());
  if (skip !== "spb") jobs.push((async () => {
    const { data } = await db.from("boit_bld").select("nkey,nm,addr,road,main_use,uses,area,max_floor,apt_floor").in("nkey", keys).limit(2000);
    for (const o of items) for (const v of (data || []).filter((d: any) => d.nkey === o.key && same(o, d.addr))) {
      const w = spbWhy(v).map((x) => x[1]);
      add(o.i, { src: "특수건물", nm: v.nm, note: (w.length ? w.join(" · ") + " · " : "") + `연면적 ${Math.round(Number(v.area) || 0).toLocaleString()}㎡ · 지상 ${v.max_floor}층 · ${v.main_use}`, must: w.length > 0 });
    }
  })());
  if (skip !== "pfc") jobs.push((async () => {
    const { data } = await db.from("boit_pfct").select("nkey,nm,addr,place_nm,instl_ymd,oper,duty").in("nkey", keys).limit(2000);
    for (const o of items) for (const v of (data || []).filter((d: any) => d.nkey === o.key && same(o, d.addr) && d.oper === "운영"))
      add(o.i, { src: "어린이놀이시설", nm: v.nm, note: `${v.place_nm} · 설치 ${v.instl_ymd || "-"}${v.duty === "의무" ? " · 배상책임보험 의무" : ""}`, must: v.duty === "의무" });
  })());
  if (skip !== "ndms") jobs.push((async () => { // 재난배상: 시·군·구별로 행안부 자료 3종(유효 계약 / 마지막 기록이 만료된 곳 / 가입 기록 없는 곳)을 받아 상호로 맞춤
    const sv = SIDO_ALIAS[sido] || [sido];
    const cities = [...new Set(items.map((o) => o.city))].slice(0, 3);
    const SRC: [string, string][] = [["/insrInfo", "가입 중"], ["/renewFacilInfo", "만료 후 갱신 기록 없음"], ["/newFacilInfo", "가입 기록 없음"]];
    for (const city of cities) {
      const best = new Map<string, any>();
      for (const [path, lab] of SRC) for (const tp of tps) for (let pg = 1; pg <= 5; pg++) { // tps: 업종 코드(숙박 06·14·21 등)로 좁혀 받음
        const q = new URLSearchParams({ page: String(pg), perPage: "1000", type: "json", serviceKey: KEY, "cond[bplc_addr::LIKE]": city });
        if (tp) q.set("cond[tpbiz_se_cd::EQ]", tp);
        const r = await fetch(BASE + path + "?" + q.toString()).catch(() => null); if (!r) break;
        const j: any = await r.json().catch(() => null); if (!j || !Array.isArray(j.data)) break;
        for (const v of j.data) { const ad = norm(String(v.bplc_addr || "")); if (!sv.some((a) => ad.startsWith(norm(a))) && !ad.startsWith(norm(sido))) continue;
          const k = ovKey(v.bldg_nm); if (!keys.includes(k)) continue; const o = best.get(k);
          if (!o || (o.lab !== "가입 중" && String(v.insrnc_end_ymd || "") > String(o.v.insrnc_end_ymd || ""))) best.set(k, { v, lab }); }
        if (j.data.length < 1000) break;
      }
      for (const o of items.filter((x) => x.city === city)) { const h = best.get(o.key); if (h) add(o.i, { src: "재난배상", nm: String(h.v.bldg_nm || "").trim(), s: String(h.v.insrnc_bgng_ymd || "").trim(), e: String(h.v.insrnc_end_ymd || "").trim(), note: `${h.lab} · ${String(h.v.tpbiz_se_nm || "").trim()} · 의무보험(재난안전법) · 행안부 공개 자료`, must: true }); }
    }
  })());
  await Promise.all(jobs.map((p) => p.catch(() => {})));
}



// ---------- 공장 최신 자료: 한국산업단지공단 공장등록생산정보조회서비스 (2026-12-05 대표 요청: 중대재해 5인·50인 구분, 직원수·전화·업종 전국) ----------
// 공공데이터포털 15087611 apis.data.go.kr/B550624/fctryRegistInfo/getFctryPrdctnService_v2 — 팩토리온 실시간 등록 공장
// 2026-12-05 확인: cmpnyNm '%' + adres '경기도 화성시' 로 그 시·군·구 공장 전체(17,118곳)가 나옴. 칸: fctryManageNo cmpnyNm rnAdres cmpnyTelno cmpnyFxnum allEmplyCo(전체 종업원 수, 신고값)
//   frstFctryRegistDe indutyNm mainProductCn irsttNm rprsntvNm(대표자, 공개 API 값)
// 시·군·구 처음 조회 때 전부 받아 boit_factory(src fon)에 넣고 30일마다 새로 받음. 받은 지역의 전국등록공장 파일(src kicox2025) 행은 지움(같은 자료의 옛 판)
const FON = "https://apis.data.go.kr/B550624/fctryRegistInfo/getFctryPrdctnService_v2";
const FON_PER = 1000; // 2026-12-05 확인: 한 번 호출이 크기와 상관없이 약 10초 → 1,000곳씩
const fonBusy = new Set<string>();
async function fonGet(adres: string, pg: number) {
  const url = FON + "?serviceKey=" + encodeURIComponent(KEY) + "&" + new URLSearchParams({ cmpnyNm: "%", adres, pageNo: String(pg), numOfRows: String(FON_PER), type: "json" });
  for (let k = 0; k < 5; k++) {
    if (k) await new Promise((ok) => setTimeout(ok, 1500 * k));
    const r = await fetch(url, { signal: AbortSignal.timeout(40e3) }).catch(() => null); if (!r) continue;
    const t = await r.text();
    if (/<resultCode>00<\/resultCode>/.test(t) || /"resultCode"\s*:\s*"00"/.test(t)) {
      let items: any[] = []; let total = 0;
      if (t.trim().startsWith("{")) { try { const j = JSON.parse(t); const it = j?.response?.body?.items?.item ?? j?.response?.body?.items ?? []; items = Array.isArray(it) ? it : it ? [it] : []; total = Number(j?.response?.body?.totalCount) || 0; } catch (_) { /* */ } }
      else { items = xmlItems(t); total = Number((t.match(/<totalCount>(\d+)<\/totalCount>/) || [])[1]) || 0; }
      return { items, total };
    }
    if (/NOT_REGISTERED|SERVICE_KEY|ACCESS_DENIED/.test(t)) throw new Error("fon_not_registered");
    if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS/.test(t)) throw new Error("fon_limit");
  }
  throw new Error("fon_fail");
}
const SIDO_SET = new Set(SIDO.concat(["광주광역시", "전라남도"]));
const fonRow = (x: any, at: string) => {
  const ad = nsp(String(x.rnAdres || "")); const w = ad.split(" ");
  const w0 = ({ "강원도": "강원특별자치도", "전라북도": "전북특별자치도", "제주도": "제주특별자치도" } as Record<string, string>)[w[0]] || w[0];
  const sd = SIDO_SET.has(w0) ? w0 : "";
  let g = w[1] || ""; if (sd === "세종특별자치시") g = sd; else if (/시$/.test(g) && /구$/.test(w[2] || "")) g = g + " " + w[2];
  const emp = String(x.allEmplyCo ?? "").trim();
  return { src: "fon", mng_no: String(x.fctryManageNo || "").trim(), name: String(x.cmpnyNm || "").trim().slice(0, 100), addr: ad.slice(0, 200), sido: sd, gu: g,
    industry: String(x.indutyNm || "").trim().slice(0, 120) || null, product: String(x.mainProductCn || "").trim().slice(0, 200) || null,
    reg_date: /^\d{8}$/.test(String(x.frstFctryRegistDe || "")) ? String(x.frstFctryRegistDe).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3") : null,
    tel: String(x.cmpnyTelno || "").replace(/[^\d-]/g, "").slice(0, 20) || null, fax: String(x.cmpnyFxnum || "").replace(/[^\d-]/g, "").slice(0, 20) || null,
    ceo: String(x.rprsntvNm || "").trim().slice(0, 60) || null, // 2026-12-05 대표: 공개 API 공시 정보 → 표시
    emp: /^\d+$/.test(emp) ? Number(emp) : null, complex: String(x.irsttNm || "").trim() || null, base_date: ymd(new Date()).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"), seen_at: at };
};
async function fonStep(rkey: string, adres: string[], end: number): Promise<{ done: boolean; pct: number }> {
  const { data: st } = await db.from("boit_fac_sync").select("*").eq("rkey", rkey).maybeSingle();
  if (st?.done && st.synced_at && Date.now() - new Date(st.synced_at).getTime() < 30 * 864e5) return { done: true, pct: 100 };
  if (fonBusy.has(rkey)) return { done: false, pct: st?.pages ? Math.round(((st.next_pg || 1) - 1) / st.pages * 100) : 0 };
  fonBusy.add(rkey);
  try {
    // 여러 주소 이름(전남광주 옛·새 이름)을 한 줄로 이어 받음: pg는 전체 쪽 번호, pages = 이름별 쪽수 합
    let s: any = st && !st.done && st.run_at && Date.now() - new Date(st.run_at).getTime() < 12 * 3600e3 ? { ...st } : null;
    if (!s) {
      const tot: number[] = []; for (const a of adres) tot.push((await fonGet(a, 1)).total);
      s = { rkey, adres, next_pg: 1, pages: tot.reduce((x, t) => x + Math.max(0, Math.ceil(t / FON_PER)), 0), run_at: new Date().toISOString(), done: false, synced_at: st?.synced_at || null, total: 0, per: tot.map((t) => Math.ceil(t / FON_PER)) };
    }
    const per: number[] = s.per || []; delete s.per;
    const where = (n: number) => { let k = n; for (let i = 0; i < adres.length; i++) { const c = per[i] ?? 0; if (k <= c) return [adres[i], k] as [string, number]; k -= c; } return null; };
    if (!per.length) { for (const a of adres) per.push(Math.ceil((await fonGet(a, 1)).total / FON_PER)); }
    while (s.next_pg <= s.pages && Date.now() < end) {
      const pgs = [s.next_pg, s.next_pg + 1].filter((n) => n <= s.pages); // 2쪽씩(동시 호출 많으면 실패)
      const got = await Promise.all(pgs.map((n) => { const w = where(n)!; return fonGet(w[0], w[1]); }));
      const seen = new Set<string>();
      const rows = got.flatMap((g) => g.items.map((x: any) => fonRow(x, s.run_at))).filter((x) => x.mng_no && x.sido && x.gu && !seen.has(x.mng_no) && seen.add(x.mng_no));
      for (let i = 0; i < rows.length; i += 1000) { const { error } = await db.from("boit_factory").upsert(rows.slice(i, i + 1000), { onConflict: "mng_no" }); if (error) throw new Error("db:" + error.message); }
      s.next_pg += pgs.length;
      await db.from("boit_fac_sync").upsert({ ...s });
    }
    if (s.next_pg > s.pages) {
      const [sd, g] = rkey.split("|"); const sl = sd === "전남광주통합특별시" ? ["전남광주통합특별시", "광주광역시", "전라남도"] : [sd];
      await db.from("boit_factory").delete().eq("src", "fon").in("sido", sl).ilike("gu", `${g}%`).lt("seen_at", s.run_at); // 없어진 공장
      await db.from("boit_factory").delete().in("src", ["kicox2025", "asan"]).in("sido", sl).ilike("gu", `${g}%`); // 같은 자료의 옛 판(파일)
      const { count } = await db.from("boit_factory").select("id", { count: "exact", head: true }).eq("src", "fon").in("sido", sl).ilike("gu", `${g}%`);
      await db.from("boit_fac_sync").upsert({ ...s, done: true, synced_at: s.run_at, total: count || 0 });
      return { done: true, pct: 100 };
    }
    await db.from("boit_fac_sync").upsert({ ...s });
    return { done: false, pct: Math.min(99, Math.round((s.next_pg - 1) / Math.max(1, s.pages) * 100)) };
  } finally { fonBusy.delete(rkey); }
}

// 2026-12-05 대표: 특수건물(연면적 3천㎡ 이상)은 처음부터 표시 — 그 시·군·구 건축물대장(boit_bld, 연면적 2천㎡↑ 필지)과 공장 주소(도로명 또는 지번)를 맞춰 area_tot 기록
const jibunKey = (a: unknown) => { const m = String(a || "").match(/(\S+(?:동|리|가))\s+(산\s?)?(\d+(?:-\d+)?)(?:번지)?(?:\s|$|,)/); return m ? norm(m[1] + (m[2] ? "산" : "") + m[3]) : ""; };
async function facArea(sido: string, gu: string, rkey: string) {
  const rg = await bldRegion(sido, gu); if (!rg) return;
  const sggs = rg.map((x) => x.sgg);
  const by = new Map<string, number>();
  for (let i = 0; i < 40; i++) {
    const { data } = await db.from("boit_bld").select("addr,road,area").in("sgg", sggs).order("lot").range(i * 1000, i * 1000 + 999);
    for (const b of data || []) { const a = Number(b.area) || 0; for (const k of [roadKey(b.road), jibunKey(b.addr)]) if (k && a > (by.get(k) || 0)) by.set(k, a); }
    if ((data || []).length < 1000) break;
  }
  const [sd, g] = rkey.split("|"); const sl = sd === "전남광주통합특별시" ? ["전남광주통합특별시", "광주광역시", "전라남도"] : [sd];
  const ups: any[] = [];
  for (let i = 0; i < 60; i++) {
    const { data } = await db.from("boit_factory").select("id,addr").eq("src", "fon").in("sido", sl).ilike("gu", `${g}%`).order("id").range(i * 1000, i * 1000 + 999);
    for (const f of data || []) { const a = by.get(roadKey(f.addr)) || by.get(jibunKey(f.addr)) || 0; ups.push({ id: f.id, area_tot: a >= 2000 ? Math.round(a * 100) / 100 : 0, area_note: a >= 2000 ? "건축물대장 필지 연면적 합계" : "연면적 2천㎡ 미만 또는 주소 불일치", area_at: new Date().toISOString() }); }
    if ((data || []).length < 1000) break;
  }
  for (let i = 0; i < ups.length; i += 500) await db.rpc("boit_fac_area", { r: ups.slice(i, i + 500) });
}

// 공장 지역: 건축물대장 받기(특수건물과 같은 boit_bld) → 다 받으면 면적 맞춤 1번
async function facAreaStep(sido: string, gu: string, rkey: string, end: number): Promise<{ done: boolean; pct: number }> {
  const { data: st } = await db.from("boit_fac_sync").select("bld_at,synced_at").eq("rkey", rkey).maybeSingle();
  if (st?.bld_at && st.synced_at && new Date(st.bld_at) >= new Date(st.synced_at)) return { done: true, pct: 100 };
  const rg = await bldRegion(sido, gu).catch(() => null); if (!rg) return { done: true, pct: 100 };
  const r = await bldRun(rg.map((x) => x.sgg), Math.max(1000, end - Date.now()));
  if (r.err === "hub_limit") return { done: true, pct: 100 }; // 오늘 건축물대장 한도 — 면적 없이 보여 줌
  if (!r.done) return { done: false, pct: r.pct };
  await facArea(sido, gu, rkey);
  await db.from("boit_fac_sync").update({ bld_at: new Date().toISOString() }).eq("rkey", rkey);
  return { done: true, pct: 100 };
}
function fonKey(sido: string, gu: string) {
  const g = nsp(gu).replace(/\s+/g, " ");
  const names = sido === "전남광주통합특별시" ? ["전남광주통합특별시", "전라남도", "광주광역시"] : [sido];
  return { rkey: sido + "|" + g, adres: names.map((n) => n + " " + g) };
}

// ---------- 전국 등록공장 넣기 (2026-12-05, 관리자 전용) ----------
// 한국산업단지공단_전국등록공장현황_등록공장현황자료_20251231(공공데이터포털 15105482, 218,450행 — 시·도 불명 2,255행 제외)을 GitHub data 브랜치 가공본에서 받아 boit_factory에 넣음
// 이 자료는 회사명·단지명·생산품·주소뿐(종업원 수·전화·면적 없음)
const FAC_URL = "https://raw.githubusercontent.com/daonpartners/boit/e4da9ad378e7f52a38e6ad2fb2fb7c77fc8993de/factory_kicox_20251231.tsv.gz";
let facLines: string[] | null = null;
async function facLoad(b: Record<string, any>, uid: string) {
  const { data: adm } = await db.from("boit_admin").select("user_id").eq("user_id", uid).maybeSingle();
  if (!adm) return json({ error: "forbidden" }, 403);
  if (!facLines) { const r = await fetch(FAC_URL); if (!r.ok || !r.body) return json({ error: "src", status: r.status }); facLines = (await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text()).split("\n").filter(Boolean); }
  const start = Math.max(0, parseInt(b.start) || 0), n = Math.min(30000, parseInt(b.n) || 20000);
  const rows = facLines.slice(start, start + n).map((l) => { const [no, nm, cx, pr, ad, sd, g] = l.split("\t"); return { src: "kicox2025", src_no: Number(no), name: nm, complex: cx || null, product: pr || null, addr: ad, sido: sd, gu: g, base_date: "2025-12-31" }; });
  for (let i = 0; i < rows.length; i += 2000) { const { error } = await db.from("boit_factory").upsert(rows.slice(i, i + 2000), { onConflict: "src,src_no" }); if (error) return json({ error: "db", message: error.message, at: start + i }); }
  return json({ ok: true, next: start + rows.length, total: facLines.length, done: start + rows.length >= facLines.length });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  // 2026-12-02: 다온지사 지사페이지(grow.ai.kr/daon/branch) 사업자개척에서도 조회 — 헤더 x-daon-code(접속코드)
  const daonCode = (req.headers.get("x-daon-code") || "").trim();
  let user: { id: string } | null = null;
  if (daonCode) user = await daonUser(daonCode);
  else { const { data: u } = await db.auth.getUser(jwt); user = u?.user || null; }
  if (!user) return json({ error: "login_required", message: daonCode ? "지사페이지에 다시 로그인하세요." : "보잇에 다시 로그인하세요." }, 401);
  if (!KEY) return json({ error: "not_configured", message: "공공데이터 인증키가 아직 설정되지 않았습니다." });
  let b: Record<string, any> = {};
  try { b = await req.json(); } catch (_) { /* 빈 요청 */ }

  // 2026-12-02: 개척 가게 휴·폐업 확인 — 국세청_사업자등록정보 진위확인 및 상태조회 서비스(공공데이터포털 15081808, 같은 인증키로 활용신청 필요)
  if (b.action === "bizstatus") {
    const nos = [...new Set((Array.isArray(b.b_no) ? b.b_no : []).map((x: unknown) => String(x).replace(/\D/g, "")).filter((x: string) => x.length === 10))].slice(0, 100);
    if (!nos.length) return json({ error: "need_bno", message: "사업자번호 10자리를 넣어 주세요." }, 400);
    const left = await useOne(user.id);
    if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });
    try {
      const r = await fetch("https://api.odcloud.kr/api/nts-businessman/v1/status?" + new URLSearchParams({ serviceKey: KEY, returnType: "JSON" }), {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ b_no: nos }) });
      const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch (_) { /* 오류 응답 */ }
      if (!r.ok || !j || !Array.isArray(j.data)) {
        const notReg = r.status === 401 || /registered|등록되지 않은 인증키|SERVICE_KEY/i.test(t);
        return json({ error: "upstream", message: notReg ? "국세청 사업자 상태조회 사용 신청이 아직 안 되어 있습니다. 공공데이터포털에서 '국세청_사업자등록정보 진위확인 및 상태조회 서비스'를 활용신청해 주세요." : "국세청 조회에 실패했습니다. 잠시 후 다시 시도하세요.", status: r.status });
      }
      const rows = j.data.map((x: any) => ({ b_no: String(x.b_no || "").replace(/\D/g, ""), stt: String(x.b_stt || "").trim() || (/등록되지/.test(String(x.tax_type || "")) ? "국세청 미등록 번호" : ""), tax: x.b_stt ? String(x.tax_type || "").trim() : "", end: String(x.end_dt || "").trim() }));
      return json({ ok: true, rows, left });
    } catch (_) { return json({ error: "upstream", message: "국세청에 연결하지 못했습니다. 잠시 후 다시 시도하세요." }); }
  }

  // 2026-12-05: 인허가 자료 이어 받기 (하루 조회 횟수에 세지 않음). 화면이 licPending일 때 다 받을 때까지 부름
  if (b.action === "licsync") {
    const sido = SIDO.includes(b.sido) ? b.sido : "", gu = clean(b.gu, 20);
    if (!sido || !gu) return json({ error: "need_gu", message: "시·도와 시·군·구가 필요합니다." }, 400);
    try {
      const opn = await licOpnCd(sido, gu); if (!opn) return json({ ok: true, done: true, pct: 100 });
      const kinds = (Array.isArray(b.kinds) ? b.kinds : ["rest", "cafe", "lodg", "tour", "rural", "oil", "wh", "muse"]).filter((k: string) => LIC[k]);
      const st = await Promise.all(kinds.map((k: string) => licStep(k, opn).catch(() => ({ done: true, pct: 100 }))));
      return json({ ok: true, done: st.every((x) => x.done), pct: Math.round(st.reduce((a, x) => a + x.pct, 0) / (st.length || 1)) });
    } catch (_) { return json({ error: "upstream", message: "인허가 자료를 받지 못했습니다. 잠시 후 다시 조회하세요." }); }
  }
  // 2026-12-05: 놀이시설 목록 이어 받기 · 특수건물 후보 건축물대장 이어 받기 (하루 조회 횟수에 세지 않음)
  if (b.action === "pfcsync") {
    const cds = b.place === "ALL" || !PLACE[b.place] ? Object.keys(PLACE) : [b.place];
    const r = await pfcRun(cds, 90e3); return json({ ok: true, done: !r.pending, pct: r.pct });
  }
  if (b.action === "spbsync") {
    const sido = SIDO.includes(b.sido) ? b.sido : "", gu = clean(b.gu, 20);
    if (!sido || !gu) return json({ error: "need_gu", message: "시·도와 시·군·구가 필요합니다." }, 400);
    const rg = await bldRegion(sido, gu).catch(() => null); if (!rg) return json({ error: "no_region", message: "지역을 찾지 못했습니다." });
    const r = await bldRun(rg.map((x) => x.sgg), 100e3);
    if (r.err === "hub_limit") return json({ error: "upstream", message: "건축물대장 공공데이터 오늘 사용량을 다 썼습니다. 내일 이어서 받습니다." });
    if (r.err && !r.done) return json({ ok: true, done: false, pct: r.pct, warn: r.err });
    return json({ ok: true, done: r.done, pct: r.pct });
  }
  if (b.action === "pfc") return await pfc(b, user.id);
  if (b.action === "elev") return await elev(b, user.id);
  if (b.action === "diag") return await diag(b, user.id);
  if (b.action === "factory") return await factory(b, user.id);
  if (b.action === "facload") return await facLoad(b, user.id);
  if (b.action === "facsync") {
    const sido = SIDO.includes(b.sido) ? b.sido : "", gu = clean(b.gu, 20);
    if (!sido || !gu) return json({ error: "need_gu", message: "시·도와 시·군·구가 필요합니다." }, 400);
    const fk = fonKey(sido, gu);
    try { const r = await fonStep(fk.rkey, fk.adres, Date.now() + 90e3); if (!r.done) return json({ ok: true, done: false, pct: Math.round(r.pct / 2) });
      const a = await facAreaStep(sido, gu, fk.rkey, Date.now() + 90e3); return json({ ok: true, done: a.done, pct: a.done ? 100 : 50 + Math.round(a.pct / 2) }); }
    catch (e) { const m = String((e as Error).message || e); return json({ error: "upstream", message: m === "fon_limit" ? "공장등록정보 API 오늘 사용량을 다 썼습니다. 내일 이어서 받습니다." : m === "fon_not_registered" ? "공장등록정보 API 승인이 아직 반영되지 않았습니다." : "공장등록정보를 받지 못했습니다: " + m }); }
  }
  if (b.action === "bldg") return await bldg(b, user.id);
  if (b.action === "spb") return await spb(b, user.id);
  if (b.action === "accom") return await accom(b, user.id);
  if (b.action === "accomsync") return await accom(b, user.id, true);
  if (b.action !== "ndms") return json({ error: "bad_action" }, 400);
  const sido = SIDO.includes(b.sido) ? b.sido : "";
  const gu = clean(b.gu, 20), road = clean(b.road, 30);
  if (!sido) return json({ error: "need_sido", message: "시·도를 고르세요." }, 400);
  // 2026-12-05: renew = 갱신가입대상(renewFacilInfo, 마지막 보험 만기가 지났는데 갱신 기록 없음) · new = 신규가입대상(newFacilInfo, 새 인허가)
  //   경로 확인: 행안부 재난배상책임보험 API 관리시스템(insapi.ndms.go.kr) 화면이 쓰는 이름과 같음 (insrInfo·closeBizStatus와 같은 묶음)
  const mode = ["lapse", "renew", "new", "long"].includes(b.mode) ? b.mode : "expire";
  // 2026-12-05 대표 요청: long = 장기계약 점검 — 지금 유효한 계약 중 계약기간 1년 초과(장기)이고 가입 후 age년 이상 지난 곳(오래된 장기 → 바꿔드릴 개척 대상)
  const age = [1, 3, 5, 10].includes(Number(b.age)) ? Number(b.age) : 3;
  const page = Math.min(Math.max(parseInt(b.page) || 1, 1), 500);
  const days = [30, 60, 90, 180, 365].includes(Number(b.days)) ? Number(b.days) : 60;
  const PER = PER_OK.includes(Number(b.per)) ? Number(b.per) : 30;

  const left = await useOne(user.id);
  if (left < 0) return json({ error: "day_limit", message: `오늘 조회 ${DAY_LIMIT}회를 모두 썼습니다. 내일 다시 조회하세요.` });

  const sortAll = true; // 2026-12-02: 만기 임박 = 만기일 가까운 순, 미가입 = 음식점·숙박 먼저 (원본은 시설번호순이라 주유소가 앞에 몰림)
  const q = new URLSearchParams({ page: sortAll ? "1" : String(page), perPage: String(sortAll ? SORT_MAX : PER), type: "json" });
  // 2026-12-05 대표 지시: 도·시만 넣어도 그 지역 전체가 나와야 함 (주소 표기 '경기도/경기' 차이로 빠지지 않게)
  //  · 시·군·구 있음 → 법정동코드(cond[stdg_cd::LIKE], 포함 검색) + 받은 뒤 코드 앞자리 또는 주소의 시·군·구 이름으로 다시 거름
  //  · 시·도만 → 정식 이름·줄임말('충청남도'·'충남') 두 번 받아 합치고, 주소가 그 시·도로 시작하는 것만 남김
  const pre = gu ? await regionCodes(sido, gu) : null;
  const gName = norm(gu).replace(/(특별자치시|특별시|광역시|시|군|구)$/, "");
  const sv = SIDO_ALIAS[sido] || [sido];
  const conds: { stdg?: string; addr?: string }[] = pre ? pre.map((c) => ({ stdg: c, addr: road || "" }))
    : gu ? [{ addr: [gu, road].filter(Boolean).join(" ") }]
    : sv.map((v) => ({ addr: [v, road].filter(Boolean).join(" ") }));
  const keepRow = (x: any) => {
    const ad = norm(String(x.bplc_addr || ""));
    if (pre) return x.stdg_cd ? pre.some((c) => String(x.stdg_cd).startsWith(c)) : ad.includes(gName);
    if (!gu) return sv.some((v) => ad.startsWith(norm(v)));
    return sv.some((v) => ad.startsWith(norm(v))) && ad.includes(gName); // 지역코드를 못 찾았을 때: 시·군·구 이름으로 받고 시·도로 거름
  };
  if (TPBIZ.has(b.tpbiz)) q.set("cond[tpbiz_se_cd::EQ]", b.tpbiz);
  let path = mode === "renew" ? "/renewFacilInfo" : mode === "new" ? "/newFacilInfo" : "/insrInfo";
  if (mode === "expire") {
    const now = new Date();
    q.set("cond[insrnc_end_ymd::GTE]", ymd(now));
    q.set("cond[insrnc_end_ymd::LTE]", ymd(new Date(now.getTime() + days * 86400e3)));
  } else if (mode === "long") {
    q.set("cond[insrnc_end_ymd::GTE]", ymd(new Date()));
  } else if (mode === "lapse") {
    path = "/closeBizStatus"; // 2026-12-02 확인: 음식점·숙박은 사업자번호가 없어 영업상태가 비어 있음 → 상태로 거르지 않고 폐업·휴업만 뺌
  }
  q.set("serviceKey", KEY);
  try {
    const get = async () => { const r = await fetch(BASE + path + "?" + q.toString()); const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch (_) { /* XML 오류 응답 */ } return { r, j }; };
    // 지역코드마다(강원·전북은 새·옛 코드 2개) 받아 합침
    const one = async (cd: { stdg?: string; addr?: string }) => {
      if (cd.stdg) q.set("cond[stdg_cd::LIKE]", cd.stdg); else q.delete("cond[stdg_cd::LIKE]");
      if (cd.addr) q.set("cond[bplc_addr::LIKE]", cd.addr); else q.delete("cond[bplc_addr::LIKE]");
      q.set("page", sortAll ? "1" : String(page)); q.set("perPage", String(sortAll ? SORT_MAX : PER));
      let { r, j } = await get(); let sorted = sortAll;
      if (sortAll && (!r.ok || !j || !Array.isArray(j.data))) { // 한 번에 많이 받기를 거부하면 정렬 없이 30개씩
        q.set("page", String(page)); q.set("perPage", String(PER)); sorted = false; ({ r, j } = await get());
      }
      if (!r.ok || !j || !Array.isArray(j.data)) return { r, j: null as any, sorted };
      if (sorted) { // 1,000곳이 넘으면 다음 묶음도 받아 함께 정렬 (최대 5,000곳)
        for (let pg = 2; pg <= 5 && j.data.length < (j.matchCount ?? 0); pg++) {
          q.set("page", String(pg)); const n = await get();
          if (!n.r.ok || !n.j || !Array.isArray(n.j.data) || !n.j.data.length) break;
          j.data = j.data.concat(n.j.data);
        }
      }
      return { r, j, sorted };
    };
    const parts = [];
    for (const cd of conds) parts.push(await one(cd));
    const okp = parts.filter((x) => x.j);
    if (!okp.length) return json({ error: "upstream", message: "공공데이터포털 응답이 올바르지 않습니다. 잠시 후 다시 조회하세요.", status: parts[0]?.r?.status });
    const sorted = okp.every((x) => x.sorted);
    const j: any = { data: okp.flatMap((x) => x.j.data), matchCount: okp.reduce((a, x) => a + (x.j.matchCount ?? 0), 0) };
    // LIKE는 '포함' 검색이라 다른 지역이 섞일 수 있음 → 다시 거르고, 두 번 받은 경우 같은 시설은 하나로
    { const n0 = j.data.length, seen = new Set<string>();
      j.data = j.data.filter((x: any) => { if (!keepRow(x)) return false; const k = [x.bldg_nm, x.bplc_addr, x.insrnc_end_ymd, x.tpbiz_se_cd].join("|"); if (seen.has(k)) return false; seen.add(k); return true; });
      j.matchCount = Math.max(j.data.length, j.matchCount - (n0 - j.data.length)); }
    let rows = j.data.map((x: any) => ({
      sn: String(x.bldg_sn || "").trim(), name: String(x.bldg_nm || "").trim(), addr: String(x.bplc_addr || "").trim(), brno: String(x.brno || "").replace(/\D/g, ""),
      biz: String(x.tpbiz_se_nm || "").trim(), st: x.biz_stts ? String(x.biz_stts) : "", tp: String(x.tpbiz_se_cd || ""), start: String(x.insrnc_bgng_ymd || "").trim(), end: String(x.insrnc_end_ymd || "").trim(),
    }));
    let total = j.matchCount ?? 0, capped = false;
    // 2026-12-06 대표 요청: 신규 대상의 현재 재난배상 가입 기록 확인 — 같은 지역 insrInfo(가입시설물보험정보)를 받아 시설번호(bldg_sn) 또는 상호+도로명주소로 맞춤
    let insChk: boolean | null = null;
    if (mode === "new" && rows.length) {
      const keepPath = path; path = "/insrInfo"; q.delete("cond[insrnc_end_ymd::GTE]"); q.delete("cond[insrnc_end_ymd::LTE]");
      const ip = []; for (const cd of conds) ip.push(await one(cd)); path = keepPath;
      const ok = ip.filter((x) => x.j); insChk = ok.length === ip.length;
      const bySn = new Map<string, any>(), byNm = new Map<string, any>();
      const later = (m: Map<string, any>, k: string, v: any) => { if (!k) return; const o = m.get(k); if (!o || String(v.insrnc_end_ymd || "") > String(o.insrnc_end_ymd || "")) m.set(k, v); };
      for (const v of ok.flatMap((x) => x.j.data)) { if (!keepRow(v)) continue; later(bySn, String(v.bldg_sn || "").trim(), v); const rk = roadKey(v.bplc_addr); if (rk) later(byNm, nmKey(v.bldg_nm) + "|" + rk, v); }
      const today = ymd(new Date());
      for (const x of rows) {
        const rk = roadKey(x.addr); const v = bySn.get(x.sn) || (rk ? byNm.get(nmKey(x.name) + "|" + rk) : null);
        if (v) { x.insS = String(v.insrnc_bgng_ymd || "").trim(); x.insE = String(v.insrnc_end_ymd || "").trim(); x.ins = x.insE >= today ? "가입" : "만료"; }
        else if (insChk) x.ins = "기록 없음";
      }
    }
    if (mode === "long") { // 계약기간(일) > 366 이고 시작일이 age년 이상 지난 곳
      const cut = String(+ymd(new Date()).slice(0, 4) - age) + ymd(new Date()).slice(4);
      const days = (a: string, z: string) => (/^\d{8}$/.test(a) && /^\d{8}$/.test(z)) ? (Date.UTC(+z.slice(0, 4), +z.slice(4, 6) - 1, +z.slice(6)) - Date.UTC(+a.slice(0, 4), +a.slice(4, 6) - 1, +a.slice(6))) / 86400e3 : 0;
      const n0 = rows.length; rows = rows.filter((x: any) => days(x.start, x.end) > 366 && x.start <= cut); total -= n0 - rows.length;
    }
    if (mode === "lapse") { const n0 = rows.length; rows = rows.filter((x: any) => !/폐업|휴업/.test(x.st)); total -= n0 - rows.length; }
    // 2026-12-05 대표 지시: 휴·폐업 확인 — 쪽을 나누기 전에 목록 전체를 국세청에 조회해서 폐업은 빼고, 휴업은 선택(bsf)에 따라 뺌
    //   bsf: all = 휴업 포함 · nohyu = 휴업 빼기 · open = 국세청 '계속사업자'만 (사업자번호 없는 곳도 빠짐)
    const bsf = ["nohyu", "open"].includes(b.bsf) ? b.bsf : "all";
    let bsOk: boolean | null = null;
    const nos = [...new Set(rows.map((x: any) => x.brno).filter((n: string) => n.length === 10))] as string[];
    if (nos.length) {
      const st = await ntsMany(nos);
      bsOk = !!st;
      if (st) rows = rows.map((x: any) => ({ ...x, bs: st[x.brno] || "" }));
    }
    // 사업자번호 없는 음식점·숙박·민박은 인허가 영업상태로 확인
    const lic = await licMatch(rows, sido, gu);
    const bsSum = { open: 0, hyu: 0, closed: 0, none: 0, licTried: lic.tried, licMatched: lic.matched };
    for (const x of rows) { const v = String(x.bs || ""); if (/폐업/.test(v)) bsSum.closed++; else if (/휴업/.test(v)) bsSum.hyu++; else if (/계속|영업/.test(v)) bsSum.open++; else bsSum.none++; }
    const n1 = rows.length;
    rows = rows.filter((x: any) => { const v = String(x.bs || ""); if (/폐업/.test(v)) return false; if (bsf === "nohyu" && /휴업/.test(v)) return false; if (bsf === "open" && !/계속|영업/.test(v)) return false; return true; });
    const closed = bsSum.closed;
    if (sorted) {
      const pri = (c: string) => ({ "05": 0, "06": 1, "14": 1, "21": 1 } as Record<string, number>)[c] ?? 5;
      if (mode === "expire") rows.sort((a: any, b: any) => (a.end || "99999999").localeCompare(b.end || "99999999") || a.name.localeCompare(b.name, "ko"));
      else if (mode === "renew") { // 2026-12-05: 공공데이터에 2025년 이후 시작 계약이 반영되지 않아(아산 확인: 0건) 대부분 실제로는 매년 갱신 중 → 마지막 만기일의 월·일 = 매년 갱신일로 보고 다음 갱신 예상일이 가까운 순
        const t = ymd(new Date()); const nx = (e: string) => { if (!/^\d{8}$/.test(e)) return "99999999"; const md = e.slice(4); let d = t.slice(0, 4) + md; if (d < t) d = String(+t.slice(0, 4) + 1) + md; return d; };
        for (const x of rows) x.next = nx(x.end || "");
        rows.sort((a: any, b: any) => a.next.localeCompare(b.next) || a.name.localeCompare(b.name, "ko"));
      }
      else if (mode === "long") rows.sort((a: any, b: any) => (a.start || "99999999").localeCompare(b.start || "99999999") || a.name.localeCompare(b.name, "ko")); // 오래 가입한 순
      else if (mode === "new") rows.sort((a: any, b: any) => (b.licYmd || "").localeCompare(a.licYmd || "") || pri(a.tp) - pri(b.tp) || a.name.localeCompare(b.name, "ko")); // 2026-12-06: 인허가일 최근 순(진짜 새 가게 먼저)
      else rows.sort((a: any, b: any) => pri(a.tp) - pri(b.tp) || a.biz.localeCompare(b.biz, "ko") || a.name.localeCompare(b.name, "ko"));
      capped = total > n1; total = rows.length;
      rows = rows.slice((page - 1) * PER, page * PER);
    } else total = Math.max(rows.length, total - (n1 - rows.length));
    // 2026-12-05 대표: 개척은 사장님 휴대폰이 최우선 → ① 구청 인허가 신고 전화가 휴대폰(01x)이면 그 번호 ② 카카오 지도 등록 번호 ③ 구청 신고 일반전화
    const isMob = (t: string) => /^01[016789]/.test(String(t || "").replace(/\D/g, ""));
    if (KAKAO) {
      const need = rows.map((x: any, i: number) => isMob(x.licTel) ? -1 : i).filter((i: number) => i >= 0);
      for (let i = 0; i < need.length; i += 10) await Promise.all(need.slice(i, i + 10).map(async (k: number) => { rows[k].kTel = await phoneOf(rows[k].name, rows[k].addr); }));
    }
    rows = rows.map((x: any) => { const t = isMob(x.licTel) ? [x.licTel, "구청(휴대폰)"] : x.kTel ? [x.kTel, "카카오"] : x.licTel ? [x.licTel, "구청"] : ["", ""]; const { kTel, ...r } = x; return { ...r, tel: t[0], telSrc: t[1] }; });
    await overlap(rows, (x: any) => x.name, (x: any) => x.addr, sido, "ndms");
    return json({ ok: true, mode, rows, total, capped, page, per: PER, left, tel: !!KAKAO, bsOk, closed, bsSum, bsf, insChk, age, licOk: lic.ok, licMsg: lic.msg, licPending: lic.pending, licPct: lic.pct, rgn: pre ? pre.join("·") : "" });
  } catch (_) {
    return json({ error: "upstream", message: "공공데이터포털에 연결하지 못했습니다. 잠시 후 다시 조회하세요." });
  }
});
