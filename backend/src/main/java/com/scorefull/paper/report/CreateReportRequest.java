package com.scorefull.paper.report;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(
        @NotNull(message = "Reason is required")
        ReportReason reason,

        @Size(max = 500, message = "Description must be 500 characters or fewer")
        String description
) {
}
