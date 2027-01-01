import { useTranslations } from "next-intl";
import { useBlock } from "@/api/fetch/report";
import { Button } from "@/components/common";
import ModalLayout from "@/components/common/Modal/_internal/ModalLayout";
import { useSnackBar } from "@/context/SnackBarContext";
import { useToast } from "@/context/ToastContext";
import { useRouter } from "@/i18n/navigation";
import { BLOCK_ERROR_MESSAGE_KEY } from "./_internal/BLOCK_ERROR_MESSAGE";

/**
 * 유저 차단 확인 모달 컴포넌트입니다.
 *
 * @author jikwon
 */

interface UserBlockModalProps {
  /** 모달 열림 여부 */
  isOpen: boolean;
  /** 모달 닫기 핸들러 */
  onClose: () => void;
  /** 차단할 작성자 ID */
  writerId: number;
}

/**
 * @example
 * ```tsx
 * <UserBlockModal isOpen={isOpen} onClose={() => setIsOpen(false)} writerId={123} />
 * ```
 */

const UserBlockModal = ({ isOpen, onClose, writerId }: UserBlockModalProps) => {
  const t = useTranslations("UserBlockModal");
  const tBlock = useTranslations("useBlock");
  const router = useRouter();
  const { addToast } = useToast();
  const { showSnackBar } = useSnackBar();
  const { mutate: blockUser } = useBlock(writerId, {
    onSuccess: () => {
      showSnackBar(tBlock("blockSuccess"), tBlock("moveToBlockList"), () => {
        router.push("/mypage/blocked-users");
      });
      router.replace("/list");
      onClose();
    },
    onError: (error) => {
      const status = error.response?.status;
      const messageKey = (status && BLOCK_ERROR_MESSAGE_KEY[status]) || "blockError";
      addToast(tBlock(messageKey), "error");
    },
  });

  return (
    <ModalLayout isOpen={isOpen} onClose={onClose} className="space-y-6 rounded-[8px] bg-white p-6">
      <div className="space-y-1 text-center">
        <p className="text-h3-semibold text-layout-header-default">{t("title")}</p>
        <span className="text-body2-regular text-layout-body-default">{t("description")}</span>
      </div>
      <div className="w-full gap-2 flex-center">
        <Button variant="neutral" size="big" className="flex-1" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button size="big" className="flex-1" onClick={() => blockUser()}>
          {t("confirm")}
        </Button>
      </div>
    </ModalLayout>
  );
};

export default UserBlockModal;
