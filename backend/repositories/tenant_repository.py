from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from typing import Optional, List
from uuid import UUID

from models.tenant import Tenant


class TenantRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, tenant_id: str) -> Optional[Tenant]:
        """Get tenant by ID"""
        try:
            query = select(Tenant).where(Tenant.id == UUID(tenant_id))
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception:
            return None

    async def get_by_slug(self, slug: str) -> Optional[Tenant]:
        """Get tenant by slug"""
        query = select(Tenant).where(Tenant.slug == slug)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def create(self, tenant_data: dict) -> Tenant:
        """Create a new tenant"""
        tenant = Tenant(**tenant_data)
        self.db.add(tenant)
        await self.db.commit()
        await self.db.refresh(tenant)
        return tenant

    async def update(self, tenant_id: str, updates: dict) -> Optional[Tenant]:
        """Update tenant"""
        query = update(Tenant).where(Tenant.id == UUID(tenant_id)).values(**updates)
        await self.db.execute(query)
        await self.db.commit()
        
        return await self.get_by_id(tenant_id)

    async def delete(self, tenant_id: str) -> bool:
        """Delete tenant"""
        query = delete(Tenant).where(Tenant.id == UUID(tenant_id))
        result = await self.db.execute(query)
        await self.db.commit()
        
        return result.rowcount > 0

    async def list_all(self, limit: int = 100, offset: int = 0) -> List[Tenant]:
        """List all tenants with pagination"""
        query = select(Tenant).limit(limit).offset(offset)
        result = await self.db.execute(query)
        return result.scalars().all()

    async def exists(self, tenant_id: str) -> bool:
        """Check if tenant exists"""
        tenant = await self.get_by_id(tenant_id)
        return tenant is not None
