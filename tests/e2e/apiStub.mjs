import http from "node:http";

/**
 * CI의 e2e에서 실제 API 서버 대신 쓰는 서버입니다. 모든 요청에 404로 답합니다.
 *
 * 테스트가 가짜 응답을 준비하지 않은 요청이 실제 API 서버로 나가지 않게 합니다. 앱 서버 안에서 도는
 * MSW 2는 호스트 이름으로 연결하는 중에 요청이 취소되면 Node를 강제로 종료시키므로, 주소는 호스트
 * 이름이 아니라 127.0.0.1이어야 합니다.
 */
http
  .createServer((_request, response) => {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(
      JSON.stringify({ isSuccess: false, code: "E2E_STUB", message: "e2e stub", result: null })
    );
  })
  .listen(4599, "127.0.0.1");
