import type { NextRequest } from "next/server";
import { vworldRouteGET } from "@finditem/core/next";

// 주소 검색 핸들러는 공유 패키지에 있습니다. API 키는 서버 환경 변수에서 읽어 넘깁니다.
export const GET = (request: NextRequest) => vworldRouteGET(request, process.env.VWORLD_API_KEY);
