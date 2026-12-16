import { ApiBaseResponseType } from "@finditem/core/api";
import { NoticeCategory } from "@/types";

export interface NoticeDetail {
  noticeId: number;
  title: string;
  content: string;
  summary: string;
  category: NoticeCategory;
  pinned: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  authorName: string;
  thumbnailUrl: string;
  images: string[];
  isNew: boolean;
  isHot: boolean;
  createdAt: string;
  updatedAt: string;
  likeStatus: boolean;
}

export interface NoticeDetailResponse extends ApiBaseResponseType<NoticeDetail> {}
