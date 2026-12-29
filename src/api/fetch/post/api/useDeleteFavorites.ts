import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, AppMutationOptions } from "@finditem/core/api";
import {
  PostFavoritesWriteRequestBody,
  PostFavoritesWriteResponse,
} from "../types/PostFavoritesType";
import { GetDetailPostResponse } from "../types/PostDetailType";

type FavoriteOptimisticContext = {
  previous?: GetDetailPostResponse;
};

/**
 * 게시글 즐겨찾기를 해제합니다. 응답을 기다리지 않고 상세 캐시를 먼저 바꾸고, 실패하면 되돌립니다.
 *
 * @remarks
 * 토스트 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`로 넘깁니다.
 * 캐시 무효화와 복구가 먼저 실행되고, 이어서 `options`의 콜백이 같은 인자로 호출됩니다.
 *
 * @param id - 즐겨찾기를 해제할 게시글의 id
 * @param options - 해제 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutate } = useDeletePostFavorites(postId, {
 *   onError: () => addToast(t("removeError"), "error"),
 * });
 * ```
 */
export const useDeletePostFavorites = (
  id: number,
  options?: AppMutationOptions<PostFavoritesWriteRequestBody, PostFavoritesWriteResponse>
) => {
  const queryClient = useQueryClient();
  const queryKey = ["post-detail", id] as const;

  return useAppMutation<PostFavoritesWriteRequestBody, PostFavoritesWriteResponse>(
    "auth",
    `/posts/${id}/favorites`,
    "delete",
    {
      onMutate: async () => {
        await queryClient.cancelQueries({ queryKey });

        const previous = queryClient.getQueryData<GetDetailPostResponse>(queryKey);

        queryClient.setQueryData<GetDetailPostResponse | undefined>(queryKey, (old) => {
          if (!old?.result) return old;

          if (!old.result.favoriteStatus) return old;
          const next = (old.result.favoriteCount ?? 0) - 1;

          return {
            ...old,
            result: {
              ...old.result,
              favoriteStatus: false,
              favoriteCount: Math.max(0, next),
            },
          };
        });

        return { previous };
      },
      onSuccess: async (...args) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["/users/me/favorites"] }),
          queryClient.invalidateQueries({ queryKey: ["posts"] }),
        ]);
        await options?.onSuccess?.(...args);
      },
      onError: (...args) => {
        const typedContext = args[2] as FavoriteOptimisticContext | undefined;

        if (typedContext?.previous) {
          queryClient.setQueryData(queryKey, typedContext.previous);
        }

        return options?.onError?.(...args);
      },
      onSettled: (...args) => {
        queryClient.invalidateQueries({ queryKey });
        return options?.onSettled?.(...args);
      },
    },
    { sendDeleteBody: true }
  );
};
