"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useHorizontalDragScroll } from "@finditem/core/react";
import { cn } from "@finditem/core/utils";
import { MapCategory, trackSelectMapCategory } from "@/utils/analytics/analytics";
import {
  CATEGORY,
  FEED_PARAM,
  FEED_PARAM_VALUE,
  MAIN_SEARCH_CHIPS,
  MARKER_ID,
  MainSearchChipType,
  PLACE_FILTER_PARAM,
  PLACE_ID_PARAM,
  POST_TYPE,
} from "../HOME_CONST";

/**
 * 칩 타입 -> 이 칩이 여는 바텀시트 모드.
 * - 분실물/발견물: 게시글 피드 시트(`?feed=post` + `?post-type`)
 * - 팝업/카페/맛집: 장소 필터 시트(`?place`)
 */
const CHIP_TO_MODE: Record<MainSearchChipType, { feed: string } | { place: string }> = {
  lost: { feed: "lost" },
  found: { feed: "find" },
  popup: { place: "popup" },
  cafe: { place: "cafe" },
  food: { place: "restaurant" },
};

/** 칩 타입 -> `select_map_category` 이벤트에 보내는 칩 값 */
const CHIP_TO_MAP_CATEGORY: Record<MainSearchChipType, MapCategory> = {
  lost: "lost",
  found: "found",
  popup: "popup",
  cafe: "cafe",
  food: "restaurant",
};

/** 칩이 여는 바텀시트 모드를 결정하는 파라미터들. 칩 전환 시 함께 비운다. */
const MODE_KEYS = [MARKER_ID, FEED_PARAM, POST_TYPE, PLACE_FILTER_PARAM, PLACE_ID_PARAM, CATEGORY];

const isChipSelected = (
  mode: (typeof CHIP_TO_MODE)[MainSearchChipType],
  params: URLSearchParams
) => {
  if ("place" in mode) return params.get(PLACE_FILTER_PARAM) === mode.place;
  return (
    params.get(FEED_PARAM) === FEED_PARAM_VALUE &&
    params.get(POST_TYPE)?.toLowerCase() === mode.feed
  );
};

/**
 * 메인 홈 검색바 아래 가로 스크롤 필터칩 목록입니다.
 *
 * @remarks
 * - 칩을 누르면 해당 모드의 URL 쿼리를 토글해 바텀시트 내용을 바꿉니다(같은 칩 재클릭 시 해제).
 * - 분실물/발견물은 `?feed=post`(시트 열림) + `?post-type`(타입 필터)을 함께 세팅합니다. 시트 안
 *   필터 행의 "모두보기" 첫 클릭은 `?post-type`만 지워 전체 피드로 두고, 재클릭 시(타입/카테고리
 *   필터 없음) `?feed=post`도 지워져 피드 시트가 닫힙니다.
 * - 칩을 누르면 이전 모드 쿼리와 `?category` 하위 필터를 함께 비웁니다. 바텀시트는 `?marker-id`를
 *   칩 모드보다 먼저 보므로, 선택된 게시글 마커도 함께 비워야 칩에 맞는 시트가 열립니다.
 */
const MainSearchChipList = () => {
  const t = useTranslations("MainSearchChipList");
  const router = useRouter();
  const searchParams = useSearchParams();
  const { ref, onMouseDown } = useHorizontalDragScroll();

  const handleClick = (type: MainSearchChipType) => {
    const mode = CHIP_TO_MODE[type];
    const params = new URLSearchParams(searchParams.toString());
    const wasSelected = isChipSelected(mode, params);
    const prevChip = MAIN_SEARCH_CHIPS.find((chip) =>
      isChipSelected(CHIP_TO_MODE[chip.type], params)
    )?.type;

    trackSelectMapCategory(
      prevChip ? CHIP_TO_MAP_CATEGORY[prevChip] : "all",
      wasSelected ? "all" : CHIP_TO_MAP_CATEGORY[type]
    );

    MODE_KEYS.forEach((key) => params.delete(key));

    if (!wasSelected) {
      if ("place" in mode) {
        params.set(PLACE_FILTER_PARAM, mode.place);
      } else {
        params.set(FEED_PARAM, FEED_PARAM_VALUE);
        params.set(POST_TYPE, mode.feed);
      }
    }

    const query = params.toString();
    router.push(query ? `/?${query}` : "/", { scroll: false });
  };

  return (
    <div ref={ref} onMouseDown={onMouseDown} className="flex gap-1 overflow-x-auto no-scrollbar">
      {MAIN_SEARCH_CHIPS.map(({ type, icon, width, height }) => {
        const isSelected = isChipSelected(
          CHIP_TO_MODE[type],
          new URLSearchParams(searchParams.toString())
        );

        return (
          <button
            key={type}
            type="button"
            aria-pressed={isSelected}
            onClick={() => handleClick(type)}
            className={cn(
              "flex shrink-0 items-center gap-1 rounded-full border px-[18px] py-2",
              "whitespace-nowrap text-body1-semibold text-neutralInversed-normal-default",
              "shadow-[0_0_5px_rgba(0,0,0,0.1)] transition-colors",
              isSelected
                ? "border-brand-normal-default bg-fill-brand-subtle-default_2"
                : "border-transparent bg-white"
            )}
          >
            <Image src={icon} alt="" width={width} height={height} draggable={false} />
            {t(type)}
          </button>
        );
      })}
    </div>
  );
};

export default MainSearchChipList;
