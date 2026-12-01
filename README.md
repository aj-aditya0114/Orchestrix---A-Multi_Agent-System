# Unified Multi-Agent System

A LangGraph-orchestrated backend that routes tasks to heterogeneous AI agents (LangGraph, LangChain, CrewAI, or HTTP) with a React frontend.

## Project Structure

```
unified-multi-agent-system/
├── backend/          # FastAPI + LangGraph orchestration
│   ├── main.py
│   ├── api/          # Route handlers
│   ├── orchestrator/ # LangGraph graph, state, nodes, routing
│   ├── registry/     # Agent registration & discovery
│   ├── dispatcher/   # Framework adapters (LangGraph, LangChain, CrewAI, HTTP)
│   ├── agents/       # Individual agent implementations
│   ├── schemas/      # Pydantic request/response models
│   ├── services/     # Business logic layer
│   ├── database/     # SQLAlchemy models & session
│   └── core/         # Config, security, logging
├── frontend/         # React (Vite) application
└── docker-compose.yml
```

## Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Docker
```bash
docker-compose up --build
```
