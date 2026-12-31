import type { ReviewEmotionType, ReviewHelpType } from "./ReviewCommonType";

export interface ReviewCreateRequest {
  /** 찾기 완료 id. 채팅방 상세의 findCompletion.findCompletionId 값 */
  findCompletionId: number;
  emotion: ReviewEmotionType;
  helpTypes: ReviewHelpType[];
  /** 상세 후기. 선택 입력, 최대 300자 */
  content?: string;
}

export interface ReviewIdResponse {
  reviewId: number;
}
