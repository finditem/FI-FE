"use client";

import {
  LostFindActions,
  NeighborhoodSection,
  PoliceSection,
  RecentFoundItemSection,
  SupportLinkSection,
} from "./_internal";
import { DefaultSheetContentHeights } from "../../_utils/heightUtils";
import { cn } from "@finditem/core/utils";
import useSectionHeights from "../../_hooks/useSectionHeights/useSectionHeights";

interface DefaultSheetContentProps {
  onSectionHeights?: (heights: DefaultSheetContentHeights) => void;
}

const DIVIDER_STYLE = "w-full border-0 border-solid border-t-[0.7px] border-divider-default";

const DefaultSheetContent = ({ onSectionHeights }: DefaultSheetContentProps) => {
  const refs = useSectionHeights(onSectionHeights);

  return (
    <div ref={refs.contentRootRef} className="space-y-5">
      <div ref={refs.lostFindRef}>
        <LostFindActions />
      </div>

      <div ref={refs.recentRef}>
        <RecentFoundItemSection />
        <hr className={cn("my-5", DIVIDER_STYLE)} />
      </div>

      <div ref={refs.policeRef}>
        <PoliceSection />
      </div>

      <NeighborhoodSection />

      <hr className={DIVIDER_STYLE} />
      <SupportLinkSection />
    </div>
  );
};

export default DefaultSheetContent;
