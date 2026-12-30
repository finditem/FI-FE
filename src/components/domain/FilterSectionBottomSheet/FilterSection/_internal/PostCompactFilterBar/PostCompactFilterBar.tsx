"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { applyFiltersToUrl } from "@/utils";
import CompactFilterBar, {
  type AppliedFilterItem,
} from "../../../../CompactFilterBar/CompactFilterBar";

interface PostCompactFilterBarProps {
  /** 지금 적용된 게시글 필터. `key`는 필터 탭 값(`region`, `date` 등)이다. */
  appliedFilters: AppliedFilterItem[];
  /** 필터 버튼을 눌렀을 때 */
  onOpen: () => void;
  /** 필터 버튼 오른쪽에 함께 놓을 요소 */
  trailing?: ReactNode;
}

/** 필터 하나를 기본값으로 되돌릴 때 URL에 넘길 값. 빈 값을 넘기면 `applyFiltersToUrl`이 쿼리 키를 지운다. */
const toClearedFilter = (key: string) =>
  key === "date" ? { startDate: "", endDate: "" } : { [key]: undefined };

/**
 * 게시글 필터용 `CompactFilterBar`입니다. 적용 값을 해제하면 게시글 필터 규칙대로 URL 쿼리를 지웁니다.
 *
 * @remarks
 * 라우터를 쓰므로 `FilterSection`의 compact 모드에서만 렌더합니다. 칩 모드 테스트가 라우터 없이 돌게 하려는 분리입니다.
 *
 * @example
 * ```tsx
 * <PostCompactFilterBar appliedFilters={items} onOpen={() => openSheet("region")} />
 * ```
 */
const PostCompactFilterBar = ({ appliedFilters, onOpen, trailing }: PostCompactFilterBarProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const replaceFilters = (filters: Record<string, string | undefined>) => {
    const qs = applyFiltersToUrl({
      filters,
      searchParams: new URLSearchParams(searchParams.toString()),
    });
    // 스크롤 위치는 게시글 목록 화면이 정한다(DefaultListSection).
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <CompactFilterBar
      appliedFilters={appliedFilters}
      onOpen={onOpen}
      onRemove={(key) => replaceFilters(toClearedFilter(key))}
      onReset={() =>
        replaceFilters(
          Object.assign({}, ...appliedFilters.map((item) => toClearedFilter(item.key)))
        )
      }
      trailing={trailing}
    />
  );
};

export default PostCompactFilterBar;
