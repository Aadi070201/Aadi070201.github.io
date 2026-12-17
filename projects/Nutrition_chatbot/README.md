# Aadi-verse Nutrition Bot (RAG backend)

> **The source code is private.** I wrote all of the code in this project myself. If you would like to see it, email me at aadi070201@gmail.com and I will walk you through it or give you access.
>
> Try it live on my portfolio, [aadi070201.github.io](https://aadi070201.github.io/#lab).

A nutrition chatbot that answers **only from a curated knowledge base**, not from whatever the language model happens to remember. If the knowledge base doesn't cover a question, the bot says so instead of guessing.

This is the FastAPI backend. The chat UI is in [Chatbot_frontend](../Chatbot_frontend/).

## How it works

```
data/*.md ──► chunk (450 tokens, 50 overlap) ──► MiniLM embeddings ──► FAISS index
                                                                          │
question ──► retrieve top 20 ──► MMR re-rank, keep 6 ──► Llama 3.1 8B (Groq) ──► answer + sources
```

- **Knowledge base.** Twelve Markdown pages on macronutrients, vitamins, minerals, hydration, dietary patterns, life stages, weight management and common myths. They are compiled from the USDA Dietary Guidelines, NIH ODS fact sheets, WHO guidance and others (the sources are listed in the knowledge base).
- **Retrieval.** Local `all-MiniLM-L6-v2` embeddings and a cosine-similarity FAISS index. The 20 nearest chunks are narrowed to 6 with maximal marginal relevance (λ = 0.65), so the context is relevant without being repetitive. An optional cross-encoder reranker can be switched on.
- **Generation.** `llama-3.1-8b-instant` via Groq. The prompt allows only the retrieved context and asks the model to say when that context is not enough.
- **Answer.** The response includes the source chunks and their scores, so every answer can be checked.

## What I'd add next

- A small evaluation set of questions, to measure how often answers are actually supported by the returned sources
- Showing the sources in the frontend, not only in the API response

## Stack

Python, FastAPI, sentence-transformers, FAISS, tiktoken, Groq (Llama 3.1), deployed with uvicorn
