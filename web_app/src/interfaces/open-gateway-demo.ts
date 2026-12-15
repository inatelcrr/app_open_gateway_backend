export interface OpenGatewayDemoRequest {
    transactionId: string
    name: string
    city: string
    sourceTag: string
    idDocument: string
    testDeviceLocation: boolean
    locationCity?: string,
    locationState?: string,
    locationStreetName?: string,
    locationStreetNumber?: string,
    locationPostalCode?: string,
}