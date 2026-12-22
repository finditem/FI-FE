import { ApiBaseResponseType } from "@finditem/core/api";

export interface CheckCodeResponseType extends ApiBaseResponseType<{
  verified: boolean;
}> {}
