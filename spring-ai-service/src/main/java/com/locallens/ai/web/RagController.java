package com.locallens.ai.web;

import com.locallens.ai.service.RagSearchService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class RagController {

    private final RagSearchService ragSearchService;
    private final String internalApiToken;

    public RagController(
            RagSearchService ragSearchService,
            @Value("${locallens.internal-api-token:}") String internalApiToken
    ) {
        this.ragSearchService = ragSearchService;
        this.internalApiToken = internalApiToken != null ? internalApiToken : "";
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of(
                "status", "ok",
                "service", "locallens-spring-ai",
                "timestamp", Instant.now().toString()
        );
    }

    @PostMapping("/rag/search")
    public RagSearchService.RagSearchResponse search(@Valid @RequestBody RagSearchRequest request) {
        return ragSearchService.search(
                request.query().trim(),
                request.topK() != null ? request.topK() : 8,
                request.includeAnswer() == null || request.includeAnswer()
        );
    }

    /**
     * Internal service-token-protected indexing endpoint (fails closed if unset).
     */
    @PostMapping("/rag/index")
    public ResponseEntity<Map<String, Object>> index(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody IndexProductRequest request
    ) {
        if (internalApiToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "INTERNAL_API_TOKEN is not configured."));
        }

        String token = (authHeader != null && authHeader.startsWith("Bearer "))
                ? authHeader.substring(7).trim()
                : "";
        boolean authorized = MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8),
                internalApiToken.getBytes(StandardCharsets.UTF_8)
        );
        if (!authorized) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Unauthorized."));
        }

        ragSearchService.indexProductDocument(
                request.productId(),
                request.content(),
                request.metadata()
        );
        return ResponseEntity.ok(Map.of("status", "indexed", "productId", request.productId()));
    }

    public record RagSearchRequest(
            @NotBlank @Size(max = 500) String query,
            @Min(1) @Max(20) Integer topK,
            Boolean includeAnswer
    ) {}

    public record IndexProductRequest(
            @NotBlank @Size(max = 100) String productId,
            @NotBlank @Size(max = 8000) String content,
            Map<String, Object> metadata
    ) {}
}
