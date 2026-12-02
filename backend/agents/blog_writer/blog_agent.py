"""Blog Writer Agent — LangChain-based blog post generator."""
from langchain_groq import ChatGroq
from core.config import settings


def write_blog(topic: str) -> str:
    llm = ChatGroq(api_key=settings.GROQ_API_KEY, model=settings.GROQ_MODEL)
    prompt = (
        f"Write a well-structured, engaging blog post about: {topic}\n\n"
        "Include: a catchy title, introduction, 3-4 sections with headers, and a conclusion.\n"
        "Keep it between 400-600 words."
    )
    response = llm.invoke(prompt)
    return response.content
