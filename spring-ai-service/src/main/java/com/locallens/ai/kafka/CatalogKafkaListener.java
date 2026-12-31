package com.locallens.ai.kafka;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.locallens.ai.service.RagSearchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Listens to LocalLens Kafka/Redpanda topics emitted by the Phase 6 transactional outbox.
 * Privacy rule: Never logs customer phone, email, or tokens.
 */
@Component
@ConditionalOnProperty(name = "locallens.kafka.enabled", havingValue = "true", matchIfMissing = true)
public class CatalogKafkaListener {

    private static final Logger log = LoggerFactory.getLogger(CatalogKafkaListener.class);

    private final ObjectMapper objectMapper;
    private final RagSearchService ragSearchService;

    public CatalogKafkaListener(ObjectMapper objectMapper, RagSearchService ragSearchService) {
        this.objectMapper = objectMapper;
        this.ragSearchService = ragSearchService;
    }

    @KafkaListener(
            topics = "${locallens.kafka.catalog-topic:locallens.catalog}",
            groupId = "locallens-spring-ai-rag"
    )
    public void onCatalogEvent(String message) {
        try {
            JsonNode envelope = objectMapper.readTree(message);
            String eventType = envelope.path("eventType").asText("");
            String productId = envelope.path("data").path("product_id").asText(
                    envelope.path("aggregateId").asText("")
            );
            if (productId.isBlank()) {
                return;
            }

            if ("product.deleted".equals(eventType)) {
                ragSearchService.removeProductDocument(productId);
                log.info("Removed deleted product embedding: {}", productId);
            } else if ("product.upserted".equals(eventType)) {
                log.info("Catalog product upserted event received for Spring AI indexing: {}", productId);
            }
        } catch (Exception ex) {
            log.warn("Failed to process catalog event: {}", ex.getMessage());
        }
    }

    @KafkaListener(
            topics = "${locallens.kafka.enquiries-topic:locallens.enquiries}",
            groupId = "locallens-spring-ai-enquiries"
    )
    public void onEnquiryEvent(String message) {
        try {
            JsonNode envelope = objectMapper.readTree(message);
            String eventType = envelope.path("eventType").asText("");
            String enquiryId = envelope.path("data").path("enquiry_id").asText("");
            log.info("Enquiry event received: type={} id={}", eventType, enquiryId);
        } catch (Exception ex) {
            log.warn("Failed to process enquiry event: {}", ex.getMessage());
        }
    }
}
