from typing import Any, Generic, TypeVar, Optional, Dict
from pydantic import BaseModel, Field
from datetime import datetime

T = TypeVar("T")

class ErrorDetail(BaseModel):
    code: str = Field(..., description="Error code identifier")
    message: str = Field(..., description="Human readable error message")
    details: Optional[Any] = Field(None, description="Detailed validation errors or contextual information")

class ResponseMetadata(BaseModel):
    execution_time_ms: Optional[float] = Field(None, description="Time taken to process the request in ms")
    trace_id: Optional[str] = Field(None, description="Unique trace identifier for request")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    pagination: Optional[Dict[str, Any]] = Field(None, description="Pagination metadata if applicable")

class SuccessResponse(BaseModel, Generic[T]):
    success: bool = Field(default=True, description="Indicates if the request was successful")
    data: Optional[T] = Field(None, description="The primary response payload")
    meta: ResponseMetadata = Field(default_factory=ResponseMetadata, description="Request metadata")

class ErrorResponse(BaseModel):
    success: bool = Field(default=False, description="Indicates if the request was successful")
    error: ErrorDetail = Field(..., description="Error information")
    meta: ResponseMetadata = Field(default_factory=ResponseMetadata, description="Request metadata")

class PaginatedData(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    size: int
    pages: int
