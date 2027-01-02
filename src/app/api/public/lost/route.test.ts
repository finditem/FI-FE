/** @jest-environment node */
import { NextRequest } from "next/server";
import { GET } from "./route";

jest.mock("server-only", () => ({}));

const fetchMock = jest.fn();
const call = (query = "") => GET(new NextRequest(`http://localhost/api/public/lost${query}`));
const portalUrl = () => new URL(fetchMock.mock.calls[0][0]);
const xml = (items: string, total = "1", code = "00", message = "NORMAL SERVICE.") =>
  `<response><header><resultCode>${code}</resultCode><resultMsg>${message}</resultMsg></header><body><items>${items}</items><totalCount>${total}</totalCount></body></response>`;
const LIST_ITEM =
  "<item><atcId>L1</atcId><lstPlace>서울역</lstPlace><lstPrdtNm>지갑</lstPrdtNm><lstSbjt>검정 지갑 분실</lstSbjt><lstYmd>2026-12-20</lstYmd><prdtClNm>지갑</prdtClNm><rnum>7</rnum></item>";
const named = (id: string, name: string, subject = "", place = "") =>
  `<item><atcId>${id}</atcId><lstPrdtNm>${name}</lstPrdtNm><lstSbjt>${subject}</lstSbjt><lstPlace>${place}</lstPlace></item>`;

describe("GET /api/public/lost", () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.PUBLIC_DATA_PORTAL_API_KEY;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-20T03:00:00Z"), doNotFake: ["nextTick"] });
    process.env.PUBLIC_DATA_PORTAL_API_KEY = "test%2Bkey";
    fetchMock.mockReset().mockImplementation(async () => new Response(xml(LIST_ITEM)));
    global.fetch = fetchMock;
  });

  afterEach(() => jest.useRealTimers());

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

  it("기간이 없으면 최근 1개월로 조회하고 12시간 캐시를 쓴다", async () => {
    await call();
    expect(portalUrl().pathname).toBe(
      "/1320000/LostGoodsInfoInqireService/getLostGoodsInfoAccToClAreaPd"
    );
    expect(Object.fromEntries(portalUrl().searchParams)).toEqual({
      serviceKey: "test+key",
      START_YMD: "20261120",
      END_YMD: "20261220",
      pageNo: "1",
      numOfRows: "10",
    });
    expect(fetchMock.mock.calls[0][0]).toContain("?serviceKey=test%2Bkey&");
    expect(fetchMock.mock.calls[0][1]).toEqual({ method: "GET", next: { revalidate: 43200 } });
  });

  it("조건을 넘기고 날짜의 하이픈을 뺀다", async () => {
    await call(
      "?PRDT_CL_CD_01=PRA000&LST_LCT_CD=LCA000&START_YMD=2026-12-01&END_YMD=2026-12-10&pageNo=3&numOfRows=20"
    );
    expect(Object.fromEntries(portalUrl().searchParams)).toMatchObject({
      PRDT_CL_CD_01: "PRA000",
      LST_LCT_CD: "LCA000",
      START_YMD: "20261201",
      END_YMD: "20261210",
      pageNo: "3",
      numOfRows: "20",
    });
  });

  it("관리번호가 있으면 상세 주소에 관리번호와 순번만 넘긴다", async () => {
    await call("?atcId=L1&PRDT_CL_CD_01=PRA000");
    expect(portalUrl().pathname).toBe("/1320000/LostGoodsInfoInqireService/getLostGoodsDetailInfo");
    expect(Object.fromEntries(portalUrl().searchParams)).toEqual({
      serviceKey: "test+key",
      ATC_ID: "L1",
      LST_SN: "1",
    });
  });

  it.each([
    ["?pageNo=0&numOfRows=0", "1", "1"],
    ["?pageNo=abc&numOfRows=abc", "1", "10"],
    ["?pageNo=2&numOfRows=5000", "2", "100"],
  ])("쪽 번호와 건수를 허용 범위로 맞춘다 (%s)", async (query, pageNo, numOfRows) => {
    await call(query);
    expect(portalUrl().searchParams.get("pageNo")).toBe(pageNo);
    expect(portalUrl().searchParams.get("numOfRows")).toBe(numOfRows);
  });

  it("분실물 필드를 습득물과 같은 이름으로 바꾼다", async () => {
    expect(await (await call()).json()).toEqual({
      items: {
        item: [
          {
            atcId: "L1",
            depPlace: "서울역",
            fdFilePathImg: "",
            fdPrdtNm: "지갑",
            fdSbjt: "검정 지갑 분실",
            fdYmd: "2026-12-20",
            prdtClNm: "지갑",
            rnum: "7",
          },
        ],
      },
      numOfRows: 10,
      pageNo: 1,
      totalCount: 1,
    });
  });

  it("다른 이름으로 온 필드도 읽고 순번이 없으면 1로 채운다", async () => {
    fetchMock.mockImplementation(
      async () =>
        new Response(
          xml(
            "<item><MANAGE_ID>L9</MANAGE_ID><LS_PLC>부산역</LS_PLC><lstFilePathImg>http://img</lstFilePathImg><LS_THNG_DTLS>우산</LS_THNG_DTLS><NOTI_CONT>우산 분실</NOTI_CONT><LS_DE>20261201</LS_DE><THNG_CLASS_NM>기타</THNG_CLASS_NM></item>"
          )
        )
    );
    expect((await (await call()).json()).items.item).toEqual([
      {
        atcId: "L9",
        depPlace: "부산역",
        fdFilePathImg: "http://img",
        fdPrdtNm: "우산",
        fdSbjt: "우산 분실",
        fdYmd: "20261201",
        prdtClNm: "기타",
        rnum: "1",
      },
    ]);
  });

  it("결과가 없으면 빈 배열을 돌려준다", async () => {
    fetchMock.mockImplementation(async () => new Response(xml("", "0")));
    expect(await (await call()).json()).toMatchObject({ items: { item: [] }, totalCount: 0 });
  });

  it("검색어가 있으면 1,000건을 받아 이름, 제목, 장소로 거른 뒤 쪽을 나눈다", async () => {
    const items =
      named("L1", "지갑") +
      named("L2", "휴대폰", "지갑형 케이스") +
      named("L3", "가방") +
      named("L4", "우산", "", "지갑 가게");
    fetchMock.mockImplementation(async () => new Response(xml(items, "999")));
    const body = await (
      await call(`?PRDT_NM=${encodeURIComponent("지갑")}&numOfRows=2&pageNo=2`)
    ).json();

    expect(portalUrl().searchParams.get("pageNo")).toBe("1");
    expect(portalUrl().searchParams.get("numOfRows")).toBe("1000");
    expect(body.items.item.map((item: { atcId: string }) => item.atcId)).toEqual(["L4"]);
    expect(body).toMatchObject({ totalCount: 3, pageNo: 2, numOfRows: 2 });
  });

  it("포털 오류와 게이트웨이 차단의 사유를 돌려준다", async () => {
    fetchMock.mockImplementationOnce(async () => new Response(xml("", "0", "03", "NODATA_ERROR")));
    const noData = await call("?atcId=NONE");
    expect(noData.status).toBe(400);
    expect(await noData.json()).toEqual({ error: "NODATA_ERROR", code: "03" });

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
  });

  it("연결이 끊기면 500을 돌려준다", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    const res = await call();
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "서버 내부 오류" });
  });
});
