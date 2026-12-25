"use client";

import { useEffect } from "react";
import NotFound from "@/components/state/NotFoundView/NotFoundView";
import { useWriteFlowStore } from "@/store";
import { toItemTypeLabel, trackPostStart } from "@/utils/analytics/analytics";
import WriteForm from "../WriteForm/WriteForm";
import useWritePageType from "../../_hooks/useWritePageType/useWritePageType";

const WritePage = () => {
  const { isValid, title, postTypeParam } = useWritePageType();
  const { postStartType, setPostStartType } = useWriteFlowStore();

  // 위치 선택 화면에서 돌아와 다시 마운트돼도 같은 유형이면 보내지 않는다.
  useEffect(() => {
    if (!isValid) return;

    const postType = postTypeParam === "lost" ? "LOST" : "FOUND";
    if (postStartType === postType) return;

    setPostStartType(postType);
    trackPostStart(toItemTypeLabel(postType));
  }, [isValid, postTypeParam, postStartType, setPostStartType]);

  if (!isValid) return <NotFound />;

  return <WriteForm title={title} />;
};

export default WritePage;
