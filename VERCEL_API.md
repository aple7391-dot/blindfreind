# Vercel API 연결 정보

이 프로젝트의 배포는 이미 연결된 GitHub 저장소를 통해 Vercel이 자동 처리합니다. 일반적인 코드 반영에는 별도 API 토큰이 필요하지 않습니다.

Vercel API를 이용해 프로젝트 설정을 읽거나 배포를 직접 제어할 때는 Vercel REST API를 사용합니다.

- API base URL: `https://api.vercel.com`
- 인증: `Authorization: Bearer <VERCEL_ACCESS_TOKEN>`
- 토큰 관리: [Vercel Account Tokens](https://vercel.com/account/tokens)
- 프로젝트 조회: `GET /v9/projects/blindfreind?teamId=<TEAM_ID>` (팀 slug를 쓰는 경우 `slug=<TEAM_SLUG>`)
- 새 배포 생성: `POST /v13/deployments`
- 프로젝트 환경 변수 등록: [Create Environment Variables](https://vercel.com/docs/rest-api/projects/create-one-or-more-environment-variables)
- 프로젝트 조회: [Find a Project](https://vercel.com/docs/rest-api/projects/find-a-project-by-id-or-name)
- 배포 생성: [Create a Deployment](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment)

예시:

```sh
curl 'https://api.vercel.com/v9/projects/blindfreind?teamId=$VERCEL_TEAM_ID' \
  -H "Authorization: Bearer $VERCEL_TOKEN"
```

토큰은 브라우저 코드, 저장소, `.env` 커밋 파일에 넣지 않습니다. 자동화가 실제 API 호출을 해야 하는 경우에만 Vercel 프로젝트의 CI/배포 비밀 변수에 `VERCEL_TOKEN`으로 설정합니다. API 토큰을 사용자에게 요청하거나 이 문서에 저장하지 않습니다.

랜덤 연결 흐름은 현재 Vercel API 대신 Supabase Edge Function을 통해 처리하도록 앱이 구성돼 있습니다. Vercel은 정적 프런트엔드를 배포하고, 비밀이 필요한 매칭·메일 API 키는 서버 측 Supabase 함수 환경 변수에 보관합니다.
