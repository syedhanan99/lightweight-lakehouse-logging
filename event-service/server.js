const express = require("express");
const jwt = require("jsonwebtoken");
const amqp = require("amqplib");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const JWT_SECRET = process.env.JWT_SECRET || "mysecretkey";
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://rabbitmq:5672";

let channel;

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function connectRabbitMQ() {
  while (true) {
    try {
      const connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      await channel.assertQueue("event_created", { durable: true });
      console.log("Connected to RabbitMQ");
      break;
    } catch (error) {
      console.log("RabbitMQ not ready, retrying in 5 seconds...");
      await wait(5000);
    }
  }
}

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      description TEXT,
      location VARCHAR(150),
      created_by INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("Events table ready");
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token required" });
  }

  jwt.verify(token, JWT_SECRET, (error, user) => {
    if (error) {
      return res.status(403).json({ message: "Invalid token" });
    }

    req.user = user;
    next();
  });
}

app.get("/", (req, res) => {
  res.json({
    service: "Event Service",
    status: "running"
  });
});

app.post("/events", authenticateToken, async (req, res) => {
  try {
    const { title, description, location } = req.body;

    const result = await pool.query(
      "INSERT INTO events (title, description, location, created_by) VALUES ($1, $2, $3, $4) RETURNING *",
      [title, description, location, req.user.id]
    );

    const event = result.rows[0];

    const message = {
      type: "EVENT_CREATED",
      event: event,
      createdAt: new Date().toISOString()
    };

    channel.sendToQueue(
      "event_created",
      Buffer.from(JSON.stringify(message)),
      { persistent: true }
    );

    res.status(201).json({
      message: "Event created successfully",
      event: event
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

app.get("/events", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM events ORDER BY created_at DESC"
    );

    res.json({
      message: "Events fetched successfully",
      events: result.rows
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

async function startService() {
  await initDb();
  await connectRabbitMQ();

  app.listen(process.env.PORT || 3001, () => {
    console.log("Event service running on port 3001");
  });
}

startService();
