"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useSearchUpdateQueryString } from "@/hooks";
import { DetailHeader, HeaderSearch } from "@/components";
import DefaultListSection from "../DefaultListSection/DefaultListSection";
import DefaultListSearch from "../DefaultListSearch/DefaultListSearch";
import useSearchHeaderTitle from "../../_hooks/useSearchHeaderTitle/useSearchHeaderTitle";

const DefaultListView = () => {
  const t = useTranslations("DefaultListView");
  const searchHeaderTitle = useSearchHeaderTitle();
  const { searchMode, searchUpdateQuery } = useSearchUpdateQueryString();
  const isDefaultMode = searchMode === "default";
  const router = useRouter();
  const searchParams = useSearchParams();

  // 기획: 검색은 지금 고른 출처의 데이터만 찾는다. 경찰청을 보고 있으면 경찰청 검색 화면으로 보낸다.
  const handleSearchOpen = () => {
    if (searchParams.get("source") !== "police") {
      searchUpdateQuery("search", "post");
      return;
    }
    const type = searchParams.get("type") === "found" ? "found" : "lost";
    router.push(`/public-data/${type}/search`);
  };

  const headerTitle = searchHeaderTitle[searchMode];

  return (
    <div className="h-hf-base">
      <DetailHeader title={headerTitle}>
        {isDefaultMode && (
          <HeaderSearch ariaLabel={t("searchAriaLabel")} onClick={handleSearchOpen} />
        )}
      </DetailHeader>

      <h1 className="sr-only">{headerTitle}</h1>

      {isDefaultMode ? (
        <DefaultListSection searchUpdateQuery={searchUpdateQuery} />
      ) : (
        <DefaultListSearch />
      )}
    </div>
  );
};

export default DefaultListView;
