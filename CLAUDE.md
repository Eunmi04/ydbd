# 저장소 작업 규칙

- `mobile/AGENTS.md`와 `docs/api-contracts.md`를 먼저 읽고 해당 지침과 API 계약을 준수한다.
- 비밀번호 검증은 프론트엔드와 백엔드 양쪽에서 수행한다. 클라이언트 검증은 UX 보조이며 서버 검증을 대체하지 않는다.
- 비밀 키(service role, Kakao REST key 등)를 클라이언트 코드나 `EXPO_PUBLIC_` 환경변수에 노출하지 않는다.
- 금전·포인트 및 권한 변경은 DB 트랜잭션으로 처리하고 RLS와 검증된 RPC를 적용한다.
- `main`에 직접 push하지 않는다. 작업 브랜치에서 변경을 검토하고 CI 통과 후 PR로 병합한다.
