---
name: create-pr
description: 사용자가 PR(풀 리퀘스트) 생성을 요청했을 때 이 스킬을 실행한다. .github/pull_request_template.md 구조에 맞춰 본문을 작성하고 gh pr create --title "<title>" --body "<body>"로 전달한다. PR 리뷰나 PR 목록 조회 등 생성이 아닌 요청에는 사용하지 않는다.
---

# create-pr

`.github/pull_request_template.md` 구조(관련 이슈 / 작업 내용 / 참고 사항 / 체크리스트)를 그대로 따라 PR 본문을 작성하고 `gh pr create --title "<title>" --body "<body>"`로 전달한다.

## 절차

1. `.github/pull_request_template.md`를 읽어 최신 템플릿 구조를 확인한다.
2. 대상 브랜치의 커밋 히스토리와 diff(`git log`, `git diff <base>...HEAD`)를 확인한다 — 마지막 커밋만이 아니라 브랜치에 포함된 모든 커밋을 근거로 삼는다.
3. 제목은 `브랜치명의 앞 키워드: 간단한 요약` 형식으로 짓는다. 예를 들어 브랜치가 `feature/seo-sitemap-jsonld`면 `feature: 사이트맵 종류별 분할과 schema.org 구조화 데이터 추가`처럼 `/` 앞부분을 그대로 키워드로 쓰고, 콜론 뒤에 브랜치 전체 작업을 온전한 문장 대신 간단한 명사구로 요약한다.
4. 템플릿 섹션별로 본문을 작성한다:
   - **관련 이슈**: 사용자가 이슈 번호를 알려준 경우에만 채운다. 모르면 템플릿 형식만 남기고 비워둔다 (번호를 추측해서 채우지 않는다).
   - **작업 내용**: 커밋 히스토리와 diff를 근거로 실제 변경된 내용을 온전한 문장으로 요약한다.
   - **참고 사항**: 리뷰어가 알아야 할 맥락(브레이킹 체인지, 후속 작업 필요 여부, 임시 조치 등)이 있으면 적고 없으면 생략한다.
   - **체크리스트**: 템플릿 항목을 그대로 유지한다 (실제 확인 여부는 사람이 체크).
5. `git diff <base>...HEAD -- package.json`에서 `@finditem/core` 버전이 바뀌었으면 core 연결 절차를 거친다.
   - base를 `refactor/core-migration`으로 정한다 (전환 기간 동안).
   - 새 버전에 들어간 FI-FE-CORE PR을 찾는다 (`gh pr list -R finditem/FI-FE-CORE --state merged --search "<버전>"`, 못 찾으면 CORE 리포의 `CHANGELOG.md`로 확인한다). 배포용 PR(`chore(release): version packages`)이 아니라 실제 변경 PR을 고른다. 찾지 못하면 추측하지 않고 사용자에게 묻는다.
   - 찾은 PR 링크(`https://github.com/finditem/FI-FE-CORE/pull/<번호>`)를 **참고 사항**에 넣는다. `linked-core-pr` 검사가 이 링크로 core PR 머지 여부를 확인하므로, 아직 머지되지 않은 core PR이면 사용자에게 알린다.
   - FI-FE PR을 만든 뒤 core PR에 FI-FE PR 링크를 코멘트로 남길지 사용자에게 묻는다 (원격에 쓰는 작업이라 확인이 필요하다).
6. 작성한 제목/본문을 사용자에게 보여주고 확인을 받은 뒤 `gh pr create --title "<title>" --body "<body>"` 형태로 실행한다. `gh pr create` 실행 자체는 원격 저장소에 영향을 주는 작업이므로 사용자 확인 없이 먼저 실행하지 않는다.

## 주의

- 이모티콘을 사용하지 않고 온전한 문장으로 작성한다 (루트 CLAUDE.md 텍스트 작성 원칙).
- 본문 문장 어미는 "~습니다"체(존댓말)로 통일한다 ("~한다"체 금지).
- push가 안 된 상태라면 먼저 push가 필요하다는 점을 사용자에게 알린다 (push도 사용자 확인이 필요한 작업).
