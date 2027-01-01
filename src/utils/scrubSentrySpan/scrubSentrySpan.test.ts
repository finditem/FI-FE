import { scrubSentrySpan } from "./scrubSentrySpan";

type Span = Parameters<typeof scrubSentrySpan>[0];

describe("scrubSentrySpan", () => {
  it("이름과 속성의 민감한 값을 가리고 같은 객체를 돌려준다", () => {
    const span = {
      name: "GET /auth/callback?code=abc",
      attributes: {
        "http.request.header.authorization": "anything",
        "url.full": "https://finditem.kr/a?token=abc&page=1",
        note: "Bearer abc.def",
        list: ["Bearer abc.def", "/a?state=abc", "safe"],
        wrapped: { value: "Bearer abc.def", unit: "none" },
        "http.status_code": 200,
        empty: null,
      },
    } as unknown as Span;

    const result = scrubSentrySpan(span);

    expect(result).toBe(span);
    expect(result.name).toBe("GET /auth/callback?code=%5BRedacted%5D");
    expect(result.attributes).toEqual({
      "http.request.header.authorization": "[Redacted]",
      "url.full": "https://finditem.kr/a?token=%5BRedacted%5D&page=1",
      note: "[Redacted]",
      list: ["[Redacted]", "/a?state=%5BRedacted%5D", "safe"],
      wrapped: { value: "[Redacted]", unit: "none" },
      "http.status_code": 200,
      empty: null,
    });
  });
});
