/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "./route";

jest.mock("server-only", () => ({}));

const fetchMock = jest.fn();
const call = (query = "") => GET(new NextRequest(`http://localhost/api/public/found${query}`));
const portalUrl = () => new URL(fetchMock.mock.calls[0][0]);
const xml = (items: string, total = "2", code = "00", message = "NORMAL SERVICE.") =>
  `<response><header><resultCode>${code}</resultCode><resultMsg>${message}</resultMsg></header><body><items>${items}</items><totalCount>${total}</totalCount></body></response>`;
const WALLET =
  "<item><atcId>F1</atcId><fdPrdtNm>지갑</fdPrdtNm><depPlace>강남경찰서</depPlace></item>";
const PHONE =
  "<item><atcId>F2</atcId><fdPrdtNm>휴대폰</fdPrdtNm><fdSbjt>검정 지갑형 케이스</fdSbjt></item>";
const UMBRELLA =
  "<item><atcId>F3</atcId><fdPrdtNm>우산</fdPrdtNm><fdPlace>지갑 가게 앞</fdPlace></item>";
const BAG = "<item><atcId>F4</atcId><fdPrdtNm>가방</fdPrdtNm></item>";

describe("GET /api/public/found", () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.PUBLIC_DATA_PORTAL_API_KEY;

  beforeEach(() => {
    process.env.PUBLIC_DATA_PORTAL_API_KEY = "test%2Bkey";
    fetchMock.mockReset().mockImplementation(async () => new Response(xml(WALLET + PHONE)));
    global.fetch = fetchMock;
  });

  afterAll(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.PUBLIC_DATA_PORTAL_API_KEY;
    else process.env.PUBLIC_DATA_PORTAL_API_KEY = originalKey;
  });

  it("API 키가 없으면 포털을 부르지 않고 500을 돌려준다", async () => {
    delete process.env.PUBLIC_DATA_PORTAL_API_KEY;
    const res = await call();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "API 키가 설정되지 않았습니다." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("목록 주소로 조건을 넘기고 12시간 캐시를 쓴다", async () => {
    await call(
      "?PRDT_CL_CD_01=PRA000&PRDT_CL_CD_02=PRA300&FD_COL_CD=CL1002&START_YMD=20261201&END_YMD=20261231&N_FD_LCT_CD=LCA000&pageNo=3&numOfRows=20"
    );
    expect(portalUrl().pathname).toBe(
      "/1320000/LosfundInfoInqireService/getLosfundInfoAccToClAreaPd"
    );
    expect(Object.fromEntries(portalUrl().searchParams)).toEqual({
      serviceKey: "test+key",
      PRDT_CL_CD_01: "PRA000",
      PRDT_CL_CD_02: "PRA300",
      FD_COL_CD: "CL1002",
      START_YMD: "20261201",
      END_YMD: "20261231",
      N_FD_LCT_CD: "LCA000",
      pageNo: "3",
      numOfRows: "20",
    });
    expect(fetchMock.mock.calls[0][1]).toEqual({ method: "GET", next: { revalidate: 43200 } });
  });

  it("이미 인코딩된 API 키를 다시 인코딩하지 않는다", async () => {
    await call();
    expect(fetchMock.mock.calls[0][0]).toContain("?serviceKey=test%2Bkey&");
  });

  it("관리번호가 있으면 상세 주소를 부른다", async () => {
    await call("?atcId=F1");
    expect(portalUrl().pathname).toBe("/1320000/LosfundInfoInqireService/getLosfundDetailInfo");
    expect(portalUrl().searchParams.get("ATC_ID")).toBe("F1");
    expect(portalUrl().searchParams.get("FD_SN")).toBe("1");
  });

  it.each([
    ["", "1", "10"],
    ["?pageNo=0&numOfRows=0", "1", "1"],
    ["?pageNo=-2&numOfRows=-5", "1", "1"],
    ["?pageNo=abc&numOfRows=abc", "1", "10"],
    ["?pageNo=2&numOfRows=5000", "2", "100"],
  ])("쪽 번호와 건수를 허용 범위로 맞춘다 (%s)", async (query, pageNo, numOfRows) => {
    await call(query);
    expect(portalUrl().searchParams.get("pageNo")).toBe(pageNo);
    expect(portalUrl().searchParams.get("numOfRows")).toBe(numOfRows);
  });

  it("XML 목록을 JSON으로 바꾼다", async () => {
    const res = await call("?pageNo=2&numOfRows=20");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      items: {
        item: [
          { atcId: "F1", fdPrdtNm: "지갑", depPlace: "강남경찰서" },
          { atcId: "F2", fdPrdtNm: "휴대폰", fdSbjt: "검정 지갑형 케이스" },
        ],
      },
      numOfRows: 20,
      pageNo: 2,
      totalCount: 2,
    });
  });

  it("한 건이어도 배열로, 없으면 빈 배열로 돌려준다", async () => {
    fetchMock.mockImplementationOnce(async () => new Response(xml(WALLET, "1")));
    expect((await (await call()).json()).items.item).toHaveLength(1);
    fetchMock.mockImplementationOnce(async () => new Response(xml("", "0")));
    expect(await (await call()).json()).toMatchObject({ items: { item: [] }, totalCount: 0 });
  });

  it("검색어가 있으면 1,000건을 받아 이름, 제목, 장소로 거른 뒤 쪽을 나눈다", async () => {
    fetchMock.mockImplementation(
      async () => new Response(xml(WALLET + PHONE + BAG + UMBRELLA, "999"))
    );
    const query = `?PRDT_NM=${encodeURIComponent("지갑")}&numOfRows=2`;
    const first = await (await call(`${query}&pageNo=1`)).json();
    const second = await (await call(`${query}&pageNo=2`)).json();

    expect(portalUrl().searchParams.get("pageNo")).toBe("1");
    expect(portalUrl().searchParams.get("numOfRows")).toBe("1000");
    expect(first.items.item.map((item: { atcId: string }) => item.atcId)).toEqual(["F1", "F2"]);
    expect(second.items.item.map((item: { atcId: string }) => item.atcId)).toEqual(["F3"]);
    expect(second).toMatchObject({ totalCount: 3, pageNo: 2, numOfRows: 2 });
  });

  it("포털이 오류 코드를 주면 400과 사유를 돌려준다", async () => {
    fetchMock.mockImplementation(async () => new Response(xml("", "0", "03", "NODATA_ERROR")));
    const res = await call("?atcId=NONE");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "NODATA_ERROR", code: "03" });
  });

  it("게이트웨이가 막으면 같은 상태 코드와 사유를 돌려준다", async () => {
    fetchMock.mockImplementationOnce(
      async () =>
        new Response(
          "<r><errMsg>SERVICE ERROR</errMsg><returnReasonCode>22</returnReasonCode></r>",
          { status: 429 }
        )
    );
    const blocked = await call();
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ error: "SERVICE ERROR", code: "22" });

    fetchMock.mockImplementationOnce(async () => new Response("", { status: 502 }));
    const empty = await call();
    expect(empty.status).toBe(502);
    expect(await empty.json()).toEqual({ error: "포털 서버 연결 실패" });
  });

  it("연결이 끊기거나 XML이 깨지면 500을 돌려준다", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    const disconnected = await call();
    expect(disconnected.status).toBe(500);
    expect(await disconnected.json()).toEqual({ error: "서버 내부 오류" });

    fetchMock.mockImplementationOnce(async () => new Response("<response><header>"));
    expect((await call()).status).toBe(500);
  });
});
