import { GetMetaDataResponse } from "../types/PostMetaDataType";
import { useAppQuery } from "@finditem/core/api";

export const useGetMetaData = ({ postId }: { postId: number }) => {
  return useAppQuery<GetMetaDataResponse>("public", ["postMeta", postId], `/posts/${postId}/share`);
};
