import { InquiryTargetType } from "@finditem/core/api";
import { PostWriteFormValues } from "../../write/post/_types/PostWriteType";

export interface InquiryWriteFormValues {
  title: string;
  email: string;
  inquiryType: InquiryTargetType;
  content: string;
  images: PostWriteFormValues["images"];
}
