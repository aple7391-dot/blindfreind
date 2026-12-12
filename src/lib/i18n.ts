import { Children, cloneElement, isValidElement, type ReactNode } from 'react';

export type Language = 'ko' | 'en' | 'ja';
const phrases: Record<string, [string, string]> = {
  '블라인드 친구 만들기':['Blind Friend Finder','ブラインド友だち探し'],
  '가볍게 이어지는 새로운 인연':['A simple way to meet someone new','気軽につながる、新しい出会い'],
  '나랑 잘맞는':['Find friends who','気の合う友だちを'], '친구를 찾아보세요':['feel like a great match','見つけよう'],
  '생일과 취향을 살펴보고, 친구와 가볍게 이어져요.':['Find your vibe and make a new connection.','誕生日や好みから、気軽につながろう。'],
  '시작하기':['Get started','はじめる'], '생일은 사주 풀이에만 사용하고 공유 링크에는 공개하지 않아요':['Your birthday is used for your reading only and is not shown on your share link.','誕生日は占いのみに使用し、共有リンクには表示しません。'],
  'STEP 1 · 생일':['STEP 1 · Birthday','STEP 1 · 誕生日'], '사주를 볼게요':['Let’s create your reading','占いを見てみましょう'],
  '생일을 입력해 주세요. 만 19세 이상인지 확인하는 데 사용해요.':['Enter your birthday. We use it to confirm you are 19 or older.','誕生日を入力してください。19歳以上か確認するために使用します。'],
  '개인정보 수집·이용 안내 보기':['View privacy details','個人情報の取り扱いを見る'], '내용을 확인했어요':['I have read this','確認しました'], '다음':['Continue','次へ'],
  'STEP 2 · 취향':['STEP 2 · About you','STEP 2 · あなたについて'], '별자리와 MBTI':['Your sign and MBTI','星座とMBTI'], '성별과 MBTI는 선택이에요.':['Gender and MBTI are optional.','性別とMBTIは任意です。'],
  '선택 안 함':['Prefer not to say','選択しない'], '여성':['Woman','女性'], '남성':['Man','男性'], '기타':['Other','その他'], '건너뛰기':['Skip','スキップ'], '내 카드 만들기':['Create my card','カードを作成'],
  '내 카드':['My card','マイカード'], '나의 친구 찾기 카드':['My friend-finder card','友だち探しカード'], '성별 미입력':['Gender not specified','性別未入力'], '같은 결을 살펴봐요':['Let’s find people on your wavelength','似た雰囲気の人を探そう'],
  '잘 맞는 사람':['People you may click with','相性のよい人'], '근거 ·':['Basis ·','根拠 ·'],'사주 전통 해석을 바탕으로 한 참고용 풀이예요. 사람 사이의 관계를 단정하지 않아요.':['A traditional astrology reading for reference only. It does not define your relationships.','伝統的な占いに基づく参考情報です。人間関係を決めつけるものではありません。'],
  '요즘 나':['Your current vibe','最近のあなた'], '올해 · 새로운 흐름을 천천히 살펴봐요.':['This year · Take your time with new beginnings.','今年 · 新しい流れをゆっくり見てみましょう。'], '이번 달 · 가까운 사람의 도움을 떠올려 봐요.':['This month · Remember the people who support you.','今月 · 身近な人の助けを思い出してみて。'], '우울해지기 쉬울 때 · 사람 만난 뒤 혼자 쉬는 시간도 챙겨요.':['When you feel low · Make time to recharge after socializing.','気分が沈みやすい時 · 人と会った後は一人で休む時間も大切に。'],
  '올해의 연운은 개인별 십성 계산을 준비 중이에요.':['Personal yearly readings are coming soon.','個別の年運は準備中です。'], '절기 월운 참고 문구':['Seasonal monthly reading (for reference)','節気に基づく月運（参考）'], '오행 분포 참고 문구':['Element balance (for reference)','五行バランス（参考）'],
  '행운 힌트':['A little luck','ラッキーヒント'], '색':['Color','色'], '숫자':['Numbers','数字'], '방향':['Direction','方角'], '간이 오행 규칙에 따른 재미용 참고예요.':['For fun, based on a simplified five-element reading.','簡易的な五行ルールに基づく参考情報です。'], '오행 분포':['Five elements','五行バランス'],
  '공유하고 친구 찾기':['Share and find a friend','シェアして友だちを探す'], '공유 완료':['Shared','シェアしました'], '친구와 연결해 볼까요?':['Want to meet someone new?','誰かとつながってみませんか？'],
  '랜덤 연결을 신청하면 같은 방식으로 친구를 찾는 사람이 생겼을 때 두 분에게 서로의 SNS 아이디를 이메일로 보내드려요.':['Opt in to a random connection. If someone with the same preferences joins, we’ll email both of you each other’s social handles.','ランダム接続に申し込むと、同じ条件の人が見つかった際に、お互いのSNS IDをメールでお知らせします。'],
  '연결 신청은 선택이에요. 두 사람 모두 신청했을 때만 이메일과 SNS 아이디를 서로 전달합니다.':['Joining is optional. We share email addresses and social handles only when both people opt in.','申し込みは任意です。双方が同意した場合のみ、メールアドレスとSNS IDをお互いに共有します。'], '랜덤 연결 신청':['Request a random connection','ランダム接続に申し込む'], '나중에 하기':['Maybe later','あとで'],
  '친구에게 연락을 받을 곳':['Where friends can reach you','連絡先を入力'], '같은 플랫폼과 찾는 사이를 고른 신청자끼리 연결해요.':['We match people who choose the same platform and connection type.','同じSNSと希望する関係を選んだ人同士をつなぎます。'], 'X 아이디':['X username','Xユーザー名'], '인스타그램 아이디':['Instagram username','Instagramユーザー名'], '이메일':['Email','メールアドレス'], '찾는 사이':['Looking for','希望する関係'], '서로 신청이 확인되면 내 이메일과 아이디를 상대에게 보내는 데 동의해요':['If we match, I agree to share my email and social handle with the other person.','マッチした場合、メールアドレスとSNS IDを相手に共有することに同意します'], '신청 중…':['Sending…','送信中…'], '랜덤 연결 신청 완료':['Submit request','申し込む'],
  '이용 안내':['Notice','ご案内'], '만 19세 이상만 이용할 수 있어요':['You must be 19 or older to use this service.','このサービスは19歳以上の方がご利用いただけます。'], '입력한 생일로는 이용 연령을 확인할 수 없어요. 생일을 다시 확인해 주세요.':['We could not verify your age from that birthday. Please check it and try again.','入力した誕生日では年齢を確認できませんでした。誕生日をご確認ください。'], '생일 다시 입력':['Re-enter birthday','誕生日を再入力'], '처음으로 돌아가기':['Back to start','最初に戻る'],
  '링크를 공유한 친구가':['A friend shared this link','リンクをシェアした友だちが'], '친구를 찾고 있어요':['is looking for a friend','友だちを探しています'], '나랑은 합 몇 점일까요?':['How well might we get along?','私との相性はどうかな？'], '공유한 친구':['Your friend','シェアした友だち'], '친구의 사주 정보':['Your friend’s reading','友だちの占い情報'], '내 생일과 MBTI를 입력해 풀이를 확인해 보세요.':['Enter your birthday and MBTI to see your reading.','誕生日とMBTIを入力して占いを見てみましょう。'], '생년월일':['Birthday','生年月日'], 'MBTI':['MBTI','MBTI'], '나랑 합 확인하기':['See our compatibility','相性を見る'], '나도 친구 찾기 시작':['Find a friend too','あなたも友だちを探す'],
  '링크를 공유한 친구와':['With the friend who shared this link','リンクをシェアした友だちと'], '나랑은 어떨까요?':['how might we get along?','相性はどうかな？'], '사주·MBTI·별자리를 바탕으로 한 참고용 풀이':['A for-fun reading based on astrology, MBTI, and zodiac signs.','占い・MBTI・星座に基づく参考情報です。'], '친구와의 결과':['Your result together','二人の結果'], '합 점수':['Compatibility','相性'], '점수 기준을 확정한 뒤 표시할게요.':['A score will appear once the scoring method is finalized.','スコア基準が決まり次第、表示します。'], '결과 공유하고 말 걸기':['Share your result and say hello','結果をシェアして話しかける'],
  '친구에게 공유하기':['Share with a friend','友だちにシェア'], 'X 피드':['X feed','Xフィード'], '인스타 스토리':['Instagram Story','Instagramストーリーズ'], '개인정보 수집·이용 동의':['Privacy notice','個人情報の取り扱い'], '서비스 이용 전 내용을 확인해 주세요.':['Please review this before using the service.','ご利用前に内容をご確認ください。'], '수집 항목':['Information collected','取得する情報'], '이용 목적':['How we use it','利用目的'], '보관 및 처리 업체':['Storage and service providers','保管と委託先'], '확인했어요':['Got it','確認しました'],
  '양력':['Solar','西暦'], '음력':['Lunar','旧暦'], '윤달이에요':['Leap month','閏月'], '태어난 시간':['Time of birth','出生時刻'], '잘 모르겠어요':['I’m not sure','わからない'], '별자리 미입력':['No zodiac sign','星座未入力'], 'MBTI 미입력':['No MBTI','MBTI未入力'], '생년':['Year','年'], '월':['Month','月'], '일':['Day','日'], '성별':['Gender','性別'], '인스타그램':['Instagram','Instagram'],
  '목':['Wood','木'], '화':['Fire','火'], '토':['Earth','土'], '금':['Metal','金'], '수':['Water','水'], '동쪽':['East','東'], '남쪽':['South','南'], '가운데':['Center','中央'], '서쪽':['West','西'], '북쪽':['North','北'],
  '염소자리':['Capricorn','山羊座'], '물병자리':['Aquarius','水瓶座'], '물고기자리':['Pisces','魚座'], '양자리':['Aries','牡羊座'], '황소자리':['Taurus','牡牛座'], '쌍둥이자리':['Gemini','双子座'], '게자리':['Cancer','蟹座'], '사자자리':['Leo','獅子座'], '처녀자리':['Virgo','乙女座'], '천칭자리':['Libra','天秤座'], '전갈자리':['Scorpio','蠍座'], '사수자리':['Sagittarius','射手座'],
  '갑목':['Jia Wood','甲木'], '을목':['Yi Wood','乙木'], '병화':['Bing Fire','丙火'], '정화':['Ding Fire','丁火'], '무토':['Wu Earth','戊土'], '기토':['Ji Earth','己土'], '경금':['Geng Metal','庚金'], '신금':['Xin Metal','辛金'], '임수':['Ren Water','壬水'], '계수':['Gui Water','癸水'],
  '큰 나무':['Tall tree','大きな木'], '풀잎':['Leaf','草の葉'], '한여름 태양':['Summer sun','真夏の太陽'], '밤길 촛불':['Candlelight','夜道のろうそく'], '넓은 산':['Wide mountain','広い山'], '기름진 들판':['Fertile field','豊かな野原'], '단단한 쇠':['Strong steel','硬い鋼'], '반짝이는 보석':['Bright gem','輝く宝石'], '넓은 바다':['Wide ocean','広い海'], '봄비':['Spring rain','春の雨'],
  '흰색·은색':['White · Silver','白・銀'], '검정·남색':['Black · Navy','黒・紺'], '초록':['Green','緑'], '빨강':['Red','赤'], '노랑':['Yellow','黄'], '친구와 가볍게 이어지는 새로운 인연':['A simple way to meet someone new','気軽につながる、新しい出会い'],
  '개인정보 안내를 확인해 주세요.':['Please review the privacy notice.','個人情報の取り扱いをご確認ください。'], '생년월일을 입력해 주세요.':['Please enter your birthday.','生年月日を入力してください。'], '생년월일을 확인해 주세요.':['Please check your birthday.','生年月日をご確認ください。'], 'SNS 아이디를 입력해 주세요.':['Please enter your social handle.','SNS IDを入力してください。'], 'SNS 아이디를 확인해 주세요.':['Please check your social handle.','SNS IDをご確認ください。'], '이메일 주소를 확인해 주세요.':['Please check your email address.','メールアドレスをご確認ください。'], '랜덤 연결 정보 공유에 동의해 주세요.':['Please agree to share your information if matched.','マッチ時の情報共有に同意してください。'], '생년월일 정보를 확인할 수 없어요.':['Birthday information is unavailable.','生年月日情報を確認できません。'], '만 19세 이상만 이용할 수 있어요.':['You must be 19 or older to use this service.','このサービスは19歳以上の方がご利用いただけます。'], '공유를 완료하지 못했어요.':['Could not share. Please try again.','シェアできませんでした。もう一度お試しください。'], '랜덤 연결 서버가 아직 연결되지 않았어요. Vercel/Supabase 설정을 완료한 뒤 신청할 수 있어요.':['Random connections are not set up yet. Please finish the Vercel/Supabase setup first.','ランダム接続はまだ設定されていません。Vercel/Supabaseの設定後にお申し込みください。'], '서로 연결을 신청한 친구가 있어 두 분께 이메일을 보냈어요.':['You both opted in. We emailed you each other’s details.','双方が申し込んだため、お互いの情報をメールでお知らせしました。'], '신청을 저장했어요. 조건이 맞는 친구도 신청하면 두 분께 이메일을 보낼게요.':['Your request is saved. We’ll email both of you if someone with the same preferences joins.','申し込みを受け付けました。同じ条件の方が申し込むと、双方にメールでお知らせします。'], '신청을 저장하지 못했어요.':['Could not save your request.','申し込みを保存できませんでした。'],
  '친구':['Friend','友だち'], '연애상담 메이트':['Dating advice buddy','恋愛相談仲間'], '덕질 메이트':['Fandom buddy','推し活仲間'], '랜덤 인맥':['Random connection','ランダムなつながり'],
  '음악':['Music','音楽'], '영화·드라마':['Movies · TV','映画・ドラマ'], '게임':['Games','ゲーム'], '애니·웹툰':['Anime · Webtoons','アニメ・ウェブトゥーン'], '여행':['Travel','旅行'], '책':['Books','本'], '맛집':['Food spots','グルメ'], '일상':['Everyday life','日常'],
  '관심사':['Interests','興味'], '선택':['Optional','任意'], '생일만 넣으면 10초 · 입력한 정보는 저장되지 않아요':['Just your birthday · 10 seconds · Your info is not saved','誕生日だけ · 10秒 · 入力情報は保存されません'], '이런 친구를 찾아요':['Looking for a friend like this','こんな友だちを探しています'], '예시 문장을 복사했어요.':['Message copied.','メッセージをコピーしました。'],
  '블라인드 친구 만들기에서 우리 합 좋다고 떠서요':['The app says we might get along, so I wanted to say hi!','相性がよさそうと出たので、挨拶してみました！'], '사주 궁합 보다가 연락드려요, 가볍게 수다 어때요?':['Our readings looked compatible. Want to chat sometime?','占いの相性がよさそうでした。気軽にお話ししませんか？'], '블라인드 친구 만들기 결과 보고 말 걸어봐요':['I saw our result and thought I’d say hello.','結果を見て、話しかけてみようと思いました。'], '오행 궁합이 꽤 잘 나왔대요, 친구 해볼래요?':['Our five-element match looks good. Want to be friends?','五行の相性がよさそうです。友だちになりませんか？'], '나랑 잘맞는 친구 찾기 하다가 연락드려요!':['I’m looking for a friend who gets me. Want to connect?','気の合う友だちを探しています。つながりませんか？'],
};

export function tr(text: string, language: Language): string {
  if (language === 'ko') return text;
  const leading = text.match(/^\s*/)?.[0] ?? '';
  const trailing = text.match(/\s*$/)?.[0] ?? '';
  const key = text.trim();
  const exact = phrases[key];
  return exact ? `${leading}${exact[language === 'en' ? 0 : 1]}${trailing}` : text;
}

export function translateTree(node: ReactNode, language: Language): ReactNode {
  if (typeof node === 'string') return tr(node, language);
  if (Array.isArray(node)) return node.map((child) => translateTree(child, language));
  if (!isValidElement(node)) return node;
  const props = node.props as Record<string, unknown>;
  const nextProps: Record<string, unknown> = {};
  if (typeof node.type === 'string') {
    if ('children' in props) nextProps.children = Children.map(props.children as ReactNode, (child) => translateTree(child, language));
    for (const key of ['placeholder', 'title', 'aria-label']) if (typeof props[key] === 'string') nextProps[key] = tr(props[key] as string, language);
  } else {
    nextProps.lang = language;
  }
  return cloneElement(node, nextProps);
}
