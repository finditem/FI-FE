/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "./route";

jest.mock("server-only", () => ({}));

const fetchMock = jest.fn();
const call = (query = "") => GET(new NextRequest(`http://localhost/api/vworld${query}`));

describe("GET /api/vworld", () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.VWORLD_API_KEY;

  beforeEach(() => {
    process.env.VWORLD_API_KEY = "vworld-key";
    fetchMock.mockReset().mockResolvedValue(Response.json({ response: { status: "OK" } }));
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.VWORLD_API_KEY;
    else process.env.VWORLD_API_KEY = originalKey;
  });

  it.each([
    ["", "Query is required"],
    [`?query=${"a".repeat(101)}`, "Query is too long"],
  ])("검색어가 없거나 100자를 넘으면 400을 돌려준다", async (query, error) => {
    const res = await call(query);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("100자까지는 검색한다", async () => {
    expect((await call(`?query=${"a".repeat(100)}`)).status).toBe(200);
  });

  it("도로명 주소 검색을 대신 부르고 응답을 그대로 돌려준다", async () => {
    const res = await call(`?query=${encodeURIComponent("세종대로 110&key=x")}`);
    const url = new URL(fetchMock.mock.calls[0][0]);

    expect(url.origin + url.pathname).toBe("https://api.vworld.kr/req/search");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      service: "search",
      request: "search",
      key: "vworld-key",
      query: "세종대로 110&key=x",
      type: "address",
      category: "road",
    });
    expect(fetchMock.mock.calls[0][1]).toEqual({ next: { revalidate: 86400 } });
    expect(await res.json()).toEqual({ response: { status: "OK" } });
  });

  it("연결이 끊기거나 JSON이 아니면 500을 돌려준다", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    const res = await call("?query=서울");
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Failed to fetch address" });

    fetchMock.mockResolvedValueOnce(new Response("<html>"));
    expect((await call("?query=서울")).status).toBe(500);
  });
});
