import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { NoticeDetailResponse } from "../types/NoticeDetailType";

type LikeOptimisticContext = {
  previous?: NoticeDetailResponse;
};

/**
 * 공지 추천을 취소한다. 응답을 기다리지 않고 상세 캐시를 먼저 바꾸고, 실패하면 되돌린다.
 * 토스트 같은 화면 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param id - 추천을 취소할 공지의 id
 * @param options - 캐시를 무효화하거나 되돌린 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: deleteLike } = useDeleteNoticeLike(noticeId, { onSuccess: showToast });
 *
 * deleteLike({});
 * ```
 */
export const useDeleteNoticeLike = (id: number, options?: AppMutationOptions<unknown>) => {
  const queryClient = useQueryClient();
  const queryKey = ["notice-detail", id] as const;

  return useAppMutation("auth", `/notices/${id}/like`, "delete", {
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });

      const previous = queryClient.getQueryData<NoticeDetailResponse>(queryKey);

      queryClient.setQueryData<NoticeDetailResponse | undefined>(queryKey, (old) => {
        if (!old?.result) return old;

        if (!old.result.likeStatus) return old;
        const next = (old.result.likeCount ?? 0) - 1;

        return {
          ...old,
          result: {
            ...old.result,
            likeStatus: false,
            likeCount: Math.max(0, next),
          },
        };
      });

      return { previous };
    },
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      return options?.onSuccess?.(...args);
    },
    onError: (...args) => {
      const typedContext = args[2] as LikeOptimisticContext | undefined;

      if (typedContext?.previous) {
        queryClient.setQueryData(queryKey, typedContext.previous);
      }

      return options?.onError?.(...args);
    },
    onSettled: (...args) => {
      queryClient.invalidateQueries({ queryKey });
      return options?.onSettled?.(...args);
    },
  });
};
