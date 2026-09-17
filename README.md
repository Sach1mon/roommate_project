# Project structure
The project has the following features:
- **Chores management**: Chores are created by admin and contain of weekly and monthly chores. When user completes an assigned chore they must upload a confirmation picture. Completed chores are assesed by admin.
- **User ratings**: each user has a rating which changes based on other reviews and chores completion assessment.
User rating is a value between 0 and 100, starting value is 50.
a) Other users can send reviews for each other, such reviews are limited to once every week. Sent reviews are checked and approved or declined by admin.
b) Admin also evaluates and rates each user's completed chores.
Evaluation is done by assigning a 1 to 10 points rating which is then calculated into user rating. The current formula is `(user points + (received points * 10)) / 2`.
- **Notice Board**: used for communication
- **Notification system**: users and admins can receive bell notifications that they can opt out of in the settings. 
The notifications are as follows:
    - User: chores deadline notifications, rating change, notifications about admin approved rating requests and chore completion reviews
    - Admin: reminder to reassign chores, new user rewiew pending, user chore completion
    - Both user and admin can receive notifications about new posts, new comments on their posts and notifications about being mentioned with `@username` (mentions notifications cannot be turned off)
## 상세 기능 및 기술 구현

### 집안일 등록과 완료 검토

**무엇을 하는 기능인지**

- 관리자는 주간·월간 집안일의 설명, 마감일, 담당자를 등록하고 삭제할 수 있습니다. 담당자는 완료 증빙 이미지를 제출하고, 관리자는 평점과 메시지를 입력해 승인하거나 사유와 함께 반려할 수 있습니다.

**구현 방식**

- 집안일은 `chores` 컬렉션에서 `pending → pending_review → completed` 상태로 관리합니다. 반려 시에는 `pending`으로 되돌리고 저장한 이미지를 삭제해 다시 제출할 수 있게 했습니다.
- 모든 Server Action에서 세션, 가구 소속, 관리자 권한, 담당자, 현재 상태를 다시 검증합니다. 설명·마감일·평점·메시지도 서버에서 길이와 범위를 확인합니다.

**주요 처리**

- 승인 시작 시 고유한 `approvalEventId`를 먼저 기록해 동시에 같은 요청을 처리하지 못하게 합니다. 이후 평점 반영과 상태 확정을 분리하고, 재시도하더라도 같은 이벤트의 평점이 중복 반영되지 않도록 구성했습니다.
- 완료 기록은 `chore_completion_history`에 별도로 보존합니다. 완료된 집안일이 교대되거나 삭제되어도 사용자의 활동 이력을 조회할 수 있습니다.

### 완료 이미지 업로드와 접근 제어

**무엇을 하는 기능인지**

- 사용자는 자신에게 배정된 미완료 집안일에 JPEG, PNG, WebP 형식의 완료 사진을 최대 5MB까지 제출할 수 있습니다.

**구현 방식**

- 브라우저가 전달한 MIME 타입만 신뢰하지 않고 파일 바이트의 JPEG·PNG·WebP 시그니처를 검사합니다. 검증된 이미지는 MongoDB `Binary`로 `chore_images` 컬렉션에 저장합니다.
- 전용 Route Handler는 로그인 여부와 이미지가 속한 가구의 구성원 여부를 확인한 뒤 `private, no-store`, `nosniff` 헤더와 함께 이미지를 반환합니다. 권한이 없으면 이미지 존재 여부를 노출하지 않도록 404로 응답합니다.

### 주간·월간 담당자 순환

**무엇을 하는 기능인지**

- 관리자는 주간 또는 월간 집안일의 담당자를 가구원 가입 순서에 따라 다음 사람으로 일괄 교대할 수 있습니다. 새 마감일은 현재 시점 이후가 될 때까지 주간 단위 또는 월간 단위로 계산합니다.

**구현 방식**

- 가구 문서의 `choreAssignmentsRotatedAt`을 조건부 갱신해 같은 기간의 중복 교대를 선점 단계에서 차단합니다. 검토 대기 중인 집안일이 있거나 참여 인원이 2명 미만이면 교대를 시작하지 않습니다.
- 여러 집안일은 `bulkWrite`로 변경하고 공통 `assignmentRotationId`를 임시 기록합니다. 일부 갱신이 실패하면 원래 담당자·마감일·상태를 복원하고, 복원 여부를 별도 결과 상태로 반환합니다.

**주요 처리**

- 교대 전에 완료 기록을 히스토리 컬렉션에 보존합니다. 마감일까지 끝내지 못한 `pending` 집안일은 1점 평가 이벤트를 반영한 후 다음 기간으로 넘깁니다.
- 월간 마감일은 다음 달에 같은 날짜가 없을 경우 해당 월의 마지막 날로 보정합니다. 여러 주 또는 달이 지난 마감일도 미래 날짜가 될 때까지 전진시킵니다.

### 사용자 평점과 동료 평가

**무엇을 하는 기능인지**

- 가구원은 다른 참여 가구원에게 1~10점과 메시지를 보낼 수 있으며, 관리자는 요청을 확인해 점수와 메시지를 수정한 뒤 승인하거나 거절할 수 있습니다. 관리자가 작성한 평가는 별도 승인 없이 처리됩니다.

**구현 방식**

- 평점은 가구별 관계 문서인 `house_users`에 저장하며 초기값은 50입니다. 승인된 평가는 MongoDB 업데이트 파이프라인에서 `(현재 평점 + 평가 점수 × 10) / 2`로 계산해 읽기와 쓰기 사이의 경쟁 조건을 줄였습니다.
- `appliedRatingEvents`에 평가 이벤트 ID를 함께 기록하고 조건부 갱신하여 동일 승인 요청을 재시도해도 점수가 한 번만 반영되도록 했습니다.

**주요 처리**

- 동일한 평가자가 같은 가구원을 다시 평가하려면 7일이 지나야 합니다. `rating_request_cooldowns`에 `claiming/active` 상태를 저장해 동시 제출을 선점하며, 생성 도중 실패하면 예약을 해제하고 2분 이상 멈춘 선점은 복구할 수 있습니다.
- 평가 요청은 `pending → approved` 또는 `pending → declined`로 전이합니다. 승인 과정도 고유 이벤트 ID를 선점한 뒤 점수 반영과 요청 완료를 처리해 중복 승인에 대응합니다.

### 알림과 예약 작업

**무엇을 하는 기능인지**

- 사용자는 마감 임박, 평점 변경, 검토 결과, 새 게시글·댓글 알림을 받고, 관리자는 담당자 교대 시점과 새 평가·완료 요청 알림을 받습니다. 헤더에서는 최근 20개와 읽지 않은 알림 수를 확인할 수 있습니다.

**구현 방식**

- 알림은 `notifications` 컬렉션에 사용자별 문서로 저장합니다. 역할과 가구 참여 여부에 따라 설정 화면에 필요한 항목만 노출하며, 비활성화한 유형은 생성 및 조회 단계에서 제외합니다.
- 마감일과 담당자 교대 알림은 독립 실행 스크립트가 생성합니다. 배포 환경에서는 systemd timer 또는 Docker의 반복 프로세스가 기본 5분 간격으로 스크립트를 실행합니다.

**주요 처리**

- 예약 알림은 사용자 ID와 `deduplicationKey`의 고유 인덱스 및 upsert를 사용해 작업이 재실행되어도 같은 기간의 알림을 한 번만 생성합니다.
- `@username` 멘션은 사용자가 끌 수 없는 별도 알림으로 처리합니다. 한 사용자가 멘션과 일반 게시글·댓글 알림을 동시에 받지 않도록 수신자를 분리합니다.

### 인증, 가구 가입과 권한

**무엇을 하는 기능인지**

- 이메일·비밀번호와 고유 사용자명으로 가입·로그인하며, 사용자는 가구를 만들거나 가구 ID로 기존 가구에 참여할 수 있습니다. 가구 생성자는 해당 가구의 관리자가 됩니다.

**구현 방식**

- Better Auth의 MongoDB 어댑터와 username 플러그인을 사용하고, Next.js 인증 Route Handler에서 로그인 API를 제공합니다. 비밀번호 변경 시 다른 세션을 폐기하며 이메일 변경도 Better Auth API를 통해 처리합니다.
- `requireCurrentUser`, `requireHouseholdMember`, `requireHouseholdAdmin`에서 세션과 DB 데이터를 다시 조회합니다. URL이나 hidden input의 가구 ID만 신뢰하지 않고 매 요청마다 소속 및 `households.userId` 관리자 권한을 검증합니다.

**주요 처리**

- `house_users`를 사용자와 가구 사이의 관계 컬렉션으로 두어 가구별 평점과 활동 참여 여부를 분리했습니다. `(householdId, userId)` 고유 인덱스로 중복 가입을 방지합니다.
- 관리자가 집안일·평점 참여를 중단하려면 본인에게 배정된 집안일과 본인이 관련된 검토 대기 평가가 없어야 합니다. 다시 참여할 때 평점 값이 없다면 50으로 초기화합니다.

### 활동 히스토리

**무엇을 하는 기능인지**

- 사용자는 이번 주에 승인된 집안일 완료와 자신이 보낸 동료 평가를 최근순으로 최대 20개까지 확인합니다. 관리자는 가구원별로 같은 기준의 활동을 확인할 수 있습니다.

**구현 방식**

- 현재 `chores`, 보존된 `chore_completion_history`, 승인된 `rating_requests`를 병렬 조회한 뒤 공통 활동 형태로 정규화합니다. 활동 ID를 기준으로 현재 데이터와 보존 데이터의 중복을 제거하고 승인 시각 역순으로 정렬합니다.
- 완료 기록은 `completionId` 고유 인덱스와 `$setOnInsert`를 사용해 교대·삭제 전 보존 작업을 여러 번 실행해도 중복 생성되지 않습니다.

### 공지 게시판과 멘션

**무엇을 하는 기능인지**

- 같은 가구 구성원은 게시글과 댓글을 작성하고 `@username`으로 다른 구성원을 호출할 수 있습니다. 대시보드는 최근 게시글 5개와 댓글 수를 보여주며 전체 게시판으로 연결합니다.

**구현 방식**

- 게시글과 댓글을 각각 `posts`, `comments` 컬렉션에 저장하고 가구 ID와 게시글 ID로 범위를 제한합니다. 목록은 게시글 20개, 댓글 50개 단위로 URL query string 기반 페이지네이션을 적용했습니다.
- 다음 페이지 존재 여부를 확인하기 위해 화면 크기보다 한 건 더 조회합니다. 대시보드에서는 `$lookup`과 `$size`로 최근 게시글의 댓글 수를 한 번의 aggregation으로 계산합니다.

### 요청 시점 렌더링과 다국어 UI

**구현 방식**

- 주요 페이지는 `connection()`을 호출하는 async Server Component로 구성해 세션과 가구별 데이터를 요청 시점에 직접 조회합니다. 데이터 변경은 기본적으로 `<form action={serverAction}>` 기반 Server Action에서 처리합니다.
- 로그인 폼, 가구 생성·가입처럼 즉각적인 화면 상태가 필요한 최소 영역만 Client Component로 분리했습니다. 인증과 이미지 제공처럼 외부 HTTP 경계가 필요한 기능에만 Route Handler를 사용합니다.
- 한국어와 영어 사전을 분리하고 HttpOnly locale 쿠키로 언어를 유지합니다. 공통 스타일은 `simpledotcss`를 사용하고 페이지별 레이아웃만 CSS Module로 보완했습니다.

[주요 화면 스크린샷 추가 예정]

## 상태 관리

| 대상 | 상태 전이 | 처리 내용 |
| --- | --- | --- |
| 집안일 | `pending → pending_review` | 담당자가 검증된 완료 이미지를 제출 |
| 집안일 승인 | `pending_review → completed` | 관리자 평가 반영, 완료 히스토리 및 알림 생성 |
| 집안일 반려 | `pending_review → pending` | 반려 사유 기록, 제출 이미지 삭제, 재제출 허용 |
| 동료 평가 | `pending → approved` | 관리자가 점수·메시지를 확정하고 평점 반영 |
| 동료 평가 | `pending → declined` | 검토자와 시각을 기록하고 요청 종료 |
| 평가 제한 | `claiming → active` | 요청 생성 전 7일 제한을 선점하고 생성 성공 후 확정 |

## 데이터 구조

MongoDB의 사용자, 가구, 집안일, 평가, 알림 데이터를 역할별 컬렉션으로 분리했습니다. Better Auth가 관리하는 사용자의 `_id`와 가구 `_id`는 `ObjectId`이며, 애플리케이션 컬렉션 사이의 외래 참조는 정규화한 ObjectId 문자열로 저장합니다.

| 컬렉션 | 역할 | 주요 참조 및 제약 |
| --- | --- | --- |
| `user` | Better Auth 사용자와 알림 설정 | `username` 고유 인덱스 |
| `households` | 가구, 규칙, 관리자, 교대 시각 | `userId`로 관리자 사용자 참조 |
| `house_users` | 사용자-가구 관계, 참여 여부, 가구별 평점 | `(householdId, userId)` 고유 인덱스 |
| `chores` | 담당자, 주기, 마감일, 완료 검토 상태 | 가구·담당자·상태·마감일 복합 인덱스 |
| `chore_images` | 완료 증빙 이미지 Binary | `householdId`, `choreId`, `userId` 참조 |
| `chore_completion_history` | 교대·삭제 이후에도 유지할 승인 완료 기록 | `completionId` 고유 인덱스 |
| `rating_requests` | 동료 평가 내용과 관리자 검토 상태 | 가구·상태 및 평가자·대상·시각 인덱스 |
| `rating_request_cooldowns` | 평가자-대상별 7일 제출 제한 | 조합 문자열 `_id`, `claiming/active` 상태 |
| `notifications` | 사용자별 실시간·예약 알림과 읽음 상태 | 예약 알림 중복 방지 고유 인덱스 |
| `posts`, `comments` | 가구 게시글과 게시글별 댓글 | 최신 글 및 댓글 시각 조회 인덱스 |

[ERD 이미지 추가 예정]

## 서버 처리 구조

요청 흐름은 `page 또는 Server Action → lib → MongoDB`로 구성했습니다. Server Component가 인증과 초기 조회 및 렌더링을 담당하고, Server Action은 입력 검증·권한 재확인·상태 변경을 수행하며, `lib` 계층은 평점·교대·알림·히스토리처럼 여러 화면에서 사용하는 도메인 처리를 담당합니다.

- **Server Component:** 세션, 가구, 집안일, 게시글, 알림을 서버에서 조회하고 필요한 화면을 렌더링합니다.
- **Server Action:** 폼 입력을 검증하고 조건부 DB 갱신 후 관련 경로를 재검증하거나 결과 query string으로 redirect합니다.
- **Route Handler:** Better Auth의 GET/POST 요청과 권한이 필요한 완료 이미지 GET 요청만 처리합니다.
- **독립 스크립트:** 개발 데이터 seed, MongoDB 인덱스 생성, 예약 알림 생성을 애플리케이션 요청과 분리합니다.

[시스템 구조도 추가 예정]

## 기술적 문제 해결

- **트랜잭션 없이 중복 평점 방지:** 평가 이벤트 ID와 `appliedRatingEvents`를 같은 사용자-가구 문서의 조건부 업데이트에 사용해 승인 재시도와 동시 요청에서도 동일 점수가 두 번 반영되지 않게 했습니다.
- **여러 문서 교대의 부분 실패 복구:** 교대 예약 시각과 임시 rotation ID로 변경 범위를 식별하고, 일부 `bulkWrite` 실패 시 원본 문서 값과 예약 상태를 복원하도록 구성했습니다.
- **동료 평가 제한의 동시성 처리:** 단순 최근 요청 조회에 그치지 않고 평가자-대상 조합별 선점 문서를 두어 동시에 제출된 요청 중 하나만 생성되도록 했습니다.
- **예약 작업의 재실행 안전성:** 알림별 결정적 deduplication key와 고유 인덱스를 사용해 5분 주기의 작업이 반복 실행되어도 같은 알림이 누적되지 않게 했습니다.
- **변경되는 집안일과 히스토리 분리:** 현재 주기의 집안일 문서는 계속 재사용하되 승인 결과는 별도 컬렉션에 보존하여 담당자 교대와 삭제 이후에도 활동 조회를 유지했습니다.

## 기술 스택

| 기술 | 사용 목적 | 프로젝트 활용 |
| --- | --- | --- |
| Next.js 16 | 풀스택 웹 애플리케이션 | App Router, Server Component, Server Action, Route Handler, 요청 시점 렌더링 |
| React 19 | 사용자 인터페이스 | 서버 중심 렌더링과 최소 범위 Client Component |
| MongoDB 7 드라이버 | 서비스 데이터 저장 | 관계 컬렉션, aggregation, 조건부 업데이트, Binary 이미지, 복합·고유 인덱스 |
| Better Auth 1.7 | 인증과 계정 관리 | 이메일·비밀번호 인증, username, 세션, 이메일·비밀번호 변경 |
| simpledotcss | 기본 UI 스타일 | 전역 기본 스타일 적용 |
| Node.js test runner | 단위 테스트 | 평점, 일정 계산, 멘션, 알림, 히스토리 병합, i18n 및 seed 검증 |
| Docker / Ubuntu 24.04 | 실행 환경 패키징 | Nginx, Next.js, MongoDB, 예약 알림 프로세스를 Supervisor로 관리 |
| Nginx / systemd | 단일 서버 배포 | Reverse Proxy, Next.js 서비스 재시작, 5분 간격 알림 timer |

## 검증

- `npm test`: Node.js 기본 테스트 러너로 순수 유틸리티와 알림 문서 생성, 일정 경계값, seed 구성을 검증합니다.
- `npm run lint`: Next.js ESLint 규칙과 프로젝트 코드 스타일을 검사합니다.
- `npm run build`: Next.js 프로덕션 빌드와 서버 렌더링 구성을 확인합니다.
- `npm run indexes`: 운영 데이터와 분리된 스크립트로 애플리케이션의 MongoDB 인덱스를 생성합니다.

## 개인 기여

> [확인 필요] 저장소 코드만으로는 팀원별 담당 기능과 기여 범위를 정확히 구분할 수 없습니다. 작성자 본인의 담당 기능, 구현 범위, 문제 해결 사례를 확인한 뒤 `담당 기능 → 구현 내용 → 기술적으로 처리한 부분` 순서로 추가해야 합니다.

## 배포

- Ubuntu 단일 서버에서는 Nginx가 공개 요청을 받고 `127.0.0.1:3000`의 Next.js로 전달하며, systemd가 애플리케이션과 예약 알림 작업을 관리합니다.
- Docker 구성은 Ubuntu 24.04 컨테이너 안에서 Nginx, Next.js, MongoDB 8.0, 예약 알림 작업을 Supervisor로 실행하고 MongoDB 데이터 디렉터리를 볼륨으로 분리합니다.
- 실제 인증 URL과 비밀키, MongoDB 연결 정보는 환경변수로 주입하며 저장소의 예제 파일에는 자리표시자만 유지합니다.

자세한 배포 절차는 [Ubuntu 배포 가이드](deployment/ubuntu/README.md)와 [Docker 실행 가이드](docs/docker.md)에서 확인할 수 있습니다.
