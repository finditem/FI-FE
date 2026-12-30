/** 시·도로 끝나는 첫 단어. `서울특별시`, `경기도`, `세종특별자치시`, `강원특별자치도` 등이 걸린다. */
const PROVINCE_PATTERN = /^\S+(?:특별시|광역시|특별자치시|특별자치도|도)$/;

/**
 * 주소 앞의 시·도를 떼고 나머지만 돌려줍니다. 좁은 필터 칩에 주소를 짧게 보여 줄 때 씁니다.
 *
 * @remarks
 * - 화면에 보일 글자만 줄입니다. 필터로 서버에 보내는 값은 원래 주소 그대로 둡니다.
 * - 시·도만 있는 주소(`서울특별시`)는 뗄 것이 없으므로 그대로 돌려줍니다.
 *
 * @param address - 주소 검색으로 고른 지역 문자열
 *
 * @returns 시·도를 뗀 주소
 *
 * @example
 * ```ts
 * omitProvince("서울특별시 성동구 성수이로 16길"); // "성동구 성수이로 16길"
 * omitProvince("서울특별시"); // "서울특별시"
 * ```
 */
export const omitProvince = (address: string) => {
  const [first, ...rest] = address.trim().split(/\s+/);
  if (rest.length === 0 || !PROVINCE_PATTERN.test(first)) return address;
  return rest.join(" ");
};
