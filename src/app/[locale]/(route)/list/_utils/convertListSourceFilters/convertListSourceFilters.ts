import { PUBLIC_REGION_CODES } from "@/constants";
import type { ListSource } from "../../_types/ListSource";

/** 찾길 카테고리와 같은 물건을 가리키는 경찰청 물품 분류. 짝이 없는 분류(휴대폰, 의류 등)는 넘기지 않는다. */
const LOCAL_TO_POLICE_CATEGORY: Record<string, string> = {
  ELECTRONICS: "PRG000",
  WALLET: "PRH000",
  ID_CARD: "PRN000",
  JEWELRY: "PRO000",
  BAG: "PRA000",
  CARD: "PRP000",
  ETC: "PRZ000",
};

const POLICE_TO_LOCAL_CATEGORY = Object.fromEntries(
  Object.entries(LOCAL_TO_POLICE_CATEGORY).map(([local, police]) => [police, local])
);

/** 주소 검색(VWorld)이 돌려주는 새 시·도 이름. 경찰청 코드표는 아직 옛 이름을 쓴다. */
const REGION_NAME_ALIASES: Record<string, string> = {
  강원특별자치도: "강원도",
  전북특별자치도: "전라북도",
};

/** 시·도가 아닌 경찰청 지역 코드. 찾길 주소로 옮길 수 없다. */
const POLICE_REGION_WITHOUT_ADDRESS = "LCW000";

interface ListSourceFilters {
  region: string;
  category: string;
}

/**
 * 게시글 목록에서 `우리동네`와 `경찰청`을 오갈 때 양쪽에 공통으로 걸 수 있는 필터만 옮겨 줍니다.
 *
 * @remarks
 * - 두 목록은 같은 쿼리 키(`region`, `category`)에 서로 다른 값 체계를 담습니다. 찾길은 주소 글자와
 *   카테고리 이름(`ELECTRONICS`), 경찰청은 코드(`LCA000`, `PRG000`)입니다.
 * - 지역은 시·도 단위로만 옮깁니다. 경찰청 지역이 시·도까지라 찾길의 `서울특별시 성동구`는 경찰청에서
 *   `서울특별시`로 넓어집니다. 반대로 경찰청 `서울특별시`는 찾길 주소 검색에 그대로 넣으면 시 전체가 걸립니다.
 * - 짝이 없는 값은 빈 문자열로 돌려줍니다. 정렬, 찾음 여부, 기간처럼 경찰청에 없는 필터는 다루지 않습니다.
 *
 * @param filters - 지금 출처에 걸린 `region`, `category` 쿼리 값
 * @param to - 옮겨 갈 출처
 *
 * @returns 옮겨 갈 출처의 값 체계로 바꾼 `region`, `category`
 *
 * @example
 * ```ts
 * convertListSourceFilters({ region: "서울특별시 성동구", category: "WALLET" }, "police");
 * // { region: "LCA000", category: "PRH000" }
 * convertListSourceFilters({ region: "LCA000", category: "PRJ000" }, "local");
 * // { region: "서울특별시", category: "" }
 * ```
 */
export const convertListSourceFilters = (
  { region, category }: ListSourceFilters,
  to: ListSource
): ListSourceFilters => {
  if (to === "police") {
    const province = region.trim().split(/\s+/)[0] ?? "";
    const provinceName = REGION_NAME_ALIASES[province] ?? province;
    const regionCode = PUBLIC_REGION_CODES.find((code) => code.label === provinceName)?.value;

    return { region: regionCode ?? "", category: LOCAL_TO_POLICE_CATEGORY[category] ?? "" };
  }

  const regionName =
    region === POLICE_REGION_WITHOUT_ADDRESS
      ? undefined
      : PUBLIC_REGION_CODES.find((code) => code.value === region)?.label;

  return { region: regionName ?? "", category: POLICE_TO_LOCAL_CATEGORY[category] ?? "" };
};
