import React from 'react';

type Props = { children: React.ReactNode };

export function DynamicProvider({ children }: Props) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dynamic = require('@dynamic-labs/react-native');
    const Provider = dynamic?.DynamicContextProvider;
    if (Provider) {
      const envId = process.env.EXPO_PUBLIC_DYNAMIC_ENV_ID || '';
      if (!envId) return <>{children}</>;
      return (
        <Provider settings={{ environmentId: envId }}>
          {children}
        </Provider>
      );
    }
  } catch (_) {
    // ignore when SDK not installed
  }
  return <>{children}</>;
}

