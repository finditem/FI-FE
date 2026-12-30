import { useAppMutation } from "@finditem/core/api";
import { PostPushSubscribeRequest, PostPushSubscribeResponse } from "../types/webPushType";

export const usePostPushSubscribe = () => {
  return useAppMutation<PostPushSubscribeRequest, PostPushSubscribeResponse>(
    "auth",
    "/push/subscribe",
    "post"
  );
};
