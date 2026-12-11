package com.scorefull.paper.report;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResolveReportRequest(
        @NotNull(message = "Status is required")
        ReportStatus status,

        @Size(max = 500, message = "Resolution note must be 500 characters or fewer")
        String resolutionNote
) {
}
