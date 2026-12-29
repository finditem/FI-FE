"use client";

import { useSearchParams } from "next/navigation";
import { useHorizontalDragScroll } from "@finditem/core/react";
import { Filter } from "@/components";
import { MapCategory, trackSelectMapCategory } from "@/utils/analytics/analytics";
import { CATEGORY, FEED_PARAM, FEED_PARAM_VALUE, POST_TYPE } from "../HOME_CONST";
import { PostFilterChipValue } from "../../_types/PostFilterChipValue";
import CategoryFilter from "./_internal/CategoryFilter/CategoryFilter";
import useHomeFilterQuery from "../../_hooks/useHomeFilterQuery/useHomeFilterQuery";
import useFilterItems from "../../_hooks/useFilterItems/useFilterItems";

/** 게시글 필터 값 -> `select_map_category` 이벤트에 보내는 칩 값 */
const POST_FILTER_TO_MAP_CATEGORY: Record<PostFilterChipValue, MapCategory> = {
  all: "all",
  lost: "lost",
  find: "found",
};

const HomeFilterSection = ({ isHidden = false }: { isHidden?: boolean }) => {
  const { ref, onMouseDown } = useHorizontalDragScroll();
  const searchParams = useSearchParams();
  const { postFilterItems, categoryFilterItem } = useFilterItems();
  const {
    categoryParam,
    selectedPostFilter,
    isCategorySelected,
    categoryFilterLabel,
    setFilterQuery,
  } = useHomeFilterQuery();

  // 피드 시트(`?feed=post`)에서는 이 필터가 홈 상단 지도 칩 선택도 함께 바꾸므로 칩 전환으로 보낸다.
  // 검색 결과나 마커 요약 시트에서는 상단 칩과 무관한 목록 필터라 보내지 않는다.
  const handlePostFilterClick = (value: PostFilterChipValue) => {
    if (searchParams.get(FEED_PARAM) === FEED_PARAM_VALUE && value !== selectedPostFilter) {
      trackSelectMapCategory(
        POST_FILTER_TO_MAP_CATEGORY[selectedPostFilter],
        POST_FILTER_TO_MAP_CATEGORY[value]
      );
    }
    setFilterQuery(POST_TYPE, value);
  };

  if (isHidden) return null;

  return (
    <div
      ref={ref}
      onMouseDown={onMouseDown}
      className="sticky top-0 z-10 -mx-5 flex gap-2 border-b border-divider-default bg-white pb-[14px] pl-5 no-scrollbar"
    >
      {postFilterItems.map((item) => (
        <Filter
          key={item.value}
          ariaLabel={item.label}
          onSelected={item.value === selectedPostFilter}
          onClick={() => handlePostFilterClick(item.value)}
        >
          {item.label}
        </Filter>
      ))}
      <CategoryFilter
        ariaLabel={categoryFilterItem.label}
        label={categoryFilterLabel}
        isSelected={isCategorySelected}
        selectedValue={categoryParam}
        onSelect={(value) => setFilterQuery(CATEGORY, value)}
      />
    </div>
  );
};

export default HomeFilterSection;
