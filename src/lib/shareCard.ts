import type { SajuChart } from '../saju/types';
import type { Language } from './i18n';
import { tr } from './i18n';

type Format = 'feed' | 'story';
const elements: Record<string, string> = { 갑:'목', 을:'목', 병:'화', 정:'화', 무:'토', 기:'토', 경:'금', 신:'금', 임:'수', 계:'수' };
const palette: Record<string, string> = { 목:'#34C77B', 화:'#FF6B4A', 토:'#FFC93C', 금:'#C3C8D2', 수:'#4C7DFF' };
const hanja: Record<string,string> = { 갑:'甲', 을:'乙', 병:'丙', 정:'丁', 무:'戊', 기:'己', 경:'庚', 신:'辛', 임:'壬', 계:'癸' };
const harmony:Record<string,string>={갑:'기',기:'갑',을:'경',경:'을',병:'신',신:'병',정:'임',임:'정',무:'계',계:'무'};
const clash:Record<string,string>={갑:'경',경:'갑',을:'신',신:'을',병:'임',임:'병',정:'계',계:'정'};
const labels=(lang:Language)=>lang==='en'?{brand:'Blind Friend Finder',prompt:['Find a friend who','gets me!'],cta:'See how well we match ↗',day:'Day master',zodiac:'Zodiac',mbti:'MBTI',harmony:'Harmony',clash:'Clash'}:lang==='ja'?{brand:'ブラインド友だち探し',prompt:['気の合う友だちを','見つけたい！'],cta:'相性を見てみる ↗',day:'日主',zodiac:'星座',mbti:'MBTI',harmony:'合',clash:'冲'}:{brand:'블라인드 친구 만들기',prompt:['나와 맞는 친구를','찾고 싶어!'],cta:'나랑 합 몇 점인지 확인해줘 ↗',day:'일간',zodiac:'별자리',mbti:'MBTI',harmony:'합',clash:'충'};

export async function makeShareCard(chart:SajuChart,character:string,format:Format='feed',_handle='',zodiac='',mbti='',language:Language='ko'):Promise<File>{
  const story=format==='story';const canvas=document.createElement('canvas');canvas.width=story?1080:1200;canvas.height=story?1920:630;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('공유 카드를 만들 수 없어요.');
  const t=labels(language),base=palette[elements[chart.dayMaster]||'수'];
  const round=(x:number,y:number,w:number,h:number,r:number,color:string)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();};
  ctx.fillStyle='#EEF3FF';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#191F28';ctx.textAlign='left';ctx.font=`700 ${story?44:44}px Jua, Pretendard, sans-serif`;ctx.fillText(t.brand,story?72:64,story?292:78);
  const card=story?{x:92,y:370,w:896,h:1170}:{x:650,y:42,w:500,h:546};round(card.x,card.y,card.w,card.h,story?36:28,'#fff');
  const cx=card.x+card.w/2,orbY=card.y+(story?230:154),radius=story?150:102;
  ctx.beginPath();ctx.arc(cx,orbY,radius+13,0,Math.PI*2);ctx.fillStyle='#EEF3FF';ctx.fill();ctx.beginPath();ctx.arc(cx,orbY,radius,0,Math.PI*2);ctx.fillStyle=base;ctx.fill();
  for(const ex of [cx-radius*.28,cx+radius*.28]){ctx.beginPath();ctx.arc(ex,orbY-radius*.03,radius*.12,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.beginPath();ctx.arc(ex,orbY-radius*.03,radius*.06,0,Math.PI*2);ctx.fillStyle='#191F28';ctx.fill();}
  ctx.textAlign='center';ctx.fillStyle='#191F28';ctx.font=`700 ${story?56:44}px Jua, Pretendard, sans-serif`;ctx.fillText(tr(character,language),cx,orbY+radius+(story?82:65));
  const day=chart.dayMaster,positive=harmony[day],negative=clash[day];
  const tags=[`${t.harmony} ${hanja[day]}${hanja[positive]||''}`,`${t.clash} ${hanja[day]}${hanja[negative]||''}`];
  const tagY=orbY+radius+(story?126:102),tagFont=story?28:21;ctx.font=`600 ${tagFont}px Pretendard, sans-serif`;
  const widths=tags.map(s=>ctx.measureText(s).width+42),total=widths[0]+widths[1]+14;let tx=cx-total/2;
  tags.forEach((tag,i)=>{const w=widths[i];round(tx,tagY,w,story?52:40,24,'#E5E8EB');ctx.fillStyle='#4E5968';ctx.fillText(tag,tx+w/2,tagY+(story?35:27));tx+=w+14;});
  const facts=[`${t.day} · ${hanja[day]}`,`${t.zodiac} · ${zodiac||'—'}`,`${t.mbti} · ${mbti||'—'}`];
  const factY=tagY+(story?94:70),gap=story?14:8,factW=(card.w-(story?64:40)-gap*2)/3,factX=card.x+(card.w-factW*3-gap*2)/2;
  facts.forEach((fact,i)=>{const x=factX+i*(factW+gap);round(x,factY,factW,story?92:74,story?18:14,'#F2F4F6');ctx.fillStyle='#4E5968';ctx.font=`600 ${story?22:17}px Pretendard, sans-serif`;ctx.fillText(fact,x+factW/2,factY+(story?57:46));});
  if(story){ctx.fillStyle='#191F28';ctx.font='700 42px Pretendard, sans-serif';ctx.fillText(t.prompt[0],540,1170);ctx.fillText(t.prompt[1],540,1235);ctx.font='700 30px Pretendard, sans-serif';ctx.fillStyle='#3366FF';ctx.fillText(t.cta,540,card.y+card.h-95);}
  else{ctx.textAlign='left';ctx.fillStyle='#191F28';ctx.font='700 52px Pretendard, sans-serif';ctx.fillText(t.prompt[0],64,300);ctx.fillText(t.prompt[1],64,370);ctx.fillStyle='#4E5968';ctx.font='500 23px Pretendard, sans-serif';ctx.fillText(language==='en'?'A little reading for your next connection.':language==='ja'?'次のつながりのための小さな占い。':'가볍게 이어지는 새로운 인연을 만나보세요.',64,424);round(64,468,492,82,22,'#fff');ctx.fillStyle='#3366FF';ctx.textAlign='center';ctx.font='700 23px Pretendard, sans-serif';ctx.fillText(t.cta,310,520);}
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('공유 카드를 저장할 수 없어요.');
  return new File([blob],story?'blindfriend-share-story.png':'blindfriend-share-x-feed.png',{type:'image/png'});
}
