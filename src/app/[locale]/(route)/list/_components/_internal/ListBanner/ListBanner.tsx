"use client";

import { useId } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { cn, formatCappedNumber } from "@finditem/core/utils";

type ListTabKey = "lost" | "found";

const LIST_COUNT_CAP = 999;

/**
 * 게시글 목록 상단 배너입니다. 유형별 제목과 일러스트, 카드형 분실/발견 탭을 함께 그립니다.
 *
 * @remarks
 * - 탭을 누르면 `onValueChange`로 유형만 알려주고, URL 갱신은 호출부가 맡습니다.
 * - `counts`가 없으면 탭 옆 개수를 그리지 않습니다. 목록 API가 전체 개수를 주지 않는 동안은 비워 둡니다.
 * - 배너가 화면 밖으로 나갔을 때 보일 밑줄 탭은 이 컴포넌트가 아니라 호출부가 그립니다.
 *
 * @author jikwon
 */
interface ListBannerProps {
  /** 탭 목록. 라우트의 `useTabs` 결과를 그대로 넘깁니다. */
  tabs: ReadonlyArray<{ key: ListTabKey; label: string }>;
  /** 선택된 탭 */
  selected: ListTabKey;
  /** 탭을 눌렀을 때 호출됩니다. */
  onValueChange: (key: ListTabKey) => void;
  /** 탭별 전체 게시글 수. 없는 탭은 개수를 그리지 않습니다. */
  counts?: Partial<Record<ListTabKey, number>>;
}

const ILLUSTRATIONS = {
  lost: { src: "/list/banner-lost.svg", width: 122, height: 100, className: "bottom-0 right-0" },
  found: {
    src: "/list/banner-found.svg",
    width: 139,
    height: 133,
    className: "bottom-0 -right-1.5",
  },
} as const;

/**
 * @example
 * ```tsx
 * <ListBanner tabs={tabs} selected="lost" onValueChange={(key) => setType(key)} />
 * ```
 */
const ListBanner = ({ tabs, selected, onValueChange, counts }: ListBannerProps) => {
  const t = useTranslations("ListBanner");
  const highlightLayoutId = useId();
  const illustration = ILLUSTRATIONS[selected];

  return (
    <div className="relative isolate h-[200px] overflow-hidden bg-[linear-gradient(180deg,#E1F2EB_0%,#DAF7ED_100%)] px-5">
      <span
        aria-hidden
        className="absolute -right-px -top-[31px] -z-10 size-[108px] rounded-full bg-[#C5F6E4] blur-[35px]"
      />
      <Image
        src={illustration.src}
        alt=""
        aria-hidden
        width={illustration.width}
        height={illustration.height}
        className={cn("absolute -z-10", illustration.className)}
        priority
      />

      <div className="flex h-full flex-col justify-between">
        <div className="flex flex-col gap-3 pt-7">
          {/* Figma의 Glass 효과는 CSS로 그대로 옮길 수 없어 앱 공용 유리 효과(glass-card)로 맞춘다. */}
          <div className="glass-card flex w-fit items-center gap-1.5 rounded-full border border-white bg-white/40 px-3.5 py-1.5">
            <Image src="/list/banner-logo.svg" alt={t("logoAlt")} width={50} height={20} />
            <Image
              src="/public-data/public-search-police24.webp"
              alt={t("policeLogoAlt")}
              width={62}
              height={17}
            />
          </div>
          <p className="text-h1-bold text-labelsVibrant-primary">
            {selected === "found" ? t("titleFound") : t("titleLost")}
          </p>
        </div>

        <div className="flex">
          {tabs.map((tab) => {
            const isSelected = selected === tab.key;
            const count = counts?.[tab.key];

            return (
              // 시안은 세 자리 개수 기준으로 100px을 꽉 채운다. 개수 자릿수가 달라도 균형이 맞도록 가운데 정렬하고 넘치면 늘린다.
              <button
                key={tab.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onValueChange(tab.key)}
                className="relative isolate flex h-12 min-w-[100px] items-center justify-center gap-1 px-[18px] py-3"
              >
                {isSelected && (
                  <motion.span
                    layoutId={highlightLayoutId}
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-t-[10px] bg-white shadow-[0px_0px_2px_rgba(0,0,0,0.08),0px_16px_24px_rgba(0,0,0,0.12)]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span
                  className={cn(
                    "text-body1-medium font-bold",
                    isSelected ? "text-labelsVibrant-primary" : "text-labelsVibrant-secondary"
                  )}
                >
                  {tab.label}
                </span>
                {count !== undefined ? (
                  <span
                    className={cn(
                      "text-body1-medium",
                      isSelected ? "text-brand-normal-default" : "text-labelsVibrant-tertiary"
                    )}
                  >
                    {/* 기획: 1,000건부터는 999+로 줄여 적는다. */}
                    {formatCappedNumber(count, LIST_COUNT_CAP)}
                  </span>
                ) : (
                  // 개수가 오기 전에도 두 자리 폭을 잡아 두어, 개수가 나타날 때 탭 글자가 옆으로 밀리지 않게 한다.
                  counts && (
                    <span aria-hidden className="invisible text-body1-medium">
                      00
                    </span>
                  )
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ListBanner;
