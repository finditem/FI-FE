import { ApiBaseResponseType } from "@finditem/core/api";

export interface KakaoLoginResponseType extends ApiBaseResponseType<KakaoLoginType> {}

export interface KakaoLoginType {
  userId: number;
  isTemporaryPassword: boolean;
  termsAgreed: boolean;
}
