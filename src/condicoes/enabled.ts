// Production stays closed until the validation checklist and source permissions are complete.
export const enabled = process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production' || process.env.NEXT_PUBLIC_CONDICOES === '1';
