import { isSensitiveSentryValue } from "./isSensitiveSentryValue";

describe("isSensitiveSentryValue", () => {
  it.each(["Bearer abc.def", "authorization: bearer abc", "앞 eyJhbGciOi.eyJzdWIiOi.sig 뒤"])(
    "토큰처럼 보이면 true다 (%s)",
    (value) => expect(isSensitiveSentryValue(value)).toBe(true)
  );

  it.each(["", "/list/1", "forbearer", "eyJ.short"])("평범한 값이면 false다 (%s)", (value) =>
    expect(isSensitiveSentryValue(value)).toBe(false)
  );
});
