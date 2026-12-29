import { ApiBaseResponseType, PreferredLanguage } from "@finditem/core/api";

export type { PreferredLanguage };

export interface PreferredLanguageData {
  preferredLanguage: PreferredLanguage;
}

export interface PreferredLanguageResponse extends ApiBaseResponseType<PreferredLanguageData> {}

export interface PreferredLanguageUpdateRequest {
  preferredLanguage: PreferredLanguage;
}
