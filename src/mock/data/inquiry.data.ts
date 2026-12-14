import type {
  GetByIdInquiryResponseType,
  InquiriesCommentType,
} from "@/api/fetch/inquiry/types/GetByIdInquiryResponseType";
import type {
  GetInquiriesResponseType,
  InquiryItemType,
} from "@/api/fetch/inquiry/types/GetInquiriesResponseType";
import type { ApiBaseResponseType } from "@finditem/core/api";

/** E2E: 문의 등록 성공 시 반환되는 id와 상세 조회 id를 맞추기 위한 값 */
export const E2E_INQUIRY_ID = 901;

export const MOCK_POST_INQUIRY_SUCCESS: ApiBaseResponseType<number> = {
  isSuccess: true,
  code: "COMMON200",
  message: "성공",
  result: E2E_INQUIRY_ID,
};

export const MOCK_INQUIRIES_ME_EMPTY: GetInquiriesResponseType = {
  isSuccess: true,
  code: "COMMON200",
  message: "성공",
  result: {
    content: [],
    nextCursor: 0,
    hasNext: false,
  },
};

export const createMockGetUserInquiryByIdResponse = (
  inquiryId: number,
  title: string,
  content: string
): GetByIdInquiryResponseType => ({
  isSuccess: true,
  code: "COMMON200",
  message: "성공",
  result: {
    nickname: "테스트유저",
    email: "test@example.com",
    inquiryId,
    title,
    content,
    status: "RECEIVED",
    createdAt: "2025-01-01T00:00:00.000Z",
    imageUrls: [],
    comments: [],
  },
});

/** E2E: 내 문의 목록에 보이는 두 문의의 id */
export const E2E_INQUIRY_RECEIVED_ID = 911;
export const E2E_INQUIRY_ANSWERED_ID = 912;

/** E2E: 상태별로 하나씩 들어 있는 내 문의 목록 항목 */
export const MOCK_INQUIRIES_ME_ITEMS: InquiryItemType[] = [
  {
    nickname: "테스트유저",
    inquiryId: E2E_INQUIRY_RECEIVED_ID,
    title: "E2E 접수된 문의",
    content: "아직 답변을 기다리는 문의입니다.",
    inquiryType: "USAGE",
    status: "RECEIVED",
    createdAt: "2025-01-02T00:00:00.000Z",
  },
  {
    nickname: "테스트유저",
    inquiryId: E2E_INQUIRY_ANSWERED_ID,
    title: "E2E 답변 완료된 문의",
    content: "답변을 받은 문의입니다.",
    inquiryType: "ACCOUNT_LOGIN",
    status: "ANSWERED",
    createdAt: "2025-01-01T00:00:00.000Z",
  },
];

/**
 * 주어진 항목으로 내 문의 목록 응답(다음 페이지 없음)을 만듭니다.
 * `useGetUserInquiries`는 `hasNext`가 아니라 `nextCursor`가 null인지로 마지막 페이지를 판단하므로 null을 넣습니다.
 * 응답 타입의 `nextCursor`가 number로만 선언되어 있어 형을 맞춥니다.
 */
export const createMockInquiriesMeResponse = (
  content: InquiryItemType[]
): GetInquiriesResponseType => ({
  isSuccess: true,
  code: "COMMON200",
  message: "성공",
  result: { content, nextCursor: null as unknown as number, hasNext: false },
});

/** 문의 상세에 붙는 댓글을 만듭니다. `admin`이 참이면 관리자 답변으로 보입니다. */
export const createMockInquiryComment = (
  id: number,
  content: string,
  admin = false
): InquiriesCommentType => ({
  id,
  content,
  authorId: admin ? 0 : 1,
  authorName: admin ? "찾길 운영팀" : "테스트유저",
  authorEmail: admin ? "admin@example.com" : "test@example.com",
  profileImg: "",
  parentId: 0,
  replies: [],
  imageList: [],
  canEdit: !admin,
  canDelete: !admin,
  createdAt: "2025-01-03T00:00:00.000Z",
  admin,
});
