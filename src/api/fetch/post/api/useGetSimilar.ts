import { GetSimilarResponse } from "../types/SimilarType";
import { useAppQuery } from "@finditem/core/api";

export const useGetSimilar = ({ postId }: { postId: number }) => {
  return useAppQuery<GetSimilarResponse>(
    "public",
    ["similar", postId],
    `/posts/${postId}/similar`,
    {
      throwOnError: true,
      suspense: true,
      enabled: !!postId,
    }
  );
};
