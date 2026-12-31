package com.locallens.ai.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Spring AI RAG Service for LocalLens.
 * Retrieves matching local catalog items from PostgreSQL pgvector and generates
 * concise answers strictly grounded in retrieved inventory.
 */
@Service
public class RagSearchService {

    private final VectorStore vectorStore;
    private final ChatClient chatClient;

    public RagSearchService(VectorStore vectorStore, ChatClient.Builder chatClientBuilder) {
        this.vectorStore = vectorStore;
        this.chatClient = chatClientBuilder
                .defaultSystem(
                        "You are the LocalLens hyperlocal shopping assistant. "
                        + "Answer strictly using ONLY the provided local shop inventory context. "
                        + "Never invent shops, prices, stock status, or contact numbers. "
                        + "Keep responses concise (2-3 sentences max)."
                )
                .build();
    }

    public RagSearchResponse search(String query, int topK, boolean includeAnswer) {
        int safeTopK = Math.max(1, Math.min(topK, 20));
        SearchRequest request = SearchRequest.builder()
                .query(query)
                .topK(safeTopK)
                .build();

        List<Document> docs = vectorStore.similaritySearch(request);
        List<Map<String, Object>> matches = docs.stream()
                .map(doc -> Map.<String, Object>of(
                        "id", doc.getId(),
                        "content", doc.getText() != null ? doc.getText() : "",
                        "metadata", doc.getMetadata() != null ? doc.getMetadata() : Map.of()
                ))
                .toList();

        String answer = null;
        if (includeAnswer && !docs.isEmpty()) {
            String context = docs.stream()
                    .limit(8)
                    .map(Document::getText)
                    .collect(Collectors.joining("\n---\n"));

            answer = chatClient.prompt()
                    .user("Customer query: " + query + "\n\nRetrieved inventory:\n" + context)
                    .call()
                    .content();
        }

        return new RagSearchResponse(query, matches.size(), answer, matches);
    }

    public void indexProductDocument(String productId, String content, Map<String, Object> metadata) {
        Document doc = new Document(productId, content, metadata != null ? metadata : Map.of());
        vectorStore.add(List.of(doc));
    }

    public void removeProductDocument(String productId) {
        vectorStore.delete(List.of(productId));
    }

    public record RagSearchResponse(
            String query,
            int total,
            String answer,
            List<Map<String, Object>> matches
    ) {}
}
