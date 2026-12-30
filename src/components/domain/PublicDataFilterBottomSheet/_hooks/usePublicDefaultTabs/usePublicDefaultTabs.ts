import { useTranslations } from "next-intl";
import { PUBLIC_DEFAULT_TABS } from "../../_constants/PUBLIC_DATA_FILTER";

const usePublicDefaultTabs = () => {
  const t = useTranslations("PublicDefaultTabs");

  return PUBLIC_DEFAULT_TABS.map((tab) => ({ ...tab, label: t(tab.value) }));
};

export default usePublicDefaultTabs;
