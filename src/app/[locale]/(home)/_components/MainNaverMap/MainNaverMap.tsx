"use client";

import { BaseNaverMap } from "@/components";
import useMainNaverMap from "../../_hooks/useMainNaverMap/useMainNaverMap";
import useWatchUserLocation from "../../_hooks/useWatchUserLocation/useWatchUserLocation";
import {
  useGetMarker,
  isMarkerFetchDisabledByZoom,
  useSearchLocationPlaces,
  useNearbyPostMarkers,
  usePlaceSummary,
} from "@/api/fetch/mapController";
import type { PlaceType } from "@/api/fetch/mapController";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useRef } from "react";
import {
  CATEGORY,
  FEED_PARAM,
  MARKER_ID,
  PLACE_FILTER_PARAM,
  PLACE_FILTER_TO_CATEGORY,
  PLACE_FILTER_VALUES,
  PLACE_ID_PARAM,
  PLACE_RADIUS_M,
  PLACE_SELECTED_MAP_ZOOM,
  POST_TYPE,
} from "../HOME_CONST";
import type { PlaceFilterValue } from "../HOME_CONST";
import { useMainNaverMapStore } from "@/store";

const MainNaverMap = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const triggerZoomReset = useMainNaverMapStore((s) => s.triggerZoomReset);
  const triggerMarkerSheetSnap = useMainNaverMapStore((s) => s.triggerMarkerSheetSnap);
  const { mapCenter, mapZoom, setMapZoom, setLatLng } = useMainNaverMap();
  const { userLocation, heading } = useWatchUserLocation();

  const placeParam = searchParams.get(PLACE_FILTER_PARAM);
  const placeType: PlaceType | null =
    placeParam && (PLACE_FILTER_VALUES as readonly string[]).includes(placeParam)
      ? PLACE_FILTER_TO_CATEGORY[placeParam as PlaceFilterValue]
      : null;
  const isPlaceMode = placeType !== null;

  const placeIdParam = Number(searchParams.get(PLACE_ID_PARAM));
  const selectedPlaceId = isPlaceMode && placeIdParam > 0 ? placeIdParam : null;

  const { data: markerData } = useGetMarker({ latLng: mapCenter, mapZoom });
  const { data: placesData } = useSearchLocationPlaces(placeType, {
    latLng: mapCenter,
    mapZoom,
  });
  const { data: nearbyMarkerData } = useNearbyPostMarkers(selectedPlaceId, {});
  // 반경 원의 중심은 마커 목록이 아니라 summary에서 받는다. 마커 클릭으로 지도가 이동하면
  // 목록이 새 중심 기준으로 다시 조회되어, 선택한 장소가 목록에서 빠질 수 있기 때문이다.
  const { data: selectedPlaceData } = usePlaceSummary(selectedPlaceId);

  const placeMarkers = placesData?.result?.placeMarkers;
  const selectedPlace = selectedPlaceData?.result;
  const showPostMarkers = !isPlaceMode && !isMarkerFetchDisabledByZoom(mapZoom);

  // 줌은 클릭 핸들러가 아니라 선택 상태에 맞춘다. 클릭에만 두면 URL로 바로 들어오거나
  // 뒤로가기로 선택이 복원될 때 줌이 빠져 500m 원이 화면을 덮는다.
  const prevSelectedPlaceIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (prevSelectedPlaceIdRef.current === selectedPlaceId) return;
    prevSelectedPlaceIdRef.current = selectedPlaceId;
    if (selectedPlaceId !== null) setMapZoom(PLACE_SELECTED_MAP_ZOOM);
  }, [selectedPlaceId, setMapZoom]);

  const handleMarkerClick = (postId: number, position: { lat: number; lng: number }) => {
    triggerZoomReset();
    setLatLng(position);
    const params = new URLSearchParams(searchParams.toString());
    // 이전 칩이나 시트의 필터가 남으면 누른 마커의 게시글이 걸러져 빈 시트가 나온다.
    ["search", FEED_PARAM, POST_TYPE, CATEGORY].forEach((key) => params.delete(key));
    params.set(MARKER_ID, String(postId));
    router.push(`/?${params.toString()}`, { scroll: false });
    triggerMarkerSheetSnap();
  };

  const handlePlaceMarkerClick = (placeId: number, position: { lat: number; lng: number }) => {
    setLatLng(position);
    const params = new URLSearchParams(searchParams.toString());
    // 바텀시트는 marker-id를 place-id보다 먼저 보므로, 남아 있으면 장소 상세가 열리지 않는다.
    params.delete(MARKER_ID);
    params.set(PLACE_ID_PARAM, String(placeId));
    router.replace(`/?${params.toString()}`, { scroll: false });
    triggerMarkerSheetSnap();
  };

  return (
    <BaseNaverMap
      center={mapCenter}
      zoom={mapZoom}
      draggable
      onZoomChange={(nextZoom) => setMapZoom(nextZoom)}
      onDragEnd={(nextCenter) => setLatLng(nextCenter)}
      onCenterChange={(nextCenter) => setLatLng(nextCenter)}
      markerData={
        selectedPlace ? nearbyMarkerData?.result : showPostMarkers ? markerData?.result : undefined
      }
      placeMarkerData={isPlaceMode ? placeMarkers : undefined}
      selectedPlaceId={selectedPlaceId}
      userLocation={userLocation}
      userHeading={heading}
      onPlaceMarkerClick={handlePlaceMarkerClick}
      showCircle={!!selectedPlace}
      circleCenter={
        selectedPlace ? { lat: selectedPlace.latitude, lng: selectedPlace.longitude } : undefined
      }
      radius={PLACE_RADIUS_M.outer}
      innerRadius={PLACE_RADIUS_M.inner}
      onMarkerClick={handleMarkerClick}
    />
  );
};

export default MainNaverMap;
