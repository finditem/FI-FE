import { PostType } from "@/types";

/** 지도에서 보고 있는 위치. 줌은 네이버 기준(클수록 확대)이고, 훅이 서버 레벨로 바꿔 보낸다. */
export interface MapView {
  latLng: { lat: number; lng: number };
  mapZoom: number;
}

/** 지도 게시글 목록의 필터. 값이 없는 항목은 서버에 보내지 않는다. */
export interface MapPostFilter {
  postType?: PostType;
  postStatus?: string;
  /** 서버가 받는 대문자 분류 값 */
  category?: string;
  keyword?: string;
}
