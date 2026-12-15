// 믹스패널 연결 (Opus 작성). 이벤트 이름·속성은 01_기획/EVENTS.md 기준.
// 설치: npm i mixpanel-browser && npm i -D @types/mixpanel-browser
// 환경변수: VITE_MIXPANEL_TOKEN (Vercel 프로젝트 설정에 추가)
import mixpanel from 'mixpanel-browser';

export type 이벤트 =
  | '시작 화면 보기' | '친구 찾기 시작 누름' | '19세 확인 응답' | '사주 정보 입력 완료' | '19세 미만 차단'
  | '별자리 MBTI 입력 완료' | '내 카드 보기' | '공유 팝업 열기' | '공유 채널 선택' | '공유 링크 방문'
  | '내 합 확인 시작' | '합 결과 보기' | '겹친 장르 팝업 보기' | '신청서 열기' | '공유하고 친구 찾기 누름' | '이어서 하기' | '이어서 하기 안 함' | '신청서 미리보기' | '신청서 고치기' | '신청서 생성' | '신청서 공유 완료' | '메일 알림 선택' | '내 카드 다시 보기' | '인용 문구 복사' | '랜덤 연결 제안 보기' | '랜덤 연결 수락' | '아이디 확인하러 나감'
  | '아이디 붙여넣기' | '랜덤 연결 신청 완료' | '개인정보 내용 보기'
  | '관심사 입력 완료' | '집중 연결 선택' | '약관 보기';

type 값 = string | number | boolean;
// 개인정보가 담길 수 있는 속성 이름은 보내지 않음
const 금지 = /생년|생일|시간|이메일|메일|아이디|handle|email|birth|phone|전화/i;

let 켜짐 = false;
let 멈춤 = false;

export function initAnalytics() {
  const token = import.meta.env.VITE_MIXPANEL_TOKEN as string | undefined;
  if (!token || 켜짐) return;
  mixpanel.init(token, { track_pageview: false, persistence: 'localStorage', ip: false });
  켜짐 = true;
  // 모든 이벤트에 붙는 공통 속성 (개인정보 없음)
  const q = new URLSearchParams(location.search);
  mixpanel.register({
    '유입': location.pathname.startsWith('/c/') ? '공유링크' : (q.get('utm_source') ? '광고·외부링크' : '직접'),
    '유입 매체': q.get('utm_source') ?? '없음',
    '기기': /Mobi|Android|iPhone/i.test(navigator.userAgent) ? '모바일' : '데스크톱',
    '앱 버전': import.meta.env.VITE_APP_VERSION ?? 'dev',
  });
}

/** 카드가 나온 뒤 한 번: 이후 이벤트에 결과 요약을 붙여 퍼널을 일간·MBTI별로 쪼개 볼 수 있게 */
export function setResultProps(p: { 일간: string; MBTI입력: boolean; 관심사수: number }) {
  if (!켜짐 || 멈춤) return;
  mixpanel.register({ '일간': p.일간, 'MBTI 입력': p.MBTI입력 ? '예' : '아니요', '관심사 수': p.관심사수 });
}

/** 19세 미만으로 판정되면 호출: 이후 아무것도 보내지 않음 */
export function stopAnalytics() {
  멈춤 = true;
  if (켜짐) mixpanel.opt_out_tracking();
}

export function track(name: 이벤트, props: Record<string, 값> = {}) {
  if (!켜짐 || 멈춤) return;
  const safe = Object.fromEntries(Object.entries(props).filter(([k]) => !금지.test(k)));
  mixpanel.track(name, safe);
}

export function scoreBand(score: number): string {
  return `${Math.min(90, Math.floor(score / 10) * 10)}대`;
}
