/**
 * 게시글 및 아이템과 관련된 타입 정의입니다.
 *
 * @author jikwon
 */

export type { CategoryType, ItemStatus, PostType } from "@finditem/core/api";

/**
 * 마이페이지 활동 내역 타입
 * - POST: 게시글
 * - COMMENT: 댓글
 * - FAVORITE: 즐겨찾기
 * - INQUIRY: 문의
 * - REPORT: 신고
 */

export type ActivityType = "POST" | "COMMENT" | "FAVORITE" | "INQUIRY" | "REPORT";

/**
 * 간단 정렬 타입
 * - LATEST: 최신순
 * - OLDEST: 오래된순
 */

export type SimpleSortType = "LATEST" | "OLDEST";
