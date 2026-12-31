"use client";

import { AxiosError } from "axios";
import { useQueryClient } from "@tanstack/react-query";
import {
  useAppMutation,
  type ApiBaseResponseType,
  type AppMutationOptions,
} from "@finditem/core/api";
import { ReviewCreateRequest, ReviewIdResponse } from "../types/ReviewCreateType";

/**
 * 찾기 완료 건에 대해 후기를 작성한다. 성공 시 해당 채팅방 상세 캐시를 무효화해
 * canWriteReview 등 완료 상태가 최신화되도록 한다. 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @example
 * ```ts
 * const { mutate: postReview, isPending } = usePostReview(roomId, { onSuccess: () => setIsCompleteOpen(true) });
 * postReview({ findCompletionId, emotion: "MOVED", helpTypes: ["KIND_AND_WARM"], content });
 * ```
 */
export const usePostReview = (
  roomId: number,
  options?: AppMutationOptions<
    ReviewCreateRequest,
    ApiBaseResponseType<ReviewIdResponse>,
    AxiosError<ApiBaseResponseType<null>>
  >
) => {
  const queryClient = useQueryClient();

  return useAppMutation<
    ReviewCreateRequest,
    ApiBaseResponseType<ReviewIdResponse>,
    AxiosError<ApiBaseResponseType<null>>
  >("auth", "/reviews", "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["chatRoomDetail", roomId] });
      options?.onSuccess?.(...args);
    },
  });
};
