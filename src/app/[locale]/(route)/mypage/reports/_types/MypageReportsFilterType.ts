import { ReportFilterStatus } from "@finditem/core/api";

export type ReportStatusFilterValue = ReportFilterStatus | undefined;

export interface ReportStatusFilterState {
  reportStatus: ReportStatusFilterValue;
}
