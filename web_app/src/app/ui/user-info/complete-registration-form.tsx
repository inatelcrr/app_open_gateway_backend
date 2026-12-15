import { Box, Button, Card, CardContent, useTheme, Divider, Typography } from "@mui/material";
import { useCallback, useState, useMemo } from "react";
import { KYCMatchRequest } from "@/interfaces/kyc-match-model";
import { KYCMatchResponse } from "@/interfaces/kyc-match-response-model";
import { useRegistrationForm } from "./hooks/useRegistrationForm";
import { useKycValidation } from "./hooks/useKycValidation";
import FormHeader from "./components/form-header";
import PersonalInfoSection from "./components/personal-info-section";
import AddressSection from "./components/address-section";
import TempEventModal from "./temp-event-modal";
import { OperationStatusEnum } from "@/types/operation-status-enum";
import { getMessageTranslate } from "../shared/message-translate";
import { KycMatchValidationEnum } from "@/types/kyc-match-validation-enum";
import { AccountDeletion } from "@/types/account-deletion";

interface CompleteRegistrationFormProps {
    kycMatch?: KYCMatchResponse['validationResults'] | null;
    onSubmit?: (formData: KYCMatchRequest) => Promise<void>;
    validationResults?: KYCMatchResponse['validationResults'];
}

export default function CompleteRegistrationForm({ kycMatch, onSubmit, validationResults }: CompleteRegistrationFormProps) {
    const kycMatchData = useMemo(() => {
        if (!kycMatch) {return null;}
        return {
            phoneNumber: kycMatch.phoneNumber,
            name: kycMatch.name,
            birthdate: kycMatch.birthdate,
            idDocument: kycMatch.idDocument,
            gender: kycMatch.gender,
            email: kycMatch.email,
            locality: kycMatch.locality,
            postalCode: kycMatch.postalCode,
            streetName: kycMatch.streetName,
            region: kycMatch.region,
            streetNumber: kycMatch.streetNumber,
            houseNumberExtension: kycMatch.houseNumberExtension,
            country: kycMatch.country,
            address: kycMatch.address,
            saveRegister: true
        } as KYCMatchRequest;
    }, [kycMatch]);

    const { formData, updateField } = useRegistrationForm(kycMatchData);
    const { getFieldValidation, getBorderColor } = useKycValidation(kycMatch);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showDeleteUserSucceededModal, setShowDeleteUserSucceededModal] = useState(false);
    const [showDeleteUserFailedModal, setShowDeleteUserFailedModal] = useState(false);
    const theme = useTheme();

    const handleSubmit = useCallback(() => {
        const kycData = {
            name: formData.userName ? { content: formData.userName } : undefined,
            birthdate: formData.dateOfBirth ? { content: formData.dateOfBirth } : undefined,
            idDocument: formData.document ? { content: formData.document } : undefined,
            gender: formData.gender ? { content: formData.gender } : undefined,
            email: formData.email ? { content: formData.email } : undefined,
            locality: formData.city ? { content: formData.city } : undefined,
            postalCode: formData.postalCode ? { content: formData.postalCode } : undefined,
            streetName: formData.street ? { content: formData.street } : undefined,
            region: formData.state ? { content: formData.state } : undefined,
            streetNumber: formData.number ? { content: formData.number } : undefined,
            houseNumberExtension: formData.complement ? { content: formData.complement } : undefined,
            country: formData.country ? { content: formData.country } : undefined,
        } as KYCMatchRequest;

        onSubmit?.(kycData);
        setShowConfirmModal(false);
    }, [formData, onSubmit]);


    return (
        <Card sx={{
            width: '100%',
            boxShadow: theme.shadows[8],
            '&:hover': {
                boxShadow: theme.shadows[12],
                transition: 'all 0.3s ease-in-out'
            }
        }}>
            <CardContent sx={{ p: 4 }}>
                <FormHeader phoneNumber={validationResults?.phoneNumber}/>

                <PersonalInfoSection
                    formData={formData}
                    updateField={updateField}
                    getFieldValidation={getFieldValidation}
                    getBorderColor={getBorderColor}
                    validationResults={validationResults}
                />

                <Divider sx={{ my: 3 }} />

                <AddressSection
                    formData={formData}
                    updateField={updateField}
                    getFieldValidation={getFieldValidation}
                    getBorderColor={getBorderColor}
                    validationResults={validationResults}
                />

                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                    <Button
                        variant="contained"
                        size="large"
                        onClick={() => setShowConfirmModal(true)}
                        sx={{
                            px: 6,
                            py: 1.5,
                            fontSize: '1rem',
                            borderRadius: 2,
                            boxShadow: theme.shadows[4],
                            '&:hover': {
                                boxShadow: theme.shadows[8],
                                transform: 'translateY(-2px)',
                                transition: 'all 0.2s ease-in-out'
                            }
                        }}
                    >
                        Atualizar Informações
                    </Button>
                </Box>
            </CardContent>

            <TempEventModal
                open={showConfirmModal}
                handleClose={() => setShowConfirmModal(false)}
                message={getMessageTranslate(KycMatchValidationEnum.KYC_MATCH_VALIDATION)}
                failures={[]}
                status={OperationStatusEnum.RESTRICTED}
                showConfirmButtons={true}
                onConfirm={handleSubmit}
            />

            <TempEventModal
                open={showDeleteUserSucceededModal}
                handleClose={() => setShowDeleteUserSucceededModal(false)}
                message={getMessageTranslate(AccountDeletion.ACCOUNT_DELETION_SUCCESS)}
                failures={[]}
                status={OperationStatusEnum.SUCCEED}
                showConfirmButtons={false}
                onConfirm={() => { }}
            />

            <TempEventModal
                open={showDeleteUserFailedModal}
                handleClose={() => setShowDeleteUserFailedModal(false)}
                message={getMessageTranslate(AccountDeletion.ACCOUNT_DELETION_FAILURE)}
                failures={[]}
                status={OperationStatusEnum.FAILED}
                showConfirmButtons={false}
                onConfirm={() => { }}
            />
        </Card>
    );
}
