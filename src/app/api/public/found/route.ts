import type { NextRequest } from "next/server";
import { publicFoundRouteGET } from "@finditem/core/next";

// 경찰청 습득물 조회 핸들러는 공유 패키지에 있습니다. API 키는 서버 환경 변수에서 읽어 넘깁니다.
export const GET = (request: NextRequest) =>
  publicFoundRouteGET(request, process.env.PUBLIC_DATA_PORTAL_API_KEY);
