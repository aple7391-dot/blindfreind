import { useState } from 'react';
import { makeShareCard } from './lib/shareCard';
import { calculateSaju } from './saju';
import type { BirthInput, SajuChart } from './saju/types';

type Platform = 'x' | 'instagram';
const mbtis = ['ISTJ','ISFJ','INFJ','INTJ','ISTP','ISFP','INFP','INTP','ESTP','ESFP','ENFP','ENTP','ESTJ','ESFJ','ENFJ','ENTJ'];
const topics = ['음악','영화·드라마','게임','애니·웹툰','여행','책','맛집','일상'];
const nameByStem: Record<string,string> = { 갑:'큰 나무', 을:'풀잎', 병:'한여름 태양', 정:'밤길 촛불', 무:'넓은 산', 기:'기름진 들판', 경:'단단한 쇠', 신:'반짝이는 보석', 임:'넓은 바다', 계:'봄비' };
const oneLineByStem: Record<string,string> = { 갑:'곧고 씩씩한 편이에요', 을:'부드럽게 스며드는 편이에요', 병:'한여름 태양처럼 환한 편이에요', 정:'은은하게 따뜻한 편이에요', 무:'듬직하고 든든한 편이에요', 기:'다정하게 챙기는 편이에요', 경:'단단하고 의리 있는 편이에요', 신:'섬세하게 빛나는 편이에요', 임:'넓게 품어주는 편이에요', 계:'차분하고 촉촉한 편이에요' };
function validHandle(v: string) { return /^[A-Za-z0-9._]{1,30}$/.test(v.trim().replace(/^@/, '')); }
function App() {
  const sharedId = location.pathname.match(/^\/c\/([^/]+)/)?.[1];
  const shared = sharedId ? JSON.parse(localStorage.getItem(`blindfriend:${sharedId}`) || 'null') as { platform: Platform; handle: string; mbti: string; topics: string[]; chart?: SajuChart } | null : null;
  const [ageSheet, setAgeSheet] = useState(false);
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [platform, setPlatform] = useState<Platform>('x');
  const [handles, setHandles] = useState({ x: '', instagram: '' });
  const [birth, setBirth] = useState({ year:'', month:'', day:'', calendar:'solar' as 'solar'|'lunar', leapMonth:false, hour:'' });
  const [mbti, setMbti] = useState('');
  const [pickedTopics, setPickedTopics] = useState<string[]>([]);
  const [chart, setChart] = useState<SajuChart|null>(null);
  const [shareId, setShareId] = useState('');
  const [visitResult, setVisitResult] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isVisit = Boolean(sharedId);
  const title = isVisit ? '나랑은 합 몇 점일까?' : '나랑 잘맞는 친구를 찾아보세요';
  const updateHandle = (key: Platform, value: string) => setHandles((old) => ({ ...old, [key]: value }));
  const toggleTopic = (topic: string) => setPickedTopics((old) => old.includes(topic) ? old.filter((x) => x !== topic) : old.length < 5 ? [...old, topic] : old);

  async function createCard() {
    setError('');
    if (!validHandle(handles[platform])) return setError(`${platform === 'x' ? 'X' : '인스타그램'} 아이디를 확인해 주세요.`);
    const haveBirth = birth.year && birth.month && birth.day;
    if (haveBirth) {
      const input: BirthInput = { year:+birth.year, month:+birth.month, day:+birth.day, calendar:birth.calendar, leapMonth:birth.leapMonth, hour:birth.hour === '' ? null : +birth.hour };
      try { setChart(calculateSaju(input)); } catch (e) { return setError(e instanceof Error ? e.message : '생일을 확인해 주세요.'); }
      const date = new Date(+birth.year, +birth.month - 1, +birth.day);
      const years = new Date().getFullYear() - date.getFullYear() - (new Date() < new Date(date.getFullYear() + 19, date.getMonth(), date.getDate()) ? 1 : 0);
      if (years < 19) return setError('만 19세 이상만 이용할 수 있어요.');
    }
    const id = crypto.randomUUID().slice(0, 12);
    const data = { platform, handle:handles[platform].trim().replace(/^@/,''), mbti, topics:pickedTopics, chart: haveBirth ? calculateSaju({year:+birth.year,month:+birth.month,day:+birth.day,calendar:birth.calendar,leapMonth:birth.leapMonth,hour:birth.hour === '' ? null : +birth.hour}) : undefined };
    localStorage.setItem(`blindfriend:${id}`, JSON.stringify(data));
    history.pushState({}, '', `/c/${id}`); setShareId(id); setStep(3);
  }
  async function share() {
    if (!shareId) return;
    const url = `${location.origin}/c/${shareId}`;
    const text = '나와 맞는 트친을 찾고 싶어!\n나랑 합 몇 점인지 확인해봐';
    try {
      const file = chart ? await makeShareCard(chart, nameByStem[chart.dayMaster] || '나만의 캐릭터') : null;
      if (file && navigator.share && navigator.canShare?.({ files:[file] })) await navigator.share({ files:[file], text, url });
      else location.href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    } catch (e) { if (!(e instanceof Error && e.name === 'AbortError')) location.href = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`; }
  }
  const submitVisitor = () => {
    if (!validHandle(handles[platform])) return setError('아이디를 확인해 주세요.');
    setError('궁합 규칙을 리서치로 확정한 뒤 점수를 계산할 수 있어요. 현재 리서치 문서가 준비 중입니다.');
    setVisitResult(true);
  };
  return <main className="app-shell">
    <header className="topbar"><a className="brand" href="/">블라인드 친구 만들기 <span>✦</span></a><span className="top-note">가볍게 이어지는 새로운 인연</span></header>
    <div className={`layout${!isVisit ? ' single' : ''}`}>
      {(isVisit || !started) && <section className="hero">
        <p className="eyebrow">A LITTLE CONNECTION</p><h1>{isVisit ? <>{shared?.handle ? `@${shared.handle} 님이` : '친구가'}<br/><em>트친을 찾고 있어요</em></> : <>나랑 잘맞는<br/><em>친구를 찾아보세요</em></>}</h1>
        <p className="hero-copy">{isVisit ? title : '관심사와 취향을 나누고, 대화를 시작해 보세요.'}</p>
        <Buddies/>
        {!isVisit && <button className="primary" onClick={() => setAgeSheet(true)}>친구 찾기 시작 <span>↗</span></button>}
        {!isVisit && <p className="tiny">생일과 MBTI는 선택이에요 · 생년월일은 공개되지 않아요</p>}
      </section>}
      {(isVisit || started) && <section className="flow-card">
        {isVisit ? <>
          <p className="step-label">내 정보 입력</p><h2>{visitResult ? '확인했어요' : '나도 친구를 찾아볼까요?'}</h2>
          <PlatformPicker platform={platform} setPlatform={setPlatform}/><label className="field-label">{platform === 'x' ? 'X 아이디' : '인스타그램 아이디'}<input placeholder="아이디" value={handles[platform]} onChange={(e) => updateHandle(platform,e.target.value)}/></label>
          <label className="field-label">MBTI <select value={mbti} onChange={(e) => setMbti(e.target.value)}><option value="">선택 안 함</option>{mbtis.map((m)=><option key={m}>{m}</option>)}</select></label>
          <TopicPicker picked={pickedTopics} toggle={toggleTopic}/>
          {error && <p className="notice">{error}</p>}
          {!visitResult ? <button className="primary full" onClick={submitVisitor}>합 확인하기 <span>↗</span></button> : <a className="secondary full" href={shared?.platform === 'instagram' ? `https://instagram.com/${shared.handle}` : `https://x.com/${shared?.handle}`} target="_blank" rel="noreferrer">친구에게 말 걸기 ↗</a>}
          <button className="text-button" onClick={() => { history.pushState({},'','/'); location.reload(); }}>나도 카드 만들기</button>
        </> : step === 0 ? <>
          <button className="back-button" onClick={() => setStarted(false)} aria-label="처음으로">‹</button><p className="step-label">STEP 1 · SNS</p><h2>어디서 만날까요?</h2><p className="section-copy">아이디를 입력해 주세요. 하나 이상 필요해요.</p>
          <PlatformPicker platform={platform} setPlatform={setPlatform}/><label className="field-label">{platform === 'x' ? 'X 아이디' : '인스타그램 아이디'}<input placeholder={platform === 'x' ? '@your_id' : 'your_id'} value={handles[platform]} onChange={(e) => updateHandle(platform,e.target.value)}/></label>
          <button className="link-button" onClick={() => setPlatform(platform === 'x' ? 'instagram' : 'x')}>+ 다른 플랫폼도 추가하기</button>
          {Object.entries(handles).filter(([,v])=>v).map(([k,v])=><p className="added" key={k}>{k === 'x' ? 'X' : 'Instagram'} · @{v}</p>)}
          {error && <p className="error">{error}</p>}<button className="primary full" onClick={() => { if (Object.values(handles).some(validHandle)) {setError('');setStep(1);} else setError('아이디를 하나 이상 입력해 주세요.'); }}>다음 <span>→</span></button>
        </> : step === 1 ? <>
          <p className="step-label">STEP 2 · 취향</p><h2>나를 조금 알려주세요</h2><p className="section-copy">생일과 MBTI는 선택이에요. 건너뛰어도 괜찮아요.</p>
          <div className="birth-row"><label className="field-label">생년<input inputMode="numeric" placeholder="1998" value={birth.year} onChange={(e)=>setBirth({...birth,year:e.target.value})}/></label><label className="field-label">월<input inputMode="numeric" placeholder="월" value={birth.month} onChange={(e)=>setBirth({...birth,month:e.target.value})}/></label><label className="field-label">일<input inputMode="numeric" placeholder="일" value={birth.day} onChange={(e)=>setBirth({...birth,day:e.target.value})}/></label></div>
          <div className="switch-row"><button className={birth.calendar==='solar'?'selected':''} onClick={()=>setBirth({...birth,calendar:'solar'})}>양력</button><button className={birth.calendar==='lunar'?'selected':''} onClick={()=>setBirth({...birth,calendar:'lunar'})}>음력</button></div>
          <label className="field-label">MBTI <select value={mbti} onChange={(e)=>setMbti(e.target.value)}><option value="">선택 안 함</option>{mbtis.map((m)=><option key={m}>{m}</option>)}</select></label><TopicPicker picked={pickedTopics} toggle={toggleTopic}/>
          {error && <p className="error">{error}</p>}<div className="button-row"><button className="secondary" onClick={()=>{setBirth({...birth,year:'',month:'',day:''});setStep(2)}}>건너뛰기</button><button className="primary" onClick={()=>setStep(2)}>다음 <span>→</span></button></div>
        </> : step === 2 ? <>
          <p className="step-label">마지막 확인</p><h2>카드를 만들게요</h2><p className="section-copy">만 19세 이상이며 이용 안내를 확인했어요.</p><p className="privacy-note">아이디는 입력한 플랫폼의 친구 찾기에 사용돼요. 생일을 입력하면 만 19세 여부를 확인하며 생일 자체는 공유 페이지에 표시하지 않아요.</p>
          {error && <p className="error">{error}</p>}<div className="button-row"><button className="secondary" onClick={()=>setStep(1)}>이전</button><button className="primary" disabled={busy} onClick={()=>{setBusy(true);void createCard().finally(()=>setBusy(false))}}>{busy?'만드는 중…':'카드 만들기'} <span>✦</span></button></div>
        </> : <>
          <p className="step-label">내 공유 카드</p><h2>친구를 초대해 보세요</h2><div className="preview-card"><span>BLINDFRIEND · {platform.toUpperCase()}</span><strong>@{handles[platform].replace(/^@/,'')}</strong><p>{chart ? oneLineByStem[chart.dayMaster] : '나랑 잘맞는 친구를 찾고 있어요'}</p><small>{chart ? '생일을 넣으면 더 정확해요' : '관심사와 취향으로 이어져요'}</small></div>
          <button className="primary full" onClick={()=>void share()}>X에 공유하고 친구 찾기 <span>↗</span></button><button className="secondary full" onClick={()=>navigator.clipboard?.writeText(`${location.origin}/c/${shareId}`)}>링크 복사</button>
        </>}
      </section>}
    </div>
    <footer><span>블라인드 친구 만들기</span><span>가볍게 이어지는 대화 메이트</span></footer>
    {ageSheet && <div className="sheet-backdrop" onClick={()=>setAgeSheet(false)}><section className="age-sheet" onClick={(e)=>e.stopPropagation()}><div className="sheet-handle"/><p className="step-label">이용 확인</p><h2>만 19세 이상인가요?</h2><p className="section-copy">안전한 친구 연결을 위해 확인이 필요해요.</p><button className="primary full" onClick={()=>{setAgeSheet(false);setStep(0);setStarted(true)}}>네, 만 19세 이상이에요</button><button className="text-button" onClick={()=>setAgeSheet(false)}>돌아가기</button></section></div>}
  </main>;
}
const buddies = [
  { size:62, color:'#FF6B4A', left:4, top:26, eye:12, pupil:7, eyeTop:20, eyeL:15, eyeR:35, delay:0 },
  { size:48, color:'#FFC93C', left:86, top:2, eye:10, pupil:5, eyeTop:15, eyeL:12, eyeR:27, delay:.3 },
  { size:70, color:'#4C7DFF', left:144, top:40, eye:14, pupil:8, eyeTop:22, eyeL:17, eyeR:39, delay:.6 },
  { size:46, color:'#34C77B', left:236, top:10, eye:9, pupil:5, eyeTop:15, eyeL:11, eyeR:26, delay:.9 },
  { size:40, color:'#C3C8D2', left:280, top:64, eye:8, pupil:4, eyeTop:13, eyeL:10, eyeR:22, delay:1.2 },
];
function Buddies() {
  return <div className="buddies" aria-hidden="true">{buddies.map((b) =>
    <span key={b.color} className="buddy" style={{ width:b.size, height:b.size, background:b.color, left:b.left, top:b.top, animationDelay:`${b.delay}s` }}>
      {[b.eyeL, b.eyeR].map((x) => <span key={x} className="buddy-eye" style={{ width:b.eye, height:b.eye, top:b.eyeTop, left:x }}><span style={{ width:b.pupil, height:b.pupil }}/></span>)}
    </span>)}</div>;
}
function PlatformPicker({platform,setPlatform}:{platform:Platform;setPlatform:(p:Platform)=>void}) { return <div className="platform-tabs"><button className={platform==='x'?'active':''} onClick={()=>setPlatform('x')}>𝕏 X</button><button className={platform==='instagram'?'active':''} onClick={()=>setPlatform('instagram')}>◎ Instagram</button></div>; }
function TopicPicker({picked,toggle}:{picked:string[];toggle:(v:string)=>void}) { return <><p className="field-title">관심 주제 <small>선택 {picked.length}/5</small></p><div className="chips">{topics.map((t)=><button key={t} className={`chip ${picked.includes(t)?'chosen':''}`} onClick={()=>toggle(t)}>{t}</button>)}</div></>; }
export default App;
