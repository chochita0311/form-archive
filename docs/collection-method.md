# 컬렉션 설계와 등록 방법

Form Archive에서 보존하는 단위는 **다른 프로젝트에서 다시 선택해 쓸 수 있는 디자인 요소**다. 한 표본은 “언제 쓰는가”, “어떤 부분을 바꿀 수 있는가”, “행동하면 무엇이 달라지는가”, “어떤 파일이나 값을 가져가는가”에 답한다. 발견한 링크는 출처 노트에 먼저 넣을 수 있다.

## 왜 별도 저장소인가

이 저장소는 디자인 요소의 코드, 상태, 공개 출처와 브라우저 미리보기를 함께 관리한다. 표본과 React 의존성은 이를 가져가는 프로젝트의 디자인 규칙과 독립적으로 갱신한다.

`brand-direction`에서 후보를 비교할 때 표본 ID와 CSS 값을 가져가고, 제품에 적용한 뒤 `ui-atlas`로 실제 화면의 상태를 관찰할 수 있다. 기존 화면의 수정안을 고르는 단계에는 `design-deslop`을 연결할 수 있다. 제품의 브랜드 선택과 도입 승인은 해당 제품에 속한다.

공식 자료는 출처의 전체 색인을 먼저 수집하고 구현과 예제를 항목에 연결한다. 아래 직접 작성하는 표본의 기준은 실험실에 적용된다. [공식 자료 수록 범위](coverage.md)

## 화면의 기준

이 라이브러리를 다시 여는 사람은 조합을 눈으로 고르거나, 이름을 아는 요소를 바로 찾는다. 첫 화면에 실제 색면과 작동하는 컴포넌트를 놓고, 모든 요소를 분야별 이름 목록으로도 열 수 있게 했다. 영문 이름은 원본 문서와 코드를 찾을 때 함께 쓴다. 흰 작업면, 흐린 회색 구분선, 짙은 본문 위에서 미리보기의 색이 가장 먼저 들어오게 한다. 현재 위치와 링크에는 녹색을, 키보드 포커스 윤곽에는 파랑을 쓴다. 영문은 로컬 DM Sans, 한글은 기기의 한글 산세리프를 사용한다.

| 직접 본 화면 | 이 저장소에서 맡긴 역할 |
| --- | --- |
| OKLCH는 홈에서 팔레트 목록으로 연결하고, 목록에서 같은 너비의 색면·이름·색 개수를 비교한 뒤 상세에서 값을 복사하게 한다. [홈](https://oklch.fyi/) · [팔레트](https://oklch.fyi/color-palettes) | 홈과 전용 목록에 실제 색상 단계를 표시한다. 개별 색은 색면에서, 한 조합의 동작과 변수 전체는 이름을 열어 확인한다. |
| Astryx의 홈은 조합 예시에서 라이브러리로 연결한다. 목록에서는 용도별 실물 예시와 왼쪽 검색을, 버튼 상세에서는 동작과 속성을 나란히 볼 수 있다. [목록](https://astryx.atmeta.com/components) · [Button](https://astryx.atmeta.com/components/Button) | 분야별 선반에는 독립 예제 자체를 넣는다. 상세에서 버튼 강조 방식 등을 바꾸고, 구성 항목을 누르면 예제에서 해당 부분이 표시된다. |
| shadcn/ui의 컴포넌트 문서는 이름 목록에서 상세의 예제·코드·도입 방법으로 바로 이어진다. 좁은 화면에서는 메뉴가 접힌다. [목록](https://ui.shadcn.com/docs/components) · [Dialog](https://ui.shadcn.com/docs/components/base/dialog) | 미리보기와 이름 목록을 전환하고, 모바일 메뉴에서도 같은 분야와 보관함에 접근한다. |
| UI UX Pro Max의 공식 사이트와 저장소는 서로 연결된다. 공개 사이트가 제시하는 수치와 로컬 색상 파일의 대상·수량은 다르다. [공식 사이트](https://www.uupm.cc/) · [데이터](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/8db36338810d0942567b97ce439affd1619fcf31/src/ui-ux-pro-max/data/colors.csv) | 고정한 CSV의 제품 용도 194개와 각 16개 역할을 사용한다. 검색용 한국어 이름을 별도로 관리하고, 반투명 RGBA 테두리를 포함해 원값과 MIT 고지를 독립 예제까지 전달한다. 이징 예제의 180ms와 320ms는 같은 리비전의 약한 호버·짧은 등장 시간 범위에서 골랐다. [모션 데이터](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/8db36338810d0942567b97ce439affd1619fcf31/src/ui-ux-pro-max/data/motion.csv) |

초기 화면과 이름 중심 색인, 분야별 미리보기를 같은 화면 크기로 비교했다. 여러 팔레트를 고르는 과업에는 색면이, 정해진 버튼을 다시 여는 과업에는 이름 색인이 직접적인 단서였다. 기본 보기는 전자를 우선한다. 실제 방문자의 탐색 시간과 선호는 이번 브라우저 점검으로 측정하지 않았다.

## 자료를 대조해 정한 기준

| 관찰한 근거 | 이 컬렉션에 적용한 결정 |
| --- | --- |
| shadcn 레지스트리는 배포할 파일, 패키지 의존성, 다른 레지스트리 항목을 따로 기록한다. 같은 Toast라도 shadcn의 Base 문서는 액션 속성을 제공하고 Radix판 문서는 Sonner로 안내한다. Radix Primitives 자체에도 Toast가 있다. [레지스트리 형식](https://ui.shadcn.com/docs/registry/registry-item-json) · [Base판](https://ui.shadcn.com/docs/components/base/toast) · [Radix판](https://ui.shadcn.com/docs/components/radix/toast) · [Radix Primitives](https://www.radix-ui.com/primitives/docs/components/toast) | 용도와 이름으로 찾되 도입할 때는 실제 패키지와 버전을 표시한다. 정본 HTML과 JSX로부터 미리보기와 가져갈 파일을 함께 생성한다. |
| Sonner의 액션은 콜백을 실행한다. Astryx 변경 기록에는 패키지와 복사한 코드가 같은 토스트 ID를 사용해 다른 알림까지 닫힌 사례가 있다. [Sonner 액션](https://sonner.emilkowal.ski/toast#action) · [Astryx 변경 기록의 #11092·#11161](https://astryx.atmeta.com/changelog) | 토스트에서 확인할 핵심은 상태 소유권이다. 예제는 노트가 보관됐는지를 페이지가 소유하고, 토스트와 복원 버튼이 같은 함수를 호출한다. 단일 창에서의 성공만으로 실제 앱의 여러 알림 큐가 호환된다고 단정할 수 없다. |
| Bouncing Dots에는 크기, 색, 주기, 일시정지와 코드가 있다. NumberFlow는 값이 바뀔 때 숫자 자릿수를 전환한다. 둘 다 움직이지만 입력과 성공 조건이 다르다. [loading.dev](https://loading.dev/spinners/bouncing-dots) · [NumberFlow](https://number-flow.barvian.me/) | 로딩, 값 변화, 장면 간 연속성처럼 동작의 목적을 태그에 남긴다. 로컬 Count-up은 0에서 목표까지 세는 별도 구현이다. 선택·재생·중단이나 정지 상태를 실제 표본에서 시험한다. |
| OKLCH.fyi는 색이 sRGB·Display P3에 포함되는지 비교한다. WCAG의 텍스트 대비는 전경과 배경 두 색의 상대 휘도로 계산한다. DTCG는 여러 도구 사이의 토큰 교환 형식을 정의한다. [색역 도구](https://oklch.fyi/gamut) · [텍스트 대비](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/format/) | 색역 검사는 한 색의 좌표, 대비 검사는 두 색의 관계, 팔레트는 색의 묶음으로 모델링했다. 지금 가져가는 값은 CSS 사용자 정의 속성이다. 물리 디스플레이의 측정이나 DTCG 파일 호환성 판정은 수행하지 않는다. |
| WAI-ARIA APG에서 모달은 열릴 때 내부로 포커스를 이동하고, Tab을 안에서 순환시키며, 통상 닫힌 뒤에는 호출한 요소로 돌아온다. [모달 키보드 규칙](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/#keyboardinteraction) | Radix Dialog가 책임지는 동작을 실제 패키지에 맡겼다. 중앙 모달과 오른쪽 드로어의 배치를 같은 표본에서 바꾼다. 드래그·스냅이 필요한 시트는 Vaul의 별도 도입 조건으로 기록한다. |
| Jakub Krehel의 사이트가 loading.dev와 OKLCH.fyi 양쪽으로 연결된다. Griffin의 목록에서 만나는 라이브러리, 갤러리, 도구도 자산을 제공하는 방식이 서로 다르다. [Jakub의 프로젝트](https://jakub.kr/) · [Griffin의 공개 가이드 소개](https://griffinwooldridge.com/ai-for-designers) | 출처 수와 독립 근거 수를 구분한다. 갤러리는 발견 경로, 규격은 판정 근거, 라이브러리는 도입 후보로 기록한다. |

### 표본에 활용한 자료

| 원본 | 파일 또는 주제 | 반영한 내용 |
| --- | --- | --- |
| Astryx | `packages/core/src/Button/Button.tsx`와 Button 스토리 경로 | 버튼의 동작, 토큰, 로딩·포커스 상태를 각각 설명한다. |
| Awwwards MCP | `src/motion-manifest.ts` | 측정한 트리거·기간과 관찰자의 추정을 구분한다. 이 저장소의 데모 시간은 직접 정한 값이다. |
| Awesome DESIGN.md | `design-md/vercel/DESIGN.md` | 제3자의 브랜드 해석에는 해석 주체를 남긴다. 색 값을 제품 고유의 역할로 채택하는 결정은 소비하는 쪽에서 한다. |
| Impeccable | `skill/reference/animate.md` | 모션의 쓰임, 지속 시간, 모션 감소 시 의미가 남는지를 검토한다. |
| Taste Skill | `skills/taste-skill/assets/motion/meta.json` | 시각 예제에는 스타일·스크립트 의존성과 동작 훅이 있다. 실제 필요한 요소를 코드와 함께 보여 준다. |
| UI 용어집 | 레이아웃, 컴포넌트, 효과 | 레이아웃 7개, 컴포넌트 9개, 효과 8개를 해당 표본으로 연결한다. |
| 모션 용어집 | 기본 모션, 글자와 그림, 화면과 포인터 | 세 주제의 용어를 각각 8개씩 수록한다. 같은 표본에 모드가 여러 개 있으면 해당 모드로 연결한다. |

공개 저장소에서 가져온 자료는 Git 리비전과 대표 파일의 지문으로 판본을 확인한다. 용어집에서는 각 용어가 동작하는 표본을 직접 열 수 있다. Sonner, Radix Dialog, cmdk 표본은 잠금 파일에 고정한 패키지를 실행한다. [출처 기록](../catalog/sources.json) · [의존성 잠금 파일](../package-lock.json)

## 표본 경계 정하기

- **한 자산에 묶기.** 입력·구성·결과와 도입할 코드가 같고 설정값만 다르면 모드로 둔다. Fade·Slide·Scale은 같은 도형, 시간, 지연, 재생 제어를 공유한다.
- **별도 자산으로 두기.** 결과가 같아 보여도 책임이나 검증 방법이 달라지면 나눈다. 무한 로더는 대기를 알리고, 스켈레톤은 도착할 콘텐츠의 자리를 유지하고 빈 결과·오류로 전환한다.
- **조합 보존하기.** 알림 표면, Undo 버튼, 호출자 상태와 복구 경로처럼 함께 있어야 의도가 성립하는 부분은 한 표본에 둔다. 다른 좋은 구현을 비교하려면 새 ID를 만들고 서로 연결한다.
- **라이브러리 선택하기.** 이미 설치된 스택과 필요한 행동을 먼저 본다. 포커스, 키보드 탐색, 제스처 등 구현 비용이 큰 동작에는 원본 프리미티브나 전문 라이브러리를 검토한다. 배율·색·곡선을 실험하는 표본은 웹 플랫폼만으로도 값을 독립적으로 재사용할 수 있다. [Emil Kowalski의 선택 가이드](https://github.com/emilkowalski/skills/blob/main/skills/pick-ui-library/SKILL.md)

## 새 자료 하나 등록하기

1. **원본을 찾는다.** `catalog/sources.json`에 안정적인 ID, 이름, 유형과 제공하는 내용을 적는다. 공개 원본은 공식 URL과 확인일을, 저장소 파일은 고정 리비전과 저장소 기준 상대 경로를 기록한다. 용어집에는 저자와 용어별 실행 예제를 연결한다. 외부 구현을 포함할 때는 해당 파일·패키지의 라이선스와 고지를 확인한다.
2. **하나의 행동을 고른다.** “저장을 알린다”처럼 사용자 과업을 적고, 트리거와 결과, 필요한 중간 상태, 취소·복구·재실행을 정한다. 색이나 간격은 조절 축, 단위, 예상 출력이 이 역할을 한다.
3. **작동하는 최소 예제를 만든다.** `specimens/<id>.html`에 예제를 넣고 의미 있는 부분에 `data-part`를 붙인다. 작은 예시는 [눌림 버튼](../specimens/press-button.html)이다. CSS를 내보내려면 현재 값을 `[data-export]`의 텍스트에 쓴다. React 예제는 같은 이름의 JSX에서 기본 컴포넌트를 내보내고 HTML에 `#root`와 스타일을 둔다. [React 예제](../specimens/undo-toast.jsx)
4. **같은 ID를 분야 JSON에 등록한다.** 영문·한글 이름, 한 문장 용도, `parts`의 키·이름·역할, 상태, 확인 조건, 도입법, 검색어, 출처 ID 및 관련 표본 ID를 적는다. 패키지를 실행하면 `packages`에 직접 의존성을 기록한다. 새 표본은 분야 목록에서 자동 발견된다. 영상의 특정 선택지를 가리키려면 실제 select에 `data-preset`을 붙이고 용어 대응의 세 번째 값에 해당 option 값을 넣는다. [컴포넌트 레코드](../catalog/components.json)
5. **원래 자리와 독립 파일에서 확인한다.** 브라우저 검사에 대표 상호작용을 추가하고 검증을 실행한다. 다운로드한 HTML을 다른 폴더에서 열어 같은 동작을 재현한다. 모션, 키보드, 반응형 등 그 요소가 의존하는 조건을 함께 확인한다. 최종 제품에 넣을 때는 글꼴·레이아웃·상태 소유자와 실제 API 연결을 다시 점검한다.

홈의 실물 미리보기, 출처 목록, 전체 항목에서 공식 색인과 실험실 표본으로 들어간다. 표본은 개별 파일로 실행한다. 상세 화면에 들어갈 때 해당 표본의 복사용 소스를 읽는다. 색이나 간격만 필요할 때는 CSS 값만 가져간다. 앱의 동작까지 필요하면 JSX나 독립 HTML을 가져간다.

## 선택의 한계와 재검토 조건

링크 모음은 유지 비용이 낮아 새 자료의 입구로 적합하다. 동작을 비교하거나 원본 사이트 없이 재현하려면 실행 자산이 필요하다. 반대로 모든 자료를 패키지로 만들면 특정 프레임워크와 릴리스 호환성을 계속 관리해야 한다. 이 때문에 이 저장소는 출처 기록과 실행 표본을 모두 유지한다. 같은 구현을 여러 실제 제품이 반복해서 가져가고 수정 사항을 함께 배포해야 할 때 패키지나 shadcn 레지스트리 배포를 다시 검토한다.

별도의 공개 자료 조사에서는 같은 Undo 요구를 Sonner·Base UI·Radix·shadcn·Astryx로 해결할 때 필요한 호스트와 코드가 다름을 확인했다. 실제 가져가기도 두 방식으로 시험했다. 다운로드한 HTML을 다른 폴더에서 열고 두 프레임에 삽입해 각 노트가 독립적으로 움직이는지 확인했다. 별도 React 페이지에는 JSX에서 가져온 노트 두 개와 Toaster 하나를 두었다. 두 알림을 띄운 뒤 하나를 취소했을 때 해당 노트만 복원됐다. 이 검사는 잠금 파일의 패키지 조합과 로컬 Chrome에 해당한다. [재현 가능한 브라우저 검사](../tests/browser.mjs)

요소를 수집하는 비용에 비해 실제 선택 시간이 얼마나 줄어드는지는 사용자 관찰이 필요하다. 낯선 표본을 골라 실제 프로젝트에 적용하면서 찾는 시간, 다시 연 원본 문서, 빠진 의존성을 기록하면 링크 모음만 사용한 경우와 비교할 수 있다.

## 역할별 팔레트 갱신

[원본 기록](../catalog/sources.json)의 리비전과 파일 지문이 가리키는 체크아웃에서 다음 명령으로 [팔레트 데이터](../catalog/palettes.json)를 재생성한다. 다른 리비전을 채택할 때는 변경된 역할·값과 라이선스를 살펴보고 원본 기록 및 새 제품의 [한국어 이름](../catalog/palette-names.json)을 함께 갱신한다.

```sh
python3 tools/import-palettes.py /path/to/ui-ux-pro-max-skill
npm run build
```

빌드된 웹과 독립 HTML은 이 체크아웃 없이도 열린다. Form Archive의 자체 조합은 [컬러 팬](../specimens/swatch-fan.html)의 `palette-editions`를 홈과 상세가 함께 쓴다.
