/** The phone's locale ("en-US"), or undefined where it can't be read. */
export const phoneLocale = (): string | undefined => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
};
