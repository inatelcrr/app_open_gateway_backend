import { post } from 'aws-amplify/api';

export interface AddressRequest {
  country?: string;
  state?: string;
  city?: string;
  neighborhood?: string;
  postalCode?: string;
  streetName?: string;
  streetNumber?: string;
  houseNumberExtension?: string;
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  label?: string;
}
/*
export async function geocodeAddress(address: AddressRequest): Promise<GeocodeResult> {
  const restOperation = post({
    apiName: 'webApi',
    path: '/location-service',
    options: {
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        country: address.country,
        state: address.state,
        city: address.city,
        neighborhood: address.neighborhood,
        postalCode: address.postalCode,
        streetName: address.streetName,
        streetNumber: address.streetNumber,
        houseNumberExtension: address.houseNumberExtension
      })
    }
  });

  const response = await restOperation.response;
  return (await response.body.json()) as unknown as GeocodeResult;
}
*/