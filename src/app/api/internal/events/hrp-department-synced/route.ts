// AX-PM HRP 부서 동기화 이벤트 수신 엔드포인트.
import { handleHrpSynced } from '@/server/master-sync';

export async function POST(request: Request) {
  return handleHrpSynced(request, 'DEPARTMENT');
}
