import { useTranslations } from "next-intl";
import { cn, formatChatTime } from "@finditem/core/utils";
import { CHAT_SENDER_STYLE } from "../../../CHATROOM_CONST";
import ChatImageBox from "../ChatImageBox/ChatImageBox";
import { ChatMessage } from "@/api/fetch/chatMessage/types/ChatMessageResponse";
import { useGetUsersMe } from "@/api/fetch/user";
import ExpandableMessageBubble from "../ExpandableMessageBubble/ExpandableMessageBubble";
import { Icon } from "@/components";
import useMessageTranslation from "../../../../_hooks/useMessageTranslation/useMessageTranslation";

interface ChatBoxProps {
  chat: ChatMessage;
  nextSender?: "me" | "other";
  lastChat?: boolean;
  opponentNickname?: string;
  roomId: number;
  roomVisitId: string;
}

const ChatBox = ({
  chat,
  nextSender,
  lastChat,
  opponentNickname,
  roomId,
  roomVisitId,
}: ChatBoxProps) => {
  const t = useTranslations("ChatBox");
  const { content, createdAt, imageUrls, messageType, senderId, messageId } = chat;
  const { data: userInfo } = useGetUsersMe();
  const { displayContent, isTranslated, isTranslating, toggleTranslate } = useMessageTranslation({
    roomId,
    messageId,
    roomVisitId,
    originalContent: content,
  });
  // 낙관적 업데이트로 추가된 메시지는 서버 ack 전까지 음수 messageId를 가지므로, 실제 id를 받기 전에는 번역을 막는다.
  const isAwaitingServerId = messageId < 0;

  const sender = Number(userInfo?.result?.userId) === senderId ? "me" : "other";
  const marginBottom = lastChat ? "mb-0" : nextSender === sender ? "mb-2" : "mb-4";

  const style = CHAT_SENDER_STYLE[sender];
  return (
    <div className={cn("flex items-end tablet:gap-2", style.container, marginBottom)}>
      <div className={cn("flex w-11 flex-col items-center gap-1", style.timeOrder)}>
        {messageType === "TEXT" && (
          <button
            type="button"
            aria-label={isTranslated ? t("showOriginalAriaLabel") : t("translateAriaLabel")}
            aria-busy={isTranslating}
            disabled={isTranslating || isAwaitingServerId}
            onClick={toggleTranslate}
            className="flex h-9 w-full items-end justify-center disabled:opacity-50"
          >
            <span
              className={cn(
                "size-6 rounded-[10px] flex-center",
                isTranslated ? "bg-fill-brand-strong-disabled" : "bg-layout_3depth"
              )}
            >
              {isTranslating ? (
                <Icon name="Loading" className="animate-spin" size={14} />
              ) : isTranslated ? (
                <Icon name="MessageTranslateActive" size={14} />
              ) : (
                <Icon name="MessageTranslate" size={14} />
              )}
            </span>
          </button>
        )}
        <time className="text-caption1-medium text-layout-body-default">
          {formatChatTime(createdAt)}
        </time>
      </div>
      {messageType === "TEXT" && (
        <ExpandableMessageBubble
          content={displayContent}
          bubbleColor={style.bubbleColor}
          bubbleOrder={style.bubbleOrder}
          isTranslating={isTranslating}
        />
      )}
      {messageType === "IMAGE" && (
        <ChatImageBox
          images={imageUrls}
          createdAt={createdAt}
          bubbleOrder={style.bubbleOrder}
          opponentNickname={opponentNickname}
        />
      )}
    </div>
  );
};

export default ChatBox;
