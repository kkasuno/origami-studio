# Cloudflare 공개 배포 안내

이 저장소는 Cloudflare Workers의 GitHub 자동 배포용입니다.

## GitHub에 올리기

`origami-studio-github-upload` 폴더 안의 파일과 폴더를 전부 선택하여
GitHub의 `kkasuno/origami-studio` 저장소 업로드 화면에 넣습니다.

- `Commit message`: `Initial upload`
- `Commit directly to the main branch` 선택
- `Commit changes` 클릭

## Cloudflare에 연결하기

1. Cloudflare 대시보드에서 `Workers & Pages`를 엽니다.
2. `Create` 또는 `Import a repository`를 선택합니다.
3. GitHub 계정을 연결하고 `kkasuno/origami-studio` 저장소를 허용합니다.
4. Production branch는 `main`으로 설정합니다.
5. 아래 명령을 입력합니다.

   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`

6. 저장 후 첫 배포가 끝날 때까지 기다립니다.

이후에는 `main` 브랜치에 변경 사항이 올라올 때마다 자동으로 다시 배포됩니다.
