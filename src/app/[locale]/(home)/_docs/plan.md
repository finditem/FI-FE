# (home) 메인 홈 작업 계획

## 완료 항목

- [x] `RecentFoundItemSection`: 데이터 없음 판정을 `undefined`/비배열까지 포함하도록 수정
      (`!Array.isArray(result) || result.length === 0`) — API가 빈 배열이 아니라 에러/`undefined`를
      줘도 `RecentFoundItemEmpty`가 뜨도록
- [x] `RecentFoundItemSection`: `{address} 최근 발견된 분실물` 헤더(`<h2>`) 제거,
      `ownerWanted`("이 물건들, 주인 찾습니다!")만 유지
- [x] 헤더 제거로 죽은 `useMainKakaoMapStore`(`address`/`latLng`/`syncAddressFromLatLng`) 사용과
      `useEffect` 정리
- [x] 미사용이 된 `RecentFoundItemSection.sectionTitle` i18n 키를 `ko.json`/`en.json`에서 제거
- [x] 분실물/발견물 피드 시트에서 메인 시트로 돌아갈 수 없던 문제 수정 (`useHomeFilterQuery`만
      수정). "모두보기" 첫 클릭은 `post-type`만 지워 통합 피드로 두고(라벨과 일치), 통합 피드에서
      "모두보기"를 재클릭하면(`post-type`·`category` 없음) `feed`도 지워 피드 시트가 닫히고 메인
      시트로 복귀한다. 카테고리 필터가 남아 있으면 시트를 유지한다. `HomeFilterSection`은 안
      건드렸고, 이 훅을 함께 쓰는 검색/마커 시트는 `feed`가 없어 `feed` 삭제 가드에 걸리지 않아
      영향 없음. `HOME_CONST`·`MainSearchChipList` 주석 갱신, 테스트 3건 추가.
      (`PlaceFilterSheetContent`는 헤더 칩 재클릭으로 정상적으로 닫혀 동일 이슈 아님. "지도" 버튼은
      시트 높이만 접는 의도된 동작.)
- [x] 지도 기본 좌표를 서울시청 → 성수역(위키백과 값 `37.544583, 127.055972`)으로 교체하고
      기본 줌 레벨을 6 → 3(카카오 축척 약 50m, 건물 단위)으로 조정. `src/constants/DEFAULT_MAP_DATA.ts`의
      `DEFAULT_LAT_LNG`·`DEFAULT_ADDRESS` 교체 + `DEFAULT_MAP_LEVEL = 3` 신설, `useMainKakaoMapStore`의
      초기값·`clearLatLng` 리셋값이 이 상수를 참조하도록 변경. 위치 권한이 없거나 거부/미확인인
      사용자도 빈 지도 대신 실제 서비스 데이터가 있는 성수동 일대를 보게 된다. 권한 허용 사용자는
      기존대로 실제 GPS로 센터 이동. 참고: `useMainKakaoMap`의 "내 위치" 리셋은 여전히
      `Math.min(현재레벨, 6)`으로 상한만 걸어 기본 레벨로 되돌리지는 않음 — 필요하면 후속 조정

- [x] 경찰청 습득물 리스트 제거 잔재 정리 — `MainCardList`의 `mode`/`isPublicMode` 분기와
      `policeChipLabel` 칩, `PublicMoreViewCard` 컴포넌트와 i18n 네임스페이스,
      `usePublicRecentFound` 훅을 제거했다. `policeChipLabel` 키는 `PublicDetailInfo`,
      `PublicDataItemCard` 네임스페이스에 각각 따로 있어 그쪽은 그대로 둔다

## 미완료 항목

- [ ] **서비스 지역(성수동) 밖 사용자 안내 토스트**: 지도 기본값이 성수역이 됐으므로, 권한을 허용한
      사용자가 성수동 밖에 있을 때 GPS로 센터를 옮기지 않고 성수역에 머무르게 한 뒤 "지금은 성수동만
      서비스해요" 토스트를 세션당 1회 노출한다. 필요한 것: (1) 서비스 지역 경계 상수 `SERVICE_AREA`
      = `{ lat, lng, radiusM }`(폴리곤 말고 중심+반경 원 하나) + 두 점 거리 판정 한 줄, (2)
      `useMainKakaoMap`의 `applyGpsToMap` 호출 전 "GPS가 지역 안인가" 체크 → 밖이면 `setLatLng`
      생략 + 토스트, (3) `sessionStorage` 플래그로 세션당 1회. 지도 드래그로 벗어나는 경우 토스트는
      후순위. `RecentFoundItem` DTO에 좌표가 없어 아이템 단위 프론트 필터는 불가하고, 서버가
      `latitude/longitude/level`로 이미 반경 필터링 중이라 별도 필터는 불필요

### 지도 장소 필터 기능

- [ ] **사용자 위치 마커**: 권한이 허용된 사용자의 현재 위치를 지도에 표시하고, 이동하면 마커도
      따라 움직인다. 화살표는 진행 방향(`coords.heading`)을 가리킨다. 성수 서비스 범위 밖 처리와
      토스트는 이 작업에 넣지 않는다.
      Figma: [Home_30 성수동 서비스 범위 밖](https://www.figma.com/design/BnMhrCOz7goLFef2jr8Zpf/?node-id=15410-282808),
      [Map_Pin_my](https://www.figma.com/design/BnMhrCOz7goLFef2jr8Zpf/?node-id=15410-282912)
  - [x] `public/kakao-map/user-location.svg` — 후광을 뺀 핀(링·점·화살표)만 담긴 48x48 에셋.
        후광은 브랜드 그린 35% 원이라 SVG에 하드코딩하지 않고 CSS로 그린다. viewBox 48x48에서 점
        중심이 `(23.625, 16.625)`로 정중앙이 아니므로 정렬 보정이 필요하다
  - [x] `useMainKakaoMapStore`에 `setUserGpsLatLng` 추가 — 좌표만 쓰고 역지오코딩은 하지 않는다.
        기존 `setUserGpsFromDevice`는 좌표를 쓸 때마다 주소를 다시 조회하는데, `watchPosition`으로
        초 단위 갱신이 들어오면 그 호출이 계속 나간다
  - [x] `_hooks/useWatchUserLocation` 신설 — 권한 허용 동안 `watchPosition` 구독, 첫 좌표는 주소까지
        갱신하고 이후에는 좌표만 갱신, 10m 미만 이동은 무시, 언마운트 시 `clearWatch`.
        `coords.heading`은 정지 상태에서 `null`이라 마지막 값을 유지한다
  - [x] `BaseKakaoMap`에 `userLocation`·`userHeading` prop 추가 — CSS 후광 원 위에 핀 SVG를 얹고,
        점 중심을 축으로 `heading - 311.6deg`만큼 회전시킨다 (화살표가 북서 311.6도로 그려져 있음)
  - [x] `MainKakaoMap`에서 훅 호출 후 prop 전달
  - [x] `MainSearchHeader`의 GPS 수집 `useEffect` 제거 — 새 훅이 대신한다
  - [x] 테스트: 훅(권한 없으면 watch 안 검, 10m 미만 무시, 언마운트 정리), 스토어 새 액션,
        `BaseKakaoMap` 렌더
  - [x] 후광 펄스 애니메이션 — `globals.css`에 `user-location-pulse` 키프레임 추가. 고정 후광 위에
        같은 원을 한 겹 더 얹어 1.6배까지 퍼지며 사라지게 한다. `prefers-reduced-motion: reduce`에서는
        애니메이션을 끈다
  - [x] 브라우저 확인 — 권한 허용 상태에서 지도에 마커 1개가 렌더되는 것과 후광·펄스를 확인했다.
        화살표 회전은 heading 0/90/180을 주입한 하네스로 검증했다
  - [ ] 실기기 확인 — 데스크톱은 `coords.heading`이 항상 `null`이라 실제 이동 중 회전과 10m 임계값은
        모바일에서 확인해야 한다
- [x] **장소 카테고리 마커 표시**: 헤더 칩(`MainSearchChipList`)의 팝업/카페/맛집 클릭 시 해당
      카테고리 장소 마커만 지도에 표시. 칩 없으면 장소 마커 없음. 장소 칩 활성 동안 게시글 마커는
      숨김. 카드/바텀시트/반경 원/선택 상태는 별도 기능으로 분리.
  - [x] `types/SearchLocationPlacesType.ts` — `PlaceMarker`, `PlaceSummary`, `PlaceTimeRange`,
        `SearchLocationPlacesResponse`
  - [x] `api/useSearchLocationPlaces.ts` — `GET /main/places/search-location`, `type` 인자
        (`null`이면 `enabled:false`), `level = min(mapLevel, 8)`, `useRecentFound`와 동일한 500ms
        좌표 디바운스, `keepPreviousData`. `index.ts`에 export
  - [x] `BaseKakaoMap`에 `placeMarkerData` prop 추가 → `CustomOverlayMap`으로 40px 원형 사진 마커
        (흰 테두리 3px, `shadow 0 3px 4px rgba(0,0,0,.17)`, `#D9D9D9` 배경, `object-cover`).
        렌더 테스트 1건 추가
  - [x] `MainKakaoMap` — `?place=` → `PLACE_FILTER_TO_CATEGORY`로 `type` 도출 → 훅 호출,
        `placeMarkerData` 전달, 장소 모드일 때 `markerData`(게시글)·`showPostMarkers` 숨김
  - [x] 임시 dev 목업으로 원형 마커 렌더가 디자인대로 나오는 것 확인 후 목업 제거. **DB에 `place`
        /`placeMarker` 데이터가 생성되면 `/main/places/search-location` 응답으로 마커가 렌더된다.**
        (현재 엔드포인트는 200이지만 성수동 장소 데이터가 없어 `placeMarkers: []`)

### 장소 마커 클릭 (반경 원 + 탭 바텀시트)

Figma: [동네 정보 탭](https://www.figma.com/design/BnMhrCOz7goLFef2jr8Zpf/?node-id=12752-98789),
[근처 분실물 탭](https://www.figma.com/design/BnMhrCOz7goLFef2jr8Zpf/?node-id=12720-121960)

반경은 **500m로 확정**. Swagger 설명문 근거 — `nearby-posts`/`nearby-post-markers` 둘 다 "장소 반경
500m"로 서버가 자른다. 즉 화면 고정 크기가 아니라 지리적 반경이므로 줌에 따라 원 크기가 변해야 한다.
안쪽 250m 원은 데이터와 무관한 장식이다.

- [x] `HOME_CONST`에 선택 장소 파라미터(`?place-id`) 추가. 기존 `MARKER_ID`(게시글 마커)와 별개이며,
      `BottomSheet`의 콘텐츠 분기에 한 갈래를 더한다
- [x] `mapController`에 API 훅 3개와 타입 추가
  - [x] `usePlaceSummary` — `GET /main/places/{placeId}/summary`, `PlaceSummary` 1건
  - [x] `useNearbyPosts` — `GET /main/places/{placeId}/nearby-posts`. 서버가 `postType`·`postStatus`
        ·`category` 필터와 `lastDistance`+`lastPostId` 커서를 받으므로 클라 필터링은 하지 않는다.
        무한스크롤은 `useAppInfiniteQuery` 사용
  - [x] `useNearbyPostMarkers` — `GET /main/places/{placeId}/nearby-post-markers`, 최대 10개
- [x] `BaseKakaoMap` 반경 원 확장: 현재 `Circle`이 `center={mapCenter}` 하드코딩이고 색상도
      `#1EB87B` 고정이라 그대로 못 쓴다. 중심 좌표를 받는 prop을 추가하고 250m/500m 이중 원을
      지원한다. 기존 호출부 두 곳(`PostWriteKakaoMap`, `PostDetailKakaoMap`)의 동작은 유지할 것
- [x] `MainKakaoMap`: 장소 마커 클릭 → `?place-id` 설정, 반경 원과 `nearby-post-markers` 렌더.
      장소 선택 상태에서는 기존 게시글 마커(`useGetMarker`)를 계속 숨긴다
- [x] `PlaceDetailSheetContent` 신규 — 동네 정보 / 근처 분실물 탭 컨테이너
- [x] 동네 정보 탭: 클릭한 장소 **하나가 아니라 반경 안의 같은 카테고리 장소 목록**을 보여준다.
      전용 엔드포인트가 없으므로(장소에는 `nearby-posts`에 대응하는 `nearby-places`가 없음)
      `search-location`을 클릭한 장소 좌표를 중심으로 재호출하고 500m 넘는 항목은 클라에서 잘라낸다.
      목록 UI는 `NeighborhoodPlaceList`/`NeighborhoodPlaceCard` 재사용.
      **한계**: `search-location`은 최대 10개라 반경 안에 그보다 많으면 누락된다. 어색하면 백엔드에
      `nearby-places` 신설을 요청한다 (좌표만 바꿔 넘기는 구조라 교체 비용은 작다)
- [x] 근처 분실물 탭: 필터 칩(모두보기/분실물/발견물/카테고리) + `NearbyPostSummary` 목록.
      칩 상태는 헤더 칩과 공유하는 `?post-type`/`?category`가 아니라 **탭 로컬 상태**로 둔다.
      공유하면 시트를 닫은 뒤에도 헤더 칩 선택이 남는다. 목록 행은 `PostListItem` 재사용 검토 —
      `NearbyPostSummary`는 `postId`·`title`·`summary`·`thumbnailImageUrl`·`address`·`postStatus`
      ·`postType`·`category`·`favoriteCount`로 `PostItem`과 필드가 달라 매핑이 필요하다
- [x] 즐겨찾기 하트: `usePlaceFavorite`로 `POST`/`DELETE /places/{placeId}/favorites` 연동.
      같은 장소의 `isFavorite`가 `place-summary`·`search-location-places`·`neighborhood-places`
      캐시에 흩어져 있어 낙관적 업데이트에서 세 곳을 함께 뒤집는다. 비로그인(401)이면 토스트 대신
      `/login?callbackUrl=`로 보낸다
- [x] i18n: 새 네임스페이스(`PlaceDetailSheet`) 키를 `ko.json`/`en.json`에 동시 추가하고
      `npm run lint:i18n-literal`, `npm run check:i18n-keys` 통과 확인
- [x] **`NeighborhoodPlace` 타입을 API `PlaceSummary`에 맞춰 재정의**: 운영 상태가 API에선
      `operationStatus` enum `OPEN | BREAK_TIME | UPCOMING | CLOSED` 4가지 (지금 우리
      `NeighborhoodPlaceStatus`는 `status: OPEN | UPCOMING` 2가지). 반영 범위 —
      `_types/NeighborhoodPlace.ts`(필드명 `status`→`operationStatus`, 값 4개, `distanceM`→
      `stationDistanceMeters`, `PlaceSummary`의 `placeId`/`todayBusinessHours`/`operationPeriod`/
      `isFavorite` 추가 검토), `PlaceStatusBadge`의 `STATUS_STYLE`·라벨 분기를 4-way로,
      `PlaceStatusBadge` i18n 키(`statusOpen`/`statusUpcoming` + `BREAK_TIME`/`CLOSED` 키 ko/en
      동시 추가), 목업 데이터. 디자인(뱃지 색/문구) TBD

### 실 API 연동

- [x] `useNeighborhoodPlaces`를 `GET /places`로 교체하고 `neighborhoodPlaces.mock.ts` 제거
- [x] `usePostTypeFeed`(`homeFeedPosts.mock.ts`) 제거 — 피드 시트를 `useSearchLocation`
      (`/main/posts/search-location`)으로 교체했다. 검색 시트(`PostSheetContent`)가 쓰던 훅과 같아
      새로 만들 API 코드가 없었다. 이로써 `(home)` 라우트의 목업은 모두 사라졌다

### 바텀시트 높이 강제 축소 버그

시트를 끝까지 확장한 상태에서 "찾는 동안 동네 구경하실래요?" 섹션의 필터나 "더 보기"를 누르면 시트
높이가 스냅 포인트로 강제 축소된다. 로컬과 release(`release.finditem.kr`) 양쪽에서 재현 확인했다
(727px -> 301px). 트리거는 버튼 클릭 자체가 아니라 시트 콘텐츠 높이 변화다. 결과 개수와 카드 높이가
같아 콘텐츠 높이가 그대로면 축소되지 않는다.

원인: `useBottomSheetHeight`의 effect 하나가 스냅 포인트 재계산과 높이 리셋을 함께 처리하는데,
deps에 `contentHeights`가 들어 있다. 이 값은 `useSectionHeights`의 ResizeObserver가 측정할 때마다
새 객체로 전달되므로, 콘텐츠 높이가 변하는 모든 순간에 사용자가 끌어 올린 높이가 덮어써진다.

- [x] `useBottomSheetHeight`의 effect를 스냅 포인트 재계산과 높이 리셋으로 분리하고, 높이 리셋
      effect의 deps를 `contentHeights` 대신 `isContentMeasured`(최초 측정 여부)로 교체
- [x] 같은 파일의 effect 4개를 기명 함수 표현식으로 전환하고, 이름이 대신하는 주석은 제거
      (`useEffect(function recalculateSnapHeights() {...})` 형태. 이번 수정으로 건드리는 파일에만
      적용하고 저장소 전체 전환은 별건으로 둔다)
- [x] `useBottomSheetHeight.test.tsx`에 회귀 테스트 추가 — 확장 상태에서 `contentHeights`가
      재측정돼도 높이를 유지하는지, 쿼리 파라미터(모드)가 바뀌면 리셋되는지
- [x] `npm run test`(260 suites, 1477 tests), `npm run build` 통과 확인
- [x] 브라우저에서 필터/더 보기 클릭으로 재확인 완료. 참고: `npm run build`는 실행 중인
      `npm run dev`와 `.next` 디렉토리를 공유하므로, 개발 서버가 떠 있는 동안에는 돌리지 않는다

## 분실했어요/발견했어요 버튼을 글쓰기 진입점으로 전환 (feature/home-write-entry)

메인 시트의 `LostFindActions` 두 버튼이 게시글 목록(`/list?type=`) 대신 글쓰기 화면으로 가게 한다.
비로그인 분기는 새로 만들지 않는다. `/write`는 이미 보호 경로라 미들웨어가
`/login?callbackUrl=`로 보내고 로그인 뒤 글쓰기 화면으로 되돌린다.

- [x] 목록 화면 `PostWriteMenu` 안에 있던 발견 글쓰기 안내 모달을 전역
      `src/components/domain/FindWarningModal`로 올리고, 클릭 추적 위치를 prop으로 받게 한다
- [x] `FindWarningModal` 네임스페이스를 `ko.json`/`en.json`에 추가하고 `PostWriteMenu`의 모달 키를 옮긴다
- [x] `LostFindActions`: 분실 버튼은 `/write/post?type=lost` 링크로, 발견 버튼은 안내 모달을 여는
      버튼으로 바꾸고 `trackClickWriteButton("home")`을 붙인다
- [x] `LostFindActions.lostAriaLabel`/`foundAriaLabel` 문구를 글쓰기 기준으로 ko/en 동시 수정
- [x] `npm run check:i18n-keys` 통과, 변경 파일 ESLint와 타입 오류 없음 확인
- [ ] `npm run test`와 전체 타입 검사 재확인. 로컬 `node_modules`가 의존성 업데이트(#1442) 이전
      상태라 변경과 무관하게 177개 스위트가 next-intl ESM 로딩 오류로 실패한다. `npm install` 뒤 다시 돌린다
- [x] e2e `tests/e2e/main.spec.ts`를 새 동작에 맞춰 갱신했다 (`test/home-write-entry`, 기능 브랜치 위에
      쌓은 브랜치). 로그인/비로그인 각각 분실 카드 이동, 발견 안내 모달 열기와 취소, 모달의 글쓰기 이동을
      검증하며 프로덕션 빌드 기준 7건 모두 통과했다. 기능 PR이 머지된 뒤 이어서 올린다

## API 참고 (성수 콘텐츠, 2차 MVP)

출처: Confluence "성수 콘텐츠 API 스펙"(finditem.atlassian.net, `pages/145784836`). **경로/구조는 Swagger가
최종 기준** — 차이 나면 Swagger 우선. 응답은 공통 `ApiResponse<T>`(`isSuccess`/`code`/`message`/`result`).
전부 "선택 인증"(비로그인 가능, 로그인 시 `isFavorite` 반영).

### 공통 모델

- **`PlaceSummary`** (홈 목록·지도 목록·가보고 싶은 목록 공용): `placeId`(Long), `name`, `address`,
  `latitude`, `longitude`, `station`, `stationDistanceMeters`(Integer, m), `type`(`CAFE|RESTAURANT|POPUP`),
  `thumbnailUrl`, `operationStatus`(`OPEN|BREAK_TIME|UPCOMING|CLOSED`), `operationPeriod`(`{startDate,
endDate}`, `type=POPUP`만), `todayBusinessHours`(`TimeRange[]`, 정기휴무일이면 `null`), `isFavorite`(Boolean)
- **`PlaceMarker`**: `placeId`, `latitude`, `longitude`, `type`, `thumbnailUrl`
- **`TimeRange`**: `type`(`BUSINESS|BREAK_TIME`), `startTime`, `endTime`(문서는 `HH:mm`이지만 dev
  실제 응답은 `HH:mm:ss`). 자정 넘김은 `endTime <
startTime`, 시작==종료면 24시간 운영

### 엔드포인트

- **홈 동네 구경 (카테고리 미선택)** — `GET /places`
  - 요청: `type` optional (`CAFE|RESTAURANT|POPUP`), 없으면 전체
  - 응답: `{ places: PlaceSummary[] }` 최대 5개, 접기/펼치기는 클라.
    **`result`가 배열이 아니라 `places`를 감싼 객체다** — 문서에 배열로 적혀 있어 한 번 틀렸다.
    다른 장소 엔드포인트는 `summary`가 객체 1건, `nearby-post-markers`가 배열,
    `nearby-posts`/`search-location`이 감싼 객체로 제각각이라 연동 전 실제 응답 확인이 필요하다
- **지도 카테고리 마커** — `GET /main/places/search-location`
  - 요청: `latitude`·`longitude` (필수), `level` (1~8, 기본 6), `type` (필수, CAFE/RESTAURANT/POPUP)
  - 응답: `{ placeMarkers: PlaceMarker[], places: PlaceSummary[], totalCount }` — 각 최대 10, 지도중심 거리순
- **장소 동네 정보** — `GET /main/places/{placeId}/summary`
  - 요청: path `placeId` / 응답: `PlaceSummary` 1건
- **주변 게시글 목록** — `GET /main/places/{placeId}/nearby-posts`
  - 요청: 무한스크롤 커서 `nextDistance`+`nextPostId`, 응답에 `hasNext`
  - 응답: `NearbyPostSummary[]` (postId·title·summary·thumbnailImageUrl·address·postStatus·postType·category)
- **주변 게시글 마커** — `GET /main/places/{placeId}/nearby-post-markers`
  - 요청: path `placeId` / 응답: 마커[] (postId·latitude·longitude·postType·postStatus·category)
- **가보고 싶은 장소 추가/취소** — `POST` / `DELETE /places/{placeId}/favorites` (로그인 필수)
  - 응답: `{ placeId, isFavorite }`

### 유의점 (문서 "클라이언트 연동 참고")

- `search-location`은 `type` **필수** → 카테고리 칩 미선택이면 호출 안 함. "전체 카테고리 마커" 모드
  없음. 현재 `?place=` 단일선택 구조와 일치.
- `level`은 **1~8** (벗어나면 `MAP400-LEVEL_INVALID`). 우리 지도 기본 레벨 3은 OK. 게시글 마커
  `useGetMarker`는 11 캡이므로 장소 마커용은 별도로 8 캡 필요.
- 지도 조작 종료 후 **500ms 디바운스**. 지도 범위·카테고리 바뀌면 목록·커서 초기화.
- **경합 처리**: 나중에 시작한 요청의 응답만 화면에 반영.
- 장소 마커 클릭 → `summary`와 `nearby-post-markers`를 각각 조회 (반경 원/바텀시트 항목).
- 반경 원: 바깥 500m는 Swagger의 `nearby-posts`/`nearby-post-markers` 설명문("장소 반경 500m")
  기준이고, 안쪽 250m는 데이터와 무관한 장식이다.

## 네이버 지도 전환 (feat/naver-map-home)

- [x] `MainKakaoMap`, `useMainKakaoMap`, `useMainKakaoMapStore`를 `Naver` 이름으로 바꾼다 (persist 저장 키 `main-kakao-map-store`는 기존 사용자 데이터 보존을 위해 유지).
- [x] 스토어의 `mapLevel`/`setMapLevel`/`levelResetSignal`/`triggerLevelReset`을 `mapZoom`/`setMapZoom`/`zoomResetSignal`/`triggerZoomReset`으로 바꾸고 기본값을 `DEFAULT_MAP_ZOOM = 15`로 둔다.
- [x] 줌 리셋(`Math.min(level, 6)`)을 `Math.max(zoom, 14)`로, `PLACE_SELECTED_MAP_LEVEL = 5`를 `PLACE_SELECTED_MAP_ZOOM = 15`로 바꾼다.
- [x] `isMapZoomFetchDisabled`를 줌 기준(`zoom <= 11`, 기존 레벨 9에서 13)으로 바꾼다.
- [x] 지도 API 훅 5개가 서버로 보내기 직전에만 `getServerMapLevel(mapZoom)`으로 레벨을 되돌리게 한다.
- [x] `MainNaverMap`을 `BaseNaverMap`으로 전환한다 (`zoom`, `onZoomChange`, 마커와 오버레이).
- [x] `getNaverAddress`를 전역 `src/utils`로 옮기고, SDK가 준비될 때까지 기다리게 한다.
- [x] `getAddressFromLatLng`를 카카오 REST에서 `getNaverAddress`로 바꾼다.
- [x] 관련 단위 테스트, 스토리, e2e(`main.spec.ts`)를 갱신한다.
- [x] `npm run test`, 타입 검사로 회귀를 확인한다.
- [x] 실제 홈 화면에서 게시글 마커, 줌에 따른 조회 차단, 장소 선택, 내 위치, 현재 위치 주소를 확인한다.

## 장소 상세 탭 아이콘과 검색바 디자인 반영 (fix/naver-map-zoom-recenter)

- [x] 근처 분실물 탭 아이콘을 피그마의 `place-nearby-post.svg`(`PlaceNearbyPost`)로 바꾼다.
- [x] 검색바 기본 상태에 1.2px 브랜드 테두리(`border-brand-normal-default`)를 넣는다.
- [x] 검색바 높이를 54px로 고정하고 입력창을 세로 가운데 정렬한다.
- [x] 검색 아이콘과 입력 글자 간격을 4px(`pl-6`)로 줄인다.
- [x] placeholder를 `text-h3-medium`, `labelsVibrant-secondary` 색으로 바꾼다.
- [x] 검색바와 칩 목록 간격을 12px(`mt-3`)로 바꾼다.
- [x] `MainSearchHeader.placeholder` 문구를 ko/en 모두 "이 동네 어디서 잃어버리셨나요?"에 맞춰 바꾼다.
- [x] e2e `main.spec.ts`의 placeholder 선택자를 새 문구로 바꾼다.
- [x] `npm run check:i18n-keys`와 관련 단위 테스트로 확인한다.
- [x] 검색바 아이콘을 피그마의 `home-search.svg`(`HomeSearch`)로 바꾼다.
- [x] 지도 분실물/발견물 마커 색을 피그마에 맞춰 `#FF5A5F`/`#0AA874`로 바꾼다.
- [x] 위치 권한이 있을 때 내 위치 버튼을 누르면 현재 줌과 상관없이 `DEFAULT_MAP_ZOOM`(15)으로 맞추고 내 위치로 이동한다.
- [x] 내 위치 버튼이 권한 granted일 때 `getCurrentPosition`(데스크톱에서 10초 이상 걸림) 대신 추적 중인 `userGpsLatLng`로 바로 이동하게 한다.
- [x] `BaseNaverMap`이 지도에서 올라온 중간 줌으로 다시 morph해 목표 줌 애니메이션을 덮어쓰지 않게 한다.
- [x] 바텀시트 드래그 종료를 document의 `pointerup`/`pointercancel`로 받고, 새 드래그 전에 이전 리스너를 정리해 시트가 마우스를 따라다니지 않게 한다.
- [x] 사용자 줌과 관성 이동 뒤 지도가 멈추면(`idle`) 실제 중심을 `latLng`에 저장해, 마커 조회가 화면 중심을 기준으로 이뤄지게 한다.

## 내 위치 버튼 바텀시트 높이 보정 (refactor/map-auto-location)

- [x] 픽셀 오프셋만큼 위도를 옮기는 메르카토르 계산 `offsetLatLngByPixels`를 `_utils/mapOffsetUtils.ts`에 추가한다.
- [x] `BottomSheet`가 현재 시트 높이를 읽는 `getSheetHeight`를 `MyLocationButton`에 넘긴다.
- [x] `useMyLocationButton`이 이동할 때 시트 높이의 절반만큼 중심을 남쪽으로 옮겨, 내 위치가 시트를 뺀 지도 영역 가운데에 오게 한다. 누른 시점에 한 번만 보정하고 시트 높이가 바뀌어도 다시 맞추지 않는다.
- [x] 지도 위에 떠 있는 검색 헤더(`MAIN_SEARCH_HEADER_ID`)의 하단도 재서, 헤더와 시트 사이 영역의 가운데에 오도록 `(시트 높이 - 헤더 하단) / 2`로 보정한다.
- [x] 브라우저에서 시트 50%와 최소 높이일 때 내 위치가 헤더와 시트 사이 가운데에 오는지 확인한다(오차 1px 안팎).

## 위치 미동의 상태의 지도 기본 위치 고정 (fix/home-map-default-center)

권한이 `prompt`이거나 권한을 조회할 수 없으면, 저장소에 남은 지난 방문의 중심 좌표에서 지도가 열렸다.

- [x] `useMainNaverMap`이 권한 `prompt`, Permissions API 미지원, 권한 조회 실패일 때도 `clearLatLng`로 성수역에서 시작하게 한다. 이번 세션에 위치를 받은 적이 있으면 초기화하지 않는다.
- [x] `useMainNaverMap.test.tsx`에 회귀 테스트를 추가한다. 기능 PR과 분리해 `test/*` 브랜치로 올린다.

## 칩과 마커 전환 시 이전 쿼리가 남는 문제 (fix/home-sheet-stale-params)

바텀시트는 `search`, `marker-id`, `place`, `feed` 순서로 쿼리를 본다. 칩이나 마커를 바꿔 누를 때 이전 쿼리가 남으면 새로 고른 내용이 시트에 나오지 않는다.

- [x] `MainSearchChipList`의 `MODE_KEYS`에 `marker-id`를 추가해, 게시글 마커를 누른 뒤에도 칩에 맞는 시트가 열리고 칩을 해제하면 메인 시트로 돌아가게 한다.
- [x] `MainNaverMap`에서 게시글 마커를 누르면 `feed`, `post-type`, `category`를 비워, 이전 필터 때문에 빈 시트가 나오지 않게 한다.
- [x] `MainNaverMap`에서 장소 마커를 누르면 `marker-id`를 비워 장소 상세가 열리게 한다.
- [x] 브라우저에서 세 경우를 확인한다.
- [x] 회귀 테스트를 추가한다. 기능 PR과 분리해 `test/*` 브랜치로 올린다.

## 빈 화면 문구가 필터와 맞지 않는 문제 (fix/home-empty-filter-text)

`MainSearchEmpty`의 문구가 "분실물"로 고정되어 있어, 발견물 필터의 결과가 없을 때도 분실물이 없다고 나왔다.

- [x] `MainSearchEmpty` 네임스페이스의 `emptyTitle`(ko, en)이 분류 필터 값에 따라 게시글, 분실물, 발견물로 바뀌게 한다.
- [x] `MainSearchEmpty`가 `useHomeFilterQuery`의 `selectedPostFilter`를 메시지에 넘기게 한다.
- [x] `npm run lint:i18n-literal`, `npm run check:i18n-keys`를 통과하는지 확인한다.
- [x] 회귀 테스트를 추가한다. 기능 PR과 분리해 `test/*` 브랜치로 올린다.
