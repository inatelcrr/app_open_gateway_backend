import { defineFunction } from "@aws-amplify/backend";

export const openGatewayLogsConsumerHandler = defineFunction({
    name: "open-gateway-logs-consumer",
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
    resourceGroupName: 'OpenGatewayLogsConsumer',
});