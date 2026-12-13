// AX-PM MDM 품목 생성·수정 이벤트 수신 엔드포인트.
import { handleMdmItemUpserted } from '@/server/master-sync';

export async function POST(request: Request) {
  return handleMdmItemUpserted(request);
}
