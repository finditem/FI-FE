import type { SortFilterValue } from "@/components";
import type { ItemStatus, PostType } from "@/types";

export interface PostSearchQueryParams {
  /** 지역 필터. 비어 있으면 전체 지역이다. */
  address?: string;
  /** 한 번에 받을 개수 (default: 10) */
  size?: number;
  postType?: PostType;
  /** 찾음 여부 필터. 빈 문자열이면 전체다. (default: "") */
  postStatus?: ItemStatus | "";
  category?: string;
  /** (default: "LATEST") */
  sortType?: SortFilterValue;
}

/**
 * `/posts/search`에 붙일 쿼리 문자열을 만듭니다.
 *
 * @remarks
 * 서버는 `address`, `size`, `postStatus`, `sortType`을 항상 받기 때문에 값이 비어 있어도 키를 넣습니다.
 * `postType`과 `category`는 값이 있을 때만 넣습니다. 목록 조회와 개수 조회가 같은 조건으로 서버를
 * 부르도록 두 훅이 이 함수를 함께 씁니다.
 *
 * @example
 * ```ts
 * buildPostSearchQuery({ postType: "LOST", size: 1 });
 * // "address=&size=1&postStatus=&sortType=LATEST&postType=LOST"
 * ```
 */
export const buildPostSearchQuery = ({
  address,
  size = 10,
  postType,
  postStatus = "",
  category,
  sortType = "LATEST",
}: PostSearchQueryParams) => {
  const params = new URLSearchParams();
  params.set("address", address ?? "");
  params.set("size", String(size));
  params.set("postStatus", postStatus);
  params.set("sortType", sortType);

  if (postType) params.set("postType", postType);
  if (category) params.set("category", category);

  return params.toString();
};
