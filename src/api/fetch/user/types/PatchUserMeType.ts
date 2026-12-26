import { ApiBaseResponseType, type UserType } from "@finditem/core/api";

export interface PatchUsersMeResponse extends ApiBaseResponseType<PatchUserMeType> {}

interface PatchUserMeType {
  userId: number;
  nickname: string;
  email: string;
  profileImg: string;
  role: UserType;
}
