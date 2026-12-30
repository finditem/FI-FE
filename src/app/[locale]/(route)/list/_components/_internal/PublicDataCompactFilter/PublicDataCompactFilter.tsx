"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CompactFilterBar,
  FilterTab,
  PUBLIC_DEFAULT_FILTERS,
  PublicDataFilterBottomSheet,
  type AppliedFilterItem,
  type PublicFilterStateType,
} from "@/components";
import { PUBLIC_CATEGORY_CODES, PUBLIC_REGION_CODES } from "@/constants";

interface PublicDataCompactFilterProps {
  /** 필터 버튼 오른쪽에 함께 놓을 요소 */
  trailing?: ReactNode;
}

const PUBLIC_FILTER_KEYS = ["region", "category"] as const;

/**
 * 게시글 목록에서 경찰청 목록을 볼 때 쓰는 필터 영역입니다.
 *
 * @remarks
 * 게시글 필터와 모양은 같지만(`CompactFilterBar`) 값 체계가 다릅니다. 지역과 카테고리 모두
 * 경찰청 코드(`LCA000`, `PRA000` 등)를 같은 쿼리 키 `region`, `category`에 담고,
 * 시트도 경찰청 전용(`PublicDataFilterBottomSheet`)을 엽니다.
 *
 * @example
 * ```tsx
 * <PublicDataCompactFilter trailing={<ListSourceChips selected="police" onChange={change} />} />
 * ```
 */
const PublicDataCompactFilter = ({ trailing }: PublicDataCompactFilterProps) => {
  const tCodes = useTranslations("PublicDataCodes");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const region = searchParams.get("region") ?? "";
  const category = searchParams.get("category") ?? "";

  const [filters, setFilters] = useState<PublicFilterStateType>(PUBLIC_DEFAULT_FILTERS);
  const [selectedTab, setSelectedTab] = useState<FilterTab>("region");
  const [isOpen, setIsOpen] = useState(false);

  const appliedFilters: AppliedFilterItem[] = [];
  if (PUBLIC_REGION_CODES.some((code) => code.value === region)) {
    appliedFilters.push({ key: "region", label: tCodes(`region.${region}`) });
  }
  if (PUBLIC_CATEGORY_CODES.some((code) => code.value === category)) {
    appliedFilters.push({ key: "category", label: tCodes(`category.${category}`) });
  }

  const openSheet = () => {
    setFilters({ publicRegion: region, publicCategory: category });
    setSelectedTab("region");
    setIsOpen(true);
  };

  const removeParams = (keys: readonly string[]) => {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((key) => params.delete(key));
    const qs = params.toString();
    // 스크롤 위치는 게시글 목록 화면이 정한다(DefaultListSection).
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <>
      <CompactFilterBar
        appliedFilters={appliedFilters}
        onOpen={openSheet}
        onRemove={(key) => removeParams([key])}
        onReset={() => removeParams(PUBLIC_FILTER_KEYS)}
        trailing={trailing}
      />

      {isOpen && (
        <PublicDataFilterBottomSheet
          isOpen={isOpen}
          setIsOpen={setIsOpen}
          selectedTab={selectedTab}
          setSelectedTab={setSelectedTab}
          filters={filters}
          setFilters={setFilters}
          keepScroll
        />
      )}
    </>
  );
};

export default PublicDataCompactFilter;
