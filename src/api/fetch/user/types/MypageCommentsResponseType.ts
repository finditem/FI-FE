import { ApiBaseResponseType } from "@finditem/core/api";

export interface MypageCommentsResponseType extends ApiBaseResponseType<UserMeCommentsType> {}

export interface UserMeCommentsType {
  comments: CommentItem[];
  nextCursor: number;
  hasNext: boolean;
}

export interface CommentItem {
  commentId: number;
  postId: number;
  postTitle: string;
  content: string;
  likeCount: number;
  imageList?: { id: number; imageUrl: string }[];
  createdAt: string;
  like: boolean;
}

/**
 * 간단 정렬 타입
 * - LATEST: 최신순
 * - OLDEST: 오래된순
 */
export type SimpleSortType = "LATEST" | "OLDEST";
