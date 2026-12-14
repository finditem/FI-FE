import { configureCore } from "@/api/_base/config/configureCore";
import { isProtectedRoute } from "@/utils/isProtectedRoute/isProtectedRoute";
import { getSessionExpiredLoginUrl } from "@/utils/getSessionExpiredLoginUrl/getSessionExpiredLoginUrl";

// 서버는 src/app/[locale]/layout.tsx, 브라우저는 src/providers/QueryProviders.tsx가 이 파일을 import합니다.
// Jest(jest.setup.ts)와 Storybook(.storybook/preview.ts)도 같은 설정을 씁니다.
configureCore({
  serverBaseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
  isProtectedPath: isProtectedRoute,
  getSessionExpiredLoginUrl,
  realtimeBaseURL: process.env.NEXT_PUBLIC_API_URL || undefined,
  isMocking: process.env.NEXT_PUBLIC_API_MOCKING === "enabled",
});
