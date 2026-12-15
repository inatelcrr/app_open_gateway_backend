import { PinpointSMSVoiceV2Client, CarrierLookupCommand, CarrierLookupCommandOutput } from "@aws-sdk/client-pinpoint-sms-voice-v2";
import { GeoPlacesClient, GeocodeCommand, GeocodeCommandOutput } from "@aws-sdk/client-geo-places";


export interface LocationRequest {
    country?: string;
    state?: string;
    city?: string;
    neighborhood?: string;
    postalCode?: string;
    streetName?: string;
    streetNumber?: string;
    houseNumberExtension?: string;
}

export interface CarrierLookupRequest {
    phoneNumber: string;
}

export class CarrierLookupService {
    readonly carrierLookupClient: PinpointSMSVoiceV2Client;
    readonly geoPlacesClient: GeoPlacesClient;

    constructor() {
        this.carrierLookupClient = new PinpointSMSVoiceV2Client();
        this.geoPlacesClient = new GeoPlacesClient();
    }

    static create(): CarrierLookupService {
        return new CarrierLookupService();
    }

    async searchCarrierInfo(request: CarrierLookupRequest): Promise<CarrierLookupCommandOutput | null> {
        try {
            const carrier = new CarrierLookupCommand({ PhoneNumber: request.phoneNumber });
            const response = await this.carrierLookupClient.send(carrier);
            return response;
        }
        catch (error) {
            console.error('CarrierLookupCommand failed:', {
                error: error instanceof Error ? error.message : error
            });
            return null;
        }
    }

    async searchLocation(request: LocationRequest): Promise<GeocodeCommandOutput | null> {
        const command = new GeocodeCommand({
            QueryText: this.buildSearchText(request),
            MaxResults: 1,
            Language: 'pt-BR'
        });

        try {
            const response = await this.geoPlacesClient.send(command);
            
            return response;
        } catch (error) {
            return null
        }
    }

    private buildSearchText(request: LocationRequest): string {
        return [
            request.streetNumber,
            request.streetName,
            request.houseNumberExtension,
            request.neighborhood,
            request.city,
            request.state,
            request.postalCode,
            request.country
        ].filter(Boolean).join(", ");
    }
}