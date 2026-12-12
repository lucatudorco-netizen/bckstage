/** API messages end in "Try again." and ErrorState already has that button. */
export const withoutRetryHint = (message: string) => message.replace(/\s*Try again\.?$/, "");
