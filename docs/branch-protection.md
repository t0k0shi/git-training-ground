# main ブランチ保護の設定手順

`main` ブランチを守る 3 層構造（[ADR-0011](./adr/0011-guard-changed-files-on-pull-request-target.md)）のうち、第 3 層「ブランチ保護」の設定手順です。
ブランチ保護はリポジトリの管理者が GitHub 上で設定します（コードからは適用されません）。

| 層 | 仕組み | 役割 |
|---|---|---|
| 1 | `.github/workflows/guard-files.yml` | 初心者に「何を変えてはいけないか」を日本語で返す |
| 2 | `.github/CODEOWNERS` | `data/contributors.json` 以外の変更で、オーナーにレビューを自動で依頼する |
| 3 | ブランチ保護（本書） | PR 必須、必須チェック、強制 push 禁止 |

層 2 はレビューの依頼だけで、承認がなくてもマージは止まりません。理由は「承認を必須にしない理由」を見てください。

## 設定する内容

- Pull Request 必須（承認は 0 件でよい）
- PR を最新の `main` に合わせてからマージする
- レビューのスレッドをすべて解決してからマージする
- 必須ステータスチェック: `guard-files`、`validate`、`test`、`e2e`、`merge-guard`
- 強制 push の禁止、ブランチ削除の禁止
- 管理者（オーナー）は例外とする。CI の障害などで必須チェックが動かないときに備えるため

## 事前準備

`contribution-welcome` ラベルを作成します（未作成の場合）。

```bash
./scripts/init-labels.sh t0k0shi/git-training-ground
```

必須チェックは、一度でも実行されたチェック名しか検索で選べません。
`guard-files` を選べるようにするため、先にこの変更を `main` にマージし、何か PR を 1 件出してチェックを走らせておいてください。

## 手順 A: GitHub の画面から設定する

1. リポジトリの **Settings** > **Branches** を開く
2. **Add branch ruleset**（または **Add classic branch protection rule**）を選び、対象ブランチを `main` にする
3. 次を有効にする
   - **Require a pull request before merging**
     - Required approvals: `0`（**Require review from Code Owners** は有効にしない）
     - **Require conversation resolution before merging**
   - **Require status checks to pass before merging**
     - 検索して次の 5 つを追加: `guard-files`、`validate`、`test`、`e2e`、`merge-guard`
     - **Require branches to be up to date before merging**
   - **Block force pushes**
   - **Restrict deletions**（classic では「Allow deletions」を無効のままにする）
4. オーナーを例外にする
   - ruleset の場合: **Bypass list** に **Repository admin** を追加する
   - classic の場合: **Do not allow bypassing the above settings** を**有効にしない**
5. **Create** / **Save changes** を押す

## 手順 B: `gh api` で設定する

classic branch protection API で、上記と同じ設定を一括で適用します。
実行にはリポジトリ管理者の権限でログインした `gh` が必要です。

```bash
gh api -X PUT repos/t0k0shi/git-training-ground/branches/main/protection \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["guard-files", "validate", "test", "e2e", "merge-guard"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0,
    "require_code_owner_reviews": false,
    "dismiss_stale_reviews": false
  },
  "required_conversation_resolution": true,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

設定を確認するには次を実行します。

```bash
gh api repos/t0k0shi/git-training-ground/branches/main/protection \
  --jq '{checks: .required_status_checks.contexts, strict: .required_status_checks.strict, approvals: .required_pull_request_reviews.required_approving_review_count, conversations: .required_conversation_resolution.enabled, force_push: .allow_force_pushes.enabled, deletions: .allow_deletions.enabled}'
```

## `pull_request_target` を許可する Actions ポリシー

GitHub は、公開リポジトリの `pull_request_target` を既定で禁止しています。許可しないと `guard-files` が `startup_failure` になり、必須チェックの結果が返らないため、すべての PR がマージできなくなります（2026-12 に発生）。
そのため、次の 2 つのワークフローだけを許可しています（2026-12-31 設定）。

| ワークフロー | `pull_request_target` が必要な理由 |
|---|---|
| `guard-files.yml` | PR 側から検査を書き換えられないようにする（[ADR-0011](./adr/0011-guard-changed-files-on-pull-request-target.md)） |
| `pr-comment.yml` | Fork からの PR にコメントを書く |

画面では **Settings** > **Actions** > **Policies** で確認できます。`gh api` で作る場合:

```bash
gh api -X POST -H "X-GitHub-Api-Version: 2026-03-10" \
  repos/t0k0shi/git-training-ground/actions/policies --input - <<'JSON'
{
  "name": "Allow pull_request_target for guard-files and pr-comment",
  "enforcement": "active",
  "conditions": {
    "workflow_path": {
      "include": [".github/workflows/guard-files.yml", ".github/workflows/pr-comment.yml"],
      "exclude": []
    }
  },
  "rules": [
    { "type": "restrict_action_events", "parameters": { "allowed_events": ["pull_request_target"] } }
  ]
}
JSON
```

`pull_request_target` を使うワークフローを足すとき、またはファイル名を変えるときは、このポリシーも直してください。対象にしてよいのは、PR のコードを checkout も実行もしないワークフローだけです（[ADR-0007](./adr/0007-use-pull-request-target-for-ai-review.md)）。

## 注意事項

### `validate` を必須チェックにする理由

`validate`（`validate-pr.yml`）は、`contributors.json` の形式・重複・既存エントリの削除・追加数を確かめます。
必須でないと、validate が失敗していてもマージでき、誤ったデータが main に入ります（PR #63 で、2 回目の参加の `+2` の付け忘れがマージできる状態になった）。
全 PR で動き、`contributors.json` を変更していない PR では検証を飛ばして成功にするため、必須にしてもほかの PR は止まりません。

### 承認を必須にしない理由

`main` にマージできるのは、書き込み権限のあるオーナー 1 人だけです。参加者は Fork から PR を出すので、自分ではマージできません。オーナーが内容を見てマージすること自体が、承認の代わりになります。
承認を必須にすると、オーナーは自分の PR を承認できないので、毎回、管理者の権限で保護を飛ばすことになります。すると必須チェックも一緒に飛ばせてしまいます。

書き込み権限のある人を増やすときは、承認 1 件と **Require review from Code Owners** を有効にしてください。

オーナーは管理者なので保護を飛ばせますが、自分の PR でも必須チェックがすべて通ってからマージしてください。

### 動作確認

設定後、サブアカウントから次の PR を出して確認します。

1. `app/` 配下のファイルを変えた PR: `guard-files` が失敗し、日本語のメッセージが出る
2. `contribution-welcome` ラベル付きの Issue を `Closes #番号` で参照した PR: `guard-files` が通り、オーナーにレビューが依頼される
3. `data/contributors.json` だけを変えた PR: すべてのチェックが通る
