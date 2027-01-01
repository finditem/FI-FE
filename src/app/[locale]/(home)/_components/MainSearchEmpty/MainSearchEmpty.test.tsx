import { render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { useSearchParams } from "next/navigation";
import enMessages from "@/messages/en.json";
import { MARKER_ID, POST_TYPE } from "../HOME_CONST";
import MainSearchEmpty from "./MainSearchEmpty";

jest.mock("next/navigation", () => ({
  ...jest.requireActual("next/navigation"),
  usePathname: () => "/",
  useRouter: () => ({ replace: jest.fn() }),
  useSearchParams: jest.fn(),
}));

const mockUseSearchParams = useSearchParams as jest.Mock;

describe("<MainSearchEmpty />", () => {
  it.each([
    ["모두보기", `${MARKER_ID}=1`, "이 위치에 등록된 게시글이 없어요"],
    ["분실물", `${MARKER_ID}=1&${POST_TYPE}=lost`, "이 위치에 등록된 분실물이 없어요"],
    ["발견물", `${MARKER_ID}=1&${POST_TYPE}=find`, "이 위치에 등록된 발견물이 없어요"],
  ])("%s 필터의 결과가 없으면 필터에 맞는 문구를 보여준다", (_, query, expected) => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams(query));

    render(<MainSearchEmpty />);

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it.each([
    ["all", "No posts in this area"],
    ["lost", "No lost items in this area"],
    ["find", "No found items in this area"],
  ])("영어 문구도 %s 필터에 맞게 바뀐다", (type, expected) => {
    const t = createTranslator({
      locale: "en",
      messages: enMessages,
      namespace: "MainSearchEmpty",
    });

    expect(t("emptyTitle", { type })).toBe(expected);
  });
});
