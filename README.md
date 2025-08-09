# cloud-event-notifier-05

Azure Functions (Azure Queue Storage trigger)  
Azure Queue Storageにメッセージを送るとSlackに通知を送るサンプル  
（100本ノックの第5弾）

---

## 🚀 機能概要

- Azure Queue Storageにメッセージを送るとSlackに通知を送信します。

## 📦 ディレクトリ構成

```
cloud-event-notifier-05/
├── src/functions/
│   └── NotifyQueue.ts       # Azure Queue Storage関数本体
├── package.json
├── host.json
├── tsconfig.json
├── local.settings.json       # Azure Functions ローカル設定
└── README.md
```

## 🚧 作成方法
1. プロジェクト作成・関数の定義
```bash
mkdir cloud-event-notifier-05 && cd cloud-event-notifier-05
func init . --worker-runtime node --language typescript
npm install @azure/functions axios
```

```
func new --name NotifyQueue --template "Azure Queue Storage trigger"
```

2. 関数コードを作成  
コードは`NotifyQueue.ts`を参考にしてください。

3. ローカルの環境変数を設定
```json
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "UseDevelopmentStorage=true",
    "FUNCTIONS_WORKER_RUNTIME": "node",
    "SLACK_WEBHOOK_URL": "https://hooks.slack.com/services/XXXX/XXXX/XXXX"
  }
}
```
## 💻 ローカルで動作確認
1. DockerでAzuriteを起動する
```bash
docker run -p 10000:10000 -p 10001:10001 -p 10002:10002 \
    mcr.microsoft.com/azure-storage/azurite
```

2. AzuriteでローカルQueueを作成する。
```bash
az storage queue create \
  --name notify-queue \
  --connection-string "DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1;QueueEndpoint=http://127.0.0.1:10001/devstoreaccount1;TableEndpoint=http://127.0.0.1:10002/devstoreaccount1;"
```

3. ローカルなQueueにメッセージを投入する
```bash
az storage message put \
  --queue-name notify-queue \
  --content 'Hello from plain text!' \
  --connection-string 'DefaultEndpointsProtocol=http;AccountName=devstoreaccount1;AccountKey=Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==;BlobEndpoint=http://127.0.0.1:10000/devstoreaccount1;QueueEndpoint=http://127.0.0.1:10001/devstoreaccount1;TableEndpoint=http://127.0.0.1:10002/devstoreaccount1;'
```

✨ここでSlackに通知が送られる

## ☁️ デプロイして動作確認
1. Azure上で関数アプリを作成
```bash
az functionapp create \
--resource-group <rg_name> \
--consumption-plan-location japaneast \
--runtime node \
--runtime-version 22 \
--functions-version 4 \
--name func-cloud-notifier-05-dev \
--storage-account <storage_account_name>
```

2. Azure上に関数アプリをデプロイ
```bash
func azure functionapp publish func-cloud-notifier-05-dev
```

3. AzureのQueue Storageにメッセージを追加
```bash
az storage message put \
--queue-name notify-queue \
--content '青藍泰斗と佐賀北の試合めっちゃ熱いね！' \
--connection-string "$接続文字列"
```
✅ 接続文字列の取得
```bash
az storage account show-connection-string \
> -g <リソースグループ名> \
> -n <ストレージアカウント名> \
> -o tsv
```

✨Slack通知例:
```bash
📣 Queueメッセージ: 青藍泰斗と佐賀北の試合めっちゃ熱いね！
```

---
## ミスったこと
* ローカルなキューにメッセージを投入してもSlackに通知が送られなかった。
```bash
 Message has reached MaxDequeueCount of 5. Moving message to queue 'notify-queue-poison'.
```
メッセージ投入実施後に「notify-queue-poison」というQueueにメッセージが送られたことが表示された。

**【原因】**
- 「キューの中身はBase64前提で取りに行く」設定になっていた。
```bash
func start --verbose
...
[2025-08-09T08:13:09.551Z] QueuesOptions
[2025-08-09T08:13:09.551Z] {
[2025-08-09T08:13:09.551Z]   "BatchSize": 16,
[2025-08-09T08:13:09.551Z]   "NewBatchThreshold": 64,
[2025-08-09T08:13:09.551Z]   "MaxPollingInterval": "00:00:02",
[2025-08-09T08:13:09.551Z]   "MaxDequeueCount": 5,
[2025-08-09T08:13:09.551Z]   "VisibilityTimeout": "00:00:00",
[2025-08-09T08:13:09.551Z]   "MessageEncoding": "Base64"
[2025-08-09T08:13:09.551Z] }
```
このコマンドを実行したときにQueueOptionsの"MessageEncoding"が"Base64"になっていた。

```json
...
  "extensions": {
    "queues": {
      "messageEncoding": "none",  // ここ！
      "maxDequeueCount": 5,
      "visibilityTimeout": "00:00:10"
    }
  }
```
`messageEncoding`の値を`"none"`にして再度
```bash
npm run build
func start
```
実行！
コレで通知がいくようになりました！

## 参考資料
* キューストレージをAzuriteを使ってテストする  
🔗: https://learn.microsoft.com/ja-jp/azure/storage/common/storage-use-azurite?tabs=docker-hub%2Cqueue-storage