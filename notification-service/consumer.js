const amqp = require("amqplib");
const fs = require("fs");
const path = require("path");

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://rabbitmq:5672";
const QUEUE = "event_created";

const logDir = path.join(__dirname, "logs");
const logFile = path.join(logDir, "events.jsonl");

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function startConsumer() {
  while (true) {
    try {
      const connection = await amqp.connect(RABBITMQ_URL);
      const channel = await connection.createChannel();

      await channel.assertQueue(QUEUE, { durable: true });

      console.log("Notification service waiting for event messages...");

      channel.consume(QUEUE, (msg) => {
        if (msg !== null) {
          const content = msg.content.toString();
          const parsed = JSON.parse(content);

          console.log("Notification received:", parsed);

          const analyticalLog = {
            ingestion_time: new Date().toISOString(),
            source: "notification-service",
            payload: parsed
          };

          fs.appendFileSync(logFile, JSON.stringify(analyticalLog) + "\n");

          channel.ack(msg);
        }
      });

      break;
    } catch (error) {
      console.log("RabbitMQ not ready, retrying in 5 seconds...");
      await wait(5000);
    }
  }
}

startConsumer();
