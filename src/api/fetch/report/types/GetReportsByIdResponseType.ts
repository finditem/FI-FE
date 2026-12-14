import { ApiBaseResponseType } from "@finditem/core/api";
import { ReportStatus, ReportTargetType, ReportType } from "@/types";

export interface GetReportsByIdResponseType extends ApiBaseResponseType<ReportByIdType> {}

export interface ReportByIdType {
  nickname: string;
  reportId: number;
  targetId: number;
  reportType: ReportType;
  targetType: ReportTargetType;
  targetTitle: string;
  reason: string;
  status: ReportStatus;
  answered: boolean;
  adminAnswer: string;
  adminNickname: string;
  adminProfileImg: string;
  answerImageList: string[];
  resolvedAt: string;
  createdAt: string;
}
