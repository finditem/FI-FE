import { ApiBaseResponseType } from "@finditem/core/api";

export interface AppleLoginResponseType extends ApiBaseResponseType<AppleLoginType> {}

export interface AppleLoginType {
  userId: number;
  isTemporaryPassword: boolean;
  termsAgreed: boolean;
}
