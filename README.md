# Lightweight Lakehouse Logging System

## Student Information
Name: Hanan  
Resource Name: n565-s3  
Course: CE408L Cloud Computing Lab  
Exam: Final Term Exam - Lightweight Lakehouse Logging  

## Project Overview
This project implements a lightweight backend system for an event management platform. It uses microservices architecture with REST APIs, JWT authentication, PostgreSQL database storage, RabbitMQ asynchronous messaging, Docker Compose containerized deployment, and JSON-based event logging for analytical/lakehouse-style ingestion.

## System Architecture
The system contains the following services:

1. Authentication Service
   - Provides user registration
   - Provides user login
   - Generates JWT token

2. Event Service
   - Allows authenticated users to create events
   - Allows authenticated users to view events
   - Publishes event creation messages to RabbitMQ

3. Notification Service
   - Consumes event messages asynchronously from RabbitMQ
   - Stores consumed events in JSONL format

4. PostgreSQL
   - Stores users and events

5. RabbitMQ
   - Provides message queue communication between services

## Technologies Used
- Google Cloud Compute Engine
- Ubuntu
- Node.js
- Express.js
- PostgreSQL
- RabbitMQ
- Docker
- Docker Compose
- JWT Authentication
- JSONL Log Storage

## API Endpoints

### Authentication Service
Base URL:

```text
http://localhost:3000
