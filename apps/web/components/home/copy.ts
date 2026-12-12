/** API messages end in "Try again." / "Încearcă din nou." and ErrorState already has that button. */
export const withoutRetryHint = (message: string) => message.replace(/\s*(Try again|Încearcă din nou)\.?$/, "");
