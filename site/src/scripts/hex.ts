export const isShortHex = (text: string) => /^#[0-9a-f]{3}$/i.test(text);
export const isHex = (text: string) => /^#?[0-9a-f]{6}$/i.test(text) || isShortHex(text);
export const isUnfinished = (text: string) => !isHex(text) && (/^#[0-9a-f]{0,5}$/i.test(text) || (/^[0-9a-f]{2,5}$/i.test(text) && /\d/.test(text) && !/^\d{1,3}$/.test(text)));
