# Roommate Project

Roommate Project is a household management application for roommates. It keeps
recurring chores, household-specific ratings, shared notices, and notifications
in one place. A user can belong to multiple households and may be an
administrator in one household while participating as a regular member in
another.

The application is currently in pre-production and uses development seed data
for local testing.

## Features

### Households and roles

- Create a household or join an existing one with its household ID.
- Switch between multiple connected households.
- Keep membership, permissions, ratings, chores, posts, and notifications
  scoped to the selected household.
- Give the household creator administrator permissions.
- Allow an administrator to manage the household without participating in
  chores or roommate ratings.
- Let administrators edit household rules and view current members and their
  participation status.

### Chore management

- Create weekly and monthly chores and assign them to participating members.
- Rotate weekly or monthly assignments between participating members.
- Prevent a rotation while a chore in that schedule is awaiting review.
- Submit a completed chore with a JPEG, PNG, or WebP confirmation image of up
  to 5 MB.
- Let an administrator approve a completion with a score and comment, or
  decline it with a reason.
- Preserve approved chore completions in each member's current-week activity
  history.

### Household ratings

Ratings belong to a household membership rather than to the global user
account. Each participating member starts with a rating of `50`. A score from
`1` to `10` updates the rating with this formula:

```text
(current rating + score * 10) / 2
```

- Members can review each other once per roommate every seven days.
- Reviews from regular members wait for administrator approval or rejection.
- Reviews submitted by the household administrator are applied automatically.
- Approved chore reviews also update the assigned member's rating.
- Rating changes create a household-scoped notification when that notification
  type is enabled.

### Notice board

- Publish posts and comments within a household.
- Browse paginated post and comment history.
- Mention household members with `@username`.
- Show the five most recent posts and their comment counts on the dashboard.

### Notifications

- Display household-labelled notifications in the header menu.
- Notify members about chore deadlines, rating changes, rating-request
  decisions, and chore-review decisions.
- Notify administrators about pending roommate reviews, pending chore
  completions, and chore reassignment dates.
- Notify relevant members about new posts, comments, and mentions.
- Allow users to disable optional notification categories. Mention
  notifications always remain enabled.
- Deduplicate scheduled reminders so the notification worker can be retried
  safely.

### Accounts and interface

- Email-and-password authentication powered by Better Auth.
- Unique usernames for notice-board mentions.
- Email and password updates from the settings page.
- English and Korean interfaces, selected with a locale cookie.
- Responsive styling based on Simple.css with small route-specific additions.

## Main pages

| Route | Purpose |
| --- | --- |
| `/` | Sign up, sign in, and choose the interface language. |
| `/dashboard` | Select a household and view its rules, members, chores, and recent posts. |
| `/my-page` | Complete chores, submit roommate reviews, view weekly activity, or use administrator controls. |
| `/notice-board` | Create and browse household posts, comments, and mentions. |
| `/settings` | Change account details and notification preferences. |

Household pages carry the selected household in the `householdId` query
parameter. Every protected server action validates the current session,
household membership, role, and submitted input again before changing data.

## Technology

- Next.js 16 App Router and React 19
- MongoDB with the official Node.js driver
- Better Auth with the MongoDB adapter
- Simple.css
- Node.js built-in test runner
- ESLint 9 with the Next.js configuration

Node.js 20.9 or newer is required. The Docker image currently installs Node.js
24 LTS and MongoDB 8.0 on Ubuntu 24.04.

## Local development

### Prerequisites

- Node.js 20.9 or newer
- npm
- A reachable MongoDB server

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure the environment

Create `.env.local` in the project root:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/roommate_project
MONGODB_DB=roommate_project
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3000
```

`MONGODB_URI` and `MONGODB_DB` have the defaults shown above, but setting them
explicitly makes the selected database clear. `BETTER_AUTH_URL` must match the
origin used in the browser. Never commit a real Better Auth secret or database
credentials; all `.env*` files are ignored by Git.

### 3. Create database indexes

```bash
npm run indexes
```

This command creates application indexes only and does not insert development
accounts.

### 4. Add development data (optional)

```bash
npm run seed
```

The seed is intended only for development. It upserts a multi-household sample
dataset and creates the required indexes. Seeded accounts use these credentials:

| Email | Password |
| --- | --- |
| `minseo@example.com` | `Roommate123!` |
| `alex@example.com` | `Roommate123!` |
| `jamie@example.com` | `Roommate123!` |
| `priya@example.com` | `Roommate123!` |
| `jordan@example.com` | `Roommate123!` |
| `casey@example.com` | `Roommate123!` |

The sample data includes administrators, regular members, a user connected to
multiple households, weekly and monthly chores, review requests, posts,
comments, activity history, and household-scoped notifications.

### 5. Start the development server

```bash
npm run dev
```

Open <http://localhost:3000>.

## Scheduled notifications

The web process does not create time-based reminders by itself. Run one
notification check with:

```bash
npm run notifications:run
```

For a deployed application, schedule this command periodically. The supplied
Docker configuration and Ubuntu systemd templates run it every five minutes.
The worker currently creates chore deadline and chore reassignment reminders.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create a production build. |
| `npm start` | Start the previously built production server. |
| `npm test` | Run all `node:test` unit and seed-integrity tests. |
| `npm run lint` | Run ESLint. |
| `npm run indexes` | Create or update MongoDB indexes without seeding data. |
| `npm run seed` | Upsert development sample data and create indexes. |
| `npm run notifications:run` | Perform one scheduled-notification check. |

Before merging a change, run:

```bash
npm test
npm run lint
npm run build
```

## Docker on Windows

The repository includes an automated Docker Desktop workflow for Windows 11.
From PowerShell in the project root, run:

```powershell
.\docker\roommate.cmd setup
```

It builds an Ubuntu 24.04 image containing Node.js, MongoDB, Nginx, Supervisor,
and the application. MongoDB data is persisted outside the container. See the
[Docker guide](docs/docker.md) for configuration, everyday commands, data
safety, and troubleshooting.

## Ubuntu deployment

Templates for a single Ubuntu server with Nginx, systemd, and a separate
scheduled-notification timer are available in
[`deployment/ubuntu`](deployment/ubuntu/README.md). The deployment guide covers
environment variables, MongoDB indexes, service installation, reverse-proxy
configuration, TLS preparation, release updates, and security checks.

Do not run the development seed against a production database.

## Project structure

```text
app/                 Pages, Server Actions, route handlers, and route-local UI
components/          UI shared by multiple routes
lib/                 Authentication, database access, application services, and utilities
lib/i18n/            English and Korean dictionaries and translation helpers
scripts/             Seed, index, and scheduled-notification commands
docs/                Additional development and Docker documentation
docker/              Container configuration and Windows management scripts
deployment/ubuntu/   Nginx and systemd production templates
```

The application follows a server-first flow: pages and Server Actions validate
the request, call the relevant library code, and then read or update MongoDB.

---

# 룸메이트 프로젝트

Roommate Project는 룸메이트를 위한 공동생활 관리 애플리케이션입니다.
반복되는 집안일, 세대별 평점, 공동 공지와 알림을 한곳에서 관리할 수
있습니다. 한 사용자가 여러 세대에 소속될 수 있으며, 한 세대에서는
관리자로 활동하면서 다른 세대에서는 일반 구성원으로 참여할 수 있습니다.

현재 프로덕션 배포 전 단계이며, 로컬 테스트에는 개발용 시드 데이터를
사용합니다.

## 주요 기능

### 세대와 역할

- 새 세대를 만들거나 세대 ID를 사용해 기존 세대에 참여할 수 있습니다.
- 연결된 여러 세대 사이를 전환할 수 있습니다.
- 구성원 관계, 권한, 평점, 집안일, 게시글과 알림을 선택한 세대별로
  구분합니다.
- 세대를 만든 사용자에게 관리자 권한을 부여합니다.
- 관리자는 집안일과 룸메이트 평점에 참여하지 않고도 세대를 관리할 수
  있습니다.
- 관리자는 생활 규칙을 수정하고 현재 구성원과 참여 상태를 확인할 수
  있습니다.

### 집안일 관리

- 주간 및 월간 집안일을 만들고 참여 중인 구성원에게 배정할 수 있습니다.
- 주간 또는 월간 집안일 담당을 참여 중인 구성원 사이에서 순환할 수
  있습니다.
- 해당 일정에 검토 대기 중인 집안일이 있으면 담당 순환을 제한합니다.
- 완료한 집안일의 인증 이미지로 최대 5MB의 JPEG, PNG 또는 WebP 파일을
  제출할 수 있습니다.
- 관리자는 점수와 의견을 입력해 완료를 승인하거나 사유를 입력해 반려할 수
  있습니다.
- 승인된 집안일 완료 내역을 각 구성원의 이번 주 활동 기록에 보존합니다.

### 세대별 평점

평점은 전역 사용자 계정이 아니라 각 세대의 구성원 관계에 속합니다. 참여
구성원의 시작 평점은 `50`이며, `1`점부터 `10`점까지의 평가 점수는 다음
공식으로 반영됩니다.

```text
(현재 평점 + 평가 점수 * 10) / 2
```

- 구성원은 각 룸메이트에게 7일마다 한 번 후기를 작성할 수 있습니다.
- 일반 구성원이 제출한 후기는 관리자의 승인 또는 거절을 기다립니다.
- 세대 관리자가 제출한 후기는 자동으로 승인되어 반영됩니다.
- 승인된 집안일 검토도 담당 구성원의 평점을 변경합니다.
- 평점 변경 알림이 활성화되어 있으면 세대 정보가 포함된 알림을 생성합니다.

### 게시판

- 세대 안에서 게시글과 댓글을 작성할 수 있습니다.
- 페이지가 구분된 게시글 및 댓글 내역을 조회할 수 있습니다.
- `@username`으로 세대 구성원을 언급할 수 있습니다.
- 대시보드에서 최근 게시글 5개와 각 게시글의 댓글 수를 확인할 수 있습니다.

### 알림

- 헤더 메뉴에서 세대 이름이 표시된 알림을 확인할 수 있습니다.
- 구성원에게 집안일 마감, 평점 변경, 평점 요청 처리 결과와 집안일 검토
  결과를 알립니다.
- 관리자에게 검토 대기 중인 룸메이트 후기와 집안일 완료, 집안일 재배정
  시점을 알립니다.
- 관련 구성원에게 새 게시글, 댓글과 멘션을 알립니다.
- 사용자는 선택형 알림 항목을 끌 수 있습니다. 멘션 알림은 항상 활성화되어
  있습니다.
- 예약 알림의 중복 생성을 방지하므로 알림 작업을 안전하게 다시 실행할 수
  있습니다.

### 계정과 인터페이스

- Better Auth 기반의 이메일 및 비밀번호 인증을 사용합니다.
- 게시판 멘션에 사용할 고유한 사용자 이름을 지원합니다.
- 설정 페이지에서 이메일과 비밀번호를 변경할 수 있습니다.
- 로케일 쿠키로 선택하는 영어 및 한국어 인터페이스를 제공합니다.
- Simple.css를 기반으로 반응형 스타일을 적용하고 각 경로에 필요한 소규모
  스타일을 추가했습니다.

## 주요 페이지

| 경로 | 용도 |
| --- | --- |
| `/` | 회원가입, 로그인과 인터페이스 언어 선택 |
| `/dashboard` | 세대를 선택하고 생활 규칙, 구성원, 집안일과 최근 게시글 확인 |
| `/my-page` | 집안일 완료, 룸메이트 후기 제출, 주간 활동 확인 또는 관리자 기능 사용 |
| `/notice-board` | 세대 게시글, 댓글과 멘션 작성 및 조회 |
| `/settings` | 계정 정보 및 알림 설정 변경 |

세대별 페이지는 `householdId` 쿼리 매개변수로 선택된 세대를 전달합니다.
보호된 모든 Server Action은 데이터를 변경하기 전에 현재 세션, 세대 구성원
여부, 역할과 제출된 값을 다시 검증합니다.

## 기술 스택

- Next.js 16 App Router 및 React 19
- 공식 Node.js 드라이버를 사용하는 MongoDB
- MongoDB 어댑터를 사용하는 Better Auth
- Simple.css
- Node.js 내장 테스트 러너
- Next.js 설정을 사용하는 ESLint 9

Node.js 20.9 이상이 필요합니다. Docker 이미지는 현재 Ubuntu 24.04에 Node.js
24 LTS와 MongoDB 8.0을 설치합니다.

## 로컬 개발

### 사전 준비

- Node.js 20.9 이상
- npm
- 연결 가능한 MongoDB 서버

### 1. 의존성 설치

```bash
npm ci
```

### 2. 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 만듭니다.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/roommate_project
MONGODB_DB=roommate_project
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3000
```

`MONGODB_URI`와 `MONGODB_DB`에는 위와 같은 기본값이 있지만, 사용할
데이터베이스를 명확히 하기 위해 직접 설정하는 것이 좋습니다.
`BETTER_AUTH_URL`은 브라우저에서 사용하는 출처와 정확히 일치해야 합니다.
실제 Better Auth 비밀 키나 데이터베이스 인증 정보는 커밋하지 마세요. 모든
`.env*` 파일은 Git에서 제외됩니다.

### 3. 데이터베이스 인덱스 생성

```bash
npm run indexes
```

이 명령은 애플리케이션 인덱스만 생성하며 개발용 계정은 추가하지 않습니다.

### 4. 개발용 데이터 추가(선택 사항)

```bash
npm run seed
```

시드 데이터는 개발 환경에서만 사용해야 합니다. 여러 세대로 구성된 예제
데이터를 upsert하고 필요한 인덱스를 생성합니다. 시드 계정의 로그인 정보는
다음과 같습니다.

| 이메일 | 비밀번호 |
| --- | --- |
| `minseo@example.com` | `Roommate123!` |
| `alex@example.com` | `Roommate123!` |
| `jamie@example.com` | `Roommate123!` |
| `priya@example.com` | `Roommate123!` |
| `jordan@example.com` | `Roommate123!` |
| `casey@example.com` | `Roommate123!` |

예제 데이터에는 관리자, 일반 구성원, 여러 세대에 연결된 사용자, 주간 및 월간
집안일, 후기 요청, 게시글, 댓글, 활동 기록과 세대별 알림이 포함됩니다.

### 5. 개발 서버 실행

```bash
npm run dev
```

<http://localhost:3000>으로 접속합니다.

## 예약 알림

웹 프로세스는 시간 기반 알림을 자체적으로 생성하지 않습니다. 다음 명령으로
알림 검사를 한 번 실행할 수 있습니다.

```bash
npm run notifications:run
```

배포 환경에서는 이 명령을 주기적으로 실행하도록 예약해야 합니다. 제공된
Docker 설정과 Ubuntu systemd 템플릿은 5분마다 명령을 실행합니다. 현재 알림
작업은 집안일 마감 및 집안일 재배정 알림을 생성합니다.

## 사용 가능한 명령

| 명령 | 용도 |
| --- | --- |
| `npm run dev` | Next.js 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 생성 |
| `npm start` | 이전에 빌드한 프로덕션 서버 실행 |
| `npm test` | 모든 `node:test` 단위 테스트와 시드 무결성 테스트 실행 |
| `npm run lint` | ESLint 실행 |
| `npm run indexes` | 시드 데이터 없이 MongoDB 인덱스 생성 또는 갱신 |
| `npm run seed` | 개발용 예제 데이터 upsert 및 인덱스 생성 |
| `npm run notifications:run` | 예약 알림 검사 한 번 실행 |

변경 사항을 병합하기 전에 다음 명령을 실행합니다.

```bash
npm test
npm run lint
npm run build
```

## Windows Docker

저장소에는 Windows 11의 Docker Desktop을 위한 자동화된 실행 환경이 포함되어
있습니다. 프로젝트 루트에서 PowerShell로 다음 명령을 실행합니다.

```powershell
.\docker\roommate.cmd setup
```

Ubuntu 24.04 이미지에 Node.js, MongoDB, Nginx, Supervisor와 애플리케이션을
포함하여 빌드합니다. MongoDB 데이터는 컨테이너 외부에 영구 저장됩니다. 설정,
일상적인 명령, 데이터 안전 및 문제 해결 방법은
[Docker 안내서](docs/docker.md)를 참고하세요.

## Ubuntu 배포

Nginx, systemd와 별도의 예약 알림 타이머를 사용하는 단일 Ubuntu 서버용
템플릿은 [`deployment/ubuntu`](deployment/ubuntu/README.md)에 있습니다. 배포
안내서에는 환경 변수, MongoDB 인덱스, 서비스 설치, 리버스 프록시 설정, TLS
준비, 릴리스 갱신과 보안 점검 방법이 포함되어 있습니다.

프로덕션 데이터베이스에서는 개발용 시드를 실행하지 마세요.

## 프로젝트 구조

```text
app/                 페이지, Server Action, Route Handler와 경로별 UI
components/          여러 경로에서 공유하는 UI
lib/                 인증, 데이터베이스 접근, 애플리케이션 서비스와 유틸리티
lib/i18n/            영어 및 한국어 사전과 번역 도우미
scripts/             시드, 인덱스와 예약 알림 명령
docs/                추가 개발 및 Docker 문서
docker/              컨테이너 설정과 Windows 관리 스크립트
deployment/ubuntu/   Nginx 및 systemd 프로덕션 템플릿
```

애플리케이션은 서버 중심 흐름을 따릅니다. 페이지와 Server Action이 요청을
검증하고 관련 라이브러리 코드를 호출한 다음 MongoDB를 조회하거나 변경합니다.
