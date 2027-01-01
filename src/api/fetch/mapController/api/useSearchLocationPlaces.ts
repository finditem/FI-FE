"use client";

import { useAppQuery } from "@finditem/core/api";
import { PlaceType, SearchLocationPlacesResponse } from "../types/SearchLocationPlacesType";
import { MapView } from "../types/MapQueryType";
import { getServerMapLevel } from "@finditem/core/utils";
import { debounce } from "es-toolkit/compat";
import { useEffect, useRef, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";

/**
 * 지도 중심 주변의 장소를 조회한다. 중심이 바뀌면 0.5초 동안 멈춘 뒤 조회한다.
 *
 * @param type - 장소 종류. `null`이면 조회하지 않는다.
 * @param view - 지도 중심 좌표와 네이버 줌
 *
 * @example
 * ```ts
 * const { data: placesData } = useSearchLocationPlaces("CAFE", { latLng, mapZoom });
 * ```
 */
const useSearchLocationPlaces = (type: PlaceType | null, { latLng, mapZoom }: MapView) => {
  const level = getServerMapLevel(mapZoom);
  const { lat, lng } = latLng;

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

  const { lat: latitude, lng: longitude } = debouncedLatLng;

  return useAppQuery<SearchLocationPlacesResponse>(
    "public",
    ["search-location-places", type, level, latitude, longitude],
    `/main/places/search-location?latitude=${latitude}&longitude=${longitude}&level=${level}&type=${type}`,
    {
      placeholderData: keepPreviousData,
      enabled: type !== null,
    }
  );
};

export default useSearchLocationPlaces;
