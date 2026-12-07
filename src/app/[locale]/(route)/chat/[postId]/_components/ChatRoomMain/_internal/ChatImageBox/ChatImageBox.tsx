"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@finditem/core/utils";
import { getImageLayout, getSpecialLayoutGroups } from "@/utils/getImageLayout/getImageLayout";
import ChatImageButton from "../ChatImageButton/ChatImageButton";
import { ImageViewerModal } from "@/components";

const ChatImageBox = ({
  images,
  createdAt,
  bubbleOrder,
  opponentNickname,
}: {
  images?: string[];
  createdAt: string;
  bubbleOrder: string;
  opponentNickname?: string;
}) => {
  const t = useTranslations("ChatImageBox");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  if (!images || images.length === 0) return null;

  const layout = getImageLayout(images);
  const specialGroups = layout.isSpecialLayout && getSpecialLayoutGroups(layout.items);

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
    setIsModalOpen(true);
  };

  const uploader = bubbleOrder === "order-1" ? opponentNickname || t("theyLabel") : t("youLabel");

  return (
    <>
      <div className={cn(bubbleOrder, layout.containerClass)}>
        {layout.isSpecialLayout && specialGroups ? (
          <>
            <div className="flex gap-2">
              {specialGroups.topRow.map((img, i) => (
                <ChatImageButton key={i} {...img} index={i} onClick={handleImageClick} />
              ))}
            </div>
            <div className="flex gap-2">
              {specialGroups.bottomRow.map((img, i) => (
                <ChatImageButton
                  key={i + specialGroups.topRow.length}
                  {...img}
                  index={i + specialGroups.topRow.length}
                  onClick={handleImageClick}
                />
              ))}
            </div>
          </>
        ) : (
          layout.items.map((img, i) => (
            <ChatImageButton key={i} {...img} index={i} onClick={handleImageClick} />
          ))
        )}
      </div>

      <ImageViewerModal
        images={images}
        initialIndex={selectedImageIndex}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        imageInfo={{
          createdAt: createdAt,
          uploader: uploader,
        }}
      />
    </>
  );
};

export default ChatImageBox;
