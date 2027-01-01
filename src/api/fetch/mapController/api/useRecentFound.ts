"use client";

import { useAppQuery } from "@finditem/core/api";
import { RecentFoundResponse } from "../types/RecentFoundType";
import { MapView } from "../types/MapQueryType";
import { getServerMapLevel } from "@finditem/core/utils";
import { debounce } from "es-toolkit/compat";
import { useEffect, useRef, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { isMapZoomFetchDisabled } from "./isMapZoomFetchDisabled";

/**
 * 지도 중심 주변에서 최근 습득된 물건을 조회한다. 중심이 바뀌면 0.5초 동안 멈춘 뒤 조회하고,
 * 너무 축소한 상태에서는 조회하지 않는다.
 *
 * @param view - 지도 중심 좌표와 네이버 줌
 *
 * @example
 * ```ts
 * const { data: recentFoundItems } = useRecentFound({ latLng, mapZoom });
 * ```
 */
const useRecentFound = ({ latLng, mapZoom }: MapView) => {
  const level = getServerMapLevel(mapZoom);
  const { lat, lng } = latLng;
  const isRecentFoundFetchDisabled = isMapZoomFetchDisabled(mapZoom);

  const [debouncedLatLng, setDebouncedLatLng] = useState(latLng);

  const debouncedUpdateRef = useRef<
    ((next: { lat: number; lng: number }) => void) & { cancel: () => void }
  >(
    debounce((next: { lat: number; lng: number }) => {
      setDebouncedLatLng(next);
    }, 500)
  );

  useEffect(() => {
    debouncedUpdateRef.current({ lat, lng });
    return () => {
      debouncedUpdateRef.current.cancel();
    };
  }, [lat, lng]);

  const { lat: debouncedLatitude, lng: debouncedLongitude } = debouncedLatLng;

  return useAppQuery<RecentFoundResponse>(
    "public",
    ["recent-found", level, debouncedLatitude, debouncedLongitude],
    `/main/posts/recent-found?latitude=${debouncedLatitude}&longitude=${debouncedLongitude}&level=${level}`,
    {
      placeholderData: keepPreviousData,
      enabled: !isRecentFoundFetchDisabled,
    }
  );
};

export default useRecentFound;
