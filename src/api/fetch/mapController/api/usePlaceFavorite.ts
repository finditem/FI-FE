"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type ApiBaseResponseType } from "@finditem/core/api";
import type { PlaceSummary } from "../types/SearchLocationPlacesType";

/** `result.places` 배열을 가진 장소 목록 캐시들의 쿼리 키 접두사 */
const PLACE_LIST_QUERY_KEYS = ["search-location-places", "neighborhood-places"];

type PlaceListCache = ApiBaseResponseType<{ places?: PlaceSummary[] }>;
type PlaceSummaryCache = ApiBaseResponseType<PlaceSummary>;
type FavoriteContext = { previousIsFavorite: boolean };

interface UsePlaceFavoriteOptions {
  /** 저장이나 취소에 성공한 뒤 실행한다. `isFavorite`는 바뀐 상태다. */
  onSuccess?: (isFavorite: boolean) => void;
  /** 이전 상태로 되돌린 뒤 실행한다. `isFavorite`는 바꾸려던 상태다. */
  onError?: (error: unknown, isFavorite: boolean) => void;
}

/** 장소 상세 캐시 1건의 `isFavorite`를 뒤집는다. 캐시가 비어 있으면 그대로 둔다. */
export const setFavoriteInPlaceSummary = (
  cache: PlaceSummaryCache | undefined,
  isFavorite: boolean
): PlaceSummaryCache | undefined =>
  cache?.result ? { ...cache, result: { ...cache.result, isFavorite } } : cache;

/** 장소 목록 캐시에서 해당 `placeId`만 찾아 `isFavorite`를 뒤집는다. */
export const setFavoriteInPlaceList = (
  cache: PlaceListCache | undefined,
  placeId: number,
  isFavorite: boolean
): PlaceListCache | undefined => {
  const places = cache?.result?.places;
  if (!places) return cache;

  return {
    ...cache,
    result: {
      ...cache.result,
      places: places.map((place) => (place.placeId === placeId ? { ...place, isFavorite } : place)),
    },
  };
};

/**
 * 가보고 싶은 장소 추가/취소. 로그인이 필요합니다.
 *
 * @remarks
 * 같은 장소의 `isFavorite`가 상세(`place-summary`)와 목록(`search-location-places`,
 * `neighborhood-places`) 캐시에 흩어져 있어, 낙관적 업데이트에서 세 곳을 함께 뒤집습니다.
 * 실패하면 이전 값으로 되돌리고, 성공/실패와 무관하게 마지막에 무효화해 서버 값으로 맞춥니다.
 * 안내 문구나 로그인 화면 이동은 쓰는 쪽에서 `options`로 넘깁니다.
 *
 * @param placeId - 장소 번호
 * @param options - 성공하거나 실패했을 때 실행할 콜백
 *
 * @example
 * ```ts
 * const { toggleFavorite, isPending } = usePlaceFavorite(placeId, { onError: showToast });
 *
 * toggleFavorite(place.isFavorite);
 * ```
 */
const usePlaceFavorite = (placeId: number, options?: UsePlaceFavoriteOptions) => {
  const queryClient = useQueryClient();

  const patchCaches = (isFavorite: boolean) => {
    queryClient.setQueriesData<PlaceSummaryCache>({ queryKey: ["place-summary", placeId] }, (old) =>
      setFavoriteInPlaceSummary(old, isFavorite)
    );

    queryClient.setQueriesData<PlaceListCache>(
      { predicate: (query) => PLACE_LIST_QUERY_KEYS.includes(query.queryKey[0] as string) },
      (old) => setFavoriteInPlaceList(old, placeId, isFavorite)
    );
  };

  const invalidatePlaceQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["place-summary", placeId] });
    queryClient.invalidateQueries({
      predicate: (query) => PLACE_LIST_QUERY_KEYS.includes(query.queryKey[0] as string),
    });
    // 마이페이지 찜한 장소 목록은 무한 스크롤 캐시라 낙관적 업데이트 대신 무효화만 한다.
    queryClient.invalidateQueries({ queryKey: ["favorite-places"] });
  };

  const buildOptions = (nextIsFavorite: boolean) => ({
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["place-summary", placeId] });
      patchCaches(nextIsFavorite);
      return { previousIsFavorite: !nextIsFavorite };
    },
    onSuccess: () => options?.onSuccess?.(nextIsFavorite),
    onError: (error: unknown, _variables: unknown, context: unknown) => {
      const typedContext = context as FavoriteContext | undefined;
      if (typedContext) patchCaches(typedContext.previousIsFavorite);
      options?.onError?.(error, nextIsFavorite);
    },
    onSettled: invalidatePlaceQueries,
  });

  const addFavorite = useAppMutation<
    void,
    ApiBaseResponseType<{ placeId: number; isFavorite: boolean }>
  >("auth", `/places/${placeId}/favorites`, "post", buildOptions(true));

  const removeFavorite = useAppMutation<
    void,
    ApiBaseResponseType<{ placeId: number; isFavorite: boolean }>
  >("auth", `/places/${placeId}/favorites`, "delete", buildOptions(false));

  return {
    toggleFavorite: (isFavorite: boolean) =>
      isFavorite ? removeFavorite.mutate() : addFavorite.mutate(),
    isPending: addFavorite.isPending || removeFavorite.isPending,
  };
};

export default usePlaceFavorite;
