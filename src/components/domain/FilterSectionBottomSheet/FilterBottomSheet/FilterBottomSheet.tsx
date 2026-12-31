"use client";

import { Dispatch, SetStateAction } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Icon } from "@/components/common";
import { FILTER_CHIP_SIZE_STYLE } from "@/components/common/Buttons/Filter/constantFilter";
import { useVWorldAddressSearch } from "@/hooks";
import { VWorldAddressItem } from "@/types";
import { cn, highlightText } from "@finditem/core/utils";
import { applyFiltersToUrl } from "@/utils";
import {
  CategoryFilterValue,
  FilterTab,
  FindStatusFilterValue,
  SortFilterValue,
  StatusFilterValue,
  tabsType,
} from "../_types/types";
import { useFilterOptions } from "../_constants/CONSTANTS";
import { FiltersStateType } from "../_types/filtersStateType";
import { useFilterTabs } from "../_constants/TABS";
import PopupLayout from "../../PopupLayout/PopupLayout";

/**
 * 필터 옵션을 선택하고 적용하는 바텀시트 컴포넌트입니다.
 *
 * 지역 검색, 카테고리, 정렬, 상태(분류/찾음 여부) 등 다양한 필터링 기능을 탭 인터페이스로 제공합니다.
 * `pageType`에 따라 상단에 노출되는 탭의 종류와 순서가 동적으로 변경됩니다.
 * '적용하기' 버튼 클릭 시 선택된 필터값들을 URL 쿼리 파라미터로 변환하여 페이지를 이동(replace)시킵니다.
 *
 * @author jikwon (Original)
 * @author suhyeon (Refactored)
 */

interface FilterBottomSheetProps {
  /**바텀시트의 노출 여부 */
  isOpen: boolean;
  /** 바텀시트 열림/닫힘 상태를 제어하는 함수 */
  setIsOpen: (value: boolean) => void;
  /** 현재 활성화된 필터 탭 (region, category, sort 등) */
  selectedTab: FilterTab;
  /** 활성화된 탭을 변경하는 함수 */
  setSelectedTab: (tab: FilterTab) => void;
  /** 현재 선택된 필터 값들의 상태 객체 */
  filters: FiltersStateType;
  /** 필터 상태 객체를 업데이트하는 Dispatch 함수 */
  setFilters: Dispatch<SetStateAction<FiltersStateType>>;
  /** 페이지 유형에 따른 탭 구성을 결정하는 타입 ('LIST' | 'MY_POSTS' | 'MY_FAVORITES' | 'PUBLIC_DATA') */
  pageType?: tabsType;
  /** 적용해도 스크롤을 맨 위로 올리지 않는다. 게시글 목록처럼 화면이 스크롤 위치를 직접 정할 때 켠다. (default: false) */
  keepScroll?: boolean;
}

/**
 * @example
 * ```tsx
 * <FilterBottomSheet
 *   isOpen={isFilterOpen}
 *   setIsOpen={setIsFilterOpen}
 *   selectedTab={selectedTab}
 *   setSelectedTab={setSelectedTab}
 *   filters={filters}
 *   setFilters={setFilters}
 *   pageType="LIST"
 * />
 * ```
 */

const FilterBottomSheet = ({
  isOpen,
  setIsOpen,
  selectedTab,
  setSelectedTab,
  filters,
  setFilters,
  pageType = "LIST",
  keepScroll = false,
}: FilterBottomSheetProps) => {
  const t = useTranslations("FilterBottomSheet");
  const TABS = useFilterTabs();
  const { categories, sort, findStatus, status } = useFilterOptions();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { data: results = [], isLoading } = useVWorldAddressSearch(filters.region);

  const handleRegionSelect = (item: VWorldAddressItem) => {
    const address = item.address.road || item.address.parcel;
    setFilters((prev) => ({ ...prev, region: address }));
  };

  const handleApply = () => {
    const qs = applyFiltersToUrl({
      filters,
      searchParams: new URLSearchParams(searchParams.toString()),
    });

    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: !keepScroll });
    setIsOpen(false);
  };

  const currentTabs = TABS[pageType];
  const isEmptyRegionResult =
    !isLoading && filters.region.trim().length >= 2 && results.length === 0;

  return (
    <PopupLayout
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      // 찾길 v2.0 필터 시안: 높이 550, 좌우 20, 위 모서리 24. PopupLayout 기본값을 덮어쓰려고 !를 쓴다.
      className="flex h-[550px] flex-col !rounded-t-3xl !px-5 py-10 tablet:!px-20"
    >
      <div className="w-full gap-6 flex-col-center">
        <h2 className="text-h2-medium text-layout-header-default">{t("title")}</h2>

        <section role="tablist" className="w-full gap-1 flex-center">
          {currentTabs.map((tab) => {
            const isSelected = selectedTab === tab.value;

            return (
              tab.value !== "date" && (
                <button
                  key={tab.value}
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={t("tabAriaLabel", { label: tab.label })}
                  className={cn(
                    "min-h-[60px] flex-1",
                    isSelected
                      ? "border-b-2 border-[rgba(30,184,123,0.7)] text-h3-semibold text-brand-normal-default"
                      : "text-h3-medium text-system-unselected"
                  )}
                  onClick={() => setSelectedTab(tab.value)}
                >
                  {tab.label}
                </button>
              )
            );
          })}
        </section>

        {/* 지역선택 */}
        {selectedTab === "region" && (
          <div className="flex w-full flex-col gap-4">
            <div className="relative w-full">
              <Icon
                name="Search"
                size={16}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                className="h-10 w-full rounded-full bg-flatGray-25/70 px-5 pl-10"
                placeholder={t("regionPlaceholder")}
                value={filters.region}
                onChange={(e) => setFilters((prev) => ({ ...prev, region: e.target.value }))}
              />
              {filters.region.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, region: "" }))}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-[#787878] p-1"
                  aria-label={t("clearRegionAriaLabel")}
                >
                  <Icon name="Delete" size={9} />
                </button>
              )}
            </div>

            <ul className="h-[230px] w-full overflow-y-auto">
              {filters.region.trim().length >= 2 &&
                results.map((item: VWorldAddressItem, index: number) => {
                  const address = item.address.road || item.address.parcel;
                  return (
                    <li
                      key={index}
                      className="border-b border-neutral-normal-default transition-colors hover:bg-gray-100"
                    >
                      <button
                        type="button"
                        className="w-full py-5 text-left text-body2-medium text-neutral-strong-default"
                        onClick={() => handleRegionSelect(item)}
                      >
                        {highlightText(address, filters.region.trim())}
                      </button>
                    </li>
                  );
                })}

              {isEmptyRegionResult && (
                <li className="mt-[6px] px-5 py-[10px]">
                  <p className="text-body1-medium text-layout-header-default">
                    {t("noRegionResults")}
                  </p>
                </li>
              )}
            </ul>
          </div>
        )}

        {/* 카테고리 선택 */}
        {selectedTab === "category" && (
          <div
            role="radiogroup"
            aria-label={t("categoryRadioGroupAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            {categories.map((category) => (
              <ChipButton
                key={category.value || "all"}
                label={category.label}
                value={category.value}
                selected={filters.category === category.value}
                onSelect={() => setFilters((prev) => ({ ...prev, category: category.value }))}
              />
            ))}
          </div>
        )}

        {/* 정렬 선택 - 최신순, 오래된순 ... */}
        {selectedTab === "sort" && (
          <div
            role="radiogroup"
            aria-label={t("sortRadioGroupAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            {sort.map((sortItem, index) => (
              <ChipButton
                key={index}
                label={sortItem.label}
                value={sortItem.value}
                selected={filters.sort === sortItem.value}
                onSelect={() => setFilters((prev) => ({ ...prev, sort: sortItem.value }))}
              />
            ))}
          </div>
        )}

        {/* 찾음 여부 상태 */}
        {selectedTab === "findStatus" && (
          <div
            role="radiogroup"
            aria-label={t("findStatusRadioGroupAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            {findStatus.map((findStatusItem, index) => (
              <ChipButton
                key={index}
                label={findStatusItem.label}
                value={findStatusItem.value}
                selected={filters.findStatus === findStatusItem.value}
                onSelect={() =>
                  setFilters((prev) => ({ ...prev, findStatus: findStatusItem.value }))
                }
              />
            ))}
          </div>
        )}

        {/* 분류 상태 */}
        {selectedTab === "status" && (
          <div
            role="radiogroup"
            aria-label={t("statusRadioGroupAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            {status.map((statusItem, index) => (
              <ChipButton
                key={index}
                label={statusItem.label}
                value={statusItem.value}
                selected={filters.status === statusItem.value}
                onSelect={() => setFilters((prev) => ({ ...prev, status: statusItem.value }))}
              />
            ))}
          </div>
        )}
      </div>

      <Button
        role="button"
        ariaLabel={t("applyAriaLabel")}
        size="big"
        className="mt-auto w-full"
        onClick={handleApply}
      >
        {t("apply")}
      </Button>
    </PopupLayout>
  );
};

export default FilterBottomSheet;

type ChipValue = SortFilterValue | CategoryFilterValue | StatusFilterValue | FindStatusFilterValue;

const ChipButton = ({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: ChipValue;
  selected: boolean;
  onSelect: (value: ChipValue) => void;
}) => {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-pressed={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(value)}
      className={cn(
        "rounded-full",
        FILTER_CHIP_SIZE_STYLE,
        selected
          ? "text-white bg-fill-neutralInversed-normal-enteredSelected"
          : "text-neutralInversed-normal-default bg-fill-neutralInversed-normal-default"
      )}
    >
      {label}
    </button>
  );
};
