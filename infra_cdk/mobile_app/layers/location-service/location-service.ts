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

export class LocationService {
    private geoPlacesClient: GeoPlacesClient;


    constructor(geoPlacesClient: GeoPlacesClient) {
        this.geoPlacesClient = geoPlacesClient;
    }

    static create(geoPlacesClient: GeoPlacesClient): LocationService {
        return new LocationService(geoPlacesClient);
    }

    async searchLocation(request: LocationRequest): Promise<GeocodeCommandOutput | null> {
        const queryComponents = this.buildQueryComponents(request);
        const command = new GeocodeCommand({
            ...(Object.keys(queryComponents).length > 0
                ? { QueryComponents: queryComponents }
                : { QueryText: this.buildSearchText(request) }),
            MaxResults: 1,
            Language: 'pt-BR'
        });

        try {
            return await this.geoPlacesClient.send(command);
        } catch (error) {
            return null;
        }
    }

    private buildQueryComponents(request: LocationRequest) {
        const components: Record<string, string> = {};
        if (request.country) {components.Country = request.country;}
        if (request.state) {components.Region = request.state;}
        if (request.city) {components.Locality = request.city;}
        if (request.streetName) {components.Street = request.streetName;}
        if (request.streetNumber) {components.AddressNumber = request.streetNumber;}
        if (request.postalCode) {components.PostalCode = request.postalCode;}
        return components;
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