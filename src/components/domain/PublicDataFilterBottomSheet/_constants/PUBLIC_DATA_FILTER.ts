/** 경찰청 습득물 필터 시트의 탭 순서 */
export const PUBLIC_DEFAULT_TABS = [{ value: "region" }, { value: "category" }] as const;

/** 경찰청 습득물 필터를 아무것도 고르지 않은 상태 */
export const PUBLIC_DEFAULT_FILTERS = {
  publicRegion: "",
  publicCategory: "",
};
