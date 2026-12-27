from typing import Literal

from pydantic import BaseModel, Field


class Finding(BaseModel):
    title: str = Field(min_length=1)
    detail: str = Field(min_length=1)
    severity: Literal["High", "Medium", "Low"]
    line: int = Field(ge=1)


class LocalChecks(BaseModel):
    before: int = Field(ge=0)
    after: list[Finding]
