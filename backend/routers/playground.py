from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from database import get_db
from repositories.agent_repository import AgentRepository
from services.rag_service import RAGService

router = APIRouter()


class PlaygroundQueryRequest(BaseModel):
    query: str


class PlaygroundResponse(BaseModel):
    response: str
    sources: list


@router.post("/tenants/{tenant_id}/agents/{agent_id}/playground/query")
async def playground_query(
    tenant_id: str,
    agent_id: str,
    request: PlaygroundQueryRequest,
    db: AsyncSession = Depends(get_db)
):
    """Execute a query in the playground"""
    # Verify agent exists and belongs to tenant
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    # Execute RAG query
    rag_service = RAGService(db)
    result = await rag_service.query_agent(agent_id, request.query)
    
    # Store conversation
    await rag_service.store_conversation(
        agent_id, 
        request.query, 
        result["response"], 
        result["sources"]
    )
    
    return PlaygroundResponse(
        response=result["response"],
        sources=result["sources"]
    )
