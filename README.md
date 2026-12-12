# 블라인드 친구 만들기

나랑 잘맞는 친구를 찾아보는 모바일 우선 웹 앱입니다. SNS 아이디(X 또는 Instagram)와 관심사를 바탕으로 공유 링크를 만들고, 링크로 온 친구가 대화를 시작할 수 있도록 설계했습니다.

## 실행

```sh
npm install
cp .env.example .env.local
npm run dev
```

환경 변수: `VITE_SITE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. 배포 전 Vercel 프로젝트의 `VITE_SITE_URL`에 실제 도메인을 설정해야 합니다.

## 현재 구현 상태

- 흰색 테마, 반응형 시작 화면, 만 19세 확인 바텀시트
- X/Instagram 아이디 입력과 선택형 생일·MBTI·관심사 단계
- 개인 공유 경로 `/c/:id`, 링크 복사와 모바일 파일 공유/X 게시물 작성 진입
- 생일 정보는 공유 카드에 넣지 않음
- `lunar-javascript`를 통한 출생 입력의 사주 변환

## 배포 전 완료가 필요한 항목

- 사용자별 OG 이미지 엔드포인트와 실제 호스팅 저장소 연결
- Supabase 스키마와 플랫폼별 엔트리 저장, 방문자 매칭 API 연결
- 02_리서치_그록/research_saju.md 검토 후 궁합 점수·근거 확정
- 이메일 인증·삭제 플로우 및 법률 검토

궁합 점수는 확인된 리서치 근거가 아직 없어 현재 계산하거나 임의로 표시하지 않습니다.
