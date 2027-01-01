import type { PlaceSummary } from "@/api/fetch/mapController";

export const MOCK_AUTH_REFRESH = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: { userId: 1, temporaryPassword: false },
};

export const MOCK_USERS_ME = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: { userId: 1, nickName: "테스트유저", profileImage: "", email: "test@test.com" },
};

export const MOCK_MARKER = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: [],
};

export const MOCK_RECENT_FOUND_EMPTY = {
  isSuccess: true,
  code: "200",
  message: "OK",
  result: [],
};

export const MOCK_PLACE: PlaceSummary = {
  placeId: 1,
  name: "성수 로스터리",
  address: "서울 성동구 연무장길 1",
  latitude: 37.5445,
  longitude: 127.056,
  station: "성수역",
  stationDistanceMeters: 234,
  type: "CAFE",
  thumbnailUrl: "https://picsum.photos/200/200?random=1",
  operationStatus: "OPEN",
  operationPeriod: null,
  todayBusinessHours: [{ type: "BUSINESS", startTime: "07:30:00", endTime: "18:00:00" }],
  isFavorite: false,
};

/** `MOCK_PLACE`에서 500m 넘게 떨어진 장소입니다. */
export const MOCK_FAR_PLACE: PlaceSummary = {
  ...MOCK_PLACE,
  placeId: 2,
  name: "뚝섬 브루어리",
  latitude: 37.5545,
};
