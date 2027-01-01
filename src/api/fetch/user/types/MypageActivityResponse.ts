import { ApiBaseResponseType } from "@finditem/core/api";

export interface MypageActivityResponse extends ApiBaseResponseType<MypageActivityType> {}

export interface MypageActivityType {
  activities: ActivityGroupItemType[];
  nextCursor: number;
  hasNext: boolean;
}

export interface ActivityGroupItemType {
  date: string;
  activities: ActivityEachItemType[];
}

export interface ActivityEachItemType {
  type: ActivityDetailType;
  id: number;
  title: string;
  content: string;
  createdAt: string;
}

export type ActivityDetailType =
  | "POST"
  | "COMMENT"
  | "FAVORITE"
  | "INQUIRY"
  | "INQUIRY_RECEIVED"
  | "INQUIRY_ANSWERED"
  | "REPORT"
  | "REPORT_RECEIVED"
  | "REPORT_ANSWERED";

/**
 * 마이페이지 활동 내역 타입
 * - POST: 게시글
 * - COMMENT: 댓글
 * - FAVORITE: 즐겨찾기
 * - INQUIRY: 문의
 * - REPORT: 신고
 */
export type ActivityType = "POST" | "COMMENT" | "FAVORITE" | "INQUIRY" | "REPORT";
