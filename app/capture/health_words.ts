/**
 * Words of health (Santé), tested on the normalized text (lower case,
 * without accents): a task « rdv dentiste jeudi » or an expense
 * « pharmacie 12 € » belongs to Santé.
 */
export const HEALTH_WORDS =
  /\b(?:medecin|docteur|dr|generaliste|dentiste|orthodontiste|kine|kinesitherapeute|osteo(?:pathe)?|ophtalmo(?:logue)?|opticien|lunettes|lentilles|dermato(?:logue)?|gyneco(?:logue)?|pediatre|cardiologue|orl|psy|psychologue|psychiatre|sage femme|infirmiere?|pharmacie|medicaments?|ordonnance|prise de sang|laboratoire|analyses?|radio(?:graphie)?|echographie|irm|scanner|vaccins?|hopital|clinique|urgences|mutuelle|ameli|secu)\b/

export function isHealth(normalized: string): boolean {
  return HEALTH_WORDS.test(normalized)
}
