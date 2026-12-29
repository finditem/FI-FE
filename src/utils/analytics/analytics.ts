import { trackingEvent } from "../trackingEvent/trackingEvent";
import { PostType } from "@/types";

export type PostAnalyticsType = "분실물" | "습득물";

/**
 * 사용자가 분실물 또는 습득물 게시글 등록을 최종 완료했을 때 호출합니다.
 * @remarks 반드시 게시글 등록 API 요청이 성공(200 OK)한 시점에 실행되어야 합니다.
 * @param type - 등록 완료된 글 종류 ('분실물' 또는 '습득물')
 */
export const trackPostComplete = (type: PostAnalyticsType) =>
  trackingEvent("post_complete", { item_type: type });

/** 검색 대상. 홈 위치 검색은 `location`, 목록 게시글 검색은 `item`입니다. */
export type SearchType = "location" | "item";

/**
 * 결과 이벤트를 아직 보내지 않은 마지막 검색입니다.
 * `search_results`를 `search`로 기록된 검색의 첫 응답에만 1회 보내기 위해 둡니다.
 */
let pendingSearch: { searchType: SearchType; keyword: string } | null = null;

/**
 * 사용자가 검색창에 키워드를 입력하고 검색을 실행했을 때 호출합니다.
 * @remarks GA4 표준 규격(search 이벤트명 및 search_term 파라미터명)을 준수합니다.
 * @param keyword - 사용자가 입력한 실제 검색어 (예: '지갑', '에어팟')
 * @param searchType - 검색 대상
 */
export const trackSearch = (keyword: string, searchType: SearchType) => {
  pendingSearch = { searchType, keyword };
  trackingEvent("search", { search_term: keyword, search_type: searchType });
};

/**
 * 검색 결과를 정상적으로 받았을 때 결과 유무를 보냅니다.
 * @remarks
 * - 직전에 `trackSearch`로 기록한 검색과 대상, 검색어가 같을 때만 1회 전송합니다.
 * - 따라서 추가 로딩, 재요청, 이전 검색의 늦은 응답, URL로 복원된 검색은 전송되지 않습니다.
 * - 오류 응답에서는 호출하지 않습니다.
 * @param searchType - 검색 대상
 * @param keyword - 결과를 받은 검색어. `trackSearch`에 넘긴 값과 같아야 합니다.
 * @param hasResults - 결과가 1건 이상인지 여부
 */
export const trackSearchResults = (
  searchType: SearchType,
  keyword: string,
  hasResults: boolean
) => {
  if (pendingSearch?.searchType !== searchType || pendingSearch.keyword !== keyword) return;

  pendingSearch = null;
  trackingEvent("search_results", {
    search_type: searchType,
    has_results: hasResults ? "yes" : "no",
  });
};

export type LoginButtonLocation = "mypage" | "guest_modal" | "find_pw" | "login_email_select";

/**
 * 로그인 페이지로 진입시키는 버튼을 클릭했을 때 호출합니다.
 * @param location - 버튼이 위치한 화면/컴포넌트
 */
export const trackClickLoginButton = (location: LoginButtonLocation) =>
  trackingEvent("click_login_button", { location });

export type LoginAttemptMethod = "email";

/**
 * 실제 로그인을 시도했을 때(이메일 로그인 제출) 호출합니다.
 * @param method - 로그인 시도 방식
 */
export const trackLoginAttempt = (method: LoginAttemptMethod) =>
  trackingEvent("login_attempt", { method });

/**
 * 카카오 로그인 버튼을 클릭했을 때 호출합니다.
 * @remarks 현재 카카오 로그인은 리다이렉트 없이 처리됩니다. 추후 클릭 즉시
 * 카카오 인증 페이지로 리다이렉트되어 이벤트 전송이 끊길 수 있는 흐름으로 바뀔 것을
 * 대비해, gtag 요청을 navigator.sendBeacon으로 보내도록 transport_type을 지정해 둡니다.
 */
export const trackClickKakaoLogin = () =>
  trackingEvent("click_kakao_login", { transport_type: "beacon" });

/**
 * 애플 로그인 버튼을 클릭했을 때 호출합니다.
 * @remarks 현재 애플 로그인은 리다이렉트 없이 alert만 표시됩니다. 추후 클릭 즉시
 * 애플 인증 페이지로 리다이렉트되어 이벤트 전송이 끊길 수 있는 흐름으로 바뀔 것을
 * 대비해, gtag 요청을 navigator.sendBeacon으로 보내도록 transport_type을 지정해 둡니다.
 */
export const trackClickAppleLogin = () =>
  trackingEvent("click_apple_login", { transport_type: "beacon" });

export type SearchBarLocation = "home" | "list";

/**
 * 검색창을 클릭(포커스)했을 때 호출합니다.
 * @param location - 검색창이 위치한 화면
 */
export const trackClickSearchBar = (location: SearchBarLocation) =>
  trackingEvent("click_search_bar", { location });

export type ItemTypeLabel = "lost" | "found";

const ITEM_TYPE_LABEL = {
  LOST: "lost",
  FOUND: "found",
} as const satisfies Record<PostType, ItemTypeLabel>;

/** `PostType`("LOST" | "FOUND")을 GA4 이벤트 파라미터 값("lost" | "found")으로 변환합니다. */
export const toItemTypeLabel = (postType: PostType): ItemTypeLabel => ITEM_TYPE_LABEL[postType];

/**
 * 게시글 목록에서 카드를 클릭했을 때 호출합니다.
 * @param postType - 게시글 종류
 */
export const trackClickItemCard = (postType: ItemTypeLabel) =>
  trackingEvent("click_item_card", { post_type: postType });

/**
 * 게시글 상세 페이지에 진입했을 때 호출합니다.
 * @param postType - 게시글 종류
 */
export const trackViewItemDetail = (postType: ItemTypeLabel) =>
  trackingEvent("view_item_detail", { post_type: postType });

export type WriteButtonLocation = "home" | "list";

/**
 * 글쓰기 페이지로 진입시키는 버튼을 클릭했을 때 호출합니다.
 * @param location - 버튼이 위치한 화면
 */
export const trackClickWriteButton = (location: WriteButtonLocation) =>
  trackingEvent("click_write_button", { location });

/**
 * 게시글 등록 버튼을 눌러 최종 제출했을 때 호출합니다.
 * @param postType - 등록한 게시글 종류
 * @param category - 게시글 카테고리
 */
export const trackSubmitItem = (postType: ItemTypeLabel, category: string) =>
  trackingEvent("submit_item", { post_type: postType, category });

/**
 * 새 글 작성 폼이 준비됐을 때 작성 플로우마다 1회 호출합니다.
 * @remarks 수정 화면과 위치 선택 화면에서 돌아온 경우는 호출하지 않습니다. 비로그인 사용자는 작성 화면에 들어오기 전에 로그인으로 이동합니다.
 * @param postType - 작성할 게시글 종류
 */
export const trackPostStart = (postType: ItemTypeLabel) =>
  trackingEvent("post_start", { post_type: postType });

/**
 * 게시글 작성 중 이미지를 첨부했을 때 호출합니다.
 * @param imageCount - 이번 첨부로 추가된 이미지 수
 * @param postType - 작성 중인 게시글 종류
 */
export const trackUploadImage = (imageCount: number, postType: ItemTypeLabel) =>
  trackingEvent("upload_image", { image_count: imageCount, post_type: postType });

/**
 * 게시글 작성 중 위치 등록을 클릭했을 때 호출합니다.
 * @param postType - 작성 중인 게시글 종류
 */
export const trackClickLocation = (postType: ItemTypeLabel) =>
  trackingEvent("click_location", { post_type: postType });

/**
 * 게시글 작성을 뒤로 가기/취소로 중단했을 때 호출합니다.
 * @param postType - 작성 중이던 게시글 종류
 */
export const trackWriteAbandon = (postType: ItemTypeLabel) =>
  trackingEvent("write_abandon", { post_type: postType });

export type PoliceShortcutLocation = "home";

/**
 * 경찰청 분실물(112) 바로가기 버튼을 클릭했을 때 호출합니다.
 * @param location - 버튼이 위치한 화면
 */
export const trackClick112LostItem = (location: PoliceShortcutLocation) =>
  trackingEvent("click_112_lost_item", { location });

/** 가입 방식. 이메일 가입은 `email`, 소셜 가입은 로그인한 제공자입니다. */
export type SignUpMethod = "email" | "kakao" | "apple";

/**
 * 회원가입을 최종 완료했을 때 호출합니다.
 * @remarks
 * - GA4 권장 이벤트 규격(sign_up 이벤트명 및 method 파라미터명)을 준수합니다.
 * - 소셜 가입은 별도 가입 화면이 없어 신규 가입자가 약관 동의를 마친 시점에 호출합니다.
 * - 호출 직후 화면이 이동하므로 전송이 끊기지 않도록 transport_type을 beacon으로 지정합니다.
 * @param method - 가입 방식
 */
export const trackSignUp = (method: SignUpMethod) =>
  trackingEvent("sign_up", { method, transport_type: "beacon" });

/** 회원가입 폼으로 진입하는 링크/버튼을 클릭했을 때 호출합니다. */
export const trackClickSignupStart = () => trackingEvent("click_signup_start");

/** 지도 칩 값. 선택된 칩이 없으면 `all`입니다. */
export type MapCategory = "all" | "lost" | "found" | "popup" | "cafe" | "restaurant";

/**
 * 사용자가 홈 검색창 아래 지도 칩을 직접 선택하거나 해제했을 때 호출합니다.
 * @remarks
 * - 광고 링크 진입 시 URL로 자동 선택된 칩이나 뒤로가기 복원은 집계하지 않도록 클릭에서만 호출합니다.
 * - 피드 시트 안 게시글 필터(모두보기, 분실물, 습득물)로 상단 칩 선택이 바뀔 때도 호출합니다.
 * @param fromCategory - 변경 전 칩
 * @param toCategory - 변경 후 칩. 해제하면 `all`입니다.
 */
export const trackSelectMapCategory = (fromCategory: MapCategory, toCategory: MapCategory) =>
  trackingEvent("select_map_category", { from_category: fromCategory, to_category: toCategory });
