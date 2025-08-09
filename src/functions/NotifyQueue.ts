import { app, InvocationContext } from "@azure/functions";
import axios from "axios";

// src/functions/NotifyQueue.ts の先頭に置く
process.on('uncaughtException', (e) => {
  // eslint-disable-next-line no-console
  console.error('UNCUGHT', e);
});
process.on('unhandledRejection', (e) => {
  // eslint-disable-next-line no-console
  console.error('UNHANDLED', e);
});

const queueName = "notify-queue";
const storageConnection = "AzureWebJobsStorage"

export async function NotifyQueue(message: unknown, context: InvocationContext): Promise<void>{
  const webhook = process.env.SLACK_WEBHOOK_URL;
  if(!webhook) {
    context.error("SLACK_WEBHOOK_URL が未設定");
    return;
  }

  // QUEUEメッセージが文字列で来る想定。
  const text = typeof message === "string" ? message : JSON.stringify(message);

  try {
    await axios.post(webhook, {
      text: `📣 Queueメッセージ: ${text}`
    });
    context.log(`Sent to Slack: ${text}`);
  } catch (err) {
    context.error(`Slack通知失敗: ${err?.message ?? err}`);
  }
}

app.storageQueue("NotifyQueueTrigger", {
  queueName,
  connection: storageConnection,
  handler: NotifyQueue,
});