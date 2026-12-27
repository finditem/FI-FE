import { ApiBaseResponseType } from "@finditem/core/api";

export type PreferredLanguage = "KO" | "EN";

export interface PreferredLanguageData {
  preferredLanguage: PreferredLanguage;
}

export interface PreferredLanguageResponse extends ApiBaseResponseType<PreferredLanguageData> {}

export interface PreferredLanguageUpdateRequest {
  preferredLanguage: PreferredLanguage;
}
