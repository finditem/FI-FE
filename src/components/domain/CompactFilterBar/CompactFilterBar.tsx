"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/common";
import { cn } from "@finditem/core/utils";

export interface AppliedFilterItem {
  /** 어떤 필터인지. 해제할 때 어느 값을 지울지 고르는 데 쓴다. */
  key: string;
  /** 화면에 보일 적용 값 (예: `성동구`, `전자기기`) */
  label: string;
}

interface CompactFilterBarProps {
  /** 지금 적용된 필터. 개수가 버튼 뱃지가 되고, 비어 있으면 아래 줄을 그리지 않는다. */
  appliedFilters: AppliedFilterItem[];
  /** 필터 버튼을 눌렀을 때. 보통 필터 바텀시트를 연다. */
  onOpen: () => void;
  /** 적용 값 하나의 X를 눌렀을 때 */
  onRemove: (key: string) => void;
  /** 오른쪽 끝 초기화(새로고침 모양) 버튼을 눌렀을 때 */
  onReset: () => void;
  /** 필터 버튼 오른쪽에 함께 놓을 요소. 게시글 목록의 `우리동네`/`경찰청` 칩이 여기 들어간다. */
  trailing?: ReactNode;
}

/**
 * 필터 버튼 하나와 적용된 필터 줄로 이루어진 필터 영역입니다(찾길 v2.0 게시글 목록 시안).
 *
 * @remarks
 * - 화면만 그리고 URL은 건드리지 않습니다. 값을 지우는 방법은 필터마다 달라서(게시글 필터와 경찰청 필터는
 *   쿼리 키와 값 체계가 다르다) `onRemove`, `onReset`으로 받습니다.
 * - 적용 값 줄이 넘치면 값 목록만 가로로 스크롤되고 초기화 버튼은 오른쪽 끝에 떠 있습니다.
 *
 * @example
 * ```tsx
 * <CompactFilterBar
 *   appliedFilters={[{ key: "region", label: "성동구" }]}
 *   onOpen={() => setIsOpen(true)}
 *   onRemove={(key) => clear(key)}
 *   onReset={clearAll}
 * />
 * ```
 */
const CompactFilterBar = ({
  appliedFilters,
  onOpen,
  onRemove,
  onReset,
  trailing,
}: CompactFilterBarProps) => {
  const t = useTranslations("CompactFilterBar");
  const count = appliedFilters.length;

  return (
    <section aria-label={t("sectionAriaLabel")} className="flex flex-col px-5 pb-3 pt-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={t("openFilterAriaLabel", { count })}
          onClick={onOpen}
          className={cn(
            "relative h-10 shrink-0 rounded-full border px-3.5 flex-center",
            count > 0
              ? "border-flatGreen-600 bg-flatGreen-25 text-brand-normal-default"
              : "border-flatGray-100 bg-white text-neutral-normal-default"
          )}
        >
          <Icon name="Filter" size={20} />
          {count > 0 && (
            <span className="absolute -top-[3px] left-[33px] size-4 rounded-full bg-flatGreen-600 text-[9.6px] font-semibold leading-none text-white flex-center">
              {count}
            </span>
          )}
        </button>
        {trailing}
      </div>

      {/* 적용 값 줄이 갑자기 생기거나 사라지면 아래 목록이 한 번에 튀므로 높이를 부드럽게 바꾼다. */}
      <AnimatePresence initial={false}>
        {count > 0 && (
          <motion.div
            key="applied"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="-mx-5 overflow-hidden"
          >
            {/* 값 목록은 화면 끝까지 가로로 스크롤되고, 초기화 버튼은 오른쪽 끝에 떠서 그 위를 덮는다.
                마지막 값이 버튼에 가려지지 않도록 목록 오른쪽에 버튼 자리(pl-3 + 36px + pr-5)만큼 여백을 둔다. */}
            <div className="relative pt-3">
              <ul
                aria-label={t("appliedListAriaLabel")}
                className="flex items-center gap-1.5 overflow-x-auto pl-5 pr-[68px] no-scrollbar"
              >
                {appliedFilters.map((item) => (
                  <li key={item.key} className="shrink-0">
                    <button
                      type="button"
                      aria-label={t("removeFilterAriaLabel", { label: item.label })}
                      onClick={() => onRemove(item.key)}
                      className="flex h-[30px] items-center rounded-full border border-flatGreen-600 bg-flatGreen-25 px-3 text-caption1-semibold text-brand-normal-default"
                    >
                      {/* 긴 주소는 말줄임한다. 어디서 자를지는 디자인 확정 전이라 폭으로만 막아 둔다. */}
                      <span className="max-w-[140px] truncate">{item.label}</span>
                      <Icon name="XSmall" size={20} className="shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="absolute bottom-0 right-0 top-3 flex items-center bg-gradient-to-r from-white/0 from-[-4%] to-white to-[23%] pl-3 pr-5">
                <button
                  type="button"
                  aria-label={t("resetAriaLabel")}
                  onClick={onReset}
                  className="size-9 rounded-full bg-[#f4f5f5] text-flatGray-600 flex-center"
                >
                  <Icon name="ArrowRotateRight" size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default CompactFilterBar;
