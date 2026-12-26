import { render } from "@testing-library/react";
import { useWriteFlowStore } from "@/store";
import { trackPostStart } from "@/utils/analytics/analytics";
import useWritePageType from "../../_hooks/useWritePageType/useWritePageType";
import WritePage from "./WritePage";

jest.mock("../../_hooks/useWritePageType/useWritePageType", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("../WriteForm/WriteForm", () => ({
  __esModule: true,
  default: () => <div>WriteForm</div>,
}));

jest.mock("@/components/state/NotFoundView/NotFoundView", () => ({
  __esModule: true,
  default: () => <div>NotFound</div>,
}));

jest.mock("@/utils/analytics/analytics", () => ({
  ...jest.requireActual("@/utils/analytics/analytics"),
  trackPostStart: jest.fn(),
}));

const mockUseWritePageType = useWritePageType as jest.Mock;

const renderWithType = (postTypeParam: string | null, isValid = true) => {
  mockUseWritePageType.mockReturnValue({ isValid, title: "title", postTypeParam });
  return render(<WritePage />);
};

describe("<WritePage /> post_start 이벤트", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWriteFlowStore.setState({ postStartType: null });
  });

  it("분실물 작성 화면에 들어오면 post_type을 lost로 보낸다", () => {
    renderWithType("lost");

    expect(trackPostStart).toHaveBeenCalledTimes(1);
    expect(trackPostStart).toHaveBeenCalledWith("lost");
    expect(useWriteFlowStore.getState().postStartType).toBe("LOST");
  });

  it("습득물 작성 화면(type=find)에 들어오면 post_type을 found로 보낸다", () => {
    renderWithType("find");

    expect(trackPostStart).toHaveBeenCalledWith("found");
  });

  it("위치 선택 화면에서 돌아와 다시 마운트돼도 같은 유형이면 보내지 않는다", () => {
    const { unmount } = renderWithType("lost");
    unmount();
    renderWithType("lost");

    expect(trackPostStart).toHaveBeenCalledTimes(1);
  });

  it("작성 플로우가 초기화된 뒤 다시 들어오면 다시 보낸다", () => {
    const { unmount } = renderWithType("lost");
    unmount();
    useWriteFlowStore.setState({ postStartType: null });
    renderWithType("lost");

    expect(trackPostStart).toHaveBeenCalledTimes(2);
  });

  it("유효하지 않은 유형이면 보내지 않는다", () => {
    renderWithType("etc", false);

    expect(trackPostStart).not.toHaveBeenCalled();
  });
});
