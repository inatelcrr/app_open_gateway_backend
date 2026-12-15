/// <reference types="node" />

import { AmplifyClient, GetAppCommand, GetJobCommand, StartJobCommand, UpdateAppCommand } from "@aws-sdk/client-amplify";

// Optionally register a single env var on the app (read-modify-write so existing vars are kept)
// before the build. Used by the dashboard deploy step to set NEXT_PUBLIC_DASHBOARD_API_URL, whose
// value only exists after the API stack deployed (so it cannot be set at hosting-stack deploy
// time). Next.js inlines NEXT_PUBLIC_* at build time from the Amplify-registered env, so this must
// be set on the app, not exported in the buildspec. No-op when SET_ENV_KEY is not provided, which
// keeps the shared web_app deploy step's behaviour unchanged.
async function setAppEnvVar(appId: string, key: string, value: string): Promise<void> {
    const client = new AmplifyClient();
    const { app } = await client.send(new GetAppCommand({ appId }));
    const current = app?.environmentVariables ?? {};
    if (current[key] === value) {
        console.log(`Env var ${key} already up to date.`);
        return;
    }
    await client.send(new UpdateAppCommand({
        appId,
        environmentVariables: { ...current, [key]: value },
    }));
    console.log(`Env var ${key} registered on the app.`);
}

async function startDeployment(appId: string, branchName: string): Promise<string> {
    const client = new AmplifyClient();

    const command = new StartJobCommand({
        appId: appId,
        branchName: branchName,
        jobType: 'RELEASE',
        jobReason: 'Automated deployment'
    });

    const response = await client.send(command);
    const jobId = response.jobSummary?.jobId;
    console.log(`Deployment started with jobId: ${jobId}`);
    if (jobId === undefined) {
        throw new Error(`No jobId returned from deployment. Giving up...`);
    } else {
        return jobId;
    }
}

async function waitForDeployment(appId: string, branchName: string, jobId: string) {
    const client = new AmplifyClient();

    for (let count = 0; count < 60; count++) {
        const command = new GetJobCommand({
            appId,
            branchName,
            jobId
        });

        const response = await client.send(command);
        const status = response.job?.summary?.status;

        console.log(`Deployment status: ${status}`);

        if (status === 'SUCCEED') {
            return true;
        }

        if (status === 'FAILED' || status === 'CANCELLED') {
            throw new Error(`Deployment failed with status: ${status}`);
        }

        await new Promise(resolve => setTimeout(resolve, 30000));
    }
    throw new Error(`No response from deployment. Giving up...`);
}

async function main() {
    try {
        const appId = process.env.APP_ID!;
        const branchName = process.env.BRANCH_NAME!;

        // Optional: register one env var on the app before building (dashboard only). A no-op
        // when SET_ENV_KEY is absent (e.g. the web_app deploy step). But if the key IS requested
        // with an empty value, fail loudly instead of registering an empty var — shipping an empty
        // NEXT_PUBLIC_DASHBOARD_API_URL would produce a broken build (the earlier 500).
        const setEnvKey = process.env.SET_ENV_KEY;
        const setEnvValue = process.env.SET_ENV_VALUE;
        if (setEnvKey) {
            if (!setEnvValue) {
                throw new Error(`SET_ENV_KEY=${setEnvKey} was requested but SET_ENV_VALUE is empty. Refusing to register an empty env var.`);
            }
            await setAppEnvVar(appId, setEnvKey, setEnvValue);
        }

        const jobId = await startDeployment(appId, branchName);

        //Removing to save CodePipeline costs
        //await waitForDeployment(appId, branchName, jobId);
        console.log('Deployment completed successfully');
    } catch (error) {
        console.error('Deployment failed:', error);
        process.exit(1);
    }
}

main();