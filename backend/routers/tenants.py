from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from database import get_db
from repositories.tenant_repository import TenantRepository
from services.agent_service import AgentService

router = APIRouter()


@router.get("/tenants/{tenant_id}")
async def get_tenant(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """Get tenant by ID"""
    tenant_repo = TenantRepository(db)
    tenant = await tenant_repo.get_by_id(tenant_id)
    
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    
    return tenant


@router.get("/tenants/{tenant_id}/stats")
async def get_tenant_stats(tenant_id: str, db: AsyncSession = Depends(get_db)):
    """Get tenant statistics"""
    agent_service = AgentService(db)
    stats = await agent_service.get_tenant_stats(tenant_id)
    
    return stats
