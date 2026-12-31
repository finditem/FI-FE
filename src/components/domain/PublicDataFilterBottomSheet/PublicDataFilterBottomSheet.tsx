"use client";

import { Dispatch, SetStateAction } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, PopupLayout, FilterTab } from "@/components";
import { FILTER_CHIP_SIZE_STYLE } from "@/components/common/Buttons/Filter/constantFilter";
import { cn } from "@finditem/core/utils";
import { PUBLIC_CATEGORY_CODES, PUBLIC_REGION_CODES } from "@/constants";
import { PublicFilterStateType } from "./_types/PublicFilterStateType";
import usePublicDefaultTabs from "./_hooks/usePublicDefaultTabs/usePublicDefaultTabs";

interface PublicDataFilterBottomSheetProps {
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
  selectedTab: FilterTab;
  setSelectedTab: (tab: FilterTab) => void;
  filters: PublicFilterStateType;
  setFilters: Dispatch<SetStateAction<PublicFilterStateType>>;
  /** 적용해도 스크롤을 맨 위로 올리지 않는다. 게시글 목록처럼 화면이 스크롤 위치를 직접 정할 때 켠다. (default: false) */
  keepScroll?: boolean;
}

const PublicDataFilterBottomSheet = ({
  isOpen,
  setIsOpen,
  selectedTab,
  setSelectedTab,
  filters,
  setFilters,
  keepScroll = false,
}: PublicDataFilterBottomSheetProps) => {
  const t = useTranslations("PublicDataFilterBottomSheet");
  const tCodes = useTranslations("PublicDataCodes");
  const publicDefaultTabs = usePublicDefaultTabs();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (filters.publicRegion) {
      params.set("region", filters.publicRegion);
    } else {
      params.delete("region");
    }
    if (filters.publicCategory) {
      params.set("category", filters.publicCategory);
    } else {
      params.delete("category");
    }
    router.replace(params.toString() ? `${pathname}?${params.toString()}` : pathname, {
      scroll: !keepScroll,
    });
    setIsOpen(false);
  };

  return (
    <PopupLayout
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      // 게시글 필터 시트(FilterBottomSheet)와 같은 찾길 v2.0 시안 값. PopupLayout 기본값을 덮어쓰려고 !를 쓴다.
      className="flex min-h-[550px] flex-col justify-between gap-5 !rounded-t-3xl !px-5 py-10 tablet:!px-20"
    >
      <div className="w-full gap-6 flex-col-center">
        <h2 className="text-h2-medium text-layout-header-default">{t("filterTitle")}</h2>

        <section role="tablist" className="w-full gap-1 flex-center">
          {publicDefaultTabs.map((tab) => {
            const isSelected = selectedTab === tab.value;

            return (
              <button
                key={tab.value}
                role="tab"
                aria-selected={isSelected}
                aria-label={t("tabFilterAriaLabel", { label: tab.label })}
                className={cn(
                  "min-h-[60px] flex-1",
                  isSelected
                    ? "border-b-2 border-[rgba(30,184,123,0.7)] text-h3-semibold text-brand-normal-default"
                    : "text-h3-medium text-system-unselected"
                )}
                onClick={() => setSelectedTab(tab.value as FilterTab)}
              >
                {tab.label}
              </button>
            );
          })}
        </section>

        {/* 지역선택 */}
        {selectedTab === "region" && (
          <div
            role="radiogroup"
            aria-label={t("regionSelectAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            <PublicDataChipButton
              label={t("allLabel")}
              value=""
              selected={filters.publicRegion === ""}
              onSelect={() => setFilters((prev) => ({ ...prev, publicRegion: "" }))}
            />
            {PUBLIC_REGION_CODES.map((regionCode) => (
              <PublicDataChipButton
                key={regionCode.value}
                label={tCodes(`region.${regionCode.value}`)}
                value={regionCode.value}
                selected={filters.publicRegion === regionCode.value}
                onSelect={() => setFilters((prev) => ({ ...prev, publicRegion: regionCode.value }))}
              />
            ))}
          </div>
        )}

        {/* 카테고리 선택 */}
        {selectedTab === "category" && (
          <div
            role="radiogroup"
            aria-label={t("categorySelectAriaLabel")}
            className="flex w-full flex-wrap gap-2"
          >
            <PublicDataChipButton
              label={t("allLabel")}
              value=""
              selected={!filters.publicCategory}
              onSelect={() => setFilters((prev) => ({ ...prev, publicCategory: "" }))}
            />
            {PUBLIC_CATEGORY_CODES.map((cat) => (
              <PublicDataChipButton
                key={cat.value}
                label={tCodes(`category.${cat.value}`)}
                value={cat.value}
                selected={filters.publicCategory === cat.value}
                onSelect={() => setFilters((prev) => ({ ...prev, publicCategory: cat.value }))}
              />
            ))}
          </div>
        )}
      </div>

      <Button
        role="button"
        ariaLabel={t("applyAriaLabel")}
        size="big"
        className="w-full"
        onClick={handleApply}
      >
        {t("applyButton")}
      </Button>
    </PopupLayout>
  );
};

export default PublicDataFilterBottomSheet;

const PublicDataChipButton = ({
  label,
  value,
  selected,
  onSelect,
}: {
  label: string;
  value: string;
  selected: boolean;
  onSelect: (value: string) => void;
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
