import { VARIANT_STYLES } from "@/components/common/Buttons/Button/constantButton";
import { useTranslations } from "next-intl";
import { cn } from "@finditem/core/utils";
import { ModalLayout } from "@/components";

interface AlertDeleteModalProps {
  isOpen: boolean;
  disabled: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

const BUTTON_STYLE = "w-[132px] h-12 text-body1-semibold rounded-[10px] flex-center";
const BUTTON_STYLE_CANCEL = VARIANT_STYLES.neutral.base;
const BUTTON_STYLE_CONFIRM = "bg-fill-brand-strong-default text-white";

const AlertDeleteModal = ({
  isOpen,
  disabled,
  onClose,
  onConfirm,
  onCancel,
}: AlertDeleteModalProps) => {
  const t = useTranslations("AlertDeleteModal");
  const buttons = [
    {
      key: "cancel",
      label: t("cancelLabel"),
      onClick: onCancel,
      style: BUTTON_STYLE_CANCEL,
    },
    {
      key: "confirm",
      label: t("confirmLabel"),
      onClick: onConfirm,
      style: BUTTON_STYLE_CONFIRM,
    },
  ] as const;

  return (
    <ModalLayout isOpen={isOpen} onClose={onClose} className={cn("gap-6 p-6 flex-col-center")}>
      <div className="gap-4 flex-col-center">
        <div className="gap-1 text-center flex-col-center">
          <div className="text-h3-semibold text-layout-header-default">{t("title")}</div>
          <div className="text-body2-regular text-layout-body-default">{t("description")}</div>
        </div>
      </div>

      <div className="w-full gap-2 flex-center">
        {buttons.map(({ key, label, onClick, style }) => (
          <button
            key={key}
            disabled={disabled && key === "confirm"}
            type="button"
            onClick={onClick}
            className={cn(BUTTON_STYLE, style)}
          >
            {label}
          </button>
        ))}
      </div>
    </ModalLayout>
  );
};

export default AlertDeleteModal;
