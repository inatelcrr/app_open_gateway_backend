import { ApiError, del } from 'aws-amplify/api';

export interface DeleteUserPhoneResult {
    success: boolean;
    message: string;
}

export async function deleteMobileUserPhone(): Promise<DeleteUserPhoneResult> {
    try {
        const restOperation = del({
            apiName: 'mobileApi',
            path: '/deleteuserphone',
            options: {
                headers: {
                    'Content-Type': 'application/json',
                },
            },
        });

        await restOperation.response;

        return {
            success: true,
            message: "Usuário excluído com sucesso",
        };
    } catch (error) {
        if (error instanceof ApiError && error.response?.statusCode === 401) {
            return {
                success: false,
                message: "Operação não autorizada",
            };
        }
        return {
            success: false,
            message: "Falha ao excluir o usuário",
        };
    }
}
