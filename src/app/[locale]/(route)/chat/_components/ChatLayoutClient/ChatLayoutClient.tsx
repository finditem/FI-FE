"use client";

import { ReactNode } from "react";
import { useChatSocket } from "@finditem/core/api";

const ChatLayoutClient = ({ children }: { children: ReactNode }) => {
  useChatSocket({ manageConnection: true });
  return children;
};

export default ChatLayoutClient;
