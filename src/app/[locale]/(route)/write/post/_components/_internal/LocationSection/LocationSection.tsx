import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@finditem/core/utils";
import { useWriteStore } from "@/store";
import { Icon, RequiredText } from "@/components";
import { trackClickLocation, toItemTypeLabel } from "@/utils/analytics/analytics";

const LocationSection = () => {
  const t = useTranslations("LocationSection");
  const { fullAddress, postType } = useWriteStore();
  const displayText = fullAddress ?? t("placeholder");

  return (
    <Link
      href={"/write/post/location"}
      onClick={() => postType && trackClickLocation(toItemTypeLabel(postType))}
      className="flex cursor-pointer items-center justify-between border-b border-flatGray-50 px-5 py-6"
    >
      <span
        className={cn(
          "flex items-center gap-[5px] text-body1-medium",
          fullAddress ? "text-neutral-normal-default" : "text-flatGray-400"
        )}
      >
        <Icon name="Location" size={16} className="text-brand-normal-default" />
        <span>{displayText}</span>
        {!fullAddress && <RequiredText />}
      </span>
      <Icon name="ArrowRight" size={18} />
    </Link>
  );
};

export default LocationSection;
