/**
 * 로그아웃 API 호출 전 푸시 구독 해제(DELETE) 대기 상한(ms)
 * 초과 시 로그아웃은 진행하며, 이미 세션이 끊긴 뒤에는 구독 해제가 실패할 수 있습니다.
 *
 * @author hyungjun
 */
export const WEB_PUSH_UNSUBSCRIBE_BEFORE_LOGOUT_TIMEOUT_MS = 4_000;
