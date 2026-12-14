import { ApiBaseResponseType } from "@finditem/core/api";
import { PreferredLanguage } from "@/api/fetch/user";

export interface PostTranslationData {
  postId: number;
  languageCode: PreferredLanguage;
  translatedTitle: string;
  translatedContent: string;
}

export interface PostTranslationResponse extends ApiBaseResponseType<PostTranslationData> {}
