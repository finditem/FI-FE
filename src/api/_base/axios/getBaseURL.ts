import type { InternalAxiosRequestConfig } from "axios";
import { getCoreConfig } from "../config/configureCore";

/**
 * 요청 시점의 API 기본 주소를 반환합니다.
 * @remarks
 * 브라우저는 Next.js rewrites로 프록시되는 "/api"를 씁니다.
 * 서버는 상대 주소에 origin이 없어 Invalid URL이 나므로 `configureCore`의 절대 주소를 쓰고, 비어 있으면 "/api"로 돌아갑니다.
 * @example
 * const baseURL = getBaseURL();
 */
export const getBaseURL = (): string => {
  if (typeof window !== "undefined") return "/api";
  return getCoreConfig().serverBaseURL || "/api";
};

/**
 * 요청에 기본 주소가 없으면 {@link getBaseURL}로 채우는 요청 인터셉터입니다.
 * @remarks
 * axios 인스턴스를 만들 때가 아니라 요청할 때 주소를 정하므로, 모듈이 로드된 뒤에 등록한 설정도 반영됩니다.
 * 요청 인터셉터는 나중에 등록한 것부터 실행되므로 각 인스턴스의 마지막 요청 인터셉터로 등록합니다.
 * @param config - axios가 전달하는 요청 설정입니다.
 * @example
 * authApi.interceptors.request.use(applyBaseURL);
 */
export const applyBaseURL = (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
  config.baseURL ??= getBaseURL();
  return config;
};
