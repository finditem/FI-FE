/** 감정 유형. MOVED(감동), GRATEFUL(감사), HEART_FLUTTERED(심쿵) */
export type ReviewEmotionType = "MOVED" | "GRATEFUL" | "HEART_FLUTTERED";

/** 도움 경험. 작성할 때는 1개 이상 선택하고, 조회할 때는 응답에 담긴 순서대로 노출한다. */
export type ReviewHelpType =
  | "KIND_AND_WARM"
  | "TRUSTWORTHY_COMMUNICATION"
  | "QUICK_RESPONSE"
  | "SAFE_STORAGE"
  | "USEFUL_INFORMATION";
