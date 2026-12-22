import { useAppQuery } from "@finditem/core/api";
import { GetDetailPostResponse } from "../types/PostDetailType";

export const useGetDetailPost = ({ id }: { id: number }) => {
  return useAppQuery<GetDetailPostResponse>("public", ["post-detail", id], `/posts/${id}`);
};
