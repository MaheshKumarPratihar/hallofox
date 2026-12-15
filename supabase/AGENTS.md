# Cloud boundaries

The cloud is optional. Use additive versioned SQL migrations. Keep row ownership bound to the authenticated user and verify denial for anonymous and other accounts. Enforce access on the server. Keep service keys, OAuth secrets and push signing keys out of web builds and source control. Avoid logging tokens, endpoints or learner history. Test schema changes locally before applying to any authorized project. Document rollback and preserve exports before changing persisted formats.
