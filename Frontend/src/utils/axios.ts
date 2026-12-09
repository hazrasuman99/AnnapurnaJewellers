// Compatibility shim: existing imports of "utils/axios" keep working.
// New code imports from "src/api/client" (or a service module in src/api).
export { default, apiErrorMessage } from "../api/client";
