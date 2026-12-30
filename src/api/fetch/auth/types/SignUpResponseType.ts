import { ApiBaseResponseType } from "@finditem/core/api";

export interface SignUpResponseType extends ApiBaseResponseType<{
  id: string;
  temporaryPassword: boolean;
}> {}
