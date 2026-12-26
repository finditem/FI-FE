import { ApiBaseResponseType } from "@finditem/core/api";

export interface BlockUserResponse extends ApiBaseResponseType<BlockUserResult> {}

export interface BlockUserResult {
  content: BlockUserItem[];
  nextCursor: number | null;
  hasNext: boolean;
}

export interface BlockUserItem {
  userId: number;
  nickname: string;
  profileImage: string;
}
