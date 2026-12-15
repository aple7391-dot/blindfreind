import React, { useEffect, useMemo, useState } from 'react';
import { initAnalytics, scoreBand, setResultProps, stopAnalytics, track } from './lib/analytics';
import { Lunar, Solar } from 'lunar-javascript';
import { makeShareCard } from './lib/shareCard';
import { CHARACTER_NAMES as characterNames, CLASH as stemClash, HANJA as stemHanja, HARMONY as combine, STEM_NAMES as stemNames, buildSharePost, matchLines, mbtiBestPair, yongElement } from './lib/sharePost.mjs';
import { backendConfigured, supabase } from './lib/supabase';
import { calculateSaju } from './saju';
import type { BirthInput, Element, SajuChart } from './saju/types';
import { translateTree, tr, type Language } from './lib/i18n';
import openers from './content/openers.json';

type Platform = 'x' | 'instagram';
type Stage = 'landing' | 'birth' | 'profile' | 'interests' | 'loading' | 'card' | 'after-share' | 'connect' | 'underage' | 'visit' | 'visit-birth' | 'visit-result';
const mbtis=['ISTJ','ISFJ','INFJ','INTJ','ISTP','ISFP','INFP','INTP','ESTP','ESFP','ENFP','ENTP','ESTJ','ESFJ','ENFJ','ENTJ'];
const RELATIONS=['친구','덕질 메이트','연애상담 메이트','랜덤 인맥','새벽 수다','같이 갈 사람'];

const stems=['갑','을','병','정','무','기','경','신','임','계'];
const branches=['자','축','인','묘','진','사','오','미','신','유','술','해'];
const branchHanja:Record<string,string>={자:'子',축:'丑',인:'寅',묘:'卯',진:'辰',사:'巳',오:'午',미:'未',신:'申',유:'酉',술:'戌',해:'亥'};
const stemElements:Record<string,Element>={갑:'목',을:'목',병:'화',정:'화',무:'토',기:'토',경:'금',신:'금',임:'수',계:'수'};
const branchElements:Record<string,Element>={인:'목',묘:'목',사:'화',오:'화',진:'토',술:'토',축:'토',미:'토',신:'금',유:'금',해:'수',자:'수'};
const colors:Record<Element,string>={목:'#34C77B',화:'#FF6B4A',토:'#FFC93C',금:'#C3C8D2',수:'#4C7DFF'};

const elementOrder:Element[]=['목','화','토','금','수'];
const zodiacNames=['염소자리','물병자리','물고기자리','양자리','황소자리','쌍둥이자리','게자리','사자자리','처녀자리','천칭자리','전갈자리','사수자리'];
const zodiacEnds=[19,18,20,19,20,21,22,22,22,23,22,21];
const triads=[['신','자','진'],['해','묘','미'],['인','오','술'],['사','유','축']];
const sixPairs:Record<string,string>={자:'축',축:'자',인:'해',해:'인',묘:'술',술:'묘',진:'유',유:'진',사:'신',신:'사',오:'미',미:'오'};
const branchClash:Record<string,string>={자:'오',오:'자',축:'미',미:'축',인:'신',신:'인',묘:'유',유:'묘',진:'술',술:'진',사:'해',해:'사'};
const generating:Record<Element,Element>={목:'수',화:'목',토:'화',금:'토',수:'금'};
const generatedBy:Record<Element,Element>={목:'화',화:'토',토:'금',금:'수',수:'목'};
const controlling:Record<Element,Element>={목:'토',화:'금',토:'수',금:'목',수:'화'};
const controlBy:Record<Element,Element>={목:'금',화:'수',토:'목',금:'화',수:'토'};
const stemElement=(s:string)=>stemElements[s]||'토';
const stemBranches=(pillar:string)=>[...pillar];
const genderWord=(gender:string)=>gender==='여성'?'남자':gender==='남성'?'여자':'';

function solarBirth(b:BirthInput){return b.calendar==='lunar'?Lunar.fromYmdHms(b.year,b.leapMonth? -b.month:b.month,b.day,b.hour??12,0,0).getSolar():Solar.fromYmdHms(b.year,b.month,b.day,b.hour??12,0,0).getLunar().getSolar();}
function zodiacFromSolar(m:number,d:number){return zodiacNames[(m-1+(d>zodiacEnds[m-1]?1:0))%12];}
function zodiacFor(b:BirthInput){const s=solarBirth(b);return zodiacFromSolar(s.getMonth(),s.getDay());}
function adult(b:BirthInput){const s=solarBirth(b),now=new Date();let years=now.getFullYear()-s.getYear();if(now.getMonth()+1<s.getMonth()||(now.getMonth()+1===s.getMonth()&&now.getDate()<s.getDay()))years--;return years>=19;}
export function titlePillar(p:string,language:Language='ko'){const [s,b]=stemBranches(p);return language==='ko'?`${stemNames[s]||s}${b||''}`:`${tr(stemNames[s]||s,language)} ${branchHanja[b]||b||''}`;}
function useElement(chart:SajuChart):Element{
  const day=stemElement(chart.dayMaster),monthBranch=[...chart.pillars.month][1]||'';const season=branchElements[monthBranch]||day;
  const supporting=[day,generating[day]];const strong=supporting.includes(season)||chart.elements[day]>=3;
  if(!strong)return generating[day];
  const candidates=[generatedBy[day],controlling[day],controlBy[day]];
  return candidates.sort((a,b)=>chart.elements[a]-chart.elements[b])[0]||generating[day];
}
function fourReadings(chart:SajuChart,gender:string,language:Language='ko'){
  const dayStem=chart.dayMaster,dayBranch=[...chart.pillars.day][1]||'묘',other=combine[dayStem]||'기';
  const partnerGender=genderWord(gender);const genderText=partnerGender?`${partnerGender} ${stemNames[other]}`:`${stemNames[other]} 친구`;
  const line1={text:`${genderText}와 서로 채워주는 흐름일지도요.`,evidence:`${stemNames[dayStem]}·${stemNames[other]} 천간합 (${stemHanja[dayStem]}${stemHanja[other]}合)`,element:stemElement(other)};
  const yong=useElement(chart),yongStems=stems.filter(s=>stemElement(s)===yong);
  const line2={text:`${yong} 기운을 가진 ${yongStems.map(s=>stemNames[s]).join('·')} 친구가 힘이 될 수 있어요.`,evidence:`참고로 본 필요한 기운 ${yong} · 오행 참고`,element:yong};
  const triad=triads.find(group=>group.includes(dayBranch));const pair=sixPairs[dayBranch];
  let line3;if(triad){const others=triad.filter(x=>x!==dayBranch);line3={text:`일지가 ${others.join('·')}인 사람과 말이 잘 통할 수 있어요.`,evidence:`${[...triad].sort((a,b)=>branches.indexOf(a)-branches.indexOf(b)).join('')} 삼합 (${branchHanja[dayBranch]} 기준)`,element:branchElements[others[0]]||'목'};}else{line3={text:`일지가 ${pair||'해'}인 사람과 편안한 리듬을 나눌 수 있어요.`,evidence:`${dayBranch}${pair||'해'} 육합`,element:branchElements[pair||'해']||'수'};}
  let line4;if(stemClash[dayStem]){const clash=stemClash[dayStem];line4={text:`${stemNames[clash]}와는 생각이 부딪힐 때가 있을 수 있어요.`,evidence:`${stemNames[dayStem]}·${stemNames[clash]} 천간충 (${stemHanja[dayStem]}${stemHanja[clash]}沖)`,element:stemElement(clash),negative:true};}else{const clash=branchClash[dayBranch]||'유';line4={text:`일지가 ${clash}인 사람과는 속도를 맞추는 데 시간이 걸릴 수 있어요.`,evidence:`${dayBranch}${clash} 지지충 (${branchHanja[dayBranch]}${branchHanja[clash]}沖)`,element:branchElements[clash]||'금',negative:true};}
  if(language!=='ko'){
    const stemLabel=(stem:string)=>tr(stemNames[stem]||stem,language), elementLabel=(element:Element)=>tr(element,language);
    const result=[...([line1,line2,line3,line4])];
    result[0]={...line1,text:language==='en'?`${partnerGender?`${partnerGender} `:''}${stemLabel(other)} energy may complement yours.`:`${partnerGender?`${partnerGender}の`:''}${stemLabel(other)}の人とは、お互いを補い合えそうです。`,evidence:language==='en'?`Stem harmony · ${stemHanja[dayStem]}${stemHanja[other]}合`:`天干の相性 · ${stemHanja[dayStem]}${stemHanja[other]}合`};
    result[1]={...line2,text:language==='en'?`Friends with ${elementLabel(yong)} energy may be a source of support.`:`${elementLabel(yong)}の気を持つ人が支えになりそうです。`,evidence:language==='en'?`Helpful element · ${elementLabel(yong)} balance`:`助けとなる五行 · ${elementLabel(yong)}`};
    result[2]={...line3,text:language==='en'?`People whose day branch is ${triad?triad.filter(x=>x!==dayBranch).map(x=>branchHanja[x]).join(' or '):branchHanja[pair||'해']} may feel easy to talk to.`:`日支が${triad?triad.filter(x=>x!==dayBranch).map(x=>branchHanja[x]).join('・'):branchHanja[pair||'해']}の人とは、話しやすいかもしれません。`,evidence:language==='en'?`Branch harmony · ${triad?'three-branch harmony':'six harmony'}`:`地支の調和 · ${triad?'三合':'六合'}`};
    result[3]={...line4,text:language==='en'?`It may take time to find a rhythm with people whose chart has a clashing sign.`:`相手の命式に冲がある場合、ペースを合わせるのに時間がかかるかもしれません。`,evidence:language==='en'?`Potential friction · ${line4.evidence.match(/\((.*?)\)/)?.[1]||'branch clash'}`:`気をつけたい相性 · ${line4.evidence.match(/\((.*?)\)/)?.[1]||'冲'}`};
    return result;
  }
  return [line1,line2,line3,line4];
}
/** 합 점수 (우리 설계값 · 명리 문헌에 정해진 공식은 없어요)
 *  공개 배점 사례(사주첩·명리원·운세캐스트)를 참고해 일간과 일지를 함께 보고, 오행은 두 사람 원국 전체로 양방향 보완을 봐요.
 *  사주 = 62 + 일간(합 +18 · 상생 +10 · 같은 오행 +4 · 상극 −6 · 충 −12) + 일지(육합 +12 · 같은 삼합 +10 · 충 −16), 40~99
 *  오행 = 64 + 상대 원국에 내 필요한 기운 있음 +13(2개 이상 +4) + 내 원국에 상대 필요한 기운 있음 +13(2개 이상 +4)
 *  MBTI = 68 + 같은 글자 수 × 7 (미입력 70)
 *  합계 = 사주 45% + 오행 30% + MBTI 25% */
export function compatScore(pa:SajuChart,pb:SajuChart,ma:string,mb:string){
  const a=pa.dayMaster,b=pb.dayMaster,ea=stemElement(a),eb=stemElement(b);
  const stem=combine[b]===a?'합':stemClash[b]===a?'충':ea===eb?'같음':(generating[ea]===eb||generating[eb]===ea)?'상생':'상극';
  const ja=[...pa.pillars.day][1]||'',jb=[...pb.pillars.day][1]||'';
  const branch=sixPairs[ja]===jb?'육합':branchClash[ja]===jb?'충':(ja!==jb&&triads.some(t=>t.includes(ja)&&t.includes(jb)))?'삼합':'';
  const g={합:18,상생:10,같음:4,상극:-6,충:-12}[stem],j={육합:12,삼합:10,충:-16,'':0}[branch];
  const saju=Math.max(40,Math.min(99,62+g+j));
  const needA=useElement(pa),needB=useElement(pb),hasA=pb.elements[needA]||0,hasB=pa.elements[needB]||0;
  const element=64+(hasA?13:0)+(hasA>=2?4:0)+(hasB?13:0)+(hasB>=2?4:0);
  const common=ma&&mb?[...ma].filter((letter)=>mb.includes(letter)).length:null;
  const best=common!==null&&mbtiBestPair(ma,mb);
  const mbti=common===null?70:best?96:68+common*7;
  return {total:Math.round(saju*.45+element*.30+mbti*.25),saju,element,mbti,stem,branch,needA,needB,hasA,hasB,common,best};
}
function getMatchSummary(profile:SharedProfile,visitor:SajuChart,profileMbti:string,visitorMbti:string,language:Language){
  const c=compatScore(profile.chart,visitor,profileMbti,visitorMbti);
  const stemText={합:'두 사람의 일간이 전통적으로 \'합\'이라 부르는 짝이에요',상생:'두 일간이 서로 북돋는 흐름이에요',같음:'두 일간이 같은 기운이라 결이 비슷해요',상극:'두 일간이 달라서 새로운 자극이 될 수 있어요',충:'두 일간이 부딪히는 짝이라 맞춰 갈 점이 있어요'}[c.stem];
  const branchText={육합:' · 일지도 육합이라 일상 리듬이 잘 맞는 편이에요',삼합:' · 일지가 같은 삼합 묶음이에요',충:' · 일지가 충이라 생활 리듬은 맞춰 가야 해요','':''}[c.branch];
  const both=c.hasA&&c.hasB,one=c.hasA||c.hasB;
  const ko=[`${stemText}${branchText}`,
    both?`서로에게 부족한 기운(${c.needA}·${c.needB})을 채워 줄 수 있어요`:c.hasA?`공유한 친구에게 필요한 ${c.needA} 기운이 나한테 있어요`:c.hasB?`나한테 필요한 ${c.needB} 기운이 공유한 친구에게 있어요`:'서로 다른 기운이라 채워 주는 사이는 아니에요',
    c.common===null?'MBTI를 넣지 않아 기본 점수로 봤어요':c.best?'MBTI 궁합표에서 서로 잘 맞는 짝이에요':c.common>=3?'MBTI 선호가 여러 부분에서 비슷해요':'MBTI 성향이 달라서 서로 보완될 수 있어요'];
  const reasons=language==='en'?[
    c.stem==='합'?'Your day stems form a traditional harmony pair.':c.stem==='충'?'Your day stems clash, so there is something to tune.':'Your day stems sit in a balanced relation.',
    one?'One of you has the element the other needs.':'Your elements do not fill each other\'s gaps.',
    c.common===null?'MBTI was skipped, so this is a neutral baseline.':c.best?'A classic MBTI match.':c.common>=3?'You share several MBTI preferences.':'Your MBTI preferences can complement each other.',
  ]:language==='ja'?[
    c.stem==='합'?'二人の日干は伝統的な干合の関係です。':c.stem==='충'?'日干がぶつかる組み合わせです。':'日干の気がほどよい関係です。',
    one?'どちらかが相手に必要な五行を持っています。':'五行の補い合いは少なめです。',
    c.common===null?'MBTIは未入力のため基準点です。':c.best?'MBTIの相性表でよく合うペアです。':c.common>=3?'MBTIの好みがいくつか共通しています。':'異なるMBTIが補い合いそうです。',
  ]:ko;
  return {total:c.total,items:[{label:language==='en'?'Saju':language==='ja'?'四柱':'사주',score:c.saju,reason:reasons[0]},{label:language==='en'?'Elements':language==='ja'?'五行':'오행',score:c.element,reason:reasons[1]},{label:'MBTI',score:c.mbti,reason:reasons[2]}]};
}
function safeProfile(id:string){try{return JSON.parse(localStorage.getItem(`blindfriend:${id}`)||'null') as SharedProfile|null}catch{return null}}
function profileFromLink(id:string){try{const value=new URLSearchParams(location.search).get('profile');if(!value)return null;const profile=JSON.parse(value) as SharedProfile;return profile?.chart?.pillars?.day?{...profile,shareId:id}:null}catch{return null}}
type SharedProfile={zodiac:string;gender:string;mbti:string;interests?:string[];relations?:string[];title?:string;chart:SajuChart;birth?:BirthInput;shareId:string};

const TAGS=['페스티벌','트친','애니','다꾸','개발자','파란딱지','디자이너','아이돌','게임','러닝','독서','여행'];
const AUTO_TAGS=['그림러','보드게임'];
const mbtiNames:Record<string,string>={ISTJ:'현실주의자',ISFJ:'수호자',INFJ:'옹호자',INTJ:'전략가',ISTP:'만능 재주꾼',ISFP:'모험가',INFP:'중재자',INTP:'논리술사',ESTP:'사업가',ESFP:'연예인',ENFP:'활동가',ENTP:'변론가',ESTJ:'경영자',ESFJ:'집정관',ENFJ:'선도자',ENTJ:'통솔자'};
const elementWord:Record<Element,string>={목:'나무',화:'불',토:'흙',금:'쇠',수:'물'};
type Doc='terms'|'privacy'|'policy';
/** 문의·개인정보 보호책임자 연락처. 바꾸려면 이 한 줄만 */
const CONTACT_EMAIL='aple7391@gmail.com';
const DOCS:Record<Doc,{title:string;note?:string;items:[string,string][]}>= {
  terms:{title:'이용약관',note:`시행일 ${__DEPLOY_DATE__}`,items:[
    ['제1조 목적','이 약관은 블라인드 친구 만들기 개인 운영자(이하 "운영자")가 제공하는 블라인드 친구 만들기(이하 "서비스")의 이용 조건과 절차를 정해요.'],
    ['제2조 이용 자격','만 19세 이상만 이용할 수 있어요. 생년월일로 확인하며, 사실과 다르게 입력하면 이용이 제한될 수 있어요.'],
    ['제3조 서비스 내용','생년월일·MBTI·별자리로 보는 재미용 궁합 풀이, 공유 링크의 궁합 점수 표시, 신청한 사람끼리의 랜덤 연결(메일로 SNS 아이디 전달)을 제공해요. 풀이 결과는 참고용이며 사실이나 미래를 보장하지 않아요.'],
    ['제4조 이용자의 의무','다른 사람의 SNS 아이디를 등록하거나, 연결된 상대를 괴롭히거나, 영리·광고·불법 목적으로 이용하면 안 돼요.'],
    ['제5조 연결과 책임','운영자는 서로 신청한 사람의 아이디를 전달할 뿐 대화에 관여하지 않아요. 연결 뒤 이용자 사이의 일은 각자 책임이에요. 문제가 생기면 신고해 주세요.'],
    ['제6조 이용 제한','약관을 어기면 사전 안내 없이 연결이 해제되거나 이용이 제한될 수 있어요.'],
    ['제7조 서비스 변경·중단','운영상 필요하면 서비스를 바꾸거나 중단할 수 있으며, 미리 화면에 알려요.'],
    ['제8조 문의',CONTACT_EMAIL]]},
  privacy:{title:'개인정보 수집·이용 동의',items:[
    ['수집 항목','랜덤 연결을 신청할 때만 저장: 결과 정보(일간·오행·별자리·MBTI·성별), 관심 장르, SNS 아이디(X 또는 인스타그램), 이메일. 생년월일과 태어난 시간은 저장하지 않아요.'],
    ['이용 목적','사주·MBTI·별자리 궁합 계산, 공유 링크의 합 점수 표시, 알림 메일 발송'],
    ['보관 기간','신청 후 90일이 지나면 자동으로 파기해요. 메일의 삭제 링크로 언제든 바로 지울 수 있어요.'],
    ['공개 범위','공유 링크를 연 사람에게는 일간 캐릭터, MBTI, 별자리만 보여요. SNS 아이디는 서로 연결을 신청한 상대에게만 메일로 보내요. 생년월일과 이메일은 공개하지 않아요.'],
    ['처리 위탁','데이터 보관 Supabase, 메일 발송 Resend, 웹 호스팅 Vercel, 이용 분석 Mixpanel (모두 미국 소재)'],
    ['동의 거부','동의하지 않을 수 있어요. 다만 필수 항목에 동의하지 않으면 매칭과 알림을 받을 수 없어요.']]},
  policy:{title:'개인정보 처리방침',note:`시행일 ${__DEPLOY_DATE__}`,items:[
    ['1. 처리하는 개인정보','사주·MBTI·별자리 풀이에 쓰는 생년월일, 태어난 시간, 성별, MBTI, 관심사는 이용자의 기기 안에서만 계산하고 서버에 저장하지 않아요. 내 카드를 다시 보거나 쓰던 내용을 이어서 쓸 수 있도록 입력값을 이 기기(브라우저 저장소와 쿠키, 30일)에만 기억하며, 카드 화면의 “이 기기에서 지우기”로 바로 지울 수 있어요. 공유 링크에는 결과(일간·오행·별자리·MBTI)만 담겨요. 랜덤 연결을 신청할 때만 결과 정보, 관심사, SNS 아이디(X 또는 인스타그램), 이메일을 저장해요. 자동 수집: 접속 기록, 기기·브라우저 정보, 이용 기록(분석 도구)'],
    ['2. 처리 목적','궁합 계산과 카드 생성, 공유 링크 표시, 랜덤 연결과 알림 메일 발송, 부정 이용 방지, 서비스 개선 통계'],
    ['3. 보유 기간','랜덤 연결 신청 정보는 신청 후 90일이 지나면 파기해요. 메일의 삭제 링크로 언제든 바로 지울 수 있어요. 법령에 따라 보관해야 하는 정보는 그 기간만 보관해요.'],
    ['4. 제3자 제공','제3자에게 제공하지 않아요. 단, 서로 연결을 신청한 상대에게만 SNS 아이디를 메일로 전달해요.'],
    ['5. 처리 위탁·국외 이전','데이터 보관 Supabase Inc., 메일 발송 Resend Inc., 웹 호스팅 Vercel Inc., 이용 분석 Mixpanel Inc.에 맡겨요. 모두 미국에 서버가 있어 국외로 이전돼요. 이전 항목: 랜덤 연결 신청 정보(결과 정보·관심 장르·SNS 아이디·이메일)와 이용 기록. 이전 시점: 신청·이용할 때 네트워크로 전송. 보유 기간: 3번과 같아요.'],
    ['6. 이용자의 권리',`열람·정정·삭제·처리 정지를 요청할 수 있어요. 메일의 삭제 링크 또는 ${CONTACT_EMAIL}로 요청하세요.`],
    ['7. 만 14세 미만','만 19세 미만은 이용할 수 없으므로 만 14세 미만 아동의 개인정보를 처리하지 않아요. 확인되면 바로 파기해요.'],
    ['8. 안전성 확보 조치','전송 구간을 암호화하고 접근 권한을 최소화해요.'],
    ['9. 개인정보 보호책임자',`운영자(개인) · ${CONTACT_EMAIL}`]]},
};

function Orb({color,size=72,bounce,ask}:{color:string;size?:number;bounce?:number;ask?:boolean}){
  if(ask)return <span className="orb ask" style={{width:size,height:size,fontSize:size*.38}}>?</span>;
  return <span className={bounce===undefined?'orb':'orb bounce'} style={{width:size,height:size,background:color,boxShadow:`0 0 0 ${Math.max(2,Math.round(size/18))}px #fff, 0 6px 14px rgba(25,31,40,.12)`,animationDelay:bounce!==undefined?`${bounce}s`:undefined}} aria-hidden="true"><i style={{top:size*.32,left:size*.24,width:size*.2,height:size*.2}}><b style={{width:size*.11,height:size*.11}}/></i><i style={{top:size*.32,left:size*.56,width:size*.2,height:size*.2}}><b style={{width:size*.11,height:size*.11}}/></i></span>;
}
function Screen({top,children,bottom,tint}:{top?:React.ReactNode;children:React.ReactNode;bottom?:React.ReactNode;tint?:boolean}){
  return <div className={tint?'screen tint':'screen'}>{top??<header className="topbar"><a className="brand" href="/">블라인드 친구 만들기</a></header>}<div className="screen-body">{children}</div>{bottom&&<div className="screen-bottom">{bottom}</div>}</div>;
}
function StepTop({step,onBack}:{step:number;onBack:()=>void}){
  return <><header className="topbar"><button className="icon-btn" aria-label="뒤로" onClick={onBack}>‹</button><span className="step-count">{step} / 3</span></header><div className="progress">{[1,2,3].map(i=><span key={i} className={i<=step?'on':''}/>)}</div></>;
}
function Title({t,sub}:{t:React.ReactNode;sub?:React.ReactNode}){return <div className="title"><h1>{t}</h1>{sub&&<p>{sub}</p>}</div>;}
function Field({label,children,flex}:{label:string;children:React.ReactNode;flex?:number}){return <div className="field" style={flex?{flex}:undefined}><span className="field-label">{label}</span>{children}</div>;}
function Toggle({a,b,value,onChange,label}:{a:[string,string];b:[string,string];value:string;onChange:(v:string)=>void;label:string}){
  return <div className="toggle" role="group" aria-label={label}>{[a,b].map(([v,t])=><button type="button" key={v} className={value===v?'on':''} aria-pressed={value===v} onClick={()=>onChange(value===v&&label==='성별'?'':v)}>{t}</button>)}</div>;
}
function Select({value,onChange,children,label}:{value:string;onChange:(v:string)=>void;children:React.ReactNode;label:string}){return <div className="select"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{children}</select></div>;}
function Info({label,value,sub}:{label:string;value:string;sub:string}){return <div className="info"><span>{label}</span><b>{value}</b><small>{sub}</small></div>;}
function OhaengBar({counts}:{counts:Record<Element,number>}){
  return <div className="oh-bar"><div className="oh-track">{elementOrder.filter(e=>counts[e]).map(e=><span key={e} style={{flex:counts[e],background:colors[e]}}/>)}</div><div className="oh-legend">{elementOrder.map(e=><span key={e}><i style={{background:colors[e]}}/>{e} {counts[e]}</span>)}</div></div>;
}
function DocScreen({doc,onClose,onAgree}:{doc:Doc;onClose:()=>void;onAgree?:()=>void}){
  const d=DOCS[doc];
  return <div className="overlay doc"><Screen top={<header className="topbar"><strong className="doc-title">{d.title}</strong><button className="icon-btn" aria-label="닫기" onClick={onClose}>×</button></header>} bottom={onAgree?<button className="btn primary" onClick={onAgree}>동의하고 닫기</button>:undefined}>{d.note&&<p className="doc-note">{d.note}</p>}{d.items.map(([h,p])=><section key={h} className="doc-sec"><h3>{h}</h3><p>{p}</p></section>)}</Screen></div>;
}
function formatBirth(raw:string){const d=raw.replace(/\D/g,'').slice(0,8);return [d.slice(0,4),d.slice(4,6),d.slice(6,8)].filter(Boolean).join('. ');}
function parseBirth(text:string){const d=text.replace(/\D/g,'');return d.length===8?{year:d.slice(0,4),month:String(+d.slice(4,6)),day:String(+d.slice(6,8))}:null;}
function birthState(text:string){const d=text.replace(/\D/g,'');if(d.length<8)return 'short';const y=+d.slice(0,4),m=+d.slice(4,6),day=+d.slice(6,8),dt=new Date(Date.UTC(y,m-1,day));return y>=1900&&y<=new Date().getFullYear()&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===day?'ok':'bad';}
function BirthField({value,onChange,onDone}:{value:string;onChange:(v:string)=>void;onDone?:()=>void}){
  const st=birthState(value);
  return <><input className={st==='bad'?'input invalid':'input'} type="text" inputMode="numeric" pattern="[0-9. ]*" autoComplete="bday" enterKeyHint="done" aria-label="생년월일" aria-invalid={st==='bad'} placeholder="1999. 02. 20" value={value}
    onFocus={e=>{const el=e.currentTarget;window.setTimeout(()=>el.scrollIntoView({block:'center',behavior:'smooth'}),300);}}
    onChange={e=>{const raw=e.target.value;let digits=raw.replace(/\D/g,'');const prev=value.replace(/\D/g,'');if(raw.length<value.length&&digits===prev)digits=digits.slice(0,-1);const next=formatBirth(digits);onChange(next);if(digits.length===8&&birthState(next)==='ok'){e.currentTarget.blur();onDone?.();}}}
    onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}}}/>
    {st==='bad'&&<span className="field-error">날짜를 확인해 주세요</span>}</>;
}
function hourOptions(){return <><option value="">몰라요</option>{Array.from({length:48},(_,i)=>{const h=String(Math.floor(i/2)).padStart(2,'0'),m=i%2?'30':'00';return <option value={`${h}:${m}`} key={i}>{h}시 {m}분</option>;})}</>;}
function handleFrom(text:string){const t=text.trim();const m=t.match(/(?:x\.com|twitter\.com|instagram\.com)\/([A-Za-z0-9._]{1,30})/);return (m?m[1]:t).replace(/^@/,'').replace(/[^A-Za-z0-9._]/g,'').slice(0,30);}
/** 점수 문구 규칙 (새 합 점수 분포: 무작위 6,000쌍 기준 54~95, 중앙값 77)
 *  83점 이상 → 놓치면 후회해요! (상위 약 16%)
 *  78~82점  → 환상의 짝꿍 찾았다 (약 33%)
 *  70~77점  → 나쁘지 않은 친구 발견 (약 37%)
 *  69점 이하 → 꼭 연락해야 할까요? (약 14%) */
export function scoreTier(n:number){return n>=83?'놓치면 후회해요!':n>=78?'환상의 짝꿍 찾았다':n>=70?'나쁘지 않은 친구 발견':'꼭 연락해야 할까요?';}
type Preview={kind:'x'|'instagram';file:File;src:string;text:string;url:string};
const ME_KEY='blindfriend:me';
type SavedMe={profileId:string;birth:BirthInput;chart:SajuChart;gender:string;mbti:string;zodiac:string;interests:string[];savedAt:number};
function loadMe():SavedMe|null{try{const d=JSON.parse(localStorage.getItem(ME_KEY)||'null');return d?.profileId&&d?.chart?d:null;}catch{return null;}}
/** 입력 중인 진행 상황: 인앱 브라우저를 닫았다 다시 열어도 이어서 하도록 localStorage와 쿠키(30일) 둘 다에 남긴다.
 *  쿠키에는 메일 주소를 넣지 않는다. 사주 결과는 생년월일로 다시 계산한다. */
const PROG_KEY='blindfriend:progress',PROG_COOKIE='bf_p',PROG_DAYS=30;
const RESUMABLE:Stage[]=['birth','profile','interests','card','connect'];
type Progress={at:number;stage:Stage;birthText:string;calendar:'solar'|'lunar';hour:string;gender:string;mbti:string;interests:string[];customTags:string[];detail:string;birth:BirthInput|null;profileId:string;platform:Platform;handle:string;relations:string[];title:string;leaving?:boolean;visitId?:string;visitBirthText?:string;visitCalendar?:'solar'|'lunar';visitMbti?:string;visitTags?:string[]};
function readCookie(n:string){const m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));try{return m?decodeURIComponent(m[1]):null}catch{return null}}
function loadProgress():Progress|null{
  for(const raw of [(()=>{try{return localStorage.getItem(PROG_KEY)}catch{return null}})(),readCookie(PROG_COOKIE)]){
    try{const d=raw?JSON.parse(raw) as Progress:null;if(d&&d.stage&&Date.now()-d.at<PROG_DAYS*864e5)return d;}catch{/* broken */}
  }
  return null;
}
function saveProgress(d:Progress){
  try{localStorage.setItem(PROG_KEY,JSON.stringify(d));}catch{/* private mode */}
  try{let v=encodeURIComponent(JSON.stringify(d));if(v.length>3800)v=encodeURIComponent(JSON.stringify({...d,detail:'',customTags:[],visitTags:[]}));
    if(v.length<=3800)document.cookie=`${PROG_COOKIE}=${v}; Max-Age=${PROG_DAYS*86400}; Path=/; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;}catch{/* cookies off */}
}
function clearProgress(){try{localStorage.removeItem(PROG_KEY);}catch{/* ignore */}document.cookie=`${PROG_COOKIE}=; Max-Age=0; Path=/`;}
const pillarHanja=(p:string)=>[...p].map(c=>stemHanja[c]||branchHanja[c]||c).join('');

function App(){
  const [language,setLanguage]=useState<Language>(()=>{const saved=localStorage.getItem('blindfriend:language');return saved==='en'||saved==='ja'?saved:'ko';});
  const pathShareId=location.pathname.match(/^\/c\/([^/]+)/)?.[1]||new URLSearchParams(location.search).get('c')||'';
  const [shared]=useState<SharedProfile|null>(()=>pathShareId?(profileFromLink(pathShareId)||safeProfile(pathShareId)):null);
  const [me,setMe]=useState<SavedMe|null>(()=>loadMe());
  const own=!!me&&pathShareId===me.profileId;
  const [stage,setStage]=useState<Stage>(own?'card':pathShareId?'visit':'landing');
  const [ageGate,setAgeGate]=useState(false);const [doc,setDoc]=useState<Doc|null>(null);
  const [birthText,setBirthText]=useState('');const [calendar,setCalendar]=useState<'solar'|'lunar'>('solar');const [hour,setHour]=useState('');
  const [gender,setGender]=useState(own?me!.gender:'');const [mbti,setMbti]=useState(own?me!.mbti:'');const [zodiac,setZodiac]=useState(own?me!.zodiac:'');
  const [interests,setInterests]=useState<string[]>(own?me!.interests:[]);const [customTags,setCustomTags]=useState<string[]>([]);const [adding,setAdding]=useState(false);const [newTag,setNewTag]=useState('');const [detail,setDetail]=useState('');
  const [birth,setBirth]=useState<BirthInput|null>(own?me!.birth:null);const [chart,setChart]=useState<SajuChart|null>(own?me!.chart:null);const [profileId,setProfileId]=useState(own?me!.profileId:'');
  function restoreMe(m:SavedMe){setBirth(m.birth);setChart(m.chart);setGender(m.gender);setMbti(m.mbti);setZodiac(m.zodiac);setInterests(m.interests);setProfileId(m.profileId);history.replaceState({},'',`/c/${m.profileId}`);setStage('card');track('내 카드 다시 보기');}
  function forgetMe(){try{localStorage.removeItem(ME_KEY);localStorage.removeItem('blindfriend:connect');}catch{/* ignore */}clearProgress();setMe(null);location.href='/';}
  const [focus,setFocus]=useState<number[]>([0,1,2]);
  const [shareSheet,setShareSheet]=useState(false);
  const saved=(()=>{try{return JSON.parse(localStorage.getItem('blindfriend:connect')||'{}')}catch{return {}}})();
  const [platform,setPlatform]=useState<Platform>(saved.platform||'x');const [handle,setHandle]=useState<string>(String(saved.handle||'').replace(/^\s*@+/,''));const [email,setEmail]=useState<string>(saved.email||'');const [purpose]=useState<string>(saved.purpose||'친구');const [relations,setRelations]=useState<string[]>(saved.relations||['친구']);const [relInput,setRelInput]=useState('');const [title,setTitle]=useState<string>(saved.title||'');const [wantEmail,setWantEmail]=useState(false);const [connectConsent,setConnectConsent]=useState(false);
  const [leaveSheet,setLeaveSheet]=useState(false);const [preview,setPreview]=useState<Preview|null>(null);
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [visitTags,setVisitTags]=useState<string[]>([]);const [popcorn,setPopcorn]=useState(false);const [quoteCopied,setQuoteCopied]=useState(false);
  const [visitBirthText,setVisitBirthText]=useState('');const [visitCalendar,setVisitCalendar]=useState<'solar'|'lunar'>('solar');const [visitMbti,setVisitMbti]=useState('');const [visitChart,setVisitChart]=useState<SajuChart|null>(null);const [opener,setOpener]=useState('');const [copied,setCopied]=useState(false);
  const readings=useMemo(()=>chart?fourReadings(chart,gender,language):[],[chart,gender,language]);
  const matchSummary=useMemo(()=>shared&&visitChart?getMatchSummary(shared,visitChart,shared.mbti,visitMbti,language):null,[shared,visitChart,visitMbti,language]);

  useEffect(()=>{initAnalytics();track(pathShareId?'공유 링크 방문':'시작 화면 보기');},[]);
  useEffect(()=>{if(!(stage==='connect'||stage==='after-share'))window.scrollTo(0,0);else window.scrollTo({top:0,behavior:'smooth'});setError('');},[stage]);
  useEffect(()=>{try{localStorage.setItem('blindfriend:connect',JSON.stringify({platform,handle,email,purpose,relations,title}))}catch{/* private mode */}},[platform,handle,email,purpose,relations,title]);
  useEffect(()=>{const p=parseBirth(birthText);if(!p)return;try{setZodiac(zodiacFor({year:+p.year,month:+p.month,day:+p.day,calendar,hour:null}))}catch{/* invalid date */}},[birthText,calendar]);

  const [resume,setResume]=useState<{p:Progress;inPlace:boolean}|null>(null);
  function resumeFrom(p:Progress){
    const b=p.birth;let c:SajuChart|null=null;if(b){try{c=calculateSaju(b)}catch{/* broken */}}
    setBirthText(p.birthText||'');setCalendar(p.calendar||'solar');setHour(p.hour||'');setGender(p.gender||'');setMbti(p.mbti||'');
    setInterests(p.interests||[]);setCustomTags(p.customTags||[]);setDetail(p.detail||'');
    if(p.platform)setPlatform(p.platform);if(p.handle)setHandle(p.handle.replace(/^\s*@+/,''));if(p.relations?.length)setRelations(p.relations);if(p.title)setTitle(p.title);
    let st=p.stage;
    if(b&&c){setBirth(b);setChart(c);setZodiac(zodiacFor(b));}
    if(st==='card'||st==='connect'){
      if(!(b&&c&&p.profileId))st=b&&c?'interests':'birth';
      else{setProfileId(p.profileId);const m:SavedMe={profileId:p.profileId,birth:b,chart:c,gender:p.gender,mbti:p.mbti,zodiac:zodiacFor(b),interests:p.interests||[],savedAt:Date.now()};
        try{localStorage.setItem(ME_KEY,JSON.stringify(m));localStorage.setItem(`blindfriend:${p.profileId}`,JSON.stringify({chart:c,gender:m.gender,mbti:m.mbti,zodiac:m.zodiac,shareId:p.profileId,interests:m.interests}));}catch{/* ignore */}
        setMe(m);if(location.pathname!==`/c/${p.profileId}`)history.replaceState({},'',`/c/${p.profileId}`);}
    }
    if(st!=='card'&&st!=='connect'&&location.pathname!=='/')history.replaceState({},'','/');
    setStage(st);track('이어서 하기',{'단계':st});
  }
  // 처음 열 때: 하던 게 있으면 이어서 할지 묻는다 (내 카드 주소면 바로 이어서)
  useEffect(()=>{
    const p=loadProgress();if(!p)return;
    if(p.visitId&&p.visitId===pathShareId&&p.visitBirthText&&!RESUMABLE.includes(p.stage)){setVisitBirthText(p.visitBirthText);setVisitCalendar(p.visitCalendar||'solar');setVisitMbti(p.visitMbti||'');setVisitTags(p.visitTags||[]);setStage('visit-birth');return;}
    if(!RESUMABLE.includes(p.stage))return;
    if(own&&p.profileId===pathShareId){resumeFrom(p);setResume({p,inPlace:true});return;}
    if(own)return;
    setResume({p,inPlace:false});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  // 다른 앱(X·인스타)에 다녀와서 같은 화면으로 돌아왔을 때
  useEffect(()=>{
    const onVis=()=>{if(document.visibilityState!=='visible')return;const p=loadProgress();if(p?.leaving){saveProgress({...p,leaving:false});setResume({p,inPlace:true});}};
    document.addEventListener('visibilitychange',onVis);return()=>document.removeEventListener('visibilitychange',onVis);
  },[]);
  // 입력이 바뀔 때마다 저장
  useEffect(()=>{
    if(stage==='underage'){clearProgress();return;}
    const prev=loadProgress();
    if(stage==='visit-birth'){saveProgress({...(prev||{stage:'landing',birthText:'',calendar:'solar',hour:'',gender:'',mbti:'',interests:[],customTags:[],detail:'',birth:null,profileId:'',platform,handle,relations,title}),at:Date.now(),visitId:pathShareId,visitBirthText,visitCalendar,visitMbti,visitTags});return;}
    if(!RESUMABLE.includes(stage)&&stage!=='after-share')return;
    saveProgress({...(prev||{}),at:Date.now(),stage,birthText,calendar,hour,gender,mbti,interests,customTags,detail,birth,profileId,platform,handle,relations,title,leaving:prev?.leaving&&stage==='connect'?prev.leaving:false});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[stage,birthText,calendar,hour,gender,mbti,interests,customTags,detail,birth,profileId,platform,handle,relations,title,visitBirthText,visitCalendar,visitMbti,visitTags]);
  function leaveForId(){
    const p=loadProgress();if(p)saveProgress({...p,at:Date.now(),leaving:true});
    track('아이디 확인하러 나감',{'플랫폼':platform==='x'?'X':'인스타그램'});setLeaveSheet(false);
    window.open(platform==='x'?'https://x.com/home':'https://www.instagram.com/accounts/edit/','_blank','noopener');
  }
  function pickPlatform(k:Platform){setPlatform(k);setShareSheet(false);track('공유 채널 선택',{'채널':k==='x'?'X':'인스타 스토리'});if(stage!=='connect'){track('신청서 열기');go('connect');}}
  function go(next:Stage){setStage(next);}
  function submitBirth(){
    const p=parseBirth(birthText);if(!p)return setError('생년월일 8자리를 입력해 주세요. 예) 1999. 02. 20');
    const b:BirthInput={year:+p.year,month:+p.month,day:+p.day,calendar,leapMonth:false,hour:hour===''?null:+hour.split(':')[0],minute:hour===''?null:+hour.split(':')[1]};
    try{const c=calculateSaju(b);if(!adult(b)){stopAnalytics();setBirthText('');return go('underage');}setBirth(b);setChart(c);setZodiac(zodiacFor(b));track('사주 정보 입력 완료',{'시간 입력':hour!=='', '성별 입력':gender!==''});go('profile');}
    catch(e){setError(e instanceof Error?e.message:'생년월일을 확인해 주세요.');}
  }
  function createCard(){
    if(!birth||!chart)return go('birth');
    track('관심사 입력 완료',{'관심사 수':interests.length,'더 자세히 입력':detail.trim()!==''});
    const id=crypto.randomUUID().slice(0,12);const p:SharedProfile={chart,gender,mbti,zodiac,shareId:id,interests};
    try{localStorage.setItem(`blindfriend:${id}`,JSON.stringify(p));const m:SavedMe={profileId:id,birth,chart,gender,mbti,zodiac,interests,savedAt:Date.now()};localStorage.setItem(ME_KEY,JSON.stringify(m));setMe(m);}catch{/* ignore */}
    setProfileId(id);history.pushState({},'',`/c/${id}`);go('loading');
    window.setTimeout(()=>{go('card');setResultProps({일간:stemNames[chart.dayMaster]||chart.dayMaster,MBTI입력:!!mbti,관심사수:interests.length});track('내 카드 보기');},1100);
  }
  function shareUrl(p:{chart:SajuChart;gender:string;mbti:string;zodiac:string;interests?:string[];relations?:string[];title?:string},id:string){
    const q=new URLSearchParams({name:characterNames[p.chart.dayMaster]||'',day:stemNames[p.chart.dayMaster]||p.chart.dayMaster,zodiac:p.zodiac||'',mbti:p.mbti||'',profile:JSON.stringify({chart:p.chart,gender:p.gender,mbti:p.mbti,zodiac:p.zodiac,interests:p.interests,relations:p.relations,title:p.title,shareId:id})});
    return `${location.origin}/c/${id}?${q}`;
  }
  /** 공유 전에 실제 이미지·글을 먼저 보여줘요 (12/15). 공유 버튼은 미리보기 안에서 눌러 iOS 공유 시트가 막히지 않게. */
  async function openPreview(kind:'x'|'instagram'){
    if(!chart||!profileId)return;setError('');setBusy(true);
    try{
      const t=title.trim().slice(0,20);const tags=[...interests,...relations.filter(x=>!interests.includes(x)&&x!=='친구')].slice(0,5);
      const url=shareUrl({chart,gender,mbti,zodiac,interests,relations,title:t},profileId);
      const yong=yongElement(chart);const post=buildSharePost({dayMaster:chart.dayMaster,zodiac,mbti,interests:tags,yong,language,title:t});
      const file=await makeShareCard(chart,characterNames[chart.dayMaster]||'',kind==='instagram'?'story':'feed','',zodiac,mbti,language,tags,yong,t);
      const next={kind,file,src:URL.createObjectURL(file),text:post.text,url};
      setPreview(old=>{if(old)URL.revokeObjectURL(old.src);return next;});track('신청서 미리보기',{'채널':kind==='x'?'X':'인스타 스토리'});
    }catch{setError('이미지를 만들지 못했어요. 다시 시도해 주세요.');}
    finally{setBusy(false);}
  }
  async function sendShare(p:Preview){
    setError('');const {kind,file,text,url}=p;
    try{
      const payload=kind==='instagram'?{files:[file]}:{files:[file],text,url};
      if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share(payload);
      else if(kind==='instagram'){const a=document.createElement('a');a.href=p.src;a.download=file.name;a.click();window.open('https://www.instagram.com/','_blank','noopener');}
      else window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,'_blank','noopener');
      setPreview(null);go('after-share');track('신청서 공유 완료',{'채널':kind==='x'?'X':'인스타 스토리'});
    }catch(e){if(!(e instanceof Error&&e.name==='AbortError'))setError('공유를 완료하지 못했어요. 다시 시도해 주세요.');}
  }
  async function paste(){try{const t=await navigator.clipboard.readText();setHandle(handleFrom(t));track('아이디 붙여넣기');}catch{setError('붙여넣기를 허용해 주세요. 직접 입력해도 돼요.');}}
  async function submitConnect(){
    const h=handleFrom(handle);
    if(!chart||!birth)return setError('내 카드를 먼저 만들어 주세요.');
    if(!backendConfigured||!supabase){setNotice('메일 알림은 곧 열려요. 열리면 다시 신청해 주세요.');return;}
    setBusy(true);
    try{const {data,error:invokeError}=await supabase.functions.invoke('random-connect',{body:{platform,handle:h,email,purpose:relations[0]||purpose,birth,mbti,gender,interests:[...relations,...interests],consent:connectConsent}});if(invokeError)throw invokeError;track('랜덤 연결 신청 완료',{'플랫폼':platform==='x'?'X':'인스타그램','찾는 사이':purpose});setNotice(data?.matched?(data?.message||'서로 연결을 신청한 친구가 있어 두 분께 메일을 보냈어요.'):interests.length?`신청했어요. 장르가 ${Math.max(1,interests.length-2)}개 이상 겹치는 친구가 신청하면 두 분께 메일을 보낼게요.`:'신청했어요. 잘 맞는 친구도 신청하면 두 분께 메일을 보낼게요.');}
    catch(e){setError(e instanceof Error?e.message:'신청하지 못했어요. 다시 시도해 주세요.');}
    finally{setBusy(false);}
  }
  const emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const formIssue=!title.trim()?'제목을 써 주세요':wantEmail&&!handleFrom(handle)?'SNS 아이디를 입력해 주세요':wantEmail&&!emailOk?'메일 주소를 확인해 주세요':wantEmail&&!connectConsent?'개인정보 수집·이용에 동의해 주세요':'';
  async function generate(){
    if(formIssue)return setError(formIssue);setError('');
    track('신청서 생성',{'플랫폼':platform==='x'?'X':'인스타그램','사이 키워드 수':relations.length,'메일 알림':wantEmail,'제목 글자 수':title.trim().length});
    if(wantEmail)await submitConnect();
    await openPreview(platform==='x'?'x':'instagram');
  }
  function toggleRel(r:string){setRelations(o=>o.includes(r)?o.filter(x=>x!==r):o.length>=3?o:[...o,r]);}
  function submitVisit(){
    const p=parseBirth(visitBirthText);if(!p)return setError('생년월일 8자리를 입력해 주세요. 예) 1999. 02. 20');
    try{const b:BirthInput={year:+p.year,month:+p.month,day:+p.day,calendar:visitCalendar,hour:null};if(!adult(b)){stopAnalytics();return go('underage');}
      const c=calculateSaju(b);setVisitChart(c);const list=openers['친구'];setOpener(list[Math.floor(Math.random()*list.length)]);go('visit-result');
      const s=shared?getMatchSummary(shared,c,shared.mbti,visitMbti,language).total:0;const ov=(shared?.interests||[]).filter(t=>visitTags.includes(t));
      track('합 결과 보기',{'점수대':scoreBand(s),'겹친 장르 수':ov.length});if(ov.length){window.setTimeout(()=>setPopcorn(true),450);track('겹친 장르 팝업 보기',{'겹친 장르 수':ov.length});}}
    catch(e){setError(e instanceof Error?e.message:'생년월일을 확인해 주세요.');}
  }
  function shareVisitResult(){
    if(!shared)return;const url=shareUrl(shared,pathShareId);const text=`우리 합 ${matchSummary?.total??''}점 나왔어요!`;
    if(navigator.share)void navigator.share({title:'블라인드 친구 만들기',text,url}).catch(()=>{});
    else window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,'_blank','noopener');
  }
  const startOver=()=>{location.href='/';};
  const overlapTags=(shared?.interests||[]).filter(t=>visitTags.includes(t));
  function copyQuoteAndBack(){
    const text=`겹장르 발생! ${overlapTags.map(t=>`#${t}`).join(' ')}\n합 ${matchSummary?.total??''}점 ${scoreTier(matchSummary?.total??0)}`;
    track('인용 문구 복사',{'겹친 장르 수':overlapTags.length});
    const back=()=>{if(history.length>1&&/t\.co|x\.com|twitter\.com/.test(document.referrer))history.back();else window.open('https://x.com/home','_blank','noopener');};
    void (navigator.clipboard?.writeText(text)??Promise.resolve()).then(()=>{setQuoteCopied(true);window.setTimeout(back,700);}).catch(back);
  }
  const err=error?<p className="error" role="alert">{error}</p>:null;
  const nosave='입력한 정보는 따로 저장되지 않아요';

  const yong=chart?useElement(chart):'금';
  const shortLabels=chart?(()=>{const d=chart.dayMaster,db=[...chart.pillars.day][1]||'',pg=genderWord(gender),tri=triads.find(g=>g.includes(db));const others=tri?tri.filter(x=>x!==db).join('·'):(sixPairs[db]||'');return [`잘 맞는 ${pg?pg+' ':''}${stemNames[combine[d]]||''}`,`힘이 되는 ${stems.filter(x=>stemElement(x)===yong).map(x=>stemNames[x]).join('·')}`,`잘 통하는 일지 ${others}`];})():[];

  let view:React.ReactNode=null;
  if(stage==='landing')view=<Screen top={<></>} bottom={<><p className="consent">버튼을 누르면 <button className="link" onClick={()=>setDoc('terms')}>이용약관</button>과 <button className="link" onClick={()=>setDoc('policy')}>개인정보 처리방침</button>에 동의합니다.<br/>만 19세 미만은 이용할 수 없어요.</p>{me?<><button className="btn primary" onClick={()=>restoreMe(me)}>내 카드 다시 보기</button><button className="btn text" onClick={()=>{track('친구 찾기 시작 누름');setAgeGate(true);}}>새로 만들기</button></>:<button className="btn primary" onClick={()=>{track('친구 찾기 시작 누름');setAgeGate(true);}}>친구 찾기 시작</button>}</>}>
    <div className="landing-head"><h1 className="logo">블라인드<br/>친구 만들기</h1><p>나랑 잘맞는 친구를 찾아보세요</p></div>
    <div className="buddies" aria-hidden="true">{([['화',70,6,24],['토',52,110,0],['수',80,170,40],['목',46,280,6],['금',40,330,62]] as [Element,number,number,number][]).map(([e,s,x,y],i)=><span key={e} style={{left:x,top:y}}><Orb color={colors[e]} size={s} bounce={i*.25}/></span>)}</div>
    <div className="feature-grid">{[['#사주','생일로 보는\n일간 캐릭터'],['#MBTI','성향까지\n같이 맞춰요'],['#별자리','생일로\n자동 계산'],['#노 아이디','가입·아이디 없이\n공유만 하면 끝']].map(([t,d])=><div key={t} className="feature"><span className="tag b">{t}</span><p>{d}</p></div>)}</div>
  </Screen>;
  if(stage==='birth')view=<Screen top={<StepTop step={1} onBack={()=>go('landing')}/>} bottom={<>{err}<button className="btn primary" disabled={birthState(birthText)!=='ok'||!gender} onClick={submitBirth}>{birthState(birthText)!=='ok'?'생년월일을 입력해 주세요':!gender?'성별을 골라 주세요':'다음'}</button></>}>
    <Title t="사주를 볼게요" sub={nosave}/>
    <div className="row"><Field label="생년월일" flex={1.4}><BirthField value={birthText} onChange={setBirthText}/></Field><Field label="태어난 시간" flex={1}><Select label="태어난 시간" value={hour} onChange={setHour}>{hourOptions()}</Select></Field></div>
    <div className="row"><Field label="양력·음력" flex={1.4}><Toggle label="양력 음력" a={['solar','양력']} b={['lunar','음력']} value={calendar} onChange={v=>setCalendar(v as 'solar'|'lunar')}/></Field><Field label="성별" flex={1}><Toggle label="성별" a={['여성','여자']} b={['남성','남자']} value={gender} onChange={setGender}/></Field></div>
  </Screen>;
  if(stage==='profile')view=<Screen top={<StepTop step={2} onBack={()=>go('birth')}/>} bottom={<><button className="btn primary" onClick={()=>{track('별자리 MBTI 입력 완료',{'MBTI 입력':!!mbti});go('interests');}}>다음</button><button className="btn text" onClick={()=>{setMbti('');go('interests');}}>MBTI는 건너뛰기</button></>}>
    <Title t="별자리와 MBTI" sub={nosave}/>
    <Field label="별자리"><Select label="별자리" value={zodiac} onChange={setZodiac}>{zodiacNames.map(z=><option key={z} value={z}>{z}</option>)}</Select></Field>
    <div className={mbti?'field':'field need'}><span className="field-label">MBTI{!mbti&&<em> · 아직 안 골랐어요</em>}</span><Select label="MBTI" value={mbti} onChange={setMbti}><option value="">MBTI를 골라 주세요</option>{mbtis.map(x=><option key={x} value={x}>{x}</option>)}</Select>{!mbti&&<span className="field-help">MBTI까지 넣으면 더 잘 맞는 친구를 찾아요</span>}</div>
  </Screen>;
  if(stage==='interests'){
    const all=[...TAGS,...AUTO_TAGS,...customTags];
    const toggleTag=(t:string)=>setInterests(o=>o.includes(t)?o.filter(x=>x!==t):o.length>=5?o:[...o,t]);
    view=<Screen top={<StepTop step={3} onBack={()=>go('profile')}/>} bottom={<><button className="btn primary" onClick={createCard}>내 카드 만들기</button><button className="btn text" onClick={()=>{setInterests([]);setDetail('');createCard();}}>건너뛰기</button></>}>
      <Title t={<>어떤 사람이랑<br/>연결되고 싶어요?</>} sub="관심사가 겹치는 사람을 먼저 찾아요 · 최대 5개"/>
      <div className="chips">{all.map(t=><button key={t} className={interests.includes(t)?'chip on':'chip'} aria-pressed={interests.includes(t)} onClick={()=>toggleTag(t)}>{t}{AUTO_TAGS.includes(t)&&<em>NEW</em>}</button>)}
        {adding?<input className="chip-input" enterKeyHint="done" autoFocus maxLength={10} value={newTag} placeholder="직접 입력" onChange={e=>setNewTag(e.target.value)} onBlur={()=>setAdding(false)} onKeyDown={e=>{if(e.key==='Enter'&&newTag.trim()){const t=newTag.trim();setCustomTags(o=>o.includes(t)?o:[...o,t]);toggleTag(t);setNewTag('');setAdding(false);}}}/>:<button className="chip add" onClick={()=>setAdding(true)}>+ 직접 추가</button>}</div>
      <Field label="더 자세히?"><input className="input" enterKeyHint="done" onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} maxLength={60} placeholder="예) 같이 페스티벌 갈 사람, 새벽 작업 메이트" value={detail} onChange={e=>setDetail(e.target.value)}/></Field>
      <p className="hint">여러 사람이 적은 단어는 NEW 태그로 추가돼요</p>
    </Screen>;
  }
  if(stage==='loading')view=<Screen><div className="loading"><div className="loading-ring">{elementOrder.map((e,i)=><span key={e} style={{transform:`rotate(${i*72}deg) translateY(-84px) rotate(${-i*72}deg)`}}><Orb color={colors[e]} size={40} bounce={i*.2}/></span>)}<b>合</b></div><h2>내 카드<br/>만드는 중</h2></div></Screen>;
  if(stage==='card'&&chart){
    const el=stemElement(chart.dayMaster);
    view=<Screen tint bottom={<>{err}<button className="btn primary" onClick={()=>{track('공유하고 친구 찾기 누름');setShareSheet(true);}}>공유하고 친구 찾기</button></>}>
      <section className="hero-card">
        <span className="meta">{birth?`${birth.year}.${String(birth.month).padStart(2,'0')}.${String(birth.day).padStart(2,'0')}`:''} · {pillarHanja(chart.pillars.day)}일주</span>
        <Orb color={colors[el]} size={88} bounce={0}/>
        <div className="tags"><span className="tag n">#{stemNames[chart.dayMaster]}{gender?` · ${gender==='여성'?'여자':gender==='남성'?'남자':gender}`:''}</span><span className="tag n">#{zodiac}{mbti?` · ${mbti}`:''}</span></div>
        <h2 className="char-name">{characterNames[chart.dayMaster]}</h2>
        <p className="accent">참고로 보면, {yong} 기운이 있는 친구와 서로 채워 줄 수 있어요</p>
        <div className="oh-tiles">{elementOrder.map(e=><div key={e}><span className="tile"><i style={{height:`${Math.min(100,chart.elements[e]/3*100)}%`,background:colors[e]}}/></span><small>{e} {chart.elements[e]}</small></div>)}</div>
      </section>
      <h3 className="sec-title">잘 맞는 사람</h3>
      <section className="list-card">{readings.map((r,i)=><div className="reading" key={i}><p><i style={{background:colors[r.element]}}/>{r.text}</p><small>{r.evidence}</small></div>)}</section>
      <h3 className="sec-title">이런 친구와 집중 연결할까요?</h3>
      <section className="list-card checks">{shortLabels.map((l,i)=><label key={i} className="check"><input type="checkbox" checked={focus.includes(i)} onChange={()=>{setFocus(o=>o.includes(i)?o.filter(x=>x!==i):[...o,i]);track('집중 연결 선택');}}/><span className="box" aria-hidden="true"/>{l}</label>)}</section>
      <p className="hint center">재미로 보는 풀이예요. 전통 명리 해석을 바탕으로 한 참고용이에요.{birth?.hour==null?' 태어난 시간을 몰라서 여섯 글자로 봤어요.':''}<br/>다시 볼 수 있게 이 기기에만 기억해요 · <button className="link mute-inline" onClick={forgetMe}>이 기기에서 지우기</button></p>
    </Screen>;
  }
  if(stage==='connect'){
    const pf=platform==='x'?'X':'인스타';
    const relOptions=[...new Set([...RELATIONS,...relations])];
    const addRel=()=>{const v=relInput.trim().replace(/^#/,'').slice(0,10);if(v){if(!relations.includes(v)&&relations.length<3)setRelations(o=>[...o,v]);setRelInput('');}};
    view=<Screen top={<header className="topbar"><button className="icon-btn" aria-label="뒤로" onClick={()=>go('card')}>‹</button></header>} bottom={<>{err}{notice&&<p className="notice">{notice}</p>}<button className="btn primary" disabled={busy||!!formIssue} onClick={()=>void generate()}>{busy?'만드는 중…':formIssue||'신청서 생성하기'}</button></>}>
      <Title t="트친소 신청서" sub={<>{platform==='x'?'이미지엔 나랑 잘 맞는 사람이, X 글엔 제목과 키워드가 들어가요':'스토리 이미지엔 나랑 잘 맞는 사람이 들어가요'} <button className="link-blue sm plain-btn inline" onClick={()=>setShareSheet(true)}>바꾸기</button></>}/>
      <section className="form-card">
        <div className="acc-group"><span className="num-label"><em>1</em>연락받을 {pf} 아이디</span>
          <div className="input-wrap at"><span className="at-mark" aria-hidden="true">@</span><input className="input white" aria-label="SNS 아이디" autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="username" enterKeyHint="next" placeholder="아이디" value={handle} onChange={e=>setHandle(e.target.value.replace(/^\s*@+/,''))}/><button className="in-btn" onClick={()=>void paste()}>붙여넣기</button></div>
          <button className="link-blue sm plain-btn" onClick={()=>setLeaveSheet(true)}>아이디가 기억 안 나요? {pf}에서 확인하기 ›</button></div>
        <hr className="acc-div"/>
        <div className="acc-group"><span className="num-label"><em>2</em>어떤 사이를 찾아요?</span>
          <div className="chips">{relOptions.map(r=><button key={r} className={relations.includes(r)?'chip on sm':'chip white sm'} aria-pressed={relations.includes(r)} onClick={()=>toggleRel(r)}>{r}</button>)}</div>
          <div className="input-wrap"><input className="input white" aria-label="찾는 사이 직접 입력" maxLength={10} enterKeyHint="done" placeholder="직접 입력 (최대 3개)" value={relInput} onChange={e=>setRelInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addRel();}}}/><button className="in-btn" onClick={addRel}>추가</button></div></div>
        <hr className="acc-div"/>
        <div className="acc-group"><span className="num-label"><em>3</em>제목을 20자 이내로 직접 쓰세요</span>
          <div className="input-wrap"><input className="input white" aria-label="신청서 제목" maxLength={20} enterKeyHint="done" placeholder={platform==='x'?'X 글 첫 줄에 들어가요':'링크 미리보기 제목이 돼요'} value={title} onChange={e=>setTitle(e.target.value.slice(0,20))} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/><span className="count">{title.length}/20</span></div></div>
      </section>
      <section className="mail-opt">
        <label className="check"><input type="checkbox" checked={wantEmail} onChange={e=>{setWantEmail(e.target.checked);track('메일 알림 선택',{'선택':e.target.checked});}}/><span className="box" aria-hidden="true"/><span>키워드가 3개 이상 겹치는 사람을<br/>메일로도 알려드릴까요?</span></label>
        {wantEmail&&<><input className="input" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} enterKeyHint="done" onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} aria-label="알림 받을 메일" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/>
          <label className="check plain"><input type="checkbox" checked={connectConsent} onChange={e=>setConnectConsent(e.target.checked)}/><span className="box" aria-hidden="true"/><span>개인정보 수집·이용 동의 (필수)</span><button className="link mute" onClick={e=>{e.preventDefault();track('개인정보 내용 보기');setDoc('privacy');}}>보기</button></label>
          <p className="hint">겹치는 사람이 생기면 서로의 SNS 아이디를 메일로 보내드려요</p></>}
      </section>
    </Screen>;
  }
  if(stage==='after-share'){
    view=<Screen bottom={<><button className="btn primary" onClick={()=>void openPreview(platform==='x'?'x':'instagram')}>다시 공유하기</button><button className="btn text" onClick={()=>go('connect')}>신청서 고치기</button></>}>
      <div className="center-col"><div className="pair"><Orb color={colors[chart?stemElement(chart.dayMaster):'수']} size={64}/><Orb ask color="" size={64}/></div>
        <Title t={<>공유 완료!<br/>잘 맞는 친구를 기다려요</>} sub="누가 내 합을 확인하면 그 사람 화면에 점수가 떠요"/>{notice&&<p className="notice">{notice}</p>}</div>
    </Screen>;
  }
  if(stage==='underage')view=<Screen bottom={<button className="btn secondary" onClick={startOver}>처음으로</button>}><div className="center-col left"><Orb color={colors.금} size={72}/><Title t={<>만 19세가 되면<br/>다시 만나요</>} sub="입력한 정보는 저장하지 않고 바로 지웠어요"/></div></Screen>;
  if(stage==='visit'){
    if(!shared)view=<Screen bottom={<button className="btn primary" onClick={startOver}>나도 친구 찾기 시작</button>}><div className="center-col left"><Orb ask color="" size={64}/><Title t={<>링크 정보를<br/>불러오지 못했어요</>} sub="공유한 친구에게 링크를 다시 받아 주세요"/></div></Screen>;
    else{const s=shared.chart,el=stemElement(s.dayMaster),y=useElement(s);
      view=<Screen bottom={<><p className="hint center">생일만 넣으면 10초 · {nosave}</p><button className="btn primary" onClick={()=>{track('내 합 확인 시작');go('visit-birth');}}>나랑 합 확인하기</button><button className="btn text" onClick={startOver}>나도 내 카드 만들기</button></>}>
        <section className="hero-card"><Orb color={colors[el]} size={72} bounce={0}/><h2 className="char-name sm">{characterNames[s.dayMaster]}</h2><p className="sub">{shared.title||'합 맞는 친구를 찾고 있어요'}</p>
          <div className="infos"><Info label="사주" value={stemNames[s.dayMaster]} sub={shared.gender==='여성'?'여자':shared.gender==='남성'?'남자':`${elementWord[el]} 기운`}/><Info label="별자리" value={shared.zodiac||'—'} sub="별자리"/><Info label="MBTI" value={shared.mbti||'—'} sub={mbtiNames[shared.mbti]||'선택 안 함'}/></div>
          <OhaengBar counts={s.elements}/></section>
        <section className="sect"><span className="sect-label">이런 사람이랑 잘 맞아요</span>
          {matchLines(y,shared.mbti,shared.zodiac).map(l=><p key={l.kind} className="dotline"><i style={{background:l.element?colors[l.element as Element]:'#3366FF'}}/>{l.text}</p>)}
          {!!shared.interests?.length&&<p className="dotline"><i style={{background:'#3366FF'}}/>{shared.interests.slice(0,3).map(x=>`#${x}`).join(' ')} 좋아하는 사람</p>}
        </section>
      </Screen>;}
  }
  if(stage==='visit-birth')view=<Screen top={<header className="topbar"><button className="icon-btn" aria-label="뒤로" onClick={()=>go('visit')}>‹</button></header>} bottom={<>{err}<button className="btn primary" disabled={birthState(visitBirthText)!=='ok'} onClick={submitVisit}>{birthState(visitBirthText)!=='ok'?'생년월일을 입력해 주세요':'합 확인하기'}</button></>}>
    <Title t="내 생일을 알려주세요" sub={nosave}/>
    <div className="row"><Field label="생년월일" flex={1.4}><BirthField value={visitBirthText} onChange={setVisitBirthText}/></Field><Field label="양력·음력" flex={1}><Toggle label="양력 음력" a={['solar','양력']} b={['lunar','음력']} value={visitCalendar} onChange={v=>setVisitCalendar(v as 'solar'|'lunar')}/></Field></div>
    <Field label="MBTI · 선택"><Select label="MBTI" value={visitMbti} onChange={setVisitMbti}><option value="">선택 안 함</option>{mbtis.map(x=><option key={x} value={x}>{x}</option>)}</Select></Field>
    <Field label="좋아하는 장르 · 선택 (최대 5개)"><div className="chips">{[...new Set([...(shared?.interests||[]),...TAGS])].map(t=><button key={t} className={visitTags.includes(t)?'chip on':'chip'} aria-pressed={visitTags.includes(t)} onClick={()=>setVisitTags(o=>o.includes(t)?o.filter(x=>x!==t):o.length>=5?o:[...o,t])}>{t}</button>)}</div></Field>
  </Screen>;
  if(stage==='visit-result'&&shared&&visitChart&&matchSummary){const s=shared.chart;
    view=<Screen bottom={<><button className="btn primary" onClick={shareVisitResult}>결과 공유하고 말 걸기</button><button className="btn text" onClick={startOver}>나도 내 카드 만들기</button></>}>
      <section className="hero-card left"><div className="score-row"><div><span className="eyebrow">링크를 공유한 친구와 나</span><span className="score">{matchSummary.total}<small>점</small></span><span className="tier">{scoreTier(matchSummary.total)}</span></div><div className="pair"><Orb color={colors[stemElement(s.dayMaster)]} size={52}/><Orb color={colors[stemElement(visitChart.dayMaster)]} size={52} bounce={.4}/></div></div>
        <div className="infos"><Info label="사주" value={stemNames[s.dayMaster]} sub={shared.gender==='여성'?'여자':shared.gender==='남성'?'남자':`${elementWord[stemElement(s.dayMaster)]} 기운`}/><Info label="별자리" value={shared.zodiac||'—'} sub="별자리"/><Info label="MBTI" value={shared.mbti||'—'} sub={mbtiNames[shared.mbti]||'선택 안 함'}/></div></section>
      {overlapTags.length>0&&<section className="sect overlap"><span className="sect-label">겹치는 장르</span><div className="chips">{overlapTags.map(t=><span key={t} className="chip on sm">#{t}</span>)}</div></section>}
      <section className="sect"><span className="sect-label">왜 잘 맞을까</span>{matchSummary.items.map(it=><div key={it.label} className="score-item"><div><b>{it.label}</b><span>{it.reason}</span><strong>{it.score}</strong></div><div className="bar"><i style={{width:`${it.score}%`}}/></div></div>)}</section>
      <p className="hint center">재미로 보는 풀이예요. 점수는 공개 배점 사례를 참고해 저희가 정한 값이에요.</p>
      <section className="sect opener"><div><span className="sect-label">이렇게 말 걸어보세요</span><p>{opener}</p></div><button className="btn copy" onClick={()=>{void navigator.clipboard?.writeText(opener).then(()=>{setCopied(true);window.setTimeout(()=>setCopied(false),1600);});}}>{copied?'복사됨':'복사'}</button></section>
    </Screen>;}

  const rendered=<main className="app">
    {view}
    {stage==='landing'||stage==='visit'?<select className="lang" aria-label="Language" value={language} onChange={e=>{const next=e.target.value as Language;setLanguage(next);localStorage.setItem('blindfriend:language',next);document.documentElement.lang=next;}}><option value="ko">한국어</option><option value="en">EN</option><option value="ja">日本語</option></select>:null}
    {ageGate&&<div className="backdrop" onClick={()=>setAgeGate(false)}><section className="sheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="handle"/><Title t="만 19세 이상인가요?" sub="19세 이상만 이용할 수 있어요"/><div className="stack8"><button className="btn primary" onClick={()=>{track('19세 확인 응답',{'응답':'예'});setAgeGate(false);go('birth');}}>네, 19세 이상이에요</button><button className="btn text" onClick={()=>{track('19세 확인 응답',{'응답':'아니요'});stopAnalytics();setAgeGate(false);go('underage');}}>아니요</button></div></section></div>}
    {shareSheet&&<div className="backdrop" onClick={()=>setShareSheet(false)}><section className="sheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="handle"/><h2 className="sheet-title">어디에 공유할까요?</h2>
      <div className="stack8"><button className="share-row" onClick={()=>pickPlatform('x')}><span className="badge x"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg></span><span className="share-text"><b>X에 올리기</b><small>신청서를 쓰면 피드 이미지가 첨부돼요</small></span><span className="chev" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span></button>
      <button className="share-row" onClick={()=>pickPlatform('instagram')}><span className="badge ig"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="#fff"/></svg></span><span className="share-text"><b>인스타 스토리</b><small>신청서를 쓰면 스토리 이미지가 저장돼요</small></span><span className="chev" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span></button>
      <button className="btn text" onClick={()=>setShareSheet(false)}>닫기</button></div></section></div>}
    {preview&&<div className="backdrop" onClick={()=>setPreview(null)}><section className="sheet preview-sheet" role="dialog" aria-modal="true" aria-label="신청서 미리보기" onClick={e=>e.stopPropagation()}><div className="handle"/>
      <Title t="이렇게 올라가요" sub={preview.kind==='x'?'X 글과 이미지를 확인하고 올려 주세요':'스토리 이미지를 확인하고 올려 주세요'}/>
      {preview.kind==='x'?<div className="pv-post"><p className="pv-text">{preview.text}</p><span className="pv-link">{location.host}/c/{profileId}</span><img className="pv-img" src={preview.src} alt="공유 이미지 미리보기"/></div>
        :<img className="pv-img story" src={preview.src} alt="스토리 이미지 미리보기"/>}
      <div className="stack8 pv-actions">{err}<button className="btn primary" onClick={()=>void sendShare(preview)}>{preview.kind==='x'?'X에 올리기':'인스타 스토리에 올리기'}</button><button className="btn text" onClick={()=>{track('신청서 고치기');setPreview(null);if(stage!=='connect')go('connect');}}>고치기</button></div></section></div>}
    {leaveSheet&&<div className="backdrop" onClick={()=>setLeaveSheet(false)}><section className="sheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="handle"/><Title t={<>정보를 저장해둘게요.<br/>다녀오세요!</>} sub={<>{platform==='x'?'X':'인스타'} 프로필에서 @아이디를 확인하고<br/>이 화면으로 돌아오면 이어서 채울 수 있어요</>}/><div className="stack8"><button className="btn primary" onClick={leaveForId}>{platform==='x'?'X':'인스타그램'} 열기</button><button className="btn text" onClick={()=>setLeaveSheet(false)}>닫기</button></div></section></div>}
    {resume&&<div className="backdrop" onClick={()=>setResume(null)}><section className="sheet" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="handle"/><div className="return-head"><Orb color={colors[(()=>{try{return resume.p.birth?stemElement(calculateSaju(resume.p.birth).dayMaster):'수'}catch{return '수'}})()]} size={48} bounce={0}/><Title t="돌아오셨군요!" sub={resume.p.stage==='connect'?'쓰던 신청서를 이어서 채워볼까요?':'하던 곳부터 이어서 할까요?'}/></div><div className="stack8"><button className="btn primary" onClick={()=>{const r=resume;setResume(null);if(!r.inPlace)resumeFrom(r.p);if(r.p.stage==='connect')window.setTimeout(()=>{const el=document.querySelector(`input[aria-label="${handleFrom(r.p.handle||'')?'신청서 제목':'SNS 아이디'}"]`) as HTMLInputElement|null;el?.focus();},300);}}>이어서 하기</button><button className="btn text" onClick={()=>{track('이어서 하기 안 함');setResume(null);}}>{resume.inPlace?'닫기':stage==='visit'?'친구 카드 먼저 볼게요':'처음부터 할게요'}</button></div></section></div>}
    {popcorn&&overlapTags.length>0&&matchSummary&&<div className="backdrop center" onClick={()=>setPopcorn(false)}><section className="overlap-modal" role="dialog" aria-modal="true" aria-label="겹장르 발생" onClick={e=>e.stopPropagation()}>
      <div className="burst" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{'--a':`${i*30}deg`,'--c':Object.values(colors)[i%5],'--d':`${(i%3)*40}ms`} as React.CSSProperties}/>)}<div className="pair"><Orb color={colors[stemElement(shared!.chart.dayMaster)]} size={56} bounce={0}/><Orb color={colors[stemElement(visitChart!.dayMaster)]} size={56} bounce={.3}/></div></div>
      <span className="ov-eyebrow">겹장르 발생!</span>
      <div className="ov-tags">{overlapTags.map(t=><span key={t}>#{t}</span>)}</div>
      <h2>합 {matchSummary.total}점<br/>{scoreTier(matchSummary.total)}</h2>
      <div className="stack8"><button className="btn primary" onClick={copyQuoteAndBack}>{quoteCopied?'복사했어요! 글로 돌아가요':'인용으로 알리기'}</button><button className="btn text" onClick={()=>setPopcorn(false)}>결과 먼저 볼게요</button></div>
    </section></div>}
    {doc&&<DocScreen doc={doc} onClose={()=>setDoc(null)} onAgree={doc==='privacy'&&stage==='connect'?()=>{setConnectConsent(true);setDoc(null);}:undefined}/>}
  </main>;
  return translateTree(rendered,language);
}
export default App;
