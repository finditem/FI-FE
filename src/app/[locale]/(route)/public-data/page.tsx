import { redirect } from "@/i18n/navigation";

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string }>;
}

// 경찰청 목록은 게시글 목록의 경찰청 보기(/list?source=police)로 합쳐졌다.
// 북마크와 검색엔진에 옛 주소가 남아 있으므로 화면은 지우되 주소는 이동시킨다.
const page = async ({ params, searchParams }: PageProps) => {
  const { locale } = await params;
  const { type } = await searchParams;

  redirect({
    href: {
      pathname: "/list",
      query: { type: type === "found" ? "found" : "lost", source: "police" },
    },
    locale,
  });
};

export default page;
