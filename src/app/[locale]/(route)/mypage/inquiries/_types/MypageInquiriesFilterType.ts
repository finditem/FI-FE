import { InquiryFilterStatus } from "@finditem/core/api";

export type InquiryStatusFilterValue = InquiryFilterStatus | undefined;

export interface InquiryStatusFilterState {
  inquiryStatus: InquiryStatusFilterValue;
}
