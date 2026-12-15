# AX-PM

AX-PM은 연구개발·특허·프로젝트 Gate 관리, Claim Chart, 설계 Revision 영향 분석 및 역할별 승인 흐름을 관리하는 프로젝트/특허 관리(PM) 모듈이다.

## 구성 및 스택

| 항목 | 구성 |
|---|---|
| Fullstack Web & API | Next.js 16 (App Router) · TypeScript (`:3005`) |
| Database | 중앙 PostgreSQL(`:15432`) `axedp` 내 전용 스키마 `pm` (로컬 단독 데모 시 `local.db` 호환) |
| Master Sync | MDM 품목(`pm.pm_item_references`) 및 HRP 부서·사원(`pm.pm_hr_references`) 실시간 이벤트 동기화 (`company_code = AX`) |

## 실행 및 검증

```bash
# 개발 서버 기동 (:3005)
DATABASE_URL="postgresql://greeme:CHANGE_ME@127.0.0.1:15432/axedp?schema=pm" npm run dev

# 타입체크 · 단위 테스트 · 프로덕션 빌드
npm run typecheck
npm test
npm run build
```

E2E 테스트(`e2e/demo-flow.spec.ts`) 및 상세 설계 문서는 `docs/`와 `00_문서목록_및_추적성.md`를 참고한다.
