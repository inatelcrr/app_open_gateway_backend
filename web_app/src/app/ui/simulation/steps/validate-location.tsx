import { Box, CircularProgress, Divider, FormControl, FormControlLabel, Link, Radio, RadioGroup, Typography } from "@mui/material";
import AddressSimulation from "../address-simulate";
import { AddressRequest } from "@/services/location-service";
import { KYCMatchResponse } from "@/interfaces/kyc-match-response-model";

interface ValidateLocationProps {
    addressOption: string;
    setAddressOption: (value: string) => void;
    newAddress: AddressRequest;
    onAddressChange: (field: string, value: string) => void;
    kycResult?: KYCMatchResponse | null;
    kycLoading?: boolean;
}

export default function ValidateLocation({
    addressOption,
    setAddressOption,
    newAddress,
    onAddressChange,
    kycResult,
    kycLoading,
}: ValidateLocationProps) {
    return (
        <Box>
            <Typography variant="body1" sx={{ mb: 3 }}>
                Para autorizar esta transação, precisamos validar seu endereço, o mesmo cadastrado na sua operadora. Independente 
                da sua opção de escolha abaixo, será utilizado a API <Link href="/pages/docs/know-your-customer-match" 
                target="_blank" sx={{ textDecoration: 'none', color: '#1976d2' }}>KYC Match</Link> do Open Gateway para as validações.
            </Typography>

            <FormControl component="fieldset" sx={{ mb: 3 }}>
                <RadioGroup value={addressOption} onChange={(e) => setAddressOption(e.target.value)}>
                    <FormControlLabel value="registered" control={<Radio />} label="Usar endereço cadastrado" />
                    <FormControlLabel value="new" control={<Radio />} label="Informar novo endereço" />
                </RadioGroup>
            </FormControl>

            {addressOption === "new" && (
                <>
                    <Divider sx={{ my: 3 }} />
                    <AddressSimulation address={newAddress} onChange={onAddressChange} kycResult={kycResult} />

                    {kycLoading && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2 }}>
                            <CircularProgress size={18} />
                            <Typography variant="body2" color="text.secondary">
                                Validando endereço com KYC Match...
                            </Typography>
                        </Box>
                    )}

                </>
            )}
        </Box>
    );
}
