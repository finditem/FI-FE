import { useAppMutation, ApiBaseResponseType, AppMutationOptions } from "@finditem/core/api";
import { useQueryClient } from "@tanstack/react-query";
import { PostUserInquiryResponseType } from "../types/PostUserInquiryResponseType";

/**
 * 내 문의에 댓글(추가 문의)을 등록합니다. 등록에 성공하면 그 문의의 상세 캐시를 무효화해 새 댓글을 다시 불러옵니다.
 *
 * @remarks
 * 토스트 같은 화면 반응은 이 훅에서 하지 않습니다. 쓰는 쪽이 `options`의 `onSuccess`, `onError`로 넘깁니다.
 * 상세 캐시 무효화가 먼저 실행되고, 이어서 `options.onSuccess`가 같은 인자로 호출됩니다.
 *
 * @param params.inquiryId - 댓글을 달 문의의 id
 * @param options - 등록 결과에 따라 실행할 화면 반응(`onSuccess`, `onError`, `onSettled`)
 *
 * @example
 * ```tsx
 * const { mutate } = usePostUserInquiry(
 *   { inquiryId },
 *   { onError: () => addToast(t("commentError"), "error") }
 * );
 * ```
 */
export const usePostUserInquiry = (
  { inquiryId }: { inquiryId: number },
  options?: AppMutationOptions<FormData, PostUserInquiryResponseType, ApiBaseResponseType<null>>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<FormData, PostUserInquiryResponseType, ApiBaseResponseType<null>>(
    "auth",
    `/inquiries/${inquiryId}/comments`,
    "post",
    {
      ...options,
      onSuccess: (...args) => {
        queryClient.invalidateQueries({ queryKey: ["/inquiries/id", inquiryId] });
        options?.onSuccess?.(...args);
      },
    }
  );
};
