# 위시타운 · Wish Town

85개 국내 도시의 랜드마크에 소원 자물쇠를 걸고 1년 동안 간직하는 iOS·Android 앱입니다. 소원과 포인트는 현재 기기에 저장되며 캐릭터를 만들면 바로 플레이할 수 있습니다.

```sh
# Node.js 22.13 이상
npm ci
npm run typecheck
npm run web
```

모바일에서는 Expo SDK 58 개발 빌드를 사용합니다. 로컬 도구 체인을 갖췄다면 `npm run ios` 또는 `npm run android`로 실행합니다. EAS 개발 빌드를 설치했다면 `npm start -- --dev-client`로 Metro에 연결합니다.

## 1. 폴더와 패키지

```text
app/
├── (tabs)/              소원 전당, 내 일기, 소원 여권
├── landmark/[code].tsx  랜드마크의 월드 공간
├── wish/[id].tsx        딥링크, 소원 상세, 지지, 공유, 신고 및 차단
├── create.tsx           소원 작성과 수정
├── settings.tsx         언어, 로컬 알림, 기기 기록 삭제
├── legal.tsx            약관, 개인정보처리방침, 사업자 정보
src/
├── art.tsx              랜드마크 선화, 자물쇠, 스탬프 SVG
├── theme.ts             디자인 토큰
├── strings.ts          한국어 UI 문자열
├── cities.json         대한민국 도시별 랜드마크
├── constants/legal.ts          사업자 정보, 고객 문의, 약관 링크 설정
├── repository.ts        기기 내 소원 및 포인트 저장소
├── session.ts           로컬 설정과 포인트 데이터 초기화
├── notifications.ts     매월 로컬 리마인더
└── shareCard.tsx         9:16 / 1:1 공유 이미지
locales/                 ko, en, ja, vi, th, zh-TW, fr, it
supabase/
├── migrations/          PostgreSQL 스키마, 정책, 국내 도시·랜드마크 초기 데이터
└── functions/           account, notify
assets/                  iOS 및 Android 아이콘
app.json                 Expo 앱 권한, 플러그인 및 앱 스킴
app.config.js            앱 링크 도메인과 EAS 프로젝트 설정
eas.json                 개발, 프리뷰, 프로덕션 빌드 프로필
```

Expo Router, React Native, TypeScript Strict, TanStack Query, Zustand, Reanimated, React Native SVG, Expo Haptics, Expo Linking, Expo Notifications, React Native View Shot, Expo Sharing, Expo MediaLibrary 및 React Native WebView를 사용합니다. 의존성 범위는 `package.json`에, 재현 가능한 설치 버전은 `package-lock.json`에 기록했습니다.

## 3. 디자인 토큰과 한국어 UI

`src/theme.ts`에 한지색·인주색·황동색과 타이포그래피 토큰을 관리합니다. `locales/ko.json`에 한국어 UI 문구를 두고 `src/strings.ts`에서 키를 검증합니다. 기기 언어와 관계없이 한국어 UI를 사용합니다.

## 4. SVG

`src/art.tsx`에는 랜드마크 유형별 선화와 자물쇠 참가 있습니다. 채널·작성 위저드·여권·공유 카드에서 같은 SVG를 사용합니다.

## 5. 주요 흐름

- 홈에서 로그인 없이 국내 85개 도시의 장소를 열 수 있습니다. 캐릭터를 만든 뒤 소원상자에 도착해 작성을 선택하면 소원 작성 화면이 열립니다.
- 공개 채널의 소원 카드와 각 응원 메시지에서 신고·차단 메뉴를 열 수 있습니다. 1P로 열람한 소원은 소원 앞에서 의식을 마친 뒤 지지할 수 있습니다. 등록한 지지는 취소할 수 있습니다.
- 내 일기에서 점검 메모, 성취 표시, 수정 및 삭제를 사용할 수 있습니다. 네이티브 앱에서 이미지 저장과 OS 공유 시트를 제공하며, 설치된 앱에 따라 Instagram·카카오톡 등의 대상으로 공유할 수 있습니다. 비공개 소원의 제목은 공유 이미지에서 기본으로 숨깁니다.
- 설정 → 개인정보처리방침 / 이용약관 / 사업자 정보는 동일한 `src/constants/legal.ts`의 사업자 표시를 사용합니다. 고객 문의는 `EXPO_PUBLIC_SUPPORT_EMAIL`, `EXPO_PUBLIC_SUPPORT_PHONE`, `EXPO_PUBLIC_SUPPORT_URL`로 설정합니다. 약관과 방침은 `EXPO_PUBLIC_TERMS_URL`과 `EXPO_PUBLIC_PRIVACY_URL`의 운영자 승인 문서를 표시합니다.

## 6. 출시 체크리스트

### 인증, 딥링크, 푸시

- [ ] 실제 Apple·Google 개발자 계정으로 번들 ID / 패키지 ID를 확정합니다. 현재 값은 `com.wishlock.diary`입니다. 앱스토어 현지화 이름으로 한국어 **위시타운**, 기본 영어 **Wish Town**를 등록합니다.
- [ ] `EXPO_PUBLIC_SHARE_ORIGIN=https://<domain>`을 설정하고 웹 export를 배포합니다. SPA 경로를 index.html로 반환하고 `/.well-known/apple-app-site-association`에 Team ID와 iOS App ID를, `/.well-known/assetlinks.json`에 Android 패키지와 Play App Signing SHA-256 지문을 등록합니다. 링크가 설치된 앱과 웹에서 모두 열리는지 확인합니다. [Expo 앱 링크 가이드](https://docs.expo.dev/linking/overview/)
- [ ] EAS 프로젝트 ID, APNs 및 FCM v1 자격 증명을 설정하고, Android 빌드 환경의 `GOOGLE_SERVICES_JSON`에 Firebase Android 클라이언트 설정 파일 경로를 지정합니다. iOS와 Android 실기기에서 첫 달 1일 오전 9시 리마인더의 OS 동작, 원격 응원 알림 및 알림의 소원 상세 이동을 확인합니다. 푸시는 기기별 수신 테스트가 필요합니다. 현재 계정마다 가장 최근에 등록한 기기 토큰 하나를 저장합니다. [Expo Push Notifications](https://docs.expo.dev/push-notifications/push-notifications-setup/)

### 운영 및 심사

- [ ] 운영자 승인 개인정보처리방침과 약관을 HTTPS에 게시하고 고객 문의 이메일·연락처를 입력합니다. 약관에 금지 UGC와 운영 정책을 명시하고, 설정에서 약관 링크를 확인합니다.
- [ ] 신고를 처리할 운영 담당자와 문의 응답 경로를 마련합니다. 운영자 계정으로 `reports.status='pending'`과 캐릭터 이름에 대한 `world_reports.status='pending'`을 확인하고, 숨김 조치 시 대상 `wishes` 또는 `wish_cheers`의 `moderated_at`을 설정한 뒤 신고 상태를 갱신합니다. 서비스 역할 키는 운영 서버에서만 사용합니다. [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [ ] App Privacy와 Google Play Data safety에 실제 수집·공유·보관·삭제 정책을 반영합니다. 연령 등급, 앱 내 UGC와 차단·신고 경로, 심사 연락처, 심사 접근 방법 및 실제 단말 스크린샷을 각 콘솔에 등록합니다.
- [ ] Xcode 26 및 iOS 26 SDK 이상과 Android target API 36 이상을 사용하는 EAS 이미지를 확인합니다. EAS production 환경에 앱 링크 도메인, 약관·방침 URL, 프로젝트 ID를 등록한 후 `eas build --profile production --platform all`로 서명된 빌드를 생성합니다. TestFlight와 Google Play 내부 테스트에서 기기 기록 삭제, 공유 이미지 저장, 링크 열기, 푸시를 실기기로 검증한 뒤 제출합니다. [Apple SDK 요구 사항](https://developer.apple.com/news/upcoming-requirements/?id=04282026a) · [Google Play 대상 API 요구 사항](https://support.google.com/googleplay/android-developer/answer/11926878)

## 월드와 소원 빌기

1. **공간**은 `src/World.tsx`가 담당합니다. 앱을 열면 캐릭터를 만든 뒤 남산 서울타워에 들어갑니다. 가나다순 도시 목록에서 국내 대표 장소로 이동할 수 있습니다. 3D 지면을 탭하거나 조이스틱을 밀어 8방향으로 걷고 발자국과 방향 버튼을 따라 소원상자 또는 내 소원으로 이동합니다. 웹에서는 같은 지역에 접속한 동행의 위치가 갱신됩니다.
2. **이름과 공간 좌표**는 `src/worldModel.ts`에서 관리합니다. 음식과 동물 조합은 6글자 이내이며 사용자 입력에도 같은 한도를 적용합니다. 소원상자에 도착한 다음 소원 작성을 누르면 같은 장소의 작성 화면이 열립니다.
3. **소원 빌기**는 `src/usePrayer.ts`가 담당합니다. 전당에서 최근 소원으로 길을 찾거나, 내 소원의 상세에서 그 소원 위치로 이동할 수 있습니다. 각 단계의 시간을 채우면 1P가 적립되고 그 소원의 단계가 올라갑니다. 단계별 시간은 8·16·24초입니다. 도중에 이동하거나 취소하거나 화면을 벗어나면 완료되지 않습니다. **완주 횟수는 기기당 하루 3회이며, 한국 시간 자정에 초기화됩니다.**
4. **포인트**는 기기에 저장합니다. 처음 10P로 시작하며, 새 소원은 10P를 사용합니다. 미니게임 점수와 소원 빌기 보상이 같은 잔액에 적립됩니다.
5. **지지와 종이색**은 지지 수와 기도 단계에 따라 종이색이 따뜻해지고, 3단계를 완료하면 풍선이 떠오르고 폭죽과 함께 성취 문구가 표시됩니다. 지지는 한 계정당 한 표이며 취소할 수 있습니다. 종이색은 월드 오브제와 상세 화면에서 부드럽게 전환되고 공유 이미지에도 반영됩니다.

월드는 3인칭 시점으로 진행됩니다. 바닥을 탭하거나 조이스틱으로 걷고, 웹에서는 방향키와 WASD도 사용할 수 있습니다. 원형 캐릭터 얼굴 버튼을 눌러 카메라 거리를 세 단계로 바꿉니다. 소원 빌기를 시작하면 캐릭터의 얼굴과 모은 앞발을 가까이에서 볼 수 있습니다. 남산타워에는 운동기구, 벤치, 낙엽이 떨어지는 나무, 크리스마스트리와 카페가 있습니다. 효과음은 월드 메뉴에서 켜고 끌 수 있습니다. Three.js 장면은 웹에서 WebGL을, iOS·Android 개발 빌드에서 Expo GL을 사용합니다. 기존 모바일 개발 빌드에는 네이티브 Expo GL 모듈을 포함하도록 다시 빌드해야 합니다.

월드 배경음악은 Birthdayparty1231212가 Suno로 제작한 [Tiny Toy Box](https://suno.com/s/eOBYABrRe4hA2mNU)입니다. 앱 설정에서 크레딧과 원본 링크를 볼 수 있습니다. 스토어에서 상업적으로 배포하기 전에 트랙의 상업 이용 권한을 확인합니다. 한글 UI는 SIL Open Font License 1.1로 배포되는 주아(Jua)를 사용하며, 앱 설정에서 라이선스 전문을 확인할 수 있습니다.

웹 데모에서 친구와 같은 방의 캐릭터를 보려면 브라우저 빌드 전에 `EXPO_PUBLIC_DEMO_PRESENCE=1`을 설정합니다. 예를 들어 `EXPO_PUBLIC_DEMO_PRESENCE=1 npx expo export --platform web` 실행 후 `node scripts/serve-demo.cjs dist 8112`로 서버를 시작할 수 있습니다. 이 서버는 같은 URL로 접속한 방문자의 캐릭터 이름, 외형, 위치를 방 단위로 메모리에서 공유합니다. 소원과 포인트는 데모에서 각 브라우저에 저장됩니다.

국내 도시 전환은 `20261127020000_korean_cities.sql`을, 지지와 소원 단계별 시간 확정은 `20261127030000_wish_stages.sql`을 적용합니다. 기존 해외 채널에 걸었던 소원의 본문과 기록을 보존하면서 위치를 서울로 이동합니다. 지지 의식은 대상 소원의 다음 단계와 같은 시간을 쓰며, 지지자가 시간을 채우면 지지 한 표가 추가됩니다.

도시 범위는 일반시 75곳, 특별시·광역시·특별자치시 8곳, 제주 행정시 2곳입니다. [행정안전부 지방자치단체 행정구역 현황](https://www.mois.go.kr/frt/bbs/type001/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000055&nttId=128138)

도시 목록에는 볼 수 있는 현재 공개 소원 수와 그중 3단계를 완료한 소원 수가 표시됩니다. 운영 Supabase에는 `20261128040000_wish_balloons.sql`까지 순서대로 적용합니다.

소원 작성·수정의 마지막에는 ‘어디에 놓을까요?’가 표시됩니다. 초점이 맞춰진 3D 맵에서 놓을 위치를 탭하고 확인합니다. 위치는 소원과 함께 저장되며, 이전 소원에는 기존 위치 안내를 계속 사용할 수 있습니다. 운영 Supabase는 `20261127050000_wish_placement.sql`을 적용합니다.
