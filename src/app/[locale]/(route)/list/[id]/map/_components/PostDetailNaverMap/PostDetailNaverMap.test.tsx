import { render, screen } from "@testing-library/react";
import { useSearchParams } from "next/navigation";
import PostDetailNaverMap from "./PostDetailNaverMap";

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
}));

jest.mock("@/components/domain", () => ({
  BaseNaverMap: ({ center, zoom, draggable = false, children }: any) => (
    <div
      data-testid="base-naver-map"
      data-lat={center.lat}
      data-lng={center.lng}
      data-zoom={zoom}
      data-draggable={draggable}
    >
      {children}
    </div>
  ),
}));

const mockUseSearchParams = useSearchParams as jest.Mock;

describe("PostDetailNaverMap", () => {
  it("searchParams가 없을 때 기본 주소가 표시되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({ get: () => null });

    render(<PostDetailNaverMap />);

    expect(screen.getByText("서울특별시 중구 세종대로 110 서울특별시청")).toBeInTheDocument();
    const map = screen.getByTestId("base-naver-map");
    expect(map).toHaveAttribute("data-lat", "37.566370748");
    expect(map).toHaveAttribute("data-lng", "126.977918341");
  });

  it("searchParams의 address가 화면에 표시되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === "address" ? "서울특별시 마포구 양화로 160" : null),
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByText("서울특별시 마포구 양화로 160")).toBeInTheDocument();
  });

  it("URL 인코딩된 address가 디코딩되어 표시되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) =>
        key === "address" ? encodeURIComponent("서울특별시 강남구 테헤란로 427") : null,
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByText("서울특별시 강남구 테헤란로 427")).toBeInTheDocument();
  });

  it("sr-only 제목 '지도 영역'이 렌더링되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({ get: () => null });

    render(<PostDetailNaverMap />);

    expect(screen.getByRole("heading", { name: "지도 영역" })).toBeInTheDocument();
  });

  it("searchParams의 좌표가 지도에 올바르게 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => {
        const params: Record<string, string> = { lat: "37.5565", lng: "126.9239" };
        return params[key] ?? null;
      },
    });

    render(<PostDetailNaverMap />);

    const map = screen.getByTestId("base-naver-map");
    expect(map).toHaveAttribute("data-lat", "37.5565");
    expect(map).toHaveAttribute("data-lng", "126.9239");
  });

  it("분실 위치가 고정되도록 지도를 드래그할 수 없어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({ get: () => null });

    render(<PostDetailNaverMap />);

    expect(screen.getByTestId("base-naver-map")).toHaveAttribute("data-draggable", "false");
  });

  it("radius 1000일 때 지도 줌 14로 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === "radius" ? "1000" : null),
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByTestId("base-naver-map")).toHaveAttribute("data-zoom", "14");
  });

  it("radius 3000일 때 지도 줌 13으로 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === "radius" ? "3000" : null),
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByTestId("base-naver-map")).toHaveAttribute("data-zoom", "13");
  });

  it("radius 5000일 때 지도 줌 12로 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === "radius" ? "5000" : null),
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByTestId("base-naver-map")).toHaveAttribute("data-zoom", "12");
  });

  it("허용되지 않는 radius는 기본 지도 줌 14로 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => (key === "radius" ? "2000" : null),
    });

    render(<PostDetailNaverMap />);

    expect(screen.getByTestId("base-naver-map")).toHaveAttribute("data-zoom", "14");
  });

  it("잘못된 좌표는 기본 좌표로 전달되어야 한다.", () => {
    mockUseSearchParams.mockReturnValue({
      get: (key: string) => {
        const params: Record<string, string> = { lat: "abc", lng: "999" };
        return params[key] ?? null;
      },
    });

    render(<PostDetailNaverMap />);

    const map = screen.getByTestId("base-naver-map");
    expect(map).toHaveAttribute("data-lat", "37.566370748");
    expect(map).toHaveAttribute("data-lng", "126.977918341");
  });
});
