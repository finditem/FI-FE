import { useAppQuery, ApiBaseResponseType } from "@finditem/core/api";
import { GetByIdInquiryResponseType } from "../types/GetByIdInquiryResponseType";

export const useGetUserInquiryById = ({ inquiryId }: { inquiryId: number }) => {
  return useAppQuery<GetByIdInquiryResponseType, ApiBaseResponseType<null>>(
    "auth",
    ["/inquiries/id", inquiryId],
    `/inquiries/${inquiryId}`
  );
};
