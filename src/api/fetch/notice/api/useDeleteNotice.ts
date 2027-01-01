import { useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";

/**
 * 관리자 권한으로 공지를 삭제한다. 성공하면 공지 상세와 목록 캐시를 무효화한다. 토스트, 화면 이동 같은 화면
 * 반응은 쓰는 쪽에서 options로 넘긴다.
 *
 * @param id - 삭제할 공지의 id
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: deleteNotice } = useDeleteNotice(noticeId, { onSuccess: goToList });
 *
 * deleteNotice();
 * ```
 */
export const useDeleteNotice = (id: number, options?: AppMutationOptions<void>) => {
  const queryClient = useQueryClient();

  return useAppMutation<void>("auth", `/admin/notices/${id}`, "delete", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["notice-detail", id] });
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      return options?.onSuccess?.(...args);
    },
  });
};
