# Soft Robotics Exploration by Bruce

**From Robotics Fundamentals to Soft Robotic Intelligence.**

브라우저에서 학습하는 한국어 로봇공학 랩입니다. 첫 과정은 2-DOF 평면 로봇 팔이며 PC, 태블릿, 휴대폰에서 같은 화면 흐름으로 학습합니다. 학습을 진행하는 데 AI API, 설치, 유료 서비스, 실습 장비가 필요하지 않습니다.

## 학습 방법

1. **Dashboard**의 학습 계속하기에서 가장 최근의 미완료 활동으로 이동합니다.
2. **Learning Space**에서 이론 5개를 읽습니다. 수식과 도해를 비교하고 힌트를 이용해 스스로 답을 구한 뒤 완료로 표시합니다. 이론 평가 5문제 중 4문제 이상을 맞혀야 합니다.
3. 시뮬레이터에서 두 IK 분기, 안팎 도달 불가 영역, 특이 자세를 각각 비교하고 결과와 해석을 제출합니다. 길이 단위는 m이며 UI는 각도를 °로 표시합니다. NumPy 계층은 rad를 사용합니다.
4. 코딩 실습 3개와 최종 분석기의 TODO를 작성한 뒤 **Run**으로 실행하고 **Test**로 검증합니다. **Stop**은 실행을 중단합니다. **Save**는 코드를 버전으로 보관하고 **Download**는 .py 파일을 받습니다. 시작 코드로 되돌리거나 이전 버전을 불러오기 전에 확인하고 현재 코드를 보관합니다. 해설은 접혀 있습니다.
5. **Study Journal**에서 서울 시간 기준 날짜를 선택하고 일간·주간·월간·누적 기록을 확인합니다. 기간별 내보내기 또는 **Settings → 전체 백업**으로 저장하고, 다른 브라우저에서 **백업 가져오기**로 합칠 수 있습니다.
6. 과정을 마치면 **Learning Roadmap**에서 다음 프로젝트 주제, 난이도, 언어, 목표 및 비중을 정하고 요청문을 복사할 수 있습니다. 이후 프로젝트 개발은 사용자가 새로 요청할 때 시작합니다.

총 13개 요구사항을 기준으로 현재 프로젝트 진도를 계산합니다. 수료 기준은 이론 5개, 이론 평가 80점, 실험 3개, Python 실습 테스트 3개와 최종 검증입니다. 전체 로드맵의 분모와 구현된 프로젝트의 분모는 별도로 표시합니다. 평면 강체 모델은 힘, 관절 제한, 백래시, 탄성이나 센서 오차를 모델링하지 않습니다. 잔차와 특이성 지표는 가상 모델의 결과입니다.

## 구조와 확장

- `projects/01-kinematics`에는 한국어 콘텐츠, 실습, 순기구학·역기구학 모델, NumPy 참조 코드, 공유 수치 사례가 있습니다.
- `app/curriculum.js`가 콘텐츠와 선행 프로젝트를 연결합니다. 이후 프로젝트는 전용 폴더를 만들고 콘텐츠, 숙달 기준, 실습 경로와 선행 프로젝트를 등록합니다. 저장된 프로젝트·이론·실습 ID를 재사용합니다. 프로젝트별 기록 검증, 화면 경로 및 채점기를 추가하고 이전 프로젝트 수료·복습과 신규 잠금 해제를 함께 검증합니다.
- `app/records.js`가 버전이 붙은 활동을 IndexedDB에 보관합니다. ID가 동일한 가져오기/이벤트는 중복으로 저장하지 않습니다. 코드 수정은 상위 버전 ID가 있는 새 기록으로 보존되며 동시에 저장된 수정도 버전 목록에 남습니다. 타임라인은 타임스탬프와 ID 순으로 정렬합니다.
- 화면이 보이고 포커스가 있을 때, 최근 45초 이내 입력이나 스크롤 등의 상호작용이 있는 학습 화면에서만 시간을 샘플링합니다. 기록은 약 1분 단위 또는 보이는 상태가 바뀔 때 저장합니다. 기기와 탭 간 겹치는 구간은 합집합으로 계산하고 서울 자정에서 자릅니다. 입력 없이 긴 시간 읽는 경우 일부 시간은 집계 범위에서 빠질 수 있습니다.
- 다크·라이트 테마와 반복 UI를 `assets/styles.css`의 디자인 토큰으로 관리합니다. Inter, Noto Sans KR, JetBrains Mono 및 KaTeX를 로컬에서 제공하고 한글 코드·가져온 데이터에는 시스템 폴백을 사용합니다.

## 실행과 데이터 보호

Python은 출처가 opaque인 iframe에서 생성한 전용 Web Worker에서 실행합니다. iframe은 `allow-scripts`만 사용하며 CSP로 네트워크 연결을 차단합니다. Worker는 부모 페이지의 저장소·인증 객체에 접근할 수 없습니다. 부모가 준비하는 런타임 파일 요청은 고정된 공개 파일명 목록으로 제한합니다. 결과는 텍스트 및 크기 제한이 있는 PNG로 표시합니다. 준비 제한은 90초, 실행 제한은 12초이며 제한 초과, 실행 중지, 화면 이동 시 Worker를 종료합니다. 충분한 메모리를 가진 일반 브라우저를 대상으로 하며 브라우저 전체 메모리를 강제로 제한할 수는 없습니다. 채점은 자기 학습용입니다.

전용 오리진의 서비스 워커는 이론·시뮬레이터와 화면에 필요한 파일을 저장합니다. NumPy와 Matplotlib 런타임은 첫 사용 때 저장해 이후 오프라인에서 재사용할 수 있습니다. 새 버전 배포 후 처음 실행할 때는 다시 내려받을 수 있습니다. 오프라인에서도 로컬 학습이 가능하며 현재 동기화 여부는 상태 배지에서 확인할 수 있습니다.

**GitHub Pages 공유 오리진.** `justdobruce.github.io`의 하위 경로들은 브라우저에서 같은 오리진입니다. 브라우저 저장소를 이름으로 구분해도 다른 페이지의 스크립트로부터 보호되지 않습니다. 이 앱은 모든 `github.io` 호스트에서 학습 데이터의 영구 저장, 서비스 워커와 Firebase를 끄고 세션 및 파일 백업을 제공합니다. 전용 HTTPS 오리진에서는 영구 로컬 저장을 지원합니다. 로그인과 동기화는 소유자가 전용 무료 오리진을 승인하고 라이브 보안 규칙을 검증한 후에 활성화합니다.

## Firebase 동기화 준비

현재 구성은 **비활성화**되어 있습니다. 배포 시 사용자의 승인을 받은 별도 Firebase Spark 프로젝트를 사용해야 합니다. 기존 개인 사이트용 프로젝트를 사용하지 마세요.

### 계정 소유자가 진행할 단계

1. Firebase Console에서 로봇 학습 전용 **새 프로젝트**를 만들고 **Spark**를 유지합니다. 프로젝트 설정에서 **웹 앱(</>)**을 추가한 뒤 공개 Web SDK 설정을 확인합니다. Firebase Hosting의 전용 기본 주소(프로젝트 ID에 배정된 `firebaseapp.com`)에서 개인 동기화를 제공하려면 소유자 승인이 필요합니다.
2. 프로젝트의 **Authentication → 로그인 방법**에서 Google을 사용으로 설정하고, **Firestore Database → 데이터베이스 만들기**에서 프로덕션 모드를 선택합니다. 기존 프로젝트의 인증이나 데이터베이스는 사용하지 않습니다. Web 앱의 공개 설정만 전달합니다. 서비스 계정 키, Google 비밀번호, 인증 코드, 액세스 토큰은 입력하거나 전달할 필요가 없습니다.
3. 초기 Hosting 배포 후 안내된 주소에서 학습에 사용할 Google 계정으로 로그인합니다. 화면에 표시되는 Firebase UID를 전달하면 그 UID만 학습 기록에 접근하도록 설정할 수 있습니다.

### 개발 및 검증 단계

- `python scripts/package_firebase.py <새-스테이징-경로> --web-config <공개-SDK-JSON>`으로 초기 Hosting 파일을 준비합니다. 생성된 디렉터리에는 Firebase Hosting 설정과 기본 차단 Firestore 규칙, 가입 확인 페이지가 포함됩니다. 기존 GitHub Pages 구성은 분리되어 있습니다.
- 배포 권한을 확인한 뒤 전용 프로젝트를 명시하고 초기 Firebase Hosting 파일과 Firestore 규칙을 적용합니다. Google 로그인에서 실제 UID가 확인되면 `--owner-uid-file <UID-파일>` 옵션으로 새 스테이징 디렉터리를 만듭니다. 재배포 파일에는 가입 확인 페이지가 포함되지 않습니다. 허용 UID를 위한 규칙 및 앱 설정은 Git 외부의 스테이징 디렉터리에서만 생성됩니다.
- 라이브 Rules는 확인된 Google 이메일과 승인된 UID를 함께 요구하고 그 외의 사용자와 경로, 기존 기록 수정 및 삭제는 차단합니다. 승인된 계정과 로그아웃 상태를 확인하고, 실제 두 세션에서 기록 병합과 오프라인 복구를 검증합니다. Google 팝업과 리디렉션은 실제 모바일 Safari 및 Chrome에서도 확인합니다.
- 운영 사이트는 `firebaseapp.com` 기본 주소를 사용합니다. 인증 콜백과 학습 앱이 같은 오리진에 있어 모바일 리디렉션의 외부 쿠키 의존을 줄입니다. **Settings → Google 로그인** 후에는 이 브라우저의 세션 기록과 다른 기기의 기록이 ID 단위로 병합됩니다. 로그아웃하면 개인 기록이 화면에서 잠기며, 신뢰하는 브라우저에 오프라인 복구용 캐시가 남습니다.

개인 기록은 `profiles/{uid}/events/{id}`에 버전이 붙은 불변 문서로 보관됩니다. 저장된 서버 시점을 기준으로 새 기록을 구독하고 중복을 제거합니다. 로컬 저장은 즉시, 네트워크 전송은 지연·묶음 처리합니다. 기기 시간이 크게 어긋나면 두 기기를 자동 시간 설정으로 맞추세요. 사용자 조작을 포함한 전체 운영 환경의 검증은 전용 Firebase 프로젝트가 필요합니다.

## 개발, 검증 및 배포

저장소는 `justdobruce/Soft-Robotics-Exploration`, 개발 브랜치는 `develop`, 공개 교육 URL 후보는 `https://justdobruce.github.io/Soft-Robotics-Exploration/`입니다. 개발 시작 시 `AGENTS.md`와 `DEVELOPMENT_STATUS.md`를 읽습니다. 전용 클라우드 환경이 없으면 동일 Cloud 호스트에서 독립 작업 디렉터리를 사용합니다.

```sh
npm test
python -m unittest discover -s tests -p 'test_*.py'
python scripts/package_site.py /tmp/sre-preview/Soft-Robotics-Exploration
python -m http.server 3000 --directory /tmp/sre-preview
# 별도 세션에서 개발자가 실행할 브라우저 검증
python tests/browser.py
```

수치 기준 테스트에는 NumPy가 쓰이며 동일한 13개 수치 사례를 브라우저 채점에도 사용합니다. 브라우저 테스트에는 Playwright와 Chromium이 필요합니다. Firebase 테스트는 별도 개발용 설치에 Firebase CLI 14.12.0, @firebase/rules-unit-testing 4.0.1, firebase 11.10.0 및 Java를 둡니다. `SRE_FIREBASE_TEST_PACKAGE`에 해당 설치의 package.json 절대 경로를 지정하고 Firestore Emulator에서 `node tests/firestore-rules.mjs`를 실행합니다. 테스트에서는 실제 계정 대신 가상의 UID와 Google 인증 클레임을 사용합니다.

`scripts/package_site.py`는 공개 파일만 복사합니다. `.github/workflows/pages.yml`은 저장소의 Pages 소스가 GitHub Actions로 설정된 후 main에서만 동작합니다. GitHub Free에서 비공개 저장소의 무료 Pages 게시는 지원되지 않습니다. 저장소를 공개로 바꾸기 전에 소유자 승인이 필요합니다. 기존 개인 사이트의 Pages 설정은 건드리지 않습니다.

| 의존 항목 | 버전과 라이선스 |
|---|---|
| Pyodide / CPython | 0.27.7 / 3.12.7 · MPL-2.0 / PSF. 런타임 옆 라이선스 및 SHA-256 목록 |
| NumPy / Matplotlib | 2.0.2 / 3.8.4 · BSD-3-Clause / Matplotlib의 PSF 기반 라이선스. Wheel의 dist-info 및 고정 lock 파일 |
| KaTeX | 0.16.22 · MIT, 함께 배포된 폰트의 개별 고지 포함 |
| Inter, JetBrains Mono, Noto Sans KR | Fontsource Variable 5.2.8 · SIL OFL-1.1. 한국어 글리프 서브셋은 Google Fonts의 Noto Sans KR, 입력 SHA-256 `194018e6b2b293a7964f037b25c0249ce1418bc9ab3c971060a03aa57861e252` |
| Firebase Web SDK | 11.10.0 · Apache-2.0. 승인된 오리진에서 활성화 시에만 로드 |
