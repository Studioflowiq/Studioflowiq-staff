export const ORIGIN:string;
export const SUPPORT_EMAIL:string;
export function accountURL(variant:string):string|null;
export function operationalNotificationURL(data:Record<string,unknown>,variant:string):string|null;
export function activationURL(raw:string,variant?:string):string|null;
export function userLink(raw:string):string|null;
export function navigationKind(raw:string):"internal"|"external"|"blocked";

export function allowPaymentFrame(raw:string,isTopFrame?:boolean):boolean;
