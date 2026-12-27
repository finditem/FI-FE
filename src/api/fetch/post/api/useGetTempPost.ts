import { useAppQuery } from "@finditem/core/api";
import { GetTempPostResponse } from "../types/TempPostType";

export const useGetTempPost = () => {
  return useAppQuery<GetTempPostResponse>("public", ["temp-post"], `/posts/temp`);
};
