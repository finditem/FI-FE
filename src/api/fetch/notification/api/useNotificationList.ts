import { InfiniteData } from "@tanstack/react-query";
import { useAppInfiniteQuery } from "@finditem/core/api";
import { NotificationListResponse, NotificationListItem } from "../types/notificationListType";

/**
 * 알림 목록을 커서 방식으로 이어서 조회한다. 같은 분류를 넘긴 곳끼리는 캐시를 공유한다.
 *
 * @param selectedCategory - 알림 분류. 값이 없거나 `"all"`이면 전체를 조회한다.
 *
 * @example
 * ```ts
 * const { data: notifications, fetchNextPage } = useNotificationList("chat");
 * ```
 */
const useNotificationList = (selectedCategory?: string | null) => {
  const category = selectedCategory && selectedCategory !== "all" ? selectedCategory : undefined;

  const url = category
    ? `/notifications?notificationType=${encodeURIComponent(category?.toUpperCase())}`
    : "/notifications";

  return useAppInfiniteQuery<NotificationListResponse, unknown, NotificationListItem[]>(
    "auth",
    ["notificationList", category ?? "all"],
    url,
    {
      getNextPageParam: (lastPage) =>
        lastPage.result.hasNext ? lastPage.result.nextCursor : undefined,
      select: (data: InfiniteData<NotificationListResponse>) =>
        data.pages.flatMap((page) => page.result.content),
    }
  );
};

export default useNotificationList;
