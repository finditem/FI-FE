"use client";

import Image from "next/image";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/common";
import { usePlaceFavorite, type PlaceSummary } from "@/api/fetch/mapController";
import { useToast } from "@/context/ToastContext";
import { formatPlaceSchedule } from "@/utils";
import { getLoginRedirectPath } from "@finditem/core/utils";
import PlaceStatusBadge from "./_internal/PlaceStatusBadge/PlaceStatusBadge";

interface PlaceCardProps {
  place: PlaceSummary;
}

const PlaceCard = ({ place }: PlaceCardProps) => {
  const t = useTranslations("PlaceCard");
  const tFavorite = useTranslations("usePlaceFavorite");
  const { addToast } = useToast();
  const {
    placeId,
    name,
    thumbnailUrl,
    address,
    station,
    stationDistanceMeters,
    type,
    operationStatus,
    isFavorite,
  } = place;
  const { toggleFavorite, isPending } = usePlaceFavorite(placeId, {
    onSuccess: (nextIsFavorite) =>
      addToast(tFavorite(nextIsFavorite ? "addSuccess" : "removeSuccess"), "success"),
    onError: (error, nextIsFavorite) => {
      // 로그인이 필요한 동작이므로 인증 실패는 오류가 아니라 로그인 유도로 처리한다.
      // 홈은 보호 경로가 아니어서 authApi 인터셉터가 리다이렉트해 주지 않는다.
      // 인증 실패 후에는 클라이언트 인증 상태가 어긋나 있으므로, 인터셉터·authBootStrap과
      // 동일하게 라우터가 아닌 하드 내비게이션으로 넘긴다.
      if (isAxiosError(error) && error.response?.status === 401) {
        window.location.assign(
          getLoginRedirectPath(window.location.pathname + window.location.search)
        );
        return;
      }

      addToast(tFavorite(nextIsFavorite ? "addError" : "removeError"), "error");
    },
  });

  const time = formatPlaceSchedule(place);
  // 오픈 예정만 "11:00 오픈"처럼 시각 뒤에 문구가 붙는다.
  const schedule = time && operationStatus === "UPCOMING" ? t("openAt", { time }) : time;
  const scheduleIcon = type === "POPUP" ? "PlaceCalendar" : "PlaceClock";

  return (
    <li aria-label={name} className="flex items-center gap-3 py-4">
      <Image
        src={thumbnailUrl}
        alt=""
        width={100}
        height={100}
        className="size-[100px] shrink-0 rounded-2xl object-cover"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate text-body1-semibold text-black">{name}</p>
          <p className="truncate text-caption1-regular text-labelsVibrant-secondary">{address}</p>
          <div className="flex min-w-0 items-center gap-1">
            <Icon name="PlaceMarker" size={16} className="shrink-0" />
            <p className="truncate text-caption1-regular text-layout-header-default">
              {station} · {stationDistanceMeters}m
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <PlaceStatusBadge status={operationStatus} />
          {schedule && (
            <div className="flex items-center gap-1">
              <Icon name={scheduleIcon} size={16} className="shrink-0" />
              <p className="whitespace-nowrap text-caption1-medium text-labelsVibrant-primary">
                {schedule}
              </p>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        aria-pressed={isFavorite}
        aria-label={t("favoriteAriaLabel", { name })}
        disabled={isPending}
        onClick={() => toggleFavorite(isFavorite)}
        className="flex size-9 shrink-0 items-center justify-center disabled:opacity-50"
      >
        <Icon name={isFavorite ? "PlaceHeartActive" : "PlaceHeart"} size={24} />
      </button>
    </li>
  );
};

export default PlaceCard;
