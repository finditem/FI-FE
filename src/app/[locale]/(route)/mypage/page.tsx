import { hasValidToken } from "@finditem/core/next";
import { MyPageContainer } from "./_components";

const page = async () => {
  const hasToken = await hasValidToken();

  return <MyPageContainer hasToken={hasToken} />;
};

export default page;
