import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

type CmsResource = "documents" | "posts" | "profile" | "projects";

function createPostHogLogger() {
	if (!token) {
		if (process.env.NODE_ENV !== "production") {
			console.warn(
				"NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
			);
		}
		return;
	}

	if (!host) {
		if (process.env.NODE_ENV !== "production") {
			console.warn(
				"NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_HOST is configured",
			);
		}
		return;
	}

	try {
		const provider = new LoggerProvider({
			resource: resourceFromAttributes({ "service.name": "portfolio" }),
			processors: [
				new BatchLogRecordProcessor({
					exporter: new OTLPLogExporter({
						url: new URL("/i/v1/logs", host).toString(),
						headers: {
							Authorization: `Bearer ${token}`,
							"Content-Type": "application/json",
						},
					}),
				}),
			],
		});

		return provider.getLogger("portfolio.posthog");
	} catch {
		if (process.env.NODE_ENV !== "production") {
			console.warn(
				"NEXT_PUBLIC_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_HOST is configured",
			);
		}
	}
}

const posthogLogger = createPostHogLogger();

export function logCmsRequestCompleted() {
	posthogLogger?.emit({
		body: "CMS request completed",
		severityNumber: SeverityNumber.INFO,
	});
}

export function logCmsFallbackUsed(resource: CmsResource) {
	posthogLogger?.emit({
		body: "CMS fallback used",
		severityNumber: SeverityNumber.WARN,
		attributes: { "cms.resource": resource },
	});
}
