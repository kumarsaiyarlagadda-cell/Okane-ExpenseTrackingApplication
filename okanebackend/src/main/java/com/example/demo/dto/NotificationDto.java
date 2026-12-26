package com.example.demo.dto;

import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.example.demo.entity.Notification;

public class NotificationDto {
    private Integer id;
    private String type;
    private String title;
    private String message;
    private String priority;
    private boolean isRead;
    private LocalDateTime createdAt;
    private String actionUrl;

    public static NotificationDto fromEntity(Notification notification) {
        NotificationDto dto = new NotificationDto();
        dto.id = notification.getId();
        dto.type = notification.getType().name();
        dto.title = notification.getTitle();
        dto.message = notification.getMessage();
        dto.priority = notification.getPriority();
        dto.isRead = notification.isRead();
        dto.createdAt = notification.getCreatedAt();
        dto.actionUrl = notification.getActionUrl();
        return dto;
    }
    public Integer getId() { return id; }
    public String getType() { return type; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public String getPriority() { return priority; }
    @JsonProperty("isRead")
    public boolean isRead() { return isRead; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getActionUrl() { return actionUrl; }
}
