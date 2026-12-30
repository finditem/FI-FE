"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn } from "@finditem/core/utils";
import type { ListSource } from "../../../_types/ListSource";

interface ListSourceChipsProps {
  /** 지금 보고 있는 목록 */
  selected: ListSource;
  /** 다른 칩을 눌렀을 때. 이미 고른 칩을 다시 누르면 부르지 않는다. */
  onChange: (source: ListSource) => void;
}

const SOURCE_OPTIONS: ListSource[] = ["local", "police"];

/**
 * 게시글 목록에서 찾길 게시글(`우리동네`)과 경찰청 습득물(`경찰청`) 중 무엇을 볼지 고르는 칩 묶음입니다.
 *
 * @remarks
 * 필터 버튼 오른쪽에 구분선과 함께 놓이는 자리라 구분선도 이 컴포넌트가 그립니다.
 * 회색 트랙 위에서 고른 쪽만 어두운 알약이 덮는 토글 모양이고, 알약은 고른 쪽으로 미끄러져 옮겨 갑니다.
 * 둘 중 하나는 항상 골라져 있으므로 각 버튼은 `aria-pressed`로 상태를 알립니다.
 *
 * @example
 * ```tsx
 * <ListSourceChips selected="local" onChange={setSource} />
 * ```
 */
const ListSourceChips = ({ selected, onChange }: ListSourceChipsProps) => {
  const t = useTranslations("ListSourceChips");

  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="h-[18px] w-px bg-labelsVibrant-tertiary" />

      <div
        role="group"
        aria-label={t("groupAriaLabel")}
        className="flex h-11 items-center rounded-full bg-[#f2f2f2] p-0.5"
      >
        {SOURCE_OPTIONS.map((value) => {
          const isSelected = selected === value;

          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => !isSelected && onChange(value)}
              className={cn(
                "relative h-10 whitespace-nowrap rounded-full px-4 text-body2-semibold transition-colors",
                isSelected ? "text-white" : "text-flatGray-600"
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="list-source-thumb"
                  aria-hidden
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="absolute inset-0 rounded-full bg-flatGray-700"
                />
              )}
              <span className="relative">{t(value)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ListSourceChips;
