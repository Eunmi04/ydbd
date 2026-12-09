# ydbd

택시 동승 Expo 앱과 경로 API, Supabase 백엔드 스키마를 관리합니다.

## 구성

- `mobile/`: Expo Router 앱
- `mobile/route-api/`: 카카오 길찾기 프록시 API
- `supabase/`: SQL 마이그레이션, seed 및 DB 테스트
- `docs/`: API 계약, 스키마, 운영·시연 문서

## 로컬 실행

Node.js 22.13 이상이 필요합니다.

```sh
cd mobile
npm ci
npm start
```

웹은 `npm run web`, Android는 `npm run android`로 실행합니다. route API는 `cd mobile/route-api && npm install && npm start`로 구동합니다.

## 환경변수

`mobile/.env.example`을 `mobile/.env`로 복사하고 Supabase URL/anon key, Kakao Map JS key 및 route API URL을 설정하세요. 로컬 mock 인증을 명시적으로 쓸 때만 `EXPO_PUBLIC_ENABLE_MOCK_AUTH=true`로 바꿉니다. `service_role` 또는 카카오 REST secret은 앱 환경변수에 넣지 않습니다. 경로 API는 `mobile/route-api/.env.example`을 참고해 서버 환경에 `KAKAO_REST_API_KEY`를 설정합니다.

## 확인

```sh
cd mobile
npm run typecheck
npm run lint
node --test tests/*.test.mjs
```

Supabase SQL 적용 전 `docs/api-contracts.md`와 마이그레이션 적용 순서를 확인하세요.
