/** Hard caps so SNS payloads cannot freeze the browser tab. */
export const SNS_MAX_BREACHES = 40;
export const SNS_MAX_RECORDS_PER_BREACH = 40;
export const SNS_INITIAL_VISIBLE_RECORDS = 8;
export const SNS_VISIBLE_RECORDS_STEP = 12;
export const SNS_MAX_CRACK_RESULTS = 25;

export const limitSnsBreachRecords = <T>(records: T[] | unknown): T[] => {
  if (!Array.isArray(records)) return [];
  return records.length > SNS_MAX_RECORDS_PER_BREACH
    ? records.slice(0, SNS_MAX_RECORDS_PER_BREACH)
    : records;
};

export const limitSnsCrackResults = <T>(records: T[] | unknown): T[] => {
  if (!Array.isArray(records)) return [];
  return records.length > SNS_MAX_CRACK_RESULTS
    ? records.slice(0, SNS_MAX_CRACK_RESULTS)
    : records;
};
