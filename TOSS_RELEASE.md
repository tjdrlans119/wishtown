# WishLock 앱인토스 배포

기존 Expo 웹 화면을 앱인토스 WebView SDK 3.x 번들로 패키징한다. 콘솔 등록 이름은 ‘위시타운’로, 앱 ID는 `wishlock`을 가정한다. 콘솔에서 다른 ID를 등록하면 빌드와 서버 허용 목록에 해당 ID를 사용한다.

## 번들 생성

```sh
WISHLOCK_TOSS_APP_NAME=wishlock \
EXPO_PUBLIC_COMMUNITY_ORIGIN=https://api.example.com \
EXPO_PUBLIC_SHARE_ORIGIN=https://play.example.com \
npm run build:toss
```

두 URL을 실제 운영 주소로 바꾼다. 운영 API 프로세스에는 `WISHLOCK_MINIAPP_ORIGINS=https://wishlock.apps.tossmini.com,https://wishlock.private-apps.tossmini.com`을 지정한다. 관리자 포트는 외부에 공개하지 않는다. 약관, 개인정보처리방침, 지원 링크는 `.env.example`에 있는 환경 변수로 설정한다.

## 콘솔 등록과 검수

1. 앱인토스 콘솔에 게임으로 등록하고 표시 이름, 소개, 아이콘과 지원 정보를 입력한다.
2. 생성된 `wishlock.ait`를 콘솔에 올린다. 콘솔이 발급한 QR로 iOS 및 Android 토스 앱에서 이동, 3D 렌더링, 저장과 재실행, 효과음, 공용 월드 및 미니게임을 실기기에서 확인한다.
3. 운영용 HTTPS API와 문의 경로를 확인하고 공개 화면 신고가 운영실로 전달되는지 점검한다. 현재 사용자 신고는 기기에만 저장된다. 등급 관련 제출 항목은 콘솔에서 게임 유형에 맞는 안내를 확인한다.
4. 실기기 테스트를 완료하고 검토를 요청한다. 승인 후 공개 주소를 확인한다.

테스트 번들에 사용한 Cloudflare 주소는 임시 API다. 출시용 번들은 고정 HTTPS 주소로 다시 빌드한다.

[앱인토스 콘솔](https://apps-in-toss.toss.im/) · [토스 앱 테스트](https://developers-apps-in-toss.toss.im/guide/operation/toss) · [게임 출시 가이드](https://developers-apps-in-toss.toss.im/checklist/app-game)

## 소개 문구

작은 동행을 만들고 국내 랜드마크를 산책해 보세요. 마음에 드는 곳에 소원 풍선을 걸고 낙엽 잡기, 낚시, 소원학교 미니게임으로 포인트를 모을 수 있어요. 같은 지역에 있는 친구에게 하트로 따뜻한 한마디를 건네 보세요.
