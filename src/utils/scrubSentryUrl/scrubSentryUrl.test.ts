import { scrubSentryUrl } from "./scrubSentryUrl";

describe("scrubSentryUrl", () => {
  it.each(["code", "state", "token", "access_token", "refresh_token"])(
    "%s 값만 가리고 경로, 나머지 쿼리, 해시는 남긴다",
    (key) =>
      expect(scrubSentryUrl(`GET /auth/callback?${key}=secret-1&next=home#top`)).toBe(
        `GET /auth/callback?${key}=%5BRedacted%5D&next=home#top`
      )
  );

  it.each(["/list/1", "/list?page=1&q=a b", "GET /path"])(
    "가릴 값이 없으면 그대로 돌려준다 (%s)",
    (url) => expect(scrubSentryUrl(url)).toBe(url)
  );
});
