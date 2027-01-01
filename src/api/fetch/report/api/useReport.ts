import { AxiosError } from "axios";
import { QueryKey, useQueryClient } from "@tanstack/react-query";
import { useAppMutation, type AppMutationOptions } from "@finditem/core/api";
import { ReportRequest } from "../types/ReportRequest";

interface UseReportParams {
  /** 신고한 뒤 추가로 무효화할 쿼리 키 */
  invalidateKeys?: QueryKey[];
}

/**
 * 게시글, 댓글, 유저, 채팅을 신고한다. 이미 신고한 대상이면 서버가 409로 응답한다. 토스트 같은 화면 반응은
 * 쓰는 쪽에서 options로 넘긴다.
 *
 * @param params - 추가로 무효화할 쿼리 키
 * @param options - 캐시를 무효화한 뒤 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutate: report } = useReport({ invalidateKeys: [["posts"]] }, { onSuccess: onClose });
 *
 * report({ targetType: "POST", targetId: 1, reason: "", reportType: "SPAM" });
 * ```
 */
export const useReport = (
  { invalidateKeys }: UseReportParams = {},
  options?: AppMutationOptions<ReportRequest, unknown, AxiosError>
) => {
  const queryClient = useQueryClient();

  return useAppMutation<ReportRequest, unknown, AxiosError>("auth", "/reports", "post", {
    ...options,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["reports/me"] });
      invalidateKeys?.forEach((key) => {
        queryClient.invalidateQueries({ queryKey: key });
      });
      options?.onSuccess?.(...args);
    },
  });
};
