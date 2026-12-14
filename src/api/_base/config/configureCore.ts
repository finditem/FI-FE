/**
 * 공유 패키지 코드가 앱에서 넘겨받아야 하는 설정입니다.
 * @author junyeol
 */
export interface CoreConfig {
  /**
   * 서버(SSR, Route Handler)에서 쓰는 API 절대 주소입니다. 브라우저는 항상 앱의 rewrites를 거치는 "/api"를 씁니다.
   * @author junyeol
   */
  serverBaseURL: string;
  /**
   * 세션이 만료됐을 때 로그인 화면으로 보내야 하는 경로인지 판단합니다.
   * @author junyeol
   */
  isProtectedPath: (pathname: string) => boolean;
  /**
   * 세션 만료 시 이동할 로그인 URL을 만듭니다.
   * @author junyeol
   */
  getSessionExpiredLoginUrl: (pathname: string, search: string) => string;
  /**
   * 운영 브라우저에서 채팅(STOMP)과 알림(SSE)이 연결하는 API 절대 주소입니다. 없으면 원격 연결을 하지 않습니다.
   * @author junyeol
   */
  realtimeBaseURL?: string;
  /**
   * MSW mock 모드 여부이며, true면 웹 푸시 서비스 워커를 등록하지 않습니다.
   * @author junyeol
   */
  isMocking: boolean;
}

let coreConfig: CoreConfig | undefined;

/**
 * 앱의 설정을 등록합니다.
 * @remarks
 * 서버와 브라우저가 각각 한 번씩 등록해야 하므로 `src/core.config.ts`를 양쪽 진입점에서 import합니다.
 * 다시 호출하면 마지막 설정으로 바뀝니다.
 * @param config - 앱이 넘기는 주소, 라우트 판단 함수, mock 여부입니다.
 * @author junyeol
 * @example
 * configureCore({ serverBaseURL, isProtectedPath, getSessionExpiredLoginUrl, isMocking: false });
 */
export function configureCore(config: CoreConfig): void {
  coreConfig = config;
}

/**
 * 등록된 설정을 반환합니다.
 * @remarks 설정을 등록하기 전에 부르면 진입점에서 `@/core.config` import가 빠졌다는 뜻이므로 에러를 던집니다.
 * @author junyeol
 * @example
 * const { isProtectedPath } = getCoreConfig();
 */
export function getCoreConfig(): CoreConfig {
  if (!coreConfig) throw new Error("configureCore가 호출되지 않았습니다.");
  return coreConfig;
}
