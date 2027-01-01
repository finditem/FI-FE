import type { Event } from "@sentry/nextjs";
import { scrubSentryEvent } from "./scrubSentryEvent";

const scrub = (event: Event) => scrubSentryEvent(event);

describe("scrubSentryEvent", () => {
  it("같은 이벤트 객체를 돌려주고 빈 이벤트도 처리한다", () => {
    const event: Event = { message: "오류" };
    expect(scrub(event)).toBe(event);
    expect(event).toEqual({ message: "오류" });
  });

  it("요청의 쿠키를 빼고 주소, 헤더, 쿼리를 가린다", () => {
    const { request } = scrub({
      request: {
        url: "https://finditem.kr/auth?code=abc",
        cookies: { access_token: "abc" },
        headers: { Authorization: "abc", Accept: "text/html" },
        query_string: "state=abc&page=1",
      },
    });
    expect(request).toEqual({
      url: "https://finditem.kr/auth?code=%5BRedacted%5D",
      headers: { Authorization: "[Redacted]", Accept: "text/html" },
      query_string: "state=%5BRedacted%5D&page=1",
    });
  });

  it.each([
    ['{"password":"abc","title":"지갑"}', '{"password":"[Redacted]","title":"지갑"}'],
    ["password=abc", "[Redacted]"],
    ['"문자열"', "[Redacted]"],
    ["", ""],
    [
      { phone: "010", title: "지갑" },
      { phone: "[Redacted]", title: "지갑" },
    ],
  ])("요청 본문을 형식에 맞게 가린다 (%j)", (data, expected) => {
    expect(scrub({ request: { data } }).request?.data).toEqual(expected);
  });

  it("사용자의 IP와 이메일을 빼고 ID는 남긴다", () => {
    expect(
      scrub({ user: { id: "1", email: "user@example.com", ip_address: "127.0.0.1" } }).user
    ).toEqual({ id: "1" });
  });

  it("extra와 contexts를 키 이름과 값의 모양으로 가린다", () => {
    const event = scrub({
      extra: { nested: { refreshToken: "abc", list: ["Bearer abc", "safe"] }, code: "ERR_1" },
      contexts: { custom: { userEmail: "user@example.com", count: 1 } },
    });
    expect(event.extra).toEqual({
      nested: { refreshToken: "[Redacted]", list: ["[Redacted]", "safe"] },
      code: "ERR_1",
    });
    expect(event.contexts).toEqual({ custom: { userEmail: "[Redacted]", count: 1 } });
  });

  it("순환 참조와 너무 깊은 값은 통째로 가린다", () => {
    const circular: Record<string, unknown> = { name: "a" };
    circular.self = circular;
    const deep = { a: { b: { c: { d: { e: { f: { g: "깊은 값" } } } } } } };
    const { extra } = scrub({ extra: { circular, deep } });

    expect(extra?.circular).toEqual({ name: "a", self: "[Redacted]" });
    expect(JSON.stringify(extra?.deep)).not.toContain("깊은 값");
  });

  it("브레드크럼의 주소와 스택 프레임의 변수를 가린다", () => {
    const event = scrub({
      breadcrumbs: [
        { message: "그대로" },
        { data: { url: "/a?token=abc", from: "/b?code=abc", to: "/c", password: "abc" } },
      ],
      exception: {
        values: [
          { stacktrace: { frames: [{ vars: { secretKey: "abc", x: "Bearer abc" } }, {}] } },
          { type: "Error" },
        ],
      },
    });
    expect(event.breadcrumbs).toEqual([
      { message: "그대로" },
      {
        data: {
          url: "/a?token=%5BRedacted%5D",
          from: "/b?code=%5BRedacted%5D",
          to: "/c",
          password: "[Redacted]",
        },
      },
    ]);
    expect(event.exception?.values?.[0].stacktrace?.frames?.[0].vars).toEqual({
      secretKey: "[Redacted]",
      x: "[Redacted]",
    });
  });
});
