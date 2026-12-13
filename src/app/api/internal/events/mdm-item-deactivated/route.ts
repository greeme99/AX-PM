// AX-PM MDM 품목 비활성화 이벤트 수신 엔드포인트.
import { handleMdmItemDeactivated } from '@/server/master-sync';

export async function POST(request: Request) {
  return handleMdmItemDeactivated(request);
}
