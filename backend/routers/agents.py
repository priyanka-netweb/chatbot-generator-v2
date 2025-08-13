from fastapi import APIRouter, HTTPException, Depends, Form, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel

from database import get_db
from repositories.agent_repository import AgentRepository
from repositories.tenant_repository import TenantRepository
from services.agent_service import AgentService
from models.agent import Agent

router = APIRouter()


class CreateAgentRequest(BaseModel):
    name: str
    description: Optional[str] = None
    system_prompt: str
    model: str = "gpt-3.5-turbo"
    temperature: int = 70
    max_tokens: int = 500
    require_citations: bool = True


class UpdateAgentRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    system_prompt: Optional[str] = None
    model: Optional[str] = None
    temperature: Optional[int] = None
    max_tokens: Optional[int] = None
    require_citations: Optional[bool] = None
    status: Optional[str] = None


class AgentConfigRequest(BaseModel):
    model: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None
    require_citations: Optional[bool] = None


@router.get("/tenants/{tenant_id}/agents")
async def list_agents(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """List all agents for a tenant"""
    # Verify tenant exists
    tenant_repo = TenantRepository(db)
    if not await tenant_repo.get_by_id(tenant_id):
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    agent_repo = AgentRepository(db)
    agents = await agent_repo.get_by_tenant_id(tenant_id)
    
    return agents


@router.get("/tenants/{tenant_id}/agents/{agent_id}")
async def get_agent(tenant_id: str, agent_id: str, db: AsyncSession = Depends(get_db)):
    """Get specific agent"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    return agent


@router.post("/tenants/{tenant_id}/agents")
async def create_agent(
    tenant_id: str, 
    request: CreateAgentRequest, 
    db: AsyncSession = Depends(get_db)
):
    """Create a new agent"""
    # Verify tenant exists
    tenant_repo = TenantRepository(db)
    if not await tenant_repo.get_by_id(tenant_id):
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    agent_service = AgentService(db)
    agent = await agent_service.create_agent(tenant_id, request)
    
    return agent


@router.patch("/tenants/{tenant_id}/agents/{agent_id}")
async def update_agent(
    tenant_id: str,
    agent_id: str,
    request: UpdateAgentRequest,
    db: AsyncSession = Depends(get_db)
):
    """Update agent"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_service = AgentService(db)
    updated_agent = await agent_service.update_agent(agent_id, request)
    
    return updated_agent


@router.delete("/tenants/{tenant_id}/agents/{agent_id}")
async def delete_agent(
    tenant_id: str,
    agent_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Delete agent"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_service = AgentService(db)
    await agent_service.delete_agent(agent_id)
    
    return {"message": "Agent deleted successfully"}


@router.get("/tenants/{tenant_id}/agents/{agent_id}/config")
async def get_agent_config(
    tenant_id: str,
    agent_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get agent configuration"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    config = {
        "model": agent.model,
        "temperature": agent.temperature / 100.0,  # Convert to 0-1 range
        "maxTokens": agent.max_tokens,
        "systemPrompt": agent.system_prompt,
        "requireCitations": agent.require_citations,
    }
    
    return config


@router.patch("/tenants/{tenant_id}/agents/{agent_id}/config")
async def update_agent_config(
    tenant_id: str,
    agent_id: str,
    request: AgentConfigRequest,
    db: AsyncSession = Depends(get_db)
):
    """Update agent configuration"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    # Convert temperature back to 0-100 range if provided
    update_data = request.dict(exclude_unset=True)
    if "temperature" in update_data:
        update_data["temperature"] = int(update_data["temperature"] * 100)
    
    agent_service = AgentService(db)
    updated_agent = await agent_service.update_agent_config(agent_id, update_data)
    
    return updated_agent


@router.get("/tenants/{tenant_id}/agents/{agent_id}/sources")
async def get_agent_sources(
    tenant_id: str,
    agent_id: str,
    db: AsyncSession = Depends(get_db)
):
    """Get agent data sources"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_service = AgentService(db)
    sources = await agent_service.get_agent_sources(agent_id)
    
    return sources


@router.post("/tenants/{tenant_id}/agents/{agent_id}/ingest")
async def ingest_data(
    tenant_id: str,
    agent_id: str,
    files: List[UploadFile] = File(None),
    text_content: Optional[str] = Form(None),
    urls: Optional[str] = Form(None),  # JSON string of URLs
    db: AsyncSession = Depends(get_db)
):
    """Ingest data into agent"""
    agent_repo = AgentRepository(db)
    agent = await agent_repo.get_by_id(agent_id)
    
    if not agent or str(agent.tenant_id) != tenant_id:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent_service = AgentService(db)
    result = await agent_service.ingest_data(
        agent_id, 
        files=files, 
        text_content=text_content, 
        urls=urls
    )
    
    return result
