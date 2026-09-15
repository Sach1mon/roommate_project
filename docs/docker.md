# Docker Ubuntu 24.04 실행 안내

이 구성은 현재 프로젝트 전체를 이미지에 복사하고 `npm ci`, `npm run build`를 실행한 뒤 하나의 Ubuntu 24.04 컨테이너에서 다음 프로세스를 구동합니다.

- nginx: 컨테이너의 `0.0.0.0:3000`에서 요청을 받고 Next.js로 전달
- Next.js: 컨테이너 내부 전용 `127.0.0.1:3001`에서 실행
- MongoDB 8.0 Community: 컨테이너 내부 전용 `127.0.0.1:27017`에서 실행
- 예약 알림 작업: 기본 5분 간격으로 실행
- Supervisor: 위 프로세스들을 시작하고 비정상 종료 시 재시작

MongoDB 포트는 호스트에 공개하지 않습니다. 호스트의 3000 포트만 컨테이너의 nginx 3000 포트에 연결합니다.

## 1. 사전 준비

Windows 11에 Docker Desktop을 설치하고 Linux 컨테이너 모드로 실행합니다. PowerShell에서 다음 명령으로 Docker가 준비되었는지 확인합니다.

```powershell
docker version
```

이 문서의 모든 명령은 프로젝트 루트, 즉 `Dockerfile`과 `package.json`이 있는 현재 디렉터리에서 실행합니다.

## 2. 런타임 환경변수 파일 만들기

예제 파일을 Git에서 제외되는 `.env.docker`로 복사합니다.

```powershell
Copy-Item deployment/docker/roommate-project.env.example .env.docker
```

Better Auth 비밀키를 생성하고 예제의 자리표시자를 자동으로 교체합니다. 아래 방식은 PowerShell 5.1과 7에서 모두 사용할 수 있습니다.

```powershell
$SecretBytes = New-Object byte[] 32
$RandomGenerator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$RandomGenerator.GetBytes($SecretBytes)
$RandomGenerator.Dispose()
$BetterAuthSecret = [Convert]::ToBase64String($SecretBytes)
$EnvironmentText = Get-Content .env.docker -Raw
$EnvironmentText.Replace('REPLACE_WITH_A_RANDOM_SECRET', $BetterAuthSecret) | Set-Content .env.docker -Encoding ascii -NoNewline
```

로컬에서 `http://localhost:3000`으로 접속할 때는 예제의 `BETTER_AUTH_URL`을 그대로 사용합니다. 다른 호스트명, IP 주소 또는 HTTPS 도메인으로 접속한다면 `.env.docker`의 값을 브라우저에서 사용하는 공개 주소와 정확히 같게 변경해야 합니다.

실제 비밀키가 들어간 `.env.docker`는 `.gitignore` 규칙에 의해 Git에 포함되지 않습니다.

## 3. MongoDB 데이터 저장 경로 준비

다음 예시는 호스트의 `C:\docker-data\roommate-project\mongodb`에 MongoDB 데이터를 저장합니다. 원하는 절대 경로로 변경해도 됩니다.

```powershell
$MongoDataPath = 'C:\docker-data\roommate-project\mongodb'
New-Item -ItemType Directory -Force -Path $MongoDataPath
```

컨테이너 내부의 `/var/lib/mongodb`를 이 경로에 바인드 마운트합니다. 따라서 컨테이너를 중지하거나 삭제해도 이 Windows 폴더를 직접 삭제하지 않는 한 데이터는 유지됩니다.

Docker Desktop에서 드라이브 공유 또는 폴더 접근 권한 요청이 표시되면 위 경로에 대한 접근을 허용해야 합니다.

## 4. 이미지 빌드

현재 디렉터리의 프로젝트를 이미지에 복사하여 빌드합니다.

```powershell
docker build --tag roommate-project:ubuntu24.04 .
```

빌드 과정은 Ubuntu 24.04 위에 nginx, Node.js 22, MongoDB 8.0 Community Server, Supervisor를 설치합니다. 이어서 `package-lock.json`을 기준으로 `npm ci`를 실행하고 Next.js 프로덕션 빌드를 생성합니다. 애플리케이션 구동에 필요하지 않은 MongoDB Shell과 별도 데이터베이스 도구는 이미지 크기를 줄이기 위해 설치하지 않습니다.

소스 코드나 `package-lock.json`이 변경되면 이미지를 다시 빌드해야 합니다. 캐시를 완전히 무시하고 다시 만들 필요가 있을 때만 다음 명령을 사용합니다.

```powershell
docker build --no-cache --tag roommate-project:ubuntu24.04 .
```

## 5. 컨테이너 생성 및 실행

PowerShell 세션을 새로 열었다면 MongoDB 경로 변수를 다시 선언합니다.

```powershell
$MongoDataPath = 'C:\docker-data\roommate-project\mongodb'
```

컨테이너를 백그라운드로 실행합니다.

```powershell
docker run --detach `
    --name roommate-project `
    --publish 3000:3000 `
    --mount "type=bind,source=$MongoDataPath,target=/var/lib/mongodb" `
    --env-file .env.docker `
    --restart unless-stopped `
    roommate-project:ubuntu24.04
```

브라우저에서 `http://localhost:3000`을 엽니다. nginx가 받은 요청을 내부의 Next.js 서버로 전달합니다.

최초 실행 후 애플리케이션용 MongoDB 인덱스를 생성합니다.

```powershell
docker exec roommate-project npm run indexes
```

개발용 초기 데이터가 필요할 때만 다음 명령을 실행합니다. 운영 데이터에는 `seed` 명령을 실행하지 마십시오.

```powershell
docker exec roommate-project npm run seed
```

## 6. 상태와 로그 확인

실행 중인 컨테이너와 포트 상태를 확인합니다.

```powershell
docker ps --filter name=roommate-project
docker inspect --format '{{.State.Health.Status}}' roommate-project
```

전체 로그를 계속 확인합니다.

```powershell
docker logs --follow roommate-project
```

컨테이너 내부의 프로세스 상태를 확인합니다.

```powershell
docker exec roommate-project supervisorctl status
```

컨테이너 내부에서 직접 확인해야 할 때는 Bash를 실행합니다.

```powershell
docker exec -it roommate-project bash
```

## 7. 중지, 시작, 재시작

컨테이너를 중지해도 컨테이너와 MongoDB 데이터는 남아 있습니다.

```powershell
docker stop roommate-project
```

기존 컨테이너를 다시 시작합니다.

```powershell
docker start roommate-project
```

실행 중인 컨테이너를 즉시 재시작합니다.

```powershell
docker restart roommate-project
```

Docker Desktop 또는 Windows가 재시작되어도 `--restart unless-stopped` 정책에 따라 사용자가 직접 중지하지 않은 컨테이너는 자동으로 다시 시작됩니다.

## 8. 컨테이너 삭제와 동일 데이터로 재생성

컨테이너를 정상 중지한 뒤 삭제합니다.

```powershell
docker stop roommate-project
docker rm roommate-project
```

컨테이너 삭제는 `$MongoDataPath`의 파일을 삭제하지 않습니다. 같은 `--mount` 설정으로 5절의 `docker run` 명령을 다시 실행하면 기존 MongoDB 데이터를 그대로 사용합니다.

새 소스가 반영된 이미지로 교체하는 일반적인 순서는 다음과 같습니다.

```powershell
docker build --tag roommate-project:ubuntu24.04 .
docker stop roommate-project
docker rm roommate-project
$MongoDataPath = 'C:\docker-data\roommate-project\mongodb'
docker run --detach `
    --name roommate-project `
    --publish 3000:3000 `
    --mount "type=bind,source=$MongoDataPath,target=/var/lib/mongodb" `
    --env-file .env.docker `
    --restart unless-stopped `
    roommate-project:ubuntu24.04
docker exec roommate-project npm run indexes
```

## 9. 이미지 삭제

해당 이미지를 사용하는 컨테이너를 먼저 삭제한 뒤 이미지를 삭제합니다.

```powershell
docker image rm roommate-project:ubuntu24.04
```

이미지만 삭제해도 Windows 호스트의 MongoDB 데이터 경로는 유지됩니다.

## 10. MongoDB 데이터까지 완전히 초기화

다음 작업은 기존 회원, 가구, 게시글, 집안일 등 모든 MongoDB 데이터를 복구하기 어렵게 삭제합니다. 정말 새 데이터베이스가 필요할 때만, 컨테이너를 먼저 중지하고 삭제한 뒤 Windows 탐색기에서 `$MongoDataPath`로 지정한 정확한 폴더의 내용만 삭제하십시오.

평소 업데이트, 컨테이너 재생성 또는 이미지 재빌드에서는 MongoDB 데이터 폴더를 삭제할 필요가 없습니다.

## 구성 파일 위치

- `Dockerfile`: Ubuntu 패키지 설치, 프로젝트 복사, `npm ci`, Next.js 빌드
- `.dockerignore`: 이미지 빌드에 필요 없는 로컬 파일 제외
- `deployment/docker/nginx.conf`: 외부 3000 포트와 내부 Next.js 프록시
- `deployment/docker/supervisord.conf`: MongoDB, Next.js, 알림 작업, nginx 프로세스 관리
- `deployment/docker/docker-entrypoint.sh`: MongoDB 저장 경로 권한 준비
- `deployment/docker/healthcheck.sh`: 네 프로세스, MongoDB 응답, HTTP 응답 상태 확인
- `deployment/docker/notifications-loop.sh`: 예약 알림 작업 반복 실행
- `deployment/docker/roommate-project.env.example`: 런타임 환경변수 예제

## 운영 시 주의사항

- MongoDB는 이 컨테이너의 loopback 주소에만 바인딩되며 포트 27017을 호스트에 공개하지 않습니다.
- 현재 단일 컨테이너 구성에서는 MongoDB 자체 인증을 활성화하지 않았습니다. 포트 27017을 절대로 호스트에 게시하지 말고, 더 강한 격리가 필요한 운영 환경에서는 MongoDB를 별도 서비스로 분리한 뒤 인증을 구성하십시오.
- 현재 구성은 요청대로 여러 서비스를 하나의 컨테이너에 넣은 단일 호스트 구성입니다. 여러 컨테이너나 서버로 확장할 때는 MongoDB와 애플리케이션을 분리하고 인증, 백업, 공유 캐시를 별도로 설계해야 합니다.
- 외부에 공개할 때는 앞단에 HTTPS 종단점을 구성하고 `BETTER_AUTH_URL`을 실제 `https://` 주소로 변경하십시오.
- MongoDB 바인드 마운트 경로는 별도로 정기 백업하십시오. 바인드 마운트는 컨테이너 삭제에 따른 데이터 손실을 막아 주지만 디스크 장애나 사용자의 파일 삭제까지 보호하지는 않습니다.
- `.env.docker`를 Git에 커밋하거나 다른 사람에게 전달하지 마십시오.
