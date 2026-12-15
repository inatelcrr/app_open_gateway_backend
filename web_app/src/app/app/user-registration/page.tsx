"use client";

import { useEffect, useState, useCallback, Suspense } from 'react';
import { generateClient, type Client } from "aws-amplify/data";
import { Schema } from "@/amplify/data/resource";
import { getMessageTranslate } from '@/app/ui/shared/message-translate';
import LoadingSpinner from '@/app/ui/shared/loading-spinner-component';
import TempEventModal from '@/app/ui/user-info/temp-event-modal';
import FormErrorModal from '@/app/ui/user-info/form-error-modal';
import CompleteRegistrationForm from '@/app/ui/user-info/complete-registration-form';
import {
  Container,
  Grid,
} from '@mui/material';
import { KYCMatchRequest } from '@/interfaces/kyc-match-model';
import { OperationStatusEnum } from '@/types/operation-status-enum';
import { KycMatchValidationEnum } from '@/types/kyc-match-validation-enum';
import { KYCMatchResponse } from '@/interfaces/kyc-match-response-model';
import { verifyUserRegistration as kycVerifyUserRegistration } from '@/services/kyc-service';
import { KycMatchData } from '@/interfaces/kyc-match-model';
import { ThrottlingError } from '@/app/ui/shared/throttling-interceptor';
import ErrorModal from '@/app/ui/shared/error-modal';
import { useUserContext } from '@/services/authenticator/user-provider';

type UserCompleteRegistrationType = Schema['UserCompleteRegistration']['type'];
type UserCompleteRegistrationCustomType = Schema['UserCompleteRegistrationCustomType']['type'];

const client: Client<Schema> = generateClient<Schema>({});

const useUserRegistration = () => {
  const [registrations, setRegistrations] = useState<UserCompleteRegistrationType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const fetchInitialData = async () => {
      try {
        const result = await client.queries.listUserCompleteRegistrationResolvers({ limit: 50 });

        if (isMounted && result.data && result.data.items) {
          const filteredItems = result.data.items.filter((item): item is UserCompleteRegistrationCustomType => !!item);

          setRegistrations(filteredItems as unknown as UserCompleteRegistrationType[]);
        }
      } catch (error) {
        console.error('Erro ao buscar registros de usuário:');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchInitialData();

    // Como neste caso estou trabalhando com Custom Resolvers por conta da criptografia, os itens abaixo são necessários para atualizar
    // a página sem refresh, já que os resolvers default do amplify não realizam criptografia e descriptografia. 
    // Cada custom resolver chama uma função lambda específica

     const createSub = client.subscriptions.onCreateUserCompleteRegistrationCustom().subscribe({
      next: (newItem) => {
        if (!isMounted || !newItem) {return;}
        setRegistrations((prev) => {
          if (prev.some(item => item.id === newItem.id)) {return prev;}
          return [...prev, newItem as UserCompleteRegistrationType];
        });
      }
    });

    const updateSub = client.subscriptions.onUpdateUserCompleteRegistrationCustom().subscribe({
      next: (updatedItem) => {
        if (!isMounted || !updatedItem) {return;}
        setRegistrations((prev) =>
          prev.map((item) => (item.id === updatedItem.id ? updatedItem as UserCompleteRegistrationType : item))
        );
      }
    });

    const deleteSub = client.subscriptions.onDeleteUserCompleteRegistrationCustom().subscribe({
      next: (deletedItem) => {
        if (!isMounted || !deletedItem) {return;}
        setRegistrations((prev) =>
          prev.filter((item) => item.id !== deletedItem.id)
        );
      }
    });

    return () => {
      isMounted = false;
      createSub.unsubscribe();
      updateSub.unsubscribe();
      deleteSub.unsubscribe();
    };
  }, []);

  const registration = registrations.length > 0 ? registrations[0] : null;
  const isCompleted = registrations.length > 0;

  return { registration, isCompleted, isLoading };
};

export default function UserInfo() {
  const [isKycLoading, setIsKycLoading] = useState(false);
  const userContext = useUserContext();
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [kycSuccessOpen, setKycSuccessOpen] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState('');
  const [errorModalOpen, setErrorModalOpen] = useState<boolean>(false);
  const [shouldLogoutAfterModal, setShouldLogoutAfterModal] = useState(false);

  const userPhoneNumber = userContext.authUserInfo?.phoneNumber;

  const { registration, isLoading: isRegistrationLoading } = useUserRegistration();

  const verifyUserRegistration = useCallback(async (submittedData: KYCMatchRequest) => {
    setIsKycLoading(true);
    try {
      if (!userContext.authUserInfo) {
        console.error('Usuário não autenticado ou informações de auth ausentes');
        setErrorMessage('Sessão inválida. Por favor, faça login novamente.');
        setErrorOpen(true);
        return;
      }

      if (submittedData.idDocument?.content) {
        submittedData.idDocument.content = submittedData.idDocument.content.replace(/\D/g, '');
      }

      submittedData.saveRegister = true;
 
      const result = await kycVerifyUserRegistration(submittedData);
      
      if (result.success && result.data?.validationResults) {
        setKycSuccessOpen(true);
      } else {
        setErrorMessage(result.error || 'Erro na verificação KYC');
        setErrorOpen(true);
      }
    } catch (error) {
      console.error('Erro detalhado na verificação KYC:');
      if (error instanceof ThrottlingError) {
        setErrorModalMessage(error.message);
        setErrorModalOpen(true);
        setShouldLogoutAfterModal(error.shouldLogout);
      } else {
        setErrorMessage('Ocorreu um erro inesperado durante a verificação KYC.');
        setErrorOpen(true);
      }
    } finally {
      setIsKycLoading(false);
    }
  }, [userContext.authUserInfo]);

  const mapToValidationResults = (data: UserCompleteRegistrationType | null): KYCMatchResponse['validationResults'] => {
    const defaultKycData: KycMatchData = { content: '', match: false, matchScore: 0, isApproved: false, isChecked: false, isAvailable: false };

    if (!data) {
      return {
        phoneNumber: '',
        name: defaultKycData,
        birthdate: defaultKycData,
        idDocument: defaultKycData,
        email: defaultKycData,
        gender: defaultKycData,
        country: defaultKycData,
        region: defaultKycData,
        locality: defaultKycData,
        postalCode: defaultKycData,
        streetName: defaultKycData,
        streetNumber: defaultKycData,
        houseNumberExtension: defaultKycData,
        saveRegister: true,
      };
    }

    type KycMatchFields = keyof Omit<UserCompleteRegistrationType, 'id' | 'phoneNumber' | 'createdAt' | 'updatedAt' | 'owner'>;

    const getKycData = (field: KycMatchFields): KycMatchData => {
      const kycField = data[field];
      if (kycField && typeof kycField === 'object' && 'content' in kycField) {
        return kycField as KycMatchData;
      }
      return defaultKycData;
    }

    return {
      phoneNumber: userPhoneNumber || '',
      name: getKycData('name'),
      birthdate: getKycData('birthdate'),
      idDocument: getKycData('idDocument'),
      email: getKycData('email'),
      gender: getKycData('gender'),
      country: getKycData('country'),
      region: getKycData('region'),
      locality: getKycData('locality'),
      postalCode: getKycData('postalCode'),
      streetName: getKycData('streetName'),
      streetNumber: getKycData('streetNumber'),
      houseNumberExtension: getKycData('houseNumberExtension'),
      saveRegister: true
    };
  };

  const validationResults = mapToValidationResults(registration);

  const handleCloseError = () => setErrorOpen(false);
  const handleKycSuccessClose = () => setKycSuccessOpen(false);

  const handleThrottlingCloseError = async () => {
    setErrorModalOpen(false);

    if (shouldLogoutAfterModal) {
      try {
        await userContext.signOutUser()
      } catch (error) {
        console.error('Erro no logout:');
      }
    }
  };

  return (
    <main>
      <Container maxWidth="xl" sx={{ py: 4 }}>

        <Grid container spacing={4} sx={{ mb: 4 }}>
          <Grid size={{ xs: 12 }} >
            <CompleteRegistrationForm kycMatch={validationResults} onSubmit={verifyUserRegistration} validationResults={validationResults} />
          </Grid>
        </Grid>

      </Container>

      <LoadingSpinner open={isRegistrationLoading || isKycLoading} />

      <FormErrorModal
        open={errorOpen}
        handleClose={handleCloseError}
        message={errorMessage}
      />

      <Suspense>
        <TempEventModal
          open={kycSuccessOpen}
          handleClose={handleKycSuccessClose}
          message={getMessageTranslate(KycMatchValidationEnum.KYC_MATCH_VALIDATION_SUCCEED)}
          failures={[]}
          status={OperationStatusEnum.SUCCEED}
        />
      </Suspense>

      <ErrorModal
        open={errorModalOpen}
        handleClose={handleThrottlingCloseError}
        message={errorModalMessage}
        title='Limite de requisições atingido'
      />
    </main>
  );
}