import type { BlockUserItem, ReportByIdType, ReportItemType } from "@finditem/core/api";

/** 내 신고 내역 목록의 항목. 접수된 게시글 신고와 처리 완료된 채팅 신고를 하나씩 담는다. */
export const MOCK_REPORT_LIST: ReportItemType[] = [
  {
    nickname: "신고대상일",
    reportId: 11,
    targetType: "POST",
    targetId: 101,
    targetTitle: "지갑 찾습니다",
    reportType: "SPAM",
    reason: "홍보 글을 신고합니다.",
    status: "PENDING",
    createdAt: "2026-03-20T09:30:00",
    resolvedAt: "",
  },
  {
    nickname: "신고대상이",
    reportId: 12,
    targetType: "CHAT",
    targetId: 202,
    targetTitle: "채팅방",
    reportType: "EXTORTION",
    reason: "금전을 요구했습니다.",
    status: "RESOLVED",
    createdAt: "2026-03-18T14:12:00",
    resolvedAt: "2026-03-19T10:00:00",
  },
];

/** 관리자 답변이 달린 신고 상세 */
export const MOCK_REPORT_DETAIL: ReportByIdType = {
  ...MOCK_REPORT_LIST[1],
  answered: true,
  adminAnswer: "신고하신 내용을 확인해 조치했습니다.",
  adminNickname: "찾길 관리자",
  adminProfileImg: "",
  answerImageList: [],
};

/** 닉네임이 서로 다른 차단 유저 목록. 차단 해제한 유저만 사라지는지 구분할 때 쓴다. */
export const MOCK_BLOCK_USER_LIST: BlockUserItem[] = [
  { userId: 21, nickname: "차단유저일", profileImage: "" },
  { userId: 22, nickname: "차단유저이", profileImage: "" },
];
