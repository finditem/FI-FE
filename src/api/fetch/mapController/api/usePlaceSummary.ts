"use client";

import { useAppQuery, ApiBaseResponseType } from "@finditem/core/api";
import { PlaceSummary } from "../types/SearchLocationPlacesType";

const usePlaceSummary = (placeId: number | null) => {
  return useAppQuery<ApiBaseResponseType<PlaceSummary>>(
    "public",
    ["place-summary", placeId],
    `/main/places/${placeId}/summary`,
    { enabled: placeId !== null }
  );
};

export default usePlaceSummary;
