import {
  useAppMutation,
  type ApiBaseResponseType,
  type AppMutationOptions,
} from "@finditem/core/api";

interface ApiPostChangePasswordType {
  newPassword: string;
  newPasswordConfirm: string;
}

/**
 * 로그인한 사용자의 비밀번호를 바꾼다.
 *
 * @param options - 성공하거나 실패했을 때 실행할 콜백
 *
 * @example
 * ```ts
 * const { mutateAsync: changePassword } = usePostChangePassword({ onError: showChangeError });
 *
 * await changePassword({ newPassword, newPasswordConfirm });
 * ```
 */
export const usePostChangePassword = (
  options?: AppMutationOptions<ApiPostChangePasswordType, ApiBaseResponseType<string>>
) => {
  return useAppMutation<ApiPostChangePasswordType, ApiBaseResponseType<string>>(
    "auth",
    "/users/me/password",
    "patch",
    options
  );
};
