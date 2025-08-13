from typing import List, Dict, Any, Optional
import chromadb
from chromadb.config import Settings
import openai
import cohere
import numpy as np
from config import settings
import logging

logger = logging.getLogger(__name__)


class VectorService:
    def __init__(self):
        # Initialize ChromaDB client
        self.chroma_client = chromadb.HttpClient(
            host=settings.chroma_host,
            port=settings.chroma_port,
            settings=Settings(allow_reset=True, anonymized_telemetry=False)
        )
        
        # Initialize embedding providers
        self.openai_client = None
        self.cohere_client = None
        
        if settings.openai_api_key:
            openai.api_key = settings.openai_api_key
            self.openai_client = openai
        
        if settings.cohere_api_key:
            self.cohere_client = cohere.Client(settings.cohere_api_key)

    def get_collection_name(self, tenant_id: str, agent_id: str) -> str:
        """Get collection name with tenant isolation"""
        return f"tenant_{tenant_id}_agent_{agent_id}"

    async def get_or_create_collection(self, tenant_id: str, agent_id: str):
        """Get or create a collection for an agent with tenant isolation"""
        collection_name = self.get_collection_name(tenant_id, agent_id)
        
        try:
            collection = self.chroma_client.get_collection(collection_name)
        except Exception:
            # Collection doesn't exist, create it
            collection = self.chroma_client.create_collection(
                name=collection_name,
                metadata={"tenant_id": tenant_id, "agent_id": agent_id}
            )
        
        return collection

    async def generate_embeddings(
        self, 
        texts: List[str], 
        provider: str = "openai"
    ) -> List[List[float]]:
        """Generate embeddings for text chunks"""
        if provider == "openai" and self.openai_client:
            return await self._generate_openai_embeddings(texts)
        elif provider == "cohere" and self.cohere_client:
            return await self._generate_cohere_embeddings(texts)
        else:
            # Fallback to OpenAI if available
            if self.openai_client:
                return await self._generate_openai_embeddings(texts)
            else:
                raise ValueError("No embedding provider available")

    async def _generate_openai_embeddings(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings using OpenAI"""
        try:
            response = await self.openai_client.embeddings.acreate(
                model="text-embedding-ada-002",
                input=texts
            )
            return [data.embedding for data in response.data]
        except Exception as e:
            logger.error(f"Error generating OpenAI embeddings: {e}")
            raise

    async def _generate_cohere_embeddings(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings using Cohere"""
        try:
            response = self.cohere_client.embed(
                texts=texts,
                model="embed-english-v2.0"
            )
            return response.embeddings
        except Exception as e:
            logger.error(f"Error generating Cohere embeddings: {e}")
            raise

    async def store_embeddings(
        self,
        tenant_id: str,
        agent_id: str,
        data_source_id: str,
        chunks: List[str],
        embeddings: List[List[float]]
    ) -> bool:
        """Store embeddings in ChromaDB with metadata"""
        try:
            collection = await self.get_or_create_collection(tenant_id, agent_id)
            
            # Prepare documents for storage
            ids = [f"{data_source_id}_{i}" for i in range(len(chunks))]
            metadatas = [
                {
                    "tenant_id": tenant_id,
                    "agent_id": agent_id,
                    "data_source_id": data_source_id,
                    "chunk_index": i,
                    "text_length": len(chunk)
                }
                for i, chunk in enumerate(chunks)
            ]
            
            # Add to collection
            collection.add(
                ids=ids,
                embeddings=embeddings,
                documents=chunks,
                metadatas=metadatas
            )
            
            logger.info(f"Stored {len(chunks)} chunks for agent {agent_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error storing embeddings: {e}")
            raise

    async def similarity_search(
        self,
        tenant_id: str,
        agent_id: str,
        query: str,
        top_k: int = 5,
        min_similarity: float = 0.7
    ) -> List[Dict[str, Any]]:
        """Perform similarity search in the vector database"""
        try:
            collection = await self.get_or_create_collection(tenant_id, agent_id)
            
            # Generate query embedding
            query_embeddings = await self.generate_embeddings([query])
            query_embedding = query_embeddings[0]
            
            # Search for similar chunks
            results = collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                include=["documents", "metadatas", "distances"]
            )
            
            # Format results
            search_results = []
            if results["documents"] and len(results["documents"]) > 0:
                documents = results["documents"][0]
                metadatas = results["metadatas"][0]
                distances = results["distances"][0]
                
                for doc, metadata, distance in zip(documents, metadatas, distances):
                    # Convert distance to similarity score (ChromaDB uses cosine distance)
                    similarity = 1 - distance
                    
                    if similarity >= min_similarity:
                        search_results.append({
                            "content": doc,
                            "metadata": metadata,
                            "similarity": similarity,
                            "data_source_id": metadata.get("data_source_id"),
                        })
            
            return search_results
            
        except Exception as e:
            logger.error(f"Error performing similarity search: {e}")
            return []

    async def hybrid_search(
        self,
        tenant_id: str,
        agent_id: str,
        query: str,
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """Perform hybrid search combining vector and lexical search"""
        # Get vector search results
        vector_results = await self.similarity_search(
            tenant_id, agent_id, query, top_k
        )
        
        # For now, just return vector results
        # In a full implementation, this would also include BM25 lexical search
        # and merge/rerank the results
        return vector_results

    async def delete_data_source_embeddings(
        self,
        tenant_id: str,
        agent_id: str,
        data_source_id: str
    ) -> bool:
        """Delete all embeddings for a specific data source"""
        try:
            collection = await self.get_or_create_collection(tenant_id, agent_id)
            
            # Find all chunks for this data source
            results = collection.get(
                where={"data_source_id": data_source_id}
            )
            
            if results["ids"]:
                # Delete the chunks
                collection.delete(ids=results["ids"])
                logger.info(f"Deleted {len(results['ids'])} chunks for data source {data_source_id}")
            
            return True
            
        except Exception as e:
            logger.error(f"Error deleting embeddings: {e}")
            return False

    async def delete_agent_collection(
        self,
        tenant_id: str,
        agent_id: str
    ) -> bool:
        """Delete entire collection for an agent"""
        try:
            collection_name = self.get_collection_name(tenant_id, agent_id)
            self.chroma_client.delete_collection(collection_name)
            logger.info(f"Deleted collection for agent {agent_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting agent collection: {e}")
            return False

    async def get_collection_stats(
        self,
        tenant_id: str,
        agent_id: str
    ) -> Dict[str, Any]:
        """Get statistics about the agent's knowledge base"""
        try:
            collection = await self.get_or_create_collection(tenant_id, agent_id)
            count = collection.count()
            
            return {
                "total_chunks": count,
                "collection_name": self.get_collection_name(tenant_id, agent_id)
            }
            
        except Exception as e:
            logger.error(f"Error getting collection stats: {e}")
            return {"total_chunks": 0, "collection_name": ""}
