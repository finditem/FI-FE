"use client";

import { keepPreviousData } from "@tanstack/react-query";
import useAppQuery from "@/api/_base/query/useAppQuery";
import { PublicDataResponse } from "@/types";
import {
  buildPublicDataUrl,
  type PublicDataUrlParams,
} from "@/utils/buildPublicDataUrl/buildPublicDataUrl";

interface UseGetPublicDataCountParams extends Omit<PublicDataUrlParams, "numOfRows" | "keyword"> {
  /** false면 요청하지 않는다. 경찰청 목록을 보고 있을 때만 켠다. 기본값 true */
  enabled?: boolean;
}

/**
 * 조건에 맞는 경찰청 분실물·습득물의 전체 개수를 조회합니다.
 *
 * @remarks
 * 개수 전용 API가 없어 목록 API를 `numOfRows=1`로 불러 응답의 `totalCount`만 꺼냅니다.
 * 분실·발견 탭에 각각의 개수를 보여 주려고 `type`만 바꿔 두 번 호출하는 용도입니다.
 *
 * @returns `data`가 개수인 쿼리 결과. 필터를 바꾸는 동안에는 직전 개수를 유지합니다.
 *
 * @example
 * ```tsx
 * const { data: lostCount } = useGetPublicDataCount({ type: "lost", region, enabled: isPolice });
 * ```
 */
export const useGetPublicDataCount = ({
  type,
  category,
  region,
  enabled = true,
}: UseGetPublicDataCountParams) =>
  useAppQuery<PublicDataResponse, unknown, number>(
    "public",
    ["publicDataCount", type, category ?? "", region ?? ""],
    buildPublicDataUrl({ type, category, region, numOfRows: 1 }),
    {
      placeholderData: keepPreviousData,
      select: (data) => data.totalCount,
      enabled,
    }
  );
