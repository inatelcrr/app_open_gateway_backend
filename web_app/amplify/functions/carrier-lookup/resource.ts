import { defineFunction } from "@aws-amplify/backend";

export const carrierLookupHandler = defineFunction({
    name: "carrier-lookup",
    bundling: {
        minify: true
    },
    logging: {
        format: 'json',
        level: 'debug',
        retention: '1 month'
    },
    memoryMB: 512,
    runtime: 22,
    timeoutSeconds: 10,
    resourceGroupName: 'CarrierLookup',
});