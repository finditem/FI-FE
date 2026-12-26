"use client";

import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useRef } from "react";
import { FormProvider, Resolver, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PostWriteFormValues, postWriteSubmitSchema } from "../../../_types/PostWriteType";
import { useWriteFlowStore, useWriteStore } from "@/store";

const defaultValues: PostWriteFormValues = {
  postType: "",
  title: "",
  date: "",
  address: "",
  latitude: null,
  longitude: null,
  radius: null,
  category: "",
  content: "",
  images: [],
  temporarySave: false,
  postStatus: "",
  tempPostId: null,
};

const PostWriteFormProvider = ({ children }: { children: ReactNode }) => {
  const { fullAddress, lat: latitude, lng: longitude, radius } = useWriteStore();

  const methods = useForm<PostWriteFormValues>({
    defaultValues: {
      ...defaultValues,
      address: fullAddress || "",
      latitude,
      longitude,
      radius,
    },
    resolver: zodResolver(postWriteSubmitSchema) as Resolver<PostWriteFormValues>,
    mode: "onChange",
    reValidateMode: "onChange",
    shouldUnregister: false,
  });

  const resetWriteFlow = useWriteFlowStore((s) => s.resetWriteFlow);
  const setPostStartType = useWriteFlowStore((s) => s.setPostStartType);
  const clearLocation = useWriteStore((s) => s.clearLocation);
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);

  useEffect(() => {
    const isNewWritePage = pathname === "/write/post";
    const isBackFromLocation = prevPathRef.current?.includes("/location");

    if (isNewWritePage && !isBackFromLocation) {
      clearLocation();
    }

    prevPathRef.current = pathname;

    return () => {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/write/post")) {
        resetWriteFlow();
      }
    };
  }, [clearLocation, pathname, resetWriteFlow]);

  // 이 레이아웃은 작성 화면과 위치 선택 화면을 오가는 동안 유지되고, 작성 플로우를 벗어나면 내려간다.
  // 내려갈 때 초기화해 다음 진입에서 post_start를 다시 보낸다.
  useEffect(() => () => setPostStartType(null), [setPostStartType]);

  return <FormProvider {...methods}>{children}</FormProvider>;
};

export default PostWriteFormProvider;
