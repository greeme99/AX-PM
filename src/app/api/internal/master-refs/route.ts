// AX-PM 표준 기준정보(MDM 품목·HRP 인사/부서) 캐시 조회 엔드포인트.
import { handleListMasterRefs } from '@/server/master-sync';

export async function GET() {
  return handleListMasterRefs();
}
