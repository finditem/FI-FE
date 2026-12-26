import { act, renderHook } from "@testing-library/react";
import useInquiryWrite from "./useInquiryWrite";
import { useGetUsersMe } from "@/api/fetch/user";
import { usePostInquiry } from "@finditem/core/api";
import { resizeImage } from "@finditem/core/utils";
import { MOCK_POST_INQUIRY_SUCCESS, E2E_INQUIRY_ID } from "@/mock/data";

const mockAddToast = jest.fn();
const mockRouterReplace = jest.fn();

jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ addToast: mockAddToast }),
}));

jest.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
}));

jest.mock("@/api/fetch/user", () => ({
  useGetUsersMe: jest.fn(),
}));

jest.mock("@finditem/core/api", () => ({
  ...jest.requireActual("@finditem/core/api"),
  usePostInquiry: jest.fn(),
}));

jest.mock("@finditem/core/utils", () => ({
  resizeImage: jest.fn(),
}));

const mockUseGetUsersMe = jest.mocked(useGetUsersMe);
const mockUsePostInquiry = jest.mocked(usePostInquiry);
const mockResizeImage = jest.mocked(resizeImage);

const stubFormPayload = {
  title: "제목",
  content: "내용",
  inquiryType: "ETC",
  email: "inquiry@test.com",
} as const;

const createFile = () => new File(["x"], "a.png", { type: "image/png" });

async function readFormDataBlobPartAsUtf8(blobLike: Blob): Promise<string> {
  if (typeof blobLike.text === "function") {
    return blobLike.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blobLike);
  });
}

describe("useInquiryWrite", () => {
  const mutate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUsePostInquiry.mockImplementation(
      () =>
        ({
          mutate,
          isPending: false,
        }) as unknown as ReturnType<typeof usePostInquiry>
    );
  });

  it("로그인 성공 시 userEmail과 isUserSuccess가 반영된다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: { result: { email: "me@test.com" } },
      isSuccess: true,
    } as unknown as ReturnType<typeof useGetUsersMe>);

    const { result } = renderHook(() => useInquiryWrite());

    expect(result.current.userEmail).toBe("me@test.com");
    expect(result.current.isUserSuccess).toBe(true);
    expect(result.current.isInquiryPending).toBe(false);
  });

  it("내 정보 미확정이면 빈 문자열 이메일과 isUserSuccess false를 돌려준다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);

    const { result } = renderHook(() => useInquiryWrite());

    expect(result.current.userEmail).toBe("");
    expect(result.current.isUserSuccess).toBe(false);
  });

  /** 마지막으로 `usePostInquiry`에 넘긴 화면 반응 콜백을 꺼냅니다. */
  const getPostInquiryOptions = () => {
    const options = mockUsePostInquiry.mock.calls.at(-1)?.[0];
    return {
      onSuccess: options?.onSuccess as (data: typeof MOCK_POST_INQUIRY_SUCCESS) => void,
      onError: options?.onError as (error: unknown) => void,
    };
  };

  it("등록에 성공하면 성공 토스트를 띄우고, 로그인 상태면 등록한 문의 상세로 이동한다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: { result: { email: "me@test.com" } },
      isSuccess: true,
    } as unknown as ReturnType<typeof useGetUsersMe>);

    renderHook(() => useInquiryWrite());
    act(() => getPostInquiryOptions().onSuccess(MOCK_POST_INQUIRY_SUCCESS));

    expect(mockAddToast).toHaveBeenCalledWith("1:1 문의를 등록했어요", "success");
    expect(mockRouterReplace).toHaveBeenCalledWith(`/mypage/inquiries/${E2E_INQUIRY_ID}`);
  });

  it("내 정보가 없으면 등록 성공 후 마이페이지로 이동한다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);

    renderHook(() => useInquiryWrite());
    act(() => getPostInquiryOptions().onSuccess(MOCK_POST_INQUIRY_SUCCESS));

    expect(mockAddToast).toHaveBeenCalledWith("1:1 문의를 등록했어요", "success");
    expect(mockRouterReplace).toHaveBeenCalledWith("/mypage");
  });

  it("등록에 실패하면 실패 토스트를 띄우고 이동하지 않는다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);

    renderHook(() => useInquiryWrite());
    act(() => getPostInquiryOptions().onError(new Error("fail")));

    expect(mockAddToast).toHaveBeenCalledWith("1:1 문의 등록에 실패했어요", "error");
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it("isInquiryPending이 usePostInquiry 결과를 그대로 노출한다", () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);
    mockUsePostInquiry.mockImplementation(
      () =>
        ({
          mutate,
          isPending: true,
        }) as unknown as ReturnType<typeof usePostInquiry>
    );

    const { result } = renderHook(() => useInquiryWrite());
    expect(result.current.isInquiryPending).toBe(true);
  });

  it("제출 시 inquiry JSON 블랍과 resized 이미지 파일을 FormData에 담아 mutate를 호출한다", async () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);
    const file = createFile();
    const resizedFile = new File(["y"], "b.png", { type: "image/png" });
    mockResizeImage.mockResolvedValue(resizedFile);

    const { result } = renderHook(() => useInquiryWrite());

    await act(async () => {
      await result.current.onSubmit({
        ...stubFormPayload,
        images: [{ file, previewUrl: "blob:1" }],
      });
    });

    expect(mockResizeImage).toHaveBeenCalledWith(file);
    expect(mutate).toHaveBeenCalledTimes(1);

    const formData = mutate.mock.calls[0][0] as FormData;
    const inquiryBlob = formData.get("inquiry") as Blob;
    const inquiryJson = JSON.parse(await readFormDataBlobPartAsUtf8(inquiryBlob));
    expect(inquiryJson).toEqual(stubFormPayload);

    expect(formData.getAll("images")).toEqual([resizedFile]);
  });

  it("resizeImage가 실패하면 원본 파일로 images에 붙인다", async () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);
    const file = createFile();
    mockResizeImage.mockRejectedValueOnce(new Error("resize fail"));

    const { result } = renderHook(() => useInquiryWrite());

    await act(async () => {
      await result.current.onSubmit({
        ...stubFormPayload,
        images: [{ file, previewUrl: "blob:1" }],
      });
    });

    const formData = mutate.mock.calls[0][0] as FormData;
    expect(formData.getAll("images")).toEqual([file]);
  });

  it("파일 없는 이미지 항목은 FormData에서 제외한다", async () => {
    mockUseGetUsersMe.mockReturnValue({
      data: undefined,
      isSuccess: false,
    } as unknown as ReturnType<typeof useGetUsersMe>);
    mockResizeImage.mockResolvedValue(createFile());

    const { result } = renderHook(() => useInquiryWrite());

    await act(async () => {
      await result.current.onSubmit({
        ...stubFormPayload,
        images: [{ previewUrl: "only-preview" }],
      });
    });

    const formData = mutate.mock.calls[0][0] as FormData;
    expect(formData.getAll("images")).toEqual([]);
  });
});
