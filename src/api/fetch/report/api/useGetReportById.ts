import { useAppQuery, ApiBaseResponseType } from "@finditem/core/api";
import { GetReportsByIdResponseType } from "../types/GetReportsByIdResponseType";

export const useGetReportById = ({ reportId }: { reportId: number }) => {
  return useAppQuery<GetReportsByIdResponseType, ApiBaseResponseType<null>>(
    "auth",
    ["/reports/id", reportId],
    `/reports/${reportId}`
  );
};
