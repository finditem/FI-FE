import { useAppMutation, ApiBaseResponseType, AppMutationOptions } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";

/**
 * 1:1 문의를 등록합니다. 등록에 성공하면 내 문의 목록 캐시를 무효화합니다.
 *
 * @remarks
 * 토스트와 화면 이동 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`의 `onSuccess`, `onError`로 넘깁니다.
 * 내 문의 목록 캐시 무효화가 먼저 실행되고, 이어서 `options.onSuccess`가 같은 인자로 호출됩니다.
 *
 * @param options - 등록 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutate } = usePostInquiry({
 *   onSuccess: ({ result }) => router.replace(`/mypage/inquiries/${result}`),
 *   onError: () => addToast(t("submitError"), "error"),
 * });
 * ```
 */
export const usePostInquiry = (
  options?: AppMutationOptions<FormData, ApiBaseResponseType<number>>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, ApiBaseResponseType<number>>("auth", "/inquiries", "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["/inquiries/me"] });
      options?.onSuccess?.(...args);
    },
  });
};
