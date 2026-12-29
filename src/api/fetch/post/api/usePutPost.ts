"use client";

import { AxiosError } from "axios";
import { useAppMutation, ApiBaseResponseType, AppMutationOptions } from "@finditem/core/api";
import { PostPostsWriteResponse } from "../types/PostWriteType";
import { PostEditLimitErrorResult } from "../types/PostEditLimitType";
import { useQueryClient } from "@tanstack/react-query";

type PutPostError = AxiosError<ApiBaseResponseType<PostEditLimitErrorResult | null>>;

/**
 * 게시글을 수정합니다. 수정에 성공하면 그 게시글의 상세와 번역, 게시글 목록 캐시를 무효화합니다.
 *
 * @remarks
 * 토스트와 화면 이동 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`로 넘깁니다.
 * 1분 내 수정 횟수 제한에 걸리면 에러 코드가 `POST_EDIT_RATE_LIMIT_CODE`이고, 남은 시간은 `result.retryAfterSeconds`에 있습니다.
 *
 * @param postId - 수정할 게시글의 id
 * @param options - 수정 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutateAsync } = usePutPost(postId, {
 *   onSuccess: ({ result }) => router.replace(`/list/${result.id}`),
 * });
 * ```
 */
export const usePutPost = (
  postId: number,
  options?: AppMutationOptions<FormData, PostPostsWriteResponse, PutPostError>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, PostPostsWriteResponse, PutPostError>(
    "auth",
    `/posts/${postId}`,
    "put",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.invalidateQueries({ queryKey: ["post-detail", postId] });
        queryClient.invalidateQueries({ queryKey: ["post-translation", postId] });
        queryClient.invalidateQueries({ queryKey: ["posts"] });
        queryClient.invalidateQueries({ queryKey: ["/users/me/posts"] });
        return options?.onSuccess?.(...args);
      },
    }
  );
};
