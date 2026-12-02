# Form Archive 수록 범위

2026년 11월 29일 수집본에 12월 1일 공개 색인 변경을 반영해 **8,639개 항목**을 탐색할 수 있다. 25개 제공처의 레코드 8,732개에서 Aceternity의 중복 블록 11개를 합치고, 여러 출처의 같은 컴포넌트를 한 상세에 연결하면 8,606개가 된다. 여기에 실험실 표본 33개를 더했다. 합계에는 색상값·서체·지침·외부 레지스트리 주소도 들어간다.

**Source coverage**는 제공처별로 아카이브에 수록한 자료와 공식 문서·갤러리를 연결한다. 목록이 공개된 곳은 원본 ID와 대조했고, 일부만 볼 수 있는 서비스에는 수록 범위를 표시한다. [출처별 수록 범위](../catalog/requested-links.json)

## 주요 컬렉션

| 출처 | 확인한 원본과 로컬에서 할 수 있는 일 |
| --- | --- |
| shadcn/ui | 기본 색인 66종, 세 구현의 합집합 67종, 구현별 문서 198페이지를 수록했다. 문서의 미리보기 1,497회는 서로 다른 예제 파일 1,474개를 참조한다. 레지스트리 전용 Form과 블록 30종이 있다. 블록의 공식 갤러리 27종은 실제 기본값인 New York v4로도 실행한다. Button의 구현이나 예제를 바꾸면 실행 화면과 소스가 함께 바뀐다. Radix와 React Aria의 폐기된 Toast 문서는 Sonner를 가리킨다. [공식 색인](https://ui.shadcn.com/docs/components) · [소스 리비전](https://github.com/shadcn-ui/ui/tree/0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4) |
| shadcn/ui의 별도 컬렉션 | 차트 갤러리 68종과 저장소 전용 차트 2종, AI Elements 21종의 구현 문서 63개와 예제 96개를 수록했다. Tailwind 26계열의 286단계는 HEX·RGB·HSL·OKLCH를 선택해 복사한다. Typeset 공식 샘플 5개와 저장소 전용 3개는 원본 서식으로 실행한다. Create의 기본 구성 24개는 8개 시각 코드와 별도 base 값으로 표현되며, Shuffle의 25개 코드와 함께 JSON 및 원본 도구를 연다. Registry Directory 631곳은 등록 이름·홈페이지·설치 주소 형식까지 대조했다. 각 커뮤니티의 자체 목록은 이 분모에 포함되지 않는다. @7ovr의 무료 항목 248개는 해당 레지스트리의 상세 화면에서 탐색한다. [차트](https://ui.shadcn.com/charts) · [AI Elements](https://ui.shadcn.com/docs/ai-elements) · [색상](https://ui.shadcn.com/colors) · [Typeset](https://ui.shadcn.com/typeset) · [Create](https://ui.shadcn.com/create) · [공식 레지스트리 디렉터리](https://ui.shadcn.com/r/registries.json) |
| Astryx | 갤러리 카드 107개, 왼쪽 문서의 심볼 282개, 공개 레지스트리 1,023건을 대조했다. 레지스트리는 컴포넌트 190개, 훅 92개, 예제 532개, 쇼케이스 152개, 템플릿 57개로 구성된다. 컴포넌트·훅·템플릿의 탐색 항목 339개에 공식 예제와 조합을 연결했다. 독립 예제를 확인하지 못한 19개 항목은 소스와 문서를 제공하며, 대응하는 Storybook이나 상위 컴포넌트가 있으면 함께 연결한다. 현재 공식 Storybook 3,305건의 ID·이름·제목·유형을 대조했으며 검색 후 원본에서 연다. 테마 가이드의 설치 프리셋 7종을 실제 버튼·서체·라이트/다크 상태로 비교한다. 이 중 Chocolate은 가이드와 배포 패키지에서 확인했다. 로컬 렌더링 기준은 배포 버전 0.7.17이다. [컴포넌트](https://astryx.atmeta.com/components) · [레지스트리](https://astryx.atmeta.com/shadcn/registry.json) · [Storybook 색인](https://astryx.atmeta.com/storybook/index.json) |
| loading.dev | 공개 목록과 사이트맵의 로더 36개를 한 화면에서 재생한다. 상세에서 원본이 지원하는 크기, 방향, 이징, 선 끝 등의 옵션과 주기, 색상, 재생 상태를 바꾼다. 현재 설정의 JSX와 원본 소스를 복사할 수 있다. 실행 버전은 `loading-dev@0.3.8`이다. [로더 목록](https://loading.dev/) · [원본](https://github.com/jakubkrehel/loading) |
| OKLCH | Radix 16개와 Custom 21개 전부를 수록했다. 각 모드에 355단계씩 총 710개의 원래 OKLCH 문자열이 들어 있다. 선택한 모드의 CSS를 복사하거나 두 모드를 한 파일로 내려받는다. 색역 도구에서는 밝기와 채도의 평면을 색상각별로 탐색하고 sRGB와 Display P3 경계를 확인한다. 팔레트 목록 293개에는 이 37개, Radix Colors 33개, shadcn Tailwind 26개, 제품 역할 팔레트 194개, 실험실 조합 3개가 있다. 별도의 로컬 도구에서 기준색으로 3~16단계 색상표를 만들거나 스타일시트의 색상값을 일괄 변환한다. [공식 생성기](https://oklch.fyi/create) · [공식 일괄 변환기](https://oklch.fyi/bulk-convert) · [공식 팔레트](https://oklch.fyi/color-palettes) |
| UI UX Pro Max | 고정 리비전의 기본 CSV 13개와 기술 스택 CSV 22개를 전부 수록했다. 194개 제품의 색상·스타일·선정 근거는 제품 ID로 연결했다. 총 5,379개 항목에는 스타일 89개, 실제 서체 표본 1,934개, 서체 조합 74개, 랜딩 패턴 34개, 차트 25개, 모션 규칙 17개, 디자인 지침 217개, 스택 지침 1,278개가 있다. 아이콘 항목 1,517개 중 1,512개는 실제 Phosphor 글리프이며 각각 여섯 굵기를 제공한다. 나머지 다섯 개는 원본 사용 지침이다. 차트에는 비교용 예시 데이터를 사용한다. 웹사이트의 별도 갤러리 CSV 107행도 모두 기록했다. 공개 데모 39개는 제작자의 화면을 열고, 미구현 68개는 스타일·분류를 열람한다. 데이터에 색상 역할이 있는 41행은 로컬에서 그 값을 확인하고 복사할 수 있다. [공식 사이트](https://www.uupm.cc/) · [데이터 리비전](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/8db36338810d0942567b97ce439affd1619fcf31) |

## 함께 수록한 라이브러리

| 출처 | 수록 범위 |
| --- | --- |
| Base UI | 컴포넌트 37개와 유틸리티 4개. 고정한 문서 소스의 스타일별 예제 259개 중 241개를 배포 페이지에서도 확인했다. 나머지 18개는 상세 선택기에서 저장소 예제로 표시한다. CSP Provider는 소스 문서로 연결한다. [공식 문서](https://base-ui.com/react/components) |
| Radix Primitives · Radix Themes | Primitives의 컴포넌트 30개와 유틸리티 5개를 수록했다. 대표 예제 30종을 CSS Modules·CSS·Tailwind로 실행하며 참고 스니펫 118개를 볼 수 있다. 이 중 Slider의 범위·간격·세로 방향·폼 입력을 다루는 예제 5개는 원본 JSX와 함께 실행용 사본도 제공한다. Themes는 레이아웃·타이포그래피·컴포넌트·유틸리티와 ThemePanel을 포함해 57개 항목이다. 공식 라이브 JSX 319개를 로컬에서 실행한다. [Primitives](https://www.radix-ui.com/primitives/docs/overview/introduction) · [Themes](https://www.radix-ui.com/themes/docs/overview/getting-started) |
| Radix Icons · Radix Colors | 15px 아이콘 318개는 SVG와 React 소스를 제공한다. 색상은 31개 계열의 명암·투명도·sRGB/P3 값과 검정·흰색 알파 계열까지 33개, 배포 패키지의 3,024개 값이다. 변수 이름은 배포 CSS를 따르며 검정·흰색 알파 스케일은 테마 간 공통이다. [Icons](https://www.radix-ui.com/icons) · [Colors](https://www.radix-ui.com/colors) |
| Sonner · Vaul · cmdk · NumberFlow | 각각 API 항목 3개·1개·2개·4개를 유지하면서 구현 선택기를 확장했다. Sonner 홈의 24개 동작과 Vaul의 무료 코드 탭 13개는 로컬에서 실행한다. Vaul의 Dynamic Drawer 시연과 강의는 원본에서 연다. cmdk는 작동하는 명령 메뉴·대화상자와 제작자 쇼케이스 4개가 있다. NumberFlow의 Examples 12개 배치와 별도 Grouping 4개 모두 원본 React·Vue·Svelte 컴포넌트 또는 Vanilla 웹 컴포넌트를 로컬에서 실행한다. useCanAnimate 예제에서는 값을 바꾸고 브라우저가 모션을 허용하는지 확인한다. Vaul 방향 예제에는 원본의 비활성 테스트 버튼을 제외한 실행용 사본과 원본 코드를 함께 둔다. [Sonner](https://sonner.emilkowal.ski/) · [Vaul](https://vaul.emilkowal.ski/) · [cmdk](https://github.com/dip/cmdk) · [NumberFlow](https://number-flow.barvian.me/) |
| Magic UI | 공개 컴포넌트 문서 78개, 보조 레지스트리 항목 1개, 템플릿 문서 9개를 수록했다. 예제 파일 177개를 대조했다. 외부 게시물을 읽는 Tweet Card 예제 3개는 소스와 원본을 제공한다. 무료 템플릿 3개의 원본 저장소와 MIT Portfolio의 Next.js 소스를 연결했다. Pro 템플릿은 공식 문서에서 확인한다. Pro 섹션 98개는 출처와 공식 라이브 데모를 연결한다. 독립 실행본이 있는 카드 10종은 목록에서도 움직임을 보여 주며, 나머지 88종은 저장한 공식 미리보기 이미지를 표시한다. 상세의 Load live demo에서 원본을 직접 조작할 수 있고, Animated Feature Card 10종에는 호버·터치·키보드로 작동하는 독립 HTML 예제와 소스를 수록했다. 카드 2와 3의 원본 호버 영상도 Sources에서 오프라인으로 열 수 있다. 구현 코드는 제작자의 유료 문서에서 제공한다. [공식 문서](https://magicui.design/docs) |
| BeautifulUI · RareUI | 원래 링크의 BeautifulUI 갤러리 21개와 기반 항목 7개를 수록했다. 갤러리 20개를 로컬에서 실행하며, 별도 상용 아이콘을 사용하는 Sidebar Nav는 소스와 원본을 제공한다. RareUI는 ShitUI로 이름이 바뀌었다. 공개 문서 19종과 Liquid Wave Lazy 변형까지 제작자의 MIT 저장소에서 로컬 데모를 구성했다. [BeautifulUI](https://www.beautifului.dev/) · [ShitUI](https://shitui.in/) · [이용 조건](https://shitui.in/terms) |
| Aceternity UI | 무료 컴포넌트 갤러리 114개, 유료 블록 분류 23개와 블록 184개, 템플릿 17개, 훅 1개에 별도 Pages 5개와 Interactions 19개를 연결했다. 공개 설치 색인은 HTTP 200으로 응답했고 322행의 유형과 이름을 대조했다. 이름은 321개로 같은 이름이 두 유형에 등장한다. 개별 파일의 접근과 재배포 조건은 각 원본을 따른다. 설치 ID와 갤러리 주소가 다른 블록 11개를 각각 한 항목으로 연결했다. 아카이브가 제작한 예제는 오프라인에서 열리며, 점 배경은 간격과 마스크를 바꾸고 CSS를 복사할 수 있다. 원근 격자, 사선, 교차점이 있는 격자에도 아카이브가 작성한 CSS와 조작 가능한 예제가 있다. 이 블록들의 공식 설명과 미리보기는 공개돼 있고 원본 코드는 All-Access로 제공된다. 무료 컴포넌트인 3D Animated Pin은 원근 효과를 직접 시험하고 아카이브 HTML을 복사하거나 공식 TSX를 열 수 있다. 예전 문서 URL 12개가 404였고, 현재 갤러리 주소와 레지스트리 전용 항목을 구분했다. [공식 색인](https://ui.aceternity.com/registry/registry.json) · [컴포넌트](https://ui.aceternity.com/components) · [이용 범위](https://ui.aceternity.com/llms-full.txt) |
| Jakub Krehel | 공개 작업·글에 속한 초기 12개 기록에 글 속 세부 예제 59개, 날짜별 노트 2개, Skills 17개와 Outtrue 지침 24개 등을 연결했다. 기존 독립 데모 경로 4개는 같은 글·데모인 경우 한 항목에서 연결한다. 공개 색인 밖의 페이지 총수는 미확정이다. [제작자](https://jakub.kr/) · [공개 색인](https://jakub.kr/llms.txt) |
| Motion | 공식 예제 갤러리와 사이트맵의 551개 ID를 대조했다. React 256개, JavaScript 131개, Vue 164개다. 주제·제목·공식 주소의 패턴 이름이 같은 판본을 318개 패턴으로 묶으며 플랫폼에 따라 다른 접근 조건은 각 판본 옆에 표기한다. 184개는 무료, 350개는 Motion+, 17개는 계정 데모다. 공식 갤러리 영상은 선택 시 온라인으로 재생한다. 무료 184개 상세 페이지에서 코드 블록을 확인했다. 공개 소스 가져오기를 실행한 빌드에서는 43개 공개 원본이 오프라인에서 실행되고, 같은 패턴의 다른 프레임워크 판본 26개도 실행본의 프레임워크를 밝히고 이 원본을 연결한다. 해당 판본 자체의 공개 코드는 별도로 읽고 복사할 수 있다. 7개 판본은 제작자의 별도 MIT 개발 예제를 실행한다. 나머지 475개 판본에는 Form Archive가 작성한 독립 HTML 예제 262개를 연결했다. 미리보기와 다운로드는 같은 HTML을 사용한다. Edit HTML에서 수정본을 실행한 뒤 원본으로 돌아가거나 수정한 파일을 별도로 내려받을 수 있다. [예제 갤러리](https://motion.dev/examples) · [개발 예제 원본](https://github.com/motiondivision/motion/tree/6390e6d2ddde40128258aaa0499587505f008f1e/dev/react/src/examples) · [이용 조건](https://motion.dev/terms) |
| 21st.dev | 주제 19개는 로컬에서 조작할 수 있는 관련 예제와 21st.dev의 해당 카테고리를 함께 제공한다. 공개 디렉터리 4곳도 원본에서 연다. shadcn/ui·Astryx·Magic UI·Aceternity UI는 아카이브의 독립 수집본과 21st.dev의 라이브러리를 서로 연결했다. 21st.dev에도 게시된 Border Beam과 Animated Beam은 제작자의 MIT 라이선스 Magic UI 저장소에서 수록한 코드로 로컬 실행하며 각 게시물로 연결한다. 마켓플레이스의 구조화된 메타데이터와 미리보기를 자동 수집하려면 약관상 서면 허가가 필요하다. 개별 자산 전체는 미수록이다. [디렉터리](https://21st.dev/community/components) · [약관](https://21st.dev/terms) |
| pick-ui-library | 이 스킬에 소개된 라이브러리 20개, 선택 절차 4개, 분기 3개, 흔한 불일치 6개, 제작자 시연 1개를 연결했다. 고정 리비전의 MIT 원문을 함께 제공한다. [스킬 원문](https://github.com/emilkowalski/skills/blob/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/pick-ui-library/SKILL.md) |

## 포트폴리오, 템플릿과 용어집

| 출처 | 수록 범위 |
| --- | --- |
| Griffin Wooldridge | 사례 연구 5개와 콘셉트 사이트 7개, AI for Designers 가이드의 공개 목차 5개를 수록했다. [포트폴리오](https://griffinwooldridge.com/design) · [가이드](https://griffinwooldridge.com/ai-for-designers) |
| Mobbin · Framer | Mobbin의 탐색 입구 6개, UI 요소 분류 15개와 화면·플로우 예시를 제공한다. Accordion Table에는 아카이브가 작성한 펼침 표와 HTML이 있다. 13개 항목에는 해당 동작을 시연하는 라이브러리 예제를 출처와 함께 연결한다. Framer는 마켓플레이스 4개, 템플릿 분류 10개와 세부 분류 40개, 컴포넌트 분류 17개와 상품 예시 2개를 제공한다. 전체 카탈로그는 각 서비스에서 탐색한다. [Mobbin](https://mobbin.com/explore/web) · [Framer](https://www.framer.com/marketplace/) |
| Granola · Anything | Granola의 회의 노트 템플릿과 레시피, Anything의 템플릿과 커뮤니티 작품은 각 서비스에서 살펴볼 수 있다. [노트 템플릿](https://www.granola.ai/updates/upgraded-meeting-note-templates) · [작품 쇼케이스](https://www.createanything.com/showcase) |
| 디자인 가이드와 용어집 | 디자인 가이드의 원본 파일은 고정 리비전으로 연결한다. UI 용어 24개와 모션 용어 24개는 각각 실행 표본과 해당 조작 상태로 연결한다. [출처와 용어](../catalog/sources.json) |

## 자산과 검증

12월 1일 기준, 상세 화면의 파일 선택기로 여는 로컬 자료와 실행 예제를 다음과 같이 대조했다.

| 확인 대상 | 결과 |
| --- | --- |
| 로컬 원문 | 제공처 레코드 8,170개 중 2,835개에 파일 선택기가 있다. 그 밖에 7Ovr 상세 안의 무료 항목 248개도 파일을 제공한다. 두 경로의 선택기가 참조하는 서로 다른 파일 16,845개를 빌드 결과에서 읽었다. 실행용 사본, SVG, CSS, 가이드 문서와 라이선스도 이 수에 포함한다. |
| 오프라인 예제 | 812개 제공처 레코드에 실행 예제가 3,825회 연결된다. 중복을 제외한 3,757개를 Chrome에서 열었다. 소스 전용 예제 121건은 파일로 읽고, 외부 페이지 자체를 보여 주는 2건은 원본 링크와 예제 파일을 제공한다. shadcn Preview와 Preview 02는 세 구현 모두, Preview 03은 Radix 구현을 실행한다. Preview 03의 Base UI와 React Aria 원본에는 자리표시자만 있다. |
| 온라인 원문 | Aceternity 무료 자료 122건의 공식 문서와 레지스트리에서 고유 주소 135개의 소스 응답을 확인했다. 상세에서 **Load source**를 누르면 제작자의 서버에서 파일을 읽는다. Pro 원문은 제작자에게서 열고, 아카이브가 직접 만든 연습 예제는 상세에 그 구분을 표시한다. [공식 레지스트리](https://ui.aceternity.com/registry/registry.json) · [이용 조건](https://ui.aceternity.com/terms) |
| 7Ovr | 무료 블록 243개, 페이지 템플릿 4개, 테마 1개 모두 로컬에서 파일을 읽고 복사할 수 있다. 247개 화면의 실시간 예제는 제작자 사이트에서 열린다. [무료 레지스트리](https://7ovr.com/r/index.json) · [7Ovr 라이선스](https://7ovr.com/license) |

가로 960px와 352px 미리보기에서 예제의 초기 렌더링과 가로 넘침을 검사했다. 고정 폭 표와 대시보드 등 25개와 177개에서 각각 2px를 넘는 가로 스크롤이 생겼다. 상세에는 실제 넘침이 있을 때 스크롤 안내가 나타난다. 개별 조작은 Banner, Carousel, Slider, 예제 전환 등 대표 동작에서 별도로 확인한다.

NumberFlow의 Hero와 Suffix는 제작자 사이트의 반응형 글자 크기와 버튼 배치를 사용한다. 소개 문구는 원문에서 읽을 수 있다. Suffix의 바깥 프레임은 고정되며 Motion 예제의 배지는 원본처럼 값에 맞춰 폭을 바꾼다. 브라우저 모션 지원 여부는 `useCanAnimate` 항목에서 확인한다. Vue와 Svelte 예제는 원본 컴포넌트를 컴파일하고, Vanilla는 원본 Astro의 HTML과 브라우저 스크립트를 실행한다. [NumberFlow 문서](https://number-flow.barvian.me/) · [Vanilla 예제](https://number-flow.barvian.me/vanilla/examples)

Astryx의 Base Typeahead Menu는 짧은 미리보기에서 팝업이 검색 필드를 덮을 수 있다. 아카이브는 이 예제의 프레임에 필요한 높이를 확보한다. 모바일·데스크톱 크기에서 필터 선택과 적용, Escape 후 포커스 복귀를 검사한다. Base UI Form의 오류 메시지와 shadcn/ui Combobox의 제출 토스트도 실제 상세 페이지에서 확인한다. [Astryx 메뉴 원본](https://astryx.atmeta.com/components/BaseTypeahead#example-BaseTypeaheadMenu) · [Base UI Form](https://base-ui.com/react/components/form)

모든 실행 조합을 상세 주소에서 열어 선택한 제공처·모듈·예제가 일치하는지, 프레임에 오류나 크기 0인 콘텐츠만 남는지 검사한다. 이 검사에서 발견한 Radix Themes의 Color 구분선에는 원본처럼 너비가 있는 부모가 필요하다. Reset의 Image는 공식 예제의 사진을 로컬에서 읽는다. [상세 페이지 검사](../tests/preview-routes.mjs) · [Radix Separator](https://www.radix-ui.com/themes/docs/components/separator#color) · [Radix Reset](https://www.radix-ui.com/themes/docs/components/reset#image)

목록 카드의 대표 화면 486개도 비교했다. Backlight는 공식 SVG 예제를 첫 화면으로 사용한다. Terminal, Streaming Text, Typing Animation, Vapor Smoke Text는 글자가 나타나는 시점에 캡처한다. Pixel Image와 Agent Screen은 제작자 저장소에 있는 데모 이미지를 로컬에서 읽는다.

추가 조사한 세 컬렉션은 **Source coverage → Examples on other sites**에서 원본 예제를 연다. Web Awesome의 Split Panel은 일정한 위치에 멈추는 분할 뷰, Scroll-driven Animations의 Scroll Shadows는 스크롤 위치에 연결된 CSS 모션, Ark UI의 Tour는 입력을 기다렸다가 진행하는 안내 흐름을 다룬다. [Web Awesome](https://webawesome.com/docs/components/split-panel/#snapping) · [Scroll Shadows](https://scroll-driven-animations.style/demos/scroll-shadows/css/) · [Ark UI](https://ark-ui.com/docs/components/tour#wait-for-input)

- `npm run audit:indexes`는 공식 공개 색인 8곳을 다시 읽어 로컬 자료와 대조한다. 새 항목과 사라진 항목을 이름 단위로 출력하고, 연결 실패를 별도로 보고한다. shadcn 커뮤니티 디렉터리, Astryx 레지스트리와 Storybook, loading.dev·OKLCH 사이트맵, Aceternity 설치 목록, UI UX Pro Max 웹 갤러리, Motion 예제 사이트맵이 대상이다. [읽기 전용 점검기](../tools/check-collections.py)

- 출처마다 고유 ID, 원본 주소, 버전, 설치 정보, 원본 파일과 예제의 관계를 저장한다. `catalog/providers/`의 레코드가 탐색 단위이고, `vendor/<출처>/files.json`은 파일 경로를 키로 한 원문이다. CSS Modules, RTL, StyleX, 문서의 JSX 표현식 등 실행 어댑터가 필요한 경우에는 원문과 렌더링용 진입점을 각각 보존한다. [제공처별 데이터](../catalog/providers/) · [원본 파일 및 고지](../vendor/)
- 전체 팔레트·로더·문서의 목록은 별도의 원본 색인과 대조한다. shadcn은 단순 개수 외에 각 문서가 참조하는 파일 경로와 내보낸 심볼의 순서도 확인한다. Astryx는 레지스트리의 모든 ID가 항목 또는 예제에 연결되는지 검사한다. [고정 원본 색인](../catalog/upstream-index.json) · [구조 검사](../tests/catalog.test.mjs)
- Chrome 검사는 네트워크를 끄고 모든 고유 실행 예제를 마운트한 뒤 대표 조작, 다운로드, 화면 너비를 확인한다. 렌더링 검사는 각 예제의 모든 상호작용을 검증하는 범위까지 확장되지 않는다. Storybook 원본과 외부 문서를 여는 데에는 인터넷이 필요하다. 온라인 이미지 중 보존한 파일은 출처 URL과 연결하고, 포함하지 않은 원격 이미지는 로컬 대체 이미지와 안내로 표시한다. [브라우저 검사](../tests/collection-browser.mjs) · [미디어 출처](../vendor/media/index.json)
- 같은 스냅샷을 빌드할 때는 로컬 연구용 체크아웃이나 수집 파일이 필요하지 않다. 새 리비전을 반영할 때는 공식 색인, 실제 문서·레지스트리, 필요한 소스와 라이선스를 같은 리비전으로 준비해 제공처별 변환기에 넘긴다. 출처가 숨긴 항목과 개명·폐기된 경로는 원본 기록에 남긴다. [변환기](../tools/importers/) · [빌드 방법](../README.md)
