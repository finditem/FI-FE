import { PUBLIC_CATEGORY_CODES } from "@/constants";

export interface PublicDataUrlParams {
  /** 분실물(`lost`)과 습득물(`found`)은 주소와 지역 파라미터 이름이 서로 다르다. */
  type: "lost" | "found";
  /** 경찰청 물품 분류 코드. 목록에 없는 값은 보내지 않는다. */
  category?: string;
  /** 경찰청 지역 코드 */
  region?: string;
  /** 물품명 검색어 */
  keyword?: string;
  /** 한 번에 받을 개수. 기본값 10 */
  numOfRows?: number;
}

/**
 * 경찰청 유실물 API(`/public/lost`, `/public/found`)를 부를 주소를 만듭니다.
 *
 * @remarks
 * 경찰청 API는 분실물과 습득물의 지역 파라미터 이름이 다릅니다(`LST_LCT_CD`, `N_FD_LCT_CD`).
 * 목록 훅과 개수 훅이 같은 조건으로 부르도록 한 곳에서 만듭니다. 페이지 번호는 붙이지 않습니다.
 *
 * @param params - 조회 조건
 *
 * @returns 쿼리 문자열까지 붙은 상대 주소
 *
 * @example
 * ```ts
 * buildPublicDataUrl({ type: "found", region: "LCA000", numOfRows: 1 });
 * // "/public/found?N_FD_LCT_CD=LCA000&numOfRows=1"
 * ```
 */
export const buildPublicDataUrl = ({
  type,
  category,
  region,
  keyword,
  numOfRows = 10,
}: PublicDataUrlParams) => {
  const isLost = type === "lost";
  const params = new URLSearchParams();

  if (category && PUBLIC_CATEGORY_CODES.some((c) => c.value === category)) {
    params.append("PRDT_CL_CD_01", category);
  }
  if (region) {
    params.append(isLost ? "LST_LCT_CD" : "N_FD_LCT_CD", region);
  }
  if (keyword) {
    params.append("PRDT_NM", keyword);
  }
  params.append("numOfRows", String(numOfRows));

  return `${isLost ? "/public/lost" : "/public/found"}?${params.toString()}`;
};
