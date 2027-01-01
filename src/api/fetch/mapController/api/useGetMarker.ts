import { useAppQuery } from "@finditem/core/api";
import { GetMarkerResponse } from "../types/GetMarkerType";
import { MapView } from "../types/MapQueryType";
import { getServerMapLevel } from "@finditem/core/utils";
import { keepPreviousData } from "@tanstack/react-query";
import { isMapZoomFetchDisabled } from "./isMapZoomFetchDisabled";

export const isMarkerFetchDisabledByZoom = (mapZoom: number): boolean => {
  return isMapZoomFetchDisabled(mapZoom);
};

/**
 * 지도 중심 주변의 게시글 마커를 조회한다. 너무 축소한 상태에서는 조회하지 않는다.
 *
 * @param view - 지도 중심 좌표와 네이버 줌
 *
 * @example
 * ```ts
 * const { data: markerData } = useGetMarker({ latLng, mapZoom });
 * ```
 */
const useGetMarker = ({ latLng, mapZoom }: MapView) => {
  const level = getServerMapLevel(mapZoom);
  const { lat: latitude, lng: longitude } = latLng;

  const isMarkerFetchDisabled = isMarkerFetchDisabledByZoom(mapZoom);

  return useAppQuery<GetMarkerResponse>(
    "public",
    ["marker", latitude, longitude, level],
    `/main/posts/marker?latitude=${latitude}&longitude=${longitude}&level=${level}`,
    {
      placeholderData: keepPreviousData,
      enabled: !isMarkerFetchDisabled,
    }
  );
};

export default useGetMarker;
