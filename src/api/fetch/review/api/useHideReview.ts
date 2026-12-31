"use client";

import { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAppMutation,
  type ApiBaseResponseType,
  type AppMutationOptions,
} from "@finditem/core/api";

/**
 * 현재 사용자의 후기 목록에서 후기를 숨긴다. 숨긴 후기는 상대방 목록에는 영향을 주지 않으며 복구할
 * 수 없으므로, 성공한 뒤 후기 목록 캐시를 무효화한다. 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @example
 * ```ts
 * const { mutate: hideReview, isPending } = useHideReview(reviewId, {
 *   onSuccess: () => removeReviewFromCurrentList(reviewId),
 * });
 * hideReview(undefined);
 * ```
 */
export const useHideReview = (
  reviewId: number,
  options?: AppMutationOptions<
    undefined,
    ApiBaseResponseType<null>,
    AxiosError<ApiBaseResponseType<null>>
  >
) => {
  const queryClient = useQueryClient();

  return useAppMutation<
    undefined,
    ApiBaseResponseType<null>,
    AxiosError<ApiBaseResponseType<null>>
  >("auth", `/reviews/${reviewId}/hide`, "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["/users/me/reviews"] });
      options?.onSuccess?.(...args);
    },
  });
};
