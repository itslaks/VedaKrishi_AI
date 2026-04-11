type SecretName = 'OPENAI_API_KEY' | 'GROQ_API_KEY' | 'WEATHER_API_KEY'

export type SecretProvider = {
  get(name: SecretName): string | undefined
}

const envSecretProvider: SecretProvider = {
  get(name) {
    return process.env[name]
  },
}

let activeProvider = envSecretProvider

export function setSecretProviderForTests(provider: SecretProvider) {
  activeProvider = provider
}

export function resetSecretProviderForTests() {
  activeProvider = envSecretProvider
}

export function getSecret(name: SecretName) {
  return activeProvider.get(name)
}

export function requireOneSecret(names: SecretName[]) {
  const found = names.find((name) => Boolean(getSecret(name)))
  if (!found) {
    throw new Error(`Missing required secret. Configure one of: ${names.join(', ')}`)
  }
  return { name: found, value: getSecret(found)! }
}

export function requireSecret(name: SecretName) {
  const value = getSecret(name)
  if (!value) {
    throw new Error(`Missing required secret: ${name}`)
  }
  return value
}

export const SECRET_ROTATION_PROCEDURE = [
  'Create the replacement key in the provider dashboard or secret manager.',
  'Deploy it as the new environment variable value without logging or committing it.',
  'Restart or redeploy the app so server-only route handlers read the new value.',
  'Verify health on chat, image, speech-to-text, and text-to-speech routes.',
  'Revoke the old key only after verification succeeds.',
].join(' ')
